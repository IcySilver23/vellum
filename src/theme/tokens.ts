import { Platform, type TextStyle } from 'react-native';

export type ThemeScheme = 'light' | 'dark';
export type ThemePreference = 'light' | 'dark' | 'system';
export interface ColorTokens {
  background: string;
  surface: string;
  surfaceMuted: string;
  primaryDecorative: string;
  primaryAction: string;
  onPrimary: string;
  secondary: string;
  accent: string;
  text: string;
  textMuted: string;
  border: string;
  success: string;
  error: string;
  /** Not part of the shipped token table: a neutral wash used only inside artwork placeholders. */
  placeholderFill: string;
  /** Scrim behind the full-screen artwork viewer. */
  scrim: string;
  /** Text and icons on top of the scrim; constant across themes. */
  onScrim: string;
  onScrimMuted: string;
}

/**
 * The collection reads as a dark gallery: near-black paper, hairline rules and
 * one light pill for the selected state. The light theme is the same gallery
 * printed on paper, not a second product.
 */
export const palettes: Record<ThemeScheme, ColorTokens> = {
  light: {
    background: '#F6F4F9',
    surface: '#FFFFFF',
    surfaceMuted: '#EDE9F2',
    primaryDecorative: '#6C4FA8',
    primaryAction: '#1B1722',
    onPrimary: '#FFFFFF',
    secondary: '#D0649B',
    accent: '#2F8E93',
    text: '#17141D',
    textMuted: '#6A6378',
    border: '#E1DCEA',
    success: '#1F7A52',
    error: '#B23A50',
    placeholderFill: '#EDE9F2',
    scrim: '#060508',
    onScrim: '#FFFFFF',
    onScrimMuted: '#B9B2C4',
  },
  dark: {
    background: '#0B0910',
    surface: '#121016',
    surfaceMuted: '#1B1722',
    primaryDecorative: '#C9B6FF',
    primaryAction: '#EFEAF7',
    onPrimary: '#17121F',
    secondary: '#F2A6D2',
    accent: '#96E3EC',
    text: '#F5F2F8',
    textMuted: '#9D95AA',
    border: '#2B2633',
    success: '#8BE3B4',
    error: '#FF9FB0',
    placeholderFill: '#1B1722',
    scrim: '#060508',
    onScrim: '#FFFFFF',
    onScrimMuted: '#B9B2C4',
  },
};

/** Pastel swatches for rarity tiers, in dataset order; the tier name always rides along. */
export const rarityDots = [
  '#C9C3D6',
  '#E9C56E',
  '#F0A3C8',
  '#B9A6FF',
  '#96E3EC',
  '#8FE3B8',
  '#FFB48A',
  '#D5E473',
  '#E59BD5',
] as const;

/**
 * The single rainbow accent, built from `rarityDots` so it reads as Vellum's own
 * pastels rather than a borrowed holo. It is theme-independent because every
 * stop is pale, which is also why the label ink stays dark in both themes.
 * Spent on one primary action per screen, never as a background.
 */
export const holo = {
  stops: [rarityDots[2], rarityDots[3], rarityDots[4], rarityDots[5], rarityDots[6]],
  ink: '#17121F',
  /** Hairline edge; a pale pill needs a boundary on light paper. */
  edge: '#D5C9E4',
} as const;

export const spacing = {
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
} as const;

export const radius = {
  panel: 18,
  button: 999,
  cardImage: 8,
  chip: 999,
  input: 999,
  sheet: 22,
} as const;

export const layout = {
  gutter: 16,
  maxContentWidth: 560,
  desktopBreakpoint: 1024,
  desktopSidebarWidth: 232,
  desktopGutter: 32,
  desktopMaxContentWidth: 1200,
} as const;

/** Minimum interactive target: 44pt iOS / 48dp Android. */
export const minTarget = 44;

type Weight = TextStyle['fontWeight'];

function line(
  fontSize: number,
  lineHeight: number,
  fontWeight: Weight,
  letterSpacing = 0,
): TextStyle {
  return { fontSize, lineHeight, fontWeight, letterSpacing };
}

/** Platform serif stack until a display face is bundled with a verified licence. */
const serifFamily = Platform.select({
  ios: 'Georgia',
  android: 'serif',
  default: 'Georgia, "Times New Roman", serif',
});

function serif(fontSize: number, lineHeight: number, letterSpacing = 0): TextStyle {
  return { fontFamily: serifFamily, fontSize, lineHeight, fontWeight: '400', letterSpacing };
}

/** Display headings are serif; body, meta and the eyebrow stay in the system sans. */
export const typography = {
  display: serif(38, 42, -0.9),
  page: serif(30, 34, -0.5),
  section: serif(20, 26, -0.2),
  eyebrow: { ...line(10.5, 14, '600', 1.7), textTransform: 'uppercase' },
  tile: line(15, 20, '600', -0.1),
  body: line(15, 22, '400'),
  bodyStrong: line(15, 21, '600'),
  meta: line(12.5, 17, '500'),
  metaStrong: line(12.5, 17, '700'),
  number: { ...line(34, 38, '700', -0.8), fontVariant: ['tabular-nums'] },
  numberSmall: { ...line(20, 24, '700', -0.4), fontVariant: ['tabular-nums'] },
} as const;
