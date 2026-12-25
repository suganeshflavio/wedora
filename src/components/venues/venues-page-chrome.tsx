'use client';

import { ClipboardList, Heart, Search } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { Mandap } from '@/components/brand/illustrations';
import { WorldBackdrop, WorldGate } from '@/components/brand/worlds';
import { PublicFooter, PublicHeader } from '@/components/brand/public-chrome';
import { FeatureGate } from '@/components/ui/feature-gate';

const TABS = [
  { href: '/venues', label: 'Find venues', icon: Search },
  { href: '/venues/shortlist', label: 'Shortlist', icon: Heart },
  { href: '/venues/enquiries', label: 'My enquiries', icon: ClipboardList },
];

export function VenuesPageChrome({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const active = (href: string) =>
    href === '/venues' ? pathname === '/venues' : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <div className="wedora-rangoli-bg relative min-h-screen overflow-x-hidden bg-canvas text-ink">
      <WorldBackdrop world="venues" />
      <WorldGate world="venues" />
      <PublicHeader activeRoute="/venues" />
      <main className="relative mx-auto max-w-6xl px-4 pb-16 pt-12 sm:px-6">
        {pathname === '/venues' ? (
          <div aria-hidden className="pointer-events-none absolute right-2 top-[7.5rem] hidden h-32 w-44 lg:block lg:right-6">
            <Mandap className="h-full w-full drop-shadow-md" />
          </div>
        ) : null}
        <nav aria-label="Venue sections" className="mb-6 flex gap-1 overflow-x-auto rounded-2xl border border-border-subtle bg-surface p-1 text-xs sm:text-sm">
          {TABS.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className={`flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-2 py-2 font-medium transition sm:px-3 ${
                active(href) ? 'bg-[image:var(--brand-gradient)] text-white' : 'text-ink-secondary hover:bg-subtle hover:text-ink'
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </Link>
          ))}
        </nav>
        <FeatureGate feature="VENUES">{children}</FeatureGate>
      </main>
      <PublicFooter />
    </div>
  );
}
