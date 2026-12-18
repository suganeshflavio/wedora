'use client';

import { App } from 'antd';
import {
  ArrowLeft,
  Briefcase,
  Check,
  CheckCheck,
  ChevronRight,
  Flag,
  MapPin,
  MessageCircleHeart,
  SendHorizontal,
  ShieldBan,
  ShieldCheck,
  Trash2,
  Users,
} from 'lucide-react';
import Link from 'next/link';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { Fragment, Suspense, useEffect, useRef, useState } from 'react';
import type { BlockedGuestItem, ChatConversationItem, ChatMessageItem, GuestSide } from '@wedora/shared-types';
import { ConnectTabs } from '@/components/guest/connect-tabs';
import { GuestShell } from '@/components/guest/guest-shell';
import { GuestOtpCard } from '@/components/guest/guest-otp-card';
import { SafetyActionModal } from '@/components/guest/safety-action-modal';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/state-feedback';
import { WedoraButton } from '@/components/ui/wedora-button';
import { useCurrentPrincipal } from '@/hooks/use-auth';
import { useChatSocket } from '@/hooks/use-chat-socket';
import {
  useBlockedGuests,
  useConversationMessages,
  useEventConversations,
  useSendChatMessage,
  useUnblockGuest,
  useUnmatch,
} from '@/hooks/use-connect';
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

function Avatar({ name, photo, size = 'md' }: { name: string; photo?: string; size?: 'lg' | 'md' | 'sm' }) {
  const box = size === 'lg' ? 'h-28 w-28 text-4xl' : size === 'md' ? 'h-12 w-12 text-lg' : 'h-10 w-10 text-base';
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
        className={`relative max-w-[80%] rounded-2xl px-3 pb-1.5 pt-2 text-[15px] leading-snug shadow-sm ${
          mine
            ? 'rounded-tr-sm bg-[image:var(--brand-gradient)] text-white'
            : 'rounded-tl-sm border border-border-subtle bg-surface text-ink'
        }`}
      >
        <span className="whitespace-pre-wrap break-words">{msg.body}</span>
        {/* spacer so the time never overlaps the last line, like WhatsApp */}
        <span className="inline-block w-16" aria-hidden />
        <span
          className={`absolute bottom-1 right-2.5 inline-flex items-center gap-0.5 text-[11px] ${
            mine ? 'text-white/80' : 'text-ink-muted'
          }`}
        >
          {timeOnly(msg.createdAt)}
          {mine &&
            (msg.readAt ? (
              <CheckCheck className="h-4 w-4 text-[var(--brand-gold-light)]" aria-label="Read" />
            ) : (
              <Check className="h-4 w-4" aria-label="Sent" />
            ))}
        </span>
      </div>
    </div>
  );
}

const SIDE_LABELS: Record<GuestSide, string> = {
  BRIDE: "Bride's side",
  GROOM: "Groom's side",
  BOTH: 'Both families',
  FRIENDS: 'Friends',
};

/** WhatsApp-style "contact info": who they are, then Report / Block / Delete chat. */
function ContactInfo({
  eventId,
  conversation,
  onClose,
  onChatGone,
}: {
  eventId: string;
  conversation: ChatConversationItem;
  onClose: () => void;
  onChatGone: () => void;
}) {
  const { message, modal } = App.useApp();
  const partner = conversation.partner;
  const [safetyModal, setSafetyModal] = useState<'BLOCK' | 'REPORT' | null>(null);
  const unmatchMutation = useUnmatch(eventId);

  const confirmDelete = () => {
    modal.confirm({
      title: `Delete chat with ${partner.displayName}?`,
      content: 'This removes the match and the whole chat for both of you. It cannot be undone.',
      okText: 'Delete Chat',
      okButtonProps: { danger: true },
      cancelText: 'Cancel',
      onOk: async () => {
        try {
          await unmatchMutation.mutateAsync(conversation.matchId);
          message.success('Chat deleted');
          onChatGone();
        } catch (err) {
          message.error(err instanceof ApiClientError ? err.message : 'Unable to delete chat');
        }
      },
    });
  };

  const details = [partner.occupation, partner.city].filter(Boolean).join(' · ');
  const actions = [
    { key: 'report', icon: Flag, label: `Report ${partner.displayName}`, danger: false, onClick: () => setSafetyModal('REPORT') },
    { key: 'block', icon: ShieldBan, label: `Block ${partner.displayName}`, danger: true, onClick: () => setSafetyModal('BLOCK') },
    { key: 'delete', icon: Trash2, label: 'Delete Chat', danger: true, onClick: confirmDelete },
  ];

  return (
    <div className="absolute inset-0 z-10 flex flex-col bg-canvas">
      <header className="flex items-center gap-2 bg-[image:var(--brand-gradient)] px-2 py-3 text-white shadow">
        <button type="button" onClick={onClose} aria-label="Back to chat" className="rounded-full p-2 hover:bg-white/15 cursor-pointer">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <span className="text-base font-semibold">Profile</span>
      </header>

      <div className="flex-1 space-y-3 overflow-y-auto pb-6">
        <section className="flex flex-col items-center gap-2 bg-surface px-4 py-6 text-center">
          <Avatar name={partner.displayName} photo={partner.photos[0]} size="lg" />
          <h2 className="font-serif text-2xl font-semibold text-ink">
            {partner.displayName}
            {partner.age !== null ? `, ${partner.age}` : ''}
          </h2>
          {details && (
            <p className="inline-flex items-center gap-1.5 text-sm text-ink-secondary">
              {partner.occupation ? <Briefcase className="h-4 w-4 text-gold" /> : <MapPin className="h-4 w-4 text-gold" />}
              {details}
            </p>
          )}
          <p className="inline-flex items-center gap-1.5 text-sm text-ink-secondary">
            <Users className="h-4 w-4 text-gold" />
            {SIDE_LABELS[partner.guestSide] ?? partner.guestSide}
          </p>
        </section>

        {(partner.bio || partner.interests.length > 0) && (
          <section className="space-y-3 bg-surface px-4 py-4">
            {partner.bio && (
              <div>
                <p className="text-xs font-medium text-ink-muted">About</p>
                <p className="mt-1 text-sm text-ink">{partner.bio}</p>
              </div>
            )}
            {partner.interests.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {partner.interests.map((interest) => (
                  <span key={interest} className="rounded-full bg-subtle px-3 py-1 text-xs font-medium text-ink-secondary">
                    {interest}
                  </span>
                ))}
              </div>
            )}
          </section>
        )}

        <section className="flex items-start gap-2 bg-surface px-4 py-3 text-xs text-ink-secondary">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
          <span>Your phone number and email are never shown to {partner.displayName}.</span>
        </section>

        <ul className="divide-y divide-border-subtle bg-surface">
          {actions.map(({ key, icon: Icon, label, danger, onClick }) => (
            <li key={key}>
              <button
                type="button"
                onClick={onClick}
                className={`flex w-full items-center gap-4 px-4 py-4 text-left text-[15px] font-medium hover:bg-subtle cursor-pointer ${
                  danger ? 'text-primary' : 'text-ink'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span className="flex-1">{label}</span>
                <ChevronRight className="h-4 w-4 text-ink-muted" />
              </button>
            </li>
          ))}
        </ul>
      </div>

      {safetyModal && (
        <SafetyActionModal
          open
          mode={safetyModal}
          eventId={eventId}
          targetName={partner.displayName}
          targetEventGuestId={partner.eventGuestId}
          onClose={() => setSafetyModal(null)}
          onSuccess={safetyModal === 'BLOCK' ? onChatGone : undefined}
        />
      )}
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
  const [showInfo, setShowInfo] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);

  useChatSocket(eventId, convId);
  const { data: messagesData, isLoading } = useConversationMessages(eventId, convId, !showInfo);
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
      <div className="relative flex h-[100dvh] w-full max-w-lg flex-col bg-subtle">
        {/* Header: tap the person to open their profile */}
        <header className="flex items-center gap-1 bg-[image:var(--brand-gradient)] px-2 py-2 text-white shadow">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to chats"
            className="rounded-full p-2 hover:bg-white/15 cursor-pointer"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => setShowInfo(true)}
            className="flex min-w-0 flex-1 items-center gap-2.5 rounded-xl px-1 py-1 text-left hover:bg-white/10 cursor-pointer"
          >
            <Avatar name={partner.displayName} photo={partner.photos[0]} size="sm" />
            <span className="min-w-0">
              <span className="block truncate text-base font-semibold">
                {partner.displayName}
                {partner.age !== null ? `, ${partner.age}` : ''}
              </span>
              <span className="block truncate text-xs text-white/80">Tap here for profile</span>
            </span>
          </button>
        </header>

        {/* Messages */}
        <div className="flex-1 space-y-1.5 overflow-y-auto px-3 py-3">
          {isLoading ? (
            <LoadingState label="Loading messages..." />
          ) : items.length === 0 ? (
            <div className="mx-auto mt-6 max-w-xs rounded-xl border border-border-gold/60 bg-surface px-3 py-2 text-center text-xs text-ink-secondary shadow-sm">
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
                      <span className="rounded-full border border-border-subtle bg-surface px-3 py-1 text-xs font-medium text-ink-muted shadow-sm">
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
          className="flex items-end gap-2 border-t border-border-subtle bg-surface-tinted px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2"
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
            className="max-h-[120px] min-h-[44px] flex-1 resize-none rounded-3xl border border-border-subtle bg-surface px-4 py-2.5 text-[15px] text-ink outline-none placeholder:text-ink-muted focus:border-border-gold"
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

        {showInfo && (
          <ContactInfo
            eventId={eventId}
            conversation={conversation}
            onClose={() => setShowInfo(false)}
            onChatGone={onBack}
          />
        )}
      </div>
    </div>
  );
}

/** People you blocked at this wedding, each with an Unblock button. */
function BlockedList({ eventId, blocked }: { eventId: string; blocked: BlockedGuestItem[] }) {
  const { message } = App.useApp();
  const unblockMutation = useUnblockGuest(eventId);

  const unblock = async (guest: BlockedGuestItem) => {
    try {
      const result = await unblockMutation.mutateAsync(guest.eventGuestId);
      message.success(
        result.conversationId
          ? `${guest.displayName} unblocked. Your chat is back.`
          : `${guest.displayName} unblocked`,
      );
    } catch (err) {
      message.error(err instanceof ApiClientError ? err.message : 'Unable to unblock');
    }
  };

  return (
    <section className="space-y-2">
      <h2 className="flex items-center gap-1.5 px-1 text-sm font-semibold text-ink-secondary">
        <ShieldBan className="h-4 w-4" /> Blocked ({blocked.length})
      </h2>
      <ul className="divide-y divide-border-subtle overflow-hidden rounded-2xl border border-border-subtle bg-surface">
        {blocked.map((guest) => (
          <li key={guest.eventGuestId} className="flex items-center gap-3 px-4 py-3">
            <Avatar name={guest.displayName} photo={guest.photos[0]} size="sm" />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[15px] font-semibold text-ink">{guest.displayName}</span>
              <span className="block text-xs text-ink-muted">Blocked {listStamp(guest.blockedAt)}</span>
            </span>
            <WedoraButton
              variant="outline"
              className="h-9 px-4 text-xs"
              disabled={unblockMutation.isPending}
              onClick={() => void unblock(guest)}
            >
              Unblock
            </WedoraButton>
          </li>
        ))}
      </ul>
    </section>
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
  const { data: blocked } = useBlockedGuests(eventId, Boolean(principal));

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
        ) : (
          <>
            {!conversations || conversations.length === 0 ? (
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
            {blocked && blocked.length > 0 && <BlockedList eventId={eventId} blocked={blocked} />}
          </>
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
