import { Router } from 'express';
import { z } from 'zod';
import {
  sandboxDispatchWebhookSchema,
  uuidSchema,
  verifyPaymentSchema,
} from '@wedora/validation';
import type { AppPrismaClient } from '../../config/prisma';
import { createAuthMiddleware } from '../../middlewares/auth.middleware';
import { validateRequest } from '../../middlewares/validate';
import { asyncHandler } from '../../utils/async-handler';
import { PaymentsController } from './payments.controller';
import { PaymentsService } from './payments.service';

const contributionIdParams = z.object({ contributionId: uuidSchema });
const sandboxCheckoutSchema = z.object({
  contributionId: uuidSchema,
  gatewayOrderId: z.string().trim().min(4).max(128),
});

export function createPaymentsRouter(db: AppPrismaClient): Router {
  const router = Router();
  const service = new PaymentsService(db);
  const controller = new PaymentsController(service);
  const authMiddleware = createAuthMiddleware(db);

  // Authoritative signed webhooks (HMAC-SHA256 verified over rawBody, no JWT)
  router.post('/webhooks/razorpay', asyncHandler(controller.razorpayWebhook));
  router.post('/webhooks/cashfree', asyncHandler(controller.cashfreeWebhook));

  // Authenticated payment verification & status endpoints
  router.use(authMiddleware);

  router.post(
    '/verify',
    validateRequest({ body: verifyPaymentSchema }),
    asyncHandler(controller.verifyPayment),
  );

  router.get(
    '/contributions/:contributionId/status',
    validateRequest({ params: contributionIdParams }),
    asyncHandler(controller.getContributionStatus),
  );

  // Strictly blocked in production / LIVE_API mode
  router.post(
    '/sandbox/complete-checkout',
    validateRequest({ body: sandboxCheckoutSchema }),
    asyncHandler(controller.sandboxCompleteCheckout),
  );

  router.post(
    '/sandbox/dispatch-webhook',
    validateRequest({ body: sandboxDispatchWebhookSchema }),
    asyncHandler(controller.sandboxDispatchWebhook),
  );

  return router;
}
