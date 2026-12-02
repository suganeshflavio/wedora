import type { Prisma } from '@prisma/client';
import type {
  AdminAuditLogItem,
  AdminEventItem,
  AdminOrganisationDetail,
  AdminOrganisationItem,
  AdminOwnerInvitationItem,
  AdminPlatformAnalyticsOverview,
  AdminSubscriptionItem,
  AdminSubscriptionPlanItem,
  PaginationMeta,
} from '@wedora/shared-types';
import type {
  AdminAnalyticsQuery,
  AdminAuditLogsQuery,
  AdminCreateEventInput,
  AdminEventsQuery,
  AdminOrganisationsQuery,
  AdminSubscriptionsQuery,
  AdminUpdateEventStatusInput,
  CreateOrganisationInput,
  CreateSubscriptionInput,
  CreateSubscriptionPlanInput,
  InviteOrganisationOwnerInput,
  UpdateOrganisationInput,
  UpdateOrganisationStatusInput,
  UpdateSubscriptionInput,
  UpdateSubscriptionPlanInput,
} from '@wedora/validation';
import type { AppPrismaClient } from '../../config/prisma';
import { AppError } from '../../utils/app-error';
import { buildPaginationMeta } from '../../utils/pagination';
import {
  type AuditActorContext,
  mapAuditLogRow,
  mapEventRow,
  mapOrganisationRow,
  mapOwnerInvitationRow,
  mapSubscriptionPlanRow,
  mapSubscriptionRow,
  slugifyText,
} from './admin.mapper';
import { AdminRepository } from './admin.repository';

type DbExecutor = Omit<AppPrismaClient, '$transaction'>;

function computePeriodEnd(start: Date, billingCycle: 'MONTHLY' | 'ANNUAL'): Date {
  const end = new Date(start.getTime());
  if (billingCycle === 'ANNUAL') {
    end.setUTCFullYear(end.getUTCFullYear() + 1);
  } else {
    end.setUTCMonth(end.getUTCMonth() + 1);
  }
  return end;
}

export class AdminService {
  private readonly repo: AdminRepository;

  constructor(private readonly db: AppPrismaClient) {
    this.repo = new AdminRepository(db);
  }

  private async ensureUniqueOrgSlug(
    executor: DbExecutor,
    preferred: string,
    excludeOrgId?: string,
  ): Promise<string> {
    const base = slugifyText(preferred) || 'wedora-organisation';
    const existing = await executor.organisation.findFirst({
      where: {
        slug: base,
        ...(excludeOrgId ? { NOT: { id: excludeOrgId } } : {}),
      },
      select: { id: true },
    });

    if (!existing) {
      return base;
    }

    const suffix = Math.random().toString(36).slice(2, 7);
    return `${base}-${suffix}`;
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

    if (!existing) {
      return base;
    }

    const suffix = Math.random().toString(36).slice(2, 7);
    return `${base}-${suffix}`;
  }

  private async inviteOwnerInTx(
    executor: DbExecutor,
    organisationId: string,
    organisationName: string,
    input: InviteOrganisationOwnerInput,
    actor: AuditActorContext,
  ): Promise<AdminOwnerInvitationItem> {
    const normalizedEmail = input.email.toLowerCase();

    let targetUser = await executor.user.findFirst({
      where: { email: normalizedEmail, deletedAt: null },
      select: { id: true, mobileNumber: true },
    });

    if (!targetUser) {
      if (input.mobileNumber) {
        const mobileConflict = await executor.user.findFirst({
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

      targetUser = await executor.user.create({
        data: {
          email: normalizedEmail,
          fullName: input.fullName,
          mobileCountryCode: input.mobileCountryCode ?? '+91',
          mobileNumber: input.mobileNumber ?? null,
          globalRole: 'USER',
          isActive: true,
        },
        select: { id: true, mobileNumber: true },
      });
    }

    const existingMembership = await executor.organisationMember.findFirst({
      where: {
        organisationId,
        userId: targetUser.id,
      },
    });

    if (
      existingMembership &&
      existingMembership.deletedAt === null &&
      existingMembership.role === 'ORG_OWNER' &&
      existingMembership.status === 'ACTIVE'
    ) {
      throw new AppError(
        409,
        'ALREADY_ORG_OWNER',
        'This user is already an active owner of the organisation',
      );
    }

    const memberRecord = existingMembership
      ? await executor.organisationMember.update({
          where: { id: existingMembership.id },
          data: {
            role: 'ORG_OWNER',
            status: 'INVITED',
            invitedByUserId: actor.userId,
            deletedAt: null,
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
      : await executor.organisationMember.create({
          data: {
            organisationId,
            userId: targetUser.id,
            role: 'ORG_OWNER',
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

    await executor.notification.create({
      data: {
        organisationId,
        recipientUserId: targetUser.id,
        type: 'STAFF_INVITE',
        channel: 'EMAIL',
        title: `Invitation to manage ${organisationName} on Wedora`,
        body: `You have been invited as Organisation Owner for ${organisationName}.`,
        dataJson: {
          organisationId,
          organisationName,
          role: 'ORG_OWNER',
          memberId: memberRecord.id,
        },
      },
    });

    await this.repo.recordAuditLog(executor, {
      actor,
      action: 'ORG_OWNER_INVITED',
      entityType: 'OrganisationMember',
      entityId: memberRecord.id,
      organisationId,
      metadata: {
        invitedEmail: normalizedEmail,
        invitedUserId: targetUser.id,
        role: 'ORG_OWNER',
      },
    });

    return mapOwnerInvitationRow(memberRecord);
  }

  // =========================================================================
  // ORGANISATION CRUD, STATUS & OWNER INVITATIONS
  // =========================================================================

  async listOrganisations(
    query: AdminOrganisationsQuery,
  ): Promise<{ items: AdminOrganisationItem[]; meta: PaginationMeta }> {
    const { items, total } = await this.repo.listOrganisations(query);
    return {
      items: items.map(mapOrganisationRow),
      meta: buildPaginationMeta(query.page, query.limit, total),
    };
  }

  async getOrganisationDetail(orgId: string): Promise<AdminOrganisationDetail> {
    const org = await this.repo.findOrganisationById(orgId);
    if (!org) {
      throw new AppError(404, 'ORGANISATION_NOT_FOUND', 'Organisation not found');
    }

    const base = mapOrganisationRow({
      ...org,
      subscriptions: org.subscriptions.filter((s) =>
        ['ACTIVE', 'TRIAL', 'PAST_DUE'].includes(s.status),
      ),
    });

    return {
      ...base,
      owners: org.members.map(mapOwnerInvitationRow),
      subscriptions: org.subscriptions.map(mapSubscriptionRow),
      recentEvents: org.events.map(mapEventRow),
    };
  }

  async createOrganisation(
    input: CreateOrganisationInput,
    actor: AuditActorContext,
  ): Promise<AdminOrganisationDetail> {
    const createdOrgId = await this.db.$transaction(async (tx) => {
      if (input.slug) {
        const slugTaken = await tx.organisation.findFirst({
          where: { slug: input.slug },
          select: { id: true },
        });
        if (slugTaken) {
          throw new AppError(409, 'SLUG_CONFLICT', 'Organisation slug is already in use');
        }
      }

      const resolvedSlug = input.slug ?? (await this.ensureUniqueOrgSlug(tx, input.name));

      const org = await tx.organisation.create({
        data: {
          name: input.name,
          slug: resolvedSlug,
          legalName: input.legalName ?? null,
          gstin: input.gstin ?? null,
          supportEmail: input.supportEmail ?? null,
          supportPhone: input.supportPhone ?? null,
          logoUrl: input.logoUrl ?? null,
          status: input.status,
        },
      });

      await this.repo.recordAuditLog(tx, {
        actor,
        action: 'ORG_CREATED',
        entityType: 'Organisation',
        entityId: org.id,
        organisationId: org.id,
        metadata: {
          name: org.name,
          slug: org.slug,
          status: org.status,
        },
      });

      if (input.initialOwner) {
        await this.inviteOwnerInTx(tx, org.id, org.name, input.initialOwner, actor);
      }

      if (input.initialSubscription) {
        const plan = await tx.subscriptionPlan.findFirst({
          where: { id: input.initialSubscription.planId, isActive: true },
        });
        if (!plan) {
          throw new AppError(404, 'PLAN_NOT_FOUND', 'Selected subscription plan not found');
        }
        const periodStart = new Date();
        const periodEnd = computePeriodEnd(periodStart, input.initialSubscription.billingCycle);

        const subscription = await tx.subscription.create({
          data: {
            organisationId: org.id,
            planId: plan.id,
            billingCycle: input.initialSubscription.billingCycle,
            status: input.initialSubscription.status,
            currentPeriodStart: periodStart,
            currentPeriodEnd: periodEnd,
          },
        });

        await this.repo.recordAuditLog(tx, {
          actor,
          action: 'SUBSCRIPTION_ASSIGNED',
          entityType: 'Subscription',
          entityId: subscription.id,
          organisationId: org.id,
          metadata: {
            planCode: plan.code,
            billingCycle: subscription.billingCycle,
            status: subscription.status,
          },
        });
      }

      return org.id;
    });

    return this.getOrganisationDetail(createdOrgId);
  }

  async updateOrganisation(
    orgId: string,
    input: UpdateOrganisationInput,
    actor: AuditActorContext,
  ): Promise<AdminOrganisationDetail> {
    await this.db.$transaction(async (tx) => {
      const existing = await tx.organisation.findFirst({
        where: { id: orgId, deletedAt: null },
      });
      if (!existing) {
        throw new AppError(404, 'ORGANISATION_NOT_FOUND', 'Organisation not found');
      }

      if (input.slug && input.slug !== existing.slug) {
        const conflict = await tx.organisation.findFirst({
          where: { slug: input.slug, NOT: { id: orgId } },
          select: { id: true },
        });
        if (conflict) {
          throw new AppError(409, 'SLUG_CONFLICT', 'Organisation slug is already in use');
        }
      }

      await tx.organisation.update({
        where: { id: orgId },
        data: {
          ...(input.name !== undefined ? { name: input.name } : {}),
          ...(input.slug !== undefined ? { slug: input.slug } : {}),
          ...(input.legalName !== undefined ? { legalName: input.legalName } : {}),
          ...(input.gstin !== undefined ? { gstin: input.gstin } : {}),
          ...(input.supportEmail !== undefined ? { supportEmail: input.supportEmail } : {}),
          ...(input.supportPhone !== undefined ? { supportPhone: input.supportPhone } : {}),
          ...(input.logoUrl !== undefined ? { logoUrl: input.logoUrl } : {}),
          ...(input.gatewayKycStatus !== undefined
            ? { gatewayKycStatus: input.gatewayKycStatus }
            : {}),
        },
      });

      await this.repo.recordAuditLog(tx, {
        actor,
        action: 'ORG_UPDATED',
        entityType: 'Organisation',
        entityId: orgId,
        organisationId: orgId,
        metadata: {
          updatedFields: Object.keys(input),
        },
      });
    });

    return this.getOrganisationDetail(orgId);
  }

  async updateOrganisationStatus(
    orgId: string,
    input: UpdateOrganisationStatusInput,
    actor: AuditActorContext,
  ): Promise<AdminOrganisationDetail> {
    await this.db.$transaction(async (tx) => {
      const existing = await tx.organisation.findFirst({
        where: { id: orgId, deletedAt: null },
        select: { id: true, status: true, name: true },
      });
      if (!existing) {
        throw new AppError(404, 'ORGANISATION_NOT_FOUND', 'Organisation not found');
      }

      await tx.organisation.update({
        where: { id: orgId },
        data: { status: input.status },
      });

      const action =
        input.status === 'SUSPENDED'
          ? 'ORG_SUSPENDED'
          : input.status === 'ACTIVE'
            ? 'ORG_ACTIVATED'
            : 'ORG_STATUS_UPDATED';

      await this.repo.recordAuditLog(tx, {
        actor,
        action,
        entityType: 'Organisation',
        entityId: orgId,
        organisationId: orgId,
        metadata: {
          previousStatus: existing.status,
          newStatus: input.status,
          reason: input.reason ?? null,
        },
      });
    });

    return this.getOrganisationDetail(orgId);
  }

  async deleteOrganisation(orgId: string, actor: AuditActorContext): Promise<{ deleted: true }> {
    await this.db.$transaction(async (tx) => {
      const existing = await tx.organisation.findFirst({
        where: { id: orgId, deletedAt: null },
        select: { id: true, name: true, slug: true },
      });
      if (!existing) {
        throw new AppError(404, 'ORGANISATION_NOT_FOUND', 'Organisation not found');
      }

      await tx.organisation.update({
        where: { id: orgId },
        data: {
          deletedAt: new Date(),
          status: 'SUSPENDED',
        },
      });

      await this.repo.recordAuditLog(tx, {
        actor,
        action: 'ORG_DELETED',
        entityType: 'Organisation',
        entityId: orgId,
        organisationId: orgId,
        metadata: {
          name: existing.name,
          slug: existing.slug,
        },
      });
    });

    return { deleted: true };
  }

  async listOwnerInvitations(orgId: string): Promise<AdminOwnerInvitationItem[]> {
    const org = await this.db.organisation.findFirst({
      where: { id: orgId, deletedAt: null },
      select: { id: true },
    });
    if (!org) {
      throw new AppError(404, 'ORGANISATION_NOT_FOUND', 'Organisation not found');
    }

    const rows = await this.db.organisationMember.findMany({
      where: {
        organisationId: orgId,
        role: 'ORG_OWNER',
        deletedAt: null,
      },
      orderBy: { createdAt: 'desc' },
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

    return rows.map(mapOwnerInvitationRow);
  }

  async inviteOrganisationOwner(
    orgId: string,
    input: InviteOrganisationOwnerInput,
    actor: AuditActorContext,
  ): Promise<AdminOwnerInvitationItem> {
    return this.db.$transaction(async (tx) => {
      const org = await tx.organisation.findFirst({
        where: { id: orgId, deletedAt: null },
        select: { id: true, name: true },
      });
      if (!org) {
        throw new AppError(404, 'ORGANISATION_NOT_FOUND', 'Organisation not found');
      }

      return this.inviteOwnerInTx(tx, org.id, org.name, input, actor);
    });
  }

  async revokeOwnerInvitation(
    orgId: string,
    memberId: string,
    actor: AuditActorContext,
  ): Promise<{ revoked: true }> {
    await this.db.$transaction(async (tx) => {
      const member = await tx.organisationMember.findFirst({
        where: {
          id: memberId,
          organisationId: orgId,
          role: 'ORG_OWNER',
          deletedAt: null,
        },
      });

      if (!member) {
        throw new AppError(404, 'INVITATION_NOT_FOUND', 'Owner invitation not found');
      }

      await tx.organisationMember.update({
        where: { id: memberId },
        data: { deletedAt: new Date() },
      });

      await this.repo.recordAuditLog(tx, {
        actor,
        action: 'ORG_OWNER_INVITATION_REVOKED',
        entityType: 'OrganisationMember',
        entityId: memberId,
        organisationId: orgId,
        metadata: {
          revokedUserId: member.userId,
        },
      });
    });

    return { revoked: true };
  }

  // =========================================================================
  // SUBSCRIPTION PLANS & ORGANISATION SUBSCRIPTIONS
  // =========================================================================

  async listSubscriptionPlans(): Promise<AdminSubscriptionPlanItem[]> {
    const plans = await this.db.subscriptionPlan.findMany({
      orderBy: { monthlyPricePaise: 'asc' },
      include: {
        _count: {
          select: {
            subscriptions: {
              where: { status: { in: ['ACTIVE', 'TRIAL'] } },
            },
          },
        },
      },
    });
    return plans.map(mapSubscriptionPlanRow);
  }

  async createSubscriptionPlan(
    input: CreateSubscriptionPlanInput,
    actor: AuditActorContext,
  ): Promise<AdminSubscriptionPlanItem> {
    return this.db.$transaction(async (tx) => {
      const existing = await tx.subscriptionPlan.findFirst({
        where: { code: input.code },
        select: { id: true },
      });
      if (existing) {
        throw new AppError(409, 'PLAN_CODE_CONFLICT', 'Subscription plan code already exists');
      }

      const plan = await tx.subscriptionPlan.create({
        data: {
          code: input.code,
          name: input.name,
          description: input.description ?? null,
          monthlyPricePaise: input.monthlyPricePaise,
          annualPricePaise: input.annualPricePaise,
          maxEventsPerYear: input.maxEventsPerYear,
          maxGuestsPerEvent: input.maxGuestsPerEvent,
          featuresJson: input.features as Prisma.InputJsonValue,
          isActive: input.isActive,
        },
        include: {
          _count: {
            select: { subscriptions: true },
          },
        },
      });

      await this.repo.recordAuditLog(tx, {
        actor,
        action: 'SUBSCRIPTION_PLAN_CREATED',
        entityType: 'SubscriptionPlan',
        entityId: plan.id,
        metadata: { code: plan.code, name: plan.name },
      });

      return mapSubscriptionPlanRow(plan);
    });
  }

  async updateSubscriptionPlan(
    planId: string,
    input: UpdateSubscriptionPlanInput,
    actor: AuditActorContext,
  ): Promise<AdminSubscriptionPlanItem> {
    return this.db.$transaction(async (tx) => {
      const existing = await tx.subscriptionPlan.findFirst({
        where: { id: planId },
      });
      if (!existing) {
        throw new AppError(404, 'PLAN_NOT_FOUND', 'Subscription plan not found');
      }

      const updated = await tx.subscriptionPlan.update({
        where: { id: planId },
        data: {
          ...(input.name !== undefined ? { name: input.name } : {}),
          ...(input.description !== undefined ? { description: input.description } : {}),
          ...(input.monthlyPricePaise !== undefined
            ? { monthlyPricePaise: input.monthlyPricePaise }
            : {}),
          ...(input.annualPricePaise !== undefined
            ? { annualPricePaise: input.annualPricePaise }
            : {}),
          ...(input.maxEventsPerYear !== undefined
            ? { maxEventsPerYear: input.maxEventsPerYear }
            : {}),
          ...(input.maxGuestsPerEvent !== undefined
            ? { maxGuestsPerEvent: input.maxGuestsPerEvent }
            : {}),
          ...(input.features !== undefined
            ? { featuresJson: input.features as Prisma.InputJsonValue }
            : {}),
          ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
        },
        include: {
          _count: {
            select: {
              subscriptions: {
                where: { status: { in: ['ACTIVE', 'TRIAL'] } },
              },
            },
          },
        },
      });

      await this.repo.recordAuditLog(tx, {
        actor,
        action: 'SUBSCRIPTION_PLAN_UPDATED',
        entityType: 'SubscriptionPlan',
        entityId: planId,
        metadata: { updatedFields: Object.keys(input) },
      });

      return mapSubscriptionPlanRow(updated);
    });
  }

  async listSubscriptions(
    query: AdminSubscriptionsQuery,
  ): Promise<{ items: AdminSubscriptionItem[]; meta: PaginationMeta }> {
    const { items, total } = await this.repo.listSubscriptions(query);
    return {
      items: items.map(mapSubscriptionRow),
      meta: buildPaginationMeta(query.page, query.limit, total),
    };
  }

  async createSubscription(
    input: CreateSubscriptionInput,
    actor: AuditActorContext,
  ): Promise<AdminSubscriptionItem> {
    return this.db.$transaction(async (tx) => {
      const org = await tx.organisation.findFirst({
        where: { id: input.organisationId, deletedAt: null },
        select: { id: true, name: true },
      });
      if (!org) {
        throw new AppError(404, 'ORGANISATION_NOT_FOUND', 'Organisation not found');
      }

      const plan = await tx.subscriptionPlan.findFirst({
        where: { id: input.planId, isActive: true },
      });
      if (!plan) {
        throw new AppError(404, 'PLAN_NOT_FOUND', 'Active subscription plan not found');
      }

      if (input.status === 'ACTIVE' || input.status === 'TRIAL') {
        await tx.subscription.updateMany({
          where: {
            organisationId: org.id,
            status: { in: ['ACTIVE', 'TRIAL'] },
          },
          data: { status: 'CANCELLED' },
        });
      }

      const periodStart = input.currentPeriodStart ?? new Date();
      const periodEnd =
        input.currentPeriodEnd ?? computePeriodEnd(periodStart, input.billingCycle);

      const created = await tx.subscription.create({
        data: {
          organisationId: org.id,
          planId: plan.id,
          billingCycle: input.billingCycle,
          status: input.status,
          currentPeriodStart: periodStart,
          currentPeriodEnd: periodEnd,
          cancelAtPeriodEnd: input.cancelAtPeriodEnd,
        },
        include: {
          organisation: { select: { name: true, slug: true } },
          plan: { select: { code: true, name: true } },
        },
      });

      await this.repo.recordAuditLog(tx, {
        actor,
        action: 'SUBSCRIPTION_ASSIGNED',
        entityType: 'Subscription',
        entityId: created.id,
        organisationId: org.id,
        metadata: {
          planCode: plan.code,
          billingCycle: created.billingCycle,
          status: created.status,
        },
      });

      return mapSubscriptionRow(created);
    });
  }

  async updateSubscription(
    subscriptionId: string,
    input: UpdateSubscriptionInput,
    actor: AuditActorContext,
  ): Promise<AdminSubscriptionItem> {
    return this.db.$transaction(async (tx) => {
      const existing = await tx.subscription.findFirst({
        where: { id: subscriptionId },
      });
      if (!existing) {
        throw new AppError(404, 'SUBSCRIPTION_NOT_FOUND', 'Subscription not found');
      }

      if (input.planId) {
        const plan = await tx.subscriptionPlan.findFirst({
          where: { id: input.planId },
          select: { id: true },
        });
        if (!plan) {
          throw new AppError(404, 'PLAN_NOT_FOUND', 'Subscription plan not found');
        }
      }

      const updated = await tx.subscription.update({
        where: { id: subscriptionId },
        data: {
          ...(input.planId !== undefined ? { planId: input.planId } : {}),
          ...(input.billingCycle !== undefined ? { billingCycle: input.billingCycle } : {}),
          ...(input.status !== undefined ? { status: input.status } : {}),
          ...(input.currentPeriodEnd !== undefined
            ? { currentPeriodEnd: input.currentPeriodEnd }
            : {}),
          ...(input.cancelAtPeriodEnd !== undefined
            ? { cancelAtPeriodEnd: input.cancelAtPeriodEnd }
            : {}),
        },
        include: {
          organisation: { select: { name: true, slug: true } },
          plan: { select: { code: true, name: true } },
        },
      });

      await this.repo.recordAuditLog(tx, {
        actor,
        action: 'SUBSCRIPTION_UPDATED',
        entityType: 'Subscription',
        entityId: subscriptionId,
        organisationId: existing.organisationId,
        metadata: {
          previousStatus: existing.status,
          updatedFields: Object.keys(input),
        },
      });

      return mapSubscriptionRow(updated);
    });
  }

  // =========================================================================
  // GLOBAL EVENTS & AUDIT LOGS
  // =========================================================================

  async listGlobalEvents(
    query: AdminEventsQuery,
  ): Promise<{ items: AdminEventItem[]; meta: PaginationMeta }> {
    const { items, total } = await this.repo.listGlobalEvents(query);
    return {
      items: items.map(mapEventRow),
      meta: buildPaginationMeta(query.page, query.limit, total),
    };
  }

  async createEventForOrganisation(
    input: AdminCreateEventInput,
    actor: AuditActorContext,
  ): Promise<AdminEventItem> {
    return this.db.$transaction(async (tx) => {
      const org = await tx.organisation.findFirst({
        where: { id: input.organisationId, deletedAt: null },
        select: { id: true, name: true },
      });
      if (!org) {
        throw new AppError(404, 'ORGANISATION_NOT_FOUND', 'Organisation not found');
      }

      const slug = await this.ensureUniqueEventSlug(tx, input.title);

      const created = await tx.event.create({
        data: {
          organisationId: org.id,
          slug,
          title: input.title,
          coupleNames: input.coupleNames,
          brideName: input.brideName ?? null,
          groomName: input.groomName ?? null,
          weddingDate: input.weddingDate,
          venueName: input.venueName ?? null,
          venueCity: input.venueCity ?? null,
          status: input.status,
          matchmakingEnabled: input.matchmakingEnabled,
          giftsEnabled: input.giftsEnabled,
          platformFeeBps: input.platformFeeBps,
        },
        include: {
          organisation: { select: { name: true, slug: true } },
          _count: {
            select: {
              eventGuests: { where: { deletedAt: null } },
              giftGoals: { where: { deletedAt: null } },
            },
          },
        },
      });

      await this.repo.recordAuditLog(tx, {
        actor,
        action: 'EVENT_CREATED_BY_ADMIN',
        entityType: 'Event',
        entityId: created.id,
        organisationId: org.id,
        eventId: created.id,
        metadata: {
          title: created.title,
          status: created.status,
        },
      });

      return mapEventRow(created);
    });
  }

  async updateEventStatus(
    eventId: string,
    input: AdminUpdateEventStatusInput,
    actor: AuditActorContext,
  ): Promise<AdminEventItem> {
    return this.db.$transaction(async (tx) => {
      const existing = await tx.event.findFirst({
        where: { id: eventId, deletedAt: null },
        select: { id: true, organisationId: true, status: true },
      });
      if (!existing) {
        throw new AppError(404, 'EVENT_NOT_FOUND', 'Wedding event not found');
      }

      const updated = await tx.event.update({
        where: { id: eventId },
        data: { status: input.status },
        include: {
          organisation: { select: { name: true, slug: true } },
          _count: {
            select: {
              eventGuests: { where: { deletedAt: null } },
              giftGoals: { where: { deletedAt: null } },
            },
          },
        },
      });

      await this.repo.recordAuditLog(tx, {
        actor,
        action: 'EVENT_STATUS_UPDATED_BY_ADMIN',
        entityType: 'Event',
        entityId: eventId,
        organisationId: existing.organisationId,
        eventId,
        metadata: {
          previousStatus: existing.status,
          newStatus: input.status,
          reason: input.reason ?? null,
        },
      });

      return mapEventRow(updated);
    });
  }

  async listAuditLogs(
    query: AdminAuditLogsQuery,
  ): Promise<{ items: AdminAuditLogItem[]; meta: PaginationMeta }> {
    const { items, total } = await this.repo.listAuditLogs(query);
    return {
      items: items.map(mapAuditLogRow),
      meta: buildPaginationMeta(query.page, query.limit, total),
    };
  }

  // =========================================================================
  // PLATFORM ANALYTICS OVERVIEW
  // =========================================================================

  async getPlatformAnalyticsOverview(
    query: AdminAnalyticsQuery,
  ): Promise<AdminPlatformAnalyticsOverview> {
    const windowStart = new Date();
    windowStart.setUTCHours(0, 0, 0, 0);
    windowStart.setUTCDate(windowStart.getUTCDate() - (query.days - 1));

    const [
      totalOrganisations,
      activeOrganisations,
      suspendedOrganisations,
      pendingOrganisations,
      totalEvents,
      publishedEvents,
      totalGuests,
      activeMatchmakingGuests,
      contributionTotals,
      activeSubscriptions,
      recentOrgRows,
      recentEventRows,
      recentTxRows,
      orgsInWindow,
      eventsInWindow,
      guestsInWindow,
      contributionsInWindow,
    ] = await Promise.all([
      this.db.organisation.count({ where: { deletedAt: null } }),
      this.db.organisation.count({ where: { deletedAt: null, status: 'ACTIVE' } }),
      this.db.organisation.count({ where: { deletedAt: null, status: 'SUSPENDED' } }),
      this.db.organisation.count({ where: { deletedAt: null, status: 'PENDING' } }),
      this.db.event.count({ where: { deletedAt: null, organisation: { deletedAt: null } } }),
      this.db.event.count({
        where: { deletedAt: null, status: 'PUBLISHED', organisation: { deletedAt: null } },
      }),
      this.db.eventGuest.count({
        where: { deletedAt: null, event: { deletedAt: null } },
      }),
      this.db.eventGuest.count({
        where: {
          deletedAt: null,
          status: 'ACTIVE',
          matchmakingOptIn: true,
          event: { deletedAt: null },
        },
      }),
      this.db.contribution.aggregate({
        where: { status: 'CAPTURED' },
        _count: { _all: true },
        _sum: { grossAmountPaise: true, platformFeePaise: true },
      }),
      this.db.subscription.count({
        where: { status: { in: ['ACTIVE', 'TRIAL'] }, organisation: { deletedAt: null } },
      }),
      this.db.organisation.findMany({
        where: { deletedAt: null },
        orderBy: { createdAt: 'desc' },
        take: 5,
        include: {
          _count: {
            select: {
              events: { where: { deletedAt: null } },
              members: { where: { deletedAt: null } },
            },
          },
          subscriptions: {
            where: { status: { in: ['ACTIVE', 'TRIAL', 'PAST_DUE'] } },
            orderBy: { createdAt: 'desc' },
            take: 1,
            include: { plan: { select: { code: true, name: true } } },
          },
        },
      }),
      this.db.event.findMany({
        where: { deletedAt: null, organisation: { deletedAt: null } },
        orderBy: { createdAt: 'desc' },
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
        orderBy: { createdAt: 'desc' },
        take: 10,
        include: {
          organisation: { select: { name: true } },
          event: { select: { title: true } },
          giftGoal: { select: { title: true } },
        },
      }),
      this.db.organisation.findMany({
        where: { deletedAt: null, createdAt: { gte: windowStart } },
        select: { createdAt: true },
      }),
      this.db.event.findMany({
        where: { deletedAt: null, createdAt: { gte: windowStart } },
        select: { createdAt: true },
      }),
      this.db.eventGuest.findMany({
        where: { deletedAt: null, createdAt: { gte: windowStart } },
        select: { createdAt: true },
      }),
      this.db.contribution.findMany({
        where: { status: 'CAPTURED', createdAt: { gte: windowStart } },
        select: { createdAt: true, grossAmountPaise: true },
      }),
    ]);

    const seriesMap = new Map<
      string,
      { organisationsCount: number; eventsCount: number; guestsCount: number; contributionsPaise: number }
    >();

    for (let i = 0; i < query.days; i++) {
      const day = new Date(windowStart.getTime());
      day.setUTCDate(windowStart.getUTCDate() + i);
      const key = day.toISOString().slice(0, 10);
      seriesMap.set(key, {
        organisationsCount: 0,
        eventsCount: 0,
        guestsCount: 0,
        contributionsPaise: 0,
      });
    }

    for (const row of orgsInWindow) {
      const entry = seriesMap.get(row.createdAt.toISOString().slice(0, 10));
      if (entry) entry.organisationsCount += 1;
    }
    for (const row of eventsInWindow) {
      const entry = seriesMap.get(row.createdAt.toISOString().slice(0, 10));
      if (entry) entry.eventsCount += 1;
    }
    for (const row of guestsInWindow) {
      const entry = seriesMap.get(row.createdAt.toISOString().slice(0, 10));
      if (entry) entry.guestsCount += 1;
    }
    for (const row of contributionsInWindow) {
      const entry = seriesMap.get(row.createdAt.toISOString().slice(0, 10));
      if (entry) entry.contributionsPaise += row.grossAmountPaise;
    }

    return {
      totals: {
        totalOrganisations,
        activeOrganisations,
        suspendedOrganisations,
        pendingOrganisations,
        totalEvents,
        publishedEvents,
        totalGuests,
        activeMatchmakingGuests,
        totalSuccessfulContributions: contributionTotals._count._all,
        totalContributionVolumePaise: contributionTotals._sum.grossAmountPaise ?? 0,
        platformRevenuePaise: contributionTotals._sum.platformFeePaise ?? 0,
        activeSubscriptions,
      },
      recentOrganisations: recentOrgRows.map(mapOrganisationRow),
      recentEvents: recentEventRows.map(mapEventRow),
      recentTransactions: recentTxRows.map((tx) => ({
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
      activitySeries: Array.from(seriesMap.entries()).map(([date, counts]) => ({
        date,
        ...counts,
      })),
    };
  }
}
