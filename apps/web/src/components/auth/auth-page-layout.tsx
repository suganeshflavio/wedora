import { Card, Typography } from 'antd';
import type { ReactNode } from 'react';
import { BrandLogo } from '@/components/brand/brand-logo';
import { ThemeToggle } from '@/components/brand/theme-toggle';

/** Shared chrome for sign-in, set-password and forgot-password pages. */
export function AuthPageLayout({
  title,
  subtitle,
  children,
  footer,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="min-h-screen bg-canvas flex flex-col">
      <header className="flex items-center justify-between px-6 py-4 border-b border-border-subtle bg-surface/80 backdrop-blur-md">
        <BrandLogo size="sm" showWordmark href="/" />
        <ThemeToggle />
      </header>

      <main className="relative flex flex-1 items-center justify-center overflow-hidden p-4 sm:p-6">
        {/* Decorative interlocking rings echoing the Wedora emblem */}
        <div aria-hidden className="pointer-events-none absolute inset-0">
          <div className="absolute left-1/2 top-1/2 h-[34rem] w-[34rem] -translate-x-[72%] -translate-y-1/2 rounded-full border border-border-gold/30" />
          <div className="absolute left-1/2 top-1/2 h-[34rem] w-[34rem] -translate-x-[28%] -translate-y-1/2 rounded-full border border-border-gold/30" />
          <div className="absolute left-1/2 top-1/2 h-[26rem] w-[26rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-gold/10 blur-3xl" />
        </div>
        <Card className="relative w-full max-w-md overflow-hidden border-border-gold/50 bg-surface shadow-[var(--shadow-gold)] before:absolute before:inset-x-0 before:top-0 before:h-1 before:bg-[image:var(--gold-sheen)] before:content-['']">
          <div className="mb-6 text-center space-y-2">
            <Typography.Title level={2} className="!mb-0 !font-serif !text-3xl">
              {title}
            </Typography.Title>
            {subtitle ? <Typography.Text className="text-ink-secondary text-sm">{subtitle}</Typography.Text> : null}
          </div>
          {children}
          {footer ? <div className="mt-5 text-center text-sm text-ink-secondary">{footer}</div> : null}
        </Card>
      </main>
    </div>
  );
}
