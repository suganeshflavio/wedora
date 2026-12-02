import { Router } from 'express';
import { z } from 'zod';
import { listMessagesQuerySchema, sendMessageSchema, uuidSchema } from '@wedora/validation';
import type { AppPrismaClient } from '../../config/prisma';
import { createAuthMiddleware } from '../../middlewares/auth.middleware';
import {
  requireGuestEventAccess,
  requireMatchmakingParticipant,
} from '../../middlewares/rbac.middleware';
import { validateRequest } from '../../middlewares/validate';
import type { RealtimeHub } from '../../sockets/realtime-hub';
import { asyncHandler } from '../../utils/async-handler';
import { ChatController } from './chat.controller';
import { ChatService } from './chat.service';

const eventIdParams = z.object({ eventId: uuidSchema });
const convParams = z.object({ eventId: uuidSchema, convId: uuidSchema });

export function createChatRouter(
  db: AppPrismaClient,
  realtime?: RealtimeHub,
): Router {
  const router = Router();
  const service = new ChatService(db, realtime);
  const controller = new ChatController(service);
  const authMiddleware = createAuthMiddleware(db);

  router.use(authMiddleware);

  router.get(
    '/:eventId/conversations',
    validateRequest({ params: eventIdParams }),
    requireGuestEventAccess(db),
    requireMatchmakingParticipant(db),
    asyncHandler(controller.listConversations),
  );

  router.get(
    '/:eventId/conversations/:convId/messages',
    validateRequest({ params: convParams, query: listMessagesQuerySchema }),
    requireGuestEventAccess(db),
    requireMatchmakingParticipant(db),
    asyncHandler(controller.listMessages),
  );

  router.post(
    '/:eventId/conversations/:convId/messages',
    validateRequest({ params: convParams, body: sendMessageSchema }),
    requireGuestEventAccess(db),
    requireMatchmakingParticipant(db),
    asyncHandler(controller.sendMessage),
  );

  return router;
}
