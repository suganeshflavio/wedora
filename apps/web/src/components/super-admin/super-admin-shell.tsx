'use client';

import { Button, Drawer, Grid, Layout, Menu, Result, Space, Tag, Typography } from 'antd';
import {
  Building2,
  CalendarHeart,
  Crown,
  LayoutDashboard,
  LogOut,
  Menu as MenuIcon,
  ScrollText,
  ShieldAlert,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import { BrandLogo } from '@/components/brand/brand-logo';
import { ThemeToggle } from '@/components/brand/theme-toggle';
import { LoadingState } from '@/components/ui/state-feedback';
import { useCurrentPrincipal, useLogout } from '@/hooks/use-auth';

const { Header, Sider, Content } = Layout;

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
  const screens = Grid.useBreakpoint();
  const isMobile = !screens.lg;

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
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

  const navigationContent = (
    <div className="flex h-full flex-col justify-between py-4">
      <div>
        <div className="px-5 pb-5">
          <BrandLogo size="sm" showWordmark href="/super-admin/dashboard" />
        </div>
        <Menu
          mode="inline"
          selectedKeys={[activeKey]}
          items={NAV_ITEMS}
          onClick={() => setMobileMenuOpen(false)}
          style={{ borderInlineEnd: 'none', background: 'transparent' }}
        />
      </div>
      <div className="px-5 pt-4 border-t border-border-subtle">
        <div className="text-xs font-medium text-ink truncate">
          {principal.fullName ?? 'Platform Super Admin'}
        </div>
        <div className="text-[11px] text-ink-muted truncate">{principal.email}</div>
      </div>
    </div>
  );

  return (
    <Layout className="min-h-screen bg-canvas">
      {!isMobile && (
        <Sider
          width={256}
          className="border-r border-border-subtle"
          style={{ background: 'var(--bg-surface)' }}
        >
          {navigationContent}
        </Sider>
      )}

      <Drawer
        placement="left"
        open={isMobile && mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        width={260}
        styles={{ body: { padding: 0, background: 'var(--bg-surface)' } }}
      >
        {navigationContent}
      </Drawer>

      <Layout className="bg-canvas">
        <Header
          className="sticky top-0 z-20 flex items-center justify-between border-b border-border-subtle px-4 sm:px-6"
          style={{
            background: 'var(--bg-surface)',
            height: 64,
            lineHeight: 'normal',
          }}
        >
          <div className="flex items-center gap-3">
            {isMobile && (
              <Button
                type="text"
                icon={<MenuIcon className="h-5 w-5" />}
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open navigation menu"
              />
            )}
            <div className="flex items-center gap-2">
              <Typography.Text strong className="font-serif text-lg sm:text-xl text-ink">
                Super Admin Control Plane
              </Typography.Text>
              <Tag color="gold" className="hidden sm:inline-flex">
                SUPER_ADMIN
              </Tag>
            </div>
          </div>

          <Space size="small">
            <ThemeToggle />
            <Button
              icon={<LogOut className="h-4 w-4" />}
              onClick={() => void handleLogout()}
              loading={logoutMutation.isPending}
            >
              <span className="hidden sm:inline">Sign Out</span>
            </Button>
          </Space>
        </Header>

        <Content className="mx-auto w-full max-w-7xl p-4 sm:p-6 lg:p-8">{children}</Content>
      </Layout>
    </Layout>
  );
}
