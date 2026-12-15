'use client';

import { ArrowLeft, CheckCircle2, ExternalLink, Printer, ShieldCheck } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { GuestShell } from '@/components/guest/guest-shell';
import { MobileOtpCard } from '@/components/guest/mobile-otp-card';
import { ErrorState, LoadingState } from '@/components/ui/state-feedback';
import { WedoraButton } from '@/components/ui/wedora-button';
import { WedoraCard } from '@/components/ui/wedora-card';
import { useCurrentPrincipal } from '@/hooks/use-auth';
import { useDigitalReceipt } from '@/hooks/use-dreams';
import { webEnv } from '@/lib/env';
import { formatDate, formatDateTime, formatInrFromPaise } from '@/lib/format';
import { ApiClientError } from '@/services/api-client';

export default function DigitalGiftReceiptPage() {
  const params = useParams<{ eventId: string; contributionId: string }>();
  const { eventId, contributionId } = params;

  const { data: principal, isLoading: authLoading } = useCurrentPrincipal();
  const {
    data: receipt,
    isLoading,
    isError,
    error,
    refetch,
  } = useDigitalReceipt(contributionId, Boolean(principal));

  return (
    <GuestShell>
      <div className="space-y-5">
        <div className="flex items-center justify-between print:hidden">
          <Link
            href={`/guest/events/${eventId}/gifts`}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-secondary hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Gift Registry</span>
          </Link>
          <div className="flex items-center gap-2">
            <WedoraButton
              variant="outline"
              className="h-8 px-3 text-xs"
              onClick={() => window.print()}
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Print Receipt</span>
            </WedoraButton>
          </div>
        </div>

        {authLoading ? (
          <LoadingState label="Verifying receipt access..." />
        ) : !principal ? (
          <MobileOtpCard
            purpose="LOGIN"
            heading="Sign In to View Digital Receipt"
            subtitle="Contribution receipts are private to the contributor and wedding couple."
          />
        ) : isLoading ? (
          <LoadingState label="Generating verified digital receipt..." />
        ) : isError || !receipt ? (
          <ErrorState
            message={
              error instanceof ApiClientError
                ? error.message
                : 'Digital receipt unavailable'
            }
            onRetry={() => void refetch()}
          />
        ) : (
          <WedoraCard highlighted className="space-y-5">
            <div className="flex items-start justify-between gap-3 border-b border-border-subtle pb-4">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-widest text-gold">
                  Wedora Dreams &bull; Digital Receipt
                </p>
                <h1 className="font-serif text-2xl font-semibold text-ink">
                  {receipt.coupleNames}
                </h1>
                <p className="text-xs text-ink-secondary">
                  {receipt.eventTitle} &bull; {formatDate(receipt.weddingDate)}
                </p>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-secondary/15 px-3 py-1 text-xs font-semibold text-secondary">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>{receipt.status}</span>
              </span>
            </div>

            <div className="rounded-2xl border border-border-gold/50 bg-subtle p-4 flex items-center justify-between">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                  {receipt.giftGoalTitle}
                </div>
                <div className="font-serif text-3xl font-bold text-ink">
                  {formatInrFromPaise(receipt.grossAmountPaise)}
                </div>
              </div>
              <div className="text-right font-mono text-xs text-gold font-semibold">
                {receipt.receiptNumber}
              </div>
            </div>

            <dl className="divide-y divide-border-subtle text-xs">
              <div className="flex justify-between py-2.5">
                <dt className="text-ink-muted">Contributor</dt>
                <dd className="font-semibold text-ink">{receipt.contributorName}</dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="text-ink-muted">Gross Amount (Paise)</dt>
                <dd className="font-mono text-ink">
                  {receipt.grossAmountPaise} paise
                </dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="text-ink-muted">Platform Fee</dt>
                <dd className="text-ink">
                  {formatInrFromPaise(receipt.platformFeePaise)} ({receipt.platformFeePaise} paise)
                </dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="text-ink-muted">Direct Beneficiary Settlement</dt>
                <dd className="font-semibold text-gold">
                  {formatInrFromPaise(receipt.netBeneficiaryPaise)} (
                  {receipt.netBeneficiaryPaise} paise)
                </dd>
              </div>
              {receipt.refundedAmountPaise > 0 && (
                <div className="flex justify-between py-2.5">
                  <dt className="text-secondary">Refunded Amount</dt>
                  <dd className="font-semibold text-secondary">
                    {formatInrFromPaise(receipt.refundedAmountPaise)} (
                    {receipt.refundedAmountPaise} paise)
                  </dd>
                </div>
              )}
              {webEnv.paymentGatewayEnabled && (
                <>
              <div className="flex justify-between py-2.5">
                <dt className="text-ink-muted">Gateway / Order</dt>
                <dd className="font-mono text-ink text-right">
                  {receipt.gateway} &bull; {receipt.gatewayOrderId}
                </dd>
              </div>
              {receipt.gatewayPaymentId && (
                <div className="flex justify-between py-2.5">
                  <dt className="text-ink-muted">Gateway Payment ID</dt>
                  <dd className="font-mono text-ink">{receipt.gatewayPaymentId}</dd>
                </div>
              )}
              {receipt.gatewayTransferId && (
                <div className="flex justify-between py-2.5">
                  <dt className="text-ink-muted">Split Transfer ID</dt>
                  <dd className="font-mono text-ink">{receipt.gatewayTransferId}</dd>
                </div>
              )}
                </>
              )}
              <div className="flex justify-between py-2.5">
                <dt className="text-ink-muted">Confirmed At</dt>
                <dd className="text-ink">{formatDateTime(receipt.issuedAt)}</dd>
              </div>
            </dl>

            <div className="flex items-start gap-2 rounded-xl border border-border-subtle bg-surface-tinted p-3 text-[11px] text-ink-secondary">
              <ShieldCheck className="h-4 w-4 shrink-0 text-gold mt-0.5" />
              <span>
                Settled through {receipt.settlementModel} to linked beneficiary{' '}
                <code className="font-mono">{receipt.beneficiaryAccountId ?? 'sandbox'}</code>.
              </span>
            </div>

            <div className="print:hidden flex justify-end">
              <a
                href={`${webEnv.apiBaseUrl}/api/v1/contributions/${contributionId}/receipt/html`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span>Open Standalone Printable Receipt HTML</span>
              </a>
            </div>
          </WedoraCard>
        )}
      </div>
    </GuestShell>
  );
}
