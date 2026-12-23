'use client';

import { CalendarDays, MessageSquareReply, Users } from 'lucide-react';
import Link from 'next/link';
import { SignInGate } from '@/components/venues/sign-in-gate';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/state-feedback';
import { WedoraButton } from '@/components/ui/wedora-button';
import { useMyEnquiries } from '@/hooks/use-venues';
import { formatDate } from '@/lib/format';
import { ENQUIRY_STATUS_STYLES } from '@/lib/venues';

export default function MyEnquiriesPage() {
  return (
    <SignInGate title="My enquiries" description="Sign in to see the enquiries and site visits you have requested.">
      <Enquiries />
    </SignInGate>
  );
}

function Enquiries() {
  const { data, isLoading, isError, refetch } = useMyEnquiries();
  if (isLoading) return <LoadingState label="Loading your enquiries…" />;
  if (isError) return <ErrorState message="Could not load your enquiries" onRetry={() => void refetch()} />;
  if (!data?.length) {
    return (
      <EmptyState
        title="No enquiries yet"
        description="Open a venue and tap Send enquiry to check your date."
        action={
          <Link href="/venues">
            <WedoraButton>Find venues</WedoraButton>
          </Link>
        }
      />
    );
  }
  return (
    <div className="space-y-3">
      <h1 className="font-serif text-2xl font-semibold text-ink">My enquiries</h1>
      {data.map((e) => (
        <article key={e.id} className="space-y-2 rounded-2xl border border-border-subtle bg-surface p-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <Link href={`/venues/${e.venue.slug}`} className="font-serif text-lg font-semibold text-ink hover:text-primary">
                {e.venue.name}
              </Link>
              <p className="text-xs text-ink-muted">
                {[e.venue.area, e.venue.city].filter(Boolean).join(', ')} · sent {formatDate(e.createdAt)}
              </p>
            </div>
            <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${ENQUIRY_STATUS_STYLES[e.status]}`}>{e.statusLabel}</span>
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-secondary">
            {e.eventDate ? (
              <span className="flex items-center gap-1">
                <CalendarDays className="h-3.5 w-3.5" /> Wedding {formatDate(e.eventDate)}
              </span>
            ) : null}
            {e.guestCount ? (
              <span className="flex items-center gap-1">
                <Users className="h-3.5 w-3.5" /> {e.guestCount} guests
              </span>
            ) : null}
            {e.wantsSiteVisit ? <span>Site visit {e.preferredVisitDate ? `on ${formatDate(e.preferredVisitDate)}` : 'requested'}</span> : null}
          </div>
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
