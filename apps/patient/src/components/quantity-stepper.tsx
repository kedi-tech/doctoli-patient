import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useCopy } from '@/hooks/use-copy';
import { useTheme } from '@/hooks/use-theme';

/**
 * − n + , the one control for changing how many of something is in the
 * basket. Shared by the catalogue row and the cart so that the two places a
 * patient changes a quantity behave and look identical.
 */
export function QuantityStepper({
  quantity,
  label,
  onIncrement,
  onDecrement,
}: {
  quantity: number;
  /** What is being counted, for the screen reader: "Ajouter un Paracétamol". */
  label: string;
  onIncrement: () => void;
  onDecrement: () => void;
}) {
  const t = useCopy();

  return (
    <View style={styles.stepper}>
      <StepperButton symbol="−" accessibilityLabel={t.orders.catalogue.stepperRemove(label)} onPress={onDecrement} />
      <ThemedText type="smallBold">{quantity}</ThemedText>
      <StepperButton symbol="+" accessibilityLabel={t.orders.catalogue.stepperAdd(label)} onPress={onIncrement} />
    </View>
  );
}

function StepperButton({
  symbol,
  accessibilityLabel,
  onPress,
}: {
  symbol: string;
  accessibilityLabel: string;
  onPress: () => void;
}) {
  const theme = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => [
        styles.stepperButton,
        { borderColor: theme.border },
        pressed && styles.pressed,
      ]}>
      <ThemedText type="smallBold">{symbol}</ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  stepper: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  stepperButton: {
    width: 40,
    height: 40,
    borderRadius: Radius.full,
    borderWidth: StyleSheet.hairlineWidth * 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.82 },
});
