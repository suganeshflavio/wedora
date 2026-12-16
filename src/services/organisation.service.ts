import type {
  AdminEventItem,
  EventManagerAssignmentItem,
  MyOrganisationContextItem,
  OrgAnalyticsOverview,
  OrgEventDetail,
  OrgProfileDetail,
  OrgStaffMemberItem,
  OrgSubscriptionOverview,
  PaginationMeta,
} from '@wedora/shared-types';
import type {
  AssignEventManagerInput,
  CreateOrgEventInput,
  InviteOrgStaffInput,
  UpdateOrgEventInput,
  UpdateOrgProfileInput,
  UpdateOrgStaffInput,
} from '@wedora/validation';
import { apiPaginatedRequest, apiRequest, buildQueryString } from './api-client';

export interface ListOrgStaffParams {
  page?: number;
  limit?: number;
  search?: string;
  role?: string;
  status?: string;
}

export interface ListOrgEventsParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
}

export function fetchMyOrganisations(): Promise<MyOrganisationContextItem[]> {
  return apiRequest<MyOrganisationContextItem[]>('/api/v1/organisations/mine');
}

export function acceptOrganisationInvitation(
  memberId: string,
): Promise<MyOrganisationContextItem> {
  return apiRequest<MyOrganisationContextItem>(
    `/api/v1/organisations/invitations/${memberId}/accept`,
    { method: 'POST' },
  );
}

export function fetchOrgProfile(orgId: string): Promise<OrgProfileDetail> {
  return apiRequest<OrgProfileDetail>(`/api/v1/organisations/${orgId}/profile`);
}

export function updateOrgProfile(
  orgId: string,
  input: UpdateOrgProfileInput,
): Promise<OrgProfileDetail> {
  return apiRequest<OrgProfileDetail>(`/api/v1/organisations/${orgId}/profile`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
}

export function fetchOrgSubscription(orgId: string): Promise<OrgSubscriptionOverview> {
  return apiRequest<OrgSubscriptionOverview>(`/api/v1/organisations/${orgId}/subscription`);
}

export function fetchOrgAnalytics(orgId: string): Promise<OrgAnalyticsOverview> {
  return apiRequest<OrgAnalyticsOverview>(`/api/v1/organisations/${orgId}/analytics`);
}

export function fetchOrgStaff(
  orgId: string,
  params: ListOrgStaffParams,
): Promise<{ items: OrgStaffMemberItem[]; meta: PaginationMeta }> {
  return apiPaginatedRequest<OrgStaffMemberItem>(
    `/api/v1/organisations/${orgId}/staff${buildQueryString({ ...params })}`,
  );
}

export function inviteOrgStaff(
  orgId: string,
  input: InviteOrgStaffInput,
): Promise<OrgStaffMemberItem> {
  return apiRequest<OrgStaffMemberItem>(`/api/v1/organisations/${orgId}/staff`, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function updateOrgStaff(
  orgId: string,
  memberId: string,
  input: UpdateOrgStaffInput,
): Promise<OrgStaffMemberItem> {
  return apiRequest<OrgStaffMemberItem>(`/api/v1/organisations/${orgId}/staff/${memberId}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
}

export function removeOrgStaff(
  orgId: string,
  memberId: string,
): Promise<{ removed: true }> {
  return apiRequest<{ removed: true }>(`/api/v1/organisations/${orgId}/staff/${memberId}`, {
    method: 'DELETE',
  });
}

export function fetchOrgEvents(
  orgId: string,
  params: ListOrgEventsParams,
): Promise<{ items: AdminEventItem[]; meta: PaginationMeta }> {
  return apiPaginatedRequest<AdminEventItem>(
    `/api/v1/organisations/${orgId}/events${buildQueryString({ ...params })}`,
  );
}

export function fetchOrgEventDetail(
  orgId: string,
  eventId: string,
): Promise<OrgEventDetail> {
  return apiRequest<OrgEventDetail>(`/api/v1/organisations/${orgId}/events/${eventId}`);
}

export function createOrgEvent(
  orgId: string,
  input: CreateOrgEventInput,
): Promise<OrgEventDetail> {
  return apiRequest<OrgEventDetail>(`/api/v1/organisations/${orgId}/events`, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function updateOrgEvent(
  orgId: string,
  eventId: string,
  input: UpdateOrgEventInput,
): Promise<OrgEventDetail> {
  return apiRequest<OrgEventDetail>(`/api/v1/organisations/${orgId}/events/${eventId}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
}

export function publishOrgEvent(orgId: string, eventId: string): Promise<OrgEventDetail> {
  return apiRequest<OrgEventDetail>(
    `/api/v1/organisations/${orgId}/events/${eventId}/publish`,
    { method: 'POST' },
  );
}

export function archiveOrgEvent(orgId: string, eventId: string): Promise<OrgEventDetail> {
  return apiRequest<OrgEventDetail>(
    `/api/v1/organisations/${orgId}/events/${eventId}/archive`,
    { method: 'POST' },
  );
}

export function fetchEventManagers(
  orgId: string,
  eventId: string,
): Promise<EventManagerAssignmentItem[]> {
  return apiRequest<EventManagerAssignmentItem[]>(
    `/api/v1/organisations/${orgId}/events/${eventId}/managers`,
  );
}

export function assignEventManager(
  orgId: string,
  eventId: string,
  input: AssignEventManagerInput,
): Promise<EventManagerAssignmentItem> {
  return apiRequest<EventManagerAssignmentItem>(
    `/api/v1/organisations/${orgId}/events/${eventId}/managers`,
    {
      method: 'POST',
      body: JSON.stringify(input),
    },
  );
}

export function removeEventManager(
  orgId: string,
  eventId: string,
  userId: string,
): Promise<{ removed: true }> {
  return apiRequest<{ removed: true }>(
    `/api/v1/organisations/${orgId}/events/${eventId}/managers/${userId}`,
    { method: 'DELETE' },
  );
}
