import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';

import { patientApi } from '@/api/client';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Card } from '@/components/ui/card';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { encodeReceptionQr, RECEPTION_TOKEN_TTL_MS } from '@doctoli/domain/checkpoint';
import { publicOrderId } from '@doctoli/domain/dto';
import { OrderStatus } from '@doctoli/domain/order';
import { useCopy } from '@/hooks/use-copy';
import { paymentCopyKey } from '@/lib/payment-copy';
import { formatGnf } from '@doctoli/domain/money';
import { useOrder } from '@/hooks/use-orders';
import { useTheme } from '@/hooks/use-theme';
import { goBackOr } from '@doctoli/domain/navigation';

const QR_SIZE = 240;

type Token = { qrPayload: string; receptionCode: string; expiresAt: Date };

/**
 * Checkpoint 2, from the patient's side.
 *
 * The QR is `encodeReceptionQr(orderId, code)` and rotates with the code on a
 * timer, so a screenshot sent to someone else is stale before it is useful.
 * The courier's scan and the typed code carry the same code. The 6-digit code underneath is
 * the fallback for a dead network at the door — it is fetched at the same time
 * as the QR, precisely so that it is already on the device when connectivity
 * is what fails.
 */
export default function ReceptionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const theme = useTheme();
  const t = useCopy();

  const orderId = id ? publicOrderId(id) : undefined;
  const { data: order } = useOrder(orderId);

  const [token, setToken] = useState<Token>();
  const [secondsLeft, setSecondsLeft] = useState(RECEPTION_TOKEN_TTL_MS / 1000);

  // Refreshed at half the TTL, so the code on screen always has at least 15 s
  // left when the courier scans it. A response that lands after unmount (or
  // after the order changed) is dropped.
  useEffect(() => {
    if (!orderId) return;
    let cancelled = false;
    const refresh = () => {
      patientApi.requestReceptionToken(orderId).then(
        (next) => {
          if (!cancelled) setToken(next);
        },
        () => undefined,
      );
    };
    refresh();
    const timer = setInterval(refresh, RECEPTION_TOKEN_TTL_MS / 2);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [orderId]);

  // Counts the current token down so the patient can see it is live rather
  // than frozen — a static QR invites them to screenshot it.
  useEffect(() => {
    if (!token) return;
    const tick = setInterval(() => {
      const remaining = Math.max(0, Math.ceil((token.expiresAt.getTime() - Date.now()) / 1000));
      setSecondsLeft(remaining);
    }, 1000);
    return () => clearInterval(tick);
  }, [token]);

  // The courier's scan is what moves the order; when the server confirms it,
  // this screen has done its job and gets out of the way.
  useEffect(() => {
    if (order?.status === OrderStatus.LIVRE) {
      goBackOr(router, `/order/${id}`);
    }
  }, [order?.status, router]);

  if (!order) {
    return (
      <ThemedView style={styles.container}>
        <ActivityIndicator />
      </ThemedView>
    );
  }

  if (order.status !== OrderStatus.EN_COURS_DE_LIVRAISON) {
    return (
      <ThemedView style={styles.container}>
        <ThemedText type="smallBold">{t.orders.reception.notYetTitle}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary" style={styles.centeredText}>
          {t.orders.reception.notYetBody}
        </ThemedText>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <ThemedText type="smallBold">{t.orders.reception.showToCourier}</ThemedText>

      {/* Rendered on a fixed white background rather than the theme's: a QR on
          a dark surface is unreadable to half the scanners in circulation. */}
      <View style={styles.qrFrame}>
        {token ? (
          <QRCode value={encodeReceptionQr(order.id, token.receptionCode)} size={QR_SIZE} backgroundColor="#ffffff" color="#000000" />
        ) : (
          <View style={styles.qrPlaceholder}>
            <ActivityIndicator />
          </View>
        )}
      </View>

      <ThemedText type="small" themeColor="textSecondary">
        {t.orders.reception.rotatesIn(secondsLeft)}
      </ThemedText>

      <Card style={styles.fallback}>
        <ThemedText type="small" themeColor="textSecondary">
          {t.orders.reception.fallbackLabel}
        </ThemedText>
        <ThemedText type="subtitle" style={styles.code}>
          {token?.receptionCode ?? '——————'}
        </ThemedText>
      </Card>

      <ThemedText type="small" themeColor="textSecondary" style={styles.centeredText}>
        {t.orders.paymentCopy[paymentCopyKey(order.paymentMethod, order.fulfilment)].receptionNote(
          order.id,
          order.totals ? formatGnf(order.totals.patientPaysNow) : '',
        )}
      </ThemedText>

      <ThemedText type="small" themeColor={'textSecondary'} style={styles.centeredText}>
        {t.orders.reception.doNotShare}
      </ThemedText>

      <View style={[styles.hairline, { backgroundColor: theme.border }]} />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.three,
    padding: Spacing.four,
    maxWidth: MaxContentWidth,
    width: '100%',
    alignSelf: 'center',
  },
  qrFrame: {
    backgroundColor: '#ffffff',
    padding: Spacing.three,
    borderRadius: Spacing.three,
  },
  qrPlaceholder: {
    width: QR_SIZE,
    height: QR_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fallback: { alignItems: 'center', alignSelf: 'stretch' },
  code: { letterSpacing: 6 },
  centeredText: { textAlign: 'center' },
  hairline: { height: StyleSheet.hairlineWidth, alignSelf: 'stretch' },
});
