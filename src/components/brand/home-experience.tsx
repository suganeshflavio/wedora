'use client';

import { motion } from 'framer-motion';
import {
  ArrowRight,
  Building2,
  Gift,
  HeartHandshake,
  QrCode,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Users,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import {
  CornerFlourish,
  Diya,
  Kalash,
  Mandala,
  OrnamentDivider,
  Paisley,
  Toran,
} from '@/components/brand/ornaments';
import { PublicFooter, PublicHeader } from '@/components/brand/public-chrome';
import { HomeServicesExplorer } from '@/components/brand/services-showcase';
import { WedoraButton } from '@/components/ui/wedora-button';
import { useAppSelector } from '@/store/hooks';

const FEATURES = [
  {
    icon: HeartHandshake,
    title: 'Wedora Connect',
    subtitle: '18+ opt-in matchmaking',
    description:
      'Guests scan the wedding QR, verify with OTP and choose to opt in. They discover fellow attendees only within that wedding, and chat once both say yes.',
  },
  {
    icon: Gift,
    title: 'Wedora Dreams',
    subtitle: 'Digital gift goals',
    description:
      'Couples share meaningful gift goals, from the honeymoon to a first home. Guests bless them with any amount through UPI, with a digital receipt.',
  },
  {
    icon: Building2,
    title: 'For Wedding Planners',
    subtitle: 'One console, many weddings',
    description:
      'Planner organisations run every celebration from one place: events, staff, guest QR invites, gift goals and analytics, each kept private to its own team.',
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
  const mode = useAppSelector((state) => state.theme.mode);

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-canvas text-ink">
      <PublicHeader activeRoute="/" />

      {/* ---------- Hero ---------- */}
      <section className="relative">
        <Mandala className="wedora-spin-slow absolute -left-40 top-24 h-[26rem] w-[26rem] opacity-[0.07] sm:-left-32" />
        <Paisley className="absolute right-[6%] top-20 hidden h-24 w-16 rotate-12 opacity-40 lg:block" />

        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 pb-16 pt-20 sm:px-6 sm:pt-24 lg:grid-cols-[1.1fr_0.9fr] lg:pb-24">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="space-y-7 text-center lg:text-left"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-border-gold/60 bg-surface/80 px-4 py-1.5 text-xs font-medium text-gold-deep shadow-[var(--shadow-soft)]">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Made for Indian weddings</span>
            </div>

            <h1 className="font-serif text-[2.6rem] font-semibold leading-[1.08] tracking-tight text-ink sm:text-6xl lg:text-[4.2rem]">
              Where timeless <span className="text-gold-sheen">connections</span> meet meaningful{' '}
              <span className="text-primary">dreams</span>.
            </h1>

            <p className="mx-auto max-w-xl text-base leading-relaxed text-ink-secondary sm:text-lg lg:mx-0">
              Wedora brings guests, couples and wedding planners together, with private 18+
              matchmaking inside each celebration and heartfelt digital gifting through UPI.
            </p>

            <div className="flex flex-col items-center gap-3 sm:flex-row sm:justify-center lg:justify-start">
              <a href="#services" className="w-full sm:w-auto">
                <WedoraButton variant="primary" className="h-12 w-full px-7 text-base sm:w-auto">
                  <span>Explore Services</span>
                  <ArrowRight className="h-4 w-4" />
                </WedoraButton>
              </a>
              <Link href="/guest/onboarding" className="w-full sm:w-auto">
                <WedoraButton variant="gold" className="h-12 w-full px-7 text-base sm:w-auto">
                  <QrCode className="h-4 w-4" />
                  <span>Guest Mobile Pass</span>
                </WedoraButton>
              </Link>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 pt-1 text-xs text-ink-secondary lg:justify-start">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-gold" /> Consent-first &amp; 18+ only
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Smartphone className="h-4 w-4 text-gold" /> Gift with any UPI app
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Building2 className="h-4 w-4 text-gold" /> Built for planners
              </span>
            </div>
          </motion.div>

          {/* Emblem composition */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="relative mx-auto aspect-square w-full max-w-[26rem]"
          >
            <div className="absolute inset-[6%] rounded-full bg-[radial-gradient(circle,rgba(244,190,60,0.28),transparent_68%)] blur-2xl" />
            <Mandala className="wedora-spin-slow absolute inset-0 h-full w-full opacity-90" />
            <div className="absolute inset-[30%] overflow-hidden rounded-full border-4 border-surface bg-surface shadow-[var(--shadow-gold)] ring-1 ring-border-gold/60">
              <Image
                src={mode === 'dark' ? '/brand/logo-dark-512.png' : '/brand/logo-light-512.png'}
                alt="Wedora interlocking rings emblem"
                fill
                sizes="(min-width: 1024px) 170px, 40vw"
                className="object-cover"
                priority
              />
            </div>
            <Kalash className="wedora-float absolute -bottom-2 -left-2 h-28 w-24 drop-shadow-md sm:h-32 sm:w-28" />
            <Diya
              className="wedora-float absolute -bottom-1 -right-1 h-20 w-24 drop-shadow-md sm:h-24 sm:w-28"
              style={{ animationDelay: '1.4s' }}
            />
            <Paisley className="absolute -top-2 right-6 h-16 w-12 -rotate-12 opacity-80" />
          </motion.div>
        </div>
      </section>

      <OrnamentDivider className="mx-auto h-6 w-72 opacity-90" />

      {/* ---------- Features ---------- */}
      <section id="features" className="mx-auto max-w-6xl scroll-mt-24 px-4 py-16 sm:px-6 sm:py-20">
        <motion.div {...fadeUp} className="mx-auto mb-12 max-w-2xl text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-gold">
            Everything a celebration needs
          </p>
          <h2 className="mt-3 font-serif text-3xl font-semibold text-ink sm:text-5xl">
            Rooted in tradition, made for today
          </h2>
        </motion.div>

        <div className="grid gap-6 md:grid-cols-3">
          {FEATURES.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <motion.article
                key={feature.title}
                {...fadeUp}
                transition={{ duration: 0.5, delay: index * 0.08 }}
                className="group relative overflow-hidden rounded-3xl border border-border-subtle bg-surface p-7 shadow-[var(--shadow-soft)] transition-all duration-300 hover:-translate-y-1 hover:border-border-gold/70 hover:shadow-[var(--shadow-gold)]"
              >
                <CornerFlourish className="absolute left-2 top-2 h-12 w-12 opacity-60" />
                <CornerFlourish className="absolute bottom-2 right-2 h-12 w-12 rotate-180 opacity-60" />
                <Mandala className="absolute -bottom-16 -right-16 h-48 w-48 opacity-[0.06] transition-opacity group-hover:opacity-[0.12]" />
                <div className="relative space-y-4">
                  <div className="inline-flex rounded-2xl bg-[image:var(--brand-gradient)] p-3.5 text-white shadow-[var(--shadow-lift)]">
                    <Icon className="h-6 w-6" />
                  </div>
                  <div>
                    <h3 className="font-serif text-2xl font-semibold text-ink">{feature.title}</h3>
                    <p className="text-xs font-semibold uppercase tracking-wider text-gold">
                      {feature.subtitle}
                    </p>
                  </div>
                  <p className="text-sm leading-relaxed text-ink-secondary">{feature.description}</p>
                </div>
              </motion.article>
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
              Planners, couples and staff sign in to manage their celebrations. Guests join with
              their mobile number from the wedding QR.
            </p>
            <div className="flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link href="/services" className="w-full sm:w-auto">
                <WedoraButton variant="gold" className="h-12 w-full px-8 text-base sm:w-auto">
                  <span>Explore All 8 Services</span>
                  <ArrowRight className="h-4 w-4" />
                </WedoraButton>
              </Link>
              <Link
                href="/login"
                className="text-sm font-medium text-white underline-offset-4 hover:underline"
              >
                Sign in to Console →
              </Link>
            </div>
          </div>
        </motion.div>
      </section>

      <PublicFooter activeRoute="/" />
    </div>
  );
}
