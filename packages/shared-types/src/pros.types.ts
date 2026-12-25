import type { PaginationMeta } from './api.types';

export type ProCategory = 'PHOTOGRAPHY' | 'MAKEUP' | 'CATERING' | 'MUSIC';
export type ProStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
export type ProPriceUnit = 'PER_DAY' | 'PER_EVENT' | 'PER_PERSON' | 'PER_PLATE' | 'PACKAGE';
export type ProEnquiryStatus = 'SENT' | 'REPLIED' | 'BOOKED' | 'CLOSED';
export type PhotographyService =
  | 'CANDID_PHOTOGRAPHY'
  | 'TRADITIONAL_PHOTOGRAPHY'
  | 'CINEMATIC_FILM'
  | 'TRADITIONAL_VIDEO'
  | 'PRE_WEDDING_SHOOT'
  | 'DRONE'
  | 'ALBUM'
  | 'LIVE_STREAMING'
  | 'SAME_DAY_EDIT'
  | 'PHOTO_BOOTH';
export type MakeupService =
  | 'BRIDAL_MAKEUP'
  | 'HD_MAKEUP'
  | 'AIRBRUSH_MAKEUP'
  | 'ENGAGEMENT_MAKEUP'
  | 'PARTY_MAKEUP'
  | 'FAMILY_MAKEUP'
  | 'GROOM_MAKEUP'
  | 'HAIRSTYLING'
  | 'SAREE_DRAPING'
  | 'TRIAL_SESSION'
  | 'NAIL_ART';
export type CateringService =
  | 'PURE_VEG'
  | 'NON_VEG'
  | 'JAIN_FOOD'
  | 'BANANA_LEAF_MEALS'
  | 'SOUTH_INDIAN'
  | 'NORTH_INDIAN'
  | 'CHETTINAD'
  | 'BIRYANI'
  | 'BREAKFAST_TIFFIN'
  | 'LIVE_COUNTERS'
  | 'SWEETS_DESSERTS'
  | 'FOOD_TASTING'
  | 'SERVING_STAFF'
  | 'TABLEWARE';
export type MusicService =
  | 'WEDDING_DJ'
  | 'LIVE_BAND'
  | 'DHOL_BARAAT'
  | 'NADASWARAM_THAVIL'
  | 'SHEHNAI'
  | 'SUFI_QAWWALI'
  | 'CLASSICAL_MUSIC'
  | 'SANGEET_CHOREOGRAPHY'
  | 'SOUND_SYSTEM'
  | 'STAGE_LIGHTING'
  | 'LED_DANCE_FLOOR'
  | 'ANCHOR_EMCEE'
  | 'COLD_PYRO';
export type ProService = PhotographyService | MakeupService | CateringService | MusicService;

export interface ProPackage {
  name: string;
  priceRupees: number | null;
  description: string | null;
  inclusions: string[];
}

export interface ProCard {
  id: string;
  slug: string;
  category: ProCategory;
  categoryLabel: string;
  name: string;
  tagline: string | null;
  area: string | null;
  city: string;
  state: string | null;
  latitude: number | null;
  longitude: number | null;
  startingPriceRupees: number | null;
  priceUnit: ProPriceUnit;
  priceUnitLabel: string;
  yearsExperience: number | null;
  services: ProService[];
  travelsOutstation: boolean;
  isVerified: boolean;
  coverPhotoUrl: string | null;
  photoCount: number;
  distanceKm: number | null;
  ratingAvg: number | null;
  reviewCount: number;
}

export interface ProPhotoItem {
  id: string;
  url: string;
  caption: string | null;
}

export interface ProDetail extends ProCard {
  description: string | null;
  studioAddress: string | null;
  phone: string | null;
  whatsapp: string | null;
  email: string | null;
  website: string | null;
  instagram: string | null;
  teamSize: number | null;
  languages: string[];
  filmLinks: string[];
  packages: ProPackage[];
  photos: ProPhotoItem[];
  bookedDates: string[];
}

export interface AdminProDetail extends ProDetail {
  status: ProStatus;
  createdAt: string;
  updatedAt: string;
}

export interface AdminProListItem extends ProCard {
  status: ProStatus;
  updatedAt: string;
  enquiryCount: number;
}

export interface ProCityItem {
  city: string;
  proCount: number;
}

export interface ProRef {
  id: string;
  slug: string;
  name: string;
  city: string;
  category: ProCategory;
  categoryLabel: string;
}

export interface ProEnquiryItem {
  id: string;
  status: ProEnquiryStatus;
  statusLabel: string;
  pro: ProRef;
  contactName: string;
  contactPhone: string;
  contactEmail: string | null;
  eventDate: string | null;
  eventCity: string | null;
  services: ProService[];
  packageName: string | null;
  peopleCount: number | null;
  budgetRupees: number | null;
  message: string | null;
  adminReply: string | null;
  createdAt: string;
  updatedAt: string;
  user?: { id: string; fullName: string | null; email: string | null };
}

export interface ProReviewItem {
  id: string;
  rating: number;
  title: string | null;
  body: string | null;
  reviewerName: string;
  bookedViaWedora: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ProReviewsPage {
  ratingAvg: number | null;
  reviewCount: number;
  distribution: Record<'5' | '4' | '3' | '2' | '1', number>;
  items: ProReviewItem[];
  meta: PaginationMeta;
}

export interface MyProReview {
  canReview: boolean;
  reason: string | null;
  review: (ProReviewItem & { status: 'VISIBLE' | 'HIDDEN' }) | null;
}

export interface AdminProReviewItem extends ProReviewItem {
  status: 'VISIBLE' | 'HIDDEN';
  user: { id: string; fullName: string | null; email: string | null } | null;
  pro: ProRef;
}
