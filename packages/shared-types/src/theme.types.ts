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
  bgCanvas: '#FFF7F2',
  bgSubtle: '#FCEBE4',
  bgSurface: '#FFFFFF',
  bgSurfaceTinted: '#FFFAF6',
  borderSubtle: '#F2DCD3',
  borderGold: '#EBB85C',
  textPrimary: '#2B1420',
  textSecondary: '#61404F',
  textMuted: '#937383',
  brandPrimary: '#B0124F',
  brandPrimaryHover: '#8F0C3F',
  brandSecondary: '#5E2A8C',
  brandSecondaryHover: '#4A1F70',
  brandGold: '#C7820C',
  brandGoldLight: '#F5B83D',
  brandGoldDeep: '#9A6206',
  brandAccent: '#F7C65A',
};

export const WEDORA_DARK_PALETTE: WedoraPaletteTokens = {
  mode: 'dark',
  bgCanvas: '#150A12',
  bgSubtle: '#1F1019',
  bgSurface: '#28141F',
  bgSurfaceTinted: '#321A28',
  borderSubtle: '#46283A',
  borderGold: '#C08A2E',
  textPrimary: '#FCEFF4',
  textSecondary: '#E0C4D1',
  textMuted: '#A88A99',
  brandPrimary: '#F2649C',
  brandPrimaryHover: '#F688B3',
  brandSecondary: '#BB8EE6',
  brandSecondaryHover: '#CDA9EF',
  brandGold: '#F5B83D',
  brandGoldLight: '#FAD27A',
  brandGoldDeep: '#D9951A',
  brandAccent: '#F9CB63',
};
