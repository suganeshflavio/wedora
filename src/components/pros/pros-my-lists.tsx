'use client';

import { App } from 'antd';
import { CalendarDays, MessageSquareReply, Package, Users } from 'lucide-react';
import Link from 'next/link';
import type { ProCard as ProCardData, ProCategory } from '@wedora/shared-types';
import { ProCard } from '@/components/pros/pro-card';
import { SignInGate } from '@/components/venues/sign-in-gate';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/state-feedback';
import { WedoraButton } from '@/components/ui/wedora-button';
import { useMyProEnquiries, useProShortlist, useToggleProShortlist } from '@/hooks/use-pros';
import { formatDate } from '@/lib/format';
import { PRO_CATEGORIES, PRO_ENQUIRY_STATUS_STYLES, SERVICE_LABELS } from '@/lib/pros';
import { formatRupees } from '@/lib/venues';

export function ProsShortlistPage({ category }: { category: ProCategory }) {
  const config = PRO_CATEGORIES[category];
  return (
    <SignInGate title="Your shortlist" description={`Sign in to save ${config.singular}s you like.`}>
      <Shortlist category={category} />
    </SignInGate>
  );
}

function Shortlist({ category }: { category: ProCategory }) {
  const config = PRO_CATEGORIES[category];
  const { message } = App.useApp();
  const { data, isLoading, isError, refetch } = useProShortlist();
  const toggle = useToggleProShortlist();
  const items = (data ?? []).filter((p) => p.category === category);

  if (isLoading) return <LoadingState label="Loading your shortlist…" />;
  if (isError) return <ErrorState message="Could not load your shortlist" onRetry={() => void refetch()} />;
  if (!items.length) {
    return (
      <EmptyState
        title="Nothing shortlisted yet"
        description={`Tap the heart on any ${config.singular} to save them here.`}
        action={
          <Link href={config.path}>
            <WedoraButton>Browse {config.title}</WedoraButton>
          </Link>
        }
      />
    );
  }
  const onToggle = (pro: ProCardData, next: boolean) =>
    toggle.mutate({ pro, shortlisted: next }, { onSuccess: () => void message.success(next ? 'Added to your shortlist' : 'Removed from your shortlist') });
  return (
    <div className="space-y-4">
      <h1 className="font-serif text-2xl font-semibold text-ink">Your shortlist</h1>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((p) => (
          <ProCard key={p.id} pro={p} shortlisted onToggleShortlist={onToggle} />
        ))}
      </div>
    </div>
  );
}

export function ProsEnquiriesPage({ category }: { category: ProCategory }) {
  return (
    <SignInGate title="My enquiries" description="Sign in to see the enquiries you have sent.">
      <Enquiries category={category} />
    </SignInGate>
  );
}

function Enquiries({ category }: { category: ProCategory }) {
  const config = PRO_CATEGORIES[category];
  const { data, isLoading, isError, refetch } = useMyProEnquiries();
  const items = (data ?? []).filter((e) => e.pro.category === category);

  if (isLoading) return <LoadingState label="Loading your enquiries…" />;
  if (isError) return <ErrorState message="Could not load your enquiries" onRetry={() => void refetch()} />;
  if (!items.length) {
    return (
      <EmptyState
        title="No enquiries yet"
        description={`Open a ${config.singular} and send an enquiry to check your date.`}
        action={
          <Link href={config.path}>
            <WedoraButton>Browse {config.title}</WedoraButton>
          </Link>
        }
      />
    );
  }
  return (
    <div className="space-y-3">
      <h1 className="font-serif text-2xl font-semibold text-ink">My enquiries</h1>
      {items.map((e) => (
        <article key={e.id} className="space-y-2 rounded-2xl border border-border-subtle bg-surface p-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <Link href={`${config.path}/${e.pro.slug}`} className="font-serif text-lg font-semibold text-ink hover:text-primary">
                {e.pro.name}
              </Link>
              <p className="text-xs text-ink-muted">
                {e.pro.city} · sent {formatDate(e.createdAt)}
              </p>
            </div>
            <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${PRO_ENQUIRY_STATUS_STYLES[e.status]}`}>{e.statusLabel}</span>
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-secondary">
            {e.eventDate ? (
              <span className="flex items-center gap-1">
                <CalendarDays className="h-3.5 w-3.5" /> Wedding {formatDate(e.eventDate)}
                {e.eventCity ? ` · ${e.eventCity}` : ''}
              </span>
            ) : null}
            {e.packageName ? (
              <span className="flex items-center gap-1">
                <Package className="h-3.5 w-3.5" /> {e.packageName}
              </span>
            ) : null}
            {e.peopleCount ? (
              <span className="flex items-center gap-1">
                <Users className="h-3.5 w-3.5" /> {e.peopleCount} people
              </span>
            ) : null}
            {e.budgetRupees ? <span>Budget {formatRupees(e.budgetRupees)}</span> : null}
          </div>
          {e.services.length ? (
            <div className="flex flex-wrap gap-1">
              {e.services.map((s) => (
                <span key={s} className="rounded-full bg-surface-tinted px-2 py-0.5 text-[11px] text-ink-secondary">
                  {SERVICE_LABELS[s] ?? s}
                </span>
              ))}
            </div>
          ) : null}
          {e.message ? <p className="text-sm text-ink-secondary">{e.message}</p> : null}
          {e.adminReply ? (
            <p className="flex items-start gap-2 rounded-xl bg-surface-tinted p-3 text-sm text-ink">
              <MessageSquareReply className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
              {e.adminReply}
            </p>
          ) : null}
        </article>
      ))}
    </div>
  );
}
