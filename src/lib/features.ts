export type FeatureKey = 'CONNECT' | 'GIFTS' | 'VENUES' | 'PHOTOGRAPHY' | 'MAKEUP' | 'CATERING' | 'MUSIC' | 'PLANNER';

export const FEATURE_TITLES: Record<FeatureKey, string> = {
  CONNECT: 'Wedora Connect',
  GIFTS: 'Wedora Dreams',
  VENUES: 'Halls & Venues',
  PHOTOGRAPHY: 'Photography & Films',
  MAKEUP: 'Makeup Artists',
  CATERING: 'Catering & Feasts',
  MUSIC: 'DJ & Music',
  PLANNER: 'Wedding Planner',
};

const PREFIXES: [RegExp, FeatureKey][] = [
  [/^\/venues(\/|$)/, 'VENUES'],
  [/^\/photographers(\/|$)/, 'PHOTOGRAPHY'],
  [/^\/makeup-artists(\/|$)/, 'MAKEUP'],
  [/^\/caterers(\/|$)/, 'CATERING'],
  [/^\/dj-music(\/|$)/, 'MUSIC'],
  [/\/planner(\/|$)/, 'PLANNER'],
  [/\/(discover|matches|chat)(\/|$)/, 'CONNECT'],
  [/\/(gifts|contribute)(\/|$)/, 'GIFTS'],
];

/** Which feature a link belongs to, if any (so turned-off modules can be hidden). */
export function featureForHref(href: string): FeatureKey | null {
  const path = href.split(/[?#]/)[0];
  return PREFIXES.find(([re]) => re.test(path))?.[1] ?? null;
}
