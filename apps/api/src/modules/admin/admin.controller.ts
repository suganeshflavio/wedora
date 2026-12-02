import type { Request, Response } from 'express';
import type {
  AdminAnalyticsQuery,
  AdminAuditLogsQuery,
  AdminCreateEventInput,
  AdminEventsQuery,
  AdminOrganisationsQuery,
  AdminSubscriptionsQuery,
  AdminUpdateEventStatusInput,
  CreateOrganisationInput,
  CreateSubscriptionInput,
  CreateSubscriptionPlanInput,
  InviteOrganisationOwnerInput,
  UpdateOrganisationInput,
  UpdateOrganisationStatusInput,
  UpdateSubscriptionInput,
  UpdateSubscriptionPlanInput,
} from '@wedora/validation';
import { sendPaginated, sendSuccess } from '../../utils/api-response';
import { AppError } from '../../utils/app-error';
import type { AuditActorContext } from './admin.mapper';
import type { AdminService } from './admin.service';

function extractAuditActor(req: Request): AuditActorContext {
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

export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  getPlatformAnalytics = async (req: Request, res: Response): Promise<void> => {
    const query = req.query as unknown as AdminAnalyticsQuery;
    const overview = await this.adminService.getPlatformAnalyticsOverview(query);
    sendSuccess(res, overview);
  };

  listOrganisations = async (req: Request, res: Response): Promise<void> => {
    const query = req.query as unknown as AdminOrganisationsQuery;
    const result = await this.adminService.listOrganisations(query);
    sendPaginated(res, result.items, result.meta);
  };

  getOrganisation = async (req: Request, res: Response): Promise<void> => {
    const detail = await this.adminService.getOrganisationDetail(req.params.orgId);
    sendSuccess(res, detail);
  };

  createOrganisation = async (req: Request, res: Response): Promise<void> => {
    const input = req.body as CreateOrganisationInput;
    const detail = await this.adminService.createOrganisation(input, extractAuditActor(req));
    sendSuccess(res, detail, 201);
  };

  updateOrganisation = async (req: Request, res: Response): Promise<void> => {
    const input = req.body as UpdateOrganisationInput;
    const detail = await this.adminService.updateOrganisation(
      req.params.orgId,
      input,
      extractAuditActor(req),
    );
    sendSuccess(res, detail);
  };

  updateOrganisationStatus = async (req: Request, res: Response): Promise<void> => {
    const input = req.body as UpdateOrganisationStatusInput;
    const detail = await this.adminService.updateOrganisationStatus(
      req.params.orgId,
      input,
      extractAuditActor(req),
    );
    sendSuccess(res, detail);
  };

  deleteOrganisation = async (req: Request, res: Response): Promise<void> => {
    const result = await this.adminService.deleteOrganisation(
      req.params.orgId,
      extractAuditActor(req),
    );
    sendSuccess(res, result);
  };

  listOwnerInvitations = async (req: Request, res: Response): Promise<void> => {
    const invitations = await this.adminService.listOwnerInvitations(req.params.orgId);
    sendSuccess(res, invitations);
  };

  inviteOwner = async (req: Request, res: Response): Promise<void> => {
    const input = req.body as InviteOrganisationOwnerInput;
    const invitation = await this.adminService.inviteOrganisationOwner(
      req.params.orgId,
      input,
      extractAuditActor(req),
    );
    sendSuccess(res, invitation, 201);
  };

  revokeOwnerInvitation = async (req: Request, res: Response): Promise<void> => {
    const result = await this.adminService.revokeOwnerInvitation(
      req.params.orgId,
      req.params.memberId,
      extractAuditActor(req),
    );
    sendSuccess(res, result);
  };

  listSubscriptionPlans = async (_req: Request, res: Response): Promise<void> => {
    const plans = await this.adminService.listSubscriptionPlans();
    sendSuccess(res, plans);
  };

  createSubscriptionPlan = async (req: Request, res: Response): Promise<void> => {
    const input = req.body as CreateSubscriptionPlanInput;
    const plan = await this.adminService.createSubscriptionPlan(input, extractAuditActor(req));
    sendSuccess(res, plan, 201);
  };

  updateSubscriptionPlan = async (req: Request, res: Response): Promise<void> => {
    const input = req.body as UpdateSubscriptionPlanInput;
    const plan = await this.adminService.updateSubscriptionPlan(
      req.params.planId,
      input,
      extractAuditActor(req),
    );
    sendSuccess(res, plan);
  };

  listSubscriptions = async (req: Request, res: Response): Promise<void> => {
    const query = req.query as unknown as AdminSubscriptionsQuery;
    const result = await this.adminService.listSubscriptions(query);
    sendPaginated(res, result.items, result.meta);
  };

  createSubscription = async (req: Request, res: Response): Promise<void> => {
    const input = req.body as CreateSubscriptionInput;
    const subscription = await this.adminService.createSubscription(input, extractAuditActor(req));
    sendSuccess(res, subscription, 201);
  };

  updateSubscription = async (req: Request, res: Response): Promise<void> => {
    const input = req.body as UpdateSubscriptionInput;
    const subscription = await this.adminService.updateSubscription(
      req.params.subscriptionId,
      input,
      extractAuditActor(req),
    );
    sendSuccess(res, subscription);
  };

  listGlobalEvents = async (req: Request, res: Response): Promise<void> => {
    const query = req.query as unknown as AdminEventsQuery;
    const result = await this.adminService.listGlobalEvents(query);
    sendPaginated(res, result.items, result.meta);
  };

  createEventForOrganisation = async (req: Request, res: Response): Promise<void> => {
    const input = req.body as AdminCreateEventInput;
    const event = await this.adminService.createEventForOrganisation(input, extractAuditActor(req));
    sendSuccess(res, event, 201);
  };

  updateEventStatus = async (req: Request, res: Response): Promise<void> => {
    const input = req.body as AdminUpdateEventStatusInput;
    const event = await this.adminService.updateEventStatus(
      req.params.eventId,
      input,
      extractAuditActor(req),
    );
    sendSuccess(res, event);
  };

  listAuditLogs = async (req: Request, res: Response): Promise<void> => {
    const query = req.query as unknown as AdminAuditLogsQuery;
    const result = await this.adminService.listAuditLogs(query);
    sendPaginated(res, result.items, result.meta);
  };
}
