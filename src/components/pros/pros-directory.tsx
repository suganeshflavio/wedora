'use client';

import { App, DatePicker, Input, InputNumber, Pagination, Select, Switch } from 'antd';
import type { Dayjs } from 'dayjs';
import { LocateFixed, SlidersHorizontal, X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import type { ProCard as ProCardData, ProCategory, ProService } from '@wedora/shared-types';
import { ProCard } from '@/components/pros/pro-card';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/state-feedback';
import { WedoraButton } from '@/components/ui/wedora-button';
import { useProCities, useProSearch, useProShortlist, useToggleProShortlist } from '@/hooks/use-pros';
import { useHasSession } from '@/hooks/use-venues';
import { PRO_CATEGORIES } from '@/lib/pros';
import type { ProSearchParams } from '@/services/pros.service';

const PAGE_SIZE = 12;
type Sort = NonNullable<ProSearchParams['sort']>;

export function ProsDirectory({ category }: { category: ProCategory }) {
  const config = PRO_CATEGORIES[category];
  const { message } = App.useApp();
  const router = useRouter();
  const signedIn = useHasSession();

  const [q, setQ] = useState('');
  const [search, setSearch] = useState('');
  const [city, setCity] = useState<string | undefined>();
  const [services, setServices] = useState<ProService[]>([]);
  const [maxPrice, setMaxPrice] = useState<number | null>(null);
  const [date, setDate] = useState<Dayjs | null>(null);
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [sort, setSort] = useState<Sort>('recommended');
  const [near, setNear] = useState<{ latitude: number; longitude: number } | null>(null);
  const [radiusKm, setRadiusKm] = useState(50);
  const [locating, setLocating] = useState(false);
  const [page, setPage] = useState(1);
  const [showFilters, setShowFilters] = useState(false);

  const params: ProSearchParams = useMemo(
    () => ({
      category,
      q: search || undefined,
      city: near ? undefined : city,
      service: services.length ? services.join(',') : undefined,
      maxPrice: maxPrice ?? undefined,
      date: date ? date.format('YYYY-MM-DD') : undefined,
      verifiedOnly: verifiedOnly || undefined,
      lat: near ? Number(near.latitude.toFixed(5)) : undefined,
      lng: near ? Number(near.longitude.toFixed(5)) : undefined,
      radiusKm: near ? radiusKm : undefined,
      sort,
      page,
      limit: PAGE_SIZE,
    }),
    [category, search, city, services, maxPrice, date, verifiedOnly, near, radiusKm, sort, page],
  );

  const { data, isLoading, isError, error, refetch, isFetching } = useProSearch(params);
  const { data: cities } = useProCities(category);
  const { data: shortlist } = useProShortlist(signedIn);
  const toggle = useToggleProShortlist();
  const shortlisted = new Set((shortlist ?? []).map((p) => p.id));

  const resetPage = <T,>(setter: (v: T) => void) => (v: T) => {
    setter(v);
    setPage(1);
  };

  const toggleService = (s: ProService) => {
    setServices((cur) => (cur.includes(s) ? cur.filter((x) => x !== s) : [...cur, s]));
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

  const onToggleShortlist = (pro: ProCardData, next: boolean) => {
    if (!signedIn) {
      router.push(`/signin?next=${encodeURIComponent(config.path)}`);
      return;
    }
    toggle.mutate(
      { pro, shortlisted: next },
      { onSuccess: () => void message.success(next ? 'Added to your shortlist' : 'Removed from your shortlist') },
    );
  };

  const activeFilters = [maxPrice, date, verifiedOnly || undefined].filter((v) => v !== undefined && v !== null).length + services.length;
  const clearFilters = () => {
    setServices([]);
    setMaxPrice(null);
    setDate(null);
    setVerifiedOnly(false);
    setPage(1);
  };

  const items = data?.items ?? [];
  const serviceOptions = Object.entries(config.serviceLabels).map(([value, label]) => ({ value: value as ProService, label }));

  return (
    <div className="space-y-6">
      <header className="space-y-2 text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">{config.title}</p>
        <h1 className="font-serif text-3xl font-semibold text-ink sm:text-4xl">{config.heading}</h1>
        <p className="mx-auto max-w-2xl text-sm text-ink-secondary">{config.intro}</p>
      </header>

      <section className="space-y-3 rounded-2xl border border-border-subtle bg-surface p-4 shadow-[var(--shadow-soft)]">
        <div className="flex flex-col gap-2 md:flex-row">
          <Input.Search
            size="large"
            allowClear
            placeholder={`Search ${config.shortTitle.toLowerCase()} by name or area`}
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
            options={(cities ?? []).map((c) => ({ value: c.city, label: `${c.city} (${c.proCount})` }))}
            className="md:w-56"
          />
          {near ? (
            <div className="flex items-center gap-2">
              <Select
                size="large"
                value={radiusKm}
                onChange={resetPage(setRadiusKm)}
                options={[10, 25, 50, 100, 250].map((km) => ({ value: km, label: `Within ${km} km` }))}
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

        <div className="flex flex-wrap gap-2" role="group" aria-label="Quick filters">
          {config.quickServices.map((s) => {
            const on = services.includes(s);
            return (
              <button
                key={s}
                type="button"
                aria-pressed={on}
                onClick={() => toggleService(s)}
                className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition ${
                  on ? 'border-transparent bg-[image:var(--brand-gradient)] text-white' : 'border-border-subtle text-ink-secondary hover:border-border-gold hover:text-ink'
                }`}
              >
                {config.serviceLabels[s]}
              </button>
            );
          })}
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
          <Select
            value={sort}
            onChange={resetPage(setSort)}
            className="w-48"
            options={[
              { value: 'recommended', label: 'Recommended' },
              ...(near ? [{ value: 'distance', label: 'Nearest first' }] : []),
              { value: 'rating', label: 'Top rated' },
              { value: 'experience', label: 'Most experienced' },
              { value: 'price_low', label: 'Price: low to high' },
              { value: 'price_high', label: 'Price: high to low' },
            ]}
          />
        </div>

        {showFilters ? (
          <div className="grid gap-3 border-t border-border-subtle pt-3 sm:grid-cols-2 lg:grid-cols-4">
            <Field label="Services" className="sm:col-span-2">
              <Select mode="multiple" allowClear placeholder="Any" value={services} onChange={resetPage(setServices)} options={serviceOptions} maxTagCount="responsive" />
            </Field>
            <Field label="Starting price up to (₹)">
              <InputNumber<number>
                min={0}
                step={5000}
                placeholder="Any"
                value={maxPrice}
                onChange={resetPage(setMaxPrice)}
                className="w-full"
                formatter={(v) => (v ? Number(v).toLocaleString('en-IN') : '')}
                parser={(v) => Number((v ?? '').replace(/[^\d]/g, ''))}
              />
            </Field>
            <Field label="Free on">
              <DatePicker value={date} onChange={resetPage(setDate)} format="DD MMM YYYY" className="w-full" disabledDate={(d) => d.isBefore(new Date(), 'day')} />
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
        <LoadingState label={`Finding ${config.shortTitle.toLowerCase()}…`} />
      ) : isError ? (
        <ErrorState message={error instanceof Error ? error.message : 'Could not load listings'} onRetry={() => void refetch()} />
      ) : items.length === 0 ? (
        <EmptyState
          title="No matches yet"
          description={near ? 'Try a bigger distance, or clear some filters.' : 'Try another city or clear some filters.'}
          action={activeFilters ? <WedoraButton variant="outline" onClick={clearFilters}>Clear filters</WedoraButton> : undefined}
        />
      ) : (
        <>
          <p className="text-sm text-ink-secondary">
            {data?.meta.totalItems.toLocaleString('en-IN')} {data?.meta.totalItems === 1 ? config.singular : `${config.singular}s`}
            {near ? ` within ${radiusKm} km` : city ? ` in ${city}` : ''}
            {isFetching ? ' · updating…' : ''}
          </p>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((p, i) => (
              <div key={p.id} className="wedora-card-rise" style={{ animationDelay: `${Math.min(i, 8) * 50}ms` }}>
                <ProCard pro={p} shortlisted={shortlisted.has(p.id)} onToggleShortlist={onToggleShortlist} />
              </div>
            ))}
          </div>
          {data && data.meta.totalPages > 1 ? (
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
