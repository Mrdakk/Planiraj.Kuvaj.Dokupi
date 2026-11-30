import type { TextStyle, ViewStyle } from 'react-native';

/**
 * "Nedeljni sto" design tokens. Screens and components take every color, size,
 * radius and spacing from here; nothing visual is hardcoded elsewhere.
 *
 * Rules of the system:
 * - Cream page, white surfaces with a 1 px border. Shadows only on things that float
 *   (sheets, toasts, the floating button, a dragged card).
 * - Weight comes from the font family, never from `fontWeight`: the fonts are loaded as
 *   separate files, so `fontWeight` would only smear a fake bold over them.
 * - Text pairs below are at least 4.5:1 on the surfaces they are used on.
 */
export const colors = {
  primary: '#B04A17',
  primaryPressed: '#8F3A10',
  /** Tinted fill: secondary buttons, selected rows, icon tiles. */
  primarySoft: '#FCE9DB',
  primarySoftPressed: '#F8DAC4',
  primaryBorder: '#F0CDB3',
  /** Text on `primarySoft`. */
  primaryStrong: '#8F3A10',
  onPrimary: '#FFFFFF',

  background: '#FAF5EC',
  surface: '#FFFFFF',
  surfacePressed: '#F8F2E8',
  /** Quiet fill inside a white surface: amounts, neutral pills. */
  surfaceAlt: '#F6EEE2',
  /** Empty part of a progress bar, segmented control, switch. */
  track: '#EDE2D1',

  text: '#2B2018',
  textSecondary: '#5E5246',
  textMuted: '#75675A',

  border: '#E8DCCA',
  /** Outlines of empty controls: checkbox, cook circle, dashed slot. */
  borderStrong: '#CDBBA2',
  /** Line between rows of one list. */
  divider: '#F1E8DB',

  /** Olive: "in stock", done, group labels. */
  success: '#4A6136',
  successSoft: '#E6EFD9',
  successStrong: '#3F5530',
  cookedSurface: '#EEF2E8',
  cookedSurfacePressed: '#E2E8D8',
  cookedBorder: '#D5DFC8',

  danger: '#A63D30',
  dangerPressed: '#8E3427',
  dangerSoft: '#FBE6E0',
  dangerStrong: '#8E3427',
  warningSoft: '#FBEFCF',
  warningStrong: '#7A5200',

  switchThumb: '#FFFFFF',
  sheetHandle: '#DDCDB8',
  /** Warm brown instead of grey, so a dimmed screen stays in the palette. */
  overlay: 'rgba(58, 33, 14, 0.45)',
  toast: '#2B2018',
  toastAction: '#FFB98F',
} as const;

/** Soft background and readable text for one meal of the day. */
export const mealColors = {
  Doručak: { soft: '#FBEFCF', strong: '#7A5200' },
  Užina: { soft: '#E6EFD9', strong: '#3F5530' },
  Ručak: { soft: '#FCE9DB', strong: '#8F3A10' },
  Večera: { soft: '#ECE7F6', strong: '#51417F' },
  Desert: { soft: '#FBE4EC', strong: '#8C3558' },
} as const;

/** Background of the emoji tile, by kitchen category or store section. */
export const categoryTints: Record<string, string> = {
  Povrće: '#E6F0DA',
  Voće: '#FDE7DF',
  Meso: '#FBE3DE',
  'Mlečni proizvodi': '#E4EEF7',
  'Testenine i žitarice': '#FBEFCF',
  Konzervirano: '#F3E7D8',
  Začini: '#FCE9D4',
  Smrznuto: '#E0F0F5',
  Pekara: '#F8EAD3',
  'Hemija i kućna hemija': '#E9E8F6',
  Ostalo: '#F6EEE2',
};

export const fonts = {
  display: 'Fraunces_700Bold',
  body: 'SourceSans3_400Regular',
  bodyMedium: 'SourceSans3_500Medium',
  bodySemi: 'SourceSans3_600SemiBold',
  bodyBold: 'SourceSans3_700Bold',
} as const;

export const spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const borderRadius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
  full: 9999,
} as const;

/** Radius per component family, so buttons, cards and fields stay consistent. */
export const radii = {
  tag: borderRadius.sm,
  field: borderRadius.md,
  button: borderRadius.md,
  card: borderRadius.lg,
  hero: borderRadius.xl,
  sheet: borderRadius.xxl,
  pill: borderRadius.full,
} as const;

export const layout = {
  fabHeight: 54,
  /** Height of inputs, selects and regular buttons. */
  controlHeight: 50,
  rowHeight: 64,
  /** Bottom list padding so the last row clears the floating button. */
  fabClearance: 96,
  /** Bottom padding for a screen with a pinned action bar. */
  actionBarClearance: 112,
  /** Emoji tile size in list rows. */
  listEmoji: 42,
  heroEmoji: 84,
  /** Without the system bar below it. */
  tabBarHeight: 76,
  /** Day column in the week plan. */
  weekDayColumn: 44,
  emojiCell: 52,
  /** Sheets stop growing here on tablets. */
  maxSheetWidth: 620,
  sheetHandle: { width: 40, height: 4 },
} as const;

/** Minimum touch target (Apple HIG / Material). */
export const hit = {
  min: 44,
  slop: 8,
} as const;

export const iconSize = {
  xs: 16,
  sm: 18,
  md: 22,
  lg: 26,
  xl: 34,
} as const;

/** Only for things that float above the page. */
export const shadows = {
  md: { boxShadow: '0px 2px 8px rgba(74, 43, 18, 0.10)' },
  lg: { boxShadow: '0px 6px 20px rgba(74, 43, 18, 0.18)' },
  sheet: { boxShadow: '0px -6px 28px rgba(58, 33, 14, 0.18)' },
} as const satisfies Record<string, ViewStyle>;

/**
 * Five sizes only: 28 screen title, 20 recipe and sheet titles, 16 body, 14 secondary,
 * 13 labels. Nothing smaller than 13 and no all-caps labels.
 */
export const typography = {
  h1: { fontFamily: fonts.display, fontSize: 28, lineHeight: 34 },
  h2: { fontFamily: fonts.display, fontSize: 20, lineHeight: 26 },
  h3: { fontFamily: fonts.bodySemi, fontSize: 16, lineHeight: 22 },
  body: { fontFamily: fonts.body, fontSize: 16, lineHeight: 23 },
  bodyStrong: { fontFamily: fonts.bodySemi, fontSize: 16, lineHeight: 22 },
  bodySmall: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20 },
  bodySmallStrong: { fontFamily: fonts.bodySemi, fontSize: 14, lineHeight: 20 },
  label: { fontFamily: fonts.bodySemi, fontSize: 13, lineHeight: 18 },
  caption: { fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 18 },
  /** Group label such as "Ručak": sentence case, bold, olive. */
  overline: { fontFamily: fonts.bodyBold, fontSize: 14, lineHeight: 20 },
  button: { fontFamily: fonts.bodySemi, fontSize: 16, lineHeight: 22 },
  emoji: { fontSize: 28, lineHeight: 34 },
  emojiSmall: { fontSize: 20, lineHeight: 26 },
} as const satisfies Record<string, TextStyle>;
