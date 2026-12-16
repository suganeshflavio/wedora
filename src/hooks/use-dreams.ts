'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  AssignCoupleMemberInput,
  CreateGiftGoalInput,
  InitiateContributionInput,
  ListContributionsQuery,
  PublishGiftGoalInput,
  RefundContributionInput,
  SandboxDispatchWebhookInput,
  UpdateBeneficiarySettingsInput,
  UpdateGiftGoalInput,
  VerifyPaymentInput,
} from '@wedora/validation';
import {
  assignCoupleMember,
  createGiftGoal,
  deleteGiftGoal,
  fetchContributionStatus,
  fetchCoupleContributions,
  fetchCoupleMembers,
  fetchDigitalReceipt,
  fetchEventDreamsOverview,
  fetchMyContributions,
  fetchPublicBlessings,
  initiateContribution,
  publishGiftGoal,
  refundContribution,
  removeCoupleMember,
  sandboxCompleteCheckout,
  sandboxDispatchWebhook,
  updateBeneficiarySettings,
  updateGiftGoal,
  verifyCheckoutPayment,
} from '@/services/dreams.service';

export const DREAMS_KEYS = {
  overview: (eventId: string) => ['dreams', eventId, 'overview'] as const,
  blessings: (eventId: string) => ['dreams', eventId, 'blessings'] as const,
  myContributions: (eventId: string) => ['dreams', eventId, 'my'] as const,
  coupleContributions: (eventId: string, query?: Partial<ListContributionsQuery>) =>
    ['dreams', eventId, 'manage', query] as const,
  coupleMembers: (eventId: string) => ['dreams', eventId, 'couple-members'] as const,
  receipt: (contributionId: string) => ['dreams', 'receipt', contributionId] as const,
  status: (contributionId: string) => ['dreams', 'status', contributionId] as const,
};

export function useEventDreamsOverview(eventId: string, enabled = true) {
  return useQuery({
    queryKey: DREAMS_KEYS.overview(eventId),
    queryFn: () => fetchEventDreamsOverview(eventId),
    enabled: enabled && Boolean(eventId),
    retry: false,
  });
}

export function useCreateGiftGoal(eventId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateGiftGoalInput) => createGiftGoal(eventId, input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['dreams', eventId] });
    },
  });
}

export function useUpdateGiftGoal(eventId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ goalId, input }: { goalId: string; input: UpdateGiftGoalInput }) =>
      updateGiftGoal(eventId, goalId, input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['dreams', eventId] });
    },
  });
}

export function usePublishGiftGoal(eventId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ goalId, input }: { goalId: string; input: PublishGiftGoalInput }) =>
      publishGiftGoal(eventId, goalId, input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['dreams', eventId] });
    },
  });
}

export function useDeleteGiftGoal(eventId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (goalId: string) => deleteGiftGoal(eventId, goalId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['dreams', eventId] });
    },
  });
}

export function useUpdateBeneficiarySettings(eventId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateBeneficiarySettingsInput) =>
      updateBeneficiarySettings(eventId, input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['dreams', eventId] });
    },
  });
}

export function useCoupleMembers(eventId: string, enabled = true) {
  return useQuery({
    queryKey: DREAMS_KEYS.coupleMembers(eventId),
    queryFn: () => fetchCoupleMembers(eventId),
    enabled: enabled && Boolean(eventId),
  });
}

export function useAssignCoupleMember(eventId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: AssignCoupleMemberInput) => assignCoupleMember(eventId, input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: DREAMS_KEYS.coupleMembers(eventId),
      });
    },
  });
}

export function useRemoveCoupleMember(eventId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (userId: string) => removeCoupleMember(eventId, userId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: DREAMS_KEYS.coupleMembers(eventId),
      });
    },
  });
}

export function usePublicBlessings(eventId: string, enabled = true) {
  return useQuery({
    queryKey: DREAMS_KEYS.blessings(eventId),
    queryFn: () => fetchPublicBlessings(eventId),
    enabled: enabled && Boolean(eventId),
  });
}

export function useMyContributions(eventId: string, enabled = true) {
  return useQuery({
    queryKey: DREAMS_KEYS.myContributions(eventId),
    queryFn: () => fetchMyContributions(eventId),
    enabled: enabled && Boolean(eventId),
  });
}

export function useCoupleContributions(
  eventId: string,
  query: Partial<ListContributionsQuery> = {},
  enabled = true,
) {
  return useQuery({
    queryKey: DREAMS_KEYS.coupleContributions(eventId, query),
    queryFn: () => fetchCoupleContributions(eventId, query),
    enabled: enabled && Boolean(eventId),
  });
}

export function useInitiateContribution(eventId: string) {
  return useMutation({
    mutationFn: ({
      input,
      idempotencyKey,
    }: {
      input: InitiateContributionInput;
      idempotencyKey: string;
    }) => initiateContribution(eventId, input, idempotencyKey),
  });
}

export function useVerifyCheckoutPayment(eventId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: VerifyPaymentInput) => verifyCheckoutPayment(input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['dreams', eventId] });
    },
  });
}

export function useRefundContribution(eventId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      contributionId,
      input,
    }: {
      contributionId: string;
      input: RefundContributionInput;
    }) => refundContribution(eventId, contributionId, input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['dreams', eventId] });
    },
  });
}

export function useSandboxCompleteCheckout() {
  return useMutation({
    mutationFn: (input: { contributionId: string; gatewayOrderId: string }) =>
      sandboxCompleteCheckout(input),
  });
}

export function useSandboxDispatchWebhook(eventId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: SandboxDispatchWebhookInput) =>
      sandboxDispatchWebhook(input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['dreams', eventId] });
    },
  });
}

export function useContributionStatus(
  contributionId: string | null,
  enabled = true,
) {
  return useQuery({
    queryKey: DREAMS_KEYS.status(contributionId ?? ''),
    queryFn: () => fetchContributionStatus(contributionId!),
    enabled: enabled && Boolean(contributionId),
  });
}

export function useDigitalReceipt(contributionId: string, enabled = true) {
  return useQuery({
    queryKey: DREAMS_KEYS.receipt(contributionId),
    queryFn: () => fetchDigitalReceipt(contributionId),
    enabled: enabled && Boolean(contributionId),
    retry: false,
  });
}
