import { Router } from 'express';
import { z } from 'zod';
import { uuidSchema } from '@wedora/validation';
import type { AppPrismaClient } from '../../config/prisma';
import { createAuthMiddleware } from '../../middlewares/auth.middleware';
import {
  requireGuestEventAccess,
  requireMatchmakingParticipant,
} from '../../middlewares/rbac.middleware';
import { validateRequest } from '../../middlewares/validate';
import type { RealtimeHub } from '../../sockets/realtime-hub';
import { asyncHandler } from '../../utils/async-handler';
import { MatchesController } from './matches.controller';
import { MatchesService } from './matches.service';

const eventIdParams = z.object({ eventId: uuidSchema });
const matchIdParams = z.object({ eventId: uuidSchema, matchId: uuidSchema });

export function createMatchesRouter(
  db: AppPrismaClient,
  realtime?: RealtimeHub,
): Router {
  const router = Router();
  const service = new MatchesService(db, realtime);
  const controller = new MatchesController(service);
  const authMiddleware = createAuthMiddleware(db);

  router.use(authMiddleware);

  router.get(
    '/:eventId',
    validateRequest({ params: eventIdParams }),
    requireGuestEventAccess(db),
    requireMatchmakingParticipant(db),
    asyncHandler(controller.listMatches),
  );

  router.delete(
    '/:eventId/:matchId',
    validateRequest({ params: matchIdParams }),
    requireGuestEventAccess(db),
    requireMatchmakingParticipant(db),
    asyncHandler(controller.unmatch),
  );

  return router;
}
