'use client';

import type { ProCategory } from '@wedora/shared-types';
import { ClipboardList, Heart, Search } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { BananaLeafFeast, BrideEmblem, DholDrum, FilmReel, WeddingCamera } from '@/components/brand/illustrations';
import { WorldBackdrop, WorldGate } from '@/components/brand/worlds';
import { PublicFooter, PublicHeader } from '@/components/brand/public-chrome';
import { FeatureGate } from '@/components/ui/feature-gate';
import { useFeatures } from '@/hooks/use-features';
import { PRO_CATEGORIES, PRO_CATEGORY_LIST } from '@/lib/pros';

export function ProsPageChrome({ category, children }: { category: ProCategory; children: ReactNode }) {
  const pathname = usePathname();
  const config = PRO_CATEGORIES[category];
  const base = config.path;
  const tabs = [
    { href: base, label: config.findLabel, icon: Search },
    { href: `${base}/shortlist`, label: 'Shortlist', icon: Heart },
    { href: `${base}/enquiries`, label: 'My enquiries', icon: ClipboardList },
  ];
  const active = (href: string) => (href === base ? pathname === base : pathname === href || pathname.startsWith(`${href}/`));
  const { isEnabled } = useFeatures();
  const others = PRO_CATEGORY_LIST.filter((c) => c !== category && isEnabled(c)).map((c) => PRO_CATEGORIES[c]);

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
            ) : category === 'CATERING' ? (
              <BananaLeafFeast animated className="h-full w-full drop-shadow-md" />
            ) : category === 'MUSIC' ? (
              <DholDrum animated className="h-full w-full drop-shadow-md" />
            ) : (
              <BrideEmblem animated className="absolute -top-2 right-2 h-28 w-28 drop-shadow-md" />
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
        <FeatureGate feature={category}>{children}</FeatureGate>
        <div className="mt-10 grid gap-3 sm:grid-cols-2">
          {others.map((other) => {
            const Icon = other.icon;
            return (
              <Link
                key={other.path}
                href={other.path}
                className="flex items-center gap-3 rounded-2xl border border-border-gold/60 bg-surface-tinted p-4 transition hover:shadow-[var(--shadow-gold)]"
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[image:var(--brand-gradient)] text-white">
                  <Icon className="h-5 w-5" />
                </span>
                <span>
                  <span className="block font-serif text-lg font-semibold text-ink">Also need {other.aSingular}?</span>
                  <span className="block text-xs text-ink-secondary">Step into {other.title} →</span>
                </span>
              </Link>
            );
          })}
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
