import type { Request, Response } from 'express';
import type {
  BlockGuestInput,
  DiscoverQuery,
  ReportGuestInput,
  SwipeActionInput,
} from '@wedora/validation';
import { sendSuccess } from '../../utils/api-response';
import { AppError } from '../../utils/app-error';
import type { AuditActorContext } from '../admin/admin.mapper';
import type { GuestEventScope } from '../guests/guests.service';
import type { MatchmakingService } from './matchmaking.service';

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

export class MatchmakingController {
  constructor(private readonly service: MatchmakingService) {}

  discover = async (req: Request, res: Response): Promise<void> => {
    const query = req.query as unknown as DiscoverQuery;
    const cards = await this.service.discover(extractGuestScope(req), query);
    sendSuccess(res, cards);
  };

  swipe = async (req: Request, res: Response): Promise<void> => {
    const body = req.body as SwipeActionInput;
    const result = await this.service.swipe(extractGuestScope(req), body, extractActor(req));
    sendSuccess(res, result);
  };

  block = async (req: Request, res: Response): Promise<void> => {
    const body = req.body as BlockGuestInput;
    const result = await this.service.blockGuest(
      extractGuestScope(req),
      body,
      extractActor(req),
    );
    sendSuccess(res, result, 201);
  };

  report = async (req: Request, res: Response): Promise<void> => {
    const body = req.body as ReportGuestInput;
    const result = await this.service.reportTarget(
      extractGuestScope(req),
      body,
      extractActor(req),
    );
    sendSuccess(res, result, 201);
  };
}
