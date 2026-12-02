'use client';

import {
  App,
  Button,
  Card,
  Drawer,
  Grid,
  Layout,
  Menu,
  Result,
  Select,
  Space,
  Tag,
  Typography,
} from 'antd';
import {
  BarChart3,
  Building2,
  CalendarHeart,
  Crown,
  LayoutDashboard,
  LogOut,
  Menu as MenuIcon,
  Settings,
  ShieldAlert,
  Users,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { BrandLogo } from '@/components/brand/brand-logo';
import { ThemeToggle } from '@/components/brand/theme-toggle';
import { LoadingState } from '@/components/ui/state-feedback';
import { useCurrentPrincipal, useLogout } from '@/hooks/use-auth';
import {
  useAcceptOrgInvitation,
  useActiveOrganisationContext,
  useMyOrganisations,
} from '@/hooks/use-organisation';
import { ApiClientError } from '@/services/api-client';
import { useAppDispatch } from '@/store/hooks';
import { setActiveOrganisationId } from '@/store/slices/organisation.slice';

const { Header, Sider, Content } = Layout;

const ORG_NAV_ITEMS = [
  {
    key: '/organisation/dashboard',
    icon: <LayoutDashboard className="h-4 w-4" />,
    label: <Link href="/organisation/dashboard">Dashboard</Link>,
  },
  {
    key: '/organisation/events',
    icon: <CalendarHeart className="h-4 w-4" />,
    label: <Link href="/organisation/events">Wedding Events</Link>,
  },
  {
    key: '/organisation/staff',
    icon: <Users className="h-4 w-4" />,
    label: <Link href="/organisation/staff">Staff &amp; Roles</Link>,
  },
  {
    key: '/organisation/profile',
    icon: <Building2 className="h-4 w-4" />,
    label: <Link href="/organisation/profile">Organisation Profile</Link>,
  },
  {
    key: '/organisation/analytics',
    icon: <BarChart3 className="h-4 w-4" />,
    label: <Link href="/organisation/analytics">Analytics</Link>,
  },
  {
    key: '/organisation/subscription',
    icon: <Crown className="h-4 w-4" />,
    label: <Link href="/organisation/subscription">Subscription</Link>,
  },
  {
    key: '/organisation/settings',
    icon: <Settings className="h-4 w-4" />,
    label: <Link href="/organisation/settings">Settings</Link>,
  },
];

function resolveActiveNavKey(pathname: string): string {
  const matched = ORG_NAV_ITEMS.find(
    (item) => pathname === item.key || pathname.startsWith(`${item.key}/`),
  );
  return matched?.key ?? '/organisation/dashboard';
}

export function OrganisationShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { message } = App.useApp();
  const screens = Grid.useBreakpoint();
  const isMobile = !screens.lg;

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const { data: principal, isLoading: authLoading, isError: authError } = useCurrentPrincipal();
  const { isLoading: orgsLoading } = useMyOrganisations(Boolean(principal));
  const { current, activeMemberships, pendingInvitations } = useActiveOrganisationContext();
  const acceptInviteMutation = useAcceptOrgInvitation();
  const logoutMutation = useLogout();

  useEffect(() => {
    if (current) {
      dispatch(setActiveOrganisationId(current.organisationId));
    }
  }, [current, dispatch]);

  const handleLogout = async () => {
    await logoutMutation.mutateAsync();
    router.replace('/login');
  };

  const handleAcceptInvite = async (memberId: string, orgName: string) => {
    try {
      await acceptInviteMutation.mutateAsync(memberId);
      message.success(`Joined ${orgName}`);
    } catch (err) {
      message.error(err instanceof ApiClientError ? err.message : 'Unable to accept invitation');
    }
  };

  if (authLoading || (principal && orgsLoading)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas p-6">
        <div className="w-full max-w-md">
          <LoadingState label="Loading organisation workspace..." />
        </div>
      </div>
    );
  }

  if (authError || !principal) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas p-6">
        <Result
          status="403"
          icon={<ShieldAlert className="mx-auto h-12 w-12 text-gold" />}
          title="Organisation Sign-In Required"
          subTitle="Sign in with your Organisation Owner, Admin, or Event Manager account."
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

  if (!current) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas p-6">
        <div className="w-full max-w-xl space-y-4">
          {pendingInvitations.length > 0 ? (
            <Card title="Pending Organisation Invitations" className="border-border-gold/50 bg-surface">
              <div className="space-y-3">
                {pendingInvitations.map((inv) => (
                  <div
                    key={inv.memberId}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border-subtle bg-surface-tinted p-4"
                  >
                    <div>
                      <div className="font-semibold text-ink">{inv.organisationName}</div>
                      <div className="text-xs text-ink-muted">
                        Invited role: <Tag color="gold">{inv.role}</Tag>
                      </div>
                    </div>
                    <Button
                      type="primary"
                      loading={acceptInviteMutation.isPending}
                      onClick={() => void handleAcceptInvite(inv.memberId, inv.organisationName)}
                    >
                      Accept &amp; Enter Workspace
                    </Button>
                  </div>
                ))}
              </div>
            </Card>
          ) : (
            <Result
              status="403"
              title="No Active Organisation Workspace"
              subTitle="Your account does not belong to an active Wedora organisation yet."
              extra={
                <Space>
                  {principal.globalRole === 'SUPER_ADMIN' && (
                    <Button type="primary" onClick={() => router.push('/super-admin/dashboard')}>
                      Open Super Admin Console
                    </Button>
                  )}
                  <Button onClick={() => void handleLogout()}>Sign Out</Button>
                </Space>
              }
            />
          )}
        </div>
      </div>
    );
  }

  const isManagerOnly = current.role === 'EVENT_MANAGER';
  const visibleNavItems = isManagerOnly
    ? ORG_NAV_ITEMS.filter((item) => item.key === '/organisation/events')
    : ORG_NAV_ITEMS;

  const activeKey = resolveActiveNavKey(pathname);

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between py-4">
      <div>
        <div className="px-5 pb-5">
          <BrandLogo size="sm" showWordmark href="/organisation/dashboard" />
        </div>
        <Menu
          mode="inline"
          selectedKeys={[activeKey]}
          items={visibleNavItems}
          onClick={() => setMobileMenuOpen(false)}
          style={{ borderInlineEnd: 'none', background: 'transparent' }}
        />
      </div>
      <div className="px-5 pt-4 border-t border-border-subtle">
        <div className="text-xs font-medium text-ink truncate">{current.organisationName}</div>
        <div className="mt-1 flex items-center justify-between gap-2">
          <Tag color="gold">{current.role}</Tag>
          <span className="text-[11px] text-ink-muted truncate">{principal.email}</span>
        </div>
      </div>
    </div>
  );

  const managerForbiddenOnRoute =
    isManagerOnly && !pathname.startsWith('/organisation/events');

  return (
    <Layout className="min-h-screen bg-canvas">
      {!isMobile && (
        <Sider
          width={256}
          className="border-r border-border-subtle"
          style={{ background: 'var(--bg-surface)' }}
        >
          {sidebarContent}
        </Sider>
      )}

      <Drawer
        placement="left"
        open={isMobile && mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        width={260}
        styles={{ body: { padding: 0, background: 'var(--bg-surface)' } }}
      >
        {sidebarContent}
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
            {activeMemberships.length > 1 ? (
              <Select
                value={current.organisationId}
                onChange={(orgId) => dispatch(setActiveOrganisationId(orgId))}
                className="w-56"
                options={activeMemberships.map((m) => ({
                  label: `${m.organisationName} (${m.role})`,
                  value: m.organisationId,
                }))}
              />
            ) : (
              <div className="flex items-center gap-2">
                <Typography.Text strong className="font-serif text-lg sm:text-xl text-ink">
                  {current.organisationName}
                </Typography.Text>
                <Tag color="gold" className="hidden sm:inline-flex">
                  {current.role}
                </Tag>
              </div>
            )}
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

        <Content className="mx-auto w-full max-w-7xl p-4 sm:p-6 lg:p-8">
          {managerForbiddenOnRoute ? (
            <Result
              status="403"
              title="Event Manager Scope"
              subTitle="Event Managers have access to their assigned wedding events. Contact your Organisation Owner or Admin for full organisation access."
              extra={
                <Button type="primary" onClick={() => router.push('/organisation/events')}>
                  Go to Assigned Events
                </Button>
              }
            />
          ) : (
            children
          )}
        </Content>
      </Layout>
    </Layout>
  );
}
