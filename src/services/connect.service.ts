import type {
  BlockedGuestItem,
  ChatConversationItem,
  ChatMessageItem,
  DiscoveryProfileCard,
  GuestBlockResult,
  GuestUnblockResult,
  GuestMatchProfileItem,
  GuestReportResult,
  MatchSummaryItem,
  MyGuestProfileResponse,
  PaginationMeta,
  SwipeActionResult,
  UploadedPhotoResult,
} from '@wedora/shared-types';
import type {
  BlockGuestInput,
  ReportGuestInput,
  SendMessageInput,
  SwipeActionInput,
  UpsertGuestProfileInput,
} from '@wedora/validation';
import { apiPaginatedRequest, apiRequest, buildQueryString } from './api-client';

export function fetchMyEventProfile(eventId: string): Promise<MyGuestProfileResponse> {
  return apiRequest<MyGuestProfileResponse>(`/api/v1/guests/events/${eventId}/profile`);
}

export function saveMyEventProfile(
  eventId: string,
  input: UpsertGuestProfileInput,
): Promise<GuestMatchProfileItem> {
  return apiRequest<GuestMatchProfileItem>(`/api/v1/guests/events/${eventId}/profile`, {
    method: 'PUT',
    body: JSON.stringify(input),
  });
}

export function fetchDiscoveryProfiles(
  eventId: string,
  limit = 12,
): Promise<DiscoveryProfileCard[]> {
  return apiRequest<DiscoveryProfileCard[]>(
    `/api/v1/matchmaking/${eventId}/discover${buildQueryString({ limit })}`,
  );
}

export function sendSwipeAction(
  eventId: string,
  input: SwipeActionInput,
): Promise<SwipeActionResult> {
  return apiRequest<SwipeActionResult>(`/api/v1/matchmaking/${eventId}/swipe`, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function blockGuestInEvent(
  eventId: string,
  input: BlockGuestInput,
): Promise<GuestBlockResult> {
  return apiRequest<GuestBlockResult>(`/api/v1/matchmaking/${eventId}/block`, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function fetchBlockedGuests(eventId: string): Promise<BlockedGuestItem[]> {
  return apiRequest<BlockedGuestItem[]>(`/api/v1/matchmaking/${eventId}/blocks`);
}

export function unblockGuestInEvent(eventId: string, targetEventGuestId: string): Promise<GuestUnblockResult> {
  return apiRequest<GuestUnblockResult>(`/api/v1/matchmaking/${eventId}/blocks/${targetEventGuestId}`, {
    method: 'DELETE',
  });
}

export function reportInEvent(
  eventId: string,
  input: ReportGuestInput,
): Promise<GuestReportResult> {
  return apiRequest<GuestReportResult>(`/api/v1/matchmaking/${eventId}/report`, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function fetchEventMatches(eventId: string): Promise<MatchSummaryItem[]> {
  return apiRequest<MatchSummaryItem[]>(`/api/v1/matches/${eventId}`);
}

export function unmatchInEvent(
  eventId: string,
  matchId: string,
): Promise<{ unmatched: true; matchId: string }> {
  return apiRequest<{ unmatched: true; matchId: string }>(
    `/api/v1/matches/${eventId}/${matchId}`,
    { method: 'DELETE' },
  );
}

export function fetchEventConversations(eventId: string): Promise<ChatConversationItem[]> {
  return apiRequest<ChatConversationItem[]>(`/api/v1/chat/${eventId}/conversations`);
}

export function fetchConversationMessages(
  eventId: string,
  convId: string,
  page = 1,
  limit = 50,
): Promise<{ items: ChatMessageItem[]; meta: PaginationMeta }> {
  return apiPaginatedRequest<ChatMessageItem>(
    `/api/v1/chat/${eventId}/conversations/${convId}/messages${buildQueryString({ page, limit })}`,
  );
}

export function sendChatMessage(
  eventId: string,
  convId: string,
  input: SendMessageInput,
): Promise<ChatMessageItem> {
  return apiRequest<ChatMessageItem>(
    `/api/v1/chat/${eventId}/conversations/${convId}/messages`,
    {
      method: 'POST',
      body: JSON.stringify(input),
    },
  );
}

export function uploadConnectPhoto(
  eventId: string,
  input: { dataBase64: string; contentType: string; makePrimary: boolean },
): Promise<UploadedPhotoResult> {
  return apiRequest<UploadedPhotoResult>(`/api/v1/connect-photos/${eventId}`, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}
