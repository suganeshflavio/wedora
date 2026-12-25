'use client';

import {
  CalendarHeart,
  Gift,
  HeartHandshake,
  Home,
  LogIn,
  LogOut,
  MessageCircleHeart,
  QrCode,
  UserCircle2,
} from 'lucide-react';
import Link from 'next/link';
import { useParams, usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { BrandLogo } from '@/components/brand/brand-logo';
import { Toran } from '@/components/brand/ornaments';
import { WorldBackdrop, WorldGate, type World } from '@/components/brand/worlds';
import { ThemeToggle } from '@/components/brand/theme-toggle';
import { useCurrentPrincipal, useLogout } from '@/hooks/use-auth';
import { FeatureGate } from '@/components/ui/feature-gate';
import { useFeatures } from '@/hooks/use-features';

export function GuestShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const params = useParams<{ eventId?: string }>();
  const { data: principal } = useCurrentPrincipal();
  const logoutMutation = useLogout();
  const { showHref } = useFeatures();

  const eventId = params?.eventId;
  const inEvent = Boolean(eventId) && pathname.startsWith(`/guest/events/${eventId}`);

  const isConnectPage = ['/discover', '/matches', '/chat'].some((seg) => pathname.endsWith(seg));
  const isGiftsPage = pathname.includes('/gifts') || pathname.includes('/contribute');
  const world: World = isConnectPage ? 'connect' : isGiftsPage ? 'gifts' : pathname.endsWith('/profile') ? 'plain' : 'home';

  // Inside a wedding: Wedora Connect sits in the middle as the raised main button.
  const navItems = inEvent && eventId
    ? [
        {
          href: `/guest/events/${eventId}`,
          label: 'Home',
          icon: Home,
          active: pathname === `/guest/events/${eventId}`,
        },
        {
          href: `/guest/events/${eventId}/gifts`,
          label: 'Gifts',
          icon: Gift,
          active: isGiftsPage,
        },
        {
          href: `/guest/events/${eventId}/discover`,
          label: 'Connect',
          icon: HeartHandshake,
          active: pathname.endsWith('/discover') || pathname.endsWith('/matches'),
          featured: true,
        },
        {
          href: `/guest/events/${eventId}/chat`,
          label: 'Chats',
          icon: MessageCircleHeart,
          active: pathname.endsWith('/chat'),
        },
        {
          href: `/guest/events/${eventId}/profile`,
          label: 'Me',
          icon: UserCircle2,
          active: pathname.endsWith('/profile'),
        },
      ].filter((item) => showHref(item.href))
    : [
        {
          href: '/guest/events',
          label: 'My Weddings',
          icon: CalendarHeart,
          active: pathname.startsWith('/guest/events') || pathname === '/guest/profile',
        },
        {
          href: '/guest/onboarding',
          label: principal ? 'Join a Wedding' : 'Sign In',
          icon: principal ? QrCode : LogIn,
          active: pathname.startsWith('/guest/onboarding') || pathname.startsWith('/join/'),
        },
      ];

  return (
    <div className="wedora-rangoli-bg relative min-h-screen overflow-x-hidden bg-canvas text-ink pb-24">
      <WorldBackdrop world={world} />
      <WorldGate world={world} />
      <header className="sticky top-0 z-30 border-b border-border-subtle bg-canvas/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-lg items-center justify-between px-4 py-3">
          <BrandLogo size="sm" showWordmark href="/guest/events" />
          <div className="flex items-center gap-2">
            <ThemeToggle />
            {principal && (
              <button
                type="button"
                onClick={() => void logoutMutation.mutateAsync()}
                aria-label="Sign out"
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border-subtle bg-surface px-3 text-xs font-medium text-ink-secondary hover:text-ink cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
                <span>Sign out</span>
              </button>
            )}
          </div>
        </div>
        <Toran className="absolute inset-x-0 top-full h-6 w-full opacity-70" flowers={15} />
      </header>

      <main className="relative mx-auto max-w-lg px-4 pb-6 pt-10">
        {isConnectPage ? (
          <FeatureGate feature="CONNECT" backHref={eventId ? `/guest/events/${eventId}` : '/guest/events'}>{children}</FeatureGate>
        ) : isGiftsPage ? (
          <FeatureGate feature="GIFTS" backHref={eventId ? `/guest/events/${eventId}` : '/guest/events'}>{children}</FeatureGate>
        ) : (
          children
        )}
      </main>

      <nav className="fixed bottom-0 inset-x-0 z-30 border-t border-border-subtle bg-surface/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-lg items-center justify-around py-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            if ('featured' in item && item.featured) {
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={item.active ? 'page' : undefined}
                  className="-mt-7 flex min-w-[72px] flex-col items-center gap-1 text-xs font-semibold"
                >
                  <span
                    className={`flex h-14 w-14 items-center justify-center rounded-full border-4 border-surface bg-[image:var(--brand-gradient)] text-white shadow-[var(--shadow-gold)] ${
                      item.active ? '' : 'wedora-glow-pulse'
                    }`}
                  >
                    <Icon className="h-7 w-7" />
                  </span>
                  <span className={item.active ? 'text-primary' : 'text-ink'}>{item.label}</span>
                </Link>
              );
            }
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={item.active ? 'page' : undefined}
                className={`flex min-w-[60px] flex-col items-center gap-1 rounded-xl px-2 py-1.5 text-xs font-semibold transition-colors ${
                  item.active ? 'bg-subtle text-primary' : 'text-ink-muted hover:text-ink'
                }`}
              >
                <Icon className="h-6 w-6" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
