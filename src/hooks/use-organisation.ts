'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  AssignEventManagerInput,
  CreateOrgEventInput,
  InviteOrgStaffInput,
  UpdateOrgEventInput,
  UpdateOrgProfileInput,
  UpdateOrgStaffInput,
} from '@wedora/validation';
import {
  acceptOrganisationInvitation,
  archiveOrgEvent,
  assignEventManager,
  createOrgEvent,
  fetchEventManagers,
  fetchMyOrganisations,
  fetchOrgAnalytics,
  fetchOrgEventDetail,
  fetchOrgEvents,
  fetchOrgProfile,
  fetchOrgStaff,
  fetchOrgSubscription,
  inviteOrgStaff,
  publishOrgEvent,
  removeEventManager,
  removeOrgStaff,
  updateOrgEvent,
  updateOrgProfile,
  updateOrgStaff,
  type ListOrgEventsParams,
  type ListOrgStaffParams,
} from '@/services/organisation.service';
import { useAppSelector } from '@/store/hooks';

export const ORG_KEYS = {
  mine: ['organisations', 'mine'] as const,
  profile: (orgId: string) => ['organisations', orgId, 'profile'] as const,
  subscription: (orgId: string) => ['organisations', orgId, 'subscription'] as const,
  analytics: (orgId: string) => ['organisations', orgId, 'analytics'] as const,
  staff: (orgId: string, params: ListOrgStaffParams) =>
    ['organisations', orgId, 'staff', params] as const,
  events: (orgId: string, params: ListOrgEventsParams) =>
    ['organisations', orgId, 'events', params] as const,
  eventDetail: (orgId: string, eventId: string) =>
    ['organisations', orgId, 'events', eventId] as const,
  eventManagers: (orgId: string, eventId: string) =>
    ['organisations', orgId, 'events', eventId, 'managers'] as const,
};

export function useMyOrganisations(enabled = true) {
  return useQuery({
    queryKey: ORG_KEYS.mine,
    queryFn: fetchMyOrganisations,
    enabled,
  });
}

export function useActiveOrganisationContext() {
  const activeId = useAppSelector((state) => state.organisationUi.activeOrganisationId);
  const { data: memberships } = useMyOrganisations();

  const activeMemberships = (memberships ?? []).filter(
    (m) => m.membershipStatus === 'ACTIVE' && m.organisationStatus === 'ACTIVE',
  );
  const pendingInvitations = (memberships ?? []).filter(
    (m) => m.membershipStatus === 'INVITED' && m.organisationStatus === 'ACTIVE',
  );

  const current =
    activeMemberships.find((m) => m.organisationId === activeId) ?? activeMemberships[0] ?? null;

  return {
    current,
    activeMemberships,
    pendingInvitations,
    allMemberships: memberships ?? [],
  };
}

export function useAcceptOrgInvitation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (memberId: string) => acceptOrganisationInvitation(memberId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['organisations'] });
      await queryClient.invalidateQueries({ queryKey: ['auth', 'me'] });
    },
  });
}

export function useOrgProfile(orgId: string | null) {
  return useQuery({
    queryKey: ORG_KEYS.profile(orgId ?? ''),
    queryFn: () => fetchOrgProfile(orgId ?? ''),
    enabled: Boolean(orgId),
  });
}

export function useUpdateOrgProfile(orgId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateOrgProfileInput) => updateOrgProfile(orgId, input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['organisations', orgId] });
      await queryClient.invalidateQueries({ queryKey: ORG_KEYS.mine });
    },
  });
}

export function useOrgSubscription(orgId: string | null) {
  return useQuery({
    queryKey: ORG_KEYS.subscription(orgId ?? ''),
    queryFn: () => fetchOrgSubscription(orgId ?? ''),
    enabled: Boolean(orgId),
  });
}

export function useOrgAnalytics(orgId: string | null) {
  return useQuery({
    queryKey: ORG_KEYS.analytics(orgId ?? ''),
    queryFn: () => fetchOrgAnalytics(orgId ?? ''),
    enabled: Boolean(orgId),
  });
}

export function useOrgStaff(orgId: string | null, params: ListOrgStaffParams) {
  return useQuery({
    queryKey: ORG_KEYS.staff(orgId ?? '', params),
    queryFn: () => fetchOrgStaff(orgId ?? '', params),
    enabled: Boolean(orgId),
  });
}

export function useInviteOrgStaff(orgId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: InviteOrgStaffInput) => inviteOrgStaff(orgId, input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['organisations', orgId] });
    },
  });
}

export function useUpdateOrgStaff(orgId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ memberId, input }: { memberId: string; input: UpdateOrgStaffInput }) =>
      updateOrgStaff(orgId, memberId, input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['organisations', orgId] });
    },
  });
}

export function useRemoveOrgStaff(orgId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (memberId: string) => removeOrgStaff(orgId, memberId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['organisations', orgId] });
    },
  });
}

export function useOrgEvents(orgId: string | null, params: ListOrgEventsParams) {
  return useQuery({
    queryKey: ORG_KEYS.events(orgId ?? '', params),
    queryFn: () => fetchOrgEvents(orgId ?? '', params),
    enabled: Boolean(orgId),
  });
}

export function useOrgEventDetail(orgId: string | null, eventId: string) {
  return useQuery({
    queryKey: ORG_KEYS.eventDetail(orgId ?? '', eventId),
    queryFn: () => fetchOrgEventDetail(orgId ?? '', eventId),
    enabled: Boolean(orgId) && Boolean(eventId),
  });
}

export function useCreateOrgEvent(orgId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateOrgEventInput) => createOrgEvent(orgId, input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['organisations', orgId] });
    },
  });
}

export function useUpdateOrgEvent(orgId: string, eventId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateOrgEventInput) => updateOrgEvent(orgId, eventId, input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['organisations', orgId] });
    },
  });
}

export function usePublishOrgEvent(orgId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (eventId: string) => publishOrgEvent(orgId, eventId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['organisations', orgId] });
    },
  });
}

export function useArchiveOrgEvent(orgId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (eventId: string) => archiveOrgEvent(orgId, eventId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['organisations', orgId] });
    },
  });
}

export function useEventManagers(orgId: string | null, eventId: string) {
  return useQuery({
    queryKey: ORG_KEYS.eventManagers(orgId ?? '', eventId),
    queryFn: () => fetchEventManagers(orgId ?? '', eventId),
    enabled: Boolean(orgId) && Boolean(eventId),
  });
}

export function useAssignEventManager(orgId: string, eventId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: AssignEventManagerInput) => assignEventManager(orgId, eventId, input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['organisations', orgId] });
    },
  });
}

export function useRemoveEventManager(orgId: string, eventId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (userId: string) => removeEventManager(orgId, eventId, userId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['organisations', orgId] });
    },
  });
}
