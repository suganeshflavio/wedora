'use client';

import { App, Popconfirm } from 'antd';
import {
  Flag,
  HeartHandshake,
  MessageCircleHeart,
  ShieldBan,
  UserMinus,
} from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { GuestShell } from '@/components/guest/guest-shell';
import { MobileOtpCard } from '@/components/guest/mobile-otp-card';
import { SafetyActionModal } from '@/components/guest/safety-action-modal';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/state-feedback';
import { WedoraButton } from '@/components/ui/wedora-button';
import { WedoraCard } from '@/components/ui/wedora-card';
import { useCurrentPrincipal } from '@/hooks/use-auth';
import { useEventMatches, useUnmatch } from '@/hooks/use-connect';
import { formatDate } from '@/lib/format';
import { ApiClientError } from '@/services/api-client';

export default function GuestMatchesPage() {
  const params = useParams<{ eventId: string }>();
  const eventId = params.eventId;
  const { message } = App.useApp();

  const [safetyModal, setSafetyModal] = useState<{
    mode: 'BLOCK' | 'REPORT';
    targetEventGuestId: string;
    targetName: string;
  } | null>(null);

  const { data: principal, isLoading: authLoading } = useCurrentPrincipal();
  const {
    data: matches,
    isLoading,
    isError,
    error,
    refetch,
  } = useEventMatches(eventId, Boolean(principal));

  const unmatchMutation = useUnmatch(eventId);

  const handleUnmatch = async (matchId: string, name: string) => {
    try {
      await unmatchMutation.mutateAsync(matchId);
      message.success(`Unmatched with ${name}`);
    } catch (err) {
      message.error(err instanceof ApiClientError ? err.message : 'Unable to unmatch');
    }
  };

  return (
    <GuestShell>
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-widest text-gold">
              Wedora Connect
            </p>
            <h1 className="font-serif text-3xl font-semibold text-ink">Mutual Matches</h1>
          </div>
          <Link href={`/guest/events/${eventId}/discover`}>
            <WedoraButton variant="outline" className="h-9 px-3 text-xs">
              Discover More
            </WedoraButton>
          </Link>
        </div>

        {authLoading ? (
          <LoadingState label="Checking your guest pass..." />
        ) : !principal ? (
          <MobileOtpCard purpose="LOGIN" />
        ) : isLoading ? (
          <LoadingState label="Loading your wedding matches..." />
        ) : isError ? (
          <ErrorState
            message={error instanceof ApiClientError ? error.message : 'Unable to load matches'}
            onRetry={() => void refetch()}
          />
        ) : !matches || matches.length === 0 ? (
          <EmptyState
            title="No Matches Yet"
            description="When someone you liked also likes you back at this wedding, your match appears here."
            action={
              <Link href={`/guest/events/${eventId}/discover`}>
                <WedoraButton variant="secondary">
                  <HeartHandshake className="h-4 w-4" />
                  <span>Start Discovering</span>
                </WedoraButton>
              </Link>
            }
          />
        ) : (
          <div className="space-y-3">
            {matches.map((item) => (
              <WedoraCard key={item.matchId} className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="font-serif text-2xl font-semibold text-ink">
                      {item.partner.displayName}
                      {item.partner.age !== null ? `, ${item.partner.age}` : ''}
                    </h2>
                    <p className="text-xs text-ink-secondary">
                      {[item.partner.occupation, item.partner.city].filter(Boolean).join(' · ') ||
                        `${item.partner.guestSide} Side`}
                    </p>
                    <p className="mt-1 text-xs text-ink-muted">
                      {item.lastMessagePreview
                        ? `“${item.lastMessagePreview}”`
                        : `Matched on ${formatDate(item.matchedAt)}`}
                    </p>
                  </div>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      title="Report"
                      onClick={() =>
                        setSafetyModal({
                          mode: 'REPORT',
                          targetEventGuestId: item.partner.eventGuestId,
                          targetName: item.partner.displayName,
                        })
                      }
                      className="rounded-full border border-border-subtle p-2 text-ink-muted hover:text-secondary cursor-pointer"
                    >
                      <Flag className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      title="Block"
                      onClick={() =>
                        setSafetyModal({
                          mode: 'BLOCK',
                          targetEventGuestId: item.partner.eventGuestId,
                          targetName: item.partner.displayName,
                        })
                      }
                      className="rounded-full border border-border-subtle p-2 text-ink-muted hover:text-secondary cursor-pointer"
                    >
                      <ShieldBan className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-2 border-t border-border-subtle pt-3">
                  <Link
                    href={`/guest/events/${eventId}/chat?conversationId=${item.conversationId}`}
                    className="flex-1"
                  >
                    <WedoraButton variant="secondary" className="w-full h-10 text-xs">
                      <MessageCircleHeart className="h-4 w-4" />
                      <span>Open Private Chat</span>
                    </WedoraButton>
                  </Link>
                  <Popconfirm
                    title={`Unmatch with ${item.partner.displayName}?`}
                    description="Closes private chat for both participants."
                    okText="Unmatch"
                    okButtonProps={{ danger: true }}
                    onConfirm={() => void handleUnmatch(item.matchId, item.partner.displayName)}
                  >
                    <WedoraButton variant="outline" className="h-10 px-3 text-xs">
                      <UserMinus className="h-4 w-4" />
                    </WedoraButton>
                  </Popconfirm>
                </div>
              </WedoraCard>
            ))}
          </div>
        )}
      </div>

      {safetyModal && (
        <SafetyActionModal
          open
          mode={safetyModal.mode}
          eventId={eventId}
          targetName={safetyModal.targetName}
          targetEventGuestId={safetyModal.targetEventGuestId}
          onClose={() => setSafetyModal(null)}
        />
      )}
    </GuestShell>
  );
}
