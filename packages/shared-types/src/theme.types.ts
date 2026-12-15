export type ThemeMode = 'light' | 'dark';

export interface WedoraPaletteTokens {
  mode: ThemeMode;
  bgCanvas: string;
  bgSubtle: string;
  bgSurface: string;
  bgSurfaceTinted: string;
  borderSubtle: string;
  borderGold: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  brandPrimary: string;
  brandPrimaryHover: string;
  brandSecondary: string;
  brandSecondaryHover: string;
  brandGold: string;
  brandGoldLight: string;
  brandGoldDeep: string;
  brandAccent: string;
}

export const WEDORA_LIGHT_PALETTE: WedoraPaletteTokens = {
  mode: 'light',
  bgCanvas: '#FFFCFB',
  bgSubtle: '#FBF0EE',
  bgSurface: '#FFFFFF',
  bgSurfaceTinted: '#FFF8F7',
  borderSubtle: '#EFDDD9',
  borderGold: '#E6AE45',
  textPrimary: '#2A1214',
  textSecondary: '#5C3236',
  textMuted: '#8E6B6E',
  brandPrimary: '#C8102E',
  brandPrimaryHover: '#A00D25',
  brandSecondary: '#7F1D1D',
  brandSecondaryHover: '#651616',
  brandGold: '#D4920A',
  brandGoldLight: '#F4BE3C',
  brandGoldDeep: '#A87508',
  brandAccent: '#F8CF5E',
};

export const WEDORA_DARK_PALETTE: WedoraPaletteTokens = {
  mode: 'dark',
  bgCanvas: '#140A0B',
  bgSubtle: '#1E0F11',
  bgSurface: '#271416',
  bgSurfaceTinted: '#311A1C',
  borderSubtle: '#4A2629',
  borderGold: '#C9952E',
  textPrimary: '#FCEFEF',
  textSecondary: '#E3C5C7',
  textMuted: '#A8898B',
  brandPrimary: '#F0475E',
  brandPrimaryHover: '#F46D80',
  brandSecondary: '#EE9A86',
  brandSecondaryHover: '#F3B3A3',
  brandGold: '#F4BE3C',
  brandGoldLight: '#FADB82',
  brandGoldDeep: '#DFA526',
  brandAccent: '#F8D06A',
};
