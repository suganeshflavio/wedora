import type { Request, Response } from 'express';
import type {
  CreateEventInvitationInput,
  JoinEventViaInvitationInput,
  ListEventInvitationsQuery,
} from '@wedora/validation';
import { sendPaginated, sendSuccess } from '../../utils/api-response';
import { AppError } from '../../utils/app-error';
import type { AuditActorContext } from '../admin/admin.mapper';
import type { InvitationsService } from './invitations.service';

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

function extractEventScope(req: Request): { eventId: string; organisationId: string } {
  if (!req.eventContext) {
    throw new AppError(403, 'EVENT_ACCESS_DENIED', 'Verified event context is required');
  }
  return {
    eventId: req.eventContext.eventId,
    organisationId: req.eventContext.organisationId,
  };
}

export class InvitationsController {
  constructor(private readonly service: InvitationsService) {}

  listEventInvitations = async (req: Request, res: Response): Promise<void> => {
    const query = req.query as unknown as ListEventInvitationsQuery;
    const result = await this.service.listEventInvitations(extractEventScope(req), query);
    sendPaginated(res, result.items, result.meta);
  };

  createEventInvitation = async (req: Request, res: Response): Promise<void> => {
    const body = req.body as CreateEventInvitationInput;
    const item = await this.service.createEventInvitation(
      extractEventScope(req),
      body,
      extractActor(req),
    );
    sendSuccess(res, item, 201);
  };

  downloadQrPng = async (req: Request, res: Response): Promise<void> => {
    const { buffer, filename } = await this.service.downloadInvitationQrPng(
      extractEventScope(req),
      req.params.invId,
    );
    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(buffer);
  };

  revokeEventInvitation = async (req: Request, res: Response): Promise<void> => {
    const result = await this.service.revokeEventInvitation(
      extractEventScope(req),
      req.params.invId,
      extractActor(req),
    );
    sendSuccess(res, result);
  };

  previewByToken = async (req: Request, res: Response): Promise<void> => {
    const preview = await this.service.previewInvitationByToken(req.params.token);
    sendSuccess(res, preview);
  };

  joinByToken = async (req: Request, res: Response): Promise<void> => {
    if (!req.auth) {
      throw new AppError(401, 'UNAUTHORIZED', 'Authentication is required');
    }
    const body = req.body as JoinEventViaInvitationInput;
    const membership = await this.service.joinEventByToken(
      req.params.token,
      req.auth.userId,
      body,
      extractActor(req),
    );
    sendSuccess(res, membership, 201);
  };
}
