import type { Prisma } from '@prisma/client';
import type {
  AdminAuditLogsQuery,
  AdminEventsQuery,
  AdminOrganisationsQuery,
  AdminSubscriptionsQuery,
} from '@wedora/validation';
import type { AppPrismaClient } from '../../config/prisma';
import type { AuditActorContext } from './admin.mapper';

type DbExecutor = Omit<
  AppPrismaClient,
  '$transaction'
>;

export class AdminRepository {
  constructor(private readonly db: AppPrismaClient) {}

  async recordAuditLog(
    executor: DbExecutor,
    params: {
      actor: AuditActorContext;
      action: string;
      entityType: string;
      entityId?: string | null;
      organisationId?: string | null;
      eventId?: string | null;
      metadata?: Record<string, unknown>;
    },
  ): Promise<void> {
    await executor.auditLog.create({
      data: {
        actorUserId: params.actor.userId,
        actorRole: params.actor.role,
        action: params.action,
        entityType: params.entityType,
        entityId: params.entityId ?? null,
        organisationId: params.organisationId ?? null,
        eventId: params.eventId ?? null,
        metadataJson: (params.metadata ?? {}) as Prisma.InputJsonValue,
        ipAddress: params.actor.ipAddress ?? null,
        userAgent: params.actor.userAgent ?? null,
        requestId: params.actor.requestId ?? null,
      },
    });
  }

  async listOrganisations(query: AdminOrganisationsQuery) {
    const where: Prisma.OrganisationWhereInput = {
      deletedAt: null,
      ...(query.status ? { status: query.status } : {}),
      ...(query.search
        ? {
            OR: [
              { name: { contains: query.search, mode: 'insensitive' } },
              { slug: { contains: query.search, mode: 'insensitive' } },
              { legalName: { contains: query.search, mode: 'insensitive' } },
              { supportEmail: { contains: query.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const allowedSort = new Set(['createdAt', 'updatedAt', 'name', 'status']);
    const sortField = allowedSort.has(query.sortBy) ? query.sortBy : 'createdAt';

    const [items, total] = await Promise.all([
      this.db.organisation.findMany({
        where,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: { [sortField]: query.sortOrder },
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
            include: {
              plan: { select: { code: true, name: true } },
            },
          },
        },
      }),
      this.db.organisation.count({ where }),
    ]);

    return { items, total };
  }

  async findOrganisationById(orgId: string) {
    return this.db.organisation.findFirst({
      where: { id: orgId, deletedAt: null },
      include: {
        _count: {
          select: {
            events: { where: { deletedAt: null } },
            members: { where: { deletedAt: null } },
          },
        },
        subscriptions: {
          orderBy: { createdAt: 'desc' },
          include: {
            organisation: { select: { name: true, slug: true } },
            plan: { select: { code: true, name: true } },
          },
        },
        members: {
          where: { deletedAt: null, role: 'ORG_OWNER' },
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
        },
        events: {
          where: { deletedAt: null },
          orderBy: { weddingDate: 'desc' },
          take: 10,
          include: {
            organisation: { select: { name: true, slug: true } },
            _count: {
              select: {
                eventGuests: { where: { deletedAt: null } },
                giftGoals: { where: { deletedAt: null } },
              },
            },
          },
        },
      },
    });
  }

  async listGlobalEvents(query: AdminEventsQuery) {
    const where: Prisma.EventWhereInput = {
      deletedAt: null,
      organisation: { deletedAt: null },
      ...(query.organisationId ? { organisationId: query.organisationId } : {}),
      ...(query.status ? { status: query.status } : {}),
      ...(query.matchmakingEnabled !== undefined
        ? { matchmakingEnabled: query.matchmakingEnabled }
        : {}),
      ...(query.giftsEnabled !== undefined ? { giftsEnabled: query.giftsEnabled } : {}),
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
    const sortField = allowedSort.has(query.sortBy) ? query.sortBy : 'createdAt';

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

  async listSubscriptions(query: AdminSubscriptionsQuery) {
    const where: Prisma.SubscriptionWhereInput = {
      organisation: { deletedAt: null },
      ...(query.organisationId ? { organisationId: query.organisationId } : {}),
      ...(query.status ? { status: query.status } : {}),
      ...(query.planId ? { planId: query.planId } : {}),
      ...(query.search
        ? {
            OR: [
              { organisation: { name: { contains: query.search, mode: 'insensitive' } } },
              { plan: { name: { contains: query.search, mode: 'insensitive' } } },
            ],
          }
        : {}),
    };

    const allowedSort = new Set(['createdAt', 'currentPeriodEnd', 'status']);
    const sortField = allowedSort.has(query.sortBy) ? query.sortBy : 'createdAt';

    const [items, total] = await Promise.all([
      this.db.subscription.findMany({
        where,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: { [sortField]: query.sortOrder },
        include: {
          organisation: { select: { name: true, slug: true } },
          plan: { select: { code: true, name: true } },
        },
      }),
      this.db.subscription.count({ where }),
    ]);

    return { items, total };
  }

  async listAuditLogs(query: AdminAuditLogsQuery) {
    const where: Prisma.AuditLogWhereInput = {
      ...(query.organisationId ? { organisationId: query.organisationId } : {}),
      ...(query.eventId ? { eventId: query.eventId } : {}),
      ...(query.actorUserId ? { actorUserId: query.actorUserId } : {}),
      ...(query.action ? { action: query.action } : {}),
      ...(query.entityType ? { entityType: query.entityType } : {}),
      ...(query.search
        ? {
            OR: [
              { action: { contains: query.search, mode: 'insensitive' } },
              { entityType: { contains: query.search, mode: 'insensitive' } },
              { entityId: { contains: query.search, mode: 'insensitive' } },
              { actorUser: { email: { contains: query.search, mode: 'insensitive' } } },
              { organisation: { name: { contains: query.search, mode: 'insensitive' } } },
            ],
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      this.db.auditLog.findMany({
        where,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: { createdAt: query.sortOrder },
        include: {
          organisation: { select: { name: true } },
          event: { select: { title: true } },
          actorUser: { select: { fullName: true, email: true } },
        },
      }),
      this.db.auditLog.count({ where }),
    ]);

    return { items, total };
  }
}
