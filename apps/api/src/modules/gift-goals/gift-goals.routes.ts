import { Router } from 'express';
import { z } from 'zod';
import {
  assignCoupleMemberSchema,
  createGiftGoalSchema,
  publishGiftGoalSchema,
  updateBeneficiarySettingsSchema,
  updateGiftGoalSchema,
  uuidSchema,
} from '@wedora/validation';
import type { AppPrismaClient } from '../../config/prisma';
import { createAuthMiddleware } from '../../middlewares/auth.middleware';
import {
  requireCoupleOrEventOpsAccess,
  requireEventOpsAccess,
} from '../../middlewares/rbac.middleware';
import { validateRequest } from '../../middlewares/validate';
import { asyncHandler } from '../../utils/async-handler';
import { GiftGoalsController } from './gift-goals.controller';
import { GiftGoalsService } from './gift-goals.service';

const eventIdParams = z.object({ eventId: uuidSchema });
const goalIdParams = z.object({ eventId: uuidSchema, goalId: uuidSchema });
const coupleUserParams = z.object({ eventId: uuidSchema, userId: uuidSchema });

export function createGiftGoalsRouter(db: AppPrismaClient): Router {
  const router = Router();
  const service = new GiftGoalsService(db);
  const controller = new GiftGoalsController(service);
  const authMiddleware = createAuthMiddleware(db);

  router.use(authMiddleware);

  router.get(
    '/:eventId',
    validateRequest({ params: eventIdParams }),
    asyncHandler(controller.listEventGiftGoals),
  );

  router.post(
    '/:eventId',
    validateRequest({ params: eventIdParams, body: createGiftGoalSchema }),
    requireCoupleOrEventOpsAccess(db),
    asyncHandler(controller.createGiftGoal),
  );

  router.patch(
    '/:eventId/beneficiary-settings',
    validateRequest({ params: eventIdParams, body: updateBeneficiarySettingsSchema }),
    requireCoupleOrEventOpsAccess(db),
    asyncHandler(controller.updateBeneficiarySettings),
  );

  router.get(
    '/:eventId/couple-members',
    validateRequest({ params: eventIdParams }),
    requireCoupleOrEventOpsAccess(db),
    asyncHandler(controller.listCoupleMembers),
  );

  router.post(
    '/:eventId/couple-members',
    validateRequest({ params: eventIdParams, body: assignCoupleMemberSchema }),
    requireEventOpsAccess(db, ['ORG_OWNER', 'ORG_ADMIN', 'EVENT_MANAGER']),
    asyncHandler(controller.assignCoupleMember),
  );

  router.delete(
    '/:eventId/couple-members/:userId',
    validateRequest({ params: coupleUserParams }),
    requireEventOpsAccess(db, ['ORG_OWNER', 'ORG_ADMIN', 'EVENT_MANAGER']),
    asyncHandler(controller.removeCoupleMember),
  );

  router.patch(
    '/:eventId/:goalId',
    validateRequest({ params: goalIdParams, body: updateGiftGoalSchema }),
    requireCoupleOrEventOpsAccess(db),
    asyncHandler(controller.updateGiftGoal),
  );

  router.post(
    '/:eventId/:goalId/publish',
    validateRequest({ params: goalIdParams, body: publishGiftGoalSchema }),
    requireCoupleOrEventOpsAccess(db),
    asyncHandler(controller.publishGiftGoal),
  );

  router.delete(
    '/:eventId/:goalId',
    validateRequest({ params: goalIdParams }),
    requireCoupleOrEventOpsAccess(db),
    asyncHandler(controller.deleteGiftGoal),
  );

  return router;
}
