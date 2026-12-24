'use client';

import { Flame, HeartHandshake, MessageCircleHeart, ShieldCheck, Sparkles } from 'lucide-react';
import Link from 'next/link';
import { WeddingCouple } from '@/components/brand/illustrations';
import { AmbientParticles } from '@/components/brand/worlds';

interface ConnectHeroProps {
  eventId: string;
  optedIn: boolean;
  needsAgeCheck: boolean;
  ageConfirmed: boolean;
  onAgeConfirmed: (v: boolean) => void;
  onTurnOn: () => void;
  pending: boolean;
}

/** The main showcase on a guest's wedding home: Wedora Connect, with sign-up built in. */
export function ConnectHero({ eventId, optedIn, needsAgeCheck, ageConfirmed, onAgeConfirmed, onTurnOn, pending }: ConnectHeroProps) {
  return (
    <section className="relative overflow-hidden rounded-3xl bg-[image:var(--brand-gradient)] text-white shadow-[var(--shadow-gold)]">
      <AmbientParticles world="connect" count={10} className="opacity-70 [&_span]:!text-white/70" />
      <div className="relative min-h-[13.5rem] px-5 pt-5">
        <WeddingCouple animated className="absolute -right-4 bottom-0 h-36 w-44 drop-shadow-lg" />
        <div className="relative max-w-[64%] space-y-2 pb-5">
          <p className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-widest backdrop-blur">
            <Sparkles className="h-3.5 w-3.5" /> Connect
          </p>
          <h2 className="font-serif text-[1.55rem] font-semibold leading-tight">
            {optedIn ? 'Someone special could be here' : 'Meet someone special at this wedding'}
          </h2>
          <p className="text-sm text-white/85">
            {optedIn
              ? 'See single guests who also said yes. Like them, and chat when it’s mutual.'
              : 'Private, 18+ and only for this wedding. You choose who sees you.'}
          </p>
        </div>
      </div>
      <div className="relative space-y-3 rounded-t-3xl bg-surface p-4 text-ink">
        {optedIn ? (
          <>
            <Link
              href={`/guest/events/${eventId}/discover`}
              className="wedora-glow-pulse flex h-12 items-center justify-center gap-2 rounded-2xl bg-[image:var(--brand-gradient)] text-base font-semibold text-white"
            >
              <Flame className="h-5 w-5" /> Start discovering
            </Link>
            <div className="grid grid-cols-2 gap-2">
              <Link
                href={`/guest/events/${eventId}/matches`}
                className="flex h-11 items-center justify-center gap-1.5 rounded-2xl border border-border-gold/60 text-sm font-semibold text-ink hover:bg-subtle"
              >
                <HeartHandshake className="h-4 w-4 text-primary" /> My matches
              </Link>
              <Link
                href={`/guest/events/${eventId}/chat`}
                className="flex h-11 items-center justify-center gap-1.5 rounded-2xl border border-border-gold/60 text-sm font-semibold text-ink hover:bg-subtle"
              >
                <MessageCircleHeart className="h-4 w-4 text-primary" /> Chats
              </Link>
            </div>
          </>
        ) : (
          <>
            {needsAgeCheck && (
              <label className="flex cursor-pointer items-center gap-2 text-sm text-ink">
                <input
                  type="checkbox"
                  checked={ageConfirmed}
                  onChange={(e) => onAgeConfirmed(e.target.checked)}
                  className="h-5 w-5 accent-[var(--brand-primary)]"
                />
                <span>I am 18 or older</span>
              </label>
            )}
            <button
              type="button"
              disabled={pending}
              onClick={onTurnOn}
              className="wedora-glow-pulse flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[image:var(--brand-gradient)] text-base font-semibold text-white disabled:opacity-60"
            >
              <ShieldCheck className="h-5 w-5" /> Turn on Wedora Connect
            </button>
            <p className="text-center text-xs text-ink-muted">Only guests who also turn it on can see you. Turn it off anytime.</p>
          </>
        )}
      </div>
    </section>
  );
}
