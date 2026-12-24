'use client';

import type { ProCard as ProCardData } from '@wedora/shared-types';
import { BadgeCheck, Camera, Heart, MapPin, Plane, Sparkles } from 'lucide-react';
import Link from 'next/link';
import { StarRating } from '@/components/venues/venue-reviews';
import { PRO_CATEGORIES, SERVICE_LABELS, proPhotoSrc } from '@/lib/pros';
import { formatRupeesShort } from '@/lib/venues';

interface ProCardProps {
  pro: ProCardData;
  shortlisted?: boolean;
  onToggleShortlist?: (pro: ProCardData, next: boolean) => void;
}

export function ProCard({ pro, shortlisted, onToggleShortlist }: ProCardProps) {
  const cover = proPhotoSrc(pro.coverPhotoUrl);
  const config = PRO_CATEGORIES[pro.category];
  const Placeholder = pro.category === 'MAKEUP' ? Sparkles : Camera;

  return (
    <div className="group relative overflow-hidden rounded-2xl border border-border-subtle bg-surface shadow-[var(--shadow-soft)] transition hover:-translate-y-0.5 hover:shadow-[var(--shadow-gold)]">
      <Link href={`${config.path}/${pro.slug}`} className="block">
        <div className="relative aspect-[4/3] overflow-hidden bg-subtle">
          {cover ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={cover} alt={pro.name} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-surface-tinted">
              <Placeholder className="h-12 w-12 text-gold/60" />
            </div>
          )}
          {pro.photoCount > 1 ? (
            <span className="absolute left-3 top-3 rounded-full bg-black/55 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur">
              {pro.photoCount} photos
            </span>
          ) : null}
          {pro.distanceKm !== null ? (
            <span className="absolute bottom-3 left-3 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-[#2A1214]">
              {pro.distanceKm < 1 ? '< 1 km away' : `${pro.distanceKm} km away`}
            </span>
          ) : null}
        </div>
        <div className="space-y-2 p-4">
          <div className="flex items-start gap-1.5">
            <h3 className="line-clamp-1 font-serif text-lg font-semibold text-ink">{pro.name}</h3>
            {pro.isVerified ? <BadgeCheck className="mt-1 h-4 w-4 shrink-0 text-gold" aria-label="Verified by Wedora" /> : null}
            <span className="ml-auto mt-1 shrink-0">
              <StarRating value={pro.ratingAvg} count={pro.reviewCount} />
            </span>
          </div>
          {pro.tagline ? <p className="line-clamp-1 text-xs italic text-ink-secondary">{pro.tagline}</p> : null}
          <p className="flex items-center gap-1 text-xs text-ink-secondary">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-primary" />
            <span className="line-clamp-1">{[pro.area, pro.city].filter(Boolean).join(', ')}</span>
            {pro.travelsOutstation ? (
              <span className="ml-auto flex shrink-0 items-center gap-0.5 text-[11px] text-ink-muted">
                <Plane className="h-3 w-3" /> Travels
              </span>
            ) : null}
          </p>
          {pro.services.length ? (
            <div className="flex flex-wrap gap-1">
              {pro.services.slice(0, 3).map((s) => (
                <span key={s} className="rounded-full bg-surface-tinted px-2 py-0.5 text-[11px] text-ink-secondary">
                  {SERVICE_LABELS[s] ?? s}
                </span>
              ))}
              {pro.services.length > 3 ? <span className="px-1 text-[11px] text-ink-muted">+{pro.services.length - 3}</span> : null}
            </div>
          ) : null}
          <div className="flex items-center justify-between pt-1 text-xs">
            <span className="text-ink-secondary">{pro.yearsExperience ? `${pro.yearsExperience} yrs experience` : ''}</span>
            {pro.startingPriceRupees !== null ? (
              <span className="text-right">
                <span className="text-ink-muted">from </span>
                <span className="font-semibold text-ink">{formatRupeesShort(pro.startingPriceRupees)}</span>
                <span className="text-ink-muted"> {pro.priceUnitLabel}</span>
              </span>
            ) : (
              <span className="text-ink-muted">Price on request</span>
            )}
          </div>
        </div>
      </Link>
      {onToggleShortlist ? (
        <button
          type="button"
          onClick={() => onToggleShortlist(pro, !shortlisted)}
          aria-label={shortlisted ? 'Remove from shortlist' : 'Add to shortlist'}
          aria-pressed={shortlisted}
          className="absolute right-3 top-3 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-white/90 shadow transition hover:scale-105"
        >
          <Heart className={`h-4.5 w-4.5 ${shortlisted ? 'fill-[var(--brand-primary)] text-primary' : 'text-[#2A1214]'}`} />
        </button>
      ) : null}
    </div>
  );
}
