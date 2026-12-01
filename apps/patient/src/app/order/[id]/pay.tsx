import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { patientApi } from '@/api/client';
import type { MobileMoneyProvider, PaymentIntent } from '@doctoli/domain/contract';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Card, PrimaryButton } from '@/components/ui/card';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { publicOrderId } from '@doctoli/domain/dto';
import { formatGnf } from '@doctoli/domain/money';
import { useCopy } from '@/hooks/use-copy';
import { paymentCopyKey } from '@/lib/payment-copy';
import { useOrder } from '@/hooks/use-orders';
import { useTheme } from '@/hooks/use-theme';

const PROVIDERS: { id: MobileMoneyProvider; label: string }[] = [
  { id: 'orange_money', label: 'Orange Money' },
  { id: 'mtn_momo', label: 'MTN MoMo' },
];

/** How often we ask the server whether the aggregator's webhook has landed. */
const POLL_MS = 2_000;

/** A Guinean mobile number is 9 digits; anything shorter cannot be a wallet. */
const MIN_WALLET_DIGITS = 9;

export default function PaymentScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const t = useCopy();

  const orderId = id ? publicOrderId(id) : undefined;
  const { data: order } = useOrder(orderId);

  const [provider, setProvider] = useState<MobileMoneyProvider>('orange_money');
  const [wallet, setWallet] = useState('');
  // Counted in digits, so spaces typed to group the number do not count.
  const walletDigits = wallet.replace(/\D/g, '');
  const walletValid = walletDigits.length >= MIN_WALLET_DIGITS;
  const [intent, setIntent] = useState<PaymentIntent>();

  const pay = useCallback(async () => {
    if (!orderId) return;
    setIntent(await patientApi.payCoPay(orderId, provider, walletDigits));
  }, [orderId, provider, walletDigits]);

  // A Mobile Money payment is confirmed by the aggregator's webhook, never by
  // the handset. Until the server says `confirmed`, nothing has been paid —
  // so this screen waits on the server rather than on the USSD prompt.
  useEffect(() => {
    if (!intent || intent.status !== 'pending') return;

    const timer = setInterval(async () => {
      const latest = await patientApi.getPaymentStatus(intent.reference);
      setIntent(latest);
    }, POLL_MS);

    return () => clearInterval(timer);
  }, [intent]);

  useEffect(() => {
    if (intent?.status === 'confirmed' && orderId) {
      router.replace({ pathname: '/order/[id]', params: { id: orderId } });
    }
  }, [intent, orderId, router]);

  if (!order?.totals) {
    return (
      <ThemedView style={styles.centered}>
        <ActivityIndicator />
      </ThemedView>
    );
  }

  const { totals } = order;

  // Cash is settled at handover: no Mobile Money step at all.
  if (order.paymentMethod === 'especes') {
    return (
      <ThemedView style={styles.centered}>
        <ThemedText type="smallBold">{t.orders.pay.cashTitle}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary" style={styles.centeredText}>
          {t.orders.pay.cashBody(formatGnf(totals.patientPaysNow))}
        </ThemedText>
        <PrimaryButton
          label={t.orders.pay.cashBack}
          onPress={() => router.replace({ pathname: '/order/[id]', params: { id: order.id } })}
        />
      </ThemedView>
    );
  }

  if (intent?.status === 'pending') {
    return (
      <ThemedView style={styles.centered}>
        <ActivityIndicator />
        <ThemedText type="smallBold">{t.orders.pay.confirmOnPhoneTitle}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary" style={styles.centeredText}>
          {t.orders.pay.confirmOnPhoneBody(
            PROVIDERS.find((p) => p.id === intent.provider)?.label ?? '',
            formatGnf(intent.amount),
          )}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {t.orders.pay.reference(intent.reference)}
        </ThemedText>
      </ThemedView>
    );
  }

  if (intent?.status === 'failed') {
    return (
      <ThemedView style={styles.centered}>
        <ThemedText type="smallBold" themeColor="negative">
          {t.orders.pay.refusedTitle}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary" style={styles.centeredText}>
          {t.orders.pay.refusedBody}
        </ThemedText>
        <PrimaryButton label={t.common.retry} onPress={() => setIntent(undefined)} />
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
          <ThemedText type="small" themeColor="textSecondary">
            {t.orders.pay.amountLabel}
          </ThemedText>
          <ThemedText type="subtitle" themeColor="patientShare">
            {formatGnf(totals.patientPaysNow)}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {totals.deliveryFee > 0
              ? t.orders.pay.amountBreakdown(
                  formatGnf(totals.patientShare),
                  formatGnf(totals.deliveryFee),
                )
              : t.orders.pay.amountShareOnly(formatGnf(totals.patientShare))}
          </ThemedText>
        </Card>

        <ThemedText type="smallBold">{t.orders.pay.walletLabel}</ThemedText>
        <View style={styles.providers}>
          {PROVIDERS.map((option) => {
            const selected = option.id === provider;
            return (
              <Pressable
                key={option.id}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                style={styles.providerPressable}
                onPress={() => setProvider(option.id)}>
                <Card
                  style={[
                    styles.provider,
                    selected && { borderColor: theme.brand, borderWidth: 2 },
                  ]}>
                  <ThemedText type="smallBold">{option.label}</ThemedText>
                </Card>
              </Pressable>
            );
          })}
        </View>

        <Card>
          <TextInput
            value={wallet}
            onChangeText={setWallet}
            placeholder={t.orders.pay.walletPlaceholder}
            placeholderTextColor={theme.textSecondary}
            keyboardType="phone-pad"
            style={[styles.input, { color: theme.text, borderColor: theme.border }]}
          />
        </Card>
        {wallet.length > 0 && !walletValid && (
          <ThemedText type="small" themeColor="negative">
            {t.orders.pay.walletTooShort(MIN_WALLET_DIGITS)}
          </ThemedText>
        )}

        <PrimaryButton
          label={t.orders.pay.submit(formatGnf(totals.patientPaysNow))}
          onPress={pay}
          disabled={!walletValid}
        />

        <ThemedText type="small" themeColor="textSecondary">
          {t.orders.paymentCopy[paymentCopyKey(order.paymentMethod, order.fulfilment)].escrowNote}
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
    gap: Spacing.two,
    padding: Spacing.four,
  },
  centeredText: { textAlign: 'center' },
  content: {
    padding: Spacing.three,
    gap: Spacing.three,
    maxWidth: MaxContentWidth,
    width: '100%',
    alignSelf: 'center',
  },
  providers: { flexDirection: 'row', gap: Spacing.two },
  providerPressable: { flex: 1 },
  provider: { alignItems: 'center' },
  input: {
    minHeight: 48,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: Spacing.two,
    paddingHorizontal: Spacing.two,
  },
});
