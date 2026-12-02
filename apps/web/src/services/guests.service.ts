import type { GuestEventMembershipItem } from '@wedora/shared-types';
import type { UpdateGuestEventMembershipInput } from '@wedora/validation';
import { apiRequest } from './api-client';

export function fetchMyGuestEvents(): Promise<GuestEventMembershipItem[]> {
  return apiRequest<GuestEventMembershipItem[]>('/api/v1/guests/events');
}

export function fetchGuestEventMembership(eventId: string): Promise<GuestEventMembershipItem> {
  return apiRequest<GuestEventMembershipItem>(`/api/v1/guests/events/${eventId}`);
}

export function updateGuestEventMembership(
  eventId: string,
  input: UpdateGuestEventMembershipInput,
): Promise<GuestEventMembershipItem> {
  return apiRequest<GuestEventMembershipItem>(`/api/v1/guests/events/${eventId}/membership`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
}
