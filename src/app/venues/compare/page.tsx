'use client';

import { BadgeCheck, Building2, Check, Minus } from 'lucide-react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, type ReactNode } from 'react';
import type { VenueAmenity, VenueDetail } from '@wedora/shared-types';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/state-feedback';
import { WedoraButton } from '@/components/ui/wedora-button';
import { useCompareVenues } from '@/hooks/use-venues';
import { AMENITY_LABELS, FOOD_TYPE_LABELS, formatRupees, venuePhotoSrc } from '@/lib/venues';

export default function ComparePage() {
  return (
    <Suspense fallback={<LoadingState />}>
      <Compare />
    </Suspense>
  );
}

function Compare() {
  const ids = (useSearchParams().get('ids') ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 4);
  const { data, isLoading, isError, refetch } = useCompareVenues(ids);

  if (!ids.length) {
    return (
      <EmptyState
        title="Pick venues to compare"
        description="Choose 2 to 4 venues from your shortlist."
        action={
          <Link href="/venues/shortlist">
            <WedoraButton>Open shortlist</WedoraButton>
          </Link>
        }
      />
    );
  }
  if (isLoading) return <LoadingState label="Comparing venues…" />;
  if (isError || !data) return <ErrorState message="Could not load these venues" onRetry={() => void refetch()} />;

  const amenities = Array.from(new Set(data.flatMap((v) => v.amenities))).sort() as VenueAmenity[];
  const cheapest = (pick: (v: VenueDetail) => number | null) => {
    const values = data.map(pick).filter((n): n is number => n !== null);
    return values.length > 1 ? Math.min(...values) : null;
  };
  const minRent = cheapest((v) => v.rentalPriceRupees);
  const minPlate = cheapest((v) => v.vegPlateRupees);
  const maxCap = Math.max(...data.map((v) => Math.max(v.capacitySeating ?? 0, v.capacityFloating ?? 0)));

  const rows: { key?: string; label: string; cell: (v: VenueDetail) => ReactNode }[] = [
    { label: 'Type', cell: (v) => v.venueTypeLabel },
    { label: 'Area', cell: (v) => [v.area, v.city].filter(Boolean).join(', ') },
    {
      label: 'Seated / floating',
      cell: (v) => {
        const cap = Math.max(v.capacitySeating ?? 0, v.capacityFloating ?? 0);
        return (
          <span className={cap === maxCap && data.length > 1 ? 'font-semibold text-primary' : ''}>
            {v.capacitySeating?.toLocaleString('en-IN') ?? '—'} / {v.capacityFloating?.toLocaleString('en-IN') ?? '—'}
          </span>
        );
      },
    },
    {
      label: 'Hall rent',
      cell: (v) => <span className={v.rentalPriceRupees === minRent ? 'font-semibold text-primary' : ''}>{formatRupees(v.rentalPriceRupees)}</span>,
    },
    {
      label: 'Veg plate',
      cell: (v) => <span className={v.vegPlateRupees === minPlate ? 'font-semibold text-primary' : ''}>{formatRupees(v.vegPlateRupees)}</span>,
    },
    { label: 'Non-veg plate', cell: (v) => formatRupees(v.nonvegPlateRupees) },
    { label: 'Food', cell: (v) => FOOD_TYPE_LABELS[v.foodType] },
    { label: 'Halls', cell: (v) => (v.halls.length ? v.halls.map((h) => h.name).join(', ') : '—') },
    { label: 'Guest rooms', cell: (v) => v.guestRooms ?? '—' },
    { label: 'Parking', cell: (v) => (v.parkingCapacity ? `${v.parkingCapacity} cars` : '—') },
    { label: 'Verified', cell: (v) => (v.isVerified ? <BadgeCheck className="h-4 w-4 text-gold" /> : <Minus className="h-4 w-4 text-ink-muted" />) },
    ...amenities.map((a) => ({
      key: `amenity-${a}`,
      label: AMENITY_LABELS[a] ?? a,
      cell: (v: VenueDetail) => (v.amenities.includes(a) ? <Check className="h-4 w-4 text-gold" /> : <Minus className="h-4 w-4 text-ink-muted" />),
    })),
  ];

  return (
    <div className="space-y-4">
      <h1 className="font-serif text-2xl font-semibold text-ink">Compare venues</h1>
      <div className="overflow-x-auto rounded-2xl border border-border-subtle bg-surface">
        <table className="w-full min-w-[640px] table-fixed text-sm">
          <thead>
            <tr>
              <th className="w-40 p-3" />
              {data.map((v) => {
                const cover = venuePhotoSrc(v.coverPhotoUrl);
                return (
                  <th key={v.id} className="p-3 text-left align-top" style={{ width: `${Math.floor(100 / data.length)}%` }}>
                    <Link href={`/venues/${v.slug}`} className="block space-y-2">
                      <div className="aspect-[4/3] overflow-hidden rounded-xl bg-subtle">
                        {cover ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={cover} alt="" className="h-full w-full object-cover" />
                        ) : (
                          <div className="flex h-full items-center justify-center">
                            <Building2 className="h-8 w-8 text-gold/60" />
                          </div>
                        )}
                      </div>
                      <span className="block font-serif text-base font-semibold text-ink hover:text-primary">{v.name}</span>
                    </Link>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.key ?? row.label} className="border-t border-border-subtle">
                <th className="bg-subtle/60 p-3 text-left text-xs font-medium text-ink-muted">{row.label}</th>
                {data.map((v) => (
                  <td key={v.id} className="p-3 text-ink-secondary">
                    {row.cell(v)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
