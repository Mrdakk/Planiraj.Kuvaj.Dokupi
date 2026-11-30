/**
 * "Nedeljni sto" design tokens. Screens and components take every color, size,
 * radius and spacing from here; nothing visual is hardcoded elsewhere.
 */
export const colors = {
  /** 5.7:1 under white text, 4.7:1 as text on the background. */
  primary: '#A84A1A',
  primarySoft: '#FBEFE4',
  onPrimary: '#FFFFFF',
  /** Cream table. White cards sit on it at 1.23:1 and always carry a visible border. */
  background: '#EFE7DA',
  surface: '#FFFFFF',
  surfacePressed: '#F5EFE6',
  surfaceRaised: '#E6DCCB',
  surfaceAlt: '#F3ECE1',
  sheet: '#FFFFFF',
  sheetField: '#FFFFFF',
  sheetHandle: '#D9CBB8',
  switchThumb: '#FFFFFF',
  text: '#2A2118',
  textOnLight: '#2A2118',
  textOnLightMuted: '#6B5E52',
  textSecondary: '#5E5246',
  /** 5.1:1 on background, 6.3:1 on cards. */
  textMuted: '#6B5E52',
  border: '#D9CBB8',
  /** Olive for group labels and "in stock" amounts: 5.6:1 on background. */
  success: '#4F5F41',
  successSoft: '#E5ECDD',
  cookedSurface: '#EEF2E8',
  cookedSurfacePressed: '#E2E8D8',
  danger: '#A63D30',
  dangerSoft: '#F6E4DE',
  overlay: 'rgba(42, 33, 24, 0.32)',
} as const;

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
  md: 10,
  lg: 14,
  xl: 18,
  xxl: 24,
  full: 9999,
} as const;

/** Radius per component family, so buttons, cards and fields stay consistent. */
export const radii = {
  field: borderRadius.md,
  button: borderRadius.lg,
  card: borderRadius.lg,
  sheet: borderRadius.xxl,
  pill: borderRadius.full,
} as const;

export const layout = {
  fabHeight: 52,
  /** Height of inputs, pickers and regular buttons. */
  controlHeight: 48,
  /** Bottom list padding so the last row clears one floating button. */
  fabClearance: 96,
  /** Bottom list padding when a secondary button sits above the floating button. */
  fabStackClearance: 160,
  /** Bottom padding for a screen with a pinned action bar. */
  actionBarClearance: 104,
  /** Separator inset that lines up with text after a 36 pt emoji badge. */
  listInset: 60,
  /** Emoji badge size in list rows. */
  listEmoji: 36,
  tabBarHeight: 80,
  /** Width of the "1." column in recipe steps. */
  stepIndexWidth: 28,
  dayColumnWidth: 86,
  /** Day column in the week plan. */
  weekDayColumn: 44,
  emojiCell: 52,
  sheetHandle: { width: 36, height: 4 },
} as const;

/** Minimum touch target (Apple HIG / Material). */
export const hit = {
  min: 44,
  slop: 8,
} as const;

export const iconSize = {
  sm: 18,
  md: 22,
  lg: 26,
  xl: 32,
} as const;

export const shadows = {
  /** Cards are separated by their border, not a shadow. */
  sm: {
    shadowColor: '#2A2118',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
  },
  md: {
    shadowColor: '#2A2118',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
  },
  lg: {
    shadowColor: '#2A2118',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 4,
  },
} as const;

/**
 * Five sizes only: 28 screen title, 20 recipe and sheet titles, 16 body, 14 secondary,
 * 13 labels. Nothing smaller than 13 and no all-caps labels.
 */
export const typography = {
  h1: {
    fontFamily: fonts.display,
    fontSize: 28,
    fontWeight: '700' as const,
    lineHeight: 34,
  },
  h2: {
    fontFamily: fonts.display,
    fontSize: 20,
    fontWeight: '700' as const,
    lineHeight: 26,
  },
  h3: {
    fontFamily: fonts.bodySemi,
    fontSize: 16,
    fontWeight: '600' as const,
    lineHeight: 22,
  },
  body: {
    fontFamily: fonts.body,
    fontSize: 16,
    fontWeight: '400' as const,
    lineHeight: 22,
  },
  bodySmall: {
    fontFamily: fonts.body,
    fontSize: 14,
    fontWeight: '400' as const,
    lineHeight: 20,
  },
  label: {
    fontFamily: fonts.bodySemi,
    fontSize: 13,
    fontWeight: '600' as const,
    lineHeight: 18,
  },
  caption: {
    fontFamily: fonts.bodyMedium,
    fontSize: 13,
    fontWeight: '500' as const,
    lineHeight: 18,
  },
  /** Group label such as "Ručak": sentence case, bold, olive. */
  overline: {
    fontFamily: fonts.bodyBold,
    fontSize: 14,
    fontWeight: '700' as const,
    lineHeight: 20,
  },
  button: {
    fontFamily: fonts.bodySemi,
    fontSize: 16,
    fontWeight: '600' as const,
    lineHeight: 22,
  },
  displayTitle: {
    fontFamily: fonts.display,
    fontSize: 20,
    fontWeight: '700' as const,
    lineHeight: 26,
  },
  cardTitle: {
    fontFamily: fonts.display,
    fontSize: 20,
    fontWeight: '700' as const,
    lineHeight: 26,
  },
  emoji: {
    fontSize: 28,
    lineHeight: 34,
  },
  emojiSmall: {
    fontSize: 20,
    lineHeight: 24,
  },
} as const;
