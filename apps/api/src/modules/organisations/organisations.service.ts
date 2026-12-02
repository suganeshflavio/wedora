import type {
  AdminEventItem,
  EventManagerAssignmentItem,
  MyOrganisationContextItem,
  OrgAnalyticsOverview,
  OrgEventDetail,
  OrgProfileDetail,
  OrgStaffMemberItem,
  OrgSubscriptionOverview,
  PaginationMeta,
} from '@wedora/shared-types';
import type {
  AssignEventManagerInput,
  CreateOrgEventInput,
  InviteOrgStaffInput,
  OrgEventsQuery,
  OrgStaffQuery,
  UpdateOrgEventInput,
  UpdateOrgProfileInput,
  UpdateOrgStaffInput,
} from '@wedora/validation';
import type { AppPrismaClient } from '../../config/prisma';
import { AppError } from '../../utils/app-error';
import { buildPaginationMeta } from '../../utils/pagination';
import { slugifyText, type AuditActorContext } from '../admin/admin.mapper';
import {
  extractPlanFeatures,
  mapEventManagerRow,
  mapEventRow,
  mapMyOrganisationItem,
  mapOrgEventDetail,
  mapOrgProfileDetail,
  mapOrgStaffRow,
} from './organisations.mapper';
import {
  OrganisationsRepository,
  type TenantScope,
} from './organisations.repository';

type DbExecutor = Omit<AppPrismaClient, '$transaction'>;

export class OrganisationsService {
  private readonly repo: OrganisationsRepository;

  constructor(private readonly db: AppPrismaClient) {
    this.repo = new OrganisationsRepository(db);
  }

  private async ensureUniqueEventSlug(
    executor: DbExecutor,
    title: string,
  ): Promise<string> {
    const base = slugifyText(title) || 'wedding-event';
    const existing = await executor.event.findFirst({
      where: { slug: base },
      select: { id: true },
    });
    if (!existing) return base;
    return `${base}-${Math.random().toString(36).slice(2, 7)}`;
  }

  private async assertEventAccess(scope: TenantScope, eventId: string): Promise<void> {
    const event = await this.db.event.findFirst({
      where: {
        id: eventId,
        organisationId: scope.organisationId,
        deletedAt: null,
      },
      select: { id: true },
    });

    if (!event) {
      throw new AppError(404, 'EVENT_NOT_FOUND', 'Wedding event not found in this organisation');
    }

    if (scope.orgRole === 'EVENT_MANAGER') {
      const assigned = await this.db.eventMember.findFirst({
        where: {
          organisationId: scope.organisationId,
          eventId,
          userId: scope.userId,
          role: 'EVENT_MANAGER',
        },
        select: { id: true },
      });
      if (!assigned) {
        throw new AppError(
          403,
          'EVENT_ACCESS_DENIED',
          'You are not assigned as an event manager for this wedding',
        );
      }
    }
  }

  // =========================================================================
  // CALLER ORGANISATION CONTEXT & INVITATION ACCEPTANCE
  // =========================================================================

  async listMyOrganisations(userId: string): Promise<MyOrganisationContextItem[]> {
    const memberships = await this.repo.listUserOrganisationMemberships(userId);
    return memberships.map(mapMyOrganisationItem);
  }

  async acceptInvitation(
    userId: string,
    memberId: string,
    actor: AuditActorContext,
  ): Promise<MyOrganisationContextItem> {
    const updated = await this.db.$transaction(async (tx) => {
      const member = await tx.organisationMember.findFirst({
        where: {
          id: memberId,
          userId,
          status: 'INVITED',
          deletedAt: null,
        },
        include: {
          organisation: {
            select: {
              id: true,
              name: true,
              slug: true,
              status: true,
              deletedAt: true,
            },
          },
        },
      });

      if (!member || member.organisation.deletedAt !== null) {
        throw new AppError(404, 'INVITATION_NOT_FOUND', 'Pending staff invitation not found');
      }

      if (member.organisation.status !== 'ACTIVE') {
        throw new AppError(
          403,
          'ORGANISATION_INACTIVE',
          'Organisation is not currently active',
        );
      }

      const saved = await tx.organisationMember.update({
        where: { id: member.id },
        data: {
          status: 'ACTIVE',
          joinedAt: new Date(),
        },
        include: {
          organisation: {
            select: {
              name: true,
              slug: true,
              status: true,
            },
          },
        },
      });

      await this.repo.recordAuditLog(tx, {
        actor,
        organisationId: member.organisationId,
        action: 'ORG_STAFF_INVITE_ACCEPTED',
        entityType: 'OrganisationMember',
        entityId: member.id,
        metadata: {
          role: member.role,
          userId,
        },
      });

      return saved;
    });

    return mapMyOrganisationItem(updated);
  }

  // =========================================================================
  // ORGANISATION PROFILE, SUBSCRIPTION & ANALYTICS
  // =========================================================================

  async getOrganisationProfile(scope: TenantScope): Promise<OrgProfileDetail> {
    const { org, counts } = await this.repo.findScopedOrganisationProfile(scope.organisationId);
    if (!org) {
      throw new AppError(404, 'ORGANISATION_NOT_FOUND', 'Organisation not found');
    }
    return mapOrgProfileDetail(org, counts, scope.orgRole);
  }

  async updateOrganisationProfile(
    scope: TenantScope,
    input: UpdateOrgProfileInput,
    actor: AuditActorContext,
  ): Promise<OrgProfileDetail> {
    const ownerOnlyFieldsModified =
      input.slug !== undefined || input.legalName !== undefined || input.gstin !== undefined;

    if (scope.orgRole !== 'ORG_OWNER' && ownerOnlyFieldsModified) {
      throw new AppError(
        403,
        'INSUFFICIENT_ROLE_PERMISSIONS',
        'Only an Organisation Owner can modify slug, legal name, or GSTIN',
      );
    }

    await this.db.$transaction(async (tx) => {
      const existing = await tx.organisation.findFirst({
        where: { id: scope.organisationId, deletedAt: null },
        select: { id: true, slug: true },
      });

      if (!existing) {
        throw new AppError(404, 'ORGANISATION_NOT_FOUND', 'Organisation not found');
      }

      if (input.slug && input.slug !== existing.slug) {
        const slugTaken = await tx.organisation.findFirst({
          where: { slug: input.slug, NOT: { id: scope.organisationId } },
          select: { id: true },
        });
        if (slugTaken) {
          throw new AppError(409, 'SLUG_CONFLICT', 'Organisation slug is already in use');
        }
      }

      await tx.organisation.update({
        where: { id: scope.organisationId },
        data: {
          ...(input.name !== undefined ? { name: input.name } : {}),
          ...(input.slug !== undefined ? { slug: input.slug } : {}),
          ...(input.legalName !== undefined ? { legalName: input.legalName } : {}),
          ...(input.gstin !== undefined ? { gstin: input.gstin } : {}),
          ...(input.supportEmail !== undefined ? { supportEmail: input.supportEmail } : {}),
          ...(input.supportPhone !== undefined ? { supportPhone: input.supportPhone } : {}),
          ...(input.logoUrl !== undefined ? { logoUrl: input.logoUrl } : {}),
        },
      });

      await this.repo.recordAuditLog(tx, {
        actor,
        organisationId: scope.organisationId,
        action: 'ORG_PROFILE_UPDATED',
        entityType: 'Organisation',
        entityId: scope.organisationId,
        metadata: {
          updatedFields: Object.keys(input),
          actorOrgRole: scope.orgRole,
        },
      });
    });

    return this.getOrganisationProfile(scope);
  }

  async getOrganisationSubscription(scope: TenantScope): Promise<OrgSubscriptionOverview> {
    const yearStart = new Date(Date.UTC(new Date().getUTCFullYear(), 0, 1));

    const [sub, eventsThisYear, activeStaffCount] = await Promise.all([
      this.db.subscription.findFirst({
        where: {
          organisationId: scope.organisationId,
          status: { in: ['ACTIVE', 'TRIAL', 'PAST_DUE'] },
        },
        orderBy: { createdAt: 'desc' },
        include: {
          plan: true,
        },
      }),
      this.db.event.count({
        where: {
          organisationId: scope.organisationId,
          deletedAt: null,
          createdAt: { gte: yearStart },
        },
      }),
      this.db.organisationMember.count({
        where: {
          organisationId: scope.organisationId,
          deletedAt: null,
          status: 'ACTIVE',
        },
      }),
    ]);

    return {
      hasSubscription: sub !== null,
      subscription: sub
        ? {
            id: sub.id,
            planId: sub.planId,
            planCode: sub.plan.code,
            planName: sub.plan.name,
            description: sub.plan.description,
            status: sub.status,
            billingCycle: sub.billingCycle,
            monthlyPricePaise: sub.plan.monthlyPricePaise,
            annualPricePaise: sub.plan.annualPricePaise,
            maxEventsPerYear: sub.plan.maxEventsPerYear,
            maxGuestsPerEvent: sub.plan.maxGuestsPerEvent,
            features: extractPlanFeatures(sub.plan.featuresJson),
            currentPeriodStart: sub.currentPeriodStart.toISOString(),
            currentPeriodEnd: sub.currentPeriodEnd.toISOString(),
            cancelAtPeriodEnd: sub.cancelAtPeriodEnd,
          }
        : null,
      usage: {
        eventsThisYear,
        activeStaffCount,
      },
    };
  }

  async getOrganisationAnalytics(scope: TenantScope): Promise<OrgAnalyticsOverview> {
    const orgId = scope.organisationId;

    const [
      totalEvents,
      draftEvents,
      publishedEvents,
      archivedEvents,
      totalRegisteredGuests,
      activeMatchmakingGuests,
      totalGiftGoals,
      contributionAgg,
      recentEventRows,
      recentTxRows,
    ] = await Promise.all([
      this.db.event.count({ where: { organisationId: orgId, deletedAt: null } }),
      this.db.event.count({
        where: { organisationId: orgId, status: 'DRAFT', deletedAt: null },
      }),
      this.db.event.count({
        where: { organisationId: orgId, status: 'PUBLISHED', deletedAt: null },
      }),
      this.db.event.count({
        where: { organisationId: orgId, status: 'ARCHIVED', deletedAt: null },
      }),
      this.db.eventGuest.count({
        where: { organisationId: orgId, deletedAt: null, event: { deletedAt: null } },
      }),
      this.db.eventGuest.count({
        where: {
          organisationId: orgId,
          deletedAt: null,
          status: 'ACTIVE',
          matchmakingOptIn: true,
          event: { deletedAt: null },
        },
      }),
      this.db.giftGoal.count({
        where: { organisationId: orgId, deletedAt: null, event: { deletedAt: null } },
      }),
      this.db.contribution.aggregate({
        where: { organisationId: orgId, status: 'CAPTURED' },
        _count: { _all: true },
        _sum: { grossAmountPaise: true, netBeneficiaryPaise: true },
      }),
      this.db.event.findMany({
        where: { organisationId: orgId, deletedAt: null },
        orderBy: { weddingDate: 'desc' },
        take: 5,
        include: {
          organisation: { select: { name: true, slug: true } },
          _count: {
            select: {
              eventGuests: { where: { deletedAt: null } },
              giftGoals: { where: { deletedAt: null } },
            },
          },
        },
      }),
      this.db.contribution.findMany({
        where: { organisationId: orgId },
        orderBy: { createdAt: 'desc' },
        take: 8,
        include: {
          organisation: { select: { name: true } },
          event: { select: { title: true } },
          giftGoal: { select: { title: true } },
        },
      }),
    ]);

    return {
      totals: {
        totalEvents,
        draftEvents,
        publishedEvents,
        archivedEvents,
        totalRegisteredGuests,
        activeMatchmakingGuests,
        totalGiftGoals,
        successfulContributionsCount: contributionAgg._count._all,
        totalGrossContributionsPaise: contributionAgg._sum.grossAmountPaise ?? 0,
        totalNetCouplePaise: contributionAgg._sum.netBeneficiaryPaise ?? 0,
      },
      recentEvents: recentEventRows.map(mapEventRow),
      recentContributions: recentTxRows.map((tx) => ({
        id: tx.id,
        organisationId: tx.organisationId,
        organisationName: tx.organisation.name,
        eventId: tx.eventId,
        eventTitle: tx.event.title,
        giftGoalTitle: tx.giftGoal.title,
        contributorName: tx.isAnonymous ? 'Anonymous Guest' : tx.contributorName,
        grossAmountPaise: tx.grossAmountPaise,
        platformFeePaise: tx.platformFeePaise,
        netBeneficiaryPaise: tx.netBeneficiaryPaise,
        status: tx.status,
        receiptNumber: tx.receiptNumber,
        createdAt: tx.createdAt.toISOString(),
      })),
    };
  }

  // =========================================================================
  // STAFF INVITATIONS & ROLE MANAGEMENT
  // =========================================================================

  async listStaffMembers(
    scope: TenantScope,
    query: OrgStaffQuery,
  ): Promise<{ items: OrgStaffMemberItem[]; meta: PaginationMeta }> {
    const { items, total, assignmentCounts } = await this.repo.listScopedStaff(
      scope.organisationId,
      query,
    );

    return {
      items: items.map((row) => mapOrgStaffRow(row, assignmentCounts.get(row.userId) ?? 0)),
      meta: buildPaginationMeta(query.page, query.limit, total),
    };
  }

  async inviteStaffMember(
    scope: TenantScope,
    input: InviteOrgStaffInput,
    actor: AuditActorContext,
  ): Promise<OrgStaffMemberItem> {
    if (scope.orgRole === 'ORG_ADMIN' && input.role !== 'EVENT_MANAGER') {
      throw new AppError(
        403,
        'INSUFFICIENT_ROLE_PERMISSIONS',
        'Organisation Admins can only invite Event Managers',
      );
    }

    return this.db.$transaction(async (tx) => {
      const org = await tx.organisation.findFirst({
        where: { id: scope.organisationId, deletedAt: null },
        select: { id: true, name: true },
      });
      if (!org) {
        throw new AppError(404, 'ORGANISATION_NOT_FOUND', 'Organisation not found');
      }

      const normalizedEmail = input.email.toLowerCase();
      let targetUser = await tx.user.findFirst({
        where: { email: normalizedEmail, deletedAt: null },
        select: { id: true },
      });

      if (!targetUser) {
        if (input.mobileNumber) {
          const mobileConflict = await tx.user.findFirst({
            where: { mobileNumber: input.mobileNumber, deletedAt: null },
            select: { id: true },
          });
          if (mobileConflict) {
            throw new AppError(
              409,
              'MOBILE_ALREADY_REGISTERED',
              'This mobile number is already registered to another user',
            );
          }
        }

        targetUser = await tx.user.create({
          data: {
            email: normalizedEmail,
            fullName: input.fullName,
            mobileCountryCode: input.mobileCountryCode ?? '+91',
            mobileNumber: input.mobileNumber ?? null,
            globalRole: 'USER',
            isActive: true,
          },
          select: { id: true },
        });
      }

      const existing = await tx.organisationMember.findFirst({
        where: {
          organisationId: scope.organisationId,
          userId: targetUser.id,
        },
      });

      if (existing && existing.deletedAt === null) {
        throw new AppError(
          409,
          'ALREADY_ORG_MEMBER',
          'This user is already a member or has a pending invitation in this organisation',
        );
      }

      const memberRecord = existing
        ? await tx.organisationMember.update({
            where: { id: existing.id },
            data: {
              role: input.role,
              status: 'INVITED',
              invitedByUserId: actor.userId,
              deletedAt: null,
              joinedAt: null,
            },
            include: {
              user: {
                select: {
                  fullName: true,
                  email: true,
                  mobileCountryCode: true,
                  mobileNumber: true,
                },
              },
              invitedBy: {
                select: {
                  fullName: true,
                  email: true,
                },
              },
            },
          })
        : await tx.organisationMember.create({
            data: {
              organisationId: scope.organisationId,
              userId: targetUser.id,
              role: input.role,
              status: 'INVITED',
              invitedByUserId: actor.userId,
            },
            include: {
              user: {
                select: {
                  fullName: true,
                  email: true,
                  mobileCountryCode: true,
                  mobileNumber: true,
                },
              },
              invitedBy: {
                select: {
                  fullName: true,
                  email: true,
                },
              },
            },
          });

      await tx.notification.create({
        data: {
          organisationId: scope.organisationId,
          recipientUserId: targetUser.id,
          type: 'STAFF_INVITE',
          channel: 'EMAIL',
          title: `Staff invitation from ${org.name}`,
          body: `You have been invited as ${input.role} for ${org.name}.`,
          dataJson: {
            organisationId: scope.organisationId,
            memberId: memberRecord.id,
            role: input.role,
          },
        },
      });

      await this.repo.recordAuditLog(tx, {
        actor,
        organisationId: scope.organisationId,
        action: 'ORG_STAFF_INVITED',
        entityType: 'OrganisationMember',
        entityId: memberRecord.id,
        metadata: {
          invitedEmail: normalizedEmail,
          invitedUserId: targetUser.id,
          role: input.role,
        },
      });

      return mapOrgStaffRow(memberRecord, 0);
    });
  }

  async updateStaffMember(
    scope: TenantScope,
    memberId: string,
    input: UpdateOrgStaffInput,
    actor: AuditActorContext,
  ): Promise<OrgStaffMemberItem> {
    return this.db.$transaction(async (tx) => {
      const target = await tx.organisationMember.findFirst({
        where: {
          id: memberId,
          organisationId: scope.organisationId,
          deletedAt: null,
        },
      });

      if (!target) {
        throw new AppError(404, 'MEMBER_NOT_FOUND', 'Staff member not found in this organisation');
      }

      if (scope.orgRole === 'ORG_ADMIN') {
        if (target.role !== 'EVENT_MANAGER') {
          throw new AppError(
            403,
            'INSUFFICIENT_ROLE_PERMISSIONS',
            'Organisation Admins can only manage Event Managers',
          );
        }
        if (input.role && input.role !== 'EVENT_MANAGER') {
          throw new AppError(
            403,
            'INSUFFICIENT_ROLE_PERMISSIONS',
            'Organisation Admins cannot promote staff to Admin or Owner',
          );
        }
      }

      const willLoseActiveOwner =
        target.role === 'ORG_OWNER' &&
        target.status === 'ACTIVE' &&
        ((input.role !== undefined && input.role !== 'ORG_OWNER') ||
          (input.status !== undefined && input.status !== 'ACTIVE'));

      if (willLoseActiveOwner) {
        const activeOwners = await tx.organisationMember.count({
          where: {
            organisationId: scope.organisationId,
            role: 'ORG_OWNER',
            status: 'ACTIVE',
            deletedAt: null,
          },
        });
        if (activeOwners <= 1) {
          throw new AppError(
            409,
            'LAST_ORG_OWNER',
            'Cannot demote or suspend the last active Organisation Owner',
          );
        }
      }

      const updated = await tx.organisationMember.update({
        where: { id: memberId },
        data: {
          ...(input.role !== undefined ? { role: input.role } : {}),
          ...(input.status !== undefined
            ? {
                status: input.status,
                ...(input.status === 'ACTIVE' && !target.joinedAt
                  ? { joinedAt: new Date() }
                  : {}),
              }
            : {}),
        },
        include: {
          user: {
            select: {
              fullName: true,
              email: true,
              mobileCountryCode: true,
              mobileNumber: true,
            },
          },
          invitedBy: {
            select: {
              fullName: true,
              email: true,
            },
          },
        },
      });

      await this.repo.recordAuditLog(tx, {
        actor,
        organisationId: scope.organisationId,
        action: 'ORG_STAFF_UPDATED',
        entityType: 'OrganisationMember',
        entityId: memberId,
        metadata: {
          previousRole: target.role,
          previousStatus: target.status,
          newRole: updated.role,
          newStatus: updated.status,
        },
      });

      const assignedCount = await tx.eventMember.count({
        where: {
          organisationId: scope.organisationId,
          userId: target.userId,
          role: 'EVENT_MANAGER',
        },
      });

      return mapOrgStaffRow(updated, assignedCount);
    });
  }

  async removeStaffMember(
    scope: TenantScope,
    memberId: string,
    actor: AuditActorContext,
  ): Promise<{ removed: true }> {
    await this.db.$transaction(async (tx) => {
      const target = await tx.organisationMember.findFirst({
        where: {
          id: memberId,
          organisationId: scope.organisationId,
          deletedAt: null,
        },
      });

      if (!target) {
        throw new AppError(404, 'MEMBER_NOT_FOUND', 'Staff member not found in this organisation');
      }

      if (scope.orgRole === 'ORG_ADMIN' && target.role !== 'EVENT_MANAGER') {
        throw new AppError(
          403,
          'INSUFFICIENT_ROLE_PERMISSIONS',
          'Organisation Admins can only remove Event Managers',
        );
      }

      if (target.role === 'ORG_OWNER' && target.status === 'ACTIVE') {
        const activeOwners = await tx.organisationMember.count({
          where: {
            organisationId: scope.organisationId,
            role: 'ORG_OWNER',
            status: 'ACTIVE',
            deletedAt: null,
          },
        });
        if (activeOwners <= 1) {
          throw new AppError(
            409,
            'LAST_ORG_OWNER',
            'Cannot remove the last active Organisation Owner',
          );
        }
      }

      await tx.organisationMember.update({
        where: { id: memberId },
        data: { deletedAt: new Date() },
      });

      await tx.eventMember.deleteMany({
        where: {
          organisationId: scope.organisationId,
          userId: target.userId,
          role: 'EVENT_MANAGER',
        },
      });

      await this.repo.recordAuditLog(tx, {
        actor,
        organisationId: scope.organisationId,
        action: 'ORG_STAFF_REMOVED',
        entityType: 'OrganisationMember',
        entityId: memberId,
        metadata: {
          removedUserId: target.userId,
          removedRole: target.role,
        },
      });
    });

    return { removed: true };
  }

  // =========================================================================
  // WEDDING EVENT LIFECYCLE & EVENT MANAGER ASSIGNMENTS
  // =========================================================================

  async listEvents(
    scope: TenantScope,
    query: OrgEventsQuery,
  ): Promise<{ items: AdminEventItem[]; meta: PaginationMeta }> {
    const { items, total } = await this.repo.listScopedEvents(scope, query);
    return {
      items: items.map(mapEventRow),
      meta: buildPaginationMeta(query.page, query.limit, total),
    };
  }

  async createEvent(
    scope: TenantScope,
    input: CreateOrgEventInput,
    actor: AuditActorContext,
  ): Promise<OrgEventDetail> {
    const createdId = await this.db.$transaction(async (tx) => {
      const activeSub = await tx.subscription.findFirst({
        where: {
          organisationId: scope.organisationId,
          status: { in: ['ACTIVE', 'TRIAL'] },
        },
        orderBy: { createdAt: 'desc' },
        include: { plan: true },
      });

      if (activeSub) {
        const yearStart = new Date(Date.UTC(new Date().getUTCFullYear(), 0, 1));
        const eventsThisYear = await tx.event.count({
          where: {
            organisationId: scope.organisationId,
            deletedAt: null,
            createdAt: { gte: yearStart },
          },
        });
        if (eventsThisYear >= activeSub.plan.maxEventsPerYear) {
          throw new AppError(
            403,
            'PLAN_LIMIT_REACHED',
            `Annual event limit (${activeSub.plan.maxEventsPerYear}) reached for plan ${activeSub.plan.name}`,
          );
        }
      }

      const slug = await this.ensureUniqueEventSlug(tx, input.title);

      const created = await tx.event.create({
        data: {
          organisationId: scope.organisationId,
          slug,
          title: input.title,
          coupleNames: input.coupleNames,
          brideName: input.brideName ?? null,
          groomName: input.groomName ?? null,
          weddingDate: input.weddingDate,
          venueName: input.venueName ?? null,
          venueCity: input.venueCity ?? null,
          coverImageUrl: input.coverImageUrl ?? null,
          storyText: input.storyText ?? null,
          status: input.status,
          matchmakingEnabled: input.matchmakingEnabled,
          giftsEnabled: input.giftsEnabled,
        },
      });

      await this.repo.recordAuditLog(tx, {
        actor,
        organisationId: scope.organisationId,
        eventId: created.id,
        action: 'ORG_EVENT_CREATED',
        entityType: 'Event',
        entityId: created.id,
        metadata: {
          title: created.title,
          status: created.status,
        },
      });

      return created.id;
    });

    return this.getEventDetail(scope, createdId);
  }

  async getEventDetail(scope: TenantScope, eventId: string): Promise<OrgEventDetail> {
    await this.assertEventAccess(scope, eventId);

    const event = await this.repo.findScopedEventById(scope.organisationId, eventId);
    if (!event) {
      throw new AppError(404, 'EVENT_NOT_FOUND', 'Wedding event not found');
    }

    const { assignments, roleByUser } = await this.repo.listScopedEventManagers(
      scope.organisationId,
      eventId,
    );

    const managers = assignments.map((a) =>
      mapEventManagerRow(a, roleByUser.get(a.userId) ?? null),
    );

    return mapOrgEventDetail(event, managers);
  }

  async updateEvent(
    scope: TenantScope,
    eventId: string,
    input: UpdateOrgEventInput,
    actor: AuditActorContext,
  ): Promise<OrgEventDetail> {
    await this.db.$transaction(async (tx) => {
      const existing = await tx.event.findFirst({
        where: {
          id: eventId,
          organisationId: scope.organisationId,
          deletedAt: null,
        },
        select: { id: true },
      });
      if (!existing) {
        throw new AppError(404, 'EVENT_NOT_FOUND', 'Wedding event not found in this organisation');
      }

      await tx.event.update({
        where: { id: eventId },
        data: {
          ...(input.title !== undefined ? { title: input.title } : {}),
          ...(input.coupleNames !== undefined ? { coupleNames: input.coupleNames } : {}),
          ...(input.brideName !== undefined ? { brideName: input.brideName } : {}),
          ...(input.groomName !== undefined ? { groomName: input.groomName } : {}),
          ...(input.weddingDate !== undefined ? { weddingDate: input.weddingDate } : {}),
          ...(input.venueName !== undefined ? { venueName: input.venueName } : {}),
          ...(input.venueCity !== undefined ? { venueCity: input.venueCity } : {}),
          ...(input.coverImageUrl !== undefined ? { coverImageUrl: input.coverImageUrl } : {}),
          ...(input.storyText !== undefined ? { storyText: input.storyText } : {}),
          ...(input.matchmakingEnabled !== undefined
            ? { matchmakingEnabled: input.matchmakingEnabled }
            : {}),
          ...(input.giftsEnabled !== undefined ? { giftsEnabled: input.giftsEnabled } : {}),
        },
      });

      await this.repo.recordAuditLog(tx, {
        actor,
        organisationId: scope.organisationId,
        eventId,
        action: 'ORG_EVENT_UPDATED',
        entityType: 'Event',
        entityId: eventId,
        metadata: { updatedFields: Object.keys(input) },
      });
    });

    return this.getEventDetail(scope, eventId);
  }

  async publishEvent(
    scope: TenantScope,
    eventId: string,
    actor: AuditActorContext,
  ): Promise<OrgEventDetail> {
    await this.db.$transaction(async (tx) => {
      const existing = await tx.event.findFirst({
        where: {
          id: eventId,
          organisationId: scope.organisationId,
          deletedAt: null,
        },
        select: { id: true, status: true },
      });

      if (!existing) {
        throw new AppError(404, 'EVENT_NOT_FOUND', 'Wedding event not found in this organisation');
      }

      if (existing.status === 'CANCELLED') {
        throw new AppError(
          400,
          'INVALID_STATUS_TRANSITION',
          'Cancelled wedding events cannot be published',
        );
      }

      await tx.event.update({
        where: { id: eventId },
        data: { status: 'PUBLISHED' },
      });

      await this.repo.recordAuditLog(tx, {
        actor,
        organisationId: scope.organisationId,
        eventId,
        action: 'ORG_EVENT_PUBLISHED',
        entityType: 'Event',
        entityId: eventId,
        metadata: { previousStatus: existing.status, newStatus: 'PUBLISHED' },
      });
    });

    return this.getEventDetail(scope, eventId);
  }

  async archiveEvent(
    scope: TenantScope,
    eventId: string,
    actor: AuditActorContext,
  ): Promise<OrgEventDetail> {
    await this.db.$transaction(async (tx) => {
      const existing = await tx.event.findFirst({
        where: {
          id: eventId,
          organisationId: scope.organisationId,
          deletedAt: null,
        },
        select: { id: true, status: true },
      });

      if (!existing) {
        throw new AppError(404, 'EVENT_NOT_FOUND', 'Wedding event not found in this organisation');
      }

      await tx.event.update({
        where: { id: eventId },
        data: { status: 'ARCHIVED' },
      });

      await this.repo.recordAuditLog(tx, {
        actor,
        organisationId: scope.organisationId,
        eventId,
        action: 'ORG_EVENT_ARCHIVED',
        entityType: 'Event',
        entityId: eventId,
        metadata: { previousStatus: existing.status, newStatus: 'ARCHIVED' },
      });
    });

    return this.getEventDetail(scope, eventId);
  }

  async listEventManagers(
    scope: TenantScope,
    eventId: string,
  ): Promise<EventManagerAssignmentItem[]> {
    await this.assertEventAccess(scope, eventId);
    const { assignments, roleByUser } = await this.repo.listScopedEventManagers(
      scope.organisationId,
      eventId,
    );
    return assignments.map((a) =>
      mapEventManagerRow(a, roleByUser.get(a.userId) ?? null),
    );
  }

  async assignEventManager(
    scope: TenantScope,
    eventId: string,
    input: AssignEventManagerInput,
    actor: AuditActorContext,
  ): Promise<EventManagerAssignmentItem> {
    return this.db.$transaction(async (tx) => {
      const event = await tx.event.findFirst({
        where: {
          id: eventId,
          organisationId: scope.organisationId,
          deletedAt: null,
        },
        select: { id: true, title: true },
      });

      if (!event) {
        throw new AppError(404, 'EVENT_NOT_FOUND', 'Wedding event not found in this organisation');
      }

      // CRITICAL TENANT CHECK: Target user must be an ACTIVE member of THIS organisation
      const orgMember = await tx.organisationMember.findFirst({
        where: {
          organisationId: scope.organisationId,
          userId: input.userId,
          status: 'ACTIVE',
          deletedAt: null,
        },
        select: { role: true },
      });

      if (!orgMember) {
        throw new AppError(
          404,
          'MEMBER_NOT_IN_ORGANISATION',
          'Target user is not an active staff member of this organisation',
        );
      }

      const duplicate = await tx.eventMember.findFirst({
        where: {
          organisationId: scope.organisationId,
          eventId,
          userId: input.userId,
          role: 'EVENT_MANAGER',
        },
        select: { id: true },
      });

      if (duplicate) {
        throw new AppError(
          409,
          'MANAGER_ALREADY_ASSIGNED',
          'User is already assigned as an Event Manager for this event',
        );
      }

      const created = await tx.eventMember.create({
        data: {
          organisationId: scope.organisationId,
          eventId,
          userId: input.userId,
          role: 'EVENT_MANAGER',
          assignedByUserId: actor.userId,
        },
        include: {
          user: {
            select: {
              fullName: true,
              email: true,
              mobileCountryCode: true,
              mobileNumber: true,
            },
          },
          assignedBy: {
            select: {
              fullName: true,
              email: true,
            },
          },
        },
      });

      await tx.notification.create({
        data: {
          organisationId: scope.organisationId,
          eventId,
          recipientUserId: input.userId,
          type: 'SYSTEM',
          channel: 'IN_APP',
          title: `Assigned to manage ${event.title}`,
          body: `You have been assigned as an Event Manager for ${event.title}.`,
          dataJson: {
            organisationId: scope.organisationId,
            eventId,
          },
        },
      });

      await this.repo.recordAuditLog(tx, {
        actor,
        organisationId: scope.organisationId,
        eventId,
        action: 'EVENT_MANAGER_ASSIGNED',
        entityType: 'EventMember',
        entityId: created.id,
        metadata: {
          assignedUserId: input.userId,
          role: 'EVENT_MANAGER',
        },
      });

      return mapEventManagerRow(created, orgMember.role);
    });
  }

  async removeEventManager(
    scope: TenantScope,
    eventId: string,
    targetUserId: string,
    actor: AuditActorContext,
  ): Promise<{ removed: true }> {
    await this.db.$transaction(async (tx) => {
      const assignment = await tx.eventMember.findFirst({
        where: {
          organisationId: scope.organisationId,
          eventId,
          userId: targetUserId,
          role: 'EVENT_MANAGER',
        },
        select: { id: true },
      });

      if (!assignment) {
        throw new AppError(
          404,
          'MANAGER_ASSIGNMENT_NOT_FOUND',
          'Event manager assignment not found for this event',
        );
      }

      await tx.eventMember.delete({
        where: { id: assignment.id },
      });

      await this.repo.recordAuditLog(tx, {
        actor,
        organisationId: scope.organisationId,
        eventId,
        action: 'EVENT_MANAGER_REMOVED',
        entityType: 'EventMember',
        entityId: assignment.id,
        metadata: { removedUserId: targetUserId },
      });
    });

    return { removed: true };
  }
}
