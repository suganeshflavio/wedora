'use client';

import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import type { ComponentType, CSSProperties } from 'react';
import {
  BananaLeafFeast,
  BrushMotif,
  CameraMotif,
  CoinMotif,
  DholDrum,
  DholMotif,
  DiyaMotif,
  EnvelopeMotif,
  FilmMotif,
  GiftMotif,
  LadduMotif,
  LeafMotif,
  LipstickMotif,
  Mandap,
  MarigoldMotif,
  MehendiHand,
  MusicNoteMotif,
  VanityMirror,
  WeddingCamera,
} from '@/components/brand/illustrations';
import { useFeatures } from '@/hooks/use-features';

interface Portal {
  href: string;
  title: string;
  hint: string;
  background: string;
  art: ComponentType<{ className?: string; style?: CSSProperties }>;
  artClass: string;
  motifs: ComponentType<{ className?: string; style?: CSSProperties }>[];
  wide?: boolean;
}

/** "Explore this wedding": doorways into the other Wedora worlds. */
export function WorldPortals({ eventId, giftsEnabled }: { eventId: string; giftsEnabled: boolean }) {
  const { showHref } = useFeatures();
  const portals: Portal[] = [
    {
      href: '#schedule',
      title: 'Wedding schedule',
      hint: 'Functions, times & directions',
      background: 'linear-gradient(135deg, #C8102E, #D4920A)',
      art: Mandap,
      artClass: '-bottom-3 -right-6 h-24 w-32',
      motifs: [DiyaMotif, MarigoldMotif],
      wide: true,
    },
    ...(giftsEnabled
      ? [
          {
            href: `/guest/events/${eventId}/contribute`,
            title: 'Send a gift',
            hint: 'Bless the couple by UPI',
            background: 'linear-gradient(135deg, #F8CF5E, #D4920A 55%, #A87508)',
            art: MehendiHand,
            artClass: '-bottom-6 -right-2 h-28 w-16 rotate-12',
            motifs: [EnvelopeMotif, CoinMotif],
          },
          {
            href: `/guest/events/${eventId}/gifts`,
            title: 'Gift wishlist',
            hint: 'What they dream of',
            background: 'linear-gradient(135deg, #7F1D1D, #C8102E)',
            art: GiftMotif,
            artClass: '-bottom-2 -right-2 h-20 w-20 -rotate-12',
            motifs: [GiftMotif, CoinMotif],
          },
        ]
      : []),
    {
      href: '/venues',
      title: 'Halls & venues',
      hint: 'Planning your own? Find the hall',
      background: 'linear-gradient(135deg, #3E0B12, #7F1D1D)',
      art: Mandap,
      artClass: '-bottom-3 -right-6 h-20 w-28',
      motifs: [DiyaMotif, DiyaMotif],
    },
    {
      href: '/photographers',
      title: 'Photographers',
      hint: 'Candid shots & wedding films',
      background: 'linear-gradient(135deg, #3B2A4A, #2A1214 60%, #7F1D1D)',
      art: WeddingCamera,
      artClass: '-bottom-3 -right-5 h-16 w-24 rotate-6',
      motifs: [CameraMotif, FilmMotif],
    },
    {
      href: '/makeup-artists',
      title: 'Makeup artists',
      hint: 'Bridal looks, trials & hairstyling',
      background: 'linear-gradient(135deg, #F48FB1, #C2185B 55%, #7F1D1D)',
      art: VanityMirror,
      artClass: '-bottom-4 -right-2 h-28 w-24',
      motifs: [LipstickMotif, BrushMotif],
    },
    {
      href: '/caterers',
      title: 'Caterers',
      hint: 'Banana leaf feasts & live counters',
      background: 'linear-gradient(135deg, #2F8F46, #1F6B33 60%, #7F1D1D)',
      art: BananaLeafFeast,
      artClass: '-bottom-3 -right-6 h-16 w-28 -rotate-6',
      motifs: [LeafMotif, LadduMotif],
    },
    {
      href: '/dj-music',
      title: 'DJ & music',
      hint: 'Sangeet DJs, dhol & nadaswaram',
      background: 'linear-gradient(135deg, #4C1D95, #6D28D9 60%, #7F1D1D)',
      art: DholDrum,
      artClass: '-bottom-3 -right-5 h-16 w-24 -rotate-6',
      motifs: [MusicNoteMotif, DholMotif],
    },
  ];

  return (
    <section className="space-y-3">
      <div>
        <h2 className="font-serif text-xl font-semibold text-ink">Explore this wedding</h2>
        <p className="text-xs text-ink-muted">Step into each world of the celebration.</p>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {portals.filter((p) => showHref(p.href)).map((p) => {
          const Art = p.art;
          return (
            <Link
              key={p.title}
              href={p.href}
              className={`group relative flex min-h-[124px] flex-col justify-end overflow-hidden rounded-2xl p-4 text-white shadow-[var(--shadow-soft)] transition-transform duration-200 hover:-translate-y-0.5 active:scale-[0.98] ${
                p.wide ? 'col-span-2' : ''
              }`}
              style={{ background: p.background }}
            >
              <Art className={`absolute opacity-90 drop-shadow-md transition-transform duration-500 group-hover:scale-105 ${p.artClass}`} />
              {p.motifs.map((M, i) => (
                <M
                  key={i}
                  className="wedora-particle-twinkle absolute h-5 w-5"
                  style={{ top: `${14 + i * 22}%`, left: `${p.wide ? 52 + i * 14 : 60 + i * 10}%`, '--duration': `${3 + i}s`, '--delay': `-${i}s`, '--particle-opacity': '0.9' } as CSSProperties}
                />
              ))}
              <span className="relative max-w-[70%]">
                <span className="block font-serif text-lg font-semibold leading-tight drop-shadow">{p.title}</span>
                <span className="mt-0.5 flex items-center gap-1 text-xs text-white/85">
                  {p.hint} <ArrowRight className="h-3.5 w-3.5 shrink-0 transition-transform group-hover:translate-x-0.5" />
                </span>
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
