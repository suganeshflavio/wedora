import type { Request, Response } from 'express';
import { sendSuccess } from '../../utils/api-response';
import { AppError } from '../../utils/app-error';
import type { AuditActorContext } from '../admin/admin.mapper';
import type { GiftGoalsService } from './gift-goals.service';

function extractEventContext(req: Request) {
  if (!req.eventContext) {
    throw new AppError(403, 'EVENT_ACCESS_DENIED', 'Couple or event access required');
  }
  return req.eventContext;
}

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

export class GiftGoalsController {
  constructor(private readonly service: GiftGoalsService) {}

  listEventGiftGoals = async (req: Request, res: Response): Promise<void> => {
    if (!req.auth) {
      throw new AppError(401, 'UNAUTHORIZED', 'Authentication is required');
    }
    const overview = await this.service.getEventDreamsOverview(
      req.params.eventId,
      req.auth.userId,
    );
    sendSuccess(res, overview);
  };

  createGiftGoal = async (req: Request, res: Response): Promise<void> => {
    const ctx = extractEventContext(req);
    const goal = await this.service.createGiftGoal(
      ctx.eventId,
      ctx.organisationId,
      req.body,
      extractActor(req),
    );
    sendSuccess(res, goal, 201);
  };

  updateGiftGoal = async (req: Request, res: Response): Promise<void> => {
    const ctx = extractEventContext(req);
    const goal = await this.service.updateGiftGoal(
      ctx.eventId,
      ctx.organisationId,
      req.params.goalId,
      req.body,
      extractActor(req),
    );
    sendSuccess(res, goal);
  };

  publishGiftGoal = async (req: Request, res: Response): Promise<void> => {
    const ctx = extractEventContext(req);
    const goal = await this.service.publishGiftGoal(
      ctx.eventId,
      ctx.organisationId,
      req.params.goalId,
      req.body,
      extractActor(req),
    );
    sendSuccess(res, goal);
  };

  deleteGiftGoal = async (req: Request, res: Response): Promise<void> => {
    const ctx = extractEventContext(req);
    const result = await this.service.deleteGiftGoal(
      ctx.eventId,
      ctx.organisationId,
      req.params.goalId,
      extractActor(req),
    );
    sendSuccess(res, result);
  };

  updateBeneficiarySettings = async (req: Request, res: Response): Promise<void> => {
    const ctx = extractEventContext(req);
    const updated = await this.service.updateBeneficiarySettings(
      ctx.eventId,
      ctx.organisationId,
      req.body,
      extractActor(req),
    );
    sendSuccess(res, updated);
  };

  listCoupleMembers = async (req: Request, res: Response): Promise<void> => {
    const ctx = extractEventContext(req);
    const members = await this.service.listCoupleMembers(ctx.eventId, ctx.organisationId);
    sendSuccess(res, members);
  };

  assignCoupleMember = async (req: Request, res: Response): Promise<void> => {
    const ctx = extractEventContext(req);
    const member = await this.service.assignCoupleMember(
      ctx.eventId,
      ctx.organisationId,
      req.body,
      extractActor(req),
    );
    sendSuccess(res, member, 201);
  };

  removeCoupleMember = async (req: Request, res: Response): Promise<void> => {
    const ctx = extractEventContext(req);
    const result = await this.service.removeCoupleMember(
      ctx.eventId,
      ctx.organisationId,
      req.params.userId,
      extractActor(req),
    );
    sendSuccess(res, result);
  };
}
