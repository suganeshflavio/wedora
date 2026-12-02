import type { Prisma } from '@prisma/client';
import type { MatchSummaryItem } from '@wedora/shared-types';
import type { AppPrismaClient } from '../../config/prisma';
import { noopRealtimeHub, type RealtimeHub } from '../../sockets/realtime-hub';
import { AppError } from '../../utils/app-error';
import type { AuditActorContext } from '../admin/admin.mapper';
import type { GuestEventScope } from '../guests/guests.service';
import { mapDiscoveryCard } from '../matchmaking/connect.mapper';

export class MatchesService {
  constructor(
    private readonly db: AppPrismaClient,
    private readonly realtime: RealtimeHub = noopRealtimeHub,
  ) {}

  async listMatches(scope: GuestEventScope): Promise<MatchSummaryItem[]> {
    const [matches, blocks] = await Promise.all([
      this.db.match.findMany({
        where: {
          organisationId: scope.organisationId,
          eventId: scope.eventId,
          status: 'ACTIVE',
          OR: [{ guestAId: scope.eventGuestId }, { guestBId: scope.eventGuestId }],
        },
        orderBy: { matchedAt: 'desc' },
        include: {
          conversation: true,
          guestA: {
            include: {
              profile: {
                include: { eventGuest: { select: { guestSide: true } } },
              },
            },
          },
          guestB: {
            include: {
              profile: {
                include: { eventGuest: { select: { guestSide: true } } },
              },
            },
          },
        },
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
    ]);

    const blockedPartnerIds = new Set<string>();
    for (const b of blocks) {
      blockedPartnerIds.add(b.blockerEventGuestId);
      blockedPartnerIds.add(b.blockedEventGuestId);
    }

    const items: MatchSummaryItem[] = [];
    for (const match of matches) {
      const partnerGuest =
        match.guestAId === scope.eventGuestId ? match.guestB : match.guestA;

      if (
        blockedPartnerIds.has(partnerGuest.id) ||
        partnerGuest.deletedAt !== null ||
        partnerGuest.status !== 'ACTIVE' ||
        !partnerGuest.matchmakingOptIn ||
        !partnerGuest.ageVerified18Plus ||
        !partnerGuest.profile ||
        partnerGuest.profile.deletedAt !== null
      ) {
        continue;
      }

      if (!match.conversation) continue;

      items.push({
        matchId: match.id,
        conversationId: match.conversation.id,
        eventId: match.eventId,
        status: match.status,
        matchedAt: match.matchedAt.toISOString(),
        lastMessageAt: match.conversation.lastMessageAt
          ? match.conversation.lastMessageAt.toISOString()
          : null,
        lastMessagePreview: match.conversation.lastMessagePreview,
        partner: mapDiscoveryCard(partnerGuest.profile),
      });
    }

    return items;
  }

  async unmatch(
    scope: GuestEventScope,
    matchId: string,
    actor: AuditActorContext,
  ): Promise<{ unmatched: true; matchId: string }> {
    const result = await this.db.$transaction(async (tx) => {
      const match = await tx.match.findFirst({
        where: {
          id: matchId,
          organisationId: scope.organisationId,
          eventId: scope.eventId,
          OR: [{ guestAId: scope.eventGuestId }, { guestBId: scope.eventGuestId }],
        },
        include: {
          conversation: { select: { id: true } },
          guestA: { select: { id: true, userId: true } },
          guestB: { select: { id: true, userId: true } },
        },
      });

      if (!match) {
        throw new AppError(404, 'MATCH_NOT_FOUND', 'Match not found for this wedding event');
      }

      await tx.match.update({
        where: { id: match.id },
        data: {
          status: 'UNMATCHED',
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
          action: 'MATCH_UNMATCHED',
          entityType: 'Match',
          entityId: match.id,
          metadataJson: {} as Prisma.InputJsonValue,
          ipAddress: actor.ipAddress ?? null,
          userAgent: actor.userAgent ?? null,
          requestId: actor.requestId ?? null,
        },
      });

      const partnerUserId =
        match.guestA.id === scope.eventGuestId ? match.guestB.userId : match.guestA.userId;

      return {
        conversationId: match.conversation?.id ?? null,
        partnerUserId,
      };
    });

    if (result.conversationId) {
      this.realtime.emitToConversation(result.conversationId, 'match:unmatched', {
        matchId,
        eventId: scope.eventId,
      });
    }
    this.realtime.emitToUser(result.partnerUserId, 'match:unmatched', {
      matchId,
      eventId: scope.eventId,
    });

    return { unmatched: true, matchId };
  }
}
