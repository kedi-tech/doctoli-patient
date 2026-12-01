import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { patientApi } from '@/api/client';
import { currentPharmacyId } from '@/api/data';
import { LocationPicker } from '@/components/location-picker';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Card, PrimaryButton, SecondaryButton } from '@/components/ui/card';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import type { CatalogueItem } from '@doctoli/domain/catalogue';
import type { GeoPoint, PharmacySummary } from '@doctoli/domain/dto';
import { addGnf, formatGnf, multiplyGnf, ZERO } from '@doctoli/domain/money';
import { useBasket } from '@/hooks/use-basket';
import { useCopy } from '@/hooks/use-copy';
import { useSession } from '@/hooks/use-session';
import { useTheme } from '@/hooks/use-theme';
import { goBackOr } from '@doctoli/domain/navigation';

const APPROXIMATE_POSITION = { latitude: 9.5092, longitude: -13.7122 };

/**
 * Checkout for a basket the patient built themselves.
 *
 * Deliberately says nothing about insurance. A direct purchase is not a
 * reimbursable act — there is no prescription behind it — and showing an
 * insured patient a coverage badge here would promise a refund that will never
 * come. The one line about paying in full is the honest version of that.
 */
export default function DirectOrderScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const t = useCopy();
  const { basket } = useLocalSearchParams<{ basket: string }>();
  const { clear: clearBasket } = useBasket();
  const { session } = useSession();

  const [catalogue, setCatalogue] = useState<CatalogueItem[]>([]);
  const [pharmacies, setPharmacies] = useState<PharmacySummary[]>([]);
  const [pharmacyId, setPharmacyId] = useState<string>();
  // Pre-filled with the address given at signup: most orders go to the same
  // door, and the patient can still edit it for this one.
  const [addressDescription, setAddressDescription] = useState(
    session?.profile?.addressDescription ?? '',
  );
  const [arrivalNote, setArrivalNote] = useState('');
  // Where the courier navigates to: the confirmed GPS pin, or the city
  // centre until the patient shares one.
  const [pin, setPin] = useState<GeoPoint>(APPROXIMATE_POSITION);
  const [submitting, setSubmitting] = useState(false);

  const quantities: Record<string, number> = useMemo(() => {
    try {
      return JSON.parse(basket ?? '{}');
    } catch {
      return {};
    }
  }, [basket]);

  useEffect(() => {
    patientApi.listCatalogue(currentPharmacyId()).then(setCatalogue);
    patientApi.listNearbyPharmacies(APPROXIMATE_POSITION).then((result) => {
      setPharmacies(result);
      setPharmacyId((current) => current ?? result[0]?.id);
    });
  }, []);

  const lines = useMemo(
    () =>
      Object.entries(quantities)
        .map(([id, quantity]) => ({ item: catalogue.find((c) => c.id === id), quantity }))
        .filter((line): line is { item: CatalogueItem; quantity: number } => !!line.item),
    [quantities, catalogue],
  );

  const total = useMemo(
    () => addGnf(...lines.map((line) => multiplyGnf(line.item.unitPrice, line.quantity)), ZERO),
    [lines],
  );

  const canSubmit =
    lines.length > 0 && !!pharmacyId && addressDescription.trim().length > 0 && !submitting;

  const submit = useCallback(async () => {
    if (!canSubmit || !pharmacyId) return;
    setSubmitting(true);
    try {
      const order = await patientApi.submitDirectOrder({
        pharmacyId,
        deliveryAddress: {
          description: addressDescription.trim(),
          pin,
          arrivalNote: arrivalNote.trim() || undefined,
        },
        items: Object.entries(quantities).map(([catalogueItemId, quantity]) => ({
          catalogueItemId,
          quantity,
        })),
      });
      // The basket has become an order; leaving it filled would put a "voir
      // le panier" bar back over the catalogue for items already on their way.
      clearBasket();
      router.replace({ pathname: '/order/[id]', params: { id: order.id } });
    } catch {
      setSubmitting(false);
    }
  }, [canSubmit, pharmacyId, addressDescription, arrivalNote, pin, quantities, clearBasket, router]);

  return (
    <ThemedView style={styles.container}>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + Spacing.six }]}
        keyboardShouldPersistTaps="handled">
        <ThemedText type="smallBold">{t.orders.direct.stepBasket}</ThemedText>
        <Card>
          {lines.map((line) => (
            <View key={line.item.id} style={styles.row}>
              <ThemedText type="small" style={styles.grow}>
                {line.quantity} × {line.item.label}
              </ThemedText>
              <ThemedText type="small">
                {formatGnf(multiplyGnf(line.item.unitPrice, line.quantity))}
              </ThemedText>
            </View>
          ))}
          <View style={styles.row}>
            <ThemedText type="smallBold" style={styles.grow}>
              {t.orders.direct.indicativeTotal}
            </ThemedText>
            <ThemedText type="smallBold">{formatGnf(total)}</ThemedText>
          </View>
          <ThemedText type="small" themeColor="textSecondary">
            {t.orders.direct.notReimbursable}
          </ThemedText>
        </Card>

        <ThemedText type="smallBold">{t.orders.direct.stepPharmacy}</ThemedText>
        <View style={styles.list}>
          {pharmacies.map((pharmacy) => {
            const selected = pharmacy.id === pharmacyId;
            return (
              <Pressable
                key={pharmacy.id}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                onPress={() => setPharmacyId(pharmacy.id)}>
                <Card
                  style={[
                    selected && { backgroundColor: theme.backgroundSelected },
                    selected && { borderColor: theme.brand, borderWidth: 2 },
                  ]}>
                  <ThemedText type="smallBold">{pharmacy.name}</ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    {pharmacy.addressDescription}
                  </ThemedText>
                </Card>
              </Pressable>
            );
          })}
        </View>

        <ThemedText type="smallBold">{t.orders.direct.stepAddress}</ThemedText>
        <Card>
          <TextInput
            value={addressDescription}
            onChangeText={setAddressDescription}
            placeholder={t.orders.direct.addressPlaceholder}
            placeholderTextColor={theme.textSecondary}
            multiline
            style={[styles.input, { color: theme.text, borderColor: theme.border }]}
          />
          <LocationPicker
            onConfirm={(found, confirmedPin) => {
              if (found) setAddressDescription(found);
              setPin(confirmedPin);
            }}
          />
          <TextInput
            value={arrivalNote}
            onChangeText={setArrivalNote}
            placeholder={t.orders.direct.courierNotePlaceholder}
            placeholderTextColor={theme.textSecondary}
            multiline
            style={[styles.input, { color: theme.text, borderColor: theme.border }]}
          />
        </Card>

        <PrimaryButton
          label={submitting ? t.orders.direct.sending : t.orders.direct.submit}
          onPress={submit}
          disabled={!canSubmit}
        />
        <SecondaryButton label={t.orders.direct.back} onPress={() => goBackOr(router, '/(tabs)/pharmacie')} />
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: {
    padding: Spacing.three,
    gap: Spacing.three,
    maxWidth: MaxContentWidth,
    width: '100%',
    alignSelf: 'center',
  },
  list: { gap: Spacing.two },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  grow: { flex: 1 },
  input: {
    minHeight: 48,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: Spacing.two,
    padding: Spacing.two,
    textAlignVertical: 'top',
  },
});
