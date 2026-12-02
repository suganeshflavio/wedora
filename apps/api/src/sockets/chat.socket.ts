import type http from 'node:http';
import { Server as SocketIOServer, type Socket } from 'socket.io';
import { sendMessageSchema, uuidSchema } from '@wedora/validation';
import { env } from '../config/env';
import type { AppPrismaClient } from '../config/prisma';
import { ACCESS_COOKIE_NAME } from '../middlewares/auth.middleware';
import { ChatService } from '../modules/chat/chat.service';
import type { GuestEventScope } from '../modules/guests/guests.service';
import { verifyAccessToken } from '../utils/jwt';
import { createDeferredRealtimeHub, type RealtimeHub } from './realtime-hub';

interface SocketUserData {
  userId: string;
}

interface JoinRoomPayload {
  eventId: string;
  conversationId: string;
}

interface SendSocketMessagePayload {
  eventId: string;
  conversationId: string;
  body: string;
}

type SocketAck = (response: { ok: boolean; data?: unknown; error?: string }) => void;

function parseCookieToken(cookieHeader: string | undefined): string | null {
  if (!cookieHeader) return null;
  for (const part of cookieHeader.split(';')) {
    const [rawKey, ...rest] = part.trim().split('=');
    if (rawKey === ACCESS_COOKIE_NAME) {
      return decodeURIComponent(rest.join('='));
    }
  }
  return null;
}

function extractSocketToken(socket: Socket): string | null {
  const authToken = socket.handshake.auth?.token;
  if (typeof authToken === 'string' && authToken.length > 0) {
    return authToken.replace(/^Bearer\s+/i, '').trim();
  }
  const headerAuth = socket.handshake.headers.authorization;
  if (typeof headerAuth === 'string' && headerAuth.startsWith('Bearer ')) {
    return headerAuth.slice('Bearer '.length).trim();
  }
  return parseCookieToken(socket.handshake.headers.cookie);
}

async function resolveVerifiedGuestScope(
  db: AppPrismaClient,
  userId: string,
  eventId: string,
): Promise<GuestEventScope> {
  const parsedEventId = uuidSchema.safeParse(eventId);
  if (!parsedEventId.success) {
    throw new Error('Invalid wedding event identifier');
  }

  const event = await db.event.findFirst({
    where: { id: parsedEventId.data, deletedAt: null },
    select: {
      id: true,
      organisationId: true,
      matchmakingEnabled: true,
      organisation: { select: { status: true, deletedAt: true } },
    },
  });

  if (
    !event ||
    event.organisation.deletedAt !== null ||
    event.organisation.status !== 'ACTIVE' ||
    !event.matchmakingEnabled
  ) {
    throw new Error('Matchmaking is unavailable for this wedding event');
  }

  const guest = await db.eventGuest.findFirst({
    where: {
      eventId: event.id,
      organisationId: event.organisationId,
      userId,
      status: 'ACTIVE',
      deletedAt: null,
    },
    select: {
      id: true,
      matchmakingOptIn: true,
      ageVerified18Plus: true,
    },
  });

  if (!guest || !guest.matchmakingOptIn || !guest.ageVerified18Plus) {
    throw new Error('Verified 18+ matchmaking opt-in is required for this event');
  }

  return {
    eventId: event.id,
    organisationId: event.organisationId,
    eventGuestId: guest.id,
    matchmakingOptIn: guest.matchmakingOptIn,
    ageVerified18Plus: guest.ageVerified18Plus,
  };
}

export function attachChatSocketServer(
  httpServer: http.Server,
  db: AppPrismaClient,
  realtimeHub: RealtimeHub = createDeferredRealtimeHub(),
): { io: SocketIOServer; realtimeHub: RealtimeHub } {
  const io = new SocketIOServer(httpServer, {
    cors: {
      origin: env.corsOrigins,
      credentials: true,
    },
  });

  realtimeHub.bind?.(io);
  const chatService = new ChatService(db, realtimeHub);

  io.use(async (socket, next) => {
    try {
      const token = extractSocketToken(socket);
      if (!token) {
        next(new Error('UNAUTHORIZED'));
        return;
      }

      const claims = verifyAccessToken(token);
      const user = await db.user.findFirst({
        where: { id: claims.sub, deletedAt: null, isActive: true },
        select: { id: true },
      });

      if (!user) {
        next(new Error('UNAUTHORIZED'));
        return;
      }

      (socket.data as SocketUserData).userId = user.id;
      next();
    } catch {
      next(new Error('UNAUTHORIZED'));
    }
  });

  io.on('connection', (socket) => {
    const { userId } = socket.data as SocketUserData;
    void socket.join(`user:${userId}`);

    socket.on('chat:join', async (payload: JoinRoomPayload, ack?: SocketAck) => {
      try {
        const convIdParsed = uuidSchema.safeParse(payload?.conversationId);
        if (!convIdParsed.success) {
          throw new Error('Invalid conversation identifier');
        }
        const scope = await resolveVerifiedGuestScope(db, userId, payload.eventId);
        await chatService.verifyParticipantAccess(scope, convIdParsed.data);
        await socket.join(`conv:${convIdParsed.data}`);
        ack?.({ ok: true, data: { conversationId: convIdParsed.data } });
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Unable to join chat room';
        ack?.({ ok: false, error: message });
      }
    });

    socket.on('chat:leave', async (payload: { conversationId: string }) => {
      if (payload?.conversationId) {
        await socket.leave(`conv:${payload.conversationId}`);
      }
    });

    socket.on('chat:send', async (payload: SendSocketMessagePayload, ack?: SocketAck) => {
      try {
        const convIdParsed = uuidSchema.safeParse(payload?.conversationId);
        const bodyParsed = sendMessageSchema.safeParse({ body: payload?.body });
        if (!convIdParsed.success || !bodyParsed.success) {
          throw new Error('Invalid message payload');
        }
        const scope = await resolveVerifiedGuestScope(db, userId, payload.eventId);
        const sent = await chatService.sendMessage(
          scope,
          convIdParsed.data,
          bodyParsed.data,
        );
        ack?.({ ok: true, data: sent });
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Unable to send message';
        ack?.({ ok: false, error: message });
      }
    });
  });

  return { io, realtimeHub };
}
