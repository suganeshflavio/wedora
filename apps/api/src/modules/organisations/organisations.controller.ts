import type { Request, Response } from 'express';
import type {
  AssignEventManagerInput,
  CreateOrgEventInput,
  InviteOrgStaffInput,
  OrgEventsQuery,
  OrgStaffQuery,
  UpdateOrgEventInput,
  UpdateOrgProfileInput,
  UpdateOrgStaffInput,
} from '@wedora/validation';
import { sendPaginated, sendSuccess } from '../../utils/api-response';
import { AppError } from '../../utils/app-error';
import type { AuditActorContext } from '../admin/admin.mapper';
import type { TenantScope } from './organisations.repository';
import type { OrganisationsService } from './organisations.service';

function extractTenantScope(req: Request): TenantScope {
  if (!req.auth || !req.tenant) {
    throw new AppError(403, 'TENANT_ACCESS_DENIED', 'Verified organisation context is required');
  }
  return {
    organisationId: req.tenant.organisationId,
    orgRole: req.tenant.orgRole,
    userId: req.auth.userId,
  };
}

function extractActor(req: Request): AuditActorContext {
  if (!req.auth) {
    throw new AppError(401, 'UNAUTHORIZED', 'Authentication is required');
  }
  return {
    userId: req.auth.userId,
    role: req.tenant?.orgRole ?? req.auth.globalRole,
    ipAddress: req.ip,
    userAgent: req.header('user-agent'),
    requestId: req.requestId,
  };
}

export class OrganisationsController {
  constructor(private readonly service: OrganisationsService) {}

  listMine = async (req: Request, res: Response): Promise<void> => {
    if (!req.auth) throw new AppError(401, 'UNAUTHORIZED', 'Authentication is required');
    const items = await this.service.listMyOrganisations(req.auth.userId);
    sendSuccess(res, items);
  };

  acceptInvitation = async (req: Request, res: Response): Promise<void> => {
    if (!req.auth) throw new AppError(401, 'UNAUTHORIZED', 'Authentication is required');
    const item = await this.service.acceptInvitation(
      req.auth.userId,
      req.params.memberId,
      extractActor(req),
    );
    sendSuccess(res, item);
  };

  getProfile = async (req: Request, res: Response): Promise<void> => {
    const profile = await this.service.getOrganisationProfile(extractTenantScope(req));
    sendSuccess(res, profile);
  };

  updateProfile = async (req: Request, res: Response): Promise<void> => {
    const body = req.body as UpdateOrgProfileInput;
    const profile = await this.service.updateOrganisationProfile(
      extractTenantScope(req),
      body,
      extractActor(req),
    );
    sendSuccess(res, profile);
  };

  getSubscription = async (req: Request, res: Response): Promise<void> => {
    const overview = await this.service.getOrganisationSubscription(extractTenantScope(req));
    sendSuccess(res, overview);
  };

  getAnalytics = async (req: Request, res: Response): Promise<void> => {
    const analytics = await this.service.getOrganisationAnalytics(extractTenantScope(req));
    sendSuccess(res, analytics);
  };

  listStaff = async (req: Request, res: Response): Promise<void> => {
    const query = req.query as unknown as OrgStaffQuery;
    const result = await this.service.listStaffMembers(extractTenantScope(req), query);
    sendPaginated(res, result.items, result.meta);
  };

  inviteStaff = async (req: Request, res: Response): Promise<void> => {
    const body = req.body as InviteOrgStaffInput;
    const member = await this.service.inviteStaffMember(
      extractTenantScope(req),
      body,
      extractActor(req),
    );
    sendSuccess(res, member, 201);
  };

  updateStaff = async (req: Request, res: Response): Promise<void> => {
    const body = req.body as UpdateOrgStaffInput;
    const member = await this.service.updateStaffMember(
      extractTenantScope(req),
      req.params.memberId,
      body,
      extractActor(req),
    );
    sendSuccess(res, member);
  };

  removeStaff = async (req: Request, res: Response): Promise<void> => {
    const result = await this.service.removeStaffMember(
      extractTenantScope(req),
      req.params.memberId,
      extractActor(req),
    );
    sendSuccess(res, result);
  };

  listEvents = async (req: Request, res: Response): Promise<void> => {
    const query = req.query as unknown as OrgEventsQuery;
    const result = await this.service.listEvents(extractTenantScope(req), query);
    sendPaginated(res, result.items, result.meta);
  };

  createEvent = async (req: Request, res: Response): Promise<void> => {
    const body = req.body as CreateOrgEventInput;
    const event = await this.service.createEvent(
      extractTenantScope(req),
      body,
      extractActor(req),
    );
    sendSuccess(res, event, 201);
  };

  getEventDetail = async (req: Request, res: Response): Promise<void> => {
    const event = await this.service.getEventDetail(
      extractTenantScope(req),
      req.params.eventId,
    );
    sendSuccess(res, event);
  };

  updateEvent = async (req: Request, res: Response): Promise<void> => {
    const body = req.body as UpdateOrgEventInput;
    const event = await this.service.updateEvent(
      extractTenantScope(req),
      req.params.eventId,
      body,
      extractActor(req),
    );
    sendSuccess(res, event);
  };

  publishEvent = async (req: Request, res: Response): Promise<void> => {
    const event = await this.service.publishEvent(
      extractTenantScope(req),
      req.params.eventId,
      extractActor(req),
    );
    sendSuccess(res, event);
  };

  archiveEvent = async (req: Request, res: Response): Promise<void> => {
    const event = await this.service.archiveEvent(
      extractTenantScope(req),
      req.params.eventId,
      extractActor(req),
    );
    sendSuccess(res, event);
  };

  listEventManagers = async (req: Request, res: Response): Promise<void> => {
    const managers = await this.service.listEventManagers(
      extractTenantScope(req),
      req.params.eventId,
    );
    sendSuccess(res, managers);
  };

  assignEventManager = async (req: Request, res: Response): Promise<void> => {
    const body = req.body as AssignEventManagerInput;
    const manager = await this.service.assignEventManager(
      extractTenantScope(req),
      req.params.eventId,
      body,
      extractActor(req),
    );
    sendSuccess(res, manager, 201);
  };

  removeEventManager = async (req: Request, res: Response): Promise<void> => {
    const result = await this.service.removeEventManager(
      extractTenantScope(req),
      req.params.eventId,
      req.params.userId,
      extractActor(req),
    );
    sendSuccess(res, result);
  };
}
