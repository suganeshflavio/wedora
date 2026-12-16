'use client';

import { ArrowRight, HeartHandshake, ShieldCheck, UserCircle2 } from 'lucide-react';
import Link from 'next/link';
import { GuestShell } from '@/components/guest/guest-shell';
import { MobileOtpCard } from '@/components/guest/mobile-otp-card';
import { EmptyState, LoadingState } from '@/components/ui/state-feedback';
import { WedoraButton } from '@/components/ui/wedora-button';
import { WedoraCard } from '@/components/ui/wedora-card';
import { useCurrentPrincipal } from '@/hooks/use-auth';
import { useMyGuestEvents } from '@/hooks/use-guests';

export default function GuestProfilesDirectoryPage() {
  const { data: principal, isLoading: authLoading } = useCurrentPrincipal();
  const { data: events, isLoading } = useMyGuestEvents(Boolean(principal));

  return (
    <GuestShell>
      <div className="space-y-5">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-widest text-gold">
            Event-Isolated Matchmaking Profiles
          </p>
          <h1 className="font-serif text-3xl font-semibold text-ink">
            My Connect Profiles
          </h1>
          <p className="text-xs text-ink-secondary">
            Your matchmaking profile, preferences, and visibility are managed separately for each wedding you attend.
          </p>
        </div>

        {authLoading ? (
          <LoadingState label="Checking your guest session..." />
        ) : !principal ? (
          <MobileOtpCard
            purpose="LOGIN"
            heading="Sign In to Manage Profiles"
            subtitle="Verify your mobile number via OTP to manage your wedding profiles."
          />
        ) : isLoading ? (
          <LoadingState label="Loading your wedding passes..." />
        ) : !events || events.length === 0 ? (
          <EmptyState
            title="No Weddings Joined Yet"
            description="Scan a wedding QR invitation to register and optionally create a Wedora Connect profile."
            action={
              <Link href="/guest/onboarding">
                <WedoraButton variant="primary">Enter Invitation Token</WedoraButton>
              </Link>
            }
          />
        ) : (
          <div className="space-y-3">
            {events.map((evt) => (
              <WedoraCard key={evt.eventGuestId} className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="font-serif text-2xl font-semibold text-ink">
                      {evt.coupleNames}
                    </h2>
                    <p className="text-xs text-ink-secondary">{evt.eventTitle}</p>
                  </div>
                  <UserCircle2 className="h-6 w-6 text-gold shrink-0" />
                </div>
                <div className="flex items-center justify-between border-t border-border-subtle pt-3">
                  <span
                    className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                      evt.matchmakingOptIn ? 'text-secondary' : 'text-ink-muted'
                    }`}
                  >
                    {evt.matchmakingOptIn ? (
                      <>
                        <HeartHandshake className="h-4 w-4" /> Opted In (18+)
                      </>
                    ) : (
                      <>
                        <ShieldCheck className="h-4 w-4" /> Opt-In Disabled
                      </>
                    )}
                  </span>
                  <Link href={`/guest/events/${evt.eventId}/profile`}>
                    <WedoraButton variant="outline" className="h-9 px-3 text-xs">
                      <span>{evt.matchmakingOptIn ? 'Edit Profile' : 'Setup'}</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </WedoraButton>
                  </Link>
                </div>
              </WedoraCard>
            ))}
          </div>
        )}
      </div>
    </GuestShell>
  );
}
