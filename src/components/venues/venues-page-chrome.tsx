'use client';

import { ClipboardList, Heart, Search } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { Mandala } from '@/components/brand/ornaments';
import { PublicFooter, PublicHeader } from '@/components/brand/public-chrome';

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
      <div aria-hidden className="pointer-events-none fixed inset-0 overflow-hidden">
        <Mandala className="wedora-spin-slow absolute -right-40 top-40 h-[26rem] w-[26rem] opacity-[0.05]" />
      </div>
      <PublicHeader activeRoute="/venues" />
      <main className="relative mx-auto max-w-6xl px-4 pb-16 pt-12 sm:px-6">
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
        {children}
      </main>
      <PublicFooter />
    </div>
  );
}
