'use client';

import { motion } from 'framer-motion';
import { Gift, HeartHandshake, ShieldCheck, Sparkles } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { BrandLogo } from '@/components/brand/brand-logo';
import { ThemeToggle } from '@/components/brand/theme-toggle';
import { WedoraButton } from '@/components/ui/wedora-button';
import { WedoraCard } from '@/components/ui/wedora-card';
import { useApiHealth } from '@/hooks/use-api-health';
import { useAppSelector } from '@/store/hooks';

const ARCHITECTURE_PILLARS = [
  {
    icon: HeartHandshake,
    title: 'Wedora Connect',
    subtitle: '18+ Opt-In Wedding Matchmaking',
    description:
      'Guests scan the event QR code, verify via OTP, opt in with explicit consent, discover attendees exclusively within that wedding, and chat after a mutual match.',
    accent: 'text-secondary',
  },
  {
    icon: Gift,
    title: 'Wedora Dreams',
    subtitle: 'Digital Wedding Gift Goals',
    description:
      'Couples curate meaningful gift milestones — from a Switzerland honeymoon to first-home savings — with compliant direct beneficiary gateway settlements.',
    accent: 'text-gold',
  },
  {
    icon: ShieldCheck,
    title: 'Multi-Tenant Isolation',
    subtitle: 'Organisation & Event Governance',
    description:
      'Strict tenant boundaries across Super Admin, Organisation Owners, Event Managers, Couples, and Multi-Event Guests backed by PostgreSQL & Prisma.',
    accent: 'text-primary',
  },
] as const;

export function HomeExperience() {
  const mode = useAppSelector((state) => state.theme.mode);
  const { data: health, isLoading, isError } = useApiHealth();

  return (
    <div className="min-h-screen bg-canvas text-ink">
      {/* Top Navigation */}
      <header className="sticky top-0 z-30 border-b border-border-subtle bg-canvas/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <BrandLogo size="md" showWordmark />
          <div className="flex items-center gap-3">
            <span className="hidden items-center gap-1.5 rounded-full border border-border-subtle bg-surface px-3 py-1.5 text-xs text-ink-secondary sm:inline-flex">
              <span
                className={`h-2 w-2 rounded-full ${
                  health?.status === 'ok'
                    ? 'bg-emerald-500'
                    : isLoading
                      ? 'bg-amber-500 animate-pulse'
                      : isError
                        ? 'bg-secondary'
                        : 'bg-ink-muted'
                }`}
              />
              {health?.status === 'ok'
                ? 'API Online'
                : isLoading
                  ? 'Checking API...'
                  : 'API Offline (Scaffold)'}
            </span>
            <ThemeToggle />
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="grid items-center gap-10 lg:grid-cols-[1.2fr_0.8fr]"
        >
          <div className="space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-border-gold/50 bg-subtle px-4 py-1.5 text-xs font-medium text-gold">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Multi-Tenant Indian Wedding Experience SaaS</span>
            </div>

            <h1 className="font-serif text-4xl font-semibold leading-tight tracking-tight text-ink sm:text-6xl">
              Where timeless <span className="text-gold">connections</span> meet meaningful{' '}
              <span className="text-secondary">dreams</span>.
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-ink-secondary sm:text-lg">
              Wedora empowers wedding planners, hosts, and couples with private 18+ guest
              matchmaking and compliant digital gift registries — crafted in dual Ivory Light and
              Velvet Dark luxury themes.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link href="/guest/onboarding">
                <WedoraButton variant="gold">Guest Mobile Pass</WedoraButton>
              </Link>
              <Link href="/organisation/dashboard">
                <WedoraButton variant="primary">Organisation Portal</WedoraButton>
              </Link>
              <Link href="/super-admin/dashboard">
                <WedoraButton variant="secondary">Super Admin Console</WedoraButton>
              </Link>
              <Link href="/login">
                <WedoraButton variant="outline">Platform Sign In</WedoraButton>
              </Link>
            </div>
          </div>

          {/* Emblem Showcase Card */}
          <WedoraCard highlighted className="flex flex-col items-center justify-center p-8 text-center">
            <div className="relative mb-5 h-44 w-44 overflow-hidden rounded-3xl border border-border-gold/50 shadow-[var(--shadow-gold)]">
              <Image
                src={mode === 'dark' ? '/brand/logo-dark-512.png' : '/brand/logo-light-512.png'}
                alt="Wedora official interlocking rings mark"
                fill
                sizes="176px"
                className="object-cover"
                priority
              />
            </div>
            <p className="font-serif text-2xl font-semibold text-ink">Wedora Brand Identity</p>
            <p className="mt-1.5 text-xs uppercase tracking-[0.2em] text-gold">
              Champagne Gold · Royal Burgundy · Warm Ivory
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              {['#FAF7F2', '#AA8B48', '#9B6B43', '#7D263D', '#28231F', '#120E0C'].map((hex) => (
                <span
                  key={hex}
                  title={hex}
                  className="inline-flex items-center gap-1.5 rounded-full border border-border-subtle bg-surface-tinted px-2.5 py-1 text-[11px] font-mono text-ink-secondary"
                >
                  <span
                    className="h-3 w-3 rounded-full border border-black/15"
                    style={{ backgroundColor: hex }}
                  />
                  {hex}
                </span>
              ))}
            </div>
          </WedoraCard>
        </motion.section>

        {/* Pillars Grid */}
        <section className="mt-16 grid gap-6 md:grid-cols-3">
          {ARCHITECTURE_PILLARS.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <WedoraCard key={pillar.title} className="flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="inline-flex rounded-xl border border-border-subtle bg-subtle p-3">
                    <Icon className={`h-6 w-6 ${pillar.accent}`} />
                  </div>
                  <div>
                    <h2 className="font-serif text-2xl font-semibold text-ink">{pillar.title}</h2>
                    <p className="text-xs font-medium uppercase tracking-wider text-gold">
                      {pillar.subtitle}
                    </p>
                  </div>
                  <p className="text-sm leading-relaxed text-ink-secondary">{pillar.description}</p>
                </div>
              </WedoraCard>
            );
          })}
        </section>
      </main>
    </div>
  );
}
