'use client';

import dayjs from 'dayjs';
import { CheckCircle2, MapPin, Printer, User } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useMemo } from 'react';
import type { RunSheetEntry } from '@wedora/shared-types';
import { ErrorState, LoadingState } from '@/components/ui/state-feedback';
import { usePublicRunSheet } from '@/hooks/use-venues';
import { formatDate } from '@/lib/format';

export default function PublicRunSheetPage() {
  const { token } = useParams<{ token: string }>();
  const { data, isLoading, isError } = usePublicRunSheet(token);

  const days = useMemo(() => {
    const groups = new Map<string, RunSheetEntry[]>();
    for (const item of data?.items ?? []) {
      const key = dayjs(item.startsAt).format('YYYY-MM-DD');
      groups.set(key, [...(groups.get(key) ?? []), item]);
    }
    return [...groups.entries()];
  }, [data]);

  if (isLoading) return <LoadingState label="Loading run sheet…" />;
  if (isError || !data) {
    return (
      <div className="mx-auto max-w-lg p-6">
        <ErrorState title="Link not available" message="This run sheet link has been turned off or is incorrect. Ask the couple for a new link." />
      </div>
    );
  }

  const now = dayjs();
  return (
    <main className="mx-auto max-w-3xl space-y-5 px-4 py-6 print:py-0">
      <header className="rounded-2xl bg-[image:var(--brand-gradient)] p-5 text-white print:bg-none print:p-0 print:text-black">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-white/80 print:text-black">Day-of run sheet</p>
        <h1 className="mt-1 font-serif text-2xl font-semibold">{data.event.coupleNames}</h1>
        <p className="text-sm text-white/85 print:text-black">
          {formatDate(data.event.weddingDate)}
          {data.event.venueName ? ` · ${data.event.venueName}${data.event.venueCity ? `, ${data.event.venueCity}` : ''}` : ''}
        </p>
        <button
          type="button"
          onClick={() => window.print()}
          className="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-white/15 px-3 py-1.5 text-xs font-medium backdrop-blur hover:bg-white/25 print:hidden"
        >
          <Printer className="h-4 w-4" /> Print
        </button>
      </header>

      {days.length === 0 ? (
        <p className="rounded-2xl border border-border-subtle bg-surface p-6 text-center text-sm text-ink-secondary">The couple has not added the timeline yet.</p>
      ) : (
        days.map(([day, items]) => (
          <section key={day} className="overflow-hidden rounded-2xl border border-border-subtle bg-surface print:break-inside-avoid">
            <h2 className="border-b border-border-subtle bg-subtle px-4 py-2 text-sm font-semibold text-ink">{dayjs(day).format('dddd, D MMMM YYYY')}</h2>
            <ol>
              {items.map((r) => {
                const live = !r.done && now.isAfter(dayjs(r.startsAt)) && r.endsAt !== null && now.isBefore(dayjs(r.endsAt));
                return (
                  <li key={r.id} className={`flex gap-3 border-t border-border-subtle px-4 py-3 first:border-t-0 ${live ? 'bg-surface-tinted' : ''}`}>
                    <div className="w-20 shrink-0 text-sm font-semibold text-ink">
                      {dayjs(r.startsAt).format('h:mm A')}
                      {r.endsAt ? <span className="block text-xs font-normal text-ink-muted">to {dayjs(r.endsAt).format('h:mm A')}</span> : null}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className={`flex items-center gap-1.5 font-medium ${r.done ? 'text-ink-muted line-through' : 'text-ink'}`}>
                        {r.done ? <CheckCircle2 className="h-4 w-4 text-emerald-600" /> : null}
                        {r.title}
                        {live ? <span className="rounded-full bg-primary px-2 py-0.5 text-[10px] font-semibold uppercase text-white">Now</span> : null}
                      </p>
                      <div className="mt-0.5 flex flex-wrap gap-x-3 text-xs text-ink-muted">
                        {r.ceremonyName ? <span>{r.ceremonyName}</span> : null}
                        {r.location ? (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3 w-3" /> {r.location}
                          </span>
                        ) : null}
                        {r.owner ? (
                          <span className="inline-flex items-center gap-1">
                            <User className="h-3 w-3" /> {r.owner}
                          </span>
                        ) : null}
                      </div>
                      {r.details ? <p className="mt-1 whitespace-pre-line text-xs text-ink-secondary">{r.details}</p> : null}
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>
        ))
      )}
      <p className="text-center text-xs text-ink-muted print:hidden">
        Planned with{' '}
        <Link href="/" className="font-medium text-primary">
          Wedora
        </Link>
      </p>
    </main>
  );
}
