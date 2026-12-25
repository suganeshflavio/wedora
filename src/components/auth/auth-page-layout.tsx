import { Card, Typography } from 'antd';
import type { ReactNode } from 'react';
import { BrandLogo } from '@/components/brand/brand-logo';
import { CornerFlourish, Diya, Kalash, Mandala, OrnamentDivider, Toran } from '@/components/brand/ornaments';
import { ThemeToggle } from '@/components/brand/theme-toggle';

/** Shared chrome for sign-in, set-password and forgot-password pages. */
export function AuthPageLayout({
  title,
  subtitle,
  children,
  footer,
  emblem,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  /** Optional art shown as a medallion above the title. */
  emblem?: ReactNode;
}) {
  return (
    <div className="min-h-screen bg-canvas flex flex-col">
      <header className="relative z-10 flex items-center justify-between border-b border-border-subtle bg-surface/80 px-4 py-4 backdrop-blur-md sm:px-6">
        <BrandLogo size="sm" showWordmark href="/" />
        <ThemeToggle />
        <Toran className="absolute inset-x-0 top-full h-7 w-full opacity-75" flowers={17} />
      </header>

      <main className="wedora-rangoli-bg relative flex flex-1 items-center justify-center overflow-hidden p-4 pt-14 sm:p-6 sm:pt-16">
        {/* Traditional backdrop: slow mandalas, kalash and diya */}
        <div aria-hidden className="pointer-events-none absolute inset-0">
          <Mandala className="wedora-spin-slow absolute -left-32 top-1/2 h-[30rem] w-[30rem] -translate-y-1/2 opacity-[0.1]" />
          <Mandala className="wedora-spin-slow absolute -right-40 -top-24 h-[26rem] w-[26rem] opacity-[0.08]" />
          <div className="absolute left-1/2 top-1/2 h-[26rem] w-[26rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-gold/10 blur-3xl" />
          <Kalash className="absolute bottom-6 left-6 hidden h-32 w-28 opacity-70 md:block" />
          <Diya className="wedora-float absolute bottom-8 right-8 hidden h-20 w-24 opacity-80 md:block" />
        </div>
        <Card className="relative w-full max-w-md overflow-hidden border-border-gold/50 bg-surface shadow-[var(--shadow-gold)] before:absolute before:inset-x-0 before:top-0 before:h-1 before:bg-[image:var(--gold-sheen)] before:content-['']">
          <CornerFlourish className="absolute left-1.5 top-2.5 h-10 w-10 opacity-50" />
          <CornerFlourish className="absolute right-1.5 top-2.5 h-10 w-10 rotate-90 opacity-50" />
          <div className="relative mb-6 space-y-2 text-center">
            {emblem ? <div className="mx-auto -mt-1 mb-3 h-24 w-24 drop-shadow-md sm:h-28 sm:w-28">{emblem}</div> : null}
            <Typography.Title level={2} className="!mb-0 !font-serif !text-3xl">
              {title}
            </Typography.Title>
            {subtitle ? <Typography.Text className="text-ink-secondary text-sm">{subtitle}</Typography.Text> : null}
            <OrnamentDivider className="mx-auto h-5 w-48 opacity-80" />
          </div>
          {children}
          {footer ? <div className="mt-5 text-center text-sm text-ink-secondary">{footer}</div> : null}
        </Card>
      </main>
    </div>
  );
}
