import type { Request, Response } from 'express';
import type {
  UpdateGuestEventMembershipInput,
  UpsertGuestProfileInput,
} from '@wedora/validation';
import { sendSuccess } from '../../utils/api-response';
import { AppError } from '../../utils/app-error';
import type { AuditActorContext } from '../admin/admin.mapper';
import type { GuestEventScope, GuestsService } from './guests.service';

function extractGuestScope(req: Request): GuestEventScope {
  if (!req.guestContext) {
    throw new AppError(403, 'EVENT_ACCESS_DENIED', 'Verified guest event access is required');
  }
  return req.guestContext;
}

function extractActor(req: Request): AuditActorContext {
  if (!req.auth) {
    throw new AppError(401, 'UNAUTHORIZED', 'Authentication is required');
  }
  return {
    userId: req.auth.userId,
    role: 'GUEST',
    ipAddress: req.ip,
    userAgent: req.header('user-agent'),
    requestId: req.requestId,
  };
}

export class GuestsController {
  constructor(private readonly service: GuestsService) {}

  listMyJoinedEvents = async (req: Request, res: Response): Promise<void> => {
    if (!req.auth) {
      throw new AppError(401, 'UNAUTHORIZED', 'Authentication is required');
    }
    const items = await this.service.listMyJoinedEvents(req.auth.userId);
    sendSuccess(res, items);
  };

  getEventMembership = async (req: Request, res: Response): Promise<void> => {
    const item = await this.service.getEventMembership(extractGuestScope(req));
    sendSuccess(res, item);
  };

  updateEventMembership = async (req: Request, res: Response): Promise<void> => {
    const body = req.body as UpdateGuestEventMembershipInput;
    const updated = await this.service.updateEventMembership(
      extractGuestScope(req),
      body,
      extractActor(req),
    );
    sendSuccess(res, updated);
  };

  getEventProfile = async (req: Request, res: Response): Promise<void> => {
    const result = await this.service.getEventProfile(extractGuestScope(req));
    sendSuccess(res, result);
  };

  upsertEventProfile = async (req: Request, res: Response): Promise<void> => {
    const body = req.body as UpsertGuestProfileInput;
    const profile = await this.service.upsertEventProfile(
      extractGuestScope(req),
      body,
      extractActor(req),
    );
    sendSuccess(res, profile);
  };
}
