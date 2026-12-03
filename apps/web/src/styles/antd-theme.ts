import { theme, type ThemeConfig } from 'antd';
import {
  WEDORA_DARK_PALETTE,
  WEDORA_LIGHT_PALETTE,
  type ThemeMode,
} from '@wedora/shared-types';

export function buildAntdTheme(mode: ThemeMode): ThemeConfig {
  const palette = mode === 'dark' ? WEDORA_DARK_PALETTE : WEDORA_LIGHT_PALETTE;

  return {
    algorithm: mode === 'dark' ? theme.darkAlgorithm : theme.defaultAlgorithm,
    token: {
      colorPrimary: palette.brandPrimary,
      colorLink: palette.brandPrimary,
      colorSuccess: '#2E7D5B',
      colorWarning: palette.brandGold,
      colorError: palette.brandSecondary,
      colorBgBase: palette.bgCanvas,
      colorBgContainer: palette.bgSurface,
      colorBgElevated: palette.bgSurfaceTinted,
      colorBgLayout: palette.bgCanvas,
      colorBorder: palette.borderSubtle,
      colorBorderSecondary: palette.borderSubtle,
      colorText: palette.textPrimary,
      colorTextSecondary: palette.textSecondary,
      colorTextTertiary: palette.textMuted,
      borderRadius: 12,
      fontFamily: "'Plus Jakarta Sans', system-ui, -apple-system, sans-serif",
    },
    components: {
      Card: {
        colorBgContainer: palette.bgSurface,
        colorBorderSecondary: palette.borderSubtle,
      },
      Button: {
        borderRadius: 10,
        controlHeight: 40,
      },
      Table: {
        headerBg: palette.bgSubtle,
        colorBgContainer: palette.bgSurface,
      },
      Menu: {
        itemBg: 'transparent',
        itemSelectedBg: palette.bgSubtle,
        itemSelectedColor: palette.brandPrimary,
        itemHoverBg: palette.bgSurfaceTinted,
        itemMarginInline: 10,
        itemBorderRadius: 10,
      },
    },
  };
}
