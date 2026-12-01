import { Pressable, StyleSheet, View, type ViewProps } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Elevation, Radius, Spacing, TapTarget } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/**
 * Level 1 in the elevation model: a white plane on the tinted page, held by a
 * hairline border and a blue-tinted ambient shadow rather than a grey one.
 *
 * `tone="flat"` drops to a recessed panel — used for quoted blocks and totals
 * that sit *inside* a card, where a second shadow would just add noise.
 */
export function Card({
  style,
  tone = 'raised',
  ...rest
}: ViewProps & { tone?: 'raised' | 'flat' }) {
  const theme = useTheme();

  return (
    <View
      style={[
        styles.card,
        tone === 'raised'
          ? [{ backgroundColor: theme.backgroundElement, borderColor: theme.border }, Elevation.card]
          : { backgroundColor: theme.backgroundSubtle, borderColor: 'transparent' },
        style,
      ]}
      {...rest}
    />
  );
}

/**
 * The primary action. Medical Blue by default; Health Green for pharmacy and
 * "this went right" paths, which is the design system's one use of the accent.
 */
export function PrimaryButton({
  label,
  onPress,
  disabled,
  tone = 'brand',
  icon,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  tone?: 'brand' | 'accent' | 'negative';
  icon?: React.ReactNode;
}) {
  const theme = useTheme();
  const background = tone === 'brand' ? theme.brand : tone === 'accent' ? theme.accent : theme.negative;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: background },
        pressed && styles.buttonPressed,
        disabled && styles.buttonDisabled,
      ]}>
      {icon}
      <ThemedText type="smallBold" themeColor={tone === 'accent' ? 'onAccent' : 'onBrand'}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

/** Ghost style: an outline in the same shape, for the second choice. */
export function SecondaryButton({
  label,
  onPress,
  icon,
}: {
  label: string;
  onPress: () => void;
  icon?: React.ReactNode;
}) {
  const theme = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        styles.secondary,
        { borderColor: theme.border, backgroundColor: theme.backgroundElement },
        pressed && styles.buttonPressed,
      ]}>
      {icon}
      <ThemedText type="smallBold" themeColor="brand">
        {label}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth * 2,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  button: {
    // 48dp, per the accessibility rule: the minimum tap target holds even when
    // the label is short enough that the button could be drawn smaller.
    minHeight: TapTarget,
    flexDirection: 'row',
    gap: Spacing.two,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
  },
  secondary: {
    borderWidth: StyleSheet.hairlineWidth * 2,
  },
  // On press the surface darkens rather than lifting: a tactile click without
  // moving the element in z-space.
  buttonPressed: { opacity: 0.82 },
  buttonDisabled: { opacity: 0.4 },
});
