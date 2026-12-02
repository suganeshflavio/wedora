import type {
  ChatConversationItem,
  ChatMessageItem,
  PaginationMeta,
} from '@wedora/shared-types';
import type { ListMessagesQuery, SendMessageInput } from '@wedora/validation';
import type { AppPrismaClient } from '../../config/prisma';
import { noopRealtimeHub, type RealtimeHub } from '../../sockets/realtime-hub';
import { AppError } from '../../utils/app-error';
import { buildPaginationMeta } from '../../utils/pagination';
import type { GuestEventScope } from '../guests/guests.service';
import { mapDiscoveryCard } from '../matchmaking/connect.mapper';

export class ChatService {
  constructor(
    private readonly db: AppPrismaClient,
    private readonly realtime: RealtimeHub = noopRealtimeHub,
  ) {}

  async verifyParticipantAccess(
    scope: GuestEventScope,
    conversationId: string,
  ): Promise<{
    conversationId: string;
    matchId: string;
    partnerGuestId: string;
    partnerUserId: string;
    senderDisplayName: string;
  }> {
    const conversation = await this.db.conversation.findFirst({
      where: {
        id: conversationId,
        organisationId: scope.organisationId,
        eventId: scope.eventId,
      },
      include: {
        match: {
          include: {
            guestA: {
              include: { profile: { select: { displayName: true } } },
            },
            guestB: {
              include: { profile: { select: { displayName: true } } },
            },
          },
        },
      },
    });

    if (!conversation) {
      throw new AppError(404, 'CONVERSATION_NOT_FOUND', 'Conversation not found in this event');
    }

    const { match } = conversation;
    const isGuestA = match.guestAId === scope.eventGuestId;
    const isGuestB = match.guestBId === scope.eventGuestId;

    if (!isGuestA && !isGuestB) {
      throw new AppError(
        403,
        'CONVERSATION_ACCESS_DENIED',
        'You are not a participant of this private conversation',
      );
    }

    if (match.status !== 'ACTIVE') {
      throw new AppError(
        403,
        'MATCH_INACTIVE',
        'Messaging is unavailable because this match is no longer active',
      );
    }

    const partnerGuest = isGuestA ? match.guestB : match.guestA;
    const callerGuest = isGuestA ? match.guestA : match.guestB;

    if (
      partnerGuest.deletedAt !== null ||
      partnerGuest.status !== 'ACTIVE' ||
      !partnerGuest.matchmakingOptIn ||
      !partnerGuest.ageVerified18Plus
    ) {
      throw new AppError(
        403,
        'PARTNER_UNAVAILABLE',
        'This participant is currently unavailable for chat',
      );
    }

    const blockExists = await this.db.guestBlock.findFirst({
      where: {
        organisationId: scope.organisationId,
        eventId: scope.eventId,
        OR: [
          {
            blockerEventGuestId: scope.eventGuestId,
            blockedEventGuestId: partnerGuest.id,
          },
          {
            blockerEventGuestId: partnerGuest.id,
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
        'Messaging is blocked between these guests',
      );
    }

    return {
      conversationId: conversation.id,
      matchId: match.id,
      partnerGuestId: partnerGuest.id,
      partnerUserId: partnerGuest.userId,
      senderDisplayName: callerGuest.profile?.displayName ?? 'Match',
    };
  }

  async listConversations(scope: GuestEventScope): Promise<ChatConversationItem[]> {
    const [conversations, blocks] = await Promise.all([
      this.db.conversation.findMany({
        where: {
          organisationId: scope.organisationId,
          eventId: scope.eventId,
        },
        orderBy: { lastMessageAt: 'desc' },
        include: {
          match: {
            include: {
              guestA: {
                include: {
                  profile: { include: { eventGuest: { select: { guestSide: true } } } },
                },
              },
              guestB: {
                include: {
                  profile: { include: { eventGuest: { select: { guestSide: true } } } },
                },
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

    const blockedIds = new Set<string>();
    for (const b of blocks) {
      blockedIds.add(b.blockerEventGuestId);
      blockedIds.add(b.blockedEventGuestId);
    }

    const items: ChatConversationItem[] = [];
    for (const conv of conversations) {
      const { match } = conv;
      if (match.status !== 'ACTIVE') continue;
      if (match.guestAId !== scope.eventGuestId && match.guestBId !== scope.eventGuestId) {
        continue;
      }

      const partner = match.guestAId === scope.eventGuestId ? match.guestB : match.guestA;
      if (
        blockedIds.has(partner.id) ||
        partner.deletedAt !== null ||
        partner.status !== 'ACTIVE' ||
        !partner.matchmakingOptIn ||
        !partner.ageVerified18Plus ||
        !partner.profile ||
        partner.profile.deletedAt !== null
      ) {
        continue;
      }

      items.push({
        conversationId: conv.id,
        matchId: match.id,
        eventId: conv.eventId,
        lastMessageAt: conv.lastMessageAt ? conv.lastMessageAt.toISOString() : null,
        lastMessagePreview: conv.lastMessagePreview,
        partner: mapDiscoveryCard(partner.profile),
      });
    }

    return items;
  }

  async listMessages(
    scope: GuestEventScope,
    conversationId: string,
    query: ListMessagesQuery,
  ): Promise<{ items: ChatMessageItem[]; meta: PaginationMeta }> {
    await this.verifyParticipantAccess(scope, conversationId);

    const where = {
      organisationId: scope.organisationId,
      eventId: scope.eventId,
      conversationId,
      deletedAt: null,
    };

    const [rows, total] = await Promise.all([
      this.db.message.findMany({
        where,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: { createdAt: 'asc' },
      }),
      this.db.message.count({ where }),
    ]);

    await this.db.message.updateMany({
      where: {
        organisationId: scope.organisationId,
        eventId: scope.eventId,
        conversationId,
        readAt: null,
        NOT: { senderEventGuestId: scope.eventGuestId },
      },
      data: { readAt: new Date() },
    });

    const items: ChatMessageItem[] = rows.map((msg) => ({
      id: msg.id,
      conversationId: msg.conversationId,
      eventId: msg.eventId,
      senderEventGuestId: msg.senderEventGuestId,
      isMine: msg.senderEventGuestId === scope.eventGuestId,
      messageType: msg.messageType,
      body: msg.body,
      readAt: msg.readAt ? msg.readAt.toISOString() : null,
      createdAt: msg.createdAt.toISOString(),
    }));

    return {
      items,
      meta: buildPaginationMeta(query.page, query.limit, total),
    };
  }

  async sendMessage(
    scope: GuestEventScope,
    conversationId: string,
    input: SendMessageInput,
  ): Promise<ChatMessageItem> {
    const access = await this.verifyParticipantAccess(scope, conversationId);
    const preview = input.body.slice(0, 150);

    const created = await this.db.$transaction(async (tx) => {
      const msg = await tx.message.create({
        data: {
          organisationId: scope.organisationId,
          eventId: scope.eventId,
          conversationId,
          senderEventGuestId: scope.eventGuestId,
          messageType: 'TEXT',
          body: input.body,
        },
      });

      await tx.conversation.update({
        where: { id: conversationId },
        data: {
          lastMessageAt: msg.createdAt,
          lastMessagePreview: preview,
        },
      });

      await tx.notification.create({
        data: {
          organisationId: scope.organisationId,
          eventId: scope.eventId,
          recipientUserId: access.partnerUserId,
          type: 'NEW_MESSAGE',
          channel: 'IN_APP',
          title: `Message from ${access.senderDisplayName}`,
          body: preview,
          dataJson: {
            eventId: scope.eventId,
            conversationId,
            messageId: msg.id,
          },
        },
      });

      return msg;
    });

    const item: ChatMessageItem = {
      id: created.id,
      conversationId: created.conversationId,
      eventId: created.eventId,
      senderEventGuestId: created.senderEventGuestId,
      isMine: false,
      messageType: created.messageType,
      body: created.body,
      readAt: created.readAt ? created.readAt.toISOString() : null,
      createdAt: created.createdAt.toISOString(),
    };

    this.realtime.emitToConversation(conversationId, 'chat:message', item);
    this.realtime.emitToUser(access.partnerUserId, 'chat:notification', {
      eventId: scope.eventId,
      conversationId,
      senderName: access.senderDisplayName,
      preview,
    });

    return {
      ...item,
      isMine: true,
    };
  }
}
