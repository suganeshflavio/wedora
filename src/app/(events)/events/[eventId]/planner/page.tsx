'use client';

import { Button, Result } from 'antd';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { BrandLogo } from '@/components/brand/brand-logo';
import { Toran } from '@/components/brand/ornaments';
import { ThemeToggle } from '@/components/brand/theme-toggle';
import { WorldBackdrop, WorldGate } from '@/components/brand/worlds';
import { EventPlanner } from '@/components/planner/event-planner';
import { LoadingState } from '@/components/ui/state-feedback';
import { useCurrentPrincipal } from '@/hooks/use-auth';

export default function EventPlannerPage() {
  const { eventId } = useParams<{ eventId: string }>();
  const { data: principal, isLoading } = useCurrentPrincipal();

  // Couples come from their studio, the event team from the organisation event page.
  const isTeam = Boolean(principal?.organisations.length);
  const backHref = isTeam ? `/organisation/events/${eventId}` : `/couple/events/${eventId}`;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-canvas p-8">
        <LoadingState label="Checking access…" />
      </div>
    );
  }
  if (!principal) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas p-6">
        <Result
          status="403"
          title="Sign in to plan this wedding"
          subTitle="The couple and their event team can use the wedding planner."
          extra={
            <Link href={`/login?next=${encodeURIComponent(`/events/${eventId}/planner`)}`}>
              <Button type="primary">Sign in</Button>
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-canvas text-ink">
      <WorldBackdrop world="planner" />
      <WorldGate world="planner" />
      <header className="sticky top-0 z-20 border-b border-border-subtle bg-surface px-4 py-3.5 sm:px-6">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <BrandLogo size="sm" showWordmark href="/" />
            <Link href={backHref}>
              <Button size="small" icon={<ArrowLeft className="h-3.5 w-3.5" />}>
                Back
              </Button>
            </Link>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/venues">
              <Button size="small">Venues</Button>
            </Link>
            <ThemeToggle />
          </div>
        </div>
        <Toran className="absolute inset-x-0 top-full h-6 w-full opacity-70" flowers={17} />
      </header>
      <main className="relative mx-auto max-w-5xl p-4 pt-8 sm:p-6 sm:pt-10 lg:p-8 lg:pt-12">
        <EventPlanner eventId={eventId} />
      </main>
    </div>
  );
}
