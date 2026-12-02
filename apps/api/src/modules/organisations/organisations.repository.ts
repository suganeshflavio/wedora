import type { Prisma } from '@prisma/client';
import type { OrgMemberRole } from '@wedora/shared-types';
import type { OrgEventsQuery, OrgStaffQuery } from '@wedora/validation';
import type { AppPrismaClient } from '../../config/prisma';
import type { AuditActorContext } from '../admin/admin.mapper';

type DbExecutor = Omit<AppPrismaClient, '$transaction'>;

export interface TenantScope {
  organisationId: string;
  orgRole: OrgMemberRole;
  userId: string;
}

export class OrganisationsRepository {
  constructor(private readonly db: AppPrismaClient) {}

  async recordAuditLog(
    executor: DbExecutor,
    params: {
      actor: AuditActorContext;
      organisationId: string;
      eventId?: string | null;
      action: string;
      entityType: string;
      entityId?: string | null;
      metadata?: Record<string, unknown>;
    },
  ): Promise<void> {
    await executor.auditLog.create({
      data: {
        actorUserId: params.actor.userId,
        actorRole: params.actor.role,
        organisationId: params.organisationId,
        eventId: params.eventId ?? null,
        action: params.action,
        entityType: params.entityType,
        entityId: params.entityId ?? null,
        metadataJson: (params.metadata ?? {}) as Prisma.InputJsonValue,
        ipAddress: params.actor.ipAddress ?? null,
        userAgent: params.actor.userAgent ?? null,
        requestId: params.actor.requestId ?? null,
      },
    });
  }

  async listUserOrganisationMemberships(userId: string) {
    return this.db.organisationMember.findMany({
      where: {
        userId,
        deletedAt: null,
        status: { in: ['ACTIVE', 'INVITED'] },
        organisation: { deletedAt: null },
      },
      orderBy: { createdAt: 'asc' },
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
  }

  async findScopedOrganisationProfile(organisationId: string) {
    const [org, totalEvents, publishedEvents, staffMembers] = await Promise.all([
      this.db.organisation.findFirst({
        where: { id: organisationId, deletedAt: null },
        include: {
          subscriptions: {
            where: { status: { in: ['ACTIVE', 'TRIAL', 'PAST_DUE'] } },
            orderBy: { createdAt: 'desc' },
            take: 1,
            include: {
              plan: { select: { code: true, name: true } },
            },
          },
        },
      }),
      this.db.event.count({
        where: { organisationId, deletedAt: null },
      }),
      this.db.event.count({
        where: { organisationId, status: 'PUBLISHED', deletedAt: null },
      }),
      this.db.organisationMember.count({
        where: { organisationId, deletedAt: null, status: { in: ['ACTIVE', 'INVITED'] } },
      }),
    ]);

    return {
      org,
      counts: {
        events: totalEvents,
        publishedEvents,
        staffMembers,
      },
    };
  }

  async listScopedStaff(organisationId: string, query: OrgStaffQuery) {
    const where: Prisma.OrganisationMemberWhereInput = {
      organisationId,
      deletedAt: null,
      ...(query.role ? { role: query.role } : {}),
      ...(query.status ? { status: query.status } : {}),
      ...(query.search
        ? {
            OR: [
              { user: { fullName: { contains: query.search, mode: 'insensitive' } } },
              { user: { email: { contains: query.search, mode: 'insensitive' } } },
            ],
          }
        : {}),
    };

    const allowedSort = new Set(['createdAt', 'role', 'status']);
    const sortField = allowedSort.has(query.sortBy) ? query.sortBy : 'createdAt';

    const [items, total, eventAssignments] = await Promise.all([
      this.db.organisationMember.findMany({
        where,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: { [sortField]: query.sortOrder },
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
      }),
      this.db.organisationMember.count({ where }),
      this.db.eventMember.findMany({
        where: {
          organisationId,
          role: 'EVENT_MANAGER',
          event: { deletedAt: null },
        },
        select: { userId: true },
      }),
    ]);

    const assignmentCounts = new Map<string, number>();
    for (const em of eventAssignments) {
      assignmentCounts.set(em.userId, (assignmentCounts.get(em.userId) ?? 0) + 1);
    }

    return { items, total, assignmentCounts };
  }

  async listScopedEvents(scope: TenantScope, query: OrgEventsQuery) {
    const where: Prisma.EventWhereInput = {
      organisationId: scope.organisationId,
      deletedAt: null,
      ...(query.status ? { status: query.status } : {}),
      ...(query.matchmakingEnabled !== undefined
        ? { matchmakingEnabled: query.matchmakingEnabled }
        : {}),
      ...(query.giftsEnabled !== undefined ? { giftsEnabled: query.giftsEnabled } : {}),
      ...(scope.orgRole === 'EVENT_MANAGER'
        ? {
            eventMembers: {
              some: {
                organisationId: scope.organisationId,
                userId: scope.userId,
                role: 'EVENT_MANAGER',
              },
            },
          }
        : {}),
      ...(query.search
        ? {
            OR: [
              { title: { contains: query.search, mode: 'insensitive' } },
              { coupleNames: { contains: query.search, mode: 'insensitive' } },
              { venueCity: { contains: query.search, mode: 'insensitive' } },
              { slug: { contains: query.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const allowedSort = new Set(['createdAt', 'weddingDate', 'title', 'status']);
    const sortField = allowedSort.has(query.sortBy) ? query.sortBy : 'weddingDate';

    const [items, total] = await Promise.all([
      this.db.event.findMany({
        where,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: { [sortField]: query.sortOrder },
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
      this.db.event.count({ where }),
    ]);

    return { items, total };
  }

  async findScopedEventById(organisationId: string, eventId: string) {
    return this.db.event.findFirst({
      where: {
        id: eventId,
        organisationId,
        deletedAt: null,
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
  }

  async listScopedEventManagers(organisationId: string, eventId: string) {
    const [assignments, orgMembers] = await Promise.all([
      this.db.eventMember.findMany({
        where: {
          organisationId,
          eventId,
          role: 'EVENT_MANAGER',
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
          assignedBy: {
            select: {
              fullName: true,
              email: true,
            },
          },
        },
      }),
      this.db.organisationMember.findMany({
        where: {
          organisationId,
          deletedAt: null,
        },
        select: {
          userId: true,
          role: true,
        },
      }),
    ]);

    const roleByUser = new Map<string, OrgMemberRole>(
      orgMembers.map((m) => [m.userId, m.role]),
    );

    return { assignments, roleByUser };
  }
}
