'use client';

import { App, Modal } from 'antd';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Briefcase,
  Flag,
  Heart,
  MapPin,
  MessageCircleHeart,
  ShieldBan,
  Sparkles,
  UserCircle2,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { WeddingCouple } from '@/components/brand/illustrations';
import { CelebrationBurst } from '@/components/brand/worlds';
import type { MatchSummaryItem } from '@wedora/shared-types';
import { ProtectedPhoto } from '@/components/connect/protected-photo';
import { ConnectTabs } from '@/components/guest/connect-tabs';
import { GuestShell } from '@/components/guest/guest-shell';
import { GuestOtpCard } from '@/components/guest/guest-otp-card';
import { SafetyActionModal } from '@/components/guest/safety-action-modal';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/state-feedback';
import { WedoraButton } from '@/components/ui/wedora-button';
import { WedoraCard } from '@/components/ui/wedora-card';
import { useCurrentPrincipal } from '@/hooks/use-auth';
import { useDiscoveryProfiles, useSwipeProfile } from '@/hooks/use-connect';
import { ApiClientError } from '@/services/api-client';

export default function GuestDiscoverPage() {
  const params = useParams<{ eventId: string }>();
  const eventId = params.eventId;
  const { message } = App.useApp();

  const [newMatch, setNewMatch] = useState<MatchSummaryItem | null>(null);
  const [likeBurst, setLikeBurst] = useState(0);
  const [safetyModal, setSafetyModal] = useState<{
    mode: 'BLOCK' | 'REPORT';
    targetEventGuestId: string;
    targetName: string;
  } | null>(null);

  const { data: principal, isLoading: authLoading } = useCurrentPrincipal();
  const {
    data: cards,
    isLoading,
    isError,
    error,
    refetch,
  } = useDiscoveryProfiles(eventId, Boolean(principal));

  const swipeMutation = useSwipeProfile(eventId);
  const activeCard = cards?.[0] ?? null;

  const handleSwipe = async (action: 'LIKE' | 'SKIP') => {
    if (!activeCard) return;
    if (action === 'LIKE') setLikeBurst((n) => n + 1);
    try {
      const result = await swipeMutation.mutateAsync({
        targetEventGuestId: activeCard.eventGuestId,
        action,
      });
      if (result.matched && result.match) {
        setNewMatch(result.match);
      }
    } catch (err) {
      message.error(err instanceof ApiClientError ? err.message : 'Action failed');
    }
  };

  const errCode = error instanceof ApiClientError ? error.code : null;

  return (
    <GuestShell>
      <div className="space-y-5">
        <ConnectTabs eventId={eventId} />

        {authLoading ? (
          <LoadingState label="Checking your sign-in..." />
        ) : !principal ? (
          <GuestOtpCard purpose="LOGIN" />
        ) : isLoading ? (
          <LoadingState label="Finding guests for you..." />
        ) : isError ? (
          errCode === 'PROFILE_INCOMPLETE' ||
          errCode === 'MATCHMAKING_OPT_IN_REQUIRED' ||
          errCode === 'AGE_VERIFICATION_REQUIRED' ? (
            <WedoraCard highlighted className="text-center space-y-4">
              <UserCircle2 className="mx-auto h-10 w-10 text-gold" />
              <h2 className="font-serif text-2xl font-semibold text-ink">
                Set Up Your Profile First
              </h2>
              <p className="text-sm text-ink-secondary">
                {error instanceof ApiClientError ? error.message : 'Opt in and complete your 18+ profile first.'}
              </p>
              <div className="flex flex-col gap-2">
                <Link href={`/guest/events/${eventId}/profile`}>
                  <WedoraButton variant="primary" className="w-full">
                    Complete My Profile
                  </WedoraButton>
                </Link>
                <Link href={`/guest/events/${eventId}`}>
                  <WedoraButton variant="outline" className="w-full">
                    Turn On Wedora Connect
                  </WedoraButton>
                </Link>
              </div>
            </WedoraCard>
          ) : (
            <ErrorState
              message={error instanceof ApiClientError ? error.message : 'Unable to load discovery'}
              onRetry={() => void refetch()}
            />
          )
        ) : !activeCard ? (
          <EmptyState
            title="You've Seen Everyone For Now"
            description="Check back as more wedding guests join, or adjust your discovery preferences."
            action={
              <div className="flex gap-2">
                <Link href={`/guest/events/${eventId}/profile`}>
                  <WedoraButton variant="outline">Adjust Preferences</WedoraButton>
                </Link>
                <WedoraButton variant="primary" onClick={() => void refetch()}>
                  Refresh
                </WedoraButton>
              </div>
            }
          />
        ) : (
          <AnimatePresence mode="wait">
            <motion.div
              key={activeCard.eventGuestId}
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: -12 }}
              transition={{ duration: 0.25 }}
            >
              <WedoraCard highlighted className="space-y-4 overflow-hidden">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="inline-flex items-center gap-1.5 rounded-full bg-subtle px-2.5 py-0.5 text-[11px] font-medium text-gold">
                      <span>{activeCard.guestSide} SIDE</span>
                    </div>
                    <h2 className="mt-1 font-serif text-3xl font-semibold text-ink">
                      {activeCard.displayName}
                      {activeCard.age !== null ? `, ${activeCard.age}` : ''}
                    </h2>
                  </div>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      title="Report Guest"
                      onClick={() =>
                        setSafetyModal({
                          mode: 'REPORT',
                          targetEventGuestId: activeCard.eventGuestId,
                          targetName: activeCard.displayName,
                        })
                      }
                      className="rounded-full border border-border-subtle p-2 text-ink-muted hover:text-secondary cursor-pointer"
                    >
                      <Flag className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      title="Block Guest"
                      onClick={() =>
                        setSafetyModal({
                          mode: 'BLOCK',
                          targetEventGuestId: activeCard.eventGuestId,
                          targetName: activeCard.displayName,
                        })
                      }
                      className="rounded-full border border-border-subtle p-2 text-ink-muted hover:text-secondary cursor-pointer"
                    >
                      <ShieldBan className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {activeCard.photos[0] ? (
                  <ProtectedPhoto
                    eventId={eventId}
                    photo={activeCard.photos[0]}
                    className="aspect-[4/3] w-full border border-border-subtle bg-subtle"
                    rounded="rounded-2xl"
                    watermark={principal?.email ?? undefined}
                  />
                ) : (
                  <div className="flex aspect-[4/2] items-center justify-center rounded-2xl border border-border-gold/40 bg-subtle">
                    <Sparkles className="h-10 w-10 text-gold opacity-70" />
                  </div>
                )}

                <div className="flex flex-wrap gap-3 text-xs text-ink-secondary">
                  {activeCard.city && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-gold" />
                      {activeCard.city}
                    </span>
                  )}
                  {activeCard.occupation && (
                    <span className="inline-flex items-center gap-1">
                      <Briefcase className="h-3.5 w-3.5 text-primary" />
                      {activeCard.occupation}
                    </span>
                  )}
                </div>

                {activeCard.bio && (
                  <p className="text-sm leading-relaxed text-ink-secondary">{activeCard.bio}</p>
                )}

                {activeCard.interests.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {activeCard.interests.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full border border-border-subtle bg-surface-tinted px-2.5 py-1 text-[11px] font-medium text-ink"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3 pt-2">
                  <WedoraButton
                    variant="outline"
                    className="h-12"
                    disabled={swipeMutation.isPending}
                    onClick={() => void handleSwipe('SKIP')}
                  >
                    <X className="h-5 w-5 text-ink-muted" />
                    <span>Skip</span>
                  </WedoraButton>
                  <WedoraButton
                    variant="secondary"
                    className="relative h-12 overflow-visible"
                    disabled={swipeMutation.isPending}
                    onClick={() => void handleSwipe('LIKE')}
                  >
                    {likeBurst > 0 ? <CelebrationBurst key={likeBurst} kind="hearts" count={14} /> : null}
                    <Heart className="h-5 w-5" />
                    <span>Like</span>
                  </WedoraButton>
                </div>
              </WedoraCard>
            </motion.div>
          </AnimatePresence>
        )}
      </div>

      <Modal
        open={newMatch !== null}
        onCancel={() => setNewMatch(null)}
        footer={null}
        centered
      >
        {newMatch && (
          <div className="relative space-y-4 py-2 text-center">
            <div className="relative mx-auto h-44 w-56">
              <div className="absolute inset-4 rounded-full bg-[radial-gradient(circle,rgba(244,190,60,0.35),transparent_70%)] blur-xl" />
              <WeddingCouple animated className="wedora-pop-in relative h-full w-full" />
              <CelebrationBurst key={newMatch.conversationId} kind="confetti" count={28} />
            </div>
            <h2 className="wedora-pop-in font-serif text-4xl font-semibold text-gold-sheen" style={{ animationDelay: '0.15s' }}>
              It&apos;s a Match!
            </h2>
            <p className="text-sm text-ink-secondary">
              You and <span className="font-semibold text-ink">{newMatch.partner.displayName}</span>{' '}
              liked each other at this wedding.
            </p>
            <div className="flex flex-col gap-2 pt-2">
              <Link
                href={`/guest/events/${eventId}/chat?conversationId=${newMatch.conversationId}`}
              >
                <WedoraButton variant="secondary" className="w-full h-11">
                  <MessageCircleHeart className="h-4 w-4" />
                  <span>Send First Message</span>
                </WedoraButton>
              </Link>
              <WedoraButton variant="outline" className="w-full" onClick={() => setNewMatch(null)}>
                Keep Discovering
              </WedoraButton>
            </div>
          </div>
        )}
      </Modal>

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
