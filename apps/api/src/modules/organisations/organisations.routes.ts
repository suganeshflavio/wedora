import { Router } from 'express';
import { z } from 'zod';
import {
  assignEventManagerSchema,
  createOrgEventSchema,
  inviteOrgStaffSchema,
  orgEventsQuerySchema,
  orgStaffQuerySchema,
  updateOrgEventSchema,
  updateOrgProfileSchema,
  updateOrgStaffSchema,
  uuidSchema,
} from '@wedora/validation';
import type { AppPrismaClient } from '../../config/prisma';
import { createAuthMiddleware } from '../../middlewares/auth.middleware';
import { requireOrgAccess } from '../../middlewares/rbac.middleware';
import { validateRequest } from '../../middlewares/validate';
import { asyncHandler } from '../../utils/async-handler';
import { OrganisationsController } from './organisations.controller';
import { OrganisationsService } from './organisations.service';

const memberIdParams = z.object({ memberId: uuidSchema });
const orgMemberParams = z.object({ orgId: uuidSchema, memberId: uuidSchema });
const orgEventParams = z.object({ orgId: uuidSchema, eventId: uuidSchema });
const orgEventManagerParams = z.object({
  orgId: uuidSchema,
  eventId: uuidSchema,
  userId: uuidSchema,
});

/**
 * @openapi
 * tags:
 *   - name: Organisations
 *     description: Tenant-isolated endpoints for Organisation Owners, Admins, and Event Managers
 */
export function createOrganisationsRouter(db: AppPrismaClient): Router {
  const router = Router();
  const service = new OrganisationsService(db);
  const controller = new OrganisationsController(service);
  const authMiddleware = createAuthMiddleware(db);

  router.use(authMiddleware);

  // Caller memberships & pending staff invite acceptance
  router.get('/mine', asyncHandler(controller.listMine));
  router.post(
    '/invitations/:memberId/accept',
    validateRequest({ params: memberIdParams }),
    asyncHandler(controller.acceptInvitation),
  );

  // Organisation Profile, Subscription & Analytics
  router.get(
    '/:orgId/profile',
    requireOrgAccess(db, ['ORG_OWNER', 'ORG_ADMIN', 'EVENT_MANAGER']),
    asyncHandler(controller.getProfile),
  );
  router.patch(
    '/:orgId/profile',
    requireOrgAccess(db, ['ORG_OWNER', 'ORG_ADMIN']),
    validateRequest({ body: updateOrgProfileSchema }),
    asyncHandler(controller.updateProfile),
  );
  router.get(
    '/:orgId/subscription',
    requireOrgAccess(db, ['ORG_OWNER', 'ORG_ADMIN']),
    asyncHandler(controller.getSubscription),
  );
  router.get(
    '/:orgId/analytics',
    requireOrgAccess(db, ['ORG_OWNER', 'ORG_ADMIN']),
    asyncHandler(controller.getAnalytics),
  );

  // Staff Invitations & Role Management
  router.get(
    '/:orgId/staff',
    requireOrgAccess(db, ['ORG_OWNER', 'ORG_ADMIN']),
    validateRequest({ query: orgStaffQuerySchema }),
    asyncHandler(controller.listStaff),
  );
  router.post(
    '/:orgId/staff',
    requireOrgAccess(db, ['ORG_OWNER', 'ORG_ADMIN']),
    validateRequest({ body: inviteOrgStaffSchema }),
    asyncHandler(controller.inviteStaff),
  );
  router.patch(
    '/:orgId/staff/:memberId',
    requireOrgAccess(db, ['ORG_OWNER', 'ORG_ADMIN']),
    validateRequest({ params: orgMemberParams, body: updateOrgStaffSchema }),
    asyncHandler(controller.updateStaff),
  );
  router.delete(
    '/:orgId/staff/:memberId',
    requireOrgAccess(db, ['ORG_OWNER', 'ORG_ADMIN']),
    validateRequest({ params: orgMemberParams }),
    asyncHandler(controller.removeStaff),
  );

  // Wedding Event Creation, Editing, Publishing, Archiving & Manager Assignment
  router.get(
    '/:orgId/events',
    requireOrgAccess(db, ['ORG_OWNER', 'ORG_ADMIN', 'EVENT_MANAGER']),
    validateRequest({ query: orgEventsQuerySchema }),
    asyncHandler(controller.listEvents),
  );
  router.post(
    '/:orgId/events',
    requireOrgAccess(db, ['ORG_OWNER', 'ORG_ADMIN']),
    validateRequest({ body: createOrgEventSchema }),
    asyncHandler(controller.createEvent),
  );
  router.get(
    '/:orgId/events/:eventId',
    requireOrgAccess(db, ['ORG_OWNER', 'ORG_ADMIN', 'EVENT_MANAGER']),
    validateRequest({ params: orgEventParams }),
    asyncHandler(controller.getEventDetail),
  );
  router.patch(
    '/:orgId/events/:eventId',
    requireOrgAccess(db, ['ORG_OWNER', 'ORG_ADMIN']),
    validateRequest({ params: orgEventParams, body: updateOrgEventSchema }),
    asyncHandler(controller.updateEvent),
  );
  router.post(
    '/:orgId/events/:eventId/publish',
    requireOrgAccess(db, ['ORG_OWNER', 'ORG_ADMIN']),
    validateRequest({ params: orgEventParams }),
    asyncHandler(controller.publishEvent),
  );
  router.post(
    '/:orgId/events/:eventId/archive',
    requireOrgAccess(db, ['ORG_OWNER', 'ORG_ADMIN']),
    validateRequest({ params: orgEventParams }),
    asyncHandler(controller.archiveEvent),
  );
  router.get(
    '/:orgId/events/:eventId/managers',
    requireOrgAccess(db, ['ORG_OWNER', 'ORG_ADMIN']),
    validateRequest({ params: orgEventParams }),
    asyncHandler(controller.listEventManagers),
  );
  router.post(
    '/:orgId/events/:eventId/managers',
    requireOrgAccess(db, ['ORG_OWNER', 'ORG_ADMIN']),
    validateRequest({ params: orgEventParams, body: assignEventManagerSchema }),
    asyncHandler(controller.assignEventManager),
  );
  router.delete(
    '/:orgId/events/:eventId/managers/:userId',
    requireOrgAccess(db, ['ORG_OWNER', 'ORG_ADMIN']),
    validateRequest({ params: orgEventManagerParams }),
    asyncHandler(controller.removeEventManager),
  );

  return router;
}
