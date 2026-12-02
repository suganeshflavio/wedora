import type {
  ContributionPaymentSummary,
  CoupleBeneficiaryConfig,
  CoupleMemberItem,
  DigitalReceiptPayload,
  EventDreamsOverview,
  GiftGoalItem,
  InitiateContributionResult,
  PaginationMeta,
  PaymentLedgerEntryItem,
  PublicContributionBlessing,
  VerifyPaymentResult,
} from '@wedora/shared-types';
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
import { webEnv } from '@/lib/env';
import { apiRequest, buildQueryString, getStoredAccessToken } from './api-client';

export interface CoupleManageContributionsResponse {
  items: ContributionPaymentSummary[];
  meta: PaginationMeta;
  ledgerEntries: PaymentLedgerEntryItem[];
}

export function fetchEventDreamsOverview(eventId: string): Promise<EventDreamsOverview> {
  return apiRequest<EventDreamsOverview>(`/api/v1/gift-goals/${eventId}`);
}

export function createGiftGoal(
  eventId: string,
  input: CreateGiftGoalInput,
): Promise<GiftGoalItem> {
  return apiRequest<GiftGoalItem>(`/api/v1/gift-goals/${eventId}`, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function updateGiftGoal(
  eventId: string,
  goalId: string,
  input: UpdateGiftGoalInput,
): Promise<GiftGoalItem> {
  return apiRequest<GiftGoalItem>(`/api/v1/gift-goals/${eventId}/${goalId}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
}

export function publishGiftGoal(
  eventId: string,
  goalId: string,
  input: PublishGiftGoalInput,
): Promise<GiftGoalItem> {
  return apiRequest<GiftGoalItem>(`/api/v1/gift-goals/${eventId}/${goalId}/publish`, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function deleteGiftGoal(
  eventId: string,
  goalId: string,
): Promise<{ deleted: true; goalId: string }> {
  return apiRequest<{ deleted: true; goalId: string }>(
    `/api/v1/gift-goals/${eventId}/${goalId}`,
    {
      method: 'DELETE',
    },
  );
}

export function updateBeneficiarySettings(
  eventId: string,
  input: UpdateBeneficiarySettingsInput,
): Promise<CoupleBeneficiaryConfig> {
  return apiRequest<CoupleBeneficiaryConfig>(
    `/api/v1/gift-goals/${eventId}/beneficiary-settings`,
    {
      method: 'PATCH',
      body: JSON.stringify(input),
    },
  );
}

export function fetchCoupleMembers(eventId: string): Promise<CoupleMemberItem[]> {
  return apiRequest<CoupleMemberItem[]>(`/api/v1/gift-goals/${eventId}/couple-members`);
}

export function assignCoupleMember(
  eventId: string,
  input: AssignCoupleMemberInput,
): Promise<CoupleMemberItem> {
  return apiRequest<CoupleMemberItem>(`/api/v1/gift-goals/${eventId}/couple-members`, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function removeCoupleMember(
  eventId: string,
  userId: string,
): Promise<{ removed: true }> {
  return apiRequest<{ removed: true }>(
    `/api/v1/gift-goals/${eventId}/couple-members/${userId}`,
    {
      method: 'DELETE',
    },
  );
}

export function fetchPublicBlessings(
  eventId: string,
): Promise<PublicContributionBlessing[]> {
  return apiRequest<PublicContributionBlessing[]>(
    `/api/v1/contributions/${eventId}/blessings`,
  );
}

export function fetchMyContributions(
  eventId: string,
): Promise<ContributionPaymentSummary[]> {
  return apiRequest<ContributionPaymentSummary[]>(`/api/v1/contributions/${eventId}/my`);
}

export async function fetchCoupleContributions(
  eventId: string,
  query: Partial<ListContributionsQuery> = {},
): Promise<CoupleManageContributionsResponse> {
  const token = getStoredAccessToken();
  const qs = buildQueryString(query);
  const res = await fetch(
    `${webEnv.apiBaseUrl}/api/v1/contributions/${eventId}/manage${qs}`,
    {
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    },
  );
  const body = (await res.json()) as {
    success: boolean;
    data: ContributionPaymentSummary[];
    meta: PaginationMeta;
    ledgerEntries?: PaymentLedgerEntryItem[];
    error?: { message?: string };
  };
  if (!res.ok || !body.success) {
    throw new Error(body.error?.message ?? 'Failed to load contributions');
  }
  return {
    items: body.data,
    meta: body.meta,
    ledgerEntries: body.ledgerEntries ?? [],
  };
}

export function initiateContribution(
  eventId: string,
  input: InitiateContributionInput,
  idempotencyKey: string,
): Promise<InitiateContributionResult> {
  return apiRequest<InitiateContributionResult>(
    `/api/v1/contributions/${eventId}/initiate`,
    {
      method: 'POST',
      headers: {
        'Idempotency-Key': idempotencyKey,
      },
      body: JSON.stringify({ ...input, idempotencyKey }),
    },
  );
}

export function verifyCheckoutPayment(
  input: VerifyPaymentInput,
): Promise<VerifyPaymentResult> {
  return apiRequest<VerifyPaymentResult>('/api/v1/payments/verify', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function fetchContributionStatus(
  contributionId: string,
): Promise<ContributionPaymentSummary> {
  return apiRequest<ContributionPaymentSummary>(
    `/api/v1/payments/contributions/${contributionId}/status`,
  );
}

export function fetchDigitalReceipt(
  contributionId: string,
): Promise<DigitalReceiptPayload> {
  return apiRequest<DigitalReceiptPayload>(
    `/api/v1/contributions/${contributionId}/receipt`,
  );
}

export function refundContribution(
  eventId: string,
  contributionId: string,
  input: RefundContributionInput,
): Promise<ContributionPaymentSummary> {
  return apiRequest<ContributionPaymentSummary>(
    `/api/v1/contributions/${eventId}/${contributionId}/refund`,
    {
      method: 'POST',
      body: JSON.stringify(input),
    },
  );
}

export function sandboxCompleteCheckout(input: {
  contributionId: string;
  gatewayOrderId: string;
}): Promise<{
  gatewayOrderId: string;
  gatewayPaymentId: string;
  gatewaySignature: string;
}> {
  return apiRequest('/api/v1/payments/sandbox/complete-checkout', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function sandboxDispatchWebhook(
  input: SandboxDispatchWebhookInput,
): Promise<{
  received: true;
  duplicate: boolean;
  eventType: string;
  gatewayEventId: string;
}> {
  return apiRequest('/api/v1/payments/sandbox/dispatch-webhook', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}
