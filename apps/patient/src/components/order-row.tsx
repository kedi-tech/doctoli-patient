import { Link } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { StatusPill } from '@/components/status-pill';
import { ThemedText } from '@/components/themed-text';
import { Card } from '@/components/ui/card';
import { Spacing } from '@/constants/theme';
import type { PatientOrderView } from '@doctoli/domain/dto';
import { formatGnf } from '@doctoli/domain/money';
import { useCopy, useLocaleTag } from '@/hooks/use-copy';
import { useTheme } from '@/hooks/use-theme';

/**
 * One order in a list. Shared by the live list on the home tab and the
 * history, so a finished order looks like the same object it was while it was
 * running — a patient looking up what they paid in June should recognise the
 * row they watched in June.
 */
export function OrderRow({ order }: { order: PatientOrderView }) {
  const theme = useTheme();
  const t = useCopy();
  const locale = useLocaleTag();

  return (
    <Link href={{ pathname: '/order/[id]', params: { id: order.id } }} asChild>
      <Pressable accessibilityRole="button">
        {({ pressed }) => (
          <Card style={pressed && styles.pressed}>
            <View style={styles.rowHeader}>
              {/* The anonymous public ID is the only identifier in the system:
                  what the patient quotes to support, what the pharmacist prints
                  on the label, and what the courier sees. */}
              <ThemedText type="subtitle">{order.id}</ThemedText>
              <StatusPill status={order.status} />
            </View>

            <View style={[styles.divider, { backgroundColor: theme.border }]} />

            <View style={styles.rowFooter}>
              <View style={styles.rowMeta}>
                <ThemedText type="smallBold">{order.pharmacy.name}</ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {order.createdAt.toLocaleDateString(locale, {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })}
                </ThemedText>
              </View>

              {/* The number the patient actually pays, set in the price style:
                  bold and blue, so it survives a glance down a long list. */}
              {order.totals && (
                <View style={styles.amount}>
                  <ThemedText type="small" themeColor="textSecondary">
                    {t.orders.row.yourShare}
                  </ThemedText>
                  <ThemedText type="price">{formatGnf(order.totals.patientPaysNow)}</ThemedText>
                </View>
              )}
            </View>
          </Card>
        )}
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  rowHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: Spacing.two,
  },
  divider: { height: StyleSheet.hairlineWidth * 2, marginVertical: Spacing.one },
  rowFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
  rowMeta: { gap: 2, flexShrink: 1 },
  amount: { alignItems: 'flex-end' },
  pressed: { opacity: 0.85 },
});
