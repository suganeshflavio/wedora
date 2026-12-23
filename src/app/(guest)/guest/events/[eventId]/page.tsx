'use client';

import { App } from 'antd';
import {
  ArrowLeft,
  CalendarHeart,
  Flame,
  Gift,
  HeartHandshake,
  Lock,
  MapPin,
  MessageCircleHeart,
  Send,
  ShieldCheck,
} from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import type { GuestSide } from '@wedora/shared-types';
import { GuestShell } from '@/components/guest/guest-shell';
import { GuestOtpCard } from '@/components/guest/guest-otp-card';
import { WeddingItinerary } from '@/components/guest/wedding-itinerary';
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
  { value: 'BOTH', label: 'Both Families' },
  { value: 'FRIENDS', label: 'Friends' },
];

function ActionTile({
  href,
  icon,
  title,
  hint,
  tone,
}: {
  href: string;
  icon: ReactNode;
  title: string;
  hint: string;
  tone?: 'primary' | 'secondary';
}) {
  const toneClass =
    tone === 'primary'
      ? 'bg-[image:var(--brand-gradient)] text-white border-transparent'
      : tone === 'secondary'
        ? 'bg-secondary text-white border-transparent'
        : 'bg-surface text-ink border-border-subtle hover:border-border-gold';
  return (
    <Link
      href={href}
      className={`flex min-h-[112px] flex-col justify-between rounded-2xl border p-4 transition-transform duration-150 hover:-translate-y-0.5 ${toneClass}`}
    >
      {icon}
      <span>
        <span className="block text-base font-semibold">{title}</span>
        <span className={`block text-xs ${tone ? 'text-white/85' : 'text-ink-muted'}`}>{hint}</span>
      </span>
    </Link>
  );
}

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
      message.warning('Please tick "I am 18 or older" first');
      return;
    }

    try {
      await updateMutation.mutateAsync({
        matchmakingOptIn: nextOptIn,
        ageVerified18Plus: nextOptIn ? true : membership.ageVerified18Plus,
      });
      message.success(
        nextOptIn
          ? 'Wedora Connect is on for this wedding'
          : 'Wedora Connect is off for this wedding',
      );
    } catch (err) {
      message.error(err instanceof ApiClientError ? err.message : 'Unable to update consent');
    }
  };

  const handleUpdateSide = async (guestSide: GuestSide) => {
    try {
      await updateMutation.mutateAsync({ guestSide });
      message.success('Saved');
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
          <span>All My Weddings</span>
        </Link>

        {authLoading ? (
          <LoadingState label="Checking your sign-in..." />
        ) : !principal ? (
          <GuestOtpCard
            purpose="LOGIN"
            heading="Sign In to Open This Wedding"
            subtitle="Enter your email and we will send you a sign-in code."
          />
        ) : isLoading ? (
          <LoadingState label="Loading wedding..." />
        ) : isError ? (
          error instanceof ApiClientError && error.statusCode === 403 ? (
            <WedoraCard className="text-center space-y-4">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-secondary/15 text-secondary">
                <Lock className="h-6 w-6" />
              </div>
              <h1 className="font-serif text-2xl font-semibold text-ink">You&apos;re Not on This Guest List</h1>
              <p className="text-sm text-ink-secondary">
                Scan the QR code or open the invite link from this wedding to join.
              </p>
              <Link href="/guest/events">
                <WedoraButton variant="outline">Go to My Weddings</WedoraButton>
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

            {/* Main actions first: one tap to each feature */}
            <div className="space-y-2">
              <h2 className="font-serif text-xl font-semibold text-ink">What would you like to do?</h2>
              <div className="grid grid-cols-2 gap-3">
                {membership.giftsEnabled && (
                  <>
                    <ActionTile
                      href={`/guest/events/${eventId}/contribute`}
                      icon={<Send className="h-6 w-6" />}
                      title="Send a Gift"
                      hint="Bless the couple"
                      tone="primary"
                    />
                    <ActionTile
                      href={`/guest/events/${eventId}/gifts`}
                      icon={<Gift className="h-6 w-6" />}
                      title="Gift Wishlist"
                      hint="See what they wish for"
                    />
                  </>
                )}
                {membership.matchmakingEnabled &&
                  (membership.matchmakingOptIn ? (
                    <>
                      <ActionTile
                        href={`/guest/events/${eventId}/discover`}
                        icon={<Flame className="h-6 w-6" />}
                        title="Meet Guests"
                        hint="Wedora Connect"
                        tone="secondary"
                      />
                      <ActionTile
                        href={`/guest/events/${eventId}/chat`}
                        icon={<MessageCircleHeart className="h-6 w-6" />}
                        title="My Chats"
                        hint="Matches & messages"
                      />
                    </>
                  ) : (
                    <ActionTile
                      href="#connect-settings"
                      icon={<HeartHandshake className="h-6 w-6" />}
                      title="Meet Guests"
                      hint="Turn on Wedora Connect below"
                    />
                  ))}
              </div>
            </div>

            <WeddingItinerary eventId={eventId} />

            {/* Settings for this wedding, below the actions */}
            <WedoraCard className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-serif text-xl font-semibold text-ink">Your Details</h2>
                <span className="rounded-full bg-subtle px-3 py-1 text-xs font-semibold text-gold">
                  RSVP: {membership.rsvpStatus}
                </span>
              </div>

              <div className="space-y-2">
                <p className="text-sm font-medium text-ink">Which side are you from?</p>
                <div className="grid grid-cols-2 gap-2">
                  {SIDE_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      disabled={updateMutation.isPending}
                      aria-pressed={membership.guestSide === opt.value}
                      onClick={() => void handleUpdateSide(opt.value)}
                      className={`rounded-xl border px-3 py-3 text-sm font-medium cursor-pointer ${
                        membership.guestSide === opt.value
                          ? 'border-border-gold bg-subtle text-ink'
                          : 'border-border-subtle bg-surface-tinted text-ink-secondary'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {membership.matchmakingEnabled && (
                <div
                  id="connect-settings"
                  className="scroll-mt-24 rounded-2xl border border-border-gold/50 bg-subtle p-4 space-y-3"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-1.5 text-sm font-semibold text-ink">
                      <HeartHandshake className="h-4 w-4 text-secondary" />
                      <span>Wedora Connect {membership.matchmakingOptIn ? '· On' : '· Off'}</span>
                    </div>
                    <p className="text-xs text-ink-secondary">
                      {membership.matchmakingOptIn
                        ? 'You can meet other guests at this wedding. Turn it off anytime.'
                        : 'Meet other single guests (18+) at this wedding. Only for this wedding, and only if you want.'}
                    </p>
                  </div>

                  {!membership.matchmakingOptIn && !membership.ageVerified18Plus && (
                    <label className="flex items-start gap-2 text-sm text-ink cursor-pointer">
                      <input
                        type="checkbox"
                        checked={ageConfirmed}
                        onChange={(e) => setAgeConfirmed(e.target.checked)}
                        className="mt-0.5 h-5 w-5 accent-[var(--brand-primary)]"
                      />
                      <span>I am 18 or older</span>
                    </label>
                  )}

                  <WedoraButton
                    variant={membership.matchmakingOptIn ? 'outline' : 'secondary'}
                    className="w-full h-11"
                    disabled={updateMutation.isPending}
                    onClick={() => void handleToggleMatchmaking()}
                  >
                    <ShieldCheck className="h-4 w-4" />
                    <span>{membership.matchmakingOptIn ? 'Turn Off Wedora Connect' : 'Turn On Wedora Connect'}</span>
                  </WedoraButton>
                </div>
              )}
            </WedoraCard>
          </>
        )}
      </div>
    </GuestShell>
  );
}
