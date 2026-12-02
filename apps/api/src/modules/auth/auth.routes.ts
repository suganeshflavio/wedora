import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import {
  otpRequestSchema,
  otpVerifySchema,
  passwordLoginSchema,
} from '@wedora/validation';
import { env } from '../../config/env';
import type { AppPrismaClient } from '../../config/prisma';
import { createAuthMiddleware } from '../../middlewares/auth.middleware';
import { validateRequest } from '../../middlewares/validate';
import type { OtpSender } from '../../services/otp.service';
import { asyncHandler } from '../../utils/async-handler';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';

export function createAuthRouter(db: AppPrismaClient, otpSender?: OtpSender): Router {
  const router = Router();
  const service = new AuthService(db, otpSender);
  const controller = new AuthController(service);
  const authMiddleware = createAuthMiddleware(db);

  const otpLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: env.NODE_ENV === 'test' ? 100 : 15,
    standardHeaders: true,
    legacyHeaders: false,
  });

  router.post(
    '/login',
    validateRequest({ body: passwordLoginSchema }),
    asyncHandler(controller.login),
  );
  router.post(
    '/otp/request',
    otpLimiter,
    validateRequest({ body: otpRequestSchema }),
    asyncHandler(controller.requestOtp),
  );
  router.post(
    '/otp/verify',
    otpLimiter,
    validateRequest({ body: otpVerifySchema }),
    asyncHandler(controller.verifyOtp),
  );
  router.post('/logout', asyncHandler(controller.logout));
  router.get('/me', authMiddleware, asyncHandler(controller.me));

  return router;
}
