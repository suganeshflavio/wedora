import type {
  AdminAuditLogItem,
  AdminEventItem,
  AdminOrganisationDetail,
  AdminOrganisationItem,
  AdminOwnerInvitationItem,
  AdminPlatformAnalyticsOverview,
  AdminSubscriptionItem,
  AdminSubscriptionPlanItem,
  PaginationMeta,
} from '@wedora/shared-types';
import type {
  AdminCreateEventInput,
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
import { apiPaginatedRequest, apiRequest, buildQueryString } from './api-client';

export interface ListOrganisationsParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface ListEventsParams {
  page?: number;
  limit?: number;
  search?: string;
  organisationId?: string;
  status?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface ListSubscriptionsParams {
  page?: number;
  limit?: number;
  search?: string;
  organisationId?: string;
  status?: string;
  planId?: string;
}

export interface ListAuditLogsParams {
  page?: number;
  limit?: number;
  search?: string;
  organisationId?: string;
  action?: string;
  entityType?: string;
}

export function fetchPlatformAnalytics(
  days = 14,
): Promise<AdminPlatformAnalyticsOverview> {
  return apiRequest<AdminPlatformAnalyticsOverview>(
    `/api/v1/admin/analytics/overview${buildQueryString({ days })}`,
  );
}

export function fetchAdminOrganisations(
  params: ListOrganisationsParams,
): Promise<{ items: AdminOrganisationItem[]; meta: PaginationMeta }> {
  return apiPaginatedRequest<AdminOrganisationItem>(
    `/api/v1/admin/organisations${buildQueryString({ ...params })}`,
  );
}

export function fetchAdminOrganisationDetail(
  orgId: string,
): Promise<AdminOrganisationDetail> {
  return apiRequest<AdminOrganisationDetail>(`/api/v1/admin/organisations/${orgId}`);
}

export function createAdminOrganisation(
  input: CreateOrganisationInput,
): Promise<AdminOrganisationDetail> {
  return apiRequest<AdminOrganisationDetail>('/api/v1/admin/organisations', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function updateAdminOrganisation(
  orgId: string,
  input: UpdateOrganisationInput,
): Promise<AdminOrganisationDetail> {
  return apiRequest<AdminOrganisationDetail>(`/api/v1/admin/organisations/${orgId}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
}

export function updateAdminOrganisationStatus(
  orgId: string,
  input: UpdateOrganisationStatusInput,
): Promise<AdminOrganisationDetail> {
  return apiRequest<AdminOrganisationDetail>(`/api/v1/admin/organisations/${orgId}/status`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
}

export function deleteAdminOrganisation(orgId: string): Promise<{ deleted: true }> {
  return apiRequest<{ deleted: true }>(`/api/v1/admin/organisations/${orgId}`, {
    method: 'DELETE',
  });
}

export function inviteOrganisationOwner(
  orgId: string,
  input: InviteOrganisationOwnerInput,
): Promise<AdminOwnerInvitationItem> {
  return apiRequest<AdminOwnerInvitationItem>(
    `/api/v1/admin/organisations/${orgId}/owner-invitations`,
    {
      method: 'POST',
      body: JSON.stringify(input),
    },
  );
}

export function revokeOwnerInvitation(
  orgId: string,
  memberId: string,
): Promise<{ revoked: true }> {
  return apiRequest<{ revoked: true }>(
    `/api/v1/admin/organisations/${orgId}/owner-invitations/${memberId}`,
    {
      method: 'DELETE',
    },
  );
}

export function fetchSubscriptionPlans(): Promise<AdminSubscriptionPlanItem[]> {
  return apiRequest<AdminSubscriptionPlanItem[]>('/api/v1/admin/subscriptions/plans');
}

export function createSubscriptionPlan(
  input: CreateSubscriptionPlanInput,
): Promise<AdminSubscriptionPlanItem> {
  return apiRequest<AdminSubscriptionPlanItem>('/api/v1/admin/subscriptions/plans', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function updateSubscriptionPlan(
  planId: string,
  input: UpdateSubscriptionPlanInput,
): Promise<AdminSubscriptionPlanItem> {
  return apiRequest<AdminSubscriptionPlanItem>(`/api/v1/admin/subscriptions/plans/${planId}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
}

export function fetchAdminSubscriptions(
  params: ListSubscriptionsParams,
): Promise<{ items: AdminSubscriptionItem[]; meta: PaginationMeta }> {
  return apiPaginatedRequest<AdminSubscriptionItem>(
    `/api/v1/admin/subscriptions${buildQueryString({ ...params })}`,
  );
}

export function createAdminSubscription(
  input: CreateSubscriptionInput,
): Promise<AdminSubscriptionItem> {
  return apiRequest<AdminSubscriptionItem>('/api/v1/admin/subscriptions', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function updateAdminSubscription(
  subscriptionId: string,
  input: UpdateSubscriptionInput,
): Promise<AdminSubscriptionItem> {
  return apiRequest<AdminSubscriptionItem>(`/api/v1/admin/subscriptions/${subscriptionId}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
}

export function fetchAdminGlobalEvents(
  params: ListEventsParams,
): Promise<{ items: AdminEventItem[]; meta: PaginationMeta }> {
  return apiPaginatedRequest<AdminEventItem>(
    `/api/v1/admin/events${buildQueryString({ ...params })}`,
  );
}

export function createAdminEvent(input: AdminCreateEventInput): Promise<AdminEventItem> {
  return apiRequest<AdminEventItem>('/api/v1/admin/events', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function updateAdminEventStatus(
  eventId: string,
  input: AdminUpdateEventStatusInput,
): Promise<AdminEventItem> {
  return apiRequest<AdminEventItem>(`/api/v1/admin/events/${eventId}/status`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
}

export function fetchAdminAuditLogs(
  params: ListAuditLogsParams,
): Promise<{ items: AdminAuditLogItem[]; meta: PaginationMeta }> {
  return apiPaginatedRequest<AdminAuditLogItem>(
    `/api/v1/admin/audit-logs${buildQueryString({ ...params })}`,
  );
}
