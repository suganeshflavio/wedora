import type { Request, Response } from 'express';
import type { ListMessagesQuery, SendMessageInput } from '@wedora/validation';
import { sendPaginated, sendSuccess } from '../../utils/api-response';
import { AppError } from '../../utils/app-error';
import type { GuestEventScope } from '../guests/guests.service';
import type { ChatService } from './chat.service';

function extractGuestScope(req: Request): GuestEventScope {
  if (!req.guestContext) {
    throw new AppError(403, 'EVENT_ACCESS_DENIED', 'Verified guest event access is required');
  }
  return req.guestContext;
}

export class ChatController {
  constructor(private readonly service: ChatService) {}

  listConversations = async (req: Request, res: Response): Promise<void> => {
    const items = await this.service.listConversations(extractGuestScope(req));
    sendSuccess(res, items);
  };

  listMessages = async (req: Request, res: Response): Promise<void> => {
    const query = req.query as unknown as ListMessagesQuery;
    const result = await this.service.listMessages(
      extractGuestScope(req),
      req.params.convId,
      query,
    );
    sendPaginated(res, result.items, result.meta);
  };

  sendMessage = async (req: Request, res: Response): Promise<void> => {
    const body = req.body as SendMessageInput;
    const msg = await this.service.sendMessage(
      extractGuestScope(req),
      req.params.convId,
      body,
    );
    sendSuccess(res, msg, 201);
  };
}
