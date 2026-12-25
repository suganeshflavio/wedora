'use client';

import { useQueryClient } from '@tanstack/react-query';
import { Dropdown, type MenuProps } from 'antd';
import { CalendarHeart, ChevronDown, ClipboardList, Heart, LayoutDashboard, LogOut } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { WedoraButton } from '@/components/ui/wedora-button';
import { useCurrentPrincipal, useLogout } from '@/hooks/use-auth';
import { useFeatures } from '@/hooks/use-features';
import { getStoredAccessToken } from '@/services/api-client';

const MODULES = [
  { base: '/venues', label: 'Venues' },
  { base: '/photographers', label: 'Photographers' },
  { base: '/makeup-artists', label: 'Makeup artists' },
  { base: '/caterers', label: 'Caterers' },
] as const;

/** Header account control: "Sign in" when signed out, the user's menu when signed in. */
export function AccountMenu() {
  const router = useRouter();
  const qc = useQueryClient();
  const [hasToken, setHasToken] = useState(false);
  useEffect(() => setHasToken(Boolean(getStoredAccessToken())), []);
  const { data: principal, isError } = useCurrentPrincipal(hasToken);
  const logout = useLogout();
  const { showHref } = useFeatures();

  if (!hasToken || isError || !principal) {
    return (
      <Link href="/signin">
        <WedoraButton variant="outline" className="h-9 whitespace-nowrap px-3.5 text-xs sm:px-4 sm:text-sm">
          Sign in
        </WedoraButton>
      </Link>
    );
  }

  const name = principal.fullName?.trim() || principal.email?.split('@')[0] || 'You';
  const firstName = name.split(/\s+/)[0];
  const modules = MODULES.filter((m) => showHref(m.base));
  const couple = principal.events.find((e) => e.role === 'COUPLE');
  const dashboard =
    principal.globalRole === 'SUPER_ADMIN'
      ? { href: '/super-admin/dashboard', label: 'Admin console' }
      : principal.organisations.length
        ? { href: '/organisation/dashboard', label: 'Planner dashboard' }
        : couple
          ? { href: `/couple/events/${couple.eventId}`, label: 'Couple studio' }
          : null;

  const items: MenuProps['items'] = [
    {
      key: 'who',
      disabled: true,
      label: (
        <div className="py-1">
          <p className="font-semibold text-ink">{name}</p>
          {principal.email ? <p className="text-xs text-ink-muted">{principal.email}</p> : null}
        </div>
      ),
    },
    { type: 'divider' },
    ...(dashboard ? [{ key: dashboard.href, icon: <LayoutDashboard className="h-4 w-4" />, label: dashboard.label }] : []),
    { key: '/guest/events', icon: <CalendarHeart className="h-4 w-4" />, label: 'My weddings' },
    ...(modules.length
      ? [
          {
            key: 'enquiries',
            icon: <ClipboardList className="h-4 w-4" />,
            label: 'My enquiries',
            children: modules.map((m) => ({ key: `${m.base}/enquiries`, label: m.label })),
          },
          {
            key: 'shortlists',
            icon: <Heart className="h-4 w-4" />,
            label: 'My shortlists',
            children: modules.map((m) => ({ key: `${m.base}/shortlist`, label: m.label })),
          },
        ]
      : []),
    { type: 'divider' },
    { key: 'logout', icon: <LogOut className="h-4 w-4" />, label: 'Sign out', danger: true },
  ];

  const onClick: MenuProps['onClick'] = ({ key }) => {
    if (key === 'logout') {
      void logout.mutateAsync().finally(() => {
        setHasToken(false);
        // Drop everything tied to the old session (shortlists, enquiries…).
        qc.clear();
      });
      return;
    }
    router.push(key);
  };

  return (
    <Dropdown menu={{ items, onClick }} trigger={['click']} placement="bottomRight">
      <button
        type="button"
        aria-label={`Account menu for ${name}`}
        className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-border-gold/70 bg-surface pl-1 pr-2 text-sm font-medium text-ink transition hover:bg-surface-tinted sm:pr-3"
      >
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[image:var(--brand-gradient)] text-xs font-semibold text-white">
          {firstName.charAt(0).toUpperCase()}
        </span>
        <span className="hidden max-w-24 truncate sm:inline">{firstName}</span>
        <ChevronDown className="h-3.5 w-3.5 text-ink-muted" />
      </button>
    </Dropdown>
  );
}
