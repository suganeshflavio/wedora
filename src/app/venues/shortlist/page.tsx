'use client';

import { App } from 'antd';
import { Scale } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import type { VenueCard as VenueCardData } from '@wedora/shared-types';
import { SignInGate } from '@/components/venues/sign-in-gate';
import { VenueCard } from '@/components/venues/venue-card';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/state-feedback';
import { WedoraButton } from '@/components/ui/wedora-button';
import { useShortlist, useToggleShortlist } from '@/hooks/use-venues';

export default function ShortlistPage() {
  return (
    <SignInGate title="Your shortlist" description="Sign in to save venues you like and compare them side by side.">
      <Shortlist />
    </SignInGate>
  );
}

function Shortlist() {
  const { message } = App.useApp();
  const router = useRouter();
  const { data, isLoading, isError, refetch } = useShortlist();
  const toggle = useToggleShortlist();
  const [selected, setSelected] = useState<string[]>([]);

  const onSelect = (venue: VenueCardData) =>
    setSelected((s) => {
      if (s.includes(venue.id)) return s.filter((id) => id !== venue.id);
      if (s.length >= 4) {
        void message.info('You can compare up to 4 venues');
        return s;
      }
      return [...s, venue.id];
    });

  if (isLoading) return <LoadingState label="Loading your shortlist…" />;
  if (isError) return <ErrorState message="Could not load your shortlist" onRetry={() => void refetch()} />;
  if (!data?.length) {
    return (
      <EmptyState
        title="No venues shortlisted yet"
        description="Tap the heart on any venue to save it here."
        action={
          <Link href="/venues">
            <WedoraButton>Find venues</WedoraButton>
          </Link>
        }
      />
    );
  }

  return (
    <div className="space-y-4 pb-20">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="font-serif text-2xl font-semibold text-ink">Your shortlist</h1>
          <p className="text-sm text-ink-secondary">Tick 2 to 4 venues to compare them side by side.</p>
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {data.map((v) => (
          <VenueCard
            key={v.id}
            venue={v}
            shortlisted
            onToggleShortlist={(venue, next) => {
              setSelected((s) => s.filter((id) => id !== venue.id));
              toggle.mutate({ venue, shortlisted: next });
            }}
            selectable
            selected={selected.includes(v.id)}
            onSelect={onSelect}
          />
        ))}
      </div>
      {selected.length >= 2 ? (
        <div className="fixed inset-x-0 bottom-4 z-40 flex justify-center px-4">
          <WedoraButton className="shadow-xl" onClick={() => router.push(`/venues/compare?ids=${selected.join(',')}`)}>
            <Scale className="h-4 w-4" /> Compare {selected.length} venues
          </WedoraButton>
        </div>
      ) : null}
    </div>
  );
}
