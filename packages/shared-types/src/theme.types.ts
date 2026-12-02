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
  bgCanvas: '#FAF7F2',
  bgSubtle: '#F4F0E5',
  bgSurface: '#FFFFFF',
  bgSurfaceTinted: '#FDFBF7',
  borderSubtle: '#E8DFCF',
  borderGold: '#C9AE6E',
  textPrimary: '#28231F',
  textSecondary: '#5F554C',
  textMuted: '#8C7F73',
  brandPrimary: '#9B6B43',
  brandPrimaryHover: '#845935',
  brandSecondary: '#7D263D',
  brandSecondaryHover: '#631C2F',
  brandGold: '#AA8B48',
  brandGoldLight: '#D6BA77',
  brandGoldDeep: '#846729',
  brandAccent: '#D9B77E',
};

export const WEDORA_DARK_PALETTE: WedoraPaletteTokens = {
  mode: 'dark',
  bgCanvas: '#120E0C',
  bgSubtle: '#1A1411',
  bgSurface: '#211A16',
  bgSurfaceTinted: '#2A211C',
  borderSubtle: '#3A2F28',
  borderGold: '#9B7E3E',
  textPrimary: '#F6F1E7',
  textSecondary: '#CFC3B2',
  textMuted: '#9A8D7D',
  brandPrimary: '#C89D66',
  brandPrimaryHover: '#D9B77E',
  brandSecondary: '#B23A58',
  brandSecondaryHover: '#C94B6A',
  brandGold: '#D6BA77',
  brandGoldLight: '#EAD39C',
  brandGoldDeep: '#AA8B48',
  brandAccent: '#E5CA88',
};
