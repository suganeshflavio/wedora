import type { Request, Response } from 'express';
import { sendSuccess } from '../../utils/api-response';
import { AppError } from '../../utils/app-error';
import type { AuditActorContext } from '../admin/admin.mapper';
import type { GuestEventScope } from '../guests/guests.service';
import type { MatchesService } from './matches.service';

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

export class MatchesController {
  constructor(private readonly service: MatchesService) {}

  listMatches = async (req: Request, res: Response): Promise<void> => {
    const items = await this.service.listMatches(extractGuestScope(req));
    sendSuccess(res, items);
  };

  unmatch = async (req: Request, res: Response): Promise<void> => {
    const result = await this.service.unmatch(
      extractGuestScope(req),
      req.params.matchId,
      extractActor(req),
    );
    sendSuccess(res, result);
  };
}
