import { Router } from 'express';
import { z } from 'zod';
import {
  initiateContributionSchema,
  listContributionsQuerySchema,
  refundContributionSchema,
  uuidSchema,
} from '@wedora/validation';
import type { AppPrismaClient } from '../../config/prisma';
import { createAuthMiddleware } from '../../middlewares/auth.middleware';
import { requireCoupleOrEventOpsAccess } from '../../middlewares/rbac.middleware';
import { validateRequest } from '../../middlewares/validate';
import { asyncHandler } from '../../utils/async-handler';
import { ContributionsController } from './contributions.controller';
import { ContributionsService } from './contributions.service';

const eventIdParams = z.object({ eventId: uuidSchema });
const contributionIdParams = z.object({ contributionId: uuidSchema });
const eventContributionParams = z.object({
  eventId: uuidSchema,
  contributionId: uuidSchema,
});

export function createContributionsRouter(db: AppPrismaClient): Router {
  const router = Router();
  const service = new ContributionsService(db);
  const controller = new ContributionsController(service);
  const authMiddleware = createAuthMiddleware(db);

  router.use(authMiddleware);

  // Digital receipts (contributor, couple/event ops, or super admin)
  router.get(
    '/:contributionId/receipt',
    validateRequest({ params: contributionIdParams }),
    asyncHandler(controller.getDigitalReceipt),
  );

  router.get(
    '/:contributionId/receipt/html',
    validateRequest({ params: contributionIdParams }),
    asyncHandler(controller.downloadDigitalReceiptHtml),
  );

  // Event-scoped contributions & blessings
  router.get(
    '/:eventId/blessings',
    validateRequest({ params: eventIdParams }),
    asyncHandler(controller.listPublicBlessings),
  );

  router.get(
    '/:eventId/my',
    validateRequest({ params: eventIdParams }),
    asyncHandler(controller.listMyContributions),
  );

  router.get(
    '/:eventId/manage',
    validateRequest({ params: eventIdParams, query: listContributionsQuerySchema }),
    requireCoupleOrEventOpsAccess(db),
    asyncHandler(controller.listEventContributionsForCouple),
  );

  router.post(
    '/:eventId/initiate',
    validateRequest({ params: eventIdParams, body: initiateContributionSchema }),
    asyncHandler(controller.initiateContribution),
  );

  router.post(
    '/:eventId/:contributionId/refund',
    validateRequest({
      params: eventContributionParams,
      body: refundContributionSchema,
    }),
    requireCoupleOrEventOpsAccess(db),
    asyncHandler(controller.initiateRefund),
  );

  return router;
}
