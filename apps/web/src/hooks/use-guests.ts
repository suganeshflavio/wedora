'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { UpdateGuestEventMembershipInput } from '@wedora/validation';
import {
  fetchGuestEventMembership,
  fetchMyGuestEvents,
  updateGuestEventMembership,
} from '@/services/guests.service';

export const GUEST_KEYS = {
  events: ['guest', 'events'] as const,
  eventMembership: (eventId: string) => ['guest', 'events', eventId] as const,
};

export function useMyGuestEvents(enabled = true) {
  return useQuery({
    queryKey: GUEST_KEYS.events,
    queryFn: fetchMyGuestEvents,
    enabled,
  });
}

export function useGuestEventMembership(eventId: string, enabled = true) {
  return useQuery({
    queryKey: GUEST_KEYS.eventMembership(eventId),
    queryFn: () => fetchGuestEventMembership(eventId),
    enabled: enabled && Boolean(eventId),
    retry: false,
  });
}

export function useUpdateGuestEventMembership(eventId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateGuestEventMembershipInput) =>
      updateGuestEventMembership(eventId, input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['guest', 'events'] });
    },
  });
}
