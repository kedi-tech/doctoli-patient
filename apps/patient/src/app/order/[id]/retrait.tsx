/**
 * Collecting a prepared order at the counter.
 *
 * Two proofs, shown together: the member QR (same rolling code and freshness
 * rules as the home card, for the beneficiary the prescription is for) and a
 * 6-digit counter code stable for this order, for when the pharmacy's scanner
 * or the network is down. The pharmacist's check of either is the proof of
 * handover.
 */

import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { beneficiaryIdOf, loadRetraitCode } from '@/api/data';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Card } from '@/components/ui/card';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useCopy } from '@/hooks/use-copy';
import { useMember, useMemberQr } from '@/hooks/use-member';
import { useOrder } from '@/hooks/use-orders';
import { useTheme } from '@/hooks/use-theme';
import { publicOrderId } from '@doctoli/domain/dto';
import { formatGnf } from '@doctoli/domain/money';
import { OrderStatus } from '@doctoli/domain/order';

const QR_SIZE = 220;

export default function RetraitScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const t = useCopy();

  const orderId = id ? publicOrderId(id) : undefined;
  const { data: order } = useOrder(orderId);
  const member = useMember();
  const beneficiaryId = orderId
    ? (safeBeneficiaryId(orderId) ?? member?.beneficiaries[0]?.id)
    : undefined;
  const { payload, remainingMs } = useMemberQr(member, beneficiaryId);
  const retraitCode = useRetraitCode(orderId);

  if (!order) {
    return (
      <ThemedView style={styles.centered}>
        <ActivityIndicator />
      </ThemedView>
    );
  }

  if (order.fulfilment === 'retrait' && order.status === OrderStatus.LIVRE) {
    return (
      <ThemedView style={styles.centered}>
        <ThemedText type="subtitle" themeColor="positive">
          ✅ {t.orders.retrait.doneTitle}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary" style={styles.centeredText}>
          {t.orders.retrait.doneBody}
        </ThemedText>
      </ThemedView>
    );
  }

  if (order.fulfilment !== 'retrait' || order.status !== OrderStatus.PREPARE) {
    return (
      <ThemedView style={styles.centered}>
        <ThemedText type="smallBold">{t.orders.retrait.notReadyTitle}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary" style={styles.centeredText}>
          {t.orders.retrait.notReadyBody}
        </ThemedText>
      </ThemedView>
    );
  }

  const beneficiary = member?.beneficiaries.find((b) => b.id === beneficiaryId);
  const cashDue = order.paymentMethod === 'especes' && order.totals;

  return (
    <ThemedView style={styles.container}>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + Spacing.six }]}>
        <ThemedText type="subtitle">{t.orders.retrait.title}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary" style={styles.centeredText}>
          {t.orders.retrait.intro(order.pharmacy.name)}
        </ThemedText>

        <ThemedText type="smallBold">{t.orders.retrait.qrLabel}</ThemedText>
        {beneficiary ? (
          <ThemedText type="small" themeColor="textSecondary">
            {beneficiary.fullName}
          </ThemedText>
        ) : null}
        {/* Fixed white background: a QR on a dark surface defeats many scanners. */}
        {payload ? (
          <>
            <View style={styles.qrFrame}>
              <QRCode value={payload} size={QR_SIZE} backgroundColor="#ffffff" color="#000000" />
            </View>
            <ThemedText type="small" themeColor="textSecondary">
              {t.orders.retrait.rotatesIn(Math.ceil(remainingMs / 1000))}
            </ThemedText>
          </>
        ) : (
          <Card style={styles.fallback}>
            <ThemedText type="small" themeColor="textSecondary" style={styles.centeredText}>
              {t.orders.retrait.qrUnavailable}
            </ThemedText>
          </Card>
        )}

        <Card style={styles.fallback}>
          <ThemedText type="small" themeColor="textSecondary">
            {t.orders.retrait.codeLabel}
          </ThemedText>
          <ThemedText type="subtitle" style={styles.code} accessibilityLabel={retraitCode ? retraitCode.split('').join(' ') : undefined}>
            {retraitCode ?? '······'}
          </ThemedText>
        </Card>

        {cashDue ? (
          <Card style={{ backgroundColor: theme.pendingSurface, borderColor: theme.pendingSurface }}>
            <ThemedText type="smallBold" themeColor="pending">
              {t.orders.retrait.payCash(formatGnf(order.totals!.patientPaysNow))}
            </ThemedText>
          </Card>
        ) : null}

        <ThemedText type="small" themeColor="textSecondary" style={styles.centeredText}>
          {t.orders.retrait.doNotShare}
        </ThemedText>
      </ScrollView>
    </ThemedView>
  );
}

/** The order's beneficiary, or undefined when it is not known. */
function safeBeneficiaryId(orderId: ReturnType<typeof publicOrderId>): string | undefined {
  return beneficiaryIdOf(orderId);
}

/** The counter code, read from the server (random per order) or derived by the mock. */
function useRetraitCode(orderId: ReturnType<typeof publicOrderId> | undefined): string | undefined {
  const [code, setCode] = useState<{ orderId: string; value: string }>();
  useEffect(() => {
    if (!orderId) return;
    let cancelled = false;
    loadRetraitCode(orderId)
      .then((value) => {
        if (!cancelled) setCode({ orderId, value });
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [orderId]);
  return code && code.orderId === orderId ? code.value : undefined;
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
  content: {
    padding: Spacing.three,
    gap: Spacing.three,
    alignItems: 'center',
    maxWidth: MaxContentWidth,
    width: '100%',
    alignSelf: 'center',
  },
  centeredText: { textAlign: 'center' },
  qrFrame: { backgroundColor: '#ffffff', padding: Spacing.three, borderRadius: Spacing.three },
  fallback: { alignItems: 'center', alignSelf: 'stretch' },
  code: { letterSpacing: 6 },
});
