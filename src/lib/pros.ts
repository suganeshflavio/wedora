import type { MakeupService, PhotographyService, ProCategory, ProEnquiryStatus, ProPriceUnit, ProService } from '@wedora/shared-types';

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

export const SERVICE_LABELS: Record<ProService, string> = { ...PHOTOGRAPHY_SERVICE_LABELS, ...MAKEUP_SERVICE_LABELS };

export const PRICE_UNIT_LABELS: Record<ProPriceUnit, string> = {
  PER_DAY: 'per day',
  PER_EVENT: 'per event',
  PER_PERSON: 'per person',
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
  path: '/photographers' | '/makeup-artists';
  title: string;
  shortTitle: string;
  singular: string;
  heading: string;
  intro: string;
  world: 'photography' | 'makeup';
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
    serviceLabels: PHOTOGRAPHY_SERVICE_LABELS,
    quickServices: ['CANDID_PHOTOGRAPHY', 'CINEMATIC_FILM', 'PRE_WEDDING_SHOOT', 'DRONE'],
    peopleLabel: null,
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
    serviceLabels: MAKEUP_SERVICE_LABELS,
    quickServices: ['BRIDAL_MAKEUP', 'HD_MAKEUP', 'AIRBRUSH_MAKEUP', 'SAREE_DRAPING'],
    peopleLabel: 'People to get ready (bride, family…)',
  },
};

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
