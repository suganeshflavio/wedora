'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  BlockGuestInput,
  ReportGuestInput,
  SendMessageInput,
  SwipeActionInput,
  UpsertGuestProfileInput,
} from '@wedora/validation';
import {
  blockGuestInEvent,
  fetchBlockedGuests,
  fetchConversationMessages,
  fetchDiscoveryProfiles,
  fetchEventConversations,
  fetchEventMatches,
  fetchMyEventProfile,
  reportInEvent,
  saveMyEventProfile,
  sendChatMessage,
  sendSwipeAction,
  unblockGuestInEvent,
  unmatchInEvent,
  uploadConnectPhoto,
} from '@/services/connect.service';

export const CONNECT_KEYS = {
  profile: (eventId: string) => ['connect', eventId, 'profile'] as const,
  discover: (eventId: string) => ['connect', eventId, 'discover'] as const,
  matches: (eventId: string) => ['connect', eventId, 'matches'] as const,
  conversations: (eventId: string) => ['connect', eventId, 'conversations'] as const,
  blocks: (eventId: string) => ['connect', eventId, 'blocks'] as const,
  messages: (eventId: string, convId: string) =>
    ['connect', eventId, 'messages', convId] as const,
};

export function useMyEventProfile(eventId: string, enabled = true) {
  return useQuery({
    queryKey: CONNECT_KEYS.profile(eventId),
    queryFn: () => fetchMyEventProfile(eventId),
    enabled: enabled && Boolean(eventId),
    retry: false,
  });
}

export function useSaveEventProfile(eventId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpsertGuestProfileInput) => saveMyEventProfile(eventId, input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['connect', eventId] });
    },
  });
}

export function useDiscoveryProfiles(eventId: string, enabled = true) {
  return useQuery({
    queryKey: CONNECT_KEYS.discover(eventId),
    queryFn: () => fetchDiscoveryProfiles(eventId),
    enabled: enabled && Boolean(eventId),
    retry: false,
  });
}

export function useSwipeProfile(eventId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: SwipeActionInput) => sendSwipeAction(eventId, input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: CONNECT_KEYS.discover(eventId) });
      await queryClient.invalidateQueries({ queryKey: CONNECT_KEYS.matches(eventId) });
      await queryClient.invalidateQueries({ queryKey: CONNECT_KEYS.conversations(eventId) });
    },
  });
}

export function useBlockGuest(eventId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: BlockGuestInput) => blockGuestInEvent(eventId, input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['connect', eventId] });
    },
  });
}

export function useBlockedGuests(eventId: string, enabled = true) {
  return useQuery({
    queryKey: CONNECT_KEYS.blocks(eventId),
    queryFn: () => fetchBlockedGuests(eventId),
    enabled: enabled && Boolean(eventId),
    retry: false,
  });
}

export function useUnblockGuest(eventId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (targetEventGuestId: string) => unblockGuestInEvent(eventId, targetEventGuestId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['connect', eventId] });
    },
  });
}

export function useReportTarget(eventId: string) {
  return useMutation({
    mutationFn: (input: ReportGuestInput) => reportInEvent(eventId, input),
  });
}

export function useEventMatches(eventId: string, enabled = true) {
  return useQuery({
    queryKey: CONNECT_KEYS.matches(eventId),
    queryFn: () => fetchEventMatches(eventId),
    enabled: enabled && Boolean(eventId),
    retry: false,
  });
}

export function useUnmatch(eventId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (matchId: string) => unmatchInEvent(eventId, matchId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['connect', eventId] });
    },
  });
}

export function useEventConversations(eventId: string, enabled = true) {
  return useQuery({
    queryKey: CONNECT_KEYS.conversations(eventId),
    queryFn: () => fetchEventConversations(eventId),
    enabled: enabled && Boolean(eventId),
    retry: false,
  });
}

export function useConversationMessages(
  eventId: string,
  convId: string | null,
  enabled = true,
) {
  return useQuery({
    queryKey: CONNECT_KEYS.messages(eventId, convId ?? ''),
    queryFn: () => fetchConversationMessages(eventId, convId ?? ''),
    enabled: enabled && Boolean(eventId) && Boolean(convId),
    retry: false,
  });
}

export function useSendChatMessage(eventId: string, convId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: SendMessageInput) => sendChatMessage(eventId, convId, input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: CONNECT_KEYS.messages(eventId, convId) });
      await queryClient.invalidateQueries({ queryKey: CONNECT_KEYS.conversations(eventId) });
    },
  });
}

/** Upload a photo; with makePrimary it becomes the profile's main photo straight away. */
export function useUploadConnectPhoto(eventId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { dataBase64: string; contentType: string; makePrimary: boolean }) =>
      uploadConnectPhoto(eventId, input),
    onSuccess: async (result) => {
      if (result.photos) await queryClient.invalidateQueries({ queryKey: ['connect', eventId] });
    },
  });
}
