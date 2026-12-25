'use client';

import { App } from 'antd';
import {
  ArrowLeft,
  CheckCircle2,
  FileText,
  Gift,
  Lock,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import Link from 'next/link';
import { useParams, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import type {
  ContributionPaymentSummary,
  InitiateContributionResult,
} from '@wedora/shared-types';
import { GuestShell } from '@/components/guest/guest-shell';
import { GuestOtpCard } from '@/components/guest/guest-otp-card';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/state-feedback';
import { UpiPaymentOptions } from '@/components/dreams/upi-qr-payment';
import { WedoraButton } from '@/components/ui/wedora-button';
import { WedoraCard } from '@/components/ui/wedora-card';
import { webEnv } from '@/lib/env';
import { useCurrentPrincipal } from '@/hooks/use-auth';
import {
  useContributionStatus,
  useEventDreamsOverview,
  useInitiateContribution,
  useSandboxCompleteCheckout,
  useSandboxDispatchWebhook,
  useVerifyCheckoutPayment,
} from '@/hooks/use-dreams';
import { formatInrFromPaise } from '@/lib/format';
import { ApiClientError } from '@/services/api-client';
import { PageLoader } from '@/components/ui/wedding-loader';

const PRESET_AMOUNTS_RUPEES = [1100, 2500, 5100, 11000, 21000];

interface RazorpaySuccessPayload {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

const GATEWAY_ENABLED = webEnv.paymentGatewayEnabled;

async function loadRazorpayCheckoutScript(): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  if (window.Razorpay) return true;
  return new Promise((resolve) => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(Boolean(window.Razorpay));
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

function ContributeContent() {
  const params = useParams<{ eventId: string }>();
  const searchParams = useSearchParams();
  const eventId = params.eventId;
  const { message } = App.useApp();

  const initialGoalId = searchParams.get('goalId') ?? '';
  const initialPendingId = searchParams.get('pendingId');

  const { data: principal, isLoading: authLoading } = useCurrentPrincipal();
  const {
    data: overview,
    isLoading,
    isError,
    error,
    refetch,
  } = useEventDreamsOverview(eventId, Boolean(principal));

  const [selectedGoalId, setSelectedGoalId] = useState(initialGoalId);
  const [amountRupees, setAmountRupees] = useState<string>('5100');
  const [contributorName, setContributorName] = useState<string>('');
  const [contributorEmail, setContributorEmail] = useState<string>('');
  const [blessingMessage, setBlessingMessage] = useState<string>('');
  const [isMessagePublic, setIsMessagePublic] = useState(true);
  const [isAnonymous, setIsAnonymous] = useState(false);

  const [idempotencyKey, setIdempotencyKey] = useState<string>(() =>
    typeof crypto !== 'undefined' ? crypto.randomUUID() : `idem-${Date.now()}`,
  );
  const [activeOrder, setActiveOrder] =
    useState<InitiateContributionResult | null>(null);
  const [activeSummary, setActiveSummary] =
    useState<ContributionPaymentSummary | null>(null);

  const initiateMutation = useInitiateContribution(eventId);
  const verifyMutation = useVerifyCheckoutPayment(eventId);
  const sandboxCheckoutMutation = useSandboxCompleteCheckout();
  const sandboxWebhookMutation = useSandboxDispatchWebhook(eventId);

  const { data: polledStatus } = useContributionStatus(
    activeSummary?.contributionId ?? initialPendingId,
    Boolean(principal && (activeSummary?.contributionId || initialPendingId)),
  );

  useEffect(() => {
    if (!selectedGoalId && overview?.goals.length) {
      setSelectedGoalId(overview.goals[0].id);
    }
  }, [overview, selectedGoalId]);

  useEffect(() => {
    if (polledStatus) {
      setActiveSummary(polledStatus);
    }
  }, [polledStatus]);

  const parsedRupees = Number(amountRupees);
  const amountPaise =
    Number.isFinite(parsedRupees) && parsedRupees > 0
      ? Math.round(parsedRupees * 100)
      : 0;

  const rotateIdempotencyKey = () => {
    setIdempotencyKey(
      typeof crypto !== 'undefined' ? crypto.randomUUID() : `idem-${Date.now()}`,
    );
  };

  const handleInitiateOrder = async () => {
    const goalForCheckout = overview?.goals.find((g) => g.id === selectedGoalId);
    if (!GATEWAY_ENABLED && goalForCheckout && goalForCheckout.upiAccounts.length === 0) {
      message.warning('This gift goal has no UPI ID yet. Please choose another goal.');
      return;
    }
    if (!selectedGoalId) {
      message.warning('Select a gift goal');
      return;
    }
    if (!Number.isInteger(amountPaise) || amountPaise < 100) {
      message.warning('Enter a contribution amount of at least ₹1');
      return;
    }

    try {
      const result = await initiateMutation.mutateAsync({
        idempotencyKey,
        input: {
          giftGoalId: selectedGoalId,
          amountPaise,
          contributorName: contributorName.trim() || undefined,
          contributorEmail: contributorEmail.trim() || undefined,
          message: blessingMessage.trim() || undefined,
          isMessagePublic,
          isAnonymous,
        },
      });
      setActiveOrder(result);
      setActiveSummary(result.contribution);

      if (
        GATEWAY_ENABLED &&
        result.checkout.gatewayMode === 'LIVE_API' &&
        result.checkout.gateway === 'RAZORPAY'
      ) {
        const loaded = await loadRazorpayCheckoutScript();
        if (loaded && window.Razorpay) {
          const rzp = new window.Razorpay({
            key: result.checkout.keyId,
            amount: result.checkout.amountPaise,
            currency: result.checkout.currency,
            name: result.checkout.name,
            description: result.checkout.description,
            order_id: result.checkout.orderId,
            handler: async (response: RazorpaySuccessPayload) => {
              try {
                const verified = await verifyMutation.mutateAsync({
                  contributionId: result.contribution.contributionId,
                  gatewayOrderId: response.razorpay_order_id,
                  gatewayPaymentId: response.razorpay_payment_id,
                  gatewaySignature: response.razorpay_signature,
                });
                setActiveSummary(verified.contribution);
                message.success('Signature verified — awaiting final gateway webhook confirmation');
              } catch (verifyErr) {
                message.error(
                  verifyErr instanceof ApiClientError
                    ? verifyErr.message
                    : 'Payment verification failed',
                );
              }
            },
          });
          rzp.open();
          return;
        }
      }

      message.success(
        result.reusedFromIdempotency
          ? 'Reused idempotent payment order'
          : 'Server payment order created with beneficiary split',
      );
    } catch (err) {
      message.error(
        err instanceof ApiClientError ? err.message : 'Unable to initiate payment',
      );
    }
  };

  const handleSandboxAuthorizeCheckout = async () => {
    if (!activeSummary) return;
    try {
      const tokens = await sandboxCheckoutMutation.mutateAsync({
        contributionId: activeSummary.contributionId,
        gatewayOrderId: activeSummary.gatewayOrderId,
      });
      const verified = await verifyMutation.mutateAsync({
        contributionId: activeSummary.contributionId,
        gatewayOrderId: tokens.gatewayOrderId,
        gatewayPaymentId: tokens.gatewayPaymentId,
        gatewaySignature: tokens.gatewaySignature,
      });
      setActiveSummary(verified.contribution);
      message.info(
        'Frontend HMAC signature verified (Status: AUTHORIZED). Complete signed webhook to capture.',
      );
    } catch (err) {
      message.error(
        err instanceof ApiClientError ? err.message : 'Authorization failed',
      );
    }
  };

  const handleSandboxWebhook = async (
    eventType: 'payment.captured' | 'payment.failed',
  ) => {
    if (!activeSummary) return;
    try {
      await sandboxWebhookMutation.mutateAsync({
        eventType,
        gatewayOrderId: activeSummary.gatewayOrderId,
        gatewayPaymentId: activeSummary.gatewayPaymentId ?? undefined,
        amountPaise: activeSummary.grossAmountPaise,
      });
      message.success(
        eventType === 'payment.captured'
          ? 'Signed capture webhook settled gift contribution & issued receipt!'
          : 'Signed failure webhook processed.',
      );
    } catch (err) {
      message.error(
        err instanceof ApiClientError ? err.message : 'Webhook dispatch failed',
      );
    }
  };

  return (
    <GuestShell>
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <Link
            href={`/guest/events/${eventId}/gifts`}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-secondary hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Wishlist</span>
          </Link>
          <span className="text-[11px] font-semibold uppercase tracking-widest text-gold">
            Secure INR Checkout
          </span>
        </div>

        {authLoading ? (
          <LoadingState label="Checking guest session..." />
        ) : !principal ? (
          <GuestOtpCard
            purpose="LOGIN"
            heading="Sign In to Contribute"
            subtitle="Authenticate via OTP so we can link your digital contribution receipt."
          />
        ) : isLoading ? (
          <LoadingState label="Preparing checkout..." />
        ) : isError || !overview ? (
          <ErrorState
            message={
              error instanceof ApiClientError ? error.message : 'Checkout unavailable'
            }
            onRetry={() => void refetch()}
          />
        ) : overview.goals.length === 0 ? (
          <WedoraCard>
            <EmptyState
              title="No Published Gift Goals Available"
              description="Ask the couple to publish at least one public gift dream before contributing."
            />
          </WedoraCard>
        ) : activeSummary ? (
          <WedoraCard highlighted className="space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-widest text-gold">
                  {GATEWAY_ENABLED
                    ? `Order ${activeSummary.gatewayOrderId}`
                    : `Gift ref ${activeSummary.contributionId.replace(/-/g, '').slice(0, 12).toUpperCase()}`}
                </p>
                <h1 className="font-serif text-2xl font-semibold text-ink">
                  {activeSummary.giftGoalTitle}
                </h1>
              </div>
              <span className="rounded-full border border-border-gold bg-subtle px-3 py-1 text-xs font-semibold text-ink">
                {activeSummary.status}
              </span>
            </div>

            {!GATEWAY_ENABLED ? (
              <div className="flex items-center justify-between rounded-xl border border-border-subtle bg-surface-tinted p-3.5 text-sm">
                <span className="text-ink-secondary">Gift Amount</span>
                <span className="font-semibold text-ink">
                  {formatInrFromPaise(activeSummary.grossAmountPaise)}
                </span>
              </div>
            ) : (
            <div className="rounded-xl border border-border-subtle bg-surface-tinted p-3.5 text-xs space-y-1.5">
              <div className="flex justify-between">
                <span className="text-ink-secondary">Gross Gift Amount</span>
                <span className="font-semibold text-ink">
                  {formatInrFromPaise(activeSummary.grossAmountPaise)} (
                  {activeSummary.grossAmountPaise} paise)
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-ink-secondary">Platform SaaS Fee</span>
                <span>{formatInrFromPaise(activeSummary.platformFeePaise)}</span>
              </div>
              <div className="flex justify-between border-t border-border-subtle pt-1.5">
                <span className="text-ink-secondary">Direct Beneficiary Settlement</span>
                <span className="font-semibold text-gold">
                  {formatInrFromPaise(activeSummary.netBeneficiaryPaise)}
                </span>
              </div>
              {activeSummary.beneficiaryAccountId && (
                <div className="text-[10px] font-mono text-ink-muted pt-1">
                  Linked Beneficiary: {activeSummary.beneficiaryAccountId}
                </div>
              )}
            </div>
            )}

            {activeSummary.status === 'CAPTURED' ||
            activeSummary.status === 'PARTIALLY_REFUNDED' ||
            activeSummary.status === 'REFUNDED' ? (
              <div className="space-y-3 rounded-xl border border-gold/40 bg-subtle p-4 text-center">
                <CheckCircle2 className="mx-auto h-8 w-8 text-gold" />
                <div className="font-serif text-xl font-semibold text-ink">
                  {GATEWAY_ENABLED ? 'Contribution Confirmed via Signed Webhook' : 'Gift received. Thank you!'}
                </div>
                <p className="text-xs text-ink-secondary">
                  Receipt <strong>{activeSummary.receiptNumber}</strong> has been issued.
                </p>
                <Link
                  href={`/guest/events/${eventId}/gifts/receipts/${activeSummary.contributionId}`}
                  className="block"
                >
                  <WedoraButton variant="secondary" className="w-full h-10 text-xs">
                    <FileText className="h-4 w-4" />
                    <span>Open Digital Receipt</span>
                  </WedoraButton>
                </Link>
              </div>
            ) : activeSummary.status === 'FAILED' ? (
              <div className="space-y-3 rounded-xl border border-secondary/40 bg-secondary/10 p-4 text-center">
                <p className="text-sm font-semibold text-secondary">
                  Payment Failed or Declined
                </p>
                <WedoraButton
                  variant="outline"
                  onClick={() => {
                    setActiveOrder(null);
                    setActiveSummary(null);
                    rotateIdempotencyKey();
                  }}
                >
                  Start New Payment Attempt
                </WedoraButton>
              </div>
            ) : (
              <div className="space-y-3 rounded-xl border border-border-gold/50 bg-subtle p-4">
                {activeSummary.upiOptions.length > 0 ? (
                  <UpiPaymentOptions options={activeSummary.upiOptions} />
                ) : (
                  <div className="rounded-xl border border-dashed border-border-gold/60 bg-surface p-3 text-center text-xs text-ink-secondary">
                    <strong className="text-ink">UPI QR not available yet.</strong> The organiser
                    hasn&apos;t added a UPI ID to this gift goal yet.
                  </div>
                )}
                {!GATEWAY_ENABLED ? (
                  <div className="flex items-start gap-2 text-xs text-ink-secondary">
                    <Lock className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                    <span>
                      After you pay, the couple confirms the gift from their UPI app. Your receipt
                      appears here once it&apos;s confirmed.
                    </span>
                  </div>
                ) : (
                <div className="flex items-start gap-2 text-xs text-ink-secondary">
                  <Lock className="h-4 w-4 shrink-0 text-gold mt-0.5" />
                  <span>
                    {activeSummary.status === 'AUTHORIZED'
                      ? 'Checkout HMAC signature verified (AUTHORIZED). Waiting for authoritative payment.captured gateway webhook before updating goal totals.'
                      : 'Order created server-side. Complete sandbox payment authorization below.'}
                  </span>
                </div>

                )}

                {GATEWAY_ENABLED && activeOrder?.checkout.gatewayMode !== 'LIVE_API' && (
                  <div className="space-y-2 pt-1">
                    {activeSummary.status === 'PENDING' && (
                      <WedoraButton
                        variant="primary"
                        className="w-full h-10 text-xs"
                        disabled={
                          sandboxCheckoutMutation.isPending || verifyMutation.isPending
                        }
                        onClick={() => void handleSandboxAuthorizeCheckout()}
                      >
                        <Sparkles className="h-4 w-4" />
                        <span>1. Authorize in Sandbox Checkout SDK</span>
                      </WedoraButton>
                    )}

                    <div className="grid grid-cols-2 gap-2">
                      <WedoraButton
                        variant="secondary"
                        className="h-10 text-xs"
                        disabled={sandboxWebhookMutation.isPending}
                        onClick={() => void handleSandboxWebhook('payment.captured')}
                      >
                        2. Capture Webhook
                      </WedoraButton>
                      <WedoraButton
                        variant="outline"
                        className="h-10 text-xs"
                        disabled={sandboxWebhookMutation.isPending}
                        onClick={() => void handleSandboxWebhook('payment.failed')}
                      >
                        Simulate Failure
                      </WedoraButton>
                    </div>
                  </div>
                )}
              </div>
            )}
          </WedoraCard>
        ) : (
          <WedoraCard className="space-y-4">
            <div>
              <h1 className="font-serif text-2xl font-semibold text-ink">
                Gift Toward {overview.event.coupleNames}
              </h1>
              <p className="text-xs text-ink-secondary">
                Choose a dream goal and enter any custom INR contribution amount.
              </p>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-ink">Gift Goal</label>
              <select
                value={selectedGoalId}
                onChange={(e) => {
                  setSelectedGoalId(e.target.value);
                  rotateIdempotencyKey();
                }}
                className="w-full rounded-xl border border-border-subtle bg-surface px-3 py-2.5 text-sm text-ink outline-none focus:border-gold"
              >
                {overview.goals.map((goal) => {
                  const noUpi = !GATEWAY_ENABLED && goal.upiAccounts.length === 0;
                  return (
                    <option key={goal.id} value={goal.id} disabled={noUpi}>
                      {goal.title} ({formatInrFromPaise(goal.collectedAmountPaise)} /{' '}
                      {formatInrFromPaise(goal.targetAmountPaise)})
                      {noUpi ? ' · UPI not set up' : ''}
                    </option>
                  );
                })}
              </select>
              {!GATEWAY_ENABLED &&
                (() => {
                  const goal = overview.goals.find((g) => g.id === selectedGoalId);
                  if (!goal) return null;
                  return goal.upiAccounts.length > 0 ? (
                    <p className="text-[11px] text-ink-secondary">
                      Pay by UPI to:{' '}
                      {goal.upiAccounts.map((a) => (
                        <span key={a.upiId} className="mr-1 inline-block rounded-full bg-subtle px-2 py-0.5 font-mono">
                          {a.upiId}
                        </span>
                      ))}
                    </p>
                  ) : (
                    <p className="text-[11px] text-secondary">This goal has no UPI ID yet.</p>
                  );
                })()}
            </div>

            <div className="space-y-2">
              <label className="text-xs font-medium text-ink">
                Custom Contribution Amount (INR ₹)
              </label>
              <div className="flex flex-wrap gap-1.5">
                {PRESET_AMOUNTS_RUPEES.map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => {
                      setAmountRupees(String(amt));
                      rotateIdempotencyKey();
                    }}
                    className={`rounded-full border px-3 py-1 text-xs font-medium cursor-pointer ${
                      parsedRupees === amt
                        ? 'border-border-gold bg-subtle text-ink'
                        : 'border-border-subtle bg-surface-tinted text-ink-secondary'
                    }`}
                  >
                    ₹{amt.toLocaleString('en-IN')}
                  </button>
                ))}
              </div>
              <input
                type="number"
                min={1}
                step={1}
                value={amountRupees}
                onChange={(e) => {
                  setAmountRupees(e.target.value);
                  rotateIdempotencyKey();
                }}
                className="w-full rounded-xl border border-border-subtle bg-surface px-3 py-2.5 text-base font-semibold text-ink outline-none focus:border-gold"
                placeholder="Enter custom amount in INR"
              />
              {amountPaise >= 100 && (
                <p className="text-[11px] text-ink-muted">
                  Stored cleanly as <strong>{amountPaise} paise</strong> (
                  {formatInrFromPaise(amountPaise)})
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <label className="text-xs font-medium text-ink">
                  Your Name on Receipt
                </label>
                <input
                  value={contributorName}
                  onChange={(e) => setContributorName(e.target.value)}
                  placeholder={principal.fullName ?? 'Guest Name'}
                  className="w-full rounded-xl border border-border-subtle bg-surface px-3 py-2 text-xs text-ink outline-none focus:border-gold"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-ink">
                  Email for Receipt (optional)
                </label>
                <input
                  type="email"
                  value={contributorEmail}
                  onChange={(e) => setContributorEmail(e.target.value)}
                  placeholder={principal.email ?? 'you@example.com'}
                  className="w-full rounded-xl border border-border-subtle bg-surface px-3 py-2 text-xs text-ink outline-none focus:border-gold"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-ink">
                Wedding Blessing Message
              </label>
              <textarea
                rows={2}
                value={blessingMessage}
                onChange={(e) => setBlessingMessage(e.target.value)}
                placeholder="Wishing you a lifetime of joy and adventure together..."
                className="w-full rounded-xl border border-border-subtle bg-surface px-3 py-2 text-xs text-ink outline-none focus:border-gold"
              />
            </div>

            <div className="space-y-2 text-xs text-ink-secondary">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isMessagePublic}
                  onChange={(e) => setIsMessagePublic(e.target.checked)}
                />
                <span>Show blessing on the wedding Blessings Wall</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isAnonymous}
                  onChange={(e) => setIsAnonymous(e.target.checked)}
                />
                <span>Hide my name publicly (Couple still receives verified receipt)</span>
              </label>
            </div>

            <div className="flex items-center gap-2 rounded-xl border border-border-subtle bg-subtle px-3 py-2 text-[11px] text-ink-secondary">
              <ShieldCheck className="h-4 w-4 shrink-0 text-gold" />
              <span>
                {GATEWAY_ENABLED
                  ? 'Idempotent server order • Signed webhook capture • No Wedora wallet custody'
                  : 'Pay with any UPI app • Money goes straight to the couple • Wedora never holds funds'}
              </span>
            </div>

            <WedoraButton
              variant="secondary"
              className="w-full h-11 text-sm"
              disabled={initiateMutation.isPending}
              onClick={() => void handleInitiateOrder()}
            >
              <Gift className="h-4 w-4" />
              <span>
                {initiateMutation.isPending
                  ? 'Creating Gateway Order...'
                  : `Proceed to Pay ${amountPaise >= 100 ? formatInrFromPaise(amountPaise) : ''}`}
              </span>
            </WedoraButton>
          </WedoraCard>
        )}
      </div>
    </GuestShell>
  );
}

export default function GuestContributePage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-canvas"><PageLoader /></div>}>
      <ContributeContent />
    </Suspense>
  );
}
