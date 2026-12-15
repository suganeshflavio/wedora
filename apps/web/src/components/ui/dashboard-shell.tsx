'use client';

import { Button, Drawer, Grid, Layout, Menu, Space, Tooltip } from 'antd';
import type { MenuProps } from 'antd';
import {
  ChevronLeft,
  ChevronRight,
  LogOut,
  Menu as MenuIcon,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { BrandLogo } from '@/components/brand/brand-logo';
import { Mandala, Toran } from '@/components/brand/ornaments';
import { ThemeToggle } from '@/components/brand/theme-toggle';

const { Header, Sider, Content } = Layout;

const SIDEBAR_STORAGE_KEY = 'wedora_dashboard_sidebar_collapsed';

interface DashboardShellProps {
  brandHref: string;
  navItems: NonNullable<MenuProps['items']>;
  activeKey: string;
  headerLeft: ReactNode;
  sidebarFooter: ReactNode;
  sidebarCollapsedFooter?: ReactNode;
  onLogout: () => void;
  logoutLoading?: boolean;
  children: ReactNode;
}

/**
 * Shared sticky, full-height, collapsible Ant Design dashboard shell used by
 * both Super Admin and Organisation portals.
 */
export function DashboardShell({
  brandHref,
  navItems,
  activeKey,
  headerLeft,
  sidebarFooter,
  sidebarCollapsedFooter,
  onLogout,
  logoutLoading = false,
  children,
}: DashboardShellProps) {
  const screens = Grid.useBreakpoint();
  const isMobile = screens.lg === false;

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(SIDEBAR_STORAGE_KEY);
      if (saved === 'true') {
        setCollapsed(true);
      }
    } catch {
      // Ignore storage access errors in restricted browsers
    }
  }, []);

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(SIDEBAR_STORAGE_KEY, String(next));
      } catch {
        // Ignore storage write errors
      }
      return next;
    });
  };

  const renderSidebarBody = (isCollapsed: boolean) => (
    <div className="relative flex h-full flex-col justify-between overflow-hidden">
      {/* Mandala watermark */}
      <Mandala
        className={`absolute left-1/2 -translate-x-1/2 opacity-[0.08] ${
          isCollapsed ? 'bottom-16 h-24 w-24' : '-bottom-20 h-64 w-64'
        }`}
      />
      <div className="relative flex min-h-0 flex-1 flex-col">
        <div
          className={`flex h-16 shrink-0 items-center border-b border-border-subtle ${
            isCollapsed ? 'justify-center px-2' : 'justify-between px-4'
          }`}
        >
          <BrandLogo size="sm" showWordmark={!isCollapsed} href={brandHref} />
          {!isMobile && !isCollapsed && (
            <Tooltip title="Minimize sidebar">
              <Button
                type="text"
                size="small"
                onClick={toggleCollapsed}
                icon={<ChevronLeft className="h-4 w-4 text-ink-muted" />}
                aria-label="Minimize sidebar"
              />
            </Tooltip>
          )}
        </div>

        <div className="flex-1 overflow-y-auto py-3">
          <Menu
            mode="inline"
            selectedKeys={[activeKey]}
            items={navItems}
            inlineCollapsed={isCollapsed}
            onClick={() => setMobileMenuOpen(false)}
            style={{ borderInlineEnd: 'none', background: 'transparent' }}
          />
        </div>
      </div>

      <div className="relative shrink-0 border-t border-border-subtle px-3 py-3">
        {isCollapsed ? (
          <div className="flex flex-col items-center gap-2">
            {sidebarCollapsedFooter}
            {!isMobile && (
              <Tooltip title="Expand sidebar" placement="right">
                <Button
                  type="text"
                  size="small"
                  onClick={toggleCollapsed}
                  icon={<ChevronRight className="h-4 w-4 text-ink-muted" />}
                  aria-label="Expand sidebar"
                />
              </Tooltip>
            )}
          </div>
        ) : (
          sidebarFooter
        )}
      </div>
    </div>
  );

  return (
    <Layout className="min-h-screen bg-canvas">
      {!isMobile && (
        <Sider
          collapsible
          collapsed={collapsed}
          trigger={null}
          width={256}
          collapsedWidth={80}
          className="border-r border-border-subtle"
          style={{
            background: 'linear-gradient(180deg, var(--bg-surface) 0%, var(--bg-surface-tinted) 100%)',
            position: 'sticky',
            top: 0,
            height: '100vh',
            zIndex: 25,
          }}
        >
          {renderSidebarBody(collapsed)}
        </Sider>
      )}

      <Drawer
        placement="left"
        open={isMobile && mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        width={260}
        styles={{ body: { padding: 0, background: 'var(--bg-surface)', height: '100%' } }}
      >
        {renderSidebarBody(false)}
      </Drawer>

      <Layout className="min-w-0 bg-canvas">
        <Header
          className="wedora-glass sticky top-0 z-20 flex items-center justify-between border-b border-border-subtle px-4 sm:px-6"
          style={{
            height: 64,
            lineHeight: 'normal',
          }}
        >
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            {isMobile ? (
              <Button
                type="text"
                icon={<MenuIcon className="h-5 w-5" />}
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open navigation menu"
              />
            ) : (
              <Tooltip title={collapsed ? 'Expand sidebar' : 'Minimize sidebar'}>
                <Button
                  type="text"
                  icon={
                    collapsed ? (
                      <PanelLeftOpen className="h-4 w-4 text-ink-secondary" />
                    ) : (
                      <PanelLeftClose className="h-4 w-4 text-ink-secondary" />
                    )
                  }
                  onClick={toggleCollapsed}
                  aria-label={collapsed ? 'Expand sidebar' : 'Minimize sidebar'}
                />
              </Tooltip>
            )}
            {headerLeft}
          </div>

          <Space size="small" className="shrink-0">
            <ThemeToggle />
            <Button
              icon={<LogOut className="h-4 w-4" />}
              onClick={onLogout}
              loading={logoutLoading}
            >
              <span className="hidden sm:inline">Sign Out</span>
            </Button>
          </Space>
          <Toran className="absolute inset-x-0 top-full h-5 w-full opacity-50" flowers={25} />
        </Header>

        <div aria-hidden className="pointer-events-none fixed bottom-0 right-0 overflow-hidden">
          <Mandala className="wedora-spin-slow -mb-40 -mr-40 h-[28rem] w-[28rem] opacity-[0.05]" />
        </div>

        <Content className="relative mx-auto w-full max-w-7xl p-4 pt-8 sm:p-6 sm:pt-9 lg:p-8 lg:pt-10">
          {children}
        </Content>
      </Layout>
    </Layout>
  );
}
