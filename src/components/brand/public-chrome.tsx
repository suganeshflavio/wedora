'use client';

import Link from 'next/link';
import { BrandLogo } from '@/components/brand/brand-logo';
import { Diya, Toran } from '@/components/brand/ornaments';
import { ThemeToggle } from '@/components/brand/theme-toggle';
import { WedoraButton } from '@/components/ui/wedora-button';
import { useFeatures } from '@/hooks/use-features';

export function PublicHeader({ activeRoute = '/' }: { activeRoute?: '/' | '/services' | '/venues' | '/photographers' | '/makeup-artists' | '/caterers' }) {
  const sectionHref = (hash: string) => (activeRoute === '/' ? hash : `/${hash}`);
  const { showHref } = useFeatures();

  return (
    <header className="sticky top-0 z-30 border-b border-border-subtle bg-canvas/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-3 sm:px-6">
        <BrandLogo size="md" showWordmark />
        <nav aria-label="Primary navigation" className="flex items-center gap-1 sm:gap-2">
          <Link
            href={sectionHref('#features')}
            className="hidden rounded-full px-3 py-1.5 text-sm text-ink-secondary hover:text-primary xl:inline"
          >
            Features
          </Link>
          <Link
            href="/services"
            className={`hidden rounded-full px-2.5 py-1 text-xs sm:inline sm:px-3 sm:py-1.5 sm:text-sm ${
              activeRoute === '/services'
                ? 'font-semibold text-primary'
                : 'text-ink-secondary hover:text-primary'
            }`}
          >
            Services
          </Link>
          {showHref('/venues') ? (
          <Link
            href="/venues"
            className={`rounded-full px-2.5 py-1 text-xs sm:px-3 sm:py-1.5 sm:text-sm ${
              activeRoute === '/venues'
                ? 'font-semibold text-primary'
                : 'text-ink-secondary hover:text-primary'
            }`}
          >
            Venues
          </Link>
          ) : null}
          {(
            [
              ['/photographers', 'Photographers'],
              ['/makeup-artists', 'Makeup'],
              ['/caterers', 'Catering'],
            ] as const
          ).filter(([href]) => showHref(href)).map(([href, label]) => (
            <Link
              key={href}
              href={href}
              className={`hidden rounded-full px-3 py-1.5 text-sm md:inline ${
                activeRoute === href ? 'font-semibold text-primary' : 'text-ink-secondary hover:text-primary'
              }`}
            >
              {label}
            </Link>
          ))}
          <Link
            href={sectionHref('#how-it-works')}
            className="hidden rounded-full px-3 py-1.5 text-sm text-ink-secondary hover:text-primary xl:inline"
          >
            How it works
          </Link>
          <ThemeToggle />
          <Link href="/signin">
            <WedoraButton variant="outline" className="h-9 whitespace-nowrap px-3.5 text-xs sm:px-4 sm:text-sm">
              Sign in
            </WedoraButton>
          </Link>
        </nav>
      </div>
      <Toran className="absolute inset-x-0 top-full h-8 w-full opacity-80 sm:h-10" />
    </header>
  );
}

export function PublicFooter({ activeRoute = '/' }: { activeRoute?: '/' | '/services' }) {
  const year = new Date().getFullYear();
  const { showHref } = useFeatures();
  const sectionHref = (hash: string) => (activeRoute === '/' ? hash : `/${hash}`);

  return (
    <footer className="relative overflow-hidden border-t border-border-subtle bg-surface">
      <Toran className="absolute inset-x-0 top-0 h-7 w-full opacity-60" flowers={21} />
      <div className="relative mx-auto grid max-w-6xl gap-10 px-4 pb-8 pt-16 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr]">
        <div className="space-y-4">
          <BrandLogo size="md" showWordmark />
          <p className="max-w-sm text-sm leading-relaxed text-ink-secondary">
            Where timeless connections meet meaningful dreams. A wedding experience and celebration
            services platform for planners, couples, and their guests.
          </p>
          <Diya className="h-12 w-14" />
        </div>
        <div>
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-gold-deep dark:text-gold">
            Explore
          </p>
          <ul className="space-y-2 text-sm text-ink-secondary">
            <li>
              <Link href={sectionHref('#features')} className="hover:text-primary">
                Core Features
              </Link>
            </li>
            <li>
              <Link href="/services" className="hover:text-primary">
                Wedding Services (8)
              </Link>
            </li>
            {showHref('/venues') ? (
            <li>
              <Link href="/venues" className="hover:text-primary">
                Marriage Halls &amp; Venues
              </Link>
            </li>
            ) : null}
            {showHref('/photographers') ? (
            <li>
              <Link href="/photographers" className="hover:text-primary">
                Photography &amp; Films
              </Link>
            </li>
            ) : null}
            {showHref('/makeup-artists') ? (
            <li>
              <Link href="/makeup-artists" className="hover:text-primary">
                Bridal Makeup Artists
              </Link>
            </li>
            ) : null}
            {showHref('/caterers') ? (
            <li>
              <Link href="/caterers" className="hover:text-primary">
                Wedding Caterers
              </Link>
            </li>
            ) : null}
            <li>
              <Link href={sectionHref('#how-it-works')} className="hover:text-primary">
                How it works
              </Link>
            </li>
            <li>
              <Link href="/guest/onboarding" className="hover:text-primary">
                Guest Mobile Pass
              </Link>
            </li>
          </ul>
        </div>
        <div>
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-gold-deep dark:text-gold">
            Account
          </p>
          <ul className="space-y-2 text-sm text-ink-secondary">
            <li>
              <Link href="/signin" className="hover:text-primary">
                Sign in
              </Link>
            </li>
            <li>
              <Link href="/login" className="hover:text-primary">
                Planner &amp; admin console
              </Link>
            </li>
            <li>
              <Link href="/forgot-password" className="hover:text-primary">
                Forgot password
              </Link>
            </li>
          </ul>
        </div>
      </div>
      <div className="relative mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 border-t border-border-subtle px-4 py-5 text-xs text-ink-muted sm:flex-row sm:px-6">
        <span>© {year} Wedora. All rights reserved.</span>
        <span>Crafted with love for Indian weddings</span>
      </div>
    </footer>
  );
}
