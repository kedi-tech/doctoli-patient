import { useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { patientApi } from '@/api/client';
import { currentPharmacyId } from '@/api/data';
import { QuantityStepper } from '@/components/quantity-stepper';
import { Pill } from '@/components/status-pill';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Card } from '@/components/ui/card';
import {
  BottomTabInset,
  ContainerMargin,
  Elevation,
  Fonts,
  MaxContentWidth,
  Radius,
  Spacing,
  TapTarget,
} from '@/constants/theme';
import { isDirectOrderable, searchCatalogue, type CatalogueItem } from '@doctoli/domain/catalogue';
import { addGnf, formatGnf, multiplyGnf, ZERO, type Gnf } from '@doctoli/domain/money';
import { useBasket } from '@/hooks/use-basket';
import { useCopy } from '@/hooks/use-copy';
import { useTheme } from '@/hooks/use-theme';

/**
 * Buying without a prescription.
 *
 * The rule this screen exists to enforce is that only `sans ordonnance`
 * products can go in the basket. Prescription-only medicines are still
 * *listed* — someone searching for amoxicilline must be told it needs an
 * ordonnance, not shown an empty result and left to conclude the pharmacy has
 * none — but their row offers a route to the prescription flow instead of an
 * add button.
 */
/** Height of the floating basket bar plus the gap it keeps from the list. */
const BASKET_BAR_CLEARANCE = 96;

export default function PharmacieScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const t = useCopy();

  const [catalogue, setCatalogue] = useState<CatalogueItem[]>([]);
  const [query, setQuery] = useState('');
  const { basket, count, add: addToBasket, remove } = useBasket();

  useEffect(() => {
    patientApi.listCatalogue(currentPharmacyId()).then(setCatalogue);
  }, []);

  const results = useMemo(() => searchCatalogue(catalogue, query), [catalogue, query]);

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

  const add = useCallback(
    (item: CatalogueItem) => {
      // Belt and braces: the row for a listed medicine has no add button, and
      // this refuses one anyway. The rule is worth stating twice.
      if (!isDirectOrderable(item)) return;
      addToBasket(item.id);
    },
    [addToBasket],
  );

  return (
    <ThemedView style={styles.container}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: insets.top + Spacing.three,
            // The floating basket bar sits over the list, so the list has to
            // end above it — otherwise the last product's Ajouter button is
            // permanently behind it.
            paddingBottom:
              insets.bottom +
              BottomTabInset +
              (count > 0 ? BASKET_BAR_CLEARANCE : Spacing.four),
          },
        ]}
        keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <ThemedText type="display">{t.orders.catalogue.title}</ThemedText>
          <ThemedText type="default" themeColor="textSecondary">
            {t.orders.catalogue.subtitle}
          </ThemedText>
        </View>

        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder={t.orders.catalogue.searchPlaceholder}
          placeholderTextColor={theme.textSecondary}
          style={[
            styles.search,
            { color: theme.text, borderColor: theme.border, backgroundColor: theme.backgroundSubtle },
          ]}
        />

        <View style={styles.list}>
          {results.map((item) => {
            const orderable = isDirectOrderable(item);
            const quantity = basket[item.id] ?? 0;

            return (
              <Card key={item.id}>
                {/* The name gets the full width. Medicine names are long and
                    unfamiliar — "Artéméther/Luméfantrine 20/120" — and a chip
                    sharing their line breaks them a word at a time. */}
                <ThemedText type="subtitle">{item.label}</ThemedText>

                <View style={styles.row}>
                  <Pill
                    label={t.common.dispensing[item.dispensingClass]}
                    fg={orderable ? 'positive' : 'pending'}
                    bg={orderable ? 'positiveSurface' : 'pendingSurface'}
                  />
                  {item.shortIndication ? (
                    <ThemedText type="small" themeColor="textSecondary" style={styles.grow}>
                      {item.shortIndication}
                    </ThemedText>
                  ) : null}
                </View>

                <View style={styles.row}>
                  <ThemedText type="price" style={styles.grow}>
                    {formatGnf(item.unitPrice)}
                  </ThemedText>

                  {!item.inStock ? (
                    <ThemedText type="small" themeColor="negative">
                      {t.orders.catalogue.outOfStock}
                    </ThemedText>
                  ) : orderable ? (
                    quantity > 0 ? (
                      <QuantityStepper
                        quantity={quantity}
                        label={item.label}
                        onIncrement={() => add(item)}
                        onDecrement={() => remove(item.id)}
                      />
                    ) : (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={t.orders.catalogue.addA11y(item.label)}
                        onPress={() => add(item)}
                        style={[styles.addButton, { backgroundColor: theme.brand }]}>
                        <ThemedText type="smallBold" themeColor="onBrand">
                          {t.orders.catalogue.add}
                        </ThemedText>
                      </Pressable>
                    )
                  ) : (
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => router.push('/order/new')}>
                      <ThemedText type="smallBold" themeColor="brand">
                        {t.orders.catalogue.sendPrescription}
                      </ThemedText>
                    </Pressable>
                  )}
                </View>
              </Card>
            );
          })}

          {results.length === 0 && (
            <Card>
              <ThemedText type="smallBold">{t.orders.catalogue.noResultsTitle}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {t.orders.catalogue.noResultsBody(query)}
              </ThemedText>
            </Card>
          )}
        </View>
      </ScrollView>

      {/* The basket rides at the bottom instead of at the top of the list.
          Two reasons: it stays reachable with a thumb however far down the
          catalogue you have scrolled, and it costs the products no room —
          the old inline card grew with every item added, pushing the things
          still being chosen between off the screen. */}
      {count > 0 && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.orders.catalogue.basketA11y(count, formatGnf(total))}
          onPress={() => router.push('/order/cart')}
          style={({ pressed }) => [
            styles.basketBar,
            { bottom: insets.bottom + BottomTabInset + Spacing.two, backgroundColor: theme.brand },
            pressed && styles.pressed,
          ]}>
          <View style={styles.grow}>
            <ThemedText type="smallBold" themeColor="onBrand">
              {t.orders.catalogue.viewBasket(count)}
            </ThemedText>
            <ThemedText type="small" themeColor="onBrand">
              {t.orders.catalogue.indicativeTotal(formatGnf(total))}
            </ThemedText>
          </View>
          <ThemedText type="smallBold" themeColor="onBrand">
            ›
          </ThemedText>
        </Pressable>
      )}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: {
    paddingHorizontal: ContainerMargin,
    paddingVertical: Spacing.three,
    gap: Spacing.four,
    maxWidth: MaxContentWidth,
    width: '100%',
    alignSelf: 'center',
  },
  header: { gap: Spacing.two },
  // Pill-shaped, on a recessed tint rather than a white field — the design
  // system's search treatment, distinct from a form input you must fill in.
  search: {
    minHeight: TapTarget + 4,
    fontFamily: Fonts.sans,
    fontSize: 16,
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderRadius: Radius.full,
    paddingHorizontal: Spacing.four,
  },
  list: { gap: Spacing.three },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  grow: { flex: 1 },
  addButton: {
    minHeight: 44,
    paddingHorizontal: Spacing.four,
    justifyContent: 'center',
    borderRadius: Radius.md,
  },
  basketBar: {
    position: 'absolute',
    left: ContainerMargin,
    right: ContainerMargin,
    alignSelf: 'center',
    maxWidth: MaxContentWidth,
    minHeight: TapTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.two,
    borderRadius: Radius.full,
    ...Elevation.card,
  },
  pressed: { opacity: 0.82 },
});
