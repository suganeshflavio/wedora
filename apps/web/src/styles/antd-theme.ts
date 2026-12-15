import { theme, type ThemeConfig } from 'antd';
import {
  WEDORA_DARK_PALETTE,
  WEDORA_LIGHT_PALETTE,
  type ThemeMode,
} from '@wedora/shared-types';

/**
 * Semantic + preset colours tuned to the Wedora palette, so Ant Design's stock
 * blue / lime / orange never leak into tags, alerts and badges.
 * Preset keys (gold, magenta, blue, green, purple, …) drive `<Tag color="…">`.
 */
const SEMANTIC = {
  light: {
    success: '#18845F', // emerald
    warning: '#D9800B', // marigold amber
    error: '#E0442E', // vermilion (slightly orange, distinct from the bridal-red primary)
    info: '#D4920A', // marigold instead of AntD blue
    blue: '#3D63B8', // royal sapphire
    green: '#18845F',
    purple: '#7F1D1D', // maroon
    cyan: '#0E8A8A', // peacock teal
    orange: '#D9800B',
  },
  dark: {
    success: '#4CC79A',
    warning: '#F4BE3C',
    error: '#FF7A6B',
    info: '#F4BE3C',
    blue: '#7FA2F0',
    green: '#4CC79A',
    purple: '#EE9A86',
    cyan: '#4FD1C5',
    orange: '#F0A33D',
  },
} as const;

export function buildAntdTheme(mode: ThemeMode): ThemeConfig {
  const isDark = mode === 'dark';
  const palette = isDark ? WEDORA_DARK_PALETTE : WEDORA_LIGHT_PALETTE;
  const semantic = isDark ? SEMANTIC.dark : SEMANTIC.light;
  const focusRing = isDark ? 'rgba(240, 71, 94, 0.3)' : 'rgba(200, 16, 46, 0.16)';

  return {
    algorithm: isDark ? theme.darkAlgorithm : theme.defaultAlgorithm,
    token: {
      colorPrimary: palette.brandPrimary,
      colorLink: palette.brandPrimary,
      colorLinkHover: palette.brandPrimaryHover,
      colorSuccess: semantic.success,
      colorWarning: semantic.warning,
      colorError: semantic.error,
      colorInfo: semantic.info,
      // Champagne info surfaces instead of the derived (muddy) bronze tint
      colorInfoBg: isDark ? 'rgba(245, 184, 61, 0.08)' : '#FFF6E5',
      colorInfoBorder: isDark ? 'rgba(245, 184, 61, 0.3)' : '#F6D9A0',
      colorInfoText: isDark ? palette.brandGoldLight : palette.brandGoldDeep,

      // Preset colours used by <Tag color="gold|magenta|blue|green|purple|cyan">
      gold: palette.brandGold,
      yellow: palette.brandGold,
      magenta: palette.brandPrimary,
      pink: palette.brandPrimary,
      red: semantic.error,
      volcano: semantic.error,
      blue: semantic.blue,
      geekblue: semantic.blue,
      green: semantic.green,
      lime: semantic.green,
      purple: semantic.purple,
      cyan: semantic.cyan,
      orange: semantic.orange,

      colorBgBase: palette.bgCanvas,
      colorBgContainer: palette.bgSurface,
      colorBgElevated: isDark ? palette.bgSurfaceTinted : palette.bgSurface,
      colorBgLayout: 'transparent',
      colorBorder: palette.borderSubtle,
      colorBorderSecondary: palette.borderSubtle,
      colorSplit: palette.borderSubtle,
      colorText: palette.textPrimary,
      colorTextSecondary: palette.textSecondary,
      colorTextTertiary: palette.textMuted,
      colorTextQuaternary: palette.textMuted,
      colorFillAlter: palette.bgSubtle,
      controlOutline: focusRing,
      controlItemBgActive: palette.bgSubtle,
      controlItemBgHover: palette.bgSurfaceTinted,

      borderRadius: 12,
      borderRadiusLG: 18,
      borderRadiusSM: 8,
      controlHeight: 40,
      fontFamily: "'Plus Jakarta Sans', system-ui, -apple-system, sans-serif",
      fontFamilyCode: "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace",
      boxShadow: 'var(--shadow-soft)',
      boxShadowSecondary: 'var(--shadow-lift)',
      motionDurationMid: '0.22s',
      wireframe: false,
    },
    components: {
      Card: {
        colorBgContainer: palette.bgSurface,
        colorBorderSecondary: palette.borderSubtle,
        headerFontSize: 17,
        headerHeight: 60,
        paddingLG: 24,
      },
      Statistic: {
        titleFontSize: 13,
        contentFontSize: 30,
      },
      Button: {
        borderRadius: 12,
        controlHeight: 40,
        fontWeight: 600,
        primaryShadow: isDark
          ? '0 12px 26px -12px rgba(240, 71, 94, 0.6)'
          : '0 12px 26px -12px rgba(200, 16, 46, 0.55)',
        defaultShadow: 'none',
        dangerShadow: 'none',
        defaultBorderColor: palette.borderSubtle,
        defaultHoverBorderColor: palette.borderGold,
        defaultHoverColor: palette.brandPrimary,
        primaryColor: isDark ? '#1A0A12' : '#FFFFFF',
      },
      Input: {
        activeBorderColor: palette.brandGold,
        hoverBorderColor: palette.borderGold,
        activeShadow: `0 0 0 4px ${focusRing}`,
        paddingBlock: 8,
      },
      InputNumber: {
        activeBorderColor: palette.brandGold,
        hoverBorderColor: palette.borderGold,
        activeShadow: `0 0 0 4px ${focusRing}`,
      },
      Select: {
        activeBorderColor: palette.brandGold,
        hoverBorderColor: palette.borderGold,
        activeOutlineColor: focusRing,
        optionSelectedBg: palette.bgSubtle,
        optionSelectedColor: palette.brandPrimary,
      },
      DatePicker: {
        activeBorderColor: palette.brandGold,
        hoverBorderColor: palette.borderGold,
        activeShadow: `0 0 0 4px ${focusRing}`,
      },
      Table: {
        headerBg: palette.bgSubtle,
        headerColor: palette.textSecondary,
        headerSplitColor: 'transparent',
        colorBgContainer: palette.bgSurface,
        rowHoverBg: palette.bgSurfaceTinted,
        borderColor: palette.borderSubtle,
        headerBorderRadius: 12,
        cellPaddingBlock: 13,
      },
      Tag: {
        defaultBg: palette.bgSubtle,
        defaultColor: palette.textSecondary,
        borderRadiusSM: 999,
      },
      Menu: {
        itemBg: 'transparent',
        itemColor: palette.textSecondary,
        itemHoverColor: palette.textPrimary,
        itemHoverBg: palette.bgSurfaceTinted,
        itemSelectedBg: isDark ? 'rgba(240, 71, 94, 0.14)' : 'rgba(200, 16, 46, 0.08)',
        itemSelectedColor: palette.brandPrimary,
        itemActiveBg: palette.bgSubtle,
        itemMarginInline: 12,
        itemBorderRadius: 12,
        itemHeight: 42,
        iconSize: 16,
        collapsedIconSize: 18,
      },
      Tabs: {
        inkBarColor: palette.brandGold,
        itemSelectedColor: palette.brandPrimary,
        itemHoverColor: palette.brandPrimary,
        itemActiveColor: palette.brandPrimaryHover,
        titleFontSize: 15,
      },
      Segmented: {
        trackBg: palette.bgSubtle,
        itemSelectedBg: palette.bgSurface,
        itemSelectedColor: palette.textPrimary,
        borderRadius: 12,
      },
      Progress: {
        defaultColor: palette.brandGold,
        remainingColor: palette.bgSubtle,
      },
      Alert: {
        withDescriptionPadding: '18px 22px',
        borderRadiusLG: 16,
      },
      Modal: {
        contentBg: palette.bgSurface,
        headerBg: palette.bgSurface,
        titleFontSize: 20,
        borderRadiusLG: 22,
      },
      Drawer: {
        colorBgElevated: palette.bgSurface,
      },
      Tooltip: {
        colorBgSpotlight: isDark ? palette.bgSurfaceTinted : palette.textPrimary,
      },
      Badge: {
        colorError: semantic.error,
      },
      Layout: {
        bodyBg: 'transparent',
        headerBg: 'transparent',
        siderBg: palette.bgSurface,
      },
    },
  };
}
