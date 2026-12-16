'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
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
import {
  createAdminEvent,
  createAdminOrganisation,
  createAdminSubscription,
  createSubscriptionPlan,
  deleteAdminOrganisation,
  fetchAdminAuditLogs,
  fetchAdminGlobalEvents,
  fetchAdminOrganisationDetail,
  fetchAdminOrganisations,
  fetchAdminSubscriptions,
  fetchPlatformAnalytics,
  fetchSubscriptionPlans,
  inviteOrganisationOwner,
  revokeOwnerInvitation,
  updateAdminEventStatus,
  updateAdminOrganisation,
  updateAdminOrganisationStatus,
  updateAdminSubscription,
  updateSubscriptionPlan,
  type ListAuditLogsParams,
  type ListEventsParams,
  type ListOrganisationsParams,
  type ListSubscriptionsParams,
} from '@/services/super-admin.service';

export const SUPER_ADMIN_KEYS = {
  analytics: (days: number) => ['super-admin', 'analytics', days] as const,
  organisations: (params: ListOrganisationsParams) =>
    ['super-admin', 'organisations', params] as const,
  organisationDetail: (orgId: string) =>
    ['super-admin', 'organisation', orgId] as const,
  plans: ['super-admin', 'subscription-plans'] as const,
  subscriptions: (params: ListSubscriptionsParams) =>
    ['super-admin', 'subscriptions', params] as const,
  events: (params: ListEventsParams) => ['super-admin', 'events', params] as const,
  auditLogs: (params: ListAuditLogsParams) =>
    ['super-admin', 'audit-logs', params] as const,
};

export function usePlatformAnalytics(days = 14) {
  return useQuery({
    queryKey: SUPER_ADMIN_KEYS.analytics(days),
    queryFn: () => fetchPlatformAnalytics(days),
  });
}

export function useAdminOrganisations(params: ListOrganisationsParams) {
  return useQuery({
    queryKey: SUPER_ADMIN_KEYS.organisations(params),
    queryFn: () => fetchAdminOrganisations(params),
  });
}

export function useAdminOrganisationDetail(orgId: string) {
  return useQuery({
    queryKey: SUPER_ADMIN_KEYS.organisationDetail(orgId),
    queryFn: () => fetchAdminOrganisationDetail(orgId),
    enabled: Boolean(orgId),
  });
}

export function useCreateOrganisation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateOrganisationInput) => createAdminOrganisation(input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['super-admin'] });
    },
  });
}

export function useUpdateOrganisation(orgId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateOrganisationInput) => updateAdminOrganisation(orgId, input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['super-admin'] });
    },
  });
}

export function useUpdateOrganisationStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      orgId,
      input,
    }: {
      orgId: string;
      input: UpdateOrganisationStatusInput;
    }) => updateAdminOrganisationStatus(orgId, input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['super-admin'] });
    },
  });
}

export function useDeleteOrganisation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (orgId: string) => deleteAdminOrganisation(orgId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['super-admin'] });
    },
  });
}

export function useInviteOwner() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      orgId,
      input,
    }: {
      orgId: string;
      input: InviteOrganisationOwnerInput;
    }) => inviteOrganisationOwner(orgId, input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['super-admin'] });
    },
  });
}

export function useRevokeOwnerInvitation(orgId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (memberId: string) => revokeOwnerInvitation(orgId, memberId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['super-admin'] });
    },
  });
}

export function useSubscriptionPlans() {
  return useQuery({
    queryKey: SUPER_ADMIN_KEYS.plans,
    queryFn: fetchSubscriptionPlans,
  });
}

export function useCreateSubscriptionPlan() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateSubscriptionPlanInput) => createSubscriptionPlan(input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['super-admin'] });
    },
  });
}

export function useUpdateSubscriptionPlan() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      planId,
      input,
    }: {
      planId: string;
      input: UpdateSubscriptionPlanInput;
    }) => updateSubscriptionPlan(planId, input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['super-admin'] });
    },
  });
}

export function useAdminSubscriptions(params: ListSubscriptionsParams) {
  return useQuery({
    queryKey: SUPER_ADMIN_KEYS.subscriptions(params),
    queryFn: () => fetchAdminSubscriptions(params),
  });
}

export function useCreateSubscription() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateSubscriptionInput) => createAdminSubscription(input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['super-admin'] });
    },
  });
}

export function useUpdateSubscription() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      subscriptionId,
      input,
    }: {
      subscriptionId: string;
      input: UpdateSubscriptionInput;
    }) => updateAdminSubscription(subscriptionId, input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['super-admin'] });
    },
  });
}

export function useAdminGlobalEvents(params: ListEventsParams) {
  return useQuery({
    queryKey: SUPER_ADMIN_KEYS.events(params),
    queryFn: () => fetchAdminGlobalEvents(params),
  });
}

export function useCreateAdminEvent() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: AdminCreateEventInput) => createAdminEvent(input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['super-admin'] });
    },
  });
}

export function useUpdateAdminEventStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      eventId,
      input,
    }: {
      eventId: string;
      input: AdminUpdateEventStatusInput;
    }) => updateAdminEventStatus(eventId, input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['super-admin'] });
    },
  });
}

export function useAdminAuditLogs(params: ListAuditLogsParams) {
  return useQuery({
    queryKey: SUPER_ADMIN_KEYS.auditLogs(params),
    queryFn: () => fetchAdminAuditLogs(params),
  });
}
