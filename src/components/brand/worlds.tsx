'use client';

/**
 * "Worlds": each module of Wedora has its own ambience: background artwork, drifting motifs
 * and a short doors-opening gate the first time you enter it in a session.
 * Everything is decorative (aria-hidden, pointer-events-none), CSS-animated and switched off
 * when the device asks for reduced motion.
 */
import { Camera, CalendarHeart, Music2, UtensilsCrossed, ClipboardList, Gift, HeartHandshake, Landmark, Sparkles, type LucideIcon } from 'lucide-react';
import { useEffect, useState, type ComponentType, type CSSProperties } from 'react';
import {
  BananaLeafFeast,
  DholDrum,
  DholMotif,
  MusicNoteMotif,
  ShehnaiMotif,
  ChilliMotif,
  LadduMotif,
  LeafMotif,
  Bride,
  BrushMotif,
  CameraMotif,
  ClapperMotif,
  CoinMotif,
  CompactMotif,
  FilmMotif,
  FilmReel,
  LipstickMotif,
  VanityMirror,
  WeddingCamera,
  DiyaMotif,
  Doli,
  EnvelopeMotif,
  GiftMotif,
  HeartMotif,
  Mandap,
  MarigoldMotif,
  MehendiHand,
  PetalMotif,
  SparkleMotif,
  WeddingCouple,
} from '@/components/brand/illustrations';
import { Mandala } from '@/components/brand/ornaments';

export type World = 'home' | 'connect' | 'gifts' | 'venues' | 'planner' | 'schedule' | 'photography' | 'makeup' | 'catering' | 'music' | 'plain';

type Motif = ComponentType<{ className?: string; style?: CSSProperties }>;

interface Theme {
  title: string;
  tagline: string;
  icon: LucideIcon;
  /** CSS gradient for the gate doors. */
  doors: string;
  motifs: { motif: Motif; color?: string }[];
  movement: 'rise' | 'fall' | 'twinkle';
  count: number;
}

export const WORLD_THEMES: Record<Exclude<World, 'plain'>, Theme> = {
  home: {
    title: 'Wedora',
    tagline: 'Connect & dreams',
    icon: HeartHandshake,
    doors: 'linear-gradient(135deg, #E0263F, #7F1D1D)',
    motifs: [{ motif: PetalMotif, color: 'var(--brand-primary)' }, { motif: MarigoldMotif }],
    movement: 'fall',
    count: 9,
  },
  connect: {
    title: 'Wedora Connect',
    tagline: 'Meet someone special at this wedding',
    icon: HeartHandshake,
    doors: 'linear-gradient(135deg, #F0475E, #A00D25 55%, #5B0F1F)',
    motifs: [
      { motif: HeartMotif, color: 'var(--brand-primary)' },
      { motif: HeartMotif, color: '#F48FB1' },
      { motif: PetalMotif, color: '#E0263F' },
    ],
    movement: 'rise',
    count: 12,
  },
  gifts: {
    title: 'Wedora Dreams',
    tagline: 'Bless the couple with a gift',
    icon: Gift,
    doors: 'linear-gradient(135deg, #F8CF5E, #D4920A 50%, #A87508)',
    motifs: [{ motif: EnvelopeMotif }, { motif: GiftMotif }, { motif: CoinMotif }],
    movement: 'fall',
    count: 9,
  },
  venues: {
    title: 'Halls & Venues',
    tagline: 'Find the hall for your big day',
    icon: Landmark,
    doors: 'linear-gradient(135deg, #7F1D1D, #3E0B12)',
    motifs: [{ motif: DiyaMotif }, { motif: SparkleMotif, color: 'var(--brand-gold-light)' }],
    movement: 'twinkle',
    count: 14,
  },
  planner: {
    title: 'Wedding Planner',
    tagline: 'Every ritual, task and rupee in one place',
    icon: ClipboardList,
    doors: 'linear-gradient(135deg, #D4920A, #C8102E)',
    motifs: [{ motif: MarigoldMotif }, { motif: SparkleMotif, color: 'var(--brand-gold)' }],
    movement: 'fall',
    count: 8,
  },
  schedule: {
    title: 'Wedding Schedule',
    tagline: 'Every function, time and place',
    icon: CalendarHeart,
    doors: 'linear-gradient(135deg, #C8102E, #D4920A)',
    motifs: [{ motif: DiyaMotif }, { motif: MarigoldMotif }],
    movement: 'twinkle',
    count: 10,
  },
  photography: {
    title: 'Photography & Films',
    tagline: 'Find the eyes that will tell your story',
    icon: Camera,
    doors: 'linear-gradient(135deg, #3B2A4A, #2A1214 55%, #7F1D1D)',
    motifs: [
      { motif: CameraMotif, color: '#7F1D1D' },
      { motif: FilmMotif, color: '#2A1214' },
      { motif: ClapperMotif, color: 'var(--brand-primary)' },
      { motif: SparkleMotif, color: 'var(--brand-gold-light)' },
    ],
    movement: 'twinkle',
    count: 12,
  },
  makeup: {
    title: 'Makeup Artists',
    tagline: 'Your bridal glow, done by the best',
    icon: Sparkles,
    doors: 'linear-gradient(135deg, #F48FB1, #C2185B 50%, #7F1D1D)',
    motifs: [
      { motif: LipstickMotif, color: 'var(--brand-primary)' },
      { motif: BrushMotif, color: '#C97F8B' },
      { motif: CompactMotif, color: '#E9B7A0' },
      { motif: PetalMotif, color: '#F48FB1' },
    ],
    movement: 'fall',
    count: 10,
  },
  catering: {
    title: 'Catering & Feasts',
    tagline: 'A feast your guests will talk about',
    icon: UtensilsCrossed,
    doors: 'linear-gradient(135deg, #2F8F46, #1F6B33 55%, #7F1D1D)',
    motifs: [
      { motif: LeafMotif, color: '#2F8F46' },
      { motif: LadduMotif, color: '#F59E0B' },
      { motif: ChilliMotif, color: '#B91C1C' },
      { motif: MarigoldMotif },
    ],
    movement: 'fall',
    count: 10,
  },
  music: {
    title: 'DJ & Music',
    tagline: 'Sangeet nights, baraat beats, muhurtham melodies',
    icon: Music2,
    doors: 'linear-gradient(135deg, #4C1D95, #6D28D9 45%, #7F1D1D)',
    motifs: [
      { motif: MusicNoteMotif, color: '#6D28D9' },
      { motif: DholMotif, color: 'var(--brand-primary)' },
      { motif: ShehnaiMotif, color: 'var(--brand-gold)' },
      { motif: MusicNoteMotif, color: '#C2185B' },
    ],
    movement: 'rise',
    count: 12,
  },
};

/** Deterministic 0..1 noise so server and client render the same particles. */
const noise = (i: number, salt: number) => {
  const x = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

export function AmbientParticles({ world, count, className = '' }: { world: Exclude<World, 'plain'>; count?: number; className?: string }) {
  const theme = WORLD_THEMES[world];
  const n = count ?? theme.count;
  return (
    <div aria-hidden className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}>
      {Array.from({ length: n }, (_, i) => {
        const { motif: M, color } = theme.motifs[i % theme.motifs.length];
        const size = 12 + Math.round(noise(i, 1) * 16);
        const left = Math.round(noise(i, 2) * 96);
        const duration = theme.movement === 'twinkle' ? 2.5 + noise(i, 3) * 3 : 14 + noise(i, 3) * 14;
        const delay = -noise(i, 4) * duration;
        const style = {
          left: `${left}%`,
          width: size,
          height: size,
          color,
          '--duration': `${duration.toFixed(1)}s`,
          '--delay': `${delay.toFixed(1)}s`,
          '--sway': `${Math.round((noise(i, 5) - 0.5) * 80)}px`,
          '--spin': `${Math.round((noise(i, 6) - 0.5) * (theme.movement === 'fall' ? 540 : 90))}deg`,
          '--particle-opacity': (0.25 + noise(i, 7) * 0.35).toFixed(2),
          ...(theme.movement === 'rise'
            ? { top: '100%' }
            : theme.movement === 'fall'
              ? { top: `-${size + 4}px` }
              : { top: `${Math.round(noise(i, 8) * 92)}%` }),
        } as CSSProperties;
        return (
          <span key={i} className={`absolute block wedora-particle-${theme.movement}`} style={style}>
            <M className="h-full w-full" />
          </span>
        );
      })}
    </div>
  );
}

/** Faint wedding artwork behind a screen, chosen per world. Fixed to the viewport. */
export function WorldBackdrop({ world }: { world: World }) {
  if (world === 'plain') {
    return (
      <div aria-hidden className="pointer-events-none fixed inset-0 overflow-hidden">
        <Mandala className="wedora-spin-slow absolute -right-32 top-24 h-80 w-80 opacity-[0.06]" />
      </div>
    );
  }
  const art: Record<Exclude<World, 'plain'>, React.ReactNode> = {
    home: (
      <>
        <Bride animated className="absolute -left-10 bottom-16 h-72 w-60 opacity-[0.10] sm:h-96 sm:w-80" />
        <Doli className="absolute -right-8 bottom-24 h-28 w-44 opacity-[0.08]" />
      </>
    ),
    connect: (
      <>
        <WeddingCouple animated className="absolute -right-16 bottom-14 h-72 w-96 opacity-[0.10] sm:h-96 sm:w-[32rem]" />
        <Mandala className="wedora-spin-slow absolute -left-28 top-28 h-64 w-64 opacity-[0.06]" />
      </>
    ),
    gifts: (
      <>
        <MehendiHand className="absolute -left-6 bottom-16 h-72 w-40 -rotate-12 opacity-[0.10]" />
        <Bride className="absolute -right-12 bottom-16 h-64 w-52 opacity-[0.08]" />
      </>
    ),
    venues: (
      <>
        <Mandap className="absolute -right-10 bottom-10 h-64 w-80 opacity-[0.09] sm:h-80 sm:w-96" />
        <Mandala className="wedora-spin-slow absolute -left-32 top-32 h-72 w-72 opacity-[0.05]" />
      </>
    ),
    planner: (
      <>
        <MehendiHand className="absolute -right-4 bottom-10 h-64 w-36 rotate-12 opacity-[0.08]" />
        <Mandala className="wedora-spin-slow absolute -left-28 top-28 h-64 w-64 opacity-[0.06]" />
      </>
    ),
    schedule: (
      <>
        <Mandap className="absolute -right-10 bottom-14 h-56 w-72 opacity-[0.08]" />
      </>
    ),
    photography: (
      <>
        <WeddingCamera className="absolute -right-10 bottom-14 h-56 w-72 rotate-6 opacity-[0.09] sm:h-72 sm:w-96" />
        <FilmReel className="absolute -left-12 top-36 h-44 w-60 opacity-[0.07]" />
      </>
    ),
    catering: (
      <>
        <BananaLeafFeast className="absolute -right-10 bottom-12 h-56 w-80 -rotate-6 opacity-[0.10] sm:h-72 sm:w-[26rem]" />
        <Mandala className="wedora-spin-slow absolute -left-28 top-28 h-64 w-64 opacity-[0.06]" />
      </>
    ),
    music: (
      <>
        <DholDrum className="absolute -right-10 bottom-12 h-56 w-72 -rotate-6 opacity-[0.10] sm:h-72 sm:w-96" />
        <Mandala className="wedora-spin-slow absolute -left-28 top-28 h-64 w-64 opacity-[0.06]" />
      </>
    ),
    makeup: (
      <>
        <VanityMirror className="absolute -right-8 bottom-10 h-72 w-64 opacity-[0.10] sm:h-96 sm:w-80" />
        <Mandala className="wedora-spin-slow absolute -left-28 top-28 h-64 w-64 opacity-[0.06]" />
      </>
    ),
  };
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 overflow-hidden">
      {art[world]}
      <AmbientParticles world={world} />
    </div>
  );
}

const seenKey = (world: World) => `wedora_world_seen_${world}`;

/**
 * Doors-opening gate shown the first time a world is entered in this browser session.
 * Tap anywhere to skip. Skipped entirely for reduced-motion users.
 */
export function WorldGate({ world }: { world: World }) {
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (world === 'plain' || world === 'home') return;
    try {
      if (sessionStorage.getItem(seenKey(world))) return;
      sessionStorage.setItem(seenKey(world), '1');
    } catch {
      return;
    }
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    setShow(true);
    const t = window.setTimeout(() => setShow(false), 1200);
    return () => window.clearTimeout(t);
  }, [world]);

  if (!show || world === 'plain') return null;
  const theme = WORLD_THEMES[world];
  const Icon = theme.icon;
  const door = (side: 'left' | 'right') => (
    <div
      className={`absolute inset-y-0 ${side === 'left' ? 'left-0 wedora-door-left' : 'right-0 wedora-door-right'} w-1/2 overflow-hidden`}
      style={{ background: theme.doors }}
    >
      <Mandala
        className={`absolute top-1/2 h-[70vmin] w-[70vmin] -translate-y-1/2 opacity-25 ${side === 'left' ? '-right-[35vmin]' : '-left-[35vmin]'}`}
      />
      <div className={`absolute inset-y-0 ${side === 'left' ? 'right-0' : 'left-0'} w-1.5 bg-[var(--brand-gold-light)] opacity-70`} />
    </div>
  );
  return (
    <div
      role="presentation"
      onClick={() => setShow(false)}
      className="fixed inset-0 z-[100] cursor-pointer"
    >
      {door('left')}
      {door('right')}
      <div className="wedora-gate-title absolute inset-0 flex flex-col items-center justify-center gap-2 px-6 text-center text-white">
        <span className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-white/60 bg-white/15 backdrop-blur">
          <Icon className="h-8 w-8" />
        </span>
        <p className="font-serif text-3xl font-semibold drop-shadow">{theme.title}</p>
        <p className="text-sm text-white/85">{theme.tagline}</p>
      </div>
    </div>
  );
}

/** Burst of hearts / petals from the centre of its parent. Mount it with a changing key to replay. */
export function CelebrationBurst({ kind = 'hearts', count = 18 }: { kind?: 'hearts' | 'confetti'; count?: number }) {
  const motifs: { motif: Motif; color?: string }[] =
    kind === 'hearts'
      ? [
          { motif: HeartMotif, color: 'var(--brand-primary)' },
          { motif: HeartMotif, color: '#F48FB1' },
          { motif: SparkleMotif, color: 'var(--brand-gold)' },
        ]
      : [
          { motif: PetalMotif, color: 'var(--brand-primary)' },
          { motif: MarigoldMotif },
          { motif: SparkleMotif, color: 'var(--brand-gold)' },
          { motif: HeartMotif, color: '#F48FB1' },
        ];
  const reach = kind === 'hearts' ? 90 : 170;
  return (
    <span aria-hidden className="pointer-events-none absolute left-1/2 top-1/2 h-0 w-0">
      {Array.from({ length: count }, (_, i) => {
        const { motif: M, color } = motifs[i % motifs.length];
        const angle = (i / count) * Math.PI * 2 + noise(i, 9) * 0.5;
        const dist = reach * (0.55 + noise(i, 10) * 0.45);
        const size = 10 + Math.round(noise(i, 11) * 12);
        const style = {
          width: size,
          height: size,
          color,
          '--dx': `${Math.round(Math.cos(angle) * dist)}px`,
          '--dy': `${Math.round(Math.sin(angle) * dist)}px`,
          '--spin': `${Math.round((noise(i, 12) - 0.5) * 360)}deg`,
          '--duration': `${(0.8 + noise(i, 13) * 0.6).toFixed(2)}s`,
        } as CSSProperties;
        return (
          <span key={i} className="wedora-burst absolute left-0 top-0 block" style={style}>
            <M className="h-full w-full" />
          </span>
        );
      })}
    </span>
  );
}
