import type { Prisma } from '@prisma/client';
import type {
  DiscoveryProfileCard,
  GuestBlockResult,
  GuestReportResult,
  MatchSummaryItem,
  SwipeActionResult,
} from '@wedora/shared-types';
import type {
  BlockGuestInput,
  DiscoverQuery,
  ReportGuestInput,
  SwipeActionInput,
} from '@wedora/validation';
import type { AppPrismaClient } from '../../config/prisma';
import { noopRealtimeHub, type RealtimeHub } from '../../sockets/realtime-hub';
import { AppError } from '../../utils/app-error';
import type { AuditActorContext } from '../admin/admin.mapper';
import type { GuestEventScope } from '../guests/guests.service';
import { isPreferenceCompatible, mapDiscoveryCard } from './connect.mapper';

export class MatchmakingService {
  constructor(
    private readonly db: AppPrismaClient,
    private readonly realtime: RealtimeHub = noopRealtimeHub,
  ) {}

  async discover(
    scope: GuestEventScope,
    query: DiscoverQuery,
  ): Promise<DiscoveryProfileCard[]> {
    const callerProfile = await this.db.guestProfile.findFirst({
      where: {
        eventGuestId: scope.eventGuestId,
        eventId: scope.eventId,
        organisationId: scope.organisationId,
        isProfileComplete: true,
        deletedAt: null,
      },
      include: {
        eventGuest: { select: { guestSide: true } },
      },
    });

    if (!callerProfile) {
      throw new AppError(
        400,
        'PROFILE_INCOMPLETE',
        'Complete your Wedora Connect profile before discovering other guests',
      );
    }

    const [swipes, blocks, matches, candidateProfiles] = await Promise.all([
      this.db.like.findMany({
        where: {
          organisationId: scope.organisationId,
          eventId: scope.eventId,
          fromEventGuestId: scope.eventGuestId,
        },
        select: { toEventGuestId: true },
      }),
      this.db.guestBlock.findMany({
        where: {
          organisationId: scope.organisationId,
          eventId: scope.eventId,
          OR: [
            { blockerEventGuestId: scope.eventGuestId },
            { blockedEventGuestId: scope.eventGuestId },
          ],
        },
        select: { blockerEventGuestId: true, blockedEventGuestId: true },
      }),
      this.db.match.findMany({
        where: {
          organisationId: scope.organisationId,
          eventId: scope.eventId,
          OR: [{ guestAId: scope.eventGuestId }, { guestBId: scope.eventGuestId }],
          status: { in: ['ACTIVE', 'BLOCKED'] },
        },
        select: { guestAId: true, guestBId: true },
      }),
      this.db.guestProfile.findMany({
        where: {
          organisationId: scope.organisationId,
          eventId: scope.eventId,
          isProfileComplete: true,
          showInDiscovery: true,
          deletedAt: null,
        },
        include: {
          eventGuest: {
            select: {
              id: true,
              status: true,
              deletedAt: true,
              matchmakingOptIn: true,
              ageVerified18Plus: true,
              guestSide: true,
            },
          },
        },
        orderBy: { updatedAt: 'desc' },
      }),
    ]);

    const excludedIds = new Set<string>([scope.eventGuestId]);
    for (const s of swipes) excludedIds.add(s.toEventGuestId);
    for (const b of blocks) {
      excludedIds.add(b.blockerEventGuestId);
      excludedIds.add(b.blockedEventGuestId);
    }
    for (const m of matches) {
      excludedIds.add(m.guestAId);
      excludedIds.add(m.guestBId);
    }

    const eligibleCards: DiscoveryProfileCard[] = [];
    for (const candidate of candidateProfiles) {
      if (excludedIds.has(candidate.eventGuestId)) continue;
      if (
        candidate.eventGuest.deletedAt !== null ||
        candidate.eventGuest.status !== 'ACTIVE' ||
        !candidate.eventGuest.matchmakingOptIn ||
        !candidate.eventGuest.ageVerified18Plus ||
        candidate.age < 18
      ) {
        continue;
      }

      const compatible = isPreferenceCompatible(
        {
          gender: callerProfile.gender,
          lookingFor: callerProfile.lookingFor,
          age: callerProfile.age,
          preferredMinAge: callerProfile.preferredMinAge,
          preferredMaxAge: callerProfile.preferredMaxAge,
          preferredSides: callerProfile.preferredSides,
        },
        {
          gender: candidate.gender,
          lookingFor: candidate.lookingFor,
          age: candidate.age,
          preferredMinAge: candidate.preferredMinAge,
          preferredMaxAge: candidate.preferredMaxAge,
          guestSide: candidate.eventGuest.guestSide,
        },
      );

      if (!compatible) continue;

      eligibleCards.push(mapDiscoveryCard(candidate));
      if (eligibleCards.length >= query.limit) break;
    }

    return eligibleCards;
  }

  async swipe(
    scope: GuestEventScope,
    input: SwipeActionInput,
    actor: AuditActorContext,
  ): Promise<SwipeActionResult> {
    if (input.targetEventGuestId === scope.eventGuestId) {
      throw new AppError(400, 'CANNOT_SWIPE_SELF', 'You cannot like or skip your own profile');
    }

    const outcome = await this.db.$transaction(async (tx) => {
      const callerGuest = await tx.eventGuest.findFirst({
        where: {
          id: scope.eventGuestId,
          eventId: scope.eventId,
          organisationId: scope.organisationId,
          status: 'ACTIVE',
          deletedAt: null,
        },
        include: {
          profile: {
            select: {
              id: true,
              displayName: true,
              isProfileComplete: true,
              age: true,
            },
          },
        },
      });

      if (!callerGuest?.profile?.isProfileComplete || callerGuest.profile.age < 18) {
        throw new AppError(
          400,
          'PROFILE_INCOMPLETE',
          'Complete your 18+ matchmaking profile before swiping',
        );
      }

      // CRITICAL EVENT-LOCKED CHECK: target MUST belong to this exact eventId & organisationId
      const targetGuest = await tx.eventGuest.findFirst({
        where: {
          id: input.targetEventGuestId,
          eventId: scope.eventId,
          organisationId: scope.organisationId,
          status: 'ACTIVE',
          deletedAt: null,
          matchmakingOptIn: true,
          ageVerified18Plus: true,
        },
        include: {
          profile: {
            include: {
              eventGuest: { select: { guestSide: true } },
            },
          },
        },
      });

      if (
        !targetGuest ||
        !targetGuest.profile ||
        targetGuest.profile.deletedAt !== null ||
        !targetGuest.profile.isProfileComplete ||
        targetGuest.profile.age < 18
      ) {
        throw new AppError(
          404,
          'TARGET_GUEST_NOT_ELIGIBLE',
          'Target guest is not an eligible participant of this wedding event',
        );
      }

      const blockExists = await tx.guestBlock.findFirst({
        where: {
          organisationId: scope.organisationId,
          eventId: scope.eventId,
          OR: [
            {
              blockerEventGuestId: scope.eventGuestId,
              blockedEventGuestId: input.targetEventGuestId,
            },
            {
              blockerEventGuestId: input.targetEventGuestId,
              blockedEventGuestId: scope.eventGuestId,
            },
          ],
        },
        select: { id: true },
      });

      if (blockExists) {
        throw new AppError(
          403,
          'INTERACTION_BLOCKED',
          'Interaction is blocked between these guests',
        );
      }

      const existingSwipe = await tx.like.findFirst({
        where: {
          eventId: scope.eventId,
          fromEventGuestId: scope.eventGuestId,
          toEventGuestId: input.targetEventGuestId,
        },
        select: { id: true },
      });

      if (existingSwipe) {
        await tx.like.update({
          where: { id: existingSwipe.id },
          data: { action: input.action },
        });
      } else {
        await tx.like.create({
          data: {
            organisationId: scope.organisationId,
            eventId: scope.eventId,
            fromEventGuestId: scope.eventGuestId,
            toEventGuestId: input.targetEventGuestId,
            action: input.action,
          },
        });
      }

      if (input.action === 'SKIP') {
        return {
          matched: false,
          matchSummary: null,
          targetUserId: null,
          callerDisplayName: callerGuest.profile.displayName,
        };
      }

      const reciprocalLike = await tx.like.findFirst({
        where: {
          organisationId: scope.organisationId,
          eventId: scope.eventId,
          fromEventGuestId: input.targetEventGuestId,
          toEventGuestId: scope.eventGuestId,
          action: 'LIKE',
        },
        select: { id: true },
      });

      if (!reciprocalLike) {
        return {
          matched: false,
          matchSummary: null,
          targetUserId: null,
          callerDisplayName: callerGuest.profile.displayName,
        };
      }

      const [guestAId, guestBId] =
        scope.eventGuestId < input.targetEventGuestId
          ? [scope.eventGuestId, input.targetEventGuestId]
          : [input.targetEventGuestId, scope.eventGuestId];

      let matchRecord = await tx.match.findFirst({
        where: {
          eventId: scope.eventId,
          guestAId,
          guestBId,
        },
      });

      if (matchRecord && matchRecord.status === 'BLOCKED') {
        throw new AppError(
          403,
          'INTERACTION_BLOCKED',
          'Interaction is blocked between these guests',
        );
      }

      let conversationRecord;
      if (!matchRecord) {
        matchRecord = await tx.match.create({
          data: {
            organisationId: scope.organisationId,
            eventId: scope.eventId,
            guestAId,
            guestBId,
            status: 'ACTIVE',
          },
        });

        conversationRecord = await tx.conversation.create({
          data: {
            organisationId: scope.organisationId,
            eventId: scope.eventId,
            matchId: matchRecord.id,
          },
        });
      } else {
        if (matchRecord.status === 'UNMATCHED') {
          matchRecord = await tx.match.update({
            where: { id: matchRecord.id },
            data: {
              status: 'ACTIVE',
              matchedAt: new Date(),
              unmatchedAt: null,
              unmatchedByGuestId: null,
            },
          });
        }
        conversationRecord = await tx.conversation.findFirst({
          where: { matchId: matchRecord.id },
        });
        if (!conversationRecord) {
          conversationRecord = await tx.conversation.create({
            data: {
              organisationId: scope.organisationId,
              eventId: scope.eventId,
              matchId: matchRecord.id,
            },
          });
        }
      }

      await tx.notification.create({
        data: {
          organisationId: scope.organisationId,
          eventId: scope.eventId,
          recipientUserId: actor.userId,
          type: 'MATCH_CREATED',
          channel: 'IN_APP',
          title: `New Match: ${targetGuest.profile.displayName}`,
          body: `You and ${targetGuest.profile.displayName} liked each other!`,
          dataJson: {
            eventId: scope.eventId,
            matchId: matchRecord.id,
            conversationId: conversationRecord.id,
          },
        },
      });

      await tx.notification.create({
        data: {
          organisationId: scope.organisationId,
          eventId: scope.eventId,
          recipientUserId: targetGuest.userId,
          type: 'MATCH_CREATED',
          channel: 'IN_APP',
          title: `New Match: ${callerGuest.profile.displayName}`,
          body: `You and ${callerGuest.profile.displayName} liked each other!`,
          dataJson: {
            eventId: scope.eventId,
            matchId: matchRecord.id,
            conversationId: conversationRecord.id,
          },
        },
      });

      await tx.auditLog.create({
        data: {
          actorUserId: actor.userId,
          actorRole: 'GUEST',
          organisationId: scope.organisationId,
          eventId: scope.eventId,
          action: 'MATCH_CREATED',
          entityType: 'Match',
          entityId: matchRecord.id,
          metadataJson: { conversationId: conversationRecord.id } as Prisma.InputJsonValue,
          ipAddress: actor.ipAddress ?? null,
          userAgent: actor.userAgent ?? null,
          requestId: actor.requestId ?? null,
        },
      });

      const matchSummary: MatchSummaryItem = {
        matchId: matchRecord.id,
        conversationId: conversationRecord.id,
        eventId: scope.eventId,
        status: matchRecord.status,
        matchedAt: matchRecord.matchedAt.toISOString(),
        lastMessageAt: conversationRecord.lastMessageAt
          ? conversationRecord.lastMessageAt.toISOString()
          : null,
        lastMessagePreview: conversationRecord.lastMessagePreview,
        partner: mapDiscoveryCard(targetGuest.profile),
      };

      return {
        matched: true,
        matchSummary,
        targetUserId: targetGuest.userId,
        callerDisplayName: callerGuest.profile.displayName,
      };
    });

    if (outcome.matched && outcome.matchSummary && outcome.targetUserId) {
      this.realtime.emitToUser(actor.userId, 'match:created', outcome.matchSummary);
      this.realtime.emitToUser(outcome.targetUserId, 'match:created', {
        matchId: outcome.matchSummary.matchId,
        conversationId: outcome.matchSummary.conversationId,
        eventId: scope.eventId,
        partnerName: outcome.callerDisplayName,
      });
    }

    return {
      action: input.action,
      targetEventGuestId: input.targetEventGuestId,
      matched: outcome.matched,
      match: outcome.matchSummary,
    };
  }

  async blockGuest(
    scope: GuestEventScope,
    input: BlockGuestInput,
    actor: AuditActorContext,
  ): Promise<GuestBlockResult> {
    if (input.targetEventGuestId === scope.eventGuestId) {
      throw new AppError(400, 'CANNOT_BLOCK_SELF', 'You cannot block yourself');
    }

    await this.db.$transaction(async (tx) => {
      const target = await tx.eventGuest.findFirst({
        where: {
          id: input.targetEventGuestId,
          eventId: scope.eventId,
          organisationId: scope.organisationId,
          deletedAt: null,
        },
        select: { id: true },
      });

      if (!target) {
        throw new AppError(404, 'GUEST_NOT_FOUND', 'Target guest not found in this wedding event');
      }

      const existing = await tx.guestBlock.findFirst({
        where: {
          eventId: scope.eventId,
          blockerEventGuestId: scope.eventGuestId,
          blockedEventGuestId: input.targetEventGuestId,
        },
        select: { id: true },
      });

      if (!existing) {
        await tx.guestBlock.create({
          data: {
            organisationId: scope.organisationId,
            eventId: scope.eventId,
            blockerEventGuestId: scope.eventGuestId,
            blockedEventGuestId: input.targetEventGuestId,
            reason: input.reason ?? null,
          },
        });
      }

      const [guestAId, guestBId] =
        scope.eventGuestId < input.targetEventGuestId
          ? [scope.eventGuestId, input.targetEventGuestId]
          : [input.targetEventGuestId, scope.eventGuestId];

      await tx.match.updateMany({
        where: {
          organisationId: scope.organisationId,
          eventId: scope.eventId,
          guestAId,
          guestBId,
        },
        data: {
          status: 'BLOCKED',
          unmatchedAt: new Date(),
          unmatchedByGuestId: scope.eventGuestId,
        },
      });

      await tx.auditLog.create({
        data: {
          actorUserId: actor.userId,
          actorRole: 'GUEST',
          organisationId: scope.organisationId,
          eventId: scope.eventId,
          action: 'GUEST_BLOCKED',
          entityType: 'EventGuest',
          entityId: input.targetEventGuestId,
          metadataJson: { reason: input.reason ?? null } as Prisma.InputJsonValue,
          ipAddress: actor.ipAddress ?? null,
          userAgent: actor.userAgent ?? null,
          requestId: actor.requestId ?? null,
        },
      });
    });

    return {
      blocked: true,
      blockedEventGuestId: input.targetEventGuestId,
    };
  }

  async reportTarget(
    scope: GuestEventScope,
    input: ReportGuestInput,
    actor: AuditActorContext,
  ): Promise<GuestReportResult> {
    const report = await this.db.$transaction(async (tx) => {
      let reportedUserId: string | null = null;
      let reportedEventGuestId: string | null = null;

      if (input.targetType === 'GUEST_PROFILE') {
        const targetGuest = await tx.eventGuest.findFirst({
          where: {
            id: input.targetId,
            eventId: scope.eventId,
            organisationId: scope.organisationId,
            deletedAt: null,
          },
          select: { id: true, userId: true },
        });
        if (!targetGuest) {
          throw new AppError(404, 'TARGET_NOT_FOUND', 'Reported guest not found in this event');
        }
        if (targetGuest.id === scope.eventGuestId) {
          throw new AppError(400, 'CANNOT_REPORT_SELF', 'You cannot report your own profile');
        }
        reportedUserId = targetGuest.userId;
        reportedEventGuestId = targetGuest.id;
      } else {
        const msg = await tx.message.findFirst({
          where: {
            id: input.targetId,
            eventId: scope.eventId,
            organisationId: scope.organisationId,
            deletedAt: null,
          },
          include: {
            sender: { select: { id: true, userId: true } },
            conversation: {
              include: {
                match: { select: { guestAId: true, guestBId: true } },
              },
            },
          },
        });
        if (
          !msg ||
          (msg.conversation.match.guestAId !== scope.eventGuestId &&
            msg.conversation.match.guestBId !== scope.eventGuestId)
        ) {
          throw new AppError(404, 'TARGET_NOT_FOUND', 'Reported chat message not found');
        }
        reportedUserId = msg.sender.userId;
        reportedEventGuestId = msg.sender.id;
      }

      const created = await tx.userReport.create({
        data: {
          organisationId: scope.organisationId,
          eventId: scope.eventId,
          reporterUserId: actor.userId,
          reporterEventGuestId: scope.eventGuestId,
          reportedUserId,
          reportedEventGuestId,
          targetType: input.targetType,
          targetId: input.targetId,
          reason: input.reason,
          details: input.details ?? null,
          status: 'OPEN',
        },
      });

      await tx.auditLog.create({
        data: {
          actorUserId: actor.userId,
          actorRole: 'GUEST',
          organisationId: scope.organisationId,
          eventId: scope.eventId,
          action: 'USER_REPORT_FILED',
          entityType: 'UserReport',
          entityId: created.id,
          metadataJson: {
            targetType: input.targetType,
            reason: input.reason,
          } as Prisma.InputJsonValue,
          ipAddress: actor.ipAddress ?? null,
          userAgent: actor.userAgent ?? null,
          requestId: actor.requestId ?? null,
        },
      });

      return created;
    });

    return {
      reportId: report.id,
      targetType: report.targetType,
      targetId: report.targetId,
      reason: report.reason,
      status: report.status,
      createdAt: report.createdAt.toISOString(),
    };
  }
}
