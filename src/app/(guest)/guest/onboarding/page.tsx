'use client';

import { ArrowRight, CalendarHeart, QrCode, Sparkles } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { GuestShell } from '@/components/guest/guest-shell';
import { GuestOtpCard } from '@/components/guest/guest-otp-card';
import { LoadingState } from '@/components/ui/state-feedback';
import { WedoraButton } from '@/components/ui/wedora-button';
import { WedoraCard } from '@/components/ui/wedora-card';
import { useCurrentPrincipal } from '@/hooks/use-auth';
import { useMyGuestEvents } from '@/hooks/use-guests';

const INVITATION_TOKEN_REGEX = /^[A-Za-z0-9_-]{16,96}$/;

export default function GuestOnboardingPage() {
  const { data: principal, isLoading } = useCurrentPrincipal();
  const { data: events } = useMyGuestEvents(Boolean(principal));
  const [inviteCodeInput, setInviteCodeInput] = useState('');

  const handleNormalizeToken = (raw: string): string => {
    const trimmed = raw.trim();
    const match = trimmed.match(/\/join\/([A-Za-z0-9_-]+)/);
    if (match) return match[1];
    return trimmed.replace(/^\/+|\/+$/g, '').split(/[?#]/)[0] ?? '';
  };

  const resolvedToken = handleNormalizeToken(inviteCodeInput);
  const isTokenValid = INVITATION_TOKEN_REGEX.test(resolvedToken);
  const hasInvalidInput = inviteCodeInput.trim().length > 0 && !isTokenValid;

  return (
    <GuestShell>
      <div className="space-y-5">
        <div className="text-center space-y-2 pt-2">
          <div className="mx-auto inline-flex items-center gap-1.5 rounded-full border border-border-gold/50 bg-subtle px-3 py-1 text-[11px] font-medium uppercase tracking-widest text-gold">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Wedora Guests</span>
          </div>
          <h1 className="font-serif text-3xl font-semibold text-ink">
            Join a Wedding
          </h1>
          <p className="text-sm text-ink-secondary">
            Scan the QR code at the wedding, or paste your invite link below.
          </p>
        </div>

        {isLoading ? (
          <LoadingState label="Checking your guest session..." />
        ) : !principal ? (
          <GuestOtpCard
            purpose="LOGIN"
            heading="Already Joined? Sign In"
            subtitle="Enter your email and we will send you a sign-in code."
          />
        ) : (
          <WedoraCard highlighted className="space-y-4">
            <div className="space-y-1">
              <p className="text-xs uppercase tracking-widest text-gold">Signed In</p>
              <h2 className="font-serif text-2xl font-semibold text-ink">
                Welcome{principal.fullName ? `, ${principal.fullName}` : ''}
              </h2>
              <p className="text-xs text-ink-secondary">
                {principal.email ?? principal.mobileE164} · {events?.length ?? 0} {events?.length === 1 ? 'wedding' : 'weddings'}
              </p>
            </div>
            <Link href="/guest/events" className="block">
              <WedoraButton variant="primary" className="w-full h-11">
                <CalendarHeart className="h-4 w-4" />
                <span>Open My Weddings</span>
                <ArrowRight className="h-4 w-4" />
              </WedoraButton>
            </Link>
          </WedoraCard>
        )}

        <WedoraCard className="space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-ink">
            <QrCode className="h-4 w-4 text-gold" />
            <span>Have an Invite Link?</span>
          </div>
          <p className="text-xs text-ink-secondary">
            Paste the link from your invitation message and tap Open.
          </p>
          <div className="flex gap-2">
            <input
              value={inviteCodeInput}
              onChange={(e) => setInviteCodeInput(e.target.value)}
              placeholder="Paste your invite link here"
              className="h-11 flex-1 rounded-xl border border-border-subtle bg-surface-tinted px-3 text-sm text-ink outline-none focus:border-border-gold"
            />
            {isTokenValid ? (
              <Link href={`/join/${encodeURIComponent(resolvedToken)}`}>
                <WedoraButton variant="gold" className="h-11 px-5">
                  Open
                </WedoraButton>
              </Link>
            ) : (
              <WedoraButton variant="outline" className="h-11 px-5" disabled>
                Open
              </WedoraButton>
            )}
          </div>
          {hasInvalidInput && (
            <p className="text-[11px] text-secondary">
              That doesn&apos;t look like a Wedora invite link. Copy the whole link from your invitation and try again.
            </p>
          )}
        </WedoraCard>
      </div>
    </GuestShell>
  );
}
