import type {
  BudgetCategory,
  CeremonyType,
  PlannerTaskCategory,
  VenueAmenity,
  VenueCard,
  VenueEnquiryStatus,
  VenueFoodType,
  VenueType,
} from '@wedora/shared-types';
import { webEnv } from '@/lib/env';

export const VENUE_TYPE_LABELS: Record<VenueType, string> = {
  MARRIAGE_HALL: 'Marriage hall',
  BANQUET_HALL: 'Banquet hall',
  LAWN: 'Lawn / open air',
  RESORT: 'Resort',
  HOTEL: 'Hotel',
  BEACH: 'Beach venue',
  TEMPLE_MANDAPAM: 'Temple mandapam',
  CONVENTION_CENTRE: 'Convention centre',
  FARMHOUSE: 'Farmhouse',
};

export const FOOD_TYPE_LABELS: Record<VenueFoodType, string> = {
  VEG_ONLY: 'Pure veg',
  VEG_AND_NON_VEG: 'Veg & non-veg',
  OUTSIDE_CATERING_ONLY: 'Bring your own caterer',
};

export const AMENITY_LABELS: Record<VenueAmenity, string> = {
  AC: 'Air conditioned',
  PARKING: 'Parking',
  GUEST_ROOMS: 'Guest rooms',
  IN_HOUSE_CATERING: 'In-house catering',
  IN_HOUSE_DECOR: 'In-house decor',
  OUTSIDE_CATERING_ALLOWED: 'Outside caterer allowed',
  OUTSIDE_DECOR_ALLOWED: 'Outside decorator allowed',
  POWER_BACKUP: 'Power backup',
  LIFT: 'Lift',
  BRIDAL_ROOM: 'Bridal room',
  ALCOHOL_ALLOWED: 'Alcohol allowed',
  WHEELCHAIR_ACCESS: 'Wheelchair access',
  VALET: 'Valet parking',
  DJ_ALLOWED: 'DJ allowed',
  FIRE_CRACKERS_ALLOWED: 'Crackers allowed',
};

export const CEREMONY_TYPE_LABELS: Record<CeremonyType, string> = {
  ENGAGEMENT: 'Engagement',
  NICHAYATHARTHAM: 'Nichayathartham',
  MEHENDI: 'Mehendi',
  HALDI: 'Haldi',
  SANGEET: 'Sangeet',
  WEDDING: 'Wedding',
  MUHURTHAM: 'Muhurtham',
  RECEPTION: 'Reception',
  OTHER: 'Other',
};

export const TASK_CATEGORY_LABELS: Record<PlannerTaskCategory, string> = {
  VENUE: 'Venue',
  CATERING: 'Catering',
  DECOR: 'Decor',
  ATTIRE: 'Attire & jewellery',
  PHOTO_VIDEO: 'Photo & video',
  INVITATIONS: 'Invitations',
  RITUALS: 'Rituals',
  MUSIC: 'Music',
  TRAVEL_STAY: 'Travel & stay',
  BEAUTY: 'Beauty',
  GIFTS: 'Gifts',
  LEGAL: 'Legal',
  OTHER: 'Other',
};

export const BUDGET_CATEGORY_LABELS: Record<BudgetCategory, string> = {
  VENUE: 'Venue',
  CATERING: 'Catering',
  DECOR: 'Decor',
  ATTIRE: 'Attire',
  JEWELLERY: 'Jewellery',
  PHOTO_VIDEO: 'Photo & video',
  INVITATIONS: 'Invitations',
  MUSIC: 'Music',
  TRAVEL_STAY: 'Travel & stay',
  BEAUTY: 'Beauty',
  GIFTS: 'Gifts',
  RITUALS: 'Rituals',
  OTHER: 'Other',
};

export function options<T extends string>(labels: Record<T, string>): { value: T; label: string }[] {
  return (Object.keys(labels) as T[]).map((value) => ({ value, label: labels[value] }));
}

/** Venue photo paths come from the API as /api/v1/venues/photos/<id>. */
export function venuePhotoSrc(url: string | null | undefined): string | null {
  if (!url) return null;
  return url.startsWith('http') ? url : `${webEnv.apiBaseUrl}${url}`;
}

const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });

export function formatRupees(value: number | null | undefined): string {
  if (value === null || value === undefined) return '—';
  return inr.format(value);
}

/** 250000 -> "₹2.5 L", 12000000 -> "₹1.2 Cr" */
export function formatRupeesShort(value: number | null | undefined): string {
  if (value === null || value === undefined) return '—';
  if (value >= 10_000_000) return `₹${trim(value / 10_000_000)} Cr`;
  if (value >= 100_000) return `₹${trim(value / 100_000)} L`;
  if (value >= 1000) return `₹${trim(value / 1000)}K`;
  return `₹${value}`;
}

function trim(n: number): string {
  return n.toFixed(n >= 10 ? 0 : 1).replace(/\.0$/, '');
}

export function venueCapacity(v: Pick<VenueCard, 'capacitySeating' | 'capacityFloating'>): string {
  const parts: string[] = [];
  if (v.capacitySeating) parts.push(`${v.capacitySeating.toLocaleString('en-IN')} seated`);
  if (v.capacityFloating) parts.push(`${v.capacityFloating.toLocaleString('en-IN')} floating`);
  return parts.join(' · ') || 'Capacity on request';
}

export function directionsUrl(v: { latitude: number | null; longitude: number | null; name: string; city?: string | null; addressLine?: string | null }): string {
  if (v.latitude !== null && v.longitude !== null) {
    return `https://www.google.com/maps/dir/?api=1&destination=${v.latitude},${v.longitude}`;
  }
  const q = [v.name, v.addressLine, v.city].filter(Boolean).join(', ');
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
}

export function telHref(phone: string): string {
  return `tel:${phone.replace(/[^+\d]/g, '')}`;
}

export function whatsappHref(phone: string, text?: string): string {
  let digits = phone.replace(/\D/g, '');
  if (digits.length === 10) digits = `91${digits}`;
  return `https://wa.me/${digits}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
}

export const ENQUIRY_STATUS_STYLES: Record<VenueEnquiryStatus, string> = {
  SENT: 'bg-subtle text-ink-secondary',
  REPLIED: 'bg-blue-500/10 text-blue-600 dark:text-blue-300',
  VISIT_BOOKED: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-300',
  CLOSED: 'bg-black/5 text-ink-muted dark:bg-white/10',
};

export const VENDOR_CATEGORY_LABELS: Record<import('@wedora/shared-types').VendorCategory, string> = {
  VENUE: 'Venue',
  CATERER: 'Caterer',
  DECORATOR: 'Decorator',
  PHOTOGRAPHER: 'Photo & video',
  MAKEUP: 'Makeup',
  MEHENDI: 'Mehendi',
  MUSIC: 'Music / DJ',
  PANDIT: 'Pandit / priest',
  INVITATIONS: 'Invitations',
  JEWELLER: 'Jeweller',
  TAILOR: 'Clothes / tailor',
  TRANSPORT: 'Transport',
  OTHER: 'Other',
};

export const VENDOR_STATUS_LABELS: Record<import('@wedora/shared-types').VendorStatus, string> = {
  ENQUIRED: 'Talking to',
  BOOKED: 'Booked',
  CANCELLED: 'Cancelled',
};

export const FOOD_PREFERENCE_LABELS: Record<import('@wedora/shared-types').FoodPreference, string> = {
  VEG: 'Veg',
  NON_VEG: 'Non-veg',
  JAIN: 'Jain',
};
