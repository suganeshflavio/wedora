'use client';

import { ArrowRight, CalendarHeart, QrCode, Sparkles } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { GuestShell } from '@/components/guest/guest-shell';
import { MobileOtpCard } from '@/components/guest/mobile-otp-card';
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
            <span>Wedora Guest Pass</span>
          </div>
          <h1 className="font-serif text-3xl font-semibold text-ink">
            Celebrate Together on Wedora
          </h1>
          <p className="text-sm text-ink-secondary">
            Scan your wedding QR invitation or sign in with your mobile number to view your events.
          </p>
        </div>

        {isLoading ? (
          <LoadingState label="Checking your guest session..." />
        ) : !principal ? (
          <MobileOtpCard
            purpose="LOGIN"
            heading="Sign In with Mobile OTP"
            subtitle="Access all weddings you have joined using your 10-digit Indian mobile number."
          />
        ) : (
          <WedoraCard highlighted className="space-y-4">
            <div className="space-y-1">
              <p className="text-xs uppercase tracking-widest text-gold">Verified Guest</p>
              <h2 className="font-serif text-2xl font-semibold text-ink">
                Welcome{principal.fullName ? `, ${principal.fullName}` : ''}
              </h2>
              <p className="text-xs text-ink-secondary">
                {principal.mobileE164 ?? principal.email} · {events?.length ?? 0} joined wedding(s)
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
            <span>Have an Invitation Link or Token?</span>
          </div>
          <p className="text-xs text-ink-secondary">
            Paste your wedding invitation URL (<code className="font-mono">/join/&lt;token&gt;</code>) or the cryptographic token generated in Event QR Invitations.
          </p>
          <div className="flex gap-2">
            <input
              value={inviteCodeInput}
              onChange={(e) => setInviteCodeInput(e.target.value)}
              placeholder="Paste http://.../join/<token> or invitation token"
              className="h-10 flex-1 rounded-xl border border-border-subtle bg-surface-tinted px-3 text-xs text-ink outline-none focus:border-border-gold"
            />
            {isTokenValid ? (
              <Link href={`/join/${encodeURIComponent(resolvedToken)}`}>
                <WedoraButton variant="gold" className="h-10 px-4 text-xs">
                  Open
                </WedoraButton>
              </Link>
            ) : (
              <WedoraButton variant="outline" className="h-10 px-4 text-xs" disabled>
                Open
              </WedoraButton>
            )}
          </div>
          {hasInvalidInput && (
            <p className="text-[11px] text-secondary">
              Enter a full <code className="font-mono">/join/&lt;token&gt;</code> link or the 43-character invitation token generated under Manage QR Invitations (labels or paths like{' '}
              <code className="font-mono">{inviteCodeInput.trim()}</code> cannot be used directly).
            </p>
          )}
        </WedoraCard>
      </div>
    </GuestShell>
  );
}
