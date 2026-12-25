'use client';

import { Button, Result, Space, Tag, Tooltip, Typography } from 'antd';
import {
  Building2,
  ToggleRight,
  Briefcase,
  Camera,
  MessagesSquare,
  StarHalf,
  CalendarHeart,
  Crown,
  Inbox,
  Star,
  LayoutDashboard,
  Landmark,
  ScrollText,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';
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
    key: '/super-admin/venues',
    icon: <Landmark className="h-4 w-4" />,
    label: <Link href="/super-admin/venues">Venues</Link>,
  },
  {
    key: '/super-admin/venue-enquiries',
    icon: <Inbox className="h-4 w-4" />,
    label: <Link href="/super-admin/venue-enquiries">Venue Enquiries</Link>,
  },
  {
    key: '/super-admin/venue-reviews',
    icon: <Star className="h-4 w-4" />,
    label: <Link href="/super-admin/venue-reviews">Venue Reviews</Link>,
  },
  {
    key: '/super-admin/pros',
    icon: <Camera className="h-4 w-4" />,
    label: <Link href="/super-admin/pros">Wedding Pros</Link>,
  },
  {
    key: '/super-admin/pro-enquiries',
    icon: <MessagesSquare className="h-4 w-4" />,
    label: <Link href="/super-admin/pro-enquiries">Pro Enquiries</Link>,
  },
  {
    key: '/super-admin/pro-reviews',
    icon: <StarHalf className="h-4 w-4" />,
    label: <Link href="/super-admin/pro-reviews">Pro Reviews</Link>,
  },
  {
    key: '/super-admin/business-leads',
    icon: <Briefcase className="h-4 w-4" />,
    label: <Link href="/super-admin/business-leads">Business Enquiries</Link>,
  },
  {
    key: '/super-admin/features',
    icon: <ToggleRight className="h-4 w-4" />,
    label: <Link href="/super-admin/features">Features</Link>,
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

  // Not signed in: go straight to the sign-in page (and come back here afterwards).
  const needsSignIn = !isLoading && (isError || !principal);
  useEffect(() => {
    if (needsSignIn) {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`);
    }
  }, [needsSignIn, router, pathname]);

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
        <div className="w-full max-w-md">
          <LoadingState label="Redirecting to sign in..." />
        </div>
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
