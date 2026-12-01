import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing, type ThemeColor } from '@/constants/theme';
import { useCopy } from '@/hooks/use-copy';
import { useTheme } from '@/hooks/use-theme';
import { OrderStatus } from '@doctoli/domain/order';

/**
 * Maps a status to a tone. Anything that ended badly reads negative, anything
 * waiting on a third party reads pending, and only a completed delivery reads
 * positive — a `PREPARE` order is not good news yet, it is news that the wait
 * has changed hands.
 */
function toneFor(status: OrderStatus): { fg: ThemeColor; bg: ThemeColor } {
  switch (status) {
    case OrderStatus.LIVRE:
      return { fg: 'positive', bg: 'positiveSurface' };
    case OrderStatus.REJETEE_PHARMACIE:
    case OrderStatus.ANNULEE_PATIENT:
    case OrderStatus.EXPIREE:
    case OrderStatus.ECHEC_PAIEMENT:
    case OrderStatus.LIVRAISON_ECHOUEE:
    case OrderStatus.RETOURNEE:
      return { fg: 'negative', bg: 'negativeSurface' };
    default:
      return { fg: 'pending', bg: 'pendingSurface' };
  }
}

export function StatusPill({ status }: { status: OrderStatus }) {
  const t = useCopy();
  const tone = toneFor(status);
  return <Pill label={t.common.orderBadge[status]} fg={tone.fg} bg={tone.bg} />;
}

/**
 * The same pill, for labels that are not order statuses — a dispensing class,
 * a consultation state. Kept beside `StatusPill` so there is one pill shape in
 * the app rather than two that drift apart.
 */
export function Pill({ label, fg, bg }: { label: string; fg: ThemeColor; bg: ThemeColor }) {
  const theme = useTheme();

  return (
    <View style={[styles.pill, { backgroundColor: theme[bg] }]}>
      <ThemedText type="label" themeColor={fg}>
        {label}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  // Fully rounded, on a low-opacity tint of the status colour — the design
  // system's chip, deliberately a different shape from any button.
  pill: {
    alignSelf: 'flex-start',
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.one + 2,
    borderRadius: Radius.full,
    // A pill is a label, never a reason for a row to grow: it yields its width
    // to the title beside it and wraps inside its own shape rather than
    // pushing the row past the card. Long statuses and long medicine names are
    // both routine here, so this cannot be left to the labels behaving.
    flexShrink: 1,
    // And never more than half the row, whatever it is asked to say. Without
    // this a two-word badge still squeezes a clinic name like "CHU Donka —
    // Consultations externes" down to one word per line.
    maxWidth: '50%',
  },
});
