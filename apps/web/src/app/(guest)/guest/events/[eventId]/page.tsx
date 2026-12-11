'use client';

import { App } from 'antd';
import {
  ArrowLeft,
  CalendarHeart,
  Gift,
  HeartHandshake,
  Lock,
  MapPin,
  ShieldCheck,
} from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import type { GuestSide } from '@wedora/shared-types';
import { GuestShell } from '@/components/guest/guest-shell';
import { MobileOtpCard } from '@/components/guest/mobile-otp-card';
import { ErrorState, LoadingState } from '@/components/ui/state-feedback';
import { WedoraButton } from '@/components/ui/wedora-button';
import { WedoraCard } from '@/components/ui/wedora-card';
import { useCurrentPrincipal } from '@/hooks/use-auth';
import {
  useGuestEventMembership,
  useUpdateGuestEventMembership,
} from '@/hooks/use-guests';
import { formatDate } from '@/lib/format';
import { ApiClientError } from '@/services/api-client';

const SIDE_OPTIONS: Array<{ value: GuestSide; label: string }> = [
  { value: 'BRIDE', label: "Bride's Side" },
  { value: 'GROOM', label: "Groom's Side" },
  { value: 'BOTH', label: 'Both' },
  { value: 'FRIENDS', label: 'Friends' },
];

export default function GuestSingleEventHubPage() {
  const params = useParams<{ eventId: string }>();
  const eventId = params.eventId;
  const { message } = App.useApp();

  const [ageConfirmed, setAgeConfirmed] = useState(false);

  const { data: principal, isLoading: authLoading } = useCurrentPrincipal();
  const {
    data: membership,
    isLoading,
    isError,
    error,
    refetch,
  } = useGuestEventMembership(eventId, Boolean(principal));

  const updateMutation = useUpdateGuestEventMembership(eventId);

  const handleToggleMatchmaking = async () => {
    if (!membership) return;
    const nextOptIn = !membership.matchmakingOptIn;

    if (nextOptIn && !membership.ageVerified18Plus && !ageConfirmed) {
      message.warning('Please confirm you are 18+ to opt into Wedora Connect');
      return;
    }

    try {
      await updateMutation.mutateAsync({
        matchmakingOptIn: nextOptIn,
        ageVerified18Plus: nextOptIn ? true : membership.ageVerified18Plus,
      });
      message.success(
        nextOptIn
          ? 'Opted into Wedora Connect for this wedding'
          : 'Opted out of Wedora Connect for this wedding',
      );
    } catch (err) {
      message.error(err instanceof ApiClientError ? err.message : 'Unable to update consent');
    }
  };

  const handleUpdateSide = async (guestSide: GuestSide) => {
    try {
      await updateMutation.mutateAsync({ guestSide });
      message.success('Guest side updated');
    } catch (err) {
      message.error(err instanceof ApiClientError ? err.message : 'Unable to update side');
    }
  };

  return (
    <GuestShell>
      <div className="space-y-5">
        <Link
          href="/guest/events"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-secondary hover:text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to My Weddings</span>
        </Link>

        {authLoading ? (
          <LoadingState label="Checking your guest pass..." />
        ) : !principal ? (
          <MobileOtpCard
            purpose="LOGIN"
            heading="Sign In to Enter Wedding"
            subtitle="Only verified guests registered for this wedding can access its hub."
          />
        ) : isLoading ? (
          <LoadingState label="Loading wedding hub..." />
        ) : isError ? (
          error instanceof ApiClientError && error.statusCode === 403 ? (
            <WedoraCard className="text-center space-y-4">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-secondary/15 text-secondary">
                <Lock className="h-6 w-6" />
              </div>
              <h1 className="font-serif text-2xl font-semibold text-ink">Private Wedding Event</h1>
              <p className="text-sm text-ink-secondary">
                You are not registered for this specific wedding. Scan the wedding&apos;s QR
                invitation to join.
              </p>
              <Link href="/guest/events">
                <WedoraButton variant="outline">View My Registered Weddings</WedoraButton>
              </Link>
            </WedoraCard>
          ) : (
            <ErrorState
              message={error instanceof ApiClientError ? error.message : 'Unable to load wedding'}
              onRetry={() => void refetch()}
            />
          )
        ) : !membership ? null : (
          <>
            <WedoraCard highlighted className="space-y-3">
              <p className="text-[11px] font-semibold uppercase tracking-widest text-gold">
                {membership.organisationName}
              </p>
              <h1 className="font-serif text-3xl font-semibold text-ink">
                {membership.coupleNames}
              </h1>
              <p className="text-sm font-medium text-primary">{membership.eventTitle}</p>

              <div className="flex flex-wrap gap-3 text-xs text-ink-secondary pt-1">
                <span className="inline-flex items-center gap-1.5">
                  <CalendarHeart className="h-4 w-4 text-secondary" />
                  {formatDate(membership.weddingDate)}
                </span>
                {(membership.venueName || membership.venueCity) && (
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-4 w-4 text-gold" />
                    {[membership.venueName, membership.venueCity].filter(Boolean).join(', ')}
                  </span>
                )}
              </div>

              {membership.storyText && (
                <p className="border-t border-border-subtle pt-3 text-xs leading-relaxed text-ink-secondary">
                  {membership.storyText}
                </p>
              )}
            </WedoraCard>

            {/* Separate Per-Event Consent & Side */}
            <WedoraCard className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-serif text-xl font-semibold text-ink">
                    Your Pass for This Wedding
                  </h2>
                  <p className="text-xs text-ink-muted">
                    Consent here applies strictly to {membership.coupleNames}&apos;s celebration.
                  </p>
                </div>
                <span className="rounded-full bg-subtle px-3 py-1 text-xs font-semibold text-gold">
                  {membership.rsvpStatus}
                </span>
              </div>

              <div className="grid grid-cols-4 gap-1.5">
                {SIDE_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    disabled={updateMutation.isPending}
                    onClick={() => void handleUpdateSide(opt.value)}
                    className={`rounded-lg border px-2 py-2 text-[11px] font-medium cursor-pointer ${
                      membership.guestSide === opt.value
                        ? 'border-border-gold bg-subtle text-ink'
                        : 'border-border-subtle bg-surface-tinted text-ink-secondary'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {membership.matchmakingEnabled && (
                <div className="rounded-2xl border border-border-gold/50 bg-subtle p-4 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5 text-sm font-semibold text-ink">
                        <HeartHandshake className="h-4 w-4 text-secondary" />
                        <span>Wedora Connect (18+ Opt-In)</span>
                      </div>
                      <p className="text-xs text-ink-secondary">
                        {membership.matchmakingOptIn
                          ? 'Active for this wedding. You can withdraw consent anytime.'
                          : 'Currently private. Opt in only if you wish to discover matches at this wedding.'}
                      </p>
                    </div>
                  </div>

                  {!membership.matchmakingOptIn && !membership.ageVerified18Plus && (
                    <label className="flex items-start gap-2 text-xs text-ink cursor-pointer">
                      <input
                        type="checkbox"
                        checked={ageConfirmed}
                        onChange={(e) => setAgeConfirmed(e.target.checked)}
                        className="mt-0.5 h-4 w-4 accent-[var(--brand-primary)]"
                      />
                      <span>I confirm I am aged 18 or above.</span>
                    </label>
                  )}

                  <WedoraButton
                    variant={membership.matchmakingOptIn ? 'outline' : 'secondary'}
                    className="w-full h-10 text-xs"
                    disabled={updateMutation.isPending}
                    onClick={() => void handleToggleMatchmaking()}
                  >
                    <ShieldCheck className="h-4 w-4" />
                    <span>
                      {membership.matchmakingOptIn
                        ? 'Disable Matchmaking for This Wedding'
                        : 'Enable 18+ Matchmaking for This Wedding'}
                    </span>
                  </WedoraButton>
                </div>
              )}
            </WedoraCard>

            {/* Feature Entry Cards */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <WedoraCard className="space-y-3 p-4">
                <div className="flex items-center gap-2">
                  <HeartHandshake className="h-5 w-5 text-secondary" />
                  <div className="font-serif text-lg font-semibold text-ink">Wedora Connect</div>
                </div>
                <p className="text-[11px] text-ink-secondary">
                  {membership.matchmakingOptIn
                    ? 'Build your event profile, discover 18+ guests, and chat privately.'
                    : 'Opt in above to join event matchmaking.'}
                </p>
                {membership.matchmakingOptIn && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    <Link href={`/guest/events/${eventId}/discover`}>
                      <WedoraButton variant="secondary" className="h-8 px-3 text-xs">
                        Discover
                      </WedoraButton>
                    </Link>
                    <Link href={`/guest/events/${eventId}/matches`}>
                      <WedoraButton variant="outline" className="h-8 px-3 text-xs">
                        Matches
                      </WedoraButton>
                    </Link>
                    <Link href={`/guest/events/${eventId}/profile`}>
                      <WedoraButton variant="ghost" className="h-8 px-3 text-xs">
                        Profile
                      </WedoraButton>
                    </Link>
                  </div>
                )}
              </WedoraCard>
              <WedoraCard className="space-y-3 p-4">
                <div className="flex items-center gap-2">
                  <Gift className="h-5 w-5 text-gold" />
                  <div className="font-serif text-lg font-semibold text-ink">Wedora Dreams</div>
                </div>
                <p className="text-[11px] text-ink-secondary">
                  {membership.giftsEnabled
                    ? 'Browse the couple gift registry and send a blessing.'
                    : 'Gift goals disabled for this event.'}
                </p>
                {membership.giftsEnabled && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    <Link href={`/guest/events/${eventId}/gifts`}>
                      <WedoraButton variant="primary" className="h-8 px-3 text-xs">
                        View Registry
                      </WedoraButton>
                    </Link>
                    <Link href={`/guest/events/${eventId}/contribute`}>
                      <WedoraButton variant="outline" className="h-8 px-3 text-xs">
                        Send Gift
                      </WedoraButton>
                    </Link>
                  </div>
                )}
              </WedoraCard>
            </div>
          </>
        )}
      </div>
    </GuestShell>
  );
}
