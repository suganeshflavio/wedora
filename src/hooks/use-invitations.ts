'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  CreateEventInvitationInput,
  JoinEventViaInvitationInput,
} from '@wedora/validation';
import {
  createEventInvitation,
  fetchEventGuests,
  fetchEventInvitations,
  fetchInvitationPreview,
  joinEventViaToken,
  revokeEventInvitation,
} from '@/services/invitations.service';

export function useEventInvitations(
  eventId: string,
  params: { page?: number; limit?: number; isActive?: boolean; search?: string },
) {
  return useQuery({
    queryKey: ['events', eventId, 'invitations', params],
    queryFn: () => fetchEventInvitations(eventId, params),
    enabled: Boolean(eventId),
  });
}

export function useEventGuests(eventId: string, params: { page?: number; limit?: number }) {
  return useQuery({
    queryKey: ['events', eventId, 'guests', params],
    queryFn: () => fetchEventGuests(eventId, params),
    enabled: Boolean(eventId),
    // New guests join from their phones while staff watch this list
    refetchInterval: 30_000,
  });
}

export function useCreateEventInvitation(eventId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateEventInvitationInput) => createEventInvitation(eventId, input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['events', eventId, 'invitations'] });
    },
  });
}

export function useRevokeEventInvitation(eventId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (invId: string) => revokeEventInvitation(eventId, invId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['events', eventId, 'invitations'] });
    },
  });
}

const VALID_INVITATION_TOKEN_REGEX = /^[A-Za-z0-9_-]{16,96}$/;

export function useInvitationPreview(token: string) {
  return useQuery({
    queryKey: ['invitations', 'preview', token],
    queryFn: () => fetchInvitationPreview(token),
    enabled: VALID_INVITATION_TOKEN_REGEX.test(token),
    retry: false,
  });
}

export function useJoinEventViaToken(token: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: JoinEventViaInvitationInput) => joinEventViaToken(token, input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['guest'] });
      await queryClient.invalidateQueries({ queryKey: ['auth', 'me'] });
    },
  });
}
