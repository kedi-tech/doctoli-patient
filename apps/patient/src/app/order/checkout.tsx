/**
 * The last step before the prescription leaves the phone: pickup at the
 * counter or express delivery, how the patient pays their share (Mobile Money
 * or cash at handover), and an estimate of what they will pay. Tiers-payant:
 * the insurer's share is never asked of the patient.
 */

import { useRouter } from 'expo-router';
import { useCallback, useMemo, useState, useSyncExternalStore } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { patientApi } from '@/api/client';
import { catalogue, DELIVERY_FEE, formularyFor, networkEstablishments } from '@/api/data';
import { markFingerprintSeen } from '@/api/mock/store';
import { LocationPicker } from '@/components/location-picker';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Card, PrimaryButton, SecondaryButton } from '@/components/ui/card';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useCopy } from '@/hooks/use-copy';
import { useMember } from '@/hooks/use-member';
import { CONAKRY_CENTRE } from '@/hooks/use-network-position';
import { useSession } from '@/hooks/use-session';
import { useTheme } from '@/hooks/use-theme';
import { checkoutTotal } from '@/lib/checkout';
import { getOrderFlow, subscribeOrderFlow } from '@/lib/order-flow';
import { getFlow, subscribeFlow } from '@/lib/prescription-flow';
import { fingerprintOf, lineAmounts } from '@/lib/prescription-review';
import { goBackOr } from '@doctoli/domain/navigation';
import { remainingCeiling, rightsAt } from '@doctoli/domain/coverage';
import type { DeliveryAddress, GeoPoint, PaymentMethod } from '@doctoli/domain/dto';
import { addGnf, formatGnf, gnf } from '@doctoli/domain/money';
import type { Fulfilment } from '@doctoli/domain/order';
import { preAuthorise } from '@doctoli/domain/pre-authorisation';

const TABULAR = { fontVariant: ['tabular-nums' as const] };

function Choice({
  label,
  detail,
  trailing,
  selected,
  onPress,
}: {
  label: string;
  detail: string;
  trailing?: string;
  selected: boolean;
  onPress: () => void;
}) {
  const theme = useTheme();
  return (
    <Pressable accessibilityRole="radio" accessibilityState={{ selected }} onPress={onPress}>
      <Card
        style={[
          selected && { backgroundColor: theme.backgroundSelected },
          selected && { borderColor: theme.brand, borderWidth: 2 },
        ]}>
        <View style={styles.choiceHeading}>
          <View style={[styles.radio, { borderColor: selected ? theme.brand : theme.border }]}>
            {selected ? <View style={[styles.radioCore, { backgroundColor: theme.brand }]} /> : null}
          </View>
          <ThemedText type="smallBold" style={styles.choiceLabel}>
            {label}
          </ThemedText>
          {trailing ? (
            <ThemedText type="smallBold" style={TABULAR}>
              {trailing}
            </ThemedText>
          ) : null}
        </View>
        <ThemedText type="small" themeColor="textSecondary">
          {detail}
        </ThemedText>
      </Card>
    </Pressable>
  );
}

export default function CheckoutScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const t = useCopy();
  const { session } = useSession();
  const member = useMember();

  const flow = useSyncExternalStore(subscribeFlow, getFlow);
  const order = useSyncExternalStore(subscribeOrderFlow, getOrderFlow);
  const draft = flow.confirmed ? flow.draft : null;

  const pharmacy = useMemo(
    () => networkEstablishments().find((e) => e.kind === 'pharmacie' && e.id === order?.pharmacyId),
    [order?.pharmacyId],
  );

  const [fulfilment, setFulfilment] = useState<Fulfilment>('livraison');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('mobile_money');
  // Pre-filled with the address given at signup: most orders go to the same
  // door, and the patient can still edit it for this one.
  const [addressDescription, setAddressDescription] = useState(
    session?.profile?.addressDescription ?? '',
  );
  const [arrivalNote, setArrivalNote] = useState('');
  const [pin, setPin] = useState<GeoPoint>(CONAKRY_CENTRE);
  const [submitting, setSubmitting] = useState(false);

  /**
   * The patient share from the pre-authorisation the patient has just seen,
   * for the same beneficiary. Uninsured: the full catalogue price.
   */
  const patientShare = useMemo(() => {
    if (!draft) return gnf(0);
    const amounts = lineAmounts(draft.lines, catalogue());
    const insured = !!member && rightsAt(member, new Date()) === 'verifie';
    const beneficiary =
      member?.beneficiaries.find((b) => b.id === order?.beneficiaryId) ?? member?.beneficiaries[0];
    if (!insured || !member || !beneficiary) return addGnf(...amounts.map((a) => a.amount));
    return preAuthorise(amounts, formularyFor(member.insurerId), beneficiary, remainingCeiling(member))
      .patientTotal;
  }, [draft, member, order?.beneficiaryId]);

  const total = checkoutTotal(patientShare, fulfilment, DELIVERY_FEE);

  const canSubmit =
    !!draft &&
    !!order &&
    !!pharmacy &&
    (fulfilment === 'retrait' || addressDescription.trim().length > 0) &&
    !submitting;

  const submit = useCallback(async () => {
    if (!canSubmit || !draft || !order || !pharmacy) return;
    setSubmitting(true);
    try {
      const fields = {
        prescriptionImageUris: order.photos,
        pharmacyId: pharmacy.id,
        prescribingClinic: order.prescribingClinic,
        paymentMethod,
        beneficiaryId: order.beneficiaryId,
        // What the patient confirmed on the review screen. One box per line,
        // as the estimate above assumes; the pharmacy adjusts in its quote.
        prescription: {
          prescriberName: draft.prescriberName,
          prescriberEstablishmentId: draft.prescriberEstablishmentId,
          issuedAt: draft.issuedAt,
          lines: draft.lines.map((line) => ({
            catalogueItemId: line.catalogueItemId,
            name: line.text,
            quantity: 1,
            dosage: line.dosage,
          })),
        },
      };
      // A pickup has no door to ride to and carries no address: the handover
      // happens at the pharmacy.
      const deliveryAddress: DeliveryAddress = {
        description: addressDescription.trim(),
        pin,
        arrivalNote: arrivalNote.trim() || undefined,
      };
      const created = await patientApi.submitOrder(
        fulfilment === 'livraison'
          ? { ...fields, fulfilment: 'livraison', deliveryAddress }
          : { ...fields, fulfilment: 'retrait' },
      );
      markFingerprintSeen(fingerprintOf(draft, order.beneficiaryId));
      // Drop the capture, pharmacy and checkout screens: none of them is
      // somewhere to go back to once the order exists.
      if (router.canDismiss()) router.dismissAll();
      router.push({ pathname: '/order/[id]', params: { id: created.id } });
    } catch {
      setSubmitting(false);
    }
  }, [canSubmit, draft, order, pharmacy, fulfilment, paymentMethod, addressDescription, arrivalNote, pin, router]);

  if (!draft || !order || !pharmacy) {
    return (
      <ThemedView style={styles.centered}>
        <ThemedText type="small" themeColor="textSecondary">
          {t.orders.checkout.missing}
        </ThemedText>
        <SecondaryButton label={t.orders.new.cancel} onPress={() => goBackOr(router, '/(tabs)')} />
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + Spacing.six }]}
        keyboardShouldPersistTaps="handled">
        <Card>
          <ThemedText type="label" themeColor="textSecondary">
            {t.orders.checkout.pharmacyLabel}
          </ThemedText>
          <ThemedText type="smallBold">{pharmacy.name}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {pharmacy.address}
          </ThemedText>
          <SecondaryButton label={t.orders.checkout.change} onPress={() => goBackOr(router, '/(tabs)')} />
        </Card>

        <ThemedText type="smallBold">{t.orders.checkout.fulfilmentTitle}</ThemedText>
        <View accessibilityRole="radiogroup" style={styles.group}>
          <Choice
            label={t.orders.checkout.retrait}
            detail={t.orders.checkout.retraitDetail(pharmacy.name)}
            trailing={t.orders.checkout.noFee}
            selected={fulfilment === 'retrait'}
            onPress={() => setFulfilment('retrait')}
          />
          <Choice
            label={t.orders.checkout.livraison}
            detail={`${t.orders.checkout.livraisonDetail} ${t.orders.checkout.deliveryFee} : ${formatGnf(DELIVERY_FEE)}`}
            trailing={`+ ${formatGnf(DELIVERY_FEE)}`}
            selected={fulfilment === 'livraison'}
            onPress={() => setFulfilment('livraison')}
          />
        </View>

        {fulfilment === 'livraison' ? (
          <>
            <ThemedText type="smallBold">{t.orders.checkout.addressTitle}</ThemedText>
            <Card>
              {/* Free text, not a street field: addressing in Conakry runs on
                  landmarks, and a courier gets to the door on "immeuble bleu,
                  face à la station" far more reliably than on a street number. */}
              <TextInput
                value={addressDescription}
                onChangeText={setAddressDescription}
                placeholder={t.orders.new.addressPlaceholder}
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
                placeholder={t.orders.new.courierNotePlaceholder}
                placeholderTextColor={theme.textSecondary}
                multiline
                style={[styles.input, { color: theme.text, borderColor: theme.border }]}
              />
            </Card>
          </>
        ) : null}

        <ThemedText type="smallBold">{t.orders.checkout.paymentTitle}</ThemedText>
        <View accessibilityRole="radiogroup" style={styles.group}>
          <Choice
            label={t.orders.checkout.mobileMoney}
            detail={t.orders.checkout.mobileMoneyDetail}
            selected={paymentMethod === 'mobile_money'}
            onPress={() => setPaymentMethod('mobile_money')}
          />
          <Choice
            label={t.orders.checkout.especes}
            detail={t.orders.checkout.especesDetail(
              fulfilment === 'retrait'
                ? t.orders.checkout.especesWhenRetrait
                : t.orders.checkout.especesWhenLivraison,
            )}
            selected={paymentMethod === 'especes'}
            onPress={() => setPaymentMethod('especes')}
          />
        </View>

        <Card>
          <ThemedText type="smallBold">{t.orders.checkout.summaryTitle}</ThemedText>
          <View style={styles.summaryRow}>
            <ThemedText type="small" themeColor="textSecondary">
              {t.orders.checkout.patientShare}
            </ThemedText>
            <ThemedText type="small" themeColor="patientShare" style={TABULAR}>
              {formatGnf(patientShare)}
            </ThemedText>
          </View>
          {fulfilment === 'livraison' ? (
            <View style={styles.summaryRow}>
              <ThemedText type="small" themeColor="textSecondary" style={styles.summaryLabel}>
                {t.orders.checkout.deliveryFee}
              </ThemedText>
              <ThemedText type="small" style={TABULAR}>
                {formatGnf(DELIVERY_FEE)}
              </ThemedText>
            </View>
          ) : null}
          <View style={[styles.summaryRow, styles.totalRow, { borderColor: theme.border }]}>
            <ThemedText type="smallBold">{t.orders.checkout.total}</ThemedText>
            <ThemedText type="bodyLarge" themeColor="patientShare" style={[TABULAR, styles.bold]}>
              {formatGnf(total)}
            </ThemedText>
          </View>
          <ThemedText type="small" themeColor="textSecondary">
            {t.orders.checkout.estimateNote}
          </ThemedText>
        </Card>

        <PrimaryButton
          label={submitting ? t.orders.checkout.sending : t.orders.checkout.submit}
          onPress={submit}
          disabled={!canSubmit}
        />
        <ThemedText type="small" themeColor="textSecondary">
          {t.orders.new.footnote}
        </ThemedText>
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.three,
    padding: Spacing.four,
  },
  content: {
    padding: Spacing.three,
    gap: Spacing.three,
    maxWidth: MaxContentWidth,
    width: '100%',
    alignSelf: 'center',
  },
  group: { gap: Spacing.two },
  choiceHeading: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  choiceLabel: { flex: 1 },
  radio: {
    width: 20,
    height: 20,
    borderRadius: Radius.full,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioCore: { width: 10, height: 10, borderRadius: Radius.full },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', gap: Spacing.two },
  summaryLabel: { flexShrink: 1 },
  totalRow: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: Spacing.two },
  bold: { fontWeight: '700' },
  input: {
    minHeight: 48,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: Spacing.two,
    padding: Spacing.two,
    textAlignVertical: 'top',
  },
});
