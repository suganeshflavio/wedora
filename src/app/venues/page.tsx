'use client';

import { App, DatePicker, Input, InputNumber, Pagination, Segmented, Select, Switch } from 'antd';
import type { Dayjs } from 'dayjs';
import { List, LocateFixed, Map as MapIcon, SlidersHorizontal, X } from 'lucide-react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import type { VenueAmenity, VenueCard as VenueCardData, VenueFoodType, VenueType } from '@wedora/shared-types';
import { VenueCard } from '@/components/venues/venue-card';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/state-feedback';
import { WedoraButton } from '@/components/ui/wedora-button';
import { useHasSession, useShortlist, useToggleShortlist, useVenueCities, useVenueSearch } from '@/hooks/use-venues';
import { AMENITY_LABELS, FOOD_TYPE_LABELS, VENUE_TYPE_LABELS, options } from '@/lib/venues';
import type { VenueSearchParams } from '@/services/venues.service';

const VenueMap = dynamic(() => import('@/components/venues/venue-map').then((m) => m.VenueMap), {
  ssr: false,
  loading: () => <div className="h-[420px] animate-pulse rounded-2xl bg-subtle" />,
});

const PAGE_SIZE = 12;

type Sort = NonNullable<VenueSearchParams['sort']>;

export default function VenuesDirectoryPage() {
  const { message } = App.useApp();
  const router = useRouter();
  const signedIn = useHasSession();

  const [q, setQ] = useState('');
  const [search, setSearch] = useState('');
  const [city, setCity] = useState<string | undefined>();
  const [type, setType] = useState<VenueType | undefined>();
  const [guests, setGuests] = useState<number | null>(null);
  const [maxRent, setMaxRent] = useState<number | null>(null);
  const [maxPlate, setMaxPlate] = useState<number | null>(null);
  const [food, setFood] = useState<VenueFoodType | undefined>();
  const [amenities, setAmenities] = useState<VenueAmenity[]>([]);
  const [date, setDate] = useState<Dayjs | null>(null);
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [sort, setSort] = useState<Sort>('recommended');
  const [near, setNear] = useState<{ latitude: number; longitude: number } | null>(null);
  const [radiusKm, setRadiusKm] = useState(25);
  const [locating, setLocating] = useState(false);
  const [page, setPage] = useState(1);
  const [view, setView] = useState<'list' | 'map'>('list');
  const [showFilters, setShowFilters] = useState(false);

  const params: VenueSearchParams = useMemo(
    () => ({
      q: search || undefined,
      city: near ? undefined : city,
      type,
      minCapacity: guests ?? undefined,
      maxRent: maxRent ?? undefined,
      maxPlatePrice: maxPlate ?? undefined,
      food,
      amenities: amenities.length ? amenities.join(',') : undefined,
      date: date ? date.format('YYYY-MM-DD') : undefined,
      verifiedOnly: verifiedOnly || undefined,
      lat: near ? Number(near.latitude.toFixed(5)) : undefined,
      lng: near ? Number(near.longitude.toFixed(5)) : undefined,
      radiusKm: near ? radiusKm : undefined,
      sort,
      page,
      limit: view === 'map' ? 50 : PAGE_SIZE,
    }),
    [search, city, type, guests, maxRent, maxPlate, food, amenities, date, verifiedOnly, near, radiusKm, sort, page, view],
  );

  const { data, isLoading, isError, error, refetch, isFetching } = useVenueSearch(params);
  const { data: cities } = useVenueCities();
  const { data: shortlist } = useShortlist(signedIn);
  const toggle = useToggleShortlist();
  const shortlisted = new Set((shortlist ?? []).map((v) => v.id));

  const resetPage = <T,>(setter: (v: T) => void) => (v: T) => {
    setter(v);
    setPage(1);
  };

  const locate = () => {
    if (!('geolocation' in navigator)) {
      void message.error('Your browser cannot share your location. Pick a city instead.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        setNear({ latitude: pos.coords.latitude, longitude: pos.coords.longitude });
        setCity(undefined);
        setSort('distance');
        setPage(1);
      },
      () => {
        setLocating(false);
        void message.warning('Location permission was denied. Pick a city instead.');
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 5 * 60 * 1000 },
    );
  };

  const onToggleShortlist = (venue: VenueCardData, next: boolean) => {
    if (!signedIn) {
      router.push(`/signin?next=${encodeURIComponent('/venues')}`);
      return;
    }
    toggle.mutate(
      { venue, shortlisted: next },
      { onSuccess: () => void message.success(next ? 'Added to your shortlist' : 'Removed from your shortlist') },
    );
  };

  const activeFilters =
    [type, guests, maxRent, maxPlate, food, date, verifiedOnly || undefined].filter((v) => v !== undefined && v !== null)
      .length + amenities.length;

  const clearFilters = () => {
    setType(undefined);
    setGuests(null);
    setMaxRent(null);
    setMaxPlate(null);
    setFood(undefined);
    setAmenities([]);
    setDate(null);
    setVerifiedOnly(false);
    setPage(1);
  };

  const items = data?.items ?? [];
  const mapPoints = items
    .filter((v) => v.latitude !== null && v.longitude !== null)
    .map((v) => ({ id: v.id, latitude: v.latitude as number, longitude: v.longitude as number, label: v.name, href: `/venues/${v.slug}` }));

  return (
    <div className="space-y-6">
      <header className="space-y-2 text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">Event Halls &amp; Venues</p>
        <h1 className="font-serif text-3xl font-semibold text-ink sm:text-4xl">Find your marriage hall</h1>
        <p className="mx-auto max-w-2xl text-sm text-ink-secondary">
          Marriage halls, banquet halls, lawns and resorts near you, with capacity, prices and booked dates in one place.
        </p>
      </header>

      <section className="space-y-3 rounded-2xl border border-border-subtle bg-surface p-4 shadow-[var(--shadow-soft)]">
        <div className="flex flex-col gap-2 md:flex-row">
          <Input.Search
            size="large"
            allowClear
            placeholder="Search by hall name or area"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onSearch={(value) => {
              setSearch(value.trim());
              setPage(1);
            }}
            className="md:flex-1"
          />
          <Select
            size="large"
            allowClear
            showSearch
            placeholder="City"
            value={near ? undefined : city}
            disabled={Boolean(near)}
            onChange={resetPage(setCity)}
            options={(cities ?? []).map((c) => ({ value: c.city, label: `${c.city} (${c.venueCount})` }))}
            className="md:w-56"
          />
          {near ? (
            <div className="flex items-center gap-2">
              <Select
                size="large"
                value={radiusKm}
                onChange={resetPage(setRadiusKm)}
                options={[5, 10, 25, 50, 100].map((km) => ({ value: km, label: `Within ${km} km` }))}
                className="w-36"
              />
              <WedoraButton
                variant="outline"
                className="h-10"
                onClick={() => {
                  setNear(null);
                  setSort('recommended');
                  setPage(1);
                }}
              >
                <X className="h-4 w-4" /> Near me
              </WedoraButton>
            </div>
          ) : (
            <WedoraButton variant="primary" className="h-10" onClick={locate} disabled={locating}>
              <LocateFixed className="h-4 w-4" />
              {locating ? 'Finding you…' : 'Near me'}
            </WedoraButton>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setShowFilters((s) => !s)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-border-subtle px-3 py-1.5 text-sm text-ink-secondary hover:text-ink"
          >
            <SlidersHorizontal className="h-4 w-4" />
            Filters{activeFilters ? ` (${activeFilters})` : ''}
          </button>
          <div className="flex items-center gap-2">
            <Select
              value={sort}
              onChange={resetPage(setSort)}
              className="w-44"
              options={[
                { value: 'recommended', label: 'Recommended' },
                ...(near ? [{ value: 'distance', label: 'Nearest first' }] : []),
                { value: 'price_low', label: 'Price: low to high' },
                { value: 'price_high', label: 'Price: high to low' },
                { value: 'capacity', label: 'Biggest first' },
                { value: 'rating', label: 'Top rated' },
              ]}
            />
            <Segmented
              value={view}
              onChange={(v) => {
                setView(v as 'list' | 'map');
                setPage(1);
              }}
              options={[
                { value: 'list', label: <span className="flex items-center gap-1"><List className="h-4 w-4" />List</span> },
                { value: 'map', label: <span className="flex items-center gap-1"><MapIcon className="h-4 w-4" />Map</span> },
              ]}
            />
          </div>
        </div>

        {showFilters ? (
          <div className="grid gap-3 border-t border-border-subtle pt-3 sm:grid-cols-2 lg:grid-cols-4">
            <Field label="Venue type">
              <Select allowClear placeholder="Any" value={type} onChange={resetPage(setType)} options={options(VENUE_TYPE_LABELS)} />
            </Field>
            <Field label="Guests">
              <InputNumber min={0} step={50} placeholder="e.g. 500" value={guests} onChange={resetPage(setGuests)} className="w-full" />
            </Field>
            <Field label="Max hall rent (₹)">
              <InputNumber min={0} step={25000} placeholder="Any" value={maxRent} onChange={resetPage(setMaxRent)} className="w-full" formatter={(v) => (v ? Number(v).toLocaleString('en-IN') : '')} parser={(v) => Number((v ?? '').replace(/[^\d]/g, ''))} />
            </Field>
            <Field label="Max veg plate (₹)">
              <InputNumber min={0} step={50} placeholder="Any" value={maxPlate} onChange={resetPage(setMaxPlate)} className="w-full" />
            </Field>
            <Field label="Food">
              <Select allowClear placeholder="Any" value={food} onChange={resetPage(setFood)} options={options(FOOD_TYPE_LABELS)} />
            </Field>
            <Field label="Available on">
              <DatePicker value={date} onChange={resetPage(setDate)} format="DD MMM YYYY" className="w-full" disabledDate={(d) => d.isBefore(new Date(), 'day')} />
            </Field>
            <Field label="Must have" className="sm:col-span-2">
              <Select mode="multiple" allowClear placeholder="AC, parking, guest rooms…" value={amenities} onChange={resetPage(setAmenities)} options={options(AMENITY_LABELS)} maxTagCount="responsive" />
            </Field>
            <label className="flex items-center gap-2 text-sm text-ink-secondary">
              <Switch size="small" checked={verifiedOnly} onChange={resetPage(setVerifiedOnly)} />
              Verified by Wedora only
            </label>
            {activeFilters ? (
              <button type="button" onClick={clearFilters} className="cursor-pointer text-left text-sm font-medium text-primary">
                Clear filters
              </button>
            ) : null}
          </div>
        ) : null}
      </section>

      {isLoading ? (
        <LoadingState label="Finding venues…" />
      ) : isError ? (
        <ErrorState message={error instanceof Error ? error.message : 'Could not load venues'} onRetry={() => void refetch()} />
      ) : items.length === 0 ? (
        <EmptyState
          title="No venues match yet"
          description={near ? 'Try a bigger distance, or clear some filters.' : 'Try another city or clear some filters.'}
          action={activeFilters ? <WedoraButton variant="outline" onClick={clearFilters}>Clear filters</WedoraButton> : undefined}
        />
      ) : (
        <>
          <p className="text-sm text-ink-secondary">
            {data?.meta.totalItems.toLocaleString('en-IN')} venue{data?.meta.totalItems === 1 ? '' : 's'}
            {near ? ` within ${radiusKm} km` : city ? ` in ${city}` : ''}
            {isFetching ? ' · updating…' : ''}
          </p>
          {view === 'map' ? (
            <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
              <VenueMap points={mapPoints} me={near} className="h-[480px]" />
              <ul className="max-h-[480px] space-y-2 overflow-y-auto pr-1">
                {items.map((v) => (
                  <li key={v.id}>
                    <a href={`/venues/${v.slug}`} className="block rounded-xl border border-border-subtle bg-surface p-3 hover:border-border-gold">
                      <p className="font-semibold text-ink">{v.name}</p>
                      <p className="text-xs text-ink-secondary">
                        {[v.area, v.city].filter(Boolean).join(', ')}
                        {v.distanceKm !== null ? ` · ${v.distanceKm} km` : ''}
                      </p>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((v) => (
                <VenueCard key={v.id} venue={v} shortlisted={shortlisted.has(v.id)} onToggleShortlist={onToggleShortlist} />
              ))}
            </div>
          )}
          {view === 'list' && data && data.meta.totalPages > 1 ? (
            <div className="flex justify-center pt-2">
              <Pagination
                current={page}
                pageSize={PAGE_SIZE}
                total={data.meta.totalItems}
                showSizeChanger={false}
                onChange={(p) => {
                  setPage(p);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}

function Field({ label, children, className = '' }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={`flex flex-col gap-1 ${className}`}>
      <span className="text-xs font-medium text-ink-secondary">{label}</span>
      {children}
    </div>
  );
}
