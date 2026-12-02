import type { Request, Response } from 'express';
import { sendSuccess } from '../../utils/api-response';
import { AppError } from '../../utils/app-error';
import type { AuditActorContext } from '../admin/admin.mapper';
import type { PaymentsService } from './payments.service';

function extractActor(req: Request): AuditActorContext {
  if (!req.auth) {
    throw new AppError(401, 'UNAUTHORIZED', 'Authentication is required');
  }
  return {
    userId: req.auth.userId,
    role: req.auth.globalRole,
    ipAddress: req.ip,
    userAgent: req.header('user-agent'),
    requestId: req.requestId,
  };
}

export class PaymentsController {
  constructor(private readonly service: PaymentsService) {}

  verifyPayment = async (req: Request, res: Response): Promise<void> => {
    if (!req.auth) {
      throw new AppError(401, 'UNAUTHORIZED', 'Authentication is required');
    }
    const result = await this.service.verifyCheckoutResponse(
      req.auth.userId,
      req.body,
      extractActor(req),
    );
    sendSuccess(res, result);
  };

  getContributionStatus = async (req: Request, res: Response): Promise<void> => {
    if (!req.auth) {
      throw new AppError(401, 'UNAUTHORIZED', 'Authentication is required');
    }
    const result = await this.service.getContributionStatus(
      req.params.contributionId,
      req.auth.userId,
      req.auth.globalRole,
    );
    sendSuccess(res, result);
  };

  razorpayWebhook = async (req: Request, res: Response): Promise<void> => {
    const rawBody =
      req.rawBody ?? Buffer.from(JSON.stringify(req.body ?? {}), 'utf8');
    const result = await this.service.handleSignedWebhook({
      gateway: 'RAZORPAY',
      rawBody,
      signatureHeader: req.header('x-razorpay-signature'),
      payload: (req.body ?? {}) as Record<string, unknown>,
    });
    sendSuccess(res, result);
  };

  cashfreeWebhook = async (req: Request, res: Response): Promise<void> => {
    const rawBody =
      req.rawBody ?? Buffer.from(JSON.stringify(req.body ?? {}), 'utf8');
    const result = await this.service.handleSignedWebhook({
      gateway: 'CASHFREE',
      rawBody,
      signatureHeader: req.header('x-webhook-signature'),
      timestampHeader: req.header('x-webhook-timestamp'),
      payload: (req.body ?? {}) as Record<string, unknown>,
    });
    sendSuccess(res, result);
  };

  sandboxCompleteCheckout = async (req: Request, res: Response): Promise<void> => {
    if (!req.auth) {
      throw new AppError(401, 'UNAUTHORIZED', 'Authentication is required');
    }
    const result = await this.service.sandboxCompleteCheckout(
      req.auth.userId,
      req.body,
    );
    sendSuccess(res, result);
  };

  sandboxDispatchWebhook = async (req: Request, res: Response): Promise<void> => {
    if (!req.auth) {
      throw new AppError(401, 'UNAUTHORIZED', 'Authentication is required');
    }
    const result = await this.service.sandboxDispatchWebhook(
      req.auth.userId,
      req.body,
    );
    sendSuccess(res, result);
  };
}
