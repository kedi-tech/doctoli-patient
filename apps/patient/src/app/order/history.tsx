import { useMemo } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { OrderRow } from '@/components/order-row';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Card } from '@/components/ui/card';
import { ContainerMargin, MaxContentWidth, Spacing } from '@/constants/theme';
import type { PatientOrderView } from '@doctoli/domain/dto';
import { addGnf, formatGnf, ZERO, type Gnf } from '@doctoli/domain/money';
import { isSuccessful, isTerminal } from '@doctoli/domain/order';
import { useCopy } from '@/hooks/use-copy';
import { useOrders } from '@/hooks/use-orders';

/**
 * Everything that is finished — delivered, cancelled, refused, expired.
 *
 * Kept off the home tab on purpose. Home answers "where is my order", and a
 * list that mixes a courier who is fifteen minutes away with a delivery from
 * March answers it slowly. Nothing is deleted, though: a patient claiming
 * against their insurance needs last quarter's orders as much as this
 * morning's.
 */
export default function OrderHistoryScreen() {
  const insets = useSafeAreaInsets();
  const t = useCopy();
  const { data: orders, loading } = useOrders();

  const past = useMemo(
    () => (orders ?? []).filter((order) => isTerminal(order.status)),
    [orders],
  );

  // What the patient actually paid across every delivered order. Only
  // successful ones count — a cancelled order refunds, and adding it here
  // would inflate a number someone may well be reading to their insurer.
  const spent: Gnf = useMemo(
    () =>
      addGnf(
        ...past
          .filter((order) => isSuccessful(order.status))
          .map((order) => order.totals?.patientPaysNow ?? ZERO),
        ZERO,
      ),
    [past],
  );

  return (
    <ThemedView style={styles.container}>
      <FlatList
        contentInsetAdjustmentBehavior="automatic"
        data={past}
        keyExtractor={(order) => order.id}
        renderItem={({ item }: { item: PatientOrderView }) => <OrderRow order={item} />}
        contentContainerStyle={[
          styles.list,
          { paddingTop: Spacing.three, paddingBottom: insets.bottom + Spacing.six },
        ]}
        ListHeaderComponent={
          past.length > 0 ? (
            <Card tone="flat" style={styles.summary}>
              <View style={styles.summaryRow}>
                <ThemedText type="smallBold" style={styles.grow}>
                  {t.orders.history.finishedCount(past.length)}
                </ThemedText>
                <ThemedText type="price">{formatGnf(spent)}</ThemedText>
              </View>
              <ThemedText type="small" themeColor="textSecondary">
                {t.orders.history.spentNote}
              </ThemedText>
            </Card>
          ) : undefined
        }
        ListEmptyComponent={
          loading ? (
            <ActivityIndicator style={styles.loader} />
          ) : (
            <View style={styles.empty}>
              <ThemedText type="headline" style={styles.centered}>
                {t.orders.history.emptyTitle}
              </ThemedText>
              <ThemedText type="default" themeColor="textSecondary" style={styles.centered}>
                {t.orders.history.emptyBody}
              </ThemedText>
            </View>
          )
        }
        ItemSeparatorComponent={() => <View style={styles.separator} />}
      />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  list: {
    paddingHorizontal: ContainerMargin,
    maxWidth: MaxContentWidth,
    width: '100%',
    alignSelf: 'center',
  },
  summary: { marginBottom: Spacing.four },
  summaryRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  grow: { flex: 1 },
  separator: { height: Spacing.three },
  empty: { gap: Spacing.two, paddingVertical: Spacing.six, alignItems: 'center' },
  centered: { textAlign: 'center' },
  loader: { paddingVertical: Spacing.six },
});
