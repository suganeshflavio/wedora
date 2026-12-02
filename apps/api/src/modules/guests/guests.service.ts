import type { Prisma } from '@prisma/client';
import type {
  GuestEventMembershipItem,
  GuestMatchProfileItem,
  MyGuestProfileResponse,
} from '@wedora/shared-types';
import type {
  UpdateGuestEventMembershipInput,
  UpsertGuestProfileInput,
} from '@wedora/validation';
import type { AppPrismaClient } from '../../config/prisma';
import { AppError } from '../../utils/app-error';
import type { AuditActorContext } from '../admin/admin.mapper';
import { mapGuestMembershipRow } from '../invitations/invitations.service';
import { mapOwnGuestProfile } from '../matchmaking/connect.mapper';

export interface GuestEventScope {
  eventId: string;
  organisationId: string;
  eventGuestId: string;
  matchmakingOptIn: boolean;
  ageVerified18Plus: boolean;
}

export class GuestsService {
  constructor(private readonly db: AppPrismaClient) {}

  async listMyJoinedEvents(userId: string): Promise<GuestEventMembershipItem[]> {
    const memberships = await this.db.eventGuest.findMany({
      where: {
        userId,
        status: 'ACTIVE',
        deletedAt: null,
        event: { deletedAt: null },
        organisation: { deletedAt: null, status: 'ACTIVE' },
      },
      orderBy: { joinedAt: 'desc' },
      include: {
        event: {
          include: {
            organisation: { select: { name: true } },
          },
        },
      },
    });

    return memberships.map(mapGuestMembershipRow);
  }

  async getEventMembership(scope: GuestEventScope): Promise<GuestEventMembershipItem> {
    const membership = await this.db.eventGuest.findFirst({
      where: {
        id: scope.eventGuestId,
        eventId: scope.eventId,
        organisationId: scope.organisationId,
        status: 'ACTIVE',
        deletedAt: null,
      },
      include: {
        event: {
          include: {
            organisation: { select: { name: true } },
          },
        },
      },
    });

    if (!membership) {
      throw new AppError(403, 'EVENT_ACCESS_DENIED', 'Guest membership not found for this event');
    }

    return mapGuestMembershipRow(membership);
  }

  async updateEventMembership(
    scope: GuestEventScope,
    input: UpdateGuestEventMembershipInput,
    actor: AuditActorContext,
  ): Promise<GuestEventMembershipItem> {
    await this.db.$transaction(async (tx) => {
      const existing = await tx.eventGuest.findFirst({
        where: {
          id: scope.eventGuestId,
          eventId: scope.eventId,
          organisationId: scope.organisationId,
          status: 'ACTIVE',
          deletedAt: null,
        },
        include: {
          event: { select: { matchmakingEnabled: true } },
        },
      });

      if (!existing) {
        throw new AppError(403, 'EVENT_ACCESS_DENIED', 'Guest membership not found for this event');
      }

      const nextOptIn = input.matchmakingOptIn ?? existing.matchmakingOptIn;
      const nextAgeVerified = input.ageVerified18Plus ?? existing.ageVerified18Plus;

      if (input.matchmakingOptIn === true && !existing.event.matchmakingEnabled) {
        throw new AppError(
          400,
          'MATCHMAKING_DISABLED',
          'Matchmaking is disabled by the organisers for this wedding event',
        );
      }

      if (nextOptIn && !nextAgeVerified) {
        throw new AppError(
          400,
          'AGE_VERIFICATION_REQUIRED',
          'You must confirm you are aged 18 or above to enable matchmaking',
        );
      }

      const nextConsentAt =
        input.matchmakingOptIn === undefined
          ? existing.matchmakingConsentAt
          : input.matchmakingOptIn
            ? existing.matchmakingConsentAt ?? new Date()
            : null;

      await tx.eventGuest.update({
        where: { id: existing.id },
        data: {
          ...(input.rsvpStatus !== undefined ? { rsvpStatus: input.rsvpStatus } : {}),
          ...(input.guestSide !== undefined ? { guestSide: input.guestSide } : {}),
          ...(input.matchmakingOptIn !== undefined
            ? { matchmakingOptIn: input.matchmakingOptIn }
            : {}),
          ...(input.ageVerified18Plus !== undefined
            ? { ageVerified18Plus: input.ageVerified18Plus }
            : {}),
          matchmakingConsentAt: nextConsentAt,
        },
      });

      await tx.auditLog.create({
        data: {
          actorUserId: actor.userId,
          actorRole: 'GUEST',
          organisationId: scope.organisationId,
          eventId: scope.eventId,
          action: 'GUEST_EVENT_CONSENT_UPDATED',
          entityType: 'EventGuest',
          entityId: existing.id,
          metadataJson: {
            previousMatchmakingOptIn: existing.matchmakingOptIn,
            nextMatchmakingOptIn: nextOptIn,
            ageVerified18Plus: nextAgeVerified,
          } as Prisma.InputJsonValue,
          ipAddress: actor.ipAddress ?? null,
          userAgent: actor.userAgent ?? null,
          requestId: actor.requestId ?? null,
        },
      });
    });

    return this.getEventMembership(scope);
  }

  async getEventProfile(scope: GuestEventScope): Promise<MyGuestProfileResponse> {
    const [guest, profile] = await Promise.all([
      this.db.eventGuest.findFirst({
        where: {
          id: scope.eventGuestId,
          eventId: scope.eventId,
          organisationId: scope.organisationId,
          status: 'ACTIVE',
          deletedAt: null,
        },
        include: {
          event: { select: { matchmakingEnabled: true } },
        },
      }),
      this.db.guestProfile.findFirst({
        where: {
          eventGuestId: scope.eventGuestId,
          eventId: scope.eventId,
          organisationId: scope.organisationId,
          deletedAt: null,
        },
        include: {
          eventGuest: { select: { guestSide: true } },
        },
      }),
    ]);

    if (!guest) {
      throw new AppError(403, 'EVENT_ACCESS_DENIED', 'Guest membership not found for this event');
    }

    return {
      eventId: scope.eventId,
      eventGuestId: scope.eventGuestId,
      matchmakingEnabled: guest.event.matchmakingEnabled,
      matchmakingOptIn: guest.matchmakingOptIn,
      ageVerified18Plus: guest.ageVerified18Plus,
      profile: profile ? mapOwnGuestProfile(profile) : null,
    };
  }

  async upsertEventProfile(
    scope: GuestEventScope,
    input: UpsertGuestProfileInput,
    actor: AuditActorContext,
  ): Promise<GuestMatchProfileItem> {
    if (!scope.ageVerified18Plus) {
      throw new AppError(
        403,
        'AGE_VERIFICATION_REQUIRED',
        'Only verified adults aged 18 or above may create a Wedora Connect profile',
      );
    }

    if (!scope.matchmakingOptIn) {
      throw new AppError(
        403,
        'MATCHMAKING_OPT_IN_REQUIRED',
        'Opt into Wedora Connect for this wedding before saving a matchmaking profile',
      );
    }

    if (input.age < 18) {
      throw new AppError(400, 'UNDERAGE_NOT_PERMITTED', 'Minimum age is 18');
    }

    const savedId = await this.db.$transaction(async (tx) => {
      const event = await tx.event.findFirst({
        where: {
          id: scope.eventId,
          organisationId: scope.organisationId,
          deletedAt: null,
        },
        select: { matchmakingEnabled: true },
      });

      if (!event || !event.matchmakingEnabled) {
        throw new AppError(
          403,
          'MATCHMAKING_DISABLED',
          'Matchmaking is disabled for this wedding event',
        );
      }

      const existing = await tx.guestProfile.findFirst({
        where: {
          eventGuestId: scope.eventGuestId,
        },
        select: { id: true },
      });

      const payload = {
        displayName: input.displayName,
        age: input.age,
        gender: input.gender,
        lookingFor: input.lookingFor,
        bio: input.bio ?? null,
        city: input.city ?? null,
        occupation: input.occupation ?? null,
        interests: input.interests,
        photosJson: input.photos as Prisma.InputJsonValue,
        preferredMinAge: input.preferredMinAge,
        preferredMaxAge: input.preferredMaxAge,
        preferredSides: input.preferredSides,
        showInDiscovery: input.showInDiscovery,
        showAge: input.showAge,
        isProfileComplete: true,
        deletedAt: null,
      };

      const record = existing
        ? await tx.guestProfile.update({
            where: { id: existing.id },
            data: payload,
            select: { id: true },
          })
        : await tx.guestProfile.create({
            data: {
              organisationId: scope.organisationId,
              eventId: scope.eventId,
              eventGuestId: scope.eventGuestId,
              ...payload,
            },
            select: { id: true },
          });

      await tx.auditLog.create({
        data: {
          actorUserId: actor.userId,
          actorRole: 'GUEST',
          organisationId: scope.organisationId,
          eventId: scope.eventId,
          action: 'GUEST_PROFILE_SAVED',
          entityType: 'GuestProfile',
          entityId: record.id,
          metadataJson: {
            showInDiscovery: input.showInDiscovery,
            lookingFor: input.lookingFor,
          } as Prisma.InputJsonValue,
          ipAddress: actor.ipAddress ?? null,
          userAgent: actor.userAgent ?? null,
          requestId: actor.requestId ?? null,
        },
      });

      return record.id;
    });

    const full = await this.db.guestProfile.findFirst({
      where: { id: savedId },
      include: {
        eventGuest: { select: { guestSide: true } },
      },
    });

    if (!full) {
      throw new AppError(500, 'PROFILE_LOAD_FAILED', 'Unable to load saved guest profile');
    }

    return mapOwnGuestProfile(full);
  }
}
