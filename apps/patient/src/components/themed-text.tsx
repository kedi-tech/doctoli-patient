import { StyleSheet, Text, type TextProps } from 'react-native';

import { Fonts, ThemeColor, Type } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/**
 * Every piece of text in the app goes through one of these steps.
 *
 * The names are the design system's own — `display`, `headline`, `body`,
 * `label` — so a screen asks for a role rather than a pixel size, and the
 * Outfit/Inter split is decided here rather than at each call site.
 */
export type ThemedTextProps = TextProps & {
  type?:
    | 'display'
    | 'title'
    | 'headline'
    | 'subtitle'
    | 'bodyLarge'
    | 'default'
    | 'small'
    | 'smallBold'
    | 'label'
    | 'link'
    | 'linkPrimary'
    | 'price'
    | 'code';
  themeColor?: ThemeColor;
};

export function ThemedText({ style, type = 'default', themeColor, ...rest }: ThemedTextProps) {
  const theme = useTheme();

  return (
    <Text
      style={[
        { color: theme[themeColor ?? 'text'] },
        styles[type],
        type === 'linkPrimary' && { color: theme.brand },
        type === 'price' && { color: theme.brand },
        style,
      ]}
      {...rest}
    />
  );
}

const styles = StyleSheet.create({
  /* Outfit — headlines only. */
  display: Type.displayLg,
  title: Type.headlineLg,
  headline: Type.headlineMd,
  subtitle: Type.headlineSm,

  /* Inter — everything functional. */
  bodyLarge: Type.bodyLg,
  default: Type.bodyMd,
  small: Type.labelSm,
  smallBold: Type.labelMd,
  label: { ...Type.labelSm, letterSpacing: 0.4, textTransform: 'uppercase' },
  link: { ...Type.labelMd, lineHeight: 28 },
  linkPrimary: { ...Type.labelMd, lineHeight: 28 },
  /* Prices are bold and blue by rule: in GNF the digit count is long enough
     that a price set as body copy disappears into the sentence around it. */
  price: { fontFamily: Fonts.headingBold, fontSize: 20, lineHeight: 28 },
  code: { fontFamily: Fonts.mono, fontSize: 12, lineHeight: 18 },
});
