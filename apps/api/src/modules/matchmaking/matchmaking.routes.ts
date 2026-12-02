import { Router } from 'express';
import { z } from 'zod';
import {
  blockGuestSchema,
  discoverQuerySchema,
  reportGuestSchema,
  swipeActionSchema,
  uuidSchema,
} from '@wedora/validation';
import type { AppPrismaClient } from '../../config/prisma';
import { createAuthMiddleware } from '../../middlewares/auth.middleware';
import {
  requireGuestEventAccess,
  requireMatchmakingParticipant,
} from '../../middlewares/rbac.middleware';
import { validateRequest } from '../../middlewares/validate';
import type { RealtimeHub } from '../../sockets/realtime-hub';
import { asyncHandler } from '../../utils/async-handler';
import { MatchmakingController } from './matchmaking.controller';
import { MatchmakingService } from './matchmaking.service';

const eventIdParams = z.object({ eventId: uuidSchema });

export function createMatchmakingRouter(
  db: AppPrismaClient,
  realtime?: RealtimeHub,
): Router {
  const router = Router();
  const service = new MatchmakingService(db, realtime);
  const controller = new MatchmakingController(service);
  const authMiddleware = createAuthMiddleware(db);

  router.use(authMiddleware);

  router.get(
    '/:eventId/discover',
    validateRequest({ params: eventIdParams, query: discoverQuerySchema }),
    requireGuestEventAccess(db),
    requireMatchmakingParticipant(db),
    asyncHandler(controller.discover),
  );

  router.post(
    '/:eventId/swipe',
    validateRequest({ params: eventIdParams, body: swipeActionSchema }),
    requireGuestEventAccess(db),
    requireMatchmakingParticipant(db),
    asyncHandler(controller.swipe),
  );

  router.post(
    '/:eventId/block',
    validateRequest({ params: eventIdParams, body: blockGuestSchema }),
    requireGuestEventAccess(db),
    asyncHandler(controller.block),
  );

  router.post(
    '/:eventId/report',
    validateRequest({ params: eventIdParams, body: reportGuestSchema }),
    requireGuestEventAccess(db),
    asyncHandler(controller.report),
  );

  return router;
}
