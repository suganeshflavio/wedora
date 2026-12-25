'use client';

import { Drawer } from 'antd';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  Camera,
  CheckCircle2,
  Crown,
  Disc3,
  Flower2,
  Landmark,
  ScrollText,
  Sparkles,
  UtensilsCrossed,
} from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { CornerFlourish, Mandala, OrnamentDivider } from '@/components/brand/ornaments';
import { WedoraButton } from '@/components/ui/wedora-button';
import { useFeatures } from '@/hooks/use-features';
import {
  SERVICE_GROUPS,
  WEDDING_SERVICES,
  type WeddingServiceGroup,
  type WeddingServiceItem,
} from '@/data/wedding-services';

function ServiceIcon({
  name,
  className = 'h-5 w-5',
}: {
  name: WeddingServiceItem['iconName'];
  className?: string;
}) {
  switch (name) {
    case 'scroll':
      return <ScrollText className={className} />;
    case 'music':
      return <Disc3 className={className} />;
    case 'camera':
      return <Camera className={className} />;
    case 'utensils':
      return <UtensilsCrossed className={className} />;
    case 'landmark':
      return <Landmark className={className} />;
    case 'flower':
      return <Flower2 className={className} />;
    case 'sparkles':
      return <Sparkles className={className} />;
    case 'crown':
      return <Crown className={className} />;
  }
}

/** Shared rich detail card for one wedding service category. */
export function WeddingServiceDetailCard({
  service,
  showExploreLink = true,
}: {
  service: WeddingServiceItem;
  showExploreLink?: boolean;
}) {
  const { showHref } = useFeatures();
  return (
    <div className="relative overflow-hidden rounded-3xl border border-border-gold/60 bg-surface p-6 shadow-[var(--shadow-gold)] sm:p-8">
      <CornerFlourish className="absolute left-2 top-2 h-11 w-11 opacity-55" />
      <CornerFlourish className="absolute right-2 top-2 h-11 w-11 rotate-90 opacity-55" />
      <Mandala className="absolute -bottom-24 -right-24 h-64 w-64 opacity-[0.06]" />

      <div className="relative space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border-subtle pb-5">
          <div className="flex items-start gap-4">
            <div className="inline-flex shrink-0 rounded-2xl bg-[image:var(--brand-gradient)] p-3.5 text-white shadow-[var(--shadow-lift)]">
              <ServiceIcon name={service.iconName} className="h-6 w-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full border border-border-gold/50 bg-subtle px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-gold-deep dark:text-gold">
                  {service.group}
                </span>
                <span className="rounded-full bg-surface-tinted px-2.5 py-0.5 text-[11px] font-medium text-ink-secondary border border-border-subtle">
                  {service.badge}
                </span>
              </div>
              <h3 className="mt-1.5 font-serif text-2xl font-semibold text-ink sm:text-3xl">
                {service.title}
              </h3>
              <p className="text-sm font-medium text-primary">{service.tagline}</p>
            </div>
          </div>

          {showExploreLink && (
            <Link href={`/services#${service.slug}`} className="shrink-0">
              <WedoraButton variant="outline" className="h-9 px-4 text-xs">
                <span>Full Showcase</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </WedoraButton>
            </Link>
          )}
        </div>

        <p className="text-sm leading-relaxed text-ink-secondary sm:text-base">
          {service.description}
        </p>

        <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
          <div className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-deep dark:text-gold">
              What&apos;s Included
            </p>
            <ul className="space-y-2.5">
              {service.highlights.map((item) => (
                <li key={item} className="flex items-start gap-2.5 text-sm text-ink">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  <span className="text-ink-secondary">{item}</span>
                </li>
              ))}
            </ul>

            <div className="rounded-2xl border border-border-gold/40 bg-subtle px-4 py-3 text-xs leading-relaxed text-ink-secondary">
              <span className="font-semibold text-ink">With Wedora: </span>
              {service.wedoraSynergy}
            </div>

            {service.action && showHref(service.action.href) ? (
              <Link href={service.action.href} className="inline-block">
                <WedoraButton variant="primary" className="h-10 px-4 text-sm">
                  <span>{service.action.label}</span>
                  <ArrowRight className="h-4 w-4" />
                </WedoraButton>
              </Link>
            ) : null}
          </div>

          <div className="space-y-4">
            <div className="rounded-2xl border border-border-subtle bg-surface-tinted p-4 space-y-2.5">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-deep dark:text-gold">
                Key Details
              </p>
              <dl className="divide-y divide-border-subtle text-xs">
                {service.specs.map((spec) => (
                  <div key={spec.label} className="flex items-start justify-between gap-3 py-2 first:pt-0 last:pb-0">
                    <dt className="shrink-0 font-medium text-ink-muted">{spec.label}</dt>
                    <dd className="text-right font-medium text-ink">{spec.value}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-deep dark:text-gold">
                Sample Packages
              </p>
              <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-1">
                {service.packages.map((pkg) => (
                  <div
                    key={pkg.name}
                    className="rounded-2xl border border-border-subtle bg-surface p-3.5"
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-serif text-base font-semibold text-ink">
                        {pkg.name}
                      </span>
                      <span className="shrink-0 text-xs font-semibold text-primary">
                        {pkg.priceLabel}
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-ink-secondary">{pkg.summary}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Interactive 8-service explorer embedded on the landing page (`#services`). */
export function HomeServicesExplorer() {
  const [selectedSlug, setSelectedSlug] = useState<string>(WEDDING_SERVICES[0].slug);
  // On phones the details open in a bottom sheet; below the grid they'd be off-screen and easy to miss.
  const [sheetOpen, setSheetOpen] = useState(false);
  const select = (slug: string) => {
    setSelectedSlug(slug);
    if (window.matchMedia('(max-width: 639px)').matches) setSheetOpen(true);
  };
  const activeService =
    WEDDING_SERVICES.find((service) => service.slug === selectedSlug) ?? WEDDING_SERVICES[0];

  return (
    <section
      id="services"
      className="mx-auto max-w-6xl scroll-mt-24 px-4 py-16 sm:px-6 sm:py-20"
    >
      <div className="mx-auto mb-10 max-w-2xl text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-gold-deep dark:text-gold">
          Complete Wedding Services
        </p>
        <h2 className="mt-3 font-serif text-3xl font-semibold text-ink sm:text-5xl">
          Every specialist your celebration calls for
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-ink-secondary sm:text-base">
          Select any category below to inspect inclusions, formats, sample INR packages, and how
          each service fits into your Wedora celebration.
        </p>
      </div>

      {/* 8-Service Selector Grid */}
      <div
        role="tablist"
        aria-label="Wedding service categories"
        className="grid grid-cols-2 gap-3 sm:grid-cols-4"
      >
        {WEDDING_SERVICES.map((service) => {
          const selected = service.slug === activeService.slug;
          return (
            <button
              key={service.slug}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => select(service.slug)}
              className={`group flex flex-col items-start gap-2.5 rounded-2xl border p-4 text-left transition-all duration-200 cursor-pointer ${
                selected
                  ? 'border-border-gold bg-surface shadow-[var(--shadow-gold)] -translate-y-0.5'
                  : 'border-border-subtle bg-surface-tinted hover:border-border-gold/60 hover:bg-surface'
              }`}
            >
              <div className="flex w-full items-center justify-between gap-2">
                <span
                  className={`inline-flex h-10 w-10 items-center justify-center rounded-xl transition-colors ${
                    selected
                      ? 'bg-[image:var(--brand-gradient)] text-white shadow-sm'
                      : 'bg-subtle text-primary group-hover:bg-primary/10'
                  }`}
                >
                  <ServiceIcon name={service.iconName} className="h-5 w-5" />
                </span>
                <span className="rounded-full bg-subtle px-2 py-0.5 text-[10px] font-semibold text-gold-deep dark:text-gold">
                  {service.badge}
                </span>
              </div>
              <div>
                <h3 className="font-serif text-lg font-semibold leading-tight text-ink sm:text-xl">
                  {service.title}
                </h3>
                <p className="mt-0.5 line-clamp-2 text-xs text-ink-secondary">{service.tagline}</p>
              </div>
            </button>
          );
        })}
      </div>

      <p className="mt-3 text-center text-xs text-ink-muted sm:hidden">Tap a service to see packages and details</p>

      <Drawer
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        placement="bottom"
        height="88dvh"
        title={activeService.title}
        destroyOnHidden
        className="sm:hidden"
        styles={{ body: { padding: 12 }, wrapper: { borderTopLeftRadius: 24, borderTopRightRadius: 24, overflow: 'hidden' } }}
      >
        <WeddingServiceDetailCard service={activeService} />
      </Drawer>

      {/* Active Service Detailed Spotlight (tablet and desktop) */}
      <div className="mt-6 hidden sm:block">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeService.slug}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
          >
            <WeddingServiceDetailCard service={activeService} />
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="mt-8 flex flex-col items-center justify-center gap-3 text-center sm:flex-row">
        <Link href="/services">
          <WedoraButton variant="gold" className="h-11 px-7 text-sm">
            <span>View All 8 Services Expanded</span>
            <ArrowRight className="h-4 w-4" />
          </WedoraButton>
        </Link>
      </div>
    </section>
  );
}

/** Dedicated `/services` catalog displaying all 8 categories expanded with group filters. */
export function FullServicesCatalog() {
  const [selectedGroup, setSelectedGroup] = useState<'ALL' | WeddingServiceGroup>('ALL');

  const visibleServices =
    selectedGroup === 'ALL'
      ? WEDDING_SERVICES
      : WEDDING_SERVICES.filter((service) => service.group === selectedGroup);

  return (
    <div className="mx-auto max-w-6xl space-y-10 px-4 pb-20 pt-14 sm:px-6 sm:pt-16">
      <div className="mx-auto max-w-3xl space-y-4 text-center">
        <div className="inline-flex items-center gap-2 rounded-full border border-border-gold/60 bg-surface/85 px-4 py-1.5 text-xs font-medium text-gold-deep dark:text-gold shadow-[var(--shadow-soft)]">
          <Sparkles className="h-3.5 w-3.5" />
          <span>8 Curated Wedding Specialties</span>
        </div>
        <h1 className="font-serif text-4xl font-semibold tracking-tight text-ink sm:text-6xl">
          Wedding <span className="text-gold-sheen">Services</span> &amp; Experiences
        </h1>
        <p className="text-sm leading-relaxed text-ink-secondary sm:text-base">
          Explore every craft required for an Indian wedding—from QR inviting cards and heritage
          event halls to catering, DJs, candid photography, bridal glam, and full-service event
          planners.
        </p>
        <OrnamentDivider className="mx-auto h-6 w-64 opacity-90" />
      </div>

      {/* Category Group Filter Pills */}
      <div className="flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          onClick={() => setSelectedGroup('ALL')}
          className={`rounded-full border px-4 py-2 text-xs font-semibold transition-all cursor-pointer ${
            selectedGroup === 'ALL'
              ? 'border-border-gold bg-primary text-white shadow-sm'
              : 'border-border-subtle bg-surface text-ink-secondary hover:border-border-gold'
          }`}
        >
          All Services ({WEDDING_SERVICES.length})
        </button>
        {SERVICE_GROUPS.map((group) => (
          <button
            key={group}
            type="button"
            onClick={() => setSelectedGroup(group)}
            className={`rounded-full border px-4 py-2 text-xs font-semibold transition-all cursor-pointer ${
              selectedGroup === group
                ? 'border-border-gold bg-primary text-white shadow-sm'
                : 'border-border-subtle bg-surface text-ink-secondary hover:border-border-gold'
            }`}
          >
            {group}
          </button>
        ))}
      </div>

      {/* Quick Anchor Pills */}
      <div className="flex flex-wrap items-center justify-center gap-2">
        {visibleServices.map((service) => (
          <a
            key={service.slug}
            href={`#${service.slug}`}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border-subtle bg-surface-tinted px-3 py-1.5 text-xs font-medium text-ink-secondary hover:border-border-gold hover:text-ink"
          >
            <ServiceIcon name={service.iconName} className="h-3.5 w-3.5 text-primary" />
            <span>{service.title}</span>
          </a>
        ))}
      </div>

      {/* Expanded Detailed Cards */}
      <div className="space-y-8">
        {visibleServices.map((service) => (
          <section key={service.slug} id={service.slug} className="scroll-mt-24">
            <WeddingServiceDetailCard service={service} showExploreLink={false} />
          </section>
        ))}
      </div>

      {/* Bottom CTA */}
      <div className="rounded-[2rem] border border-border-gold/50 bg-[image:var(--brand-gradient)] px-6 py-10 text-center text-white shadow-[var(--shadow-lift)] sm:px-10">
        <h2 className="font-serif text-3xl font-semibold sm:text-4xl">
          Ready to host your celebration on Wedora?
        </h2>
        <p className="mx-auto mt-2 max-w-xl text-sm text-white/85">
          Planners and couples manage events, QR invitations, guest matchmaking, and UPI gift goals
          inside one private celebration portal.
        </p>
        <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link href="/login">
            <WedoraButton variant="gold" className="h-11 px-7 text-sm">
              <span>Sign In to Console</span>
              <ArrowRight className="h-4 w-4" />
            </WedoraButton>
          </Link>
          <Link href="/guest/onboarding">
            <WedoraButton
              variant="outline"
              className="h-11 border-white/50 px-7 text-sm text-white hover:bg-white/10"
            >
              Guest Mobile Pass
            </WedoraButton>
          </Link>
        </div>
      </div>
    </div>
  );
}
