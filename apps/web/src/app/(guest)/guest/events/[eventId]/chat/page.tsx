'use client';

import { App } from 'antd';
import {
  ArrowLeft,
  CheckCheck,
  Flag,
  MessageCircleHeart,
  Send,
  ShieldBan,
} from 'lucide-react';
import Link from 'next/link';
import { useParams, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useRef, useState } from 'react';
import { GuestShell } from '@/components/guest/guest-shell';
import { MobileOtpCard } from '@/components/guest/mobile-otp-card';
import { SafetyActionModal } from '@/components/guest/safety-action-modal';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/state-feedback';
import { WedoraButton } from '@/components/ui/wedora-button';
import { WedoraCard } from '@/components/ui/wedora-card';
import { useCurrentPrincipal } from '@/hooks/use-auth';
import { useChatSocket } from '@/hooks/use-chat-socket';
import {
  useConversationMessages,
  useEventConversations,
  useSendChatMessage,
} from '@/hooks/use-connect';
import { formatDateTime } from '@/lib/format';
import { ApiClientError } from '@/services/api-client';

function GuestChatContent() {
  const params = useParams<{ eventId: string }>();
  const searchParams = useSearchParams();
  const eventId = params.eventId;
  const { message } = App.useApp();

  const initialConvId = searchParams.get('conversationId');
  const [selectedConvId, setSelectedConvId] = useState<string | null>(initialConvId);
  const [draft, setDraft] = useState('');
  const [safetyModal, setSafetyModal] = useState<{
    mode: 'BLOCK' | 'REPORT';
    targetEventGuestId: string;
    targetName: string;
  } | null>(null);

  const bottomRef = useRef<HTMLDivElement | null>(null);

  const { data: principal, isLoading: authLoading } = useCurrentPrincipal();
  const {
    data: conversations,
    isLoading: convLoading,
    isError: convError,
    error: convErrObj,
    refetch: refetchConvs,
  } = useEventConversations(eventId, Boolean(principal));

  const activeConversation =
    conversations?.find((c) => c.conversationId === selectedConvId) ??
    conversations?.[0] ??
    null;

  const activeConvId = activeConversation?.conversationId ?? null;

  useChatSocket(eventId, activeConvId);

  const { data: messagesData, isLoading: msgsLoading } = useConversationMessages(
    eventId,
    activeConvId,
    Boolean(principal && activeConvId),
  );

  const sendMutation = useSendChatMessage(eventId, activeConvId ?? '');

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messagesData?.items.length]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed || !activeConvId) return;
    try {
      setDraft('');
      await sendMutation.mutateAsync({ body: trimmed });
    } catch (err) {
      setDraft(trimmed);
      message.error(err instanceof ApiClientError ? err.message : 'Unable to send message');
    }
  };

  return (
    <GuestShell>
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-widest text-gold">
              Private Encrypted Transport
            </p>
            <h1 className="font-serif text-3xl font-semibold text-ink">Match Chat</h1>
          </div>
          <Link href={`/guest/events/${eventId}/matches`}>
            <WedoraButton variant="outline" className="h-9 px-3 text-xs">
              <ArrowLeft className="h-3.5 w-3.5" /> Matches
            </WedoraButton>
          </Link>
        </div>

        {authLoading ? (
          <LoadingState label="Checking your guest pass..." />
        ) : !principal ? (
          <MobileOtpCard purpose="LOGIN" />
        ) : convLoading ? (
          <LoadingState label="Loading conversations..." />
        ) : convError ? (
          <ErrorState
            message={
              convErrObj instanceof ApiClientError
                ? convErrObj.message
                : 'Unable to load conversations'
            }
            onRetry={() => void refetchConvs()}
          />
        ) : !conversations || conversations.length === 0 ? (
          <EmptyState
            title="No Active Conversations"
            description="Once you match with a guest at this wedding, your private 1:1 chat opens here."
            action={
              <Link href={`/guest/events/${eventId}/discover`}>
                <WedoraButton variant="secondary">
                  <MessageCircleHeart className="h-4 w-4" />
                  <span>Discover Guests</span>
                </WedoraButton>
              </Link>
            }
          />
        ) : (
          <div className="space-y-4">
            {/* Horizontal conversation pills */}
            <div className="flex gap-2 overflow-x-auto pb-1">
              {conversations.map((conv) => {
                const selected = conv.conversationId === activeConvId;
                return (
                  <button
                    key={conv.conversationId}
                    type="button"
                    onClick={() => setSelectedConvId(conv.conversationId)}
                    className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-all cursor-pointer ${
                      selected
                        ? 'border-border-gold bg-primary text-white'
                        : 'border-border-subtle bg-surface text-ink-secondary'
                    }`}
                  >
                    {conv.partner.displayName}
                  </button>
                );
              })}
            </div>

            {activeConversation && (
              <WedoraCard highlighted className="flex flex-col p-0 overflow-hidden">
                {/* Chat Partner Header */}
                <div className="flex items-center justify-between border-b border-border-subtle bg-subtle px-4 py-3">
                  <div>
                    <h2 className="font-serif text-xl font-semibold text-ink">
                      {activeConversation.partner.displayName}
                      {activeConversation.partner.age !== null
                        ? `, ${activeConversation.partner.age}`
                        : ''}
                    </h2>
                    <p className="text-[11px] text-ink-muted">
                      Private match chat · Phone numbers never shared
                    </p>
                  </div>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      title="Report"
                      onClick={() =>
                        setSafetyModal({
                          mode: 'REPORT',
                          targetEventGuestId: activeConversation.partner.eventGuestId,
                          targetName: activeConversation.partner.displayName,
                        })
                      }
                      className="rounded-full border border-border-subtle bg-surface p-2 text-ink-muted hover:text-secondary cursor-pointer"
                    >
                      <Flag className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      title="Block"
                      onClick={() =>
                        setSafetyModal({
                          mode: 'BLOCK',
                          targetEventGuestId: activeConversation.partner.eventGuestId,
                          targetName: activeConversation.partner.displayName,
                        })
                      }
                      className="rounded-full border border-border-subtle bg-surface p-2 text-ink-muted hover:text-secondary cursor-pointer"
                    >
                      <ShieldBan className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Message History */}
                <div className="h-80 overflow-y-auto space-y-2.5 p-4 bg-surface-tinted">
                  {msgsLoading ? (
                    <LoadingState label="Loading messages..." />
                  ) : !messagesData || messagesData.items.length === 0 ? (
                    <div className="flex h-full items-center justify-center text-center text-xs text-ink-muted">
                      Say hello to {activeConversation.partner.displayName} to break the ice!
                    </div>
                  ) : (
                    messagesData.items.map((msg) => (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${msg.isMine ? 'items-end' : 'items-start'}`}
                      >
                        <div
                          className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                            msg.isMine
                              ? 'bg-secondary text-white rounded-br-sm'
                              : 'border border-border-subtle bg-surface text-ink rounded-bl-sm'
                          }`}
                        >
                          {msg.body}
                        </div>
                        <span className="mt-1 inline-flex items-center gap-1 text-[10px] text-ink-muted">
                          {formatDateTime(msg.createdAt)}
                          {msg.isMine && msg.readAt && (
                            <CheckCheck className="h-3 w-3 text-gold" />
                          )}
                        </span>
                      </div>
                    ))
                  )}
                  <div ref={bottomRef} />
                </div>

                {/* Composer */}
                <form
                  onSubmit={(e) => void handleSend(e)}
                  className="flex items-center gap-2 border-t border-border-subtle bg-surface p-3"
                >
                  <input
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder="Write a message..."
                    maxLength={2000}
                    className="h-10 flex-1 rounded-xl border border-border-subtle bg-surface-tinted px-3.5 text-sm text-ink outline-none focus:border-border-gold"
                  />
                  <WedoraButton
                    type="submit"
                    variant="primary"
                    className="h-10 px-4"
                    disabled={sendMutation.isPending || !draft.trim()}
                  >
                    <Send className="h-4 w-4" />
                  </WedoraButton>
                </form>
              </WedoraCard>
            )}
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

export default function GuestChatPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-canvas" />}>
      <GuestChatContent />
    </Suspense>
  );
}
