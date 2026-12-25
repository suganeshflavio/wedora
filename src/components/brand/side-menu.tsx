'use client';

import { Drawer } from 'antd';
import {
  Briefcase,
  Camera,
  HeartHandshake,
  Home,
  Landmark,
  LayoutGrid,
  Menu,
  Music2,
  QrCode,
  ShieldCheck,
  Sparkles,
  UtensilsCrossed,
  X,
  type LucideIcon,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { BrandLogo } from '@/components/brand/brand-logo';
import { Toran } from '@/components/brand/ornaments';
import { useFeatures } from '@/hooks/use-features';

interface Item {
  href: string;
  label: string;
  hint?: string;
  icon: LucideIcon;
  /** Accent colour of the module's world, for the icon chip. */
  accent?: string;
}

const SECTIONS: { title: string; items: Item[] }[] = [
  {
    title: 'Explore',
    items: [
      { href: '/', label: 'Home', icon: Home },
      { href: '/services', label: 'All wedding services', icon: LayoutGrid },
    ],
  },
  {
    title: 'Wedding vendors',
    items: [
      { href: '/venues', label: 'Halls & Venues', hint: 'Marriage halls near you', icon: Landmark, accent: '#B45309' },
      { href: '/photographers', label: 'Photography & Films', hint: 'Candid, films, drone', icon: Camera, accent: '#7F1D1D' },
      { href: '/makeup-artists', label: 'Makeup Artists', hint: 'Bridal looks & trials', icon: Sparkles, accent: '#C2185B' },
      { href: '/caterers', label: 'Catering & Feasts', hint: 'Banana leaf to live counters', icon: UtensilsCrossed, accent: '#2F8F46' },
      { href: '/dj-music', label: 'DJ & Music', hint: 'DJ, dhol, nadaswaram', icon: Music2, accent: '#6D28D9' },
    ],
  },
  {
    title: 'Wedora',
    items: [
      { href: '/#how-it-works', label: 'How it works', icon: HeartHandshake },
      { href: '/guest/onboarding', label: 'Join a wedding', hint: 'Have an invite link or QR?', icon: QrCode },
    ],
  },
  {
    title: 'For businesses',
    items: [
      { href: '/for-business', label: 'List your business', hint: 'Planners, venues & vendors', icon: Briefcase, accent: '#B8860B' },
      { href: '/login', label: 'Planner & admin console', icon: ShieldCheck },
    ],
  },
];

/** Hamburger button + left drawer with every section of the public site. */
export function SideMenu() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const { showHref } = useFeatures();
  const isActive = (href: string) => (href === '/' ? pathname === '/' : !href.includes('#') && pathname.startsWith(href));

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open menu"
        aria-expanded={open}
        className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-border-subtle bg-surface text-ink shadow-sm transition hover:border-border-gold hover:text-primary"
      >
        <Menu className="h-5 w-5" />
      </button>
      <Drawer
        open={open}
        onClose={() => setOpen(false)}
        placement="left"
        width={320}
        closable={false}
        styles={{ body: { padding: 0 }, header: { display: 'none' } }}
        rootClassName="wedora-side-menu"
      >
        <div className="flex h-full flex-col bg-canvas">
          <div className="relative flex items-center justify-between border-b border-border-subtle px-4 py-4">
            <span onClick={() => setOpen(false)}>
              <BrandLogo size="sm" showWordmark />
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close menu"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full text-ink-secondary hover:bg-subtle hover:text-ink"
            >
              <X className="h-5 w-5" />
            </button>
            <Toran className="absolute inset-x-0 top-full h-6 w-full opacity-70" flowers={9} />
          </div>
          <nav aria-label="Site menu" className="flex-1 space-y-5 overflow-y-auto px-3 pb-6 pt-9">
            {SECTIONS.map((section) => {
              const items = section.items.filter((i) => showHref(i.href));
              if (!items.length) return null;
              return (
                <div key={section.title}>
                  <p className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-gold">{section.title}</p>
                  <ul className="space-y-0.5">
                    {items.map(({ href, label, hint, icon: Icon, accent }) => (
                      <li key={href}>
                        <Link
                          href={href}
                          onClick={() => setOpen(false)}
                          className={`flex items-center gap-3 rounded-xl px-3 py-2.5 transition ${
                            isActive(href) ? 'bg-subtle font-semibold text-primary' : 'text-ink hover:bg-surface-tinted'
                          }`}
                        >
                          <span
                            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                            style={{ background: accent ? `${accent}1A` : 'var(--bg-subtle)', color: accent ?? 'var(--brand-primary)' }}
                          >
                            <Icon className="h-[18px] w-[18px]" />
                          </span>
                          <span className="min-w-0">
                            <span className="block text-sm">{label}</span>
                            {hint ? <span className="block truncate text-xs font-normal text-ink-muted">{hint}</span> : null}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </nav>
        </div>
      </Drawer>
    </>
  );
}
