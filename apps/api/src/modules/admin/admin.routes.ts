import { Router } from 'express';
import { z } from 'zod';
import {
  adminAnalyticsQuerySchema,
  adminAuditLogsQuerySchema,
  adminCreateEventSchema,
  adminEventsQuerySchema,
  adminOrganisationsQuerySchema,
  adminSubscriptionsQuerySchema,
  adminUpdateEventStatusSchema,
  createOrganisationSchema,
  createSubscriptionPlanSchema,
  createSubscriptionSchema,
  inviteOrganisationOwnerSchema,
  updateOrganisationSchema,
  updateOrganisationStatusSchema,
  updateSubscriptionPlanSchema,
  updateSubscriptionSchema,
  uuidSchema,
} from '@wedora/validation';
import type { AppPrismaClient } from '../../config/prisma';
import { createAuthMiddleware } from '../../middlewares/auth.middleware';
import { requireSuperAdmin } from '../../middlewares/rbac.middleware';
import { validateRequest } from '../../middlewares/validate';
import { asyncHandler } from '../../utils/async-handler';
import { AdminController } from './admin.controller';
import { AdminService } from './admin.service';

const orgIdParams = z.object({ orgId: uuidSchema });
const orgMemberParams = z.object({ orgId: uuidSchema, memberId: uuidSchema });
const planIdParams = z.object({ planId: uuidSchema });
const subscriptionIdParams = z.object({ subscriptionId: uuidSchema });
const eventIdParams = z.object({ eventId: uuidSchema });

/**
 * @openapi
 * tags:
 *   - name: Super Admin
 *     description: Platform-wide governance endpoints strictly restricted to SUPER_ADMIN
 */
export function createAdminRouter(db: AppPrismaClient): Router {
  const router = Router();
  const service = new AdminService(db);
  const controller = new AdminController(service);

  router.use(createAuthMiddleware(db), requireSuperAdmin);

  /**
   * @openapi
   * /api/v1/admin/analytics/overview:
   *   get:
   *     summary: Platform-wide analytics overview and activity time-series
   *     tags: [Super Admin]
   *     security:
   *       - bearerAuth: []
   */
  router.get(
    '/analytics/overview',
    validateRequest({ query: adminAnalyticsQuerySchema }),
    asyncHandler(controller.getPlatformAnalytics),
  );

  // Organisations CRUD & Status & Owner Invitations
  router.get(
    '/organisations',
    validateRequest({ query: adminOrganisationsQuerySchema }),
    asyncHandler(controller.listOrganisations),
  );
  router.post(
    '/organisations',
    validateRequest({ body: createOrganisationSchema }),
    asyncHandler(controller.createOrganisation),
  );
  router.get(
    '/organisations/:orgId',
    validateRequest({ params: orgIdParams }),
    asyncHandler(controller.getOrganisation),
  );
  router.patch(
    '/organisations/:orgId',
    validateRequest({ params: orgIdParams, body: updateOrganisationSchema }),
    asyncHandler(controller.updateOrganisation),
  );
  router.patch(
    '/organisations/:orgId/status',
    validateRequest({ params: orgIdParams, body: updateOrganisationStatusSchema }),
    asyncHandler(controller.updateOrganisationStatus),
  );
  router.delete(
    '/organisations/:orgId',
    validateRequest({ params: orgIdParams }),
    asyncHandler(controller.deleteOrganisation),
  );
  router.get(
    '/organisations/:orgId/owner-invitations',
    validateRequest({ params: orgIdParams }),
    asyncHandler(controller.listOwnerInvitations),
  );
  router.post(
    '/organisations/:orgId/owner-invitations',
    validateRequest({ params: orgIdParams, body: inviteOrganisationOwnerSchema }),
    asyncHandler(controller.inviteOwner),
  );
  router.delete(
    '/organisations/:orgId/owner-invitations/:memberId',
    validateRequest({ params: orgMemberParams }),
    asyncHandler(controller.revokeOwnerInvitation),
  );

  // Subscription Plans & Organisation Subscriptions
  router.get('/subscriptions/plans', asyncHandler(controller.listSubscriptionPlans));
  router.post(
    '/subscriptions/plans',
    validateRequest({ body: createSubscriptionPlanSchema }),
    asyncHandler(controller.createSubscriptionPlan),
  );
  router.patch(
    '/subscriptions/plans/:planId',
    validateRequest({ params: planIdParams, body: updateSubscriptionPlanSchema }),
    asyncHandler(controller.updateSubscriptionPlan),
  );
  router.get(
    '/subscriptions',
    validateRequest({ query: adminSubscriptionsQuerySchema }),
    asyncHandler(controller.listSubscriptions),
  );
  router.post(
    '/subscriptions',
    validateRequest({ body: createSubscriptionSchema }),
    asyncHandler(controller.createSubscription),
  );
  router.patch(
    '/subscriptions/:subscriptionId',
    validateRequest({ params: subscriptionIdParams, body: updateSubscriptionSchema }),
    asyncHandler(controller.updateSubscription),
  );

  // Global Events Listing & Moderation
  router.get(
    '/events',
    validateRequest({ query: adminEventsQuerySchema }),
    asyncHandler(controller.listGlobalEvents),
  );
  router.post(
    '/events',
    validateRequest({ body: adminCreateEventSchema }),
    asyncHandler(controller.createEventForOrganisation),
  );
  router.patch(
    '/events/:eventId/status',
    validateRequest({ params: eventIdParams, body: adminUpdateEventStatusSchema }),
    asyncHandler(controller.updateEventStatus),
  );

  // Audit Logs
  router.get(
    '/audit-logs',
    validateRequest({ query: adminAuditLogsQuerySchema }),
    asyncHandler(controller.listAuditLogs),
  );

  return router;
}
