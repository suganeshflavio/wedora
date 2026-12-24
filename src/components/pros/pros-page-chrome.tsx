'use client';

import type { ProCategory } from '@wedora/shared-types';
import { Camera, ClipboardList, Heart, Search, Sparkles } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { FilmReel, VanityMirror, WeddingCamera } from '@/components/brand/illustrations';
import { WorldBackdrop, WorldGate } from '@/components/brand/worlds';
import { PublicFooter, PublicHeader } from '@/components/brand/public-chrome';
import { PRO_CATEGORIES } from '@/lib/pros';

export function ProsPageChrome({ category, children }: { category: ProCategory; children: ReactNode }) {
  const pathname = usePathname();
  const config = PRO_CATEGORIES[category];
  const base = config.path;
  const tabs = [
    { href: base, label: category === 'MAKEUP' ? 'Find artists' : 'Find photographers', icon: Search },
    { href: `${base}/shortlist`, label: 'Shortlist', icon: Heart },
    { href: `${base}/enquiries`, label: 'My enquiries', icon: ClipboardList },
  ];
  const active = (href: string) => (href === base ? pathname === base : pathname === href || pathname.startsWith(`${href}/`));
  const other = PRO_CATEGORIES[category === 'PHOTOGRAPHY' ? 'MAKEUP' : 'PHOTOGRAPHY'];
  const OtherIcon = category === 'PHOTOGRAPHY' ? Sparkles : Camera;

  return (
    <div className="wedora-rangoli-bg relative min-h-screen overflow-x-hidden bg-canvas text-ink">
      <WorldBackdrop world={config.world} />
      <WorldGate world={config.world} />
      <PublicHeader activeRoute={base} />
      <main className="relative mx-auto max-w-6xl px-4 pb-16 pt-12 sm:px-6">
        {pathname === base ? (
          <div aria-hidden className="pointer-events-none absolute right-2 top-[7.5rem] hidden h-32 w-44 lg:block lg:right-6">
            {category === 'PHOTOGRAPHY' ? (
              <>
                <FilmReel animated className="absolute -left-14 top-12 h-20 w-28 opacity-80" />
                <WeddingCamera animated className="absolute right-0 top-0 h-28 w-36 rotate-6 drop-shadow-md" />
              </>
            ) : (
              <VanityMirror animated className="h-full w-full drop-shadow-md" />
            )}
          </div>
        ) : null}
        <nav aria-label={`${config.title} sections`} className="mb-6 flex gap-1 overflow-x-auto rounded-2xl border border-border-subtle bg-surface p-1 text-xs sm:text-sm">
          {tabs.map(({ href, label, icon: Icon }) => (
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
        <Link
          href={other.path}
          className="mt-10 flex items-center gap-3 rounded-2xl border border-border-gold/60 bg-surface-tinted p-4 transition hover:shadow-[var(--shadow-gold)]"
        >
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[image:var(--brand-gradient)] text-white">
            <OtherIcon className="h-5 w-5" />
          </span>
          <span>
            <span className="block font-serif text-lg font-semibold text-ink">Also need {other.singular === 'makeup artist' ? 'a makeup artist' : 'a photographer'}?</span>
            <span className="block text-xs text-ink-secondary">Step into {other.title} →</span>
          </span>
        </Link>
      </main>
      <PublicFooter />
    </div>
  );
}
