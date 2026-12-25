'use client';

import { ArrowRight, CalendarHeart, HeartHandshake, MapPin, ShieldCheck } from 'lucide-react';
import Link from 'next/link';
import { CoupleArt } from '@/components/brand/couple-art';
import { GuestShell } from '@/components/guest/guest-shell';
import { GuestOtpCard } from '@/components/guest/guest-otp-card';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/state-feedback';
import { WedoraButton } from '@/components/ui/wedora-button';
import { WedoraCard } from '@/components/ui/wedora-card';
import { useCurrentPrincipal } from '@/hooks/use-auth';
import { useMyGuestEvents } from '@/hooks/use-guests';
import { formatDate } from '@/lib/format';
import { ApiClientError } from '@/services/api-client';

const SIDE_LABELS: Record<string, string> = {
  BRIDE: "Bride's Side",
  GROOM: "Groom's Side",
  BOTH: 'Both Families',
  FRIENDS: 'Friends',
};

export default function GuestEventsListPage() {
  const { data: principal, isLoading: authLoading } = useCurrentPrincipal();
  const {
    data: events,
    isLoading,
    isError,
    error,
    refetch,
  } = useMyGuestEvents(Boolean(principal));

  return (
    <GuestShell>
      <div className="space-y-5">
        <div className="flex items-center justify-between gap-4">
          <div className="space-y-1">
            <h1 className="font-serif text-3xl font-semibold text-ink">My Weddings</h1>
            <p className="text-sm text-ink-secondary">Tap a wedding to open it.</p>
          </div>
          <CoupleArt className="h-20 w-20 shrink-0 sm:h-24 sm:w-24" />
        </div>

        {authLoading ? (
          <LoadingState label="Checking your sign-in..." />
        ) : !principal ? (
          <GuestOtpCard
            purpose="LOGIN"
            heading="Sign In to See Your Weddings"
            subtitle="Enter your email and we will send you a sign-in code."
          />
        ) : isLoading ? (
          <LoadingState label="Loading your weddings..." />
        ) : isError ? (
          <ErrorState
            message={error instanceof ApiClientError ? error.message : 'Unable to load events'}
            onRetry={() => void refetch()}
          />
        ) : !events || events.length === 0 ? (
          <EmptyState
            title="No Weddings Yet"
            description="Scan the QR code at the wedding, or open the invite link you received."
            action={
              <Link href="/guest/onboarding">
                <WedoraButton variant="primary">I Have an Invite Link</WedoraButton>
              </Link>
            }
          />
        ) : (
          <div className="space-y-4">
            {events.map((item) => (
              <Link key={item.eventGuestId} href={`/guest/events/${item.eventId}`} className="block">
                <WedoraCard
                  highlighted
                  className="space-y-3 transition-transform duration-150 hover:-translate-y-0.5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[11px] font-medium uppercase tracking-wider text-gold">
                        {item.organisationName}
                      </p>
                      <h2 className="font-serif text-2xl font-semibold text-ink">
                        {item.coupleNames}
                      </h2>
                      <p className="text-xs text-ink-secondary">{item.eventTitle}</p>
                    </div>
                    <ArrowRight className="h-5 w-5 text-gold shrink-0 mt-1" />
                  </div>

                  <div className="flex flex-wrap gap-3 text-xs text-ink-secondary">
                    <span className="inline-flex items-center gap-1">
                      <CalendarHeart className="h-3.5 w-3.5 text-secondary" />
                      {formatDate(item.weddingDate)}
                    </span>
                    {item.venueCity && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-gold" />
                        {item.venueCity}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 border-t border-border-subtle pt-3 text-[11px]">
                    <span className="rounded-full bg-subtle px-2.5 py-1 font-medium text-ink">
                      RSVP: {item.rsvpStatus}
                    </span>
                    <span className="rounded-full bg-subtle px-2.5 py-1 font-medium text-ink">
                      {SIDE_LABELS[item.guestSide] ?? item.guestSide}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-medium ${
                        item.matchmakingOptIn
                          ? 'bg-secondary/15 text-secondary'
                          : 'bg-subtle text-ink-muted'
                      }`}
                    >
                      {item.matchmakingOptIn ? (
                        <>
                          <HeartHandshake className="h-3 w-3" /> Connect On
                        </>
                      ) : (
                        <>
                          <ShieldCheck className="h-3 w-3" /> Connect Off
                        </>
                      )}
                    </span>
                  </div>
                </WedoraCard>
              </Link>
            ))}
          </div>
        )}
      </div>
    </GuestShell>
  );
}
