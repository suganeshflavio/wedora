import type { CateringService, MakeupService, MusicService, PhotographyService, ProCategory, ProEnquiryStatus, ProPriceUnit, ProService } from '@wedora/shared-types';
import { Camera, Music2, Sparkles, UtensilsCrossed, type LucideIcon } from 'lucide-react';

export const PHOTOGRAPHY_SERVICE_LABELS: Record<PhotographyService, string> = {
  CANDID_PHOTOGRAPHY: 'Candid photography',
  TRADITIONAL_PHOTOGRAPHY: 'Traditional photography',
  CINEMATIC_FILM: 'Cinematic wedding film',
  TRADITIONAL_VIDEO: 'Traditional video',
  PRE_WEDDING_SHOOT: 'Pre-wedding shoot',
  DRONE: 'Drone coverage',
  ALBUM: 'Printed album',
  LIVE_STREAMING: 'Live streaming',
  SAME_DAY_EDIT: 'Same-day edit',
  PHOTO_BOOTH: 'Photo booth',
};

export const MAKEUP_SERVICE_LABELS: Record<MakeupService, string> = {
  BRIDAL_MAKEUP: 'Bridal makeup',
  HD_MAKEUP: 'HD makeup',
  AIRBRUSH_MAKEUP: 'Airbrush makeup',
  ENGAGEMENT_MAKEUP: 'Engagement makeup',
  PARTY_MAKEUP: 'Party makeup',
  FAMILY_MAKEUP: 'Family & guests makeup',
  GROOM_MAKEUP: 'Groom makeup',
  HAIRSTYLING: 'Hairstyling',
  SAREE_DRAPING: 'Saree draping',
  TRIAL_SESSION: 'Trial session',
  NAIL_ART: 'Nail art',
};

export const CATERING_SERVICE_LABELS: Record<CateringService, string> = {
  PURE_VEG: 'Pure veg',
  NON_VEG: 'Non-veg',
  JAIN_FOOD: 'Jain food',
  BANANA_LEAF_MEALS: 'Banana leaf meals',
  SOUTH_INDIAN: 'South Indian',
  NORTH_INDIAN: 'North Indian',
  CHETTINAD: 'Chettinad',
  BIRYANI: 'Biryani',
  BREAKFAST_TIFFIN: 'Breakfast & tiffin',
  LIVE_COUNTERS: 'Live counters',
  SWEETS_DESSERTS: 'Sweets & desserts',
  FOOD_TASTING: 'Food tasting',
  SERVING_STAFF: 'Serving staff',
  TABLEWARE: 'Tableware & setup',
};

export const MUSIC_SERVICE_LABELS: Record<MusicService, string> = {
  WEDDING_DJ: 'Wedding DJ',
  LIVE_BAND: 'Live band',
  DHOL_BARAAT: 'Dhol & baraat band',
  NADASWARAM_THAVIL: 'Nadaswaram & thavil',
  SHEHNAI: 'Shehnai',
  SUFI_QAWWALI: 'Sufi & qawwali',
  CLASSICAL_MUSIC: 'Classical music',
  SANGEET_CHOREOGRAPHY: 'Sangeet choreography',
  SOUND_SYSTEM: 'Sound system',
  STAGE_LIGHTING: 'Stage lighting',
  LED_DANCE_FLOOR: 'LED dance floor',
  ANCHOR_EMCEE: 'Anchor / emcee',
  COLD_PYRO: 'Cold pyro & effects',
};

export const SERVICE_LABELS: Record<ProService, string> = {
  ...PHOTOGRAPHY_SERVICE_LABELS,
  ...MAKEUP_SERVICE_LABELS,
  ...CATERING_SERVICE_LABELS,
  ...MUSIC_SERVICE_LABELS,
};

export const PRICE_UNIT_LABELS: Record<ProPriceUnit, string> = {
  PER_DAY: 'per day',
  PER_EVENT: 'per event',
  PER_PERSON: 'per person',
  PER_PLATE: 'per plate',
  PACKAGE: 'package',
};

export const PRO_ENQUIRY_STATUS_STYLES: Record<ProEnquiryStatus, string> = {
  SENT: 'bg-subtle text-ink-secondary',
  REPLIED: 'bg-blue-500/10 text-blue-600 dark:text-blue-300',
  BOOKED: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-300',
  CLOSED: 'bg-black/5 text-ink-muted dark:bg-white/10',
};

export interface ProCategoryConfig {
  category: ProCategory;
  path: '/photographers' | '/makeup-artists' | '/caterers' | '/dj-music';
  icon: LucideIcon;
  findLabel: string;
  /** "a photographer" style phrase used in cross-links. */
  aSingular: string;
  /** Lower-case plural for "All …" links. */
  plural: string;
  defaultPriceUnit: ProPriceUnit;
  messagePlaceholder: string;
  examples: { name: string; tagline: string; packageName: string; inclusions: string };
  title: string;
  shortTitle: string;
  singular: string;
  heading: string;
  intro: string;
  world: 'photography' | 'makeup' | 'catering' | 'music';
  /** Show the films / performance videos section (YouTube or Vimeo links). */
  hasFilms: boolean;
  filmsTitle: string;
  serviceLabels: Record<string, string>;
  /** Services shown as quick filter chips on the directory. */
  quickServices: ProService[];
  peopleLabel: string | null;
}

export const PRO_CATEGORIES: Record<ProCategory, ProCategoryConfig> = {
  PHOTOGRAPHY: {
    category: 'PHOTOGRAPHY',
    path: '/photographers',
    title: 'Photography & Films',
    shortTitle: 'Photographers',
    singular: 'photographer',
    heading: 'Find your wedding photographer',
    intro: 'Candid photographers and wedding filmmakers near you, with portfolios, films, packages and open dates.',
    world: 'photography',
    icon: Camera,
    findLabel: 'Find photographers',
    aSingular: 'a photographer',
    plural: 'photographers',
    defaultPriceUnit: 'PER_DAY',
    messagePlaceholder: 'Functions, number of days, style you love…',
    examples: { name: 'Frames & Vows Studio', tagline: 'Candid stories, cinematic films', packageName: 'Wedding day: photo + film', inclusions: '2 photographers\n1 cinematographer\n300 edited photos' },
    serviceLabels: PHOTOGRAPHY_SERVICE_LABELS,
    quickServices: ['CANDID_PHOTOGRAPHY', 'CINEMATIC_FILM', 'PRE_WEDDING_SHOOT', 'DRONE'],
    peopleLabel: null,
    hasFilms: true,
    filmsTitle: 'Wedding films',
  },
  MAKEUP: {
    category: 'MAKEUP',
    path: '/makeup-artists',
    title: 'Makeup Artists',
    shortTitle: 'Makeup',
    singular: 'makeup artist',
    heading: 'Find your bridal makeup artist',
    intro: 'Bridal makeup artists near you, with looks, packages, trials and open dates. Many come to your venue.',
    world: 'makeup',
    icon: Sparkles,
    findLabel: 'Find artists',
    aSingular: 'a makeup artist',
    plural: 'makeup artists',
    defaultPriceUnit: 'PER_PERSON',
    messagePlaceholder: 'Look you want, functions, trial date, venue…',
    examples: { name: 'Glow by Meera', tagline: 'Soft, glowing bridal looks', packageName: 'Bridal HD', inclusions: 'Airbrush base\nHairstyling\nSaree draping' },
    serviceLabels: MAKEUP_SERVICE_LABELS,
    quickServices: ['BRIDAL_MAKEUP', 'HD_MAKEUP', 'AIRBRUSH_MAKEUP', 'SAREE_DRAPING'],
    peopleLabel: 'People to get ready (bride, family…)',
    hasFilms: false,
    filmsTitle: 'Videos',
  },
  CATERING: {
    category: 'CATERING',
    path: '/caterers',
    title: 'Catering & Feasts',
    shortTitle: 'Caterers',
    singular: 'caterer',
    heading: 'Find your wedding caterer',
    intro: 'Wedding caterers near you, from banana leaf feasts to live counters, with menus, per-plate prices and open dates.',
    world: 'catering',
    icon: UtensilsCrossed,
    findLabel: 'Find caterers',
    aSingular: 'a caterer',
    plural: 'caterers',
    defaultPriceUnit: 'PER_PLATE',
    messagePlaceholder: 'Functions, veg / non-veg split, menu ideas, food tasting date…',
    examples: { name: 'Annapoorna Feasts', tagline: 'Banana leaf feasts, served with love', packageName: 'Veg wedding lunch', inclusions: 'Welcome drink\n2 sweets\nRice, sambar, rasam\n4 poriyal & kootu\nPaneer gravy\nPayasam & ice cream' },
    serviceLabels: CATERING_SERVICE_LABELS,
    quickServices: ['PURE_VEG', 'NON_VEG', 'BANANA_LEAF_MEALS', 'LIVE_COUNTERS'],
    peopleLabel: 'Guests (plates)',
    hasFilms: false,
    filmsTitle: 'Videos',
  },
  MUSIC: {
    category: 'MUSIC',
    path: '/dj-music',
    title: 'DJ & Music',
    shortTitle: 'DJ & Music',
    singular: 'DJ or band',
    heading: 'Find your wedding DJ & musicians',
    intro: 'Wedding DJs, live bands, dhol, nadaswaram and shehnai near you, with performance videos, packages and open dates.',
    world: 'music',
    icon: Music2,
    findLabel: 'Find DJs & bands',
    aSingular: 'a DJ or band',
    plural: 'DJs & musicians',
    defaultPriceUnit: 'PER_EVENT',
    messagePlaceholder: 'Functions (sangeet, baraat, muhurtham, reception), timings, music you love…',
    examples: { name: 'Beat Baraat Collective', tagline: 'Sangeet nights and baraat energy', packageName: 'Sangeet night', inclusions: 'Wedding DJ (5 hours)\nLine-array sound\nWash lights\n2 wireless mics' },
    serviceLabels: MUSIC_SERVICE_LABELS,
    quickServices: ['WEDDING_DJ', 'LIVE_BAND', 'DHOL_BARAAT', 'NADASWARAM_THAVIL'],
    peopleLabel: 'Expected guests',
    hasFilms: true,
    filmsTitle: 'Performance videos',
  },
};

export const PRO_CATEGORY_LIST: ProCategory[] = ['PHOTOGRAPHY', 'MAKEUP', 'CATERING', 'MUSIC'];

export const categoryFor = (c: ProCategory) => PRO_CATEGORIES[c];

/** Turns a YouTube / Vimeo link into a privacy-friendly embed URL, or null if it isn't one. */
export function filmEmbedUrl(link: string): string | null {
  try {
    const url = new URL(link);
    const host = url.hostname.replace(/^www\./, '');
    let id: string | null = null;
    if (host === 'youtube.com') {
      id = url.pathname.startsWith('/shorts/') ? url.pathname.split('/')[2] : url.searchParams.get('v');
      return id && /^[\w-]{6,20}$/.test(id) ? `https://www.youtube-nocookie.com/embed/${id}?rel=0` : null;
    }
    if (host === 'youtu.be') {
      id = url.pathname.slice(1);
      return /^[\w-]{6,20}$/.test(id) ? `https://www.youtube-nocookie.com/embed/${id}?rel=0` : null;
    }
    if (host === 'vimeo.com') {
      id = url.pathname.slice(1);
      return /^\d{5,12}$/.test(id) ? `https://player.vimeo.com/video/${id}?dnt=1` : null;
    }
  } catch {
    return null;
  }
  return null;
}

export const FILM_LINK_PATTERN =
  /^https:\/\/(www\.)?(youtube\.com\/watch\?v=[\w-]{6,20}([&#].*)?|youtu\.be\/[\w-]{6,20}([?#].*)?|youtube\.com\/shorts\/[\w-]{6,20}|vimeo\.com\/\d{5,12})$/;

/** Pro photo URLs are API-relative, same as venue photos. */
export { venuePhotoSrc as proPhotoSrc } from './venues';
