'use client';

import {
  CalendarHeart,
  Gift,
  HeartHandshake,
  Home,
  LogIn,
  LogOut,
  QrCode,
  UserCircle2,
} from 'lucide-react';
import Link from 'next/link';
import { useParams, usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { BrandLogo } from '@/components/brand/brand-logo';
import { Mandala, Toran } from '@/components/brand/ornaments';
import { ThemeToggle } from '@/components/brand/theme-toggle';
import { useCurrentPrincipal, useLogout } from '@/hooks/use-auth';

export function GuestShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const params = useParams<{ eventId?: string }>();
  const { data: principal } = useCurrentPrincipal();
  const logoutMutation = useLogout();

  const eventId = params?.eventId;
  const inEvent = Boolean(eventId) && pathname.startsWith(`/guest/events/${eventId}`);

  const isConnectPage = ['/discover', '/matches', '/chat'].some((seg) => pathname.endsWith(seg));

  // Inside a wedding: four simple tabs. Discover, Matches and Chats live together under Connect.
  const navItems = inEvent && eventId
    ? [
        {
          href: `/guest/events/${eventId}`,
          label: 'Home',
          icon: Home,
          active: pathname === `/guest/events/${eventId}`,
        },
        {
          href: `/guest/events/${eventId}/discover`,
          label: 'Connect',
          icon: HeartHandshake,
          active: isConnectPage,
        },
        {
          href: `/guest/events/${eventId}/gifts`,
          label: 'Gifts',
          icon: Gift,
          active: pathname.includes('/gifts') || pathname.includes('/contribute'),
        },
        {
          href: `/guest/events/${eventId}/profile`,
          label: 'Me',
          icon: UserCircle2,
          active: pathname.endsWith('/profile'),
        },
      ]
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
      <div aria-hidden className="pointer-events-none fixed inset-0 overflow-hidden">
        <Mandala className="wedora-spin-slow absolute -right-32 top-24 h-80 w-80 opacity-[0.07]" />
        <Mandala className="wedora-spin-slow absolute -bottom-24 -left-28 h-72 w-72 opacity-[0.06]" />
      </div>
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

      <main className="relative mx-auto max-w-lg px-4 pb-6 pt-10">{children}</main>

      <nav className="fixed bottom-0 inset-x-0 z-30 border-t border-border-subtle bg-surface/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-lg items-center justify-around py-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={item.active ? 'page' : undefined}
                className={`flex min-w-[72px] flex-col items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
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
