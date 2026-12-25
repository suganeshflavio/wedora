'use client';

import { motion } from 'framer-motion';
import {
  ArrowRight,
  HeartHandshake,
  QrCode,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Users,
} from 'lucide-react';
import Link from 'next/link';
import { BananaLeafFeast, Bride, DholDrum, HeartMotif, Mandap, MehendiHand, VanityMirror, WeddingCamera, WeddingCouple } from '@/components/brand/illustrations';
import { AmbientParticles } from '@/components/brand/worlds';
import {
  Diya,
  Kalash,
  Mandala,
  OrnamentDivider,
  Toran,
} from '@/components/brand/ornaments';
import { PublicFooter, PublicHeader } from '@/components/brand/public-chrome';
import { HomeServicesExplorer } from '@/components/brand/services-showcase';
import { WedoraButton } from '@/components/ui/wedora-button';
import { useFeatures } from '@/hooks/use-features';

const WORLDS = [
  {
    world: 'connect',
    kicker: 'The heart of Wedora',
    title: 'Wedora Connect',
    cta: 'Meet guests',
    href: '/guest/onboarding',
    background: 'linear-gradient(135deg, #F0475E, #A00D25 55%, #5B0F1F)',
    art: WeddingCouple,
    artClass: '-right-6 top-2 h-40 w-52',
  },
  {
    world: 'gifts',
    kicker: 'Digital gifting',
    title: 'Wedora Dreams',
    cta: 'Bless a couple',
    href: '/guest/onboarding',
    background: 'linear-gradient(135deg, #F8CF5E, #D4920A 55%, #A87508)',
    art: MehendiHand,
    artClass: 'right-4 top-3 h-40 w-24 rotate-12',
  },
  {
    world: 'venues',
    kicker: 'Marriage halls',
    title: 'Halls & Venues',
    cta: 'Find a hall',
    href: '/venues',
    background: 'linear-gradient(135deg, #3E0B12, #7F1D1D)',
    art: Mandap,
    artClass: '-right-4 top-4 h-36 w-48',
  },
  {
    world: 'photography',
    kicker: 'Candid & cinematic',
    title: 'Photography & Films',
    cta: 'Find your photographer',
    href: '/photographers',
    background: 'linear-gradient(135deg, #3B2A4A, #2A1214 55%, #7F1D1D)',
    art: WeddingCamera,
    artClass: '-right-4 top-4 h-32 w-44 rotate-6',
  },
  {
    world: 'makeup',
    kicker: 'Bridal glow',
    title: 'Makeup Artists',
    cta: 'Find your artist',
    href: '/makeup-artists',
    background: 'linear-gradient(135deg, #F48FB1, #C2185B 55%, #7F1D1D)',
    art: VanityMirror,
    artClass: 'right-0 top-2 h-40 w-36',
  },
  {
    world: 'catering',
    kicker: 'Feasts & menus',
    title: 'Catering & Feasts',
    cta: 'Find your caterer',
    href: '/caterers',
    background: 'linear-gradient(135deg, #2F8F46, #1F6B33 55%, #7F1D1D)',
    art: BananaLeafFeast,
    artClass: '-right-6 top-4 h-32 w-48 -rotate-6',
  },
  {
    world: 'music',
    kicker: 'Sangeet & baraat',
    title: 'DJ & Music',
    cta: 'Find your DJ or band',
    href: '/dj-music',
    background: 'linear-gradient(135deg, #4C1D95, #6D28D9 50%, #7F1D1D)',
    art: DholDrum,
    artClass: '-right-6 top-4 h-32 w-44 -rotate-6',
  },
  {
    world: 'planner',
    kicker: 'For couples & planners',
    title: 'Wedding Planner',
    cta: 'Plan every ritual',
    href: '/services',
    background: 'linear-gradient(135deg, #D4920A, #C8102E)',
    art: Bride,
    artClass: 'right-0 top-2 h-40 w-32',
  },
] as const;

const STEPS = [
  {
    icon: Sparkles,
    title: 'Create the celebration',
    text: 'Your planner sets up the wedding, the couple and the gift goals.',
  },
  {
    icon: QrCode,
    title: 'Guests scan the QR',
    text: 'One scan at the venue or on the invite, verified by mobile OTP.',
  },
  {
    icon: Users,
    title: 'Connect & celebrate',
    text: 'Opted-in guests meet new people at the same wedding, safely.',
  },
  {
    icon: Smartphone,
    title: 'Bless with UPI',
    text: 'Guests gift toward a dream by scanning a UPI QR in any UPI app.',
  },
] as const;

const fadeUp = {
  initial: { opacity: 0, y: 18 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-60px' },
  transition: { duration: 0.5 },
} as const;

export function HomeExperience() {
  const { isEnabled, showHref } = useFeatures();

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-canvas text-ink">
      <PublicHeader activeRoute="/" />

      {/* ---------- Hero: Wedora Connect first ---------- */}
      <section className="relative overflow-hidden">
        <AmbientParticles world="connect" count={14} />
        <Mandala className="wedora-spin-slow absolute -left-40 top-24 h-[26rem] w-[26rem] opacity-[0.07] sm:-left-32" />

        <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 pb-14 pt-16 sm:px-6 sm:pt-20 lg:grid-cols-[1.05fr_0.95fr] lg:pb-20">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="space-y-6 text-center lg:text-left"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-border-gold/60 bg-surface/80 px-4 py-1.5 text-xs font-medium text-gold-deep shadow-[var(--shadow-soft)]">
              <HeartHandshake className="h-3.5 w-3.5" />
              <span>Wedora Connect · matchmaking at Indian weddings</span>
            </div>

            <h1 className="font-serif text-[2.5rem] font-semibold leading-[1.08] tracking-tight text-ink sm:text-6xl lg:text-[4rem]">
              Meet your <span className="text-gold-sheen">someone special</span> at the weddings you{' '}
              <span className="text-primary">attend</span>.
            </h1>

            <p className="mx-auto max-w-xl text-base leading-relaxed text-ink-secondary sm:text-lg lg:mx-0">
              Scan the wedding QR, say yes to Wedora Connect and discover other single guests at the same
              celebration: private, 18+ and consent-first. Then step into gifting, venues and planning.
            </p>

            <div className="flex flex-col items-center gap-3 sm:flex-row sm:justify-center lg:justify-start">
              <Link href="/guest/onboarding" className="w-full sm:w-auto">
                <WedoraButton variant="primary" className="wedora-glow-pulse h-12 w-full px-7 text-base sm:w-auto">
                  <HeartHandshake className="h-5 w-5" />
                  <span>Start with Connect</span>
                </WedoraButton>
              </Link>
              <a href="#worlds" className="w-full sm:w-auto">
                <WedoraButton variant="gold" className="h-12 w-full px-7 text-base sm:w-auto">
                  <span>Explore the worlds</span>
                  <ArrowRight className="h-4 w-4" />
                </WedoraButton>
              </a>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 pt-1 text-xs text-ink-secondary lg:justify-start">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-gold" /> Consent-first &amp; 18+ only
              </span>
              <span className="inline-flex items-center gap-1.5">
                <QrCode className="h-4 w-4 text-gold" /> Only guests of the same wedding
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Users className="h-4 w-4 text-gold" /> Chat only when it&apos;s mutual
              </span>
            </div>
          </motion.div>

          {/* Couple composition */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="relative mx-auto aspect-square w-full max-w-[28rem]"
          >
            <div className="absolute inset-[8%] rounded-full bg-[radial-gradient(circle,rgba(244,190,60,0.30),transparent_68%)] blur-2xl" />
            <Mandala className="wedora-spin-slow absolute inset-0 h-full w-full opacity-80" />
            <div className="absolute inset-[13%] overflow-hidden rounded-full border-4 border-surface bg-surface-tinted shadow-[var(--shadow-gold)] ring-1 ring-border-gold/60">
              <WeddingCouple animated className="absolute inset-x-0 -bottom-2 h-[92%] w-full" />
            </div>
            <Kalash className="wedora-float absolute -bottom-2 -left-2 h-24 w-20 drop-shadow-md sm:h-28 sm:w-24" />
            <Diya
              className="wedora-float absolute -bottom-1 -right-1 h-16 w-20 drop-shadow-md sm:h-20 sm:w-24"
              style={{ animationDelay: '1.4s' }}
            />
            <span className="wedora-float absolute right-[8%] top-[6%] flex items-center gap-1.5 rounded-full bg-surface px-3 py-1.5 text-xs font-semibold text-primary shadow-[var(--shadow-soft)]" style={{ animationDelay: '0.7s' }}>
              <HeartMotif className="h-3.5 w-3.5 text-primary" /> It&apos;s a match!
            </span>
          </motion.div>
        </div>
      </section>

      <OrnamentDivider className="mx-auto h-6 w-72 opacity-90" />

      {/* ---------- Worlds ---------- */}
      <section id="worlds" className="mx-auto max-w-6xl scroll-mt-24 px-4 py-14 sm:px-6 sm:py-20">
        <motion.div {...fadeUp} className="mx-auto mb-10 max-w-2xl text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-gold">One app, many worlds</p>
          <h2 className="mt-3 font-serif text-3xl font-semibold text-ink sm:text-5xl">Step into every world of the wedding</h2>
          <p className="mt-3 text-sm text-ink-secondary sm:text-base">
            It starts with a connection. From there, bless the couple, find the hall and plan every ritual.
          </p>
        </motion.div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {WORLDS.filter((w) => showHref(w.href) && (w.world !== 'connect' || isEnabled('CONNECT')) && (w.world !== 'gifts' || isEnabled('GIFTS')) && (w.world !== 'planner' || isEnabled('PLANNER'))).map((w, index) => {
            const Art = w.art;
            return (
              <motion.div key={w.title} {...fadeUp} transition={{ duration: 0.5, delay: index * 0.08 }}>
                <Link
                  href={w.href}
                  className="group relative flex h-64 flex-col justify-end overflow-hidden rounded-3xl p-5 text-white shadow-[var(--shadow-soft)] transition-transform duration-300 hover:-translate-y-1"
                  style={{ background: w.background }}
                >
                  <AmbientParticles world={w.world} count={6} className="[&_span]:!opacity-80" />
                  <Art className={`absolute drop-shadow-lg transition-transform duration-500 group-hover:scale-105 ${w.artClass}`} />
                  <span className="relative">
                    <span className="text-[11px] font-semibold uppercase tracking-widest text-white/80">{w.kicker}</span>
                    <span className="block font-serif text-2xl font-semibold leading-tight drop-shadow">{w.title}</span>
                    <span className="mt-1 flex items-center gap-1 text-sm text-white/85">
                      {w.cta} <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                    </span>
                  </span>
                </Link>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* ---------- 8 Wedding Services Showcase ---------- */}
      <HomeServicesExplorer />

      {/* ---------- How it works ---------- */}
      <section
        id="how-it-works"
        className="relative scroll-mt-24 overflow-hidden border-y border-border-subtle bg-surface-tinted"
      >
        <Mandala className="absolute -right-24 top-1/2 h-80 w-80 -translate-y-1/2 opacity-[0.07]" />
        <div className="relative mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <motion.div {...fadeUp} className="mx-auto mb-12 max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-gold">How it works</p>
            <h2 className="mt-3 font-serif text-3xl font-semibold text-ink sm:text-5xl">
              From the first scan to the last blessing
            </h2>
          </motion.div>

          <ol className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((step, index) => {
              const Icon = step.icon;
              return (
                <motion.li
                  key={step.title}
                  {...fadeUp}
                  transition={{ duration: 0.5, delay: index * 0.08 }}
                  className="relative rounded-3xl border border-border-subtle bg-surface p-6 text-center shadow-[var(--shadow-soft)]"
                >
                  <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 rounded-full border border-border-gold bg-surface px-3 py-0.5 font-serif text-sm font-semibold text-gold-deep">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <div className="mx-auto mb-4 mt-2 inline-flex h-14 w-14 items-center justify-center rounded-full bg-subtle text-primary ring-1 ring-border-gold/50">
                    <Icon className="h-6 w-6" />
                  </div>
                  <h3 className="font-serif text-xl font-semibold text-ink">{step.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-ink-secondary">{step.text}</p>
                </motion.li>
              );
            })}
          </ol>
        </div>
      </section>

      {/* ---------- Call to action ---------- */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <motion.div
          {...fadeUp}
          className="relative overflow-hidden rounded-[2rem] bg-[image:var(--brand-gradient)] px-6 py-14 text-center text-white shadow-[var(--shadow-lift)] sm:px-12"
        >
          <Mandala className="wedora-spin-slow absolute -left-20 -top-20 h-72 w-72 opacity-25" />
          <Mandala className="wedora-spin-slow absolute -bottom-24 -right-16 h-80 w-80 opacity-20" />
          <Toran className="absolute inset-x-0 top-0 h-8 w-full opacity-90" flowers={17} />
          <div className="relative mx-auto max-w-2xl space-y-5 pt-4">
            <h2 className="font-serif text-3xl font-semibold sm:text-5xl">
              Make every wedding unforgettable
            </h2>
            <p className="text-sm text-white/85 sm:text-base">
              Couples, families and guests sign in with email or Google to plan, shortlist and join
              weddings. Planners, venue teams and admins use the console.
            </p>
            <div className="flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link href="/services" className="w-full sm:w-auto">
                <WedoraButton variant="gold" className="h-12 w-full px-8 text-base sm:w-auto">
                  <span>Explore All 8 Services</span>
                  <ArrowRight className="h-4 w-4" />
                </WedoraButton>
              </Link>
              <Link href="/signin" className="w-full sm:w-auto">
                <WedoraButton variant="outline" className="h-12 w-full border-white/70 bg-white/10 px-8 text-base text-white hover:!bg-white/20 sm:w-auto">
                  Sign in
                </WedoraButton>
              </Link>
            </div>
            <Link href="/login" className="inline-block text-xs font-medium text-white/80 underline-offset-4 hover:text-white hover:underline">
              Planner &amp; admin console →
            </Link>
          </div>
        </motion.div>
      </section>

      <PublicFooter activeRoute="/" />
    </div>
  );
}
