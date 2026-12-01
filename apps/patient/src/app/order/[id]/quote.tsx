import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { patientApi } from '@/api/client';
import { QuoteBreakdown } from '@/components/quote-breakdown';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Card, PrimaryButton, SecondaryButton } from '@/components/ui/card';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { publicOrderId } from '@doctoli/domain/dto';
import { isBlockedOnInsurer, isExpired, type QuoteLine } from '@doctoli/domain/quote';
import { useCopy } from '@/hooks/use-copy';
import { paymentCopyKey } from '@/lib/payment-copy';
import { useOrder } from '@/hooks/use-orders';
import { useTheme } from '@/hooks/use-theme';
import { goBackOr } from '@doctoli/domain/navigation';

export default function QuoteScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const t = useCopy();

  const orderId = id ? publicOrderId(id) : undefined;
  const { data: order, loading, reload } = useOrder(orderId);
  const [working, setWorking] = useState(false);

  const refuseLine = useCallback(
    async (line: QuoteLine) => {
      if (!orderId) return;
      setWorking(true);
      try {
        await patientApi.refuseLine(orderId, line.id);
        reload();
      } finally {
        setWorking(false);
      }
    },
    [orderId, reload],
  );

  const approve = useCallback(async () => {
    if (!orderId) return;
    setWorking(true);
    try {
      await patientApi.approveQuote(orderId);
      // Close the pop-up first, then open payment as a normal page.
      goBackOr(router, `/order/${id}`);
      router.push({ pathname: '/order/[id]/pay', params: { id: orderId } });
    } finally {
      setWorking(false);
    }
  }, [orderId, router]);

  if (loading && !order) {
    return (
      <ThemedView style={styles.centered}>
        <ActivityIndicator />
      </ThemedView>
    );
  }

  // The pharmacy has the order but has not priced it yet. This is the state the
  // patient spends the most time in, so it says who is doing what rather than
  // spinning.
  if (!order?.quote || !order.totals) {
    return (
      <ThemedView style={styles.centered}>
        <ThemedText type="smallBold">{t.orders.quote.preparingTitle}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary" style={styles.centeredText}>
          {t.orders.quote.preparingBody(
            order?.pharmacy.name ?? t.orders.quote.fallbackPharmacy,
          )}
        </ThemedText>
      </ThemedView>
    );
  }

  const { quote, totals } = order;
  const expired = isExpired(quote);
  const blocked = isBlockedOnInsurer(quote);

  return (
    <ThemedView style={styles.container}>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + Spacing.six }]}>
        {expired && (
          <Card style={{ backgroundColor: theme.negativeSurface }}>
            <ThemedText type="smallBold" themeColor="negative">
              {t.orders.quote.expiredTitle}
            </ThemedText>
            <ThemedText type="small" themeColor="negative">
              {t.orders.quote.expiredBody}
            </ThemedText>
          </Card>
        )}

        {blocked && (
          <Card style={{ backgroundColor: theme.pendingSurface }}>
            <ThemedText type="smallBold" themeColor="pending">
              {t.orders.quote.blockedTitle}
            </ThemedText>
            <ThemedText type="small" themeColor="pending">
              {t.orders.quote.blockedBody}
            </ThemedText>
          </Card>
        )}

        <QuoteBreakdown
          quote={quote}
          totals={totals}
          fulfilment={order.fulfilment}
          paymentMethod={order.paymentMethod}
          onRefuseLine={quote.lockedAt ? undefined : refuseLine}
        />

        {quote.lockedAt ? (
          <ThemedText type="small" themeColor="textSecondary">
            {t.orders.quote.locked}
          </ThemedText>
        ) : (
          <>
            <PrimaryButton
              label={working ? t.common.pleaseWait : t.orders.quote.approve}
              onPress={approve}
              disabled={working || expired}
            />
            <SecondaryButton label={t.orders.quote.back} onPress={() => goBackOr(router, `/order/${id}`)} />
            <ThemedText type="small" themeColor="textSecondary">
              {t.orders.paymentCopy[paymentCopyKey(order.paymentMethod, order.fulfilment)].approveNote}
            </ThemedText>
          </>
        )}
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
});
