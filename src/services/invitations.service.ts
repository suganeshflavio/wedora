import type {
  EventGuestListItem,
  EventInvitationItem,
  GuestEventMembershipItem,
  PaginationMeta,
  PublicInvitationPreview,
} from '@wedora/shared-types';
import type {
  CreateEventInvitationInput,
  JoinEventViaInvitationInput,
} from '@wedora/validation';
import { webEnv } from '@/lib/env';
import { apiPaginatedRequest, apiRequest, buildQueryString } from './api-client';

export function fetchEventInvitations(
  eventId: string,
  params: { page?: number; limit?: number; isActive?: boolean; search?: string },
): Promise<{ items: EventInvitationItem[]; meta: PaginationMeta }> {
  return apiPaginatedRequest<EventInvitationItem>(
    `/api/v1/events/${eventId}/invitations${buildQueryString({ ...params })}`,
  );
}

export function fetchEventGuests(
  eventId: string,
  params: { page?: number; limit?: number },
): Promise<{ items: EventGuestListItem[]; meta: PaginationMeta }> {
  return apiPaginatedRequest<EventGuestListItem>(
    `/api/v1/events/${eventId}/guests${buildQueryString({ ...params })}`,
  );
}

export function createEventInvitation(
  eventId: string,
  input: CreateEventInvitationInput,
): Promise<EventInvitationItem> {
  return apiRequest<EventInvitationItem>(`/api/v1/events/${eventId}/invitations`, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function revokeEventInvitation(
  eventId: string,
  invId: string,
): Promise<{ id: string; isActive: false }> {
  return apiRequest<{ id: string; isActive: false }>(
    `/api/v1/events/${eventId}/invitations/${invId}/revoke`,
    { method: 'PATCH' },
  );
}

export function buildInvitationQrPngDownloadUrl(eventId: string, invId: string): string {
  return `${webEnv.apiBaseUrl}/api/v1/events/${eventId}/invitations/${invId}/qr`;
}

export function fetchInvitationPreview(token: string): Promise<PublicInvitationPreview> {
  return apiRequest<PublicInvitationPreview>(
    `/api/v1/invitations/${encodeURIComponent(token)}/preview`,
  );
}

export function joinEventViaToken(
  token: string,
  input: JoinEventViaInvitationInput,
): Promise<GuestEventMembershipItem> {
  return apiRequest<GuestEventMembershipItem>(
    `/api/v1/invitations/${encodeURIComponent(token)}/join`,
    {
      method: 'POST',
      body: JSON.stringify(input),
    },
  );
}
