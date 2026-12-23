'use client';

import type { VenueCard as VenueCardData } from '@wedora/shared-types';
import { BadgeCheck, Building2, Heart, MapPin, Users } from 'lucide-react';
import Link from 'next/link';
import { formatRupeesShort, venuePhotoSrc } from '@/lib/venues';
import { StarRating } from './venue-reviews';

interface VenueCardProps {
  venue: VenueCardData;
  shortlisted?: boolean;
  onToggleShortlist?: (venue: VenueCardData, next: boolean) => void;
  selectable?: boolean;
  selected?: boolean;
  onSelect?: (venue: VenueCardData) => void;
}

export function VenueCard({ venue, shortlisted, onToggleShortlist, selectable, selected, onSelect }: VenueCardProps) {
  const cover = venuePhotoSrc(venue.coverPhotoUrl);
  const capacity = Math.max(venue.capacitySeating ?? 0, venue.capacityFloating ?? 0);
  const price = venue.rentalPriceRupees ?? null;

  return (
    <div
      className={`group relative overflow-hidden rounded-2xl border bg-surface shadow-[var(--shadow-soft)] transition hover:-translate-y-0.5 hover:shadow-[var(--shadow-gold)] ${
        selected ? 'border-primary ring-2 ring-primary/40' : 'border-border-subtle'
      }`}
    >
      <Link href={`/venues/${venue.slug}`} className="block">
        <div className="relative aspect-[4/3] bg-subtle">
          {cover ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={cover} alt={venue.name} loading="lazy" className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-surface-tinted">
              <Building2 className="h-12 w-12 text-gold/60" />
            </div>
          )}
          <span className="absolute left-3 top-3 rounded-full bg-black/55 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur">
            {venue.venueTypeLabel}
          </span>
          {venue.distanceKm !== null ? (
            <span className="absolute bottom-3 left-3 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-[#2A1214]">
              {venue.distanceKm < 1 ? '< 1 km away' : `${venue.distanceKm} km away`}
            </span>
          ) : null}
        </div>
        <div className="space-y-2 p-4">
          <div className="flex items-start gap-1.5">
            <h3 className="line-clamp-1 font-serif text-lg font-semibold text-ink">{venue.name}</h3>
            {venue.isVerified ? (
              <BadgeCheck className="mt-1 h-4 w-4 shrink-0 text-gold" aria-label="Verified by Wedora" />
            ) : null}
            <span className="ml-auto mt-1 shrink-0">
              <StarRating value={venue.ratingAvg} count={venue.reviewCount} />
            </span>
          </div>
          <p className="flex items-center gap-1 text-xs text-ink-secondary">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-primary" />
            <span className="line-clamp-1">{[venue.area, venue.city].filter(Boolean).join(', ')}</span>
          </p>
          <div className="flex items-center justify-between pt-1 text-xs">
            <span className="flex items-center gap-1 text-ink-secondary">
              <Users className="h-3.5 w-3.5" />
              {capacity ? `Up to ${capacity.toLocaleString('en-IN')}` : 'Capacity on request'}
            </span>
            <span className="text-right">
              {price !== null ? (
                <span className="font-semibold text-ink">{formatRupeesShort(price)}</span>
              ) : venue.vegPlateRupees ? (
                <span className="font-semibold text-ink">{formatRupeesShort(venue.vegPlateRupees)}/plate</span>
              ) : (
                <span className="text-ink-muted">Price on request</span>
              )}
            </span>
          </div>
        </div>
      </Link>
      {onToggleShortlist ? (
        <button
          type="button"
          onClick={() => onToggleShortlist(venue, !shortlisted)}
          aria-label={shortlisted ? 'Remove from shortlist' : 'Add to shortlist'}
          aria-pressed={shortlisted}
          className="absolute right-3 top-3 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-white/90 shadow transition hover:scale-105"
        >
          <Heart className={`h-4.5 w-4.5 ${shortlisted ? 'fill-[var(--brand-primary)] text-primary' : 'text-[#2A1214]'}`} />
        </button>
      ) : null}
      {selectable ? (
        <label className="flex cursor-pointer items-center gap-2 border-t border-border-subtle px-4 py-2.5 text-xs font-medium text-ink-secondary">
          <input type="checkbox" checked={Boolean(selected)} onChange={() => onSelect?.(venue)} className="accent-[var(--brand-primary)]" />
          Compare
        </label>
      ) : null}
    </div>
  );
}
