'use client';

import dayjs from 'dayjs';
import { Building2, CalendarClock, MapPin, Navigation, Shirt } from 'lucide-react';
import Link from 'next/link';
import { WedoraCard } from '@/components/ui/wedora-card';
import { useGuestItinerary } from '@/hooks/use-venues';
import { directionsUrl, venuePhotoSrc } from '@/lib/venues';

/** The wedding venue and the schedule of functions the couple chose to share with guests. */
export function WeddingItinerary({ eventId }: { eventId: string }) {
  const { data } = useGuestItinerary(eventId);
  if (!data || (!data.venue && data.ceremonies.length === 0)) return null;
  const { venue, ceremonies } = data;
  const cover = venuePhotoSrc(venue?.coverPhotoUrl);

  return (
    <div className="space-y-3">
      <h2 className="font-serif text-xl font-semibold text-ink">Wedding schedule</h2>
      {venue ? (
        <WedoraCard className="!p-0 overflow-hidden">
          {cover ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={cover} alt={venue.name} className="h-36 w-full object-cover" />
          ) : null}
          <div className="space-y-2 p-4">
            <p className="flex items-center gap-1.5 font-serif text-lg font-semibold text-ink">
              <Building2 className="h-5 w-5 text-gold" /> {venue.name}
            </p>
            <p className="flex items-start gap-1.5 text-xs text-ink-secondary">
              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
              {[venue.addressLine, venue.area, venue.city].filter(Boolean).join(', ')}
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              <a
                href={directionsUrl(venue)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[image:var(--brand-gradient)] px-3 py-2 text-xs font-semibold text-white"
              >
                <Navigation className="h-4 w-4" /> Get directions
              </a>
              {venue.isPublic ? (
                <Link
                  href={`/venues/${venue.slug}`}
                  className="inline-flex items-center rounded-xl border border-border-gold px-3 py-2 text-xs font-medium text-ink"
                >
                  About the venue
                </Link>
              ) : null}
            </div>
          </div>
        </WedoraCard>
      ) : null}
      {ceremonies.length ? (
        <ol className="space-y-2">
          {ceremonies.map((c) => (
            <li key={c.id} className="rounded-2xl border border-border-subtle bg-surface p-3">
              <div className="flex items-start gap-3">
                <div className="w-12 shrink-0 rounded-xl bg-surface-tinted py-1.5 text-center">
                  <p className="text-[10px] font-semibold uppercase text-gold">{dayjs(c.startsAt).format('MMM')}</p>
                  <p className="text-lg font-semibold leading-none text-ink">{dayjs(c.startsAt).format('D')}</p>
                </div>
                <div className="min-w-0 flex-1 space-y-0.5">
                  <p className="font-semibold text-ink">{c.name}</p>
                  <p className="flex items-center gap-1 text-xs text-ink-secondary">
                    <CalendarClock className="h-3.5 w-3.5" />
                    {dayjs(c.startsAt).format('ddd, h:mm A')}
                    {c.endsAt ? ` – ${dayjs(c.endsAt).format('h:mm A')}` : ''}
                  </p>
                  {c.venueName || c.locationText ? (
                    <p className="flex items-center gap-1 text-xs text-ink-secondary">
                      <MapPin className="h-3.5 w-3.5" />
                      {[c.venueName, c.locationText].filter(Boolean).join(' · ')}
                    </p>
                  ) : null}
                  {c.dressCode ? (
                    <p className="flex items-center gap-1 text-xs text-ink-secondary">
                      <Shirt className="h-3.5 w-3.5" /> {c.dressCode}
                    </p>
                  ) : null}
                </div>
                {c.latitude !== null && c.longitude !== null ? (
                  <a
                    href={directionsUrl({ latitude: c.latitude, longitude: c.longitude, name: c.venueName ?? c.name })}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Directions to ${c.name}`}
                    className="rounded-full border border-border-subtle p-2 text-primary"
                  >
                    <Navigation className="h-4 w-4" />
                  </a>
                ) : null}
              </div>
            </li>
          ))}
        </ol>
      ) : null}
    </div>
  );
}
