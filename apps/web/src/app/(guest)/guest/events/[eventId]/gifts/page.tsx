'use client';

import {
  ArrowLeft,
  CheckCircle2,
  FileText,
  Gift,
  Heart,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { GuestShell } from '@/components/guest/guest-shell';
import { MobileOtpCard } from '@/components/guest/mobile-otp-card';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/state-feedback';
import { WedoraButton } from '@/components/ui/wedora-button';
import { WedoraCard } from '@/components/ui/wedora-card';
import { useCurrentPrincipal } from '@/hooks/use-auth';
import {
  useEventDreamsOverview,
  useMyContributions,
  usePublicBlessings,
} from '@/hooks/use-dreams';
import { formatDate, formatInrFromPaise } from '@/lib/format';
import { ApiClientError } from '@/services/api-client';

export default function GuestEventGiftsPage() {
  const params = useParams<{ eventId: string }>();
  const eventId = params.eventId;

  const { data: principal, isLoading: authLoading } = useCurrentPrincipal();
  const {
    data: overview,
    isLoading,
    isError,
    error,
    refetch,
  } = useEventDreamsOverview(eventId, Boolean(principal));

  const { data: blessings } = usePublicBlessings(eventId, Boolean(overview));
  const { data: myContributions } = useMyContributions(eventId, Boolean(overview));

  return (
    <GuestShell>
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <Link
            href={`/guest/events/${eventId}`}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-secondary hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Wedding Hub</span>
          </Link>
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-widest text-gold">
            <Gift className="h-3.5 w-3.5" />
            <span>Wedora Dreams</span>
          </span>
        </div>

        {authLoading ? (
          <LoadingState label="Checking your wedding pass..." />
        ) : !principal ? (
          <MobileOtpCard
            purpose="LOGIN"
            heading="Sign In to View Gift Registry"
            subtitle="Only guests invited to this wedding can view couple dream goals and send blessings."
          />
        ) : isLoading ? (
          <LoadingState label="Loading curated gift goals..." />
        ) : isError || !overview ? (
          <ErrorState
            message={
              error instanceof ApiClientError
                ? error.message
                : 'Unable to load gift registry'
            }
            onRetry={() => void refetch()}
          />
        ) : (
          <>
            <WedoraCard highlighted className="space-y-3">
              <p className="text-[11px] font-semibold uppercase tracking-widest text-gold">
                {overview.event.organisationName}
              </p>
              <h1 className="font-serif text-3xl font-semibold text-ink">
                {overview.event.coupleNames}
              </h1>
              <p className="text-xs text-ink-secondary">
                {overview.event.eventTitle} &bull;{' '}
                {formatDate(overview.event.weddingDate)}
              </p>
              <div className="flex items-start gap-2 rounded-xl border border-border-gold/40 bg-subtle px-3 py-2 text-[11px] text-ink-secondary">
                <ShieldCheck className="h-4 w-4 shrink-0 text-gold mt-0.5" />
                <span>
                  Every gift goes via gateway split routing directly to the couple&apos;s verified beneficiary account—no pooled wallets or duplicate physical gifts.
                </span>
              </div>
              {overview.goals.length > 0 && (
                <div className="pt-1">
                  <Link href={`/guest/events/${eventId}/contribute`}>
                    <WedoraButton variant="secondary" className="w-full h-10 text-xs">
                      <Sparkles className="h-4 w-4" />
                      <span>Send a Wedding Gift</span>
                    </WedoraButton>
                  </Link>
                </div>
              )}
            </WedoraCard>

            {overview.goals.length === 0 ? (
              <WedoraCard>
                <EmptyState
                  title="Gift Goals Coming Soon"
                  description="The couple has not published any public gift dreams for this celebration yet."
                />
              </WedoraCard>
            ) : (
              <div className="space-y-4">
                {overview.goals.map((goal) => (
                  <WedoraCard key={goal.id} className="overflow-hidden p-0">
                    {goal.coverImageUrl && (
                      <div className="relative h-44 w-full border-b border-border-subtle">
                        <Image
                          src={goal.coverImageUrl}
                          alt={goal.title}
                          fill
                          unoptimized
                          className="object-cover"
                        />
                      </div>
                    )}
                    <div className="p-4 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          {goal.category && (
                            <span className="text-[10px] font-semibold uppercase tracking-widest text-gold">
                              {goal.category}
                            </span>
                          )}
                          <h2 className="font-serif text-xl font-semibold text-ink">
                            {goal.title}
                          </h2>
                        </div>
                        {goal.isCompleted && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-gold/15 px-2.5 py-0.5 text-[10px] font-semibold text-gold">
                            <CheckCircle2 className="h-3 w-3" />
                            <span>Fulfilled</span>
                          </span>
                        )}
                      </div>

                      {goal.description && (
                        <p className="text-xs leading-relaxed text-ink-secondary">
                          {goal.description}
                        </p>
                      )}

                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-ink">
                            {formatInrFromPaise(goal.collectedAmountPaise)} raised
                          </span>
                          <span className="text-ink-muted">
                            Goal {formatInrFromPaise(goal.targetAmountPaise)} (
                            {goal.progressPercent}%)
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-subtle">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[#9B6B43] to-[#AA8B48] transition-all"
                            style={{ width: `${goal.progressPercent}%` }}
                          />
                        </div>
                      </div>

                      <Link
                        href={`/guest/events/${eventId}/contribute?goalId=${goal.id}`}
                        className="block pt-1"
                      >
                        <WedoraButton variant="primary" className="w-full h-10 text-xs">
                          <Gift className="h-4 w-4" />
                          <span>Contribute Custom Amount</span>
                        </WedoraButton>
                      </Link>
                    </div>
                  </WedoraCard>
                ))}
              </div>
            )}

            {myContributions && myContributions.length > 0 && (
              <WedoraCard className="space-y-3">
                <h2 className="font-serif text-xl font-semibold text-ink">
                  Your Contributions &amp; Receipts
                </h2>
                <div className="space-y-2.5">
                  {myContributions.map((item) => (
                    <div
                      key={item.contributionId}
                      className="flex items-center justify-between gap-3 rounded-xl border border-border-subtle bg-surface-tinted px-3 py-2.5"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-sm font-semibold text-ink">
                          {item.giftGoalTitle}
                        </div>
                        <div className="text-[11px] text-ink-muted">
                          {formatInrFromPaise(item.grossAmountPaise)} &bull;{' '}
                          <span className="font-medium text-ink">{item.status}</span>
                        </div>
                      </div>
                      {item.receiptNumber ? (
                        <Link
                          href={`/guest/events/${eventId}/gifts/receipts/${item.contributionId}`}
                        >
                          <WedoraButton variant="outline" className="h-8 px-2.5 text-[11px]">
                            <FileText className="h-3.5 w-3.5" />
                            <span>Receipt</span>
                          </WedoraButton>
                        </Link>
                      ) : (
                        <Link
                          href={`/guest/events/${eventId}/contribute?goalId=${item.giftGoalId}&pendingId=${item.contributionId}`}
                        >
                          <WedoraButton variant="ghost" className="h-8 px-2.5 text-[11px]">
                            <span>Resume</span>
                          </WedoraButton>
                        </Link>
                      )}
                    </div>
                  ))}
                </div>
              </WedoraCard>
            )}

            {blessings && blessings.length > 0 && (
              <WedoraCard className="space-y-3">
                <div className="flex items-center gap-2">
                  <Heart className="h-4 w-4 text-secondary" />
                  <h2 className="font-serif text-xl font-semibold text-ink">
                    Blessings Wall
                  </h2>
                </div>
                <div className="space-y-2.5">
                  {blessings.map((b) => (
                    <div
                      key={b.id}
                      className="rounded-xl border border-border-subtle bg-surface-tinted px-3 py-2.5 space-y-1"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-ink">
                          {b.contributorDisplayName}
                        </span>
                        <span className="font-medium text-gold">
                          {b.giftGoalTitle}
                        </span>
                      </div>
                      {b.message && (
                        <p className="text-xs italic text-ink-secondary">
                          &ldquo;{b.message}&rdquo;
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </WedoraCard>
            )}
          </>
        )}
      </div>
    </GuestShell>
  );
}
