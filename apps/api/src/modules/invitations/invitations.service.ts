import type { Prisma } from '@prisma/client';
import type {
  EventInvitationItem,
  GuestEventMembershipItem,
  PaginationMeta,
  PublicInvitationPreview,
} from '@wedora/shared-types';
import type {
  CreateEventInvitationInput,
  JoinEventViaInvitationInput,
  ListEventInvitationsQuery,
} from '@wedora/validation';
import type { AppPrismaClient } from '../../config/prisma';
import {
  buildInvitationJoinUrl,
  generateInvitationToken,
  generateQrPngBuffer,
  generateQrSvg,
} from '../../services/qr.service';
import { AppError } from '../../utils/app-error';
import { buildPaginationMeta } from '../../utils/pagination';
import type { AuditActorContext } from '../admin/admin.mapper';

type DbExecutor = Omit<AppPrismaClient, '$transaction'>;

export function mapGuestMembershipRow(row: {
  id: string;
  eventId: string;
  rsvpStatus: GuestEventMembershipItem['rsvpStatus'];
  guestSide: GuestEventMembershipItem['guestSide'];
  matchmakingOptIn: boolean;
  matchmakingConsentAt: Date | null;
  ageVerified18Plus: boolean;
  joinedAt: Date;
  event: {
    slug: string;
    title: string;
    coupleNames: string;
    weddingDate: Date;
    venueName: string | null;
    venueCity: string | null;
    coverImageUrl: string | null;
    storyText: string | null;
    status: GuestEventMembershipItem['eventStatus'];
    matchmakingEnabled: boolean;
    giftsEnabled: boolean;
    organisation: {
      name: string;
    };
  };
}): GuestEventMembershipItem {
  return {
    eventGuestId: row.id,
    eventId: row.eventId,
    eventSlug: row.event.slug,
    eventTitle: row.event.title,
    coupleNames: row.event.coupleNames,
    weddingDate: row.event.weddingDate.toISOString(),
    venueName: row.event.venueName,
    venueCity: row.event.venueCity,
    coverImageUrl: row.event.coverImageUrl,
    storyText: row.event.storyText,
    organisationName: row.event.organisation.name,
    eventStatus: row.event.status,
    matchmakingEnabled: row.event.matchmakingEnabled,
    giftsEnabled: row.event.giftsEnabled,
    rsvpStatus: row.rsvpStatus,
    guestSide: row.guestSide,
    matchmakingOptIn: row.matchmakingOptIn,
    matchmakingConsentAt: row.matchmakingConsentAt
      ? row.matchmakingConsentAt.toISOString()
      : null,
    ageVerified18Plus: row.ageVerified18Plus,
    joinedAt: row.joinedAt.toISOString(),
  };
}

export class InvitationsService {
  constructor(private readonly db: AppPrismaClient) {}

  private async recordAudit(
    executor: DbExecutor,
    params: {
      actor: AuditActorContext;
      organisationId: string;
      eventId: string;
      action: string;
      entityType: string;
      entityId: string;
      metadata?: Record<string, unknown>;
    },
  ): Promise<void> {
    await executor.auditLog.create({
      data: {
        actorUserId: params.actor.userId,
        actorRole: params.actor.role,
        organisationId: params.organisationId,
        eventId: params.eventId,
        action: params.action,
        entityType: params.entityType,
        entityId: params.entityId,
        metadataJson: (params.metadata ?? {}) as Prisma.InputJsonValue,
        ipAddress: params.actor.ipAddress ?? null,
        userAgent: params.actor.userAgent ?? null,
        requestId: params.actor.requestId ?? null,
      },
    });
  }

  private assertValidInvitationState(invitation: {
    isActive: boolean;
    expiresAt: Date | null;
    maxUses: number | null;
    usesCount: number;
    event: {
      deletedAt: Date | null;
      status: string;
      organisation: { deletedAt: Date | null; status: string };
    };
  }): void {
    if (invitation.event.deletedAt !== null) {
      throw new AppError(404, 'EVENT_NOT_FOUND', 'Wedding event is no longer available');
    }

    if (
      invitation.event.organisation.deletedAt !== null ||
      invitation.event.organisation.status !== 'ACTIVE'
    ) {
      throw new AppError(
        403,
        'ORGANISATION_INACTIVE',
        'This wedding organisation is currently inactive',
      );
    }

    if (!invitation.isActive) {
      throw new AppError(410, 'INVITATION_REVOKED', 'This wedding invitation has been revoked');
    }

    if (invitation.expiresAt && invitation.expiresAt.getTime() <= Date.now()) {
      throw new AppError(410, 'INVITATION_EXPIRED', 'This wedding invitation has expired');
    }

    if (invitation.maxUses !== null && invitation.usesCount >= invitation.maxUses) {
      throw new AppError(
        410,
        'INVITATION_LIMIT_REACHED',
        'This invitation link has reached its maximum usage limit',
      );
    }

    if (invitation.event.status !== 'PUBLISHED') {
      throw new AppError(
        403,
        'EVENT_NOT_ACCEPTING_GUESTS',
        'This wedding event is not currently accepting guest registrations',
      );
    }
  }

  // =========================================================================
  // EVENT OPERATIONS: QR INVITATION GENERATION, LISTING & REVOCATION
  // =========================================================================

  async listEventInvitations(
    scope: { eventId: string; organisationId: string },
    query: ListEventInvitationsQuery,
  ): Promise<{ items: EventInvitationItem[]; meta: PaginationMeta }> {
    const where: Prisma.EventInvitationWhereInput = {
      organisationId: scope.organisationId,
      eventId: scope.eventId,
      ...(query.isActive !== undefined ? { isActive: query.isActive } : {}),
      ...(query.search
        ? { label: { contains: query.search, mode: 'insensitive' } }
        : {}),
    };

    const [rows, total] = await Promise.all([
      this.db.eventInvitation.findMany({
        where,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: { createdAt: query.sortOrder },
        include: {
          createdBy: { select: { fullName: true, email: true } },
        },
      }),
      this.db.eventInvitation.count({ where }),
    ]);

    const items = await Promise.all(
      rows.map(async (row) => {
        const joinUrl = buildInvitationJoinUrl(row.token);
        const qrSvg = await generateQrSvg(joinUrl);
        return {
          id: row.id,
          organisationId: row.organisationId,
          eventId: row.eventId,
          token: row.token,
          joinUrl,
          label: row.label,
          qrSvg,
          maxUses: row.maxUses,
          usesCount: row.usesCount,
          expiresAt: row.expiresAt ? row.expiresAt.toISOString() : null,
          isActive: row.isActive,
          createdByName: row.createdBy?.fullName ?? row.createdBy?.email ?? null,
          createdAt: row.createdAt.toISOString(),
        };
      }),
    );

    return {
      items,
      meta: buildPaginationMeta(query.page, query.limit, total),
    };
  }

  async createEventInvitation(
    scope: { eventId: string; organisationId: string },
    input: CreateEventInvitationInput,
    actor: AuditActorContext,
  ): Promise<EventInvitationItem> {
    if (input.expiresAt && input.expiresAt.getTime() <= Date.now()) {
      throw new AppError(400, 'INVALID_EXPIRY', 'Invitation expiry date must be in the future');
    }

    const token = generateInvitationToken();
    const joinUrl = buildInvitationJoinUrl(token);

    const created = await this.db.$transaction(async (tx) => {
      const inv = await tx.eventInvitation.create({
        data: {
          organisationId: scope.organisationId,
          eventId: scope.eventId,
          token,
          label: input.label,
          qrImageUrl: `/api/v1/events/${scope.eventId}/invitations/${token}/qr`,
          maxUses: input.maxUses ?? null,
          expiresAt: input.expiresAt ?? null,
          isActive: true,
          createdByUserId: actor.userId,
        },
        include: {
          createdBy: { select: { fullName: true, email: true } },
        },
      });

      await this.recordAudit(tx, {
        actor,
        organisationId: scope.organisationId,
        eventId: scope.eventId,
        action: 'EVENT_INVITATION_CREATED',
        entityType: 'EventInvitation',
        entityId: inv.id,
        metadata: {
          label: inv.label,
          maxUses: inv.maxUses,
          expiresAt: inv.expiresAt ? inv.expiresAt.toISOString() : null,
        },
      });

      return inv;
    });

    const qrSvg = await generateQrSvg(joinUrl);

    return {
      id: created.id,
      organisationId: created.organisationId,
      eventId: created.eventId,
      token: created.token,
      joinUrl,
      label: created.label,
      qrSvg,
      maxUses: created.maxUses,
      usesCount: created.usesCount,
      expiresAt: created.expiresAt ? created.expiresAt.toISOString() : null,
      isActive: created.isActive,
      createdByName: created.createdBy?.fullName ?? created.createdBy?.email ?? null,
      createdAt: created.createdAt.toISOString(),
    };
  }

  async downloadInvitationQrPng(
    scope: { eventId: string; organisationId: string },
    invId: string,
  ): Promise<{ buffer: Buffer; filename: string }> {
    const invitation = await this.db.eventInvitation.findFirst({
      where: {
        id: invId,
        eventId: scope.eventId,
        organisationId: scope.organisationId,
      },
      select: {
        id: true,
        token: true,
        label: true,
      },
    });

    if (!invitation) {
      throw new AppError(404, 'INVITATION_NOT_FOUND', 'Invitation not found for this event');
    }

    const joinUrl = buildInvitationJoinUrl(invitation.token);
    const buffer = await generateQrPngBuffer(joinUrl);
    const safeLabel = invitation.label
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');

    return {
      buffer,
      filename: `wedora-qr-${safeLabel || invitation.id}.png`,
    };
  }

  async revokeEventInvitation(
    scope: { eventId: string; organisationId: string },
    invId: string,
    actor: AuditActorContext,
  ): Promise<{ id: string; isActive: false }> {
    await this.db.$transaction(async (tx) => {
      const existing = await tx.eventInvitation.findFirst({
        where: {
          id: invId,
          eventId: scope.eventId,
          organisationId: scope.organisationId,
        },
        select: { id: true, isActive: true, label: true },
      });

      if (!existing) {
        throw new AppError(404, 'INVITATION_NOT_FOUND', 'Invitation not found for this event');
      }

      if (existing.isActive) {
        await tx.eventInvitation.update({
          where: { id: invId },
          data: { isActive: false },
        });
      }

      await this.recordAudit(tx, {
        actor,
        organisationId: scope.organisationId,
        eventId: scope.eventId,
        action: 'EVENT_INVITATION_REVOKED',
        entityType: 'EventInvitation',
        entityId: invId,
        metadata: { label: existing.label },
      });
    });

    return { id: invId, isActive: false };
  }

  // =========================================================================
  // PUBLIC PREVIEW & AUTHENTICATED GUEST REGISTRATION
  // =========================================================================

  async previewInvitationByToken(token: string): Promise<PublicInvitationPreview> {
    const invitation = await this.db.eventInvitation.findFirst({
      where: { token },
      include: {
        event: {
          include: {
            organisation: {
              select: { name: true, status: true, deletedAt: true },
            },
          },
        },
      },
    });

    if (!invitation) {
      throw new AppError(404, 'INVITATION_NOT_FOUND', 'Invitation link is invalid');
    }

    this.assertValidInvitationState(invitation);

    return {
      token: invitation.token,
      invitationLabel: invitation.label,
      eventId: invitation.event.id,
      eventSlug: invitation.event.slug,
      eventTitle: invitation.event.title,
      coupleNames: invitation.event.coupleNames,
      brideName: invitation.event.brideName,
      groomName: invitation.event.groomName,
      weddingDate: invitation.event.weddingDate.toISOString(),
      venueName: invitation.event.venueName,
      venueCity: invitation.event.venueCity,
      coverImageUrl: invitation.event.coverImageUrl,
      storyText: invitation.event.storyText,
      organisationName: invitation.event.organisation.name,
      matchmakingEnabled: invitation.event.matchmakingEnabled,
      giftsEnabled: invitation.event.giftsEnabled,
    };
  }

  async joinEventByToken(
    token: string,
    userId: string,
    input: JoinEventViaInvitationInput,
    actor: AuditActorContext,
  ): Promise<GuestEventMembershipItem> {
    const joinedGuestId = await this.db.$transaction(async (tx) => {
      const invitation = await tx.eventInvitation.findFirst({
        where: { token },
        include: {
          event: {
            include: {
              organisation: {
                select: { id: true, name: true, status: true, deletedAt: true },
              },
            },
          },
        },
      });

      if (!invitation) {
        throw new AppError(404, 'INVITATION_NOT_FOUND', 'Invitation link is invalid');
      }

      this.assertValidInvitationState(invitation);

      if (input.matchmakingOptIn && !invitation.event.matchmakingEnabled) {
        throw new AppError(
          400,
          'MATCHMAKING_DISABLED',
          'Matchmaking is not enabled for this wedding event',
        );
      }

      if (input.matchmakingOptIn && !input.ageVerified18Plus) {
        throw new AppError(
          400,
          'AGE_VERIFICATION_REQUIRED',
          'You must confirm you are aged 18 or above to join matchmaking',
        );
      }

      await tx.user.update({
        where: { id: userId },
        data: {
          fullName: input.fullName,
          dpdpConsentAt: new Date(),
          dpdpConsentVersion: '2026-01',
        },
      });

      const existingGuest = await tx.eventGuest.findFirst({
        where: {
          eventId: invitation.eventId,
          userId,
        },
      });

      if (existingGuest && existingGuest.deletedAt === null && existingGuest.status !== 'ACTIVE') {
        throw new AppError(
          403,
          'GUEST_ACCESS_REVOKED',
          'Your guest access to this wedding event has been suspended or removed',
        );
      }

      const consentTimestamp = input.matchmakingOptIn ? new Date() : null;

      let eventGuestRecord;
      if (existingGuest && existingGuest.deletedAt === null) {
        eventGuestRecord = await tx.eventGuest.update({
          where: { id: existingGuest.id },
          data: {
            rsvpStatus: input.rsvpStatus,
            guestSide: input.guestSide,
            matchmakingOptIn: input.matchmakingOptIn,
            ageVerified18Plus: input.ageVerified18Plus,
            matchmakingConsentAt: consentTimestamp,
          },
        });
      } else {
        await tx.eventInvitation.update({
          where: { id: invitation.id },
          data: { usesCount: invitation.usesCount + 1 },
        });

        eventGuestRecord = existingGuest
          ? await tx.eventGuest.update({
              where: { id: existingGuest.id },
              data: {
                invitationId: invitation.id,
                rsvpStatus: input.rsvpStatus,
                guestSide: input.guestSide,
                matchmakingOptIn: input.matchmakingOptIn,
                ageVerified18Plus: input.ageVerified18Plus,
                matchmakingConsentAt: consentTimestamp,
                status: 'ACTIVE',
                deletedAt: null,
                joinedAt: new Date(),
              },
            })
          : await tx.eventGuest.create({
              data: {
                organisationId: invitation.organisationId,
                eventId: invitation.eventId,
                userId,
                invitationId: invitation.id,
                role: 'GUEST',
                rsvpStatus: input.rsvpStatus,
                guestSide: input.guestSide,
                matchmakingOptIn: input.matchmakingOptIn,
                ageVerified18Plus: input.ageVerified18Plus,
                matchmakingConsentAt: consentTimestamp,
                status: 'ACTIVE',
              },
            });
      }

      await this.recordAudit(tx, {
        actor,
        organisationId: invitation.organisationId,
        eventId: invitation.eventId,
        action: 'GUEST_JOINED_EVENT',
        entityType: 'EventGuest',
        entityId: eventGuestRecord.id,
        metadata: {
          invitationId: invitation.id,
          rsvpStatus: input.rsvpStatus,
          guestSide: input.guestSide,
          matchmakingOptIn: input.matchmakingOptIn,
          ageVerified18Plus: input.ageVerified18Plus,
        },
      });

      return eventGuestRecord.id;
    });

    const fullGuest = await this.db.eventGuest.findFirst({
      where: { id: joinedGuestId },
      include: {
        event: {
          include: {
            organisation: { select: { name: true } },
          },
        },
      },
    });

    if (!fullGuest) {
      throw new AppError(500, 'GUEST_LOOKUP_FAILED', 'Unable to load guest membership');
    }

    return mapGuestMembershipRow(fullGuest);
  }
}
