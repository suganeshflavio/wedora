import { Router } from 'express';
import { z } from 'zod';
import {
  createEventInvitationSchema,
  invitationTokenParamSchema,
  joinEventViaInvitationSchema,
  listEventInvitationsQuerySchema,
  uuidSchema,
} from '@wedora/validation';
import type { AppPrismaClient } from '../../config/prisma';
import { createAuthMiddleware } from '../../middlewares/auth.middleware';
import { requireEventOpsAccess } from '../../middlewares/rbac.middleware';
import { validateRequest } from '../../middlewares/validate';
import { asyncHandler } from '../../utils/async-handler';
import { InvitationsController } from './invitations.controller';
import { InvitationsService } from './invitations.service';

const eventIdParams = z.object({ eventId: uuidSchema });
const eventInvitationParams = z.object({ eventId: uuidSchema, invId: uuidSchema });

/**
 * Event-level QR Invitation Management (/api/v1/events/:eventId/invitations)
 */
export function createEventInvitationsRouter(db: AppPrismaClient): Router {
  const router = Router();
  const service = new InvitationsService(db);
  const controller = new InvitationsController(service);
  const authMiddleware = createAuthMiddleware(db);

  router.use(authMiddleware);

  router.get(
    '/:eventId/invitations',
    validateRequest({ params: eventIdParams, query: listEventInvitationsQuerySchema }),
    requireEventOpsAccess(db, ['ORG_OWNER', 'ORG_ADMIN', 'EVENT_MANAGER']),
    asyncHandler(controller.listEventInvitations),
  );
  router.post(
    '/:eventId/invitations',
    validateRequest({ params: eventIdParams, body: createEventInvitationSchema }),
    requireEventOpsAccess(db, ['ORG_OWNER', 'ORG_ADMIN', 'EVENT_MANAGER']),
    asyncHandler(controller.createEventInvitation),
  );
  router.get(
    '/:eventId/invitations/:invId/qr',
    validateRequest({ params: eventInvitationParams }),
    requireEventOpsAccess(db, ['ORG_OWNER', 'ORG_ADMIN', 'EVENT_MANAGER']),
    asyncHandler(controller.downloadQrPng),
  );
  router.patch(
    '/:eventId/invitations/:invId/revoke',
    validateRequest({ params: eventInvitationParams }),
    requireEventOpsAccess(db, ['ORG_OWNER', 'ORG_ADMIN', 'EVENT_MANAGER']),
    asyncHandler(controller.revokeEventInvitation),
  );

  return router;
}

/**
 * Public & Guest QR Invitation Entry (/api/v1/invitations/:token/*)
 */
export function createPublicInvitationsRouter(db: AppPrismaClient): Router {
  const router = Router();
  const service = new InvitationsService(db);
  const controller = new InvitationsController(service);
  const authMiddleware = createAuthMiddleware(db);

  router.get(
    '/:token/preview',
    validateRequest({ params: invitationTokenParamSchema }),
    asyncHandler(controller.previewByToken),
  );

  router.post(
    '/:token/join',
    authMiddleware,
    validateRequest({
      params: invitationTokenParamSchema,
      body: joinEventViaInvitationSchema,
    }),
    asyncHandler(controller.joinByToken),
  );

  return router;
}
