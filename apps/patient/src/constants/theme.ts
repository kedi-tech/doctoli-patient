/**
 * L'Essence de Soin — the patient app's design system.
 *
 * See `design/l_essence_de_soin/DESIGN.md`. The palette is anchored by a deep
 * Medical Blue that carries authority, with a Soft Health Green reserved for
 * pharmacy flows and anything that has gone right. Surfaces are a blue-tinted
 * white rather than pure white, because a phone held at arm's length in bright
 * Conakry daylight is a harsher read than a desk monitor.
 *
 * Both light and dark are defined against the same roles, so a screen written
 * once works in both without branching.
 */

import '@/global.css';

import { Platform } from 'react-native';

export const Colors = {
  light: {
    text: '#1a1c1e',
    background: '#f9f9fc',
    /** Cards and raised rows: Level 1 in the elevation model. */
    backgroundElement: '#ffffff',
    /** A pressed row, or a recessed panel inside a card. */
    backgroundSelected: '#eeeef0',
    /** The next step down again — search fields, quoted blocks. */
    backgroundSubtle: '#f3f3f6',
    textSecondary: '#434654',
    border: '#c3c6d6',

    /** Medical Blue: the primary action and every headline. */
    brand: '#0052cc',
    /** The deeper blue of the wordmark and pressed states. */
    brandDeep: '#003d9b',
    onBrand: '#ffffff',
    /** Tinted blue ground, for icon medallions and quiet chips. */
    brandSurface: '#dae2ff',

    /** Soft Health Green: pharmacy paths, and anything that has gone right. */
    accent: '#006d43',
    onAccent: '#ffffff',
    accentSurface: '#75f8b3',

    /** Covered by the insurer, payment confirmed, delivered. */
    positive: '#006d43',
    positiveSurface: '#c8f6dd',
    /** Awaiting someone else: the pharmacy, the insurer, the network. */
    pending: '#8a5300',
    pendingSurface: '#ffddb6',
    /** Refused, expired, failed payment, failed delivery. */
    negative: '#ba1a1a',
    negativeSurface: '#ffdad6',

    /** The patient's own share — the number they actually pay. */
    patientShare: '#0052cc',
    /** The tiers-payant share, styled as settled rather than owed. */
    insurerShare: '#006d43',
  },
  dark: {
    text: '#f0f0f3',
    background: '#111316',
    backgroundElement: '#1b1e22',
    backgroundSelected: '#2a2e33',
    backgroundSubtle: '#212429',
    textSecondary: '#c3c6d6',
    border: '#3a3e45',

    brand: '#b2c5ff',
    brandDeep: '#dae2ff',
    onBrand: '#001848',
    brandSurface: '#0040a2',

    accent: '#59de9b',
    onAccent: '#002111',
    accentSurface: '#005232',

    positive: '#59de9b',
    positiveSurface: '#00351f',
    pending: '#ffb95c',
    pendingSurface: '#4a2f00',
    negative: '#ffb4ab',
    negativeSurface: '#5d0f0c',

    patientShare: '#b2c5ff',
    insurerShare: '#59de9b',
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

/**
 * The dual-font pairing the design system calls for: Outfit for headlines —
 * geometric, friendly, approachable — and Inter for everything functional,
 * where legibility at small sizes matters more than character.
 *
 * These names must match the keys loaded in `useAppFonts`; the system fallback
 * only applies on web before the webfont resolves.
 */
export const Fonts = {
  /** Outfit, for headlines. */
  heading: 'Outfit_600SemiBold',
  headingBold: 'Outfit_700Bold',
  /** Inter, for body copy, labels and controls. */
  sans: 'Inter_400Regular',
  sansMedium: 'Inter_500Medium',
  sansBold: 'Inter_600SemiBold',
  mono: Platform.select({ ios: 'ui-monospace', default: 'monospace' }),
} as const;

/**
 * The type scale, lifted from the design system's frontmatter. Screens name a
 * step rather than a pixel size, so the scale can move in one place.
 */
export const Type = {
  displayLg: { fontFamily: Fonts.headingBold, fontSize: 32, lineHeight: 40, letterSpacing: -0.6 },
  headlineLg: { fontFamily: Fonts.headingBold, fontSize: 28, lineHeight: 36 },
  headlineMd: { fontFamily: Fonts.heading, fontSize: 24, lineHeight: 32 },
  headlineSm: { fontFamily: Fonts.heading, fontSize: 20, lineHeight: 28 },
  bodyLg: { fontFamily: Fonts.sans, fontSize: 18, lineHeight: 28 },
  bodyMd: { fontFamily: Fonts.sans, fontSize: 16, lineHeight: 24 },
  labelMd: { fontFamily: Fonts.sansBold, fontSize: 14, lineHeight: 20 },
  labelSm: { fontFamily: Fonts.sansMedium, fontSize: 12, lineHeight: 16 },
} as const;

/** The 4px soft grid. */
export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

/** Container margin from the design system: 20px, not the 16px gutter. */
export const ContainerMargin = 20;

/**
 * Rounded (2xl) shapes: enough curvature to take the sharpness out of a
 * medical interface without rounding small components into lozenges.
 */
export const Radius = {
  sm: 4,
  md: 12,
  lg: 16,
  xl: 24,
  full: 9999,
} as const;

/**
 * Ambient shadows tinted with the primary blue rather than black, so a raised
 * card still reads as clinical rather than heavy.
 */
export const Elevation = {
  card: {
    shadowColor: '#0052cc',
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  floating: {
    shadowColor: '#0052cc',
    shadowOpacity: 0.16,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
} as const;

/** Minimum tap target, per the accessibility rule in the design system. */
export const TapTarget = 48;

/**
 * How much room a screen leaves at the bottom for the tab bar to sit over.
 *
 * The web build draws its own floating pill rather than a native tab bar, and
 * it needs the allowance just as much — at zero, the last row of every screen
 * ends up underneath it.
 */
export const BottomTabInset = Platform.select({ ios: 50, android: 80, web: 76 }) ?? 0;
export const MaxContentWidth = 800;
