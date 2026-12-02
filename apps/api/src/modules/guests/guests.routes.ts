import { Router } from 'express';
import { z } from 'zod';
import {
  updateGuestEventMembershipSchema,
  upsertGuestProfileSchema,
  uuidSchema,
} from '@wedora/validation';
import type { AppPrismaClient } from '../../config/prisma';
import { createAuthMiddleware } from '../../middlewares/auth.middleware';
import {
  requireGuestEventAccess,
  requireMatchmakingParticipant,
} from '../../middlewares/rbac.middleware';
import { validateRequest } from '../../middlewares/validate';
import { asyncHandler } from '../../utils/async-handler';
import { GuestsController } from './guests.controller';
import { GuestsService } from './guests.service';

const eventIdParams = z.object({ eventId: uuidSchema });

export function createGuestsRouter(db: AppPrismaClient): Router {
  const router = Router();
  const service = new GuestsService(db);
  const controller = new GuestsController(service);
  const authMiddleware = createAuthMiddleware(db);

  router.use(authMiddleware);

  router.get('/events', asyncHandler(controller.listMyJoinedEvents));

  router.get(
    '/events/:eventId',
    validateRequest({ params: eventIdParams }),
    requireGuestEventAccess(db),
    asyncHandler(controller.getEventMembership),
  );

  router.patch(
    '/events/:eventId/membership',
    validateRequest({ params: eventIdParams, body: updateGuestEventMembershipSchema }),
    requireGuestEventAccess(db),
    asyncHandler(controller.updateEventMembership),
  );

  router.get(
    '/events/:eventId/profile',
    validateRequest({ params: eventIdParams }),
    requireGuestEventAccess(db),
    asyncHandler(controller.getEventProfile),
  );

  router.put(
    '/events/:eventId/profile',
    validateRequest({ params: eventIdParams, body: upsertGuestProfileSchema }),
    requireGuestEventAccess(db),
    requireMatchmakingParticipant(db),
    asyncHandler(controller.upsertEventProfile),
  );

  router.patch(
    '/events/:eventId/profile',
    validateRequest({ params: eventIdParams, body: upsertGuestProfileSchema }),
    requireGuestEventAccess(db),
    requireMatchmakingParticipant(db),
    asyncHandler(controller.upsertEventProfile),
  );

  return router;
}
