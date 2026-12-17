'use client';

import { App } from 'antd';
import { ArrowLeft, Check, CheckCheck, Flag, MessageCircleHeart, SendHorizontal, ShieldBan } from 'lucide-react';
import Link from 'next/link';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { Fragment, Suspense, useEffect, useRef, useState } from 'react';
import type { ChatConversationItem, ChatMessageItem } from '@wedora/shared-types';
import { ConnectTabs } from '@/components/guest/connect-tabs';
import { GuestShell } from '@/components/guest/guest-shell';
import { GuestOtpCard } from '@/components/guest/guest-otp-card';
import { SafetyActionModal } from '@/components/guest/safety-action-modal';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/state-feedback';
import { WedoraButton } from '@/components/ui/wedora-button';
import { useCurrentPrincipal } from '@/hooks/use-auth';
import { useChatSocket } from '@/hooks/use-chat-socket';
import { useConversationMessages, useEventConversations, useSendChatMessage } from '@/hooks/use-connect';
import { ApiClientError } from '@/services/api-client';

// ---- time helpers (WhatsApp style) ----------------------------------------------------------

function startOfDay(d: Date): number {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

function timeOnly(iso: string): string {
  return new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit' }).format(new Date(iso));
}

function dayLabel(iso: string): string {
  const d = new Date(iso);
  const days = Math.round((startOfDay(new Date()) - startOfDay(d)) / 86_400_000);
  if (days === 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 7) return new Intl.DateTimeFormat('en-IN', { weekday: 'long' }).format(d);
  return new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }).format(d);
}

/** List timestamp: time today, "Yesterday", weekday, or date. */
function listStamp(iso: string | null): string {
  if (!iso) return '';
  const label = dayLabel(iso);
  return label === 'Today' ? timeOnly(iso) : label;
}

// ---- pieces ---------------------------------------------------------------------------------

function Avatar({ name, photo, size = 'md' }: { name: string; photo?: string; size?: 'md' | 'sm' }) {
  const box = size === 'md' ? 'h-12 w-12 text-lg' : 'h-10 w-10 text-base';
  if (photo) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={photo} alt="" className={`${box} shrink-0 rounded-full object-cover`} />;
  }
  return (
    <span
      aria-hidden
      className={`${box} inline-flex shrink-0 items-center justify-center rounded-full bg-secondary/15 font-semibold text-secondary`}
    >
      {name.trim().charAt(0).toUpperCase() || '?'}
    </span>
  );
}

function ChatList({
  conversations,
  onOpen,
}: {
  conversations: ChatConversationItem[];
  onOpen: (id: string) => void;
}) {
  const sorted = [...conversations].sort(
    (a, b) => new Date(b.lastMessageAt ?? 0).getTime() - new Date(a.lastMessageAt ?? 0).getTime(),
  );
  return (
    <ul className="divide-y divide-border-subtle overflow-hidden rounded-2xl border border-border-subtle bg-surface">
      {sorted.map((conv) => (
        <li key={conv.conversationId}>
          <button
            type="button"
            onClick={() => onOpen(conv.conversationId)}
            className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-subtle cursor-pointer"
          >
            <Avatar name={conv.partner.displayName} photo={conv.partner.photos[0]} />
            <span className="min-w-0 flex-1">
              <span className="flex items-baseline justify-between gap-2">
                <span className="truncate text-base font-semibold text-ink">{conv.partner.displayName}</span>
                <span className="shrink-0 text-xs text-ink-muted">{listStamp(conv.lastMessageAt)}</span>
              </span>
              <span className="block truncate text-sm text-ink-secondary">
                {conv.lastMessagePreview ?? 'You matched! Say hello 👋'}
              </span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

function Bubble({ msg }: { msg: ChatMessageItem }) {
  const mine = msg.isMine;
  return (
    <div className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
      <div
        className={`relative max-w-[80%] rounded-lg px-2.5 pb-1.5 pt-1.5 text-[15px] leading-snug shadow-sm ${
          mine
            ? 'rounded-tr-none bg-[#d9fdd3] text-[#111b21] dark:bg-[#005c4b] dark:text-[#e9edef]'
            : 'rounded-tl-none bg-white text-[#111b21] dark:bg-[#202c33] dark:text-[#e9edef]'
        }`}
      >
        <span className="whitespace-pre-wrap break-words">{msg.body}</span>
        {/* spacer so the time never overlaps the last line, like WhatsApp */}
        <span className="inline-block w-16" aria-hidden />
        <span className="absolute bottom-1 right-2 inline-flex items-center gap-0.5 text-[11px] text-[#667781] dark:text-[#8696a0]">
          {timeOnly(msg.createdAt)}
          {mine &&
            (msg.readAt ? (
              <CheckCheck className="h-4 w-4 text-[#53bdeb]" aria-label="Read" />
            ) : (
              <Check className="h-4 w-4" aria-label="Sent" />
            ))}
        </span>
      </div>
    </div>
  );
}

function ConversationView({
  eventId,
  conversation,
  onBack,
}: {
  eventId: string;
  conversation: ChatConversationItem;
  onBack: () => void;
}) {
  const { message } = App.useApp();
  const convId = conversation.conversationId;
  const [draft, setDraft] = useState('');
  const [safetyModal, setSafetyModal] = useState<'BLOCK' | 'REPORT' | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);

  useChatSocket(eventId, convId);
  const { data: messagesData, isLoading } = useConversationMessages(eventId, convId, true);
  const sendMutation = useSendChatMessage(eventId, convId);

  const items = [...(messagesData?.items ?? [])].sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
  );

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [items.length]);

  // Grow the input with its text, up to ~5 lines
  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
  }, [draft]);

  const send = async () => {
    const trimmed = draft.trim();
    if (!trimmed) return;
    try {
      setDraft('');
      await sendMutation.mutateAsync({ body: trimmed });
    } catch (err) {
      setDraft(trimmed);
      message.error(err instanceof ApiClientError ? err.message : 'Unable to send message');
    }
  };

  const partner = conversation.partner;

  return (
    <div className="fixed inset-0 z-50 flex justify-center bg-black/40">
      <div className="flex h-[100dvh] w-full max-w-lg flex-col bg-[#efeae2] dark:bg-[#0b141a]">
        {/* Header */}
        <header className="flex items-center gap-2 bg-[image:var(--brand-gradient)] px-2 py-2 text-white shadow">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to chats"
            className="rounded-full p-2 hover:bg-white/15 cursor-pointer"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <Avatar name={partner.displayName} photo={partner.photos[0]} size="sm" />
          <div className="min-w-0 flex-1">
            <div className="truncate text-base font-semibold">
              {partner.displayName}
              {partner.age !== null ? `, ${partner.age}` : ''}
            </div>
            <div className="truncate text-xs text-white/80">Your number and email stay private</div>
          </div>
          <button
            type="button"
            title="Report"
            aria-label="Report"
            onClick={() => setSafetyModal('REPORT')}
            className="rounded-full p-2 hover:bg-white/15 cursor-pointer"
          >
            <Flag className="h-5 w-5" />
          </button>
          <button
            type="button"
            title="Block"
            aria-label="Block"
            onClick={() => setSafetyModal('BLOCK')}
            className="rounded-full p-2 hover:bg-white/15 cursor-pointer"
          >
            <ShieldBan className="h-5 w-5" />
          </button>
        </header>

        {/* Messages */}
        <div className="flex-1 space-y-1.5 overflow-y-auto px-3 py-3">
          {isLoading ? (
            <LoadingState label="Loading messages..." />
          ) : items.length === 0 ? (
            <div className="mx-auto mt-6 max-w-xs rounded-lg bg-[#fff3c4] px-3 py-2 text-center text-xs text-[#54656f] shadow-sm dark:bg-[#182229] dark:text-[#ffd279]">
              You matched with {partner.displayName}! Say hello 👋
            </div>
          ) : (
            items.map((msg, i) => {
              const label = dayLabel(msg.createdAt);
              const showDay = i === 0 || dayLabel(items[i - 1]!.createdAt) !== label;
              return (
                <Fragment key={msg.id}>
                  {showDay && (
                    <div className="flex justify-center py-2">
                      <span className="rounded-lg bg-white/90 px-3 py-1 text-xs font-medium text-[#54656f] shadow-sm dark:bg-[#182229] dark:text-[#8696a0]">
                        {label}
                      </span>
                    </div>
                  )}
                  <Bubble msg={msg} />
                </Fragment>
              );
            })
          )}
          <div ref={bottomRef} />
        </div>

        {/* Composer */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void send();
          }}
          className="flex items-end gap-2 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-1"
        >
          <textarea
            ref={inputRef}
            rows={1}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                void send();
              }
            }}
            placeholder="Message"
            maxLength={2000}
            className="max-h-[120px] min-h-[44px] flex-1 resize-none rounded-3xl bg-white px-4 py-2.5 text-[15px] text-[#111b21] shadow-sm outline-none placeholder:text-[#8696a0] dark:bg-[#202c33] dark:text-[#e9edef]"
          />
          <button
            type="submit"
            aria-label="Send"
            disabled={sendMutation.isPending || !draft.trim()}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[image:var(--brand-gradient)] text-white shadow disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
          >
            <SendHorizontal className="h-5 w-5" />
          </button>
        </form>
      </div>

      {safetyModal && (
        <SafetyActionModal
          open
          mode={safetyModal}
          eventId={eventId}
          targetName={partner.displayName}
          targetEventGuestId={partner.eventGuestId}
          onClose={() => setSafetyModal(null)}
        />
      )}
    </div>
  );
}

// ---- page -----------------------------------------------------------------------------------

function GuestChatContent() {
  const params = useParams<{ eventId: string }>();
  const eventId = params.eventId;
  const router = useRouter();
  const searchParams = useSearchParams();
  const selectedConvId = searchParams.get('conversationId');

  const { data: principal, isLoading: authLoading } = useCurrentPrincipal();
  const {
    data: conversations,
    isLoading,
    isError,
    error,
    refetch,
  } = useEventConversations(eventId, Boolean(principal));

  const active = conversations?.find((c) => c.conversationId === selectedConvId) ?? null;
  const basePath = `/guest/events/${eventId}/chat`;

  return (
    <GuestShell>
      <div className="space-y-4">
        <ConnectTabs eventId={eventId} />

        {authLoading ? (
          <LoadingState label="Checking your sign-in..." />
        ) : !principal ? (
          <GuestOtpCard purpose="LOGIN" />
        ) : isLoading ? (
          <LoadingState label="Loading chats..." />
        ) : isError ? (
          <ErrorState
            message={error instanceof ApiClientError ? error.message : 'Unable to load chats'}
            onRetry={() => void refetch()}
          />
        ) : !conversations || conversations.length === 0 ? (
          <EmptyState
            title="No Chats Yet"
            description="When you and another guest both like each other, you can chat here."
            action={
              <Link href={`/guest/events/${eventId}/discover`}>
                <WedoraButton variant="secondary">
                  <MessageCircleHeart className="h-4 w-4" />
                  <span>Meet Guests</span>
                </WedoraButton>
              </Link>
            }
          />
        ) : (
          <ChatList
            conversations={conversations}
            onOpen={(id) => router.push(`${basePath}?conversationId=${encodeURIComponent(id)}`)}
          />
        )}
      </div>

      {active && (
        <ConversationView
          key={active.conversationId}
          eventId={eventId}
          conversation={active}
          onBack={() => router.replace(basePath)}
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
