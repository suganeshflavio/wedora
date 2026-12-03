'use client';

import { Button, Result, Space, Tag, Tooltip, Typography } from 'antd';
import {
  Building2,
  CalendarHeart,
  Crown,
  LayoutDashboard,
  ScrollText,
  ShieldAlert,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import type { ReactNode } from 'react';
import { DashboardShell } from '@/components/ui/dashboard-shell';
import { LoadingState } from '@/components/ui/state-feedback';
import { useCurrentPrincipal, useLogout } from '@/hooks/use-auth';

const NAV_ITEMS = [
  {
    key: '/super-admin/dashboard',
    icon: <LayoutDashboard className="h-4 w-4" />,
    label: <Link href="/super-admin/dashboard">Platform Overview</Link>,
  },
  {
    key: '/super-admin/organisations',
    icon: <Building2 className="h-4 w-4" />,
    label: <Link href="/super-admin/organisations">Organisations</Link>,
  },
  {
    key: '/super-admin/events',
    icon: <CalendarHeart className="h-4 w-4" />,
    label: <Link href="/super-admin/events">Global Events</Link>,
  },
  {
    key: '/super-admin/subscriptions',
    icon: <Crown className="h-4 w-4" />,
    label: <Link href="/super-admin/subscriptions">Subscriptions &amp; Plans</Link>,
  },
  {
    key: '/super-admin/audit-logs',
    icon: <ScrollText className="h-4 w-4" />,
    label: <Link href="/super-admin/audit-logs">Audit Logs</Link>,
  },
];

function resolveActiveKey(pathname: string): string {
  const matched = NAV_ITEMS.find(
    (item) => pathname === item.key || pathname.startsWith(`${item.key}/`),
  );
  return matched?.key ?? '/super-admin/dashboard';
}

export function SuperAdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { data: principal, isLoading, isError } = useCurrentPrincipal();
  const logoutMutation = useLogout();

  const handleLogout = async () => {
    await logoutMutation.mutateAsync();
    router.replace('/login');
  };

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas p-6">
        <div className="w-full max-w-md">
          <LoadingState label="Verifying Super Admin authorization..." />
        </div>
      </div>
    );
  }

  if (isError || !principal) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas p-6">
        <Result
          status="403"
          icon={<ShieldAlert className="mx-auto h-12 w-12 text-gold" />}
          title="Super Admin Sign-In Required"
          subTitle="Authenticate with a SUPER_ADMIN account to manage Wedora organisations, subscriptions, global events, and audit logs."
          extra={
            <Space>
              <Button
                type="primary"
                onClick={() => router.push(`/login?next=${encodeURIComponent(pathname)}`)}
              >
                Go to Sign In
              </Button>
              <Button onClick={() => router.push('/')}>Back Home</Button>
            </Space>
          }
        />
      </div>
    );
  }

  if (principal.globalRole !== 'SUPER_ADMIN') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas p-6">
        <Result
          status="403"
          title="403 — Access Restricted"
          subTitle={`Signed in as ${principal.email ?? 'non-admin user'} (${principal.globalRole}). Only SUPER_ADMIN accounts can access this portal.`}
          extra={
            <Space>
              <Button onClick={() => void handleLogout()}>Switch Account</Button>
              <Button type="primary" onClick={() => router.push('/')}>
                Return Home
              </Button>
            </Space>
          }
        />
      </div>
    );
  }

  const activeKey = resolveActiveKey(pathname);

  const headerLeft = (
    <div className="flex min-w-0 items-center gap-2">
      <Typography.Text strong className="truncate font-serif text-lg sm:text-xl text-ink">
        Super Admin Control Plane
      </Typography.Text>
      <Tag color="gold" className="hidden sm:inline-flex">
        SUPER_ADMIN
      </Tag>
    </div>
  );

  const sidebarFooter = (
    <div className="px-1.5">
      <div className="text-xs font-medium text-ink truncate">
        {principal.fullName ?? 'Platform Super Admin'}
      </div>
      <div className="text-[11px] text-ink-muted truncate">{principal.email}</div>
    </div>
  );

  const sidebarCollapsedFooter = (
    <Tooltip
      title={`${principal.fullName ?? 'Platform Super Admin'} · ${principal.email ?? ''}`}
      placement="right"
    >
      <Tag color="gold" className="!mr-0 cursor-default font-semibold">
        SA
      </Tag>
    </Tooltip>
  );

  return (
    <DashboardShell
      brandHref="/super-admin/dashboard"
      navItems={NAV_ITEMS}
      activeKey={activeKey}
      headerLeft={headerLeft}
      sidebarFooter={sidebarFooter}
      sidebarCollapsedFooter={sidebarCollapsedFooter}
      onLogout={() => void handleLogout()}
      logoutLoading={logoutMutation.isPending}
    >
      {children}
    </DashboardShell>
  );
}
