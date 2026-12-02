import type { Request, Response } from 'express';
import type { ListContributionsQuery } from '@wedora/validation';
import { sendSuccess } from '../../utils/api-response';
import { AppError } from '../../utils/app-error';
import type { AuditActorContext } from '../admin/admin.mapper';
import { renderDigitalReceiptHtml } from '../gift-goals/dreams.mapper';
import type { ContributionsService } from './contributions.service';

function extractActor(req: Request): AuditActorContext {
  if (!req.auth) {
    throw new AppError(401, 'UNAUTHORIZED', 'Authentication is required');
  }
  return {
    userId: req.auth.userId,
    role: req.eventContext?.effectiveRole ?? req.auth.globalRole,
    ipAddress: req.ip,
    userAgent: req.header('user-agent'),
    requestId: req.requestId,
  };
}

export class ContributionsController {
  constructor(private readonly service: ContributionsService) {}

  listPublicBlessings = async (req: Request, res: Response): Promise<void> => {
    if (!req.auth) {
      throw new AppError(401, 'UNAUTHORIZED', 'Authentication is required');
    }
    const items = await this.service.listPublicBlessings(
      req.params.eventId,
      req.auth.userId,
    );
    sendSuccess(res, items);
  };

  listMyContributions = async (req: Request, res: Response): Promise<void> => {
    if (!req.auth) {
      throw new AppError(401, 'UNAUTHORIZED', 'Authentication is required');
    }
    const items = await this.service.listMyContributions(
      req.params.eventId,
      req.auth.userId,
    );
    sendSuccess(res, items);
  };

  listEventContributionsForCouple = async (req: Request, res: Response): Promise<void> => {
    if (!req.eventContext) {
      throw new AppError(403, 'EVENT_ACCESS_DENIED', 'Couple or event access required');
    }
    const result = await this.service.listEventContributionsForCouple(
      req.eventContext.eventId,
      req.eventContext.organisationId,
      req.query as unknown as ListContributionsQuery,
    );
    res.status(200).json({
      success: true,
      data: result.items,
      meta: result.meta,
      ledgerEntries: result.ledgerEntries,
      error: null,
      timestamp: new Date().toISOString(),
    });
  };

  initiateContribution = async (req: Request, res: Response): Promise<void> => {
    if (!req.auth) {
      throw new AppError(401, 'UNAUTHORIZED', 'Authentication is required');
    }

    const headerKey = req.header('idempotency-key')?.trim();
    const bodyKey =
      typeof req.body?.idempotencyKey === 'string'
        ? req.body.idempotencyKey.trim()
        : '';
    const idempotencyKey = headerKey || bodyKey;

    if (!idempotencyKey || idempotencyKey.length < 8) {
      throw new AppError(
        400,
        'IDEMPOTENCY_KEY_REQUIRED',
        'Provide a unique Idempotency-Key header (minimum 8 characters) to prevent duplicate orders',
      );
    }

    const result = await this.service.initiateContribution(
      req.params.eventId,
      req.auth.userId,
      req.body,
      idempotencyKey,
      extractActor(req),
    );
    sendSuccess(res, result, result.reusedFromIdempotency ? 200 : 201);
  };

  getDigitalReceipt = async (req: Request, res: Response): Promise<void> => {
    if (!req.auth) {
      throw new AppError(401, 'UNAUTHORIZED', 'Authentication is required');
    }
    const receipt = await this.service.getDigitalReceipt(
      req.params.contributionId,
      req.auth.userId,
      req.auth.globalRole,
    );
    sendSuccess(res, receipt);
  };

  downloadDigitalReceiptHtml = async (req: Request, res: Response): Promise<void> => {
    if (!req.auth) {
      throw new AppError(401, 'UNAUTHORIZED', 'Authentication is required');
    }
    const receipt = await this.service.getDigitalReceipt(
      req.params.contributionId,
      req.auth.userId,
      req.auth.globalRole,
    );
    const html = renderDigitalReceiptHtml(receipt);
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `inline; filename="${receipt.receiptNumber}.html"`,
    );
    res.status(200).send(html);
  };

  initiateRefund = async (req: Request, res: Response): Promise<void> => {
    if (!req.eventContext) {
      throw new AppError(403, 'EVENT_ACCESS_DENIED', 'Couple or event access required');
    }
    const updated = await this.service.initiateRefund(
      req.eventContext.eventId,
      req.eventContext.organisationId,
      req.params.contributionId,
      req.body,
      extractActor(req),
    );
    sendSuccess(res, updated);
  };
}
