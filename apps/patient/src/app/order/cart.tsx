import { useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { patientApi } from '@/api/client';
import { currentPharmacyId } from '@/api/data';
import { QuantityStepper } from '@/components/quantity-stepper';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Card, PrimaryButton, SecondaryButton } from '@/components/ui/card';
import { ContainerMargin, MaxContentWidth, Spacing } from '@/constants/theme';
import type { CatalogueItem } from '@doctoli/domain/catalogue';
import { addGnf, formatGnf, multiplyGnf, ZERO, type Gnf } from '@doctoli/domain/money';
import { useBasket } from '@/hooks/use-basket';
import { useCopy } from '@/hooks/use-copy';
import { useTheme } from '@/hooks/use-theme';
import { goBackOr } from '@doctoli/domain/navigation';

/**
 * The basket, on its own screen.
 *
 * It used to sit at the top of the catalogue, where it pushed the products a
 * patient was still choosing between off the screen — the list gets *less*
 * usable the more you put in the basket, which is backwards. Here the
 * catalogue stays a catalogue, and this is where quantities are reviewed and
 * changed before anything is sent to a pharmacy.
 */
export default function CartScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const t = useCopy();

  const { basket, add, remove, clear } = useBasket();
  const [catalogue, setCatalogue] = useState<CatalogueItem[]>([]);

  // The same pharmacy the catalogue was browsed from: a basket is priced by
  // one counter's stock, not by "the cheapest in Conakry".
  useEffect(() => {
    patientApi.listCatalogue(currentPharmacyId()).then(setCatalogue);
  }, []);

  const lines = useMemo(
    () =>
      Object.entries(basket)
        .map(([id, quantity]) => ({ item: catalogue.find((c) => c.id === id), quantity }))
        .filter((line): line is { item: CatalogueItem; quantity: number } => !!line.item),
    [basket, catalogue],
  );

  const total: Gnf = useMemo(
    () => addGnf(...lines.map((line) => multiplyGnf(line.item.unitPrice, line.quantity)), ZERO),
    [lines],
  );

  // Emptying the basket from here leaves nothing to look at, so the screen
  // hands the patient back to the catalogue rather than sitting on a blank.
  if (lines.length === 0) {
    return (
      <ThemedView style={styles.centered}>
        <ThemedText type="subtitle">{t.orders.cart.emptyTitle}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary" style={styles.centeredText}>
          {t.orders.cart.emptyBody}
        </ThemedText>
        <PrimaryButton label={t.orders.cart.emptyAction} onPress={() => goBackOr(router, '/(tabs)/pharmacie')} />
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + Spacing.six },
        ]}>
        <View style={styles.list}>
          {lines.map((line) => (
            <Card key={line.item.id}>
              <ThemedText type="smallBold">{line.item.label}</ThemedText>
              <View style={styles.row}>
                <View style={styles.grow}>
                  <ThemedText type="price">
                    {formatGnf(multiplyGnf(line.item.unitPrice, line.quantity))}
                  </ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    {t.orders.cart.perUnit(formatGnf(line.item.unitPrice))}
                  </ThemedText>
                </View>
                <QuantityStepper
                  quantity={line.quantity}
                  label={line.item.label}
                  onIncrement={() => add(line.item.id)}
                  onDecrement={() => remove(line.item.id)}
                />
              </View>
            </Card>
          ))}
        </View>

        <Card tone="flat">
          <View style={styles.row}>
            <ThemedText type="smallBold" style={styles.grow}>
              {t.orders.cart.indicativeTotal}
            </ThemedText>
            <ThemedText type="price">{formatGnf(total)}</ThemedText>
          </View>
          {/* Said here rather than at payment, because this is the number the
              patient is deciding against. */}
          <ThemedText type="small" themeColor="textSecondary">
            {t.orders.cart.confirmNote}
          </ThemedText>
        </Card>

        <View style={[styles.actions, { borderTopColor: theme.border }]}>
          <PrimaryButton
            label={t.common.continue}
            onPress={() =>
              router.push({
                pathname: '/order/direct',
                params: { basket: JSON.stringify(basket) },
              })
            }
          />
          <SecondaryButton label={t.orders.cart.clear} onPress={clear} />
        </View>
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: Spacing.three, padding: ContainerMargin },
  centeredText: { textAlign: 'center' },
  content: {
    paddingHorizontal: ContainerMargin,
    paddingVertical: Spacing.three,
    gap: Spacing.three,
    maxWidth: MaxContentWidth,
    width: '100%',
    alignSelf: 'center',
  },
  list: { gap: Spacing.three },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  grow: { flex: 1, gap: 2 },
  actions: { gap: Spacing.two, paddingTop: Spacing.three, borderTopWidth: StyleSheet.hairlineWidth * 2 },
});
