/**
 * Which pharmacy the prescription goes to.
 *
 * An insured member sees their insurer's partner pharmacies only (tiers-payant
 * works nowhere else); an uninsured patient sees every pharmacy. Each row says
 * how much of THIS prescription the pharmacy has in stock, how far it is,
 * today's hours and whether it is on duty, and the list is sorted with the
 * pharmacies that can fill it completely first.
 */

import { useRouter } from 'expo-router';
import { useMemo, useSyncExternalStore } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { networkEstablishments, stockOf } from '@/api/data';
import { OpeningBadges } from '@/components/establishment-sheet';
import { Pill } from '@/components/status-pill';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Card, SecondaryButton } from '@/components/ui/card';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useCopy } from '@/hooks/use-copy';
import { useMember } from '@/hooks/use-member';
import { useNetworkPosition } from '@/hooks/use-network-position';
import { usePreferences } from '@/hooks/use-preferences';
import { useTheme } from '@/hooks/use-theme';
import { formatKm, todayHoursLabel } from '@/lib/network';
import { choosePharmacy, getOrderFlow, subscribeOrderFlow } from '@/lib/order-flow';
import { availabilityBadgeText, pharmacyChoices, type PharmacyChoice } from '@/lib/pharmacy-choice';
import { getFlow, subscribeFlow } from '@/lib/prescription-flow';
import { lineIdsOf } from '@/lib/prescription-review';
import { goBackOr } from '@doctoli/domain/navigation';
import type { Availability } from '@doctoli/domain/availability';
import { rightsAt } from '@doctoli/domain/coverage';

/** Icon and tone per level, so availability never rests on colour alone. */
const BADGE: Record<
  Availability,
  { icon: string; fg: 'positive' | 'pending' | 'negative'; bg: 'positiveSurface' | 'pendingSurface' | 'negativeSurface' }
> = {
  complete: { icon: '✓', fg: 'positive', bg: 'positiveSurface' },
  partielle: { icon: '◐', fg: 'pending', bg: 'pendingSurface' },
  aucune: { icon: '✕', fg: 'negative', bg: 'negativeSurface' },
};

export default function PharmacyChoiceScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const t = useCopy();
  const { language } = usePreferences();
  const member = useMember();
  const position = useNetworkPosition();

  const flow = useSyncExternalStore(subscribeFlow, getFlow);
  const order = useSyncExternalStore(subscribeOrderFlow, getOrderFlow);
  const draft = flow.confirmed ? flow.draft : null;

  // Read once per mount: the list should not reshuffle under the patient's thumb.
  const now = useMemo(() => new Date(), []);
  const insurerId =
    member && rightsAt(member, now) === 'verifie' ? member.insurerId : undefined;

  const rows = useMemo(
    () =>
      draft
        ? pharmacyChoices(networkEstablishments(), {
            insurerId,
            wanted: lineIdsOf(draft.lines),
            stockOf,
            from: position.point,
            now,
          })
        : [],
    [draft, insurerId, position.point, now],
  );

  const select = (row: PharmacyChoice) => {
    const go = () => {
      choosePharmacy(row.id);
      router.push('/order/checkout');
    };
    if (row.availability !== 'aucune') {
      go();
      return;
    }
    Alert.alert(t.orders.pharmacy.noneConfirmTitle, t.orders.pharmacy.noneConfirm, [
      { text: t.orders.pharmacy.noneConfirmNo, style: 'cancel' },
      { text: t.orders.pharmacy.noneConfirmYes, onPress: go },
    ]);
  };

  if (!draft || !order) {
    return (
      <ThemedView style={styles.centered}>
        <ThemedText type="small" themeColor="textSecondary">
          {t.orders.pharmacy.noPrescription}
        </ThemedText>
        <SecondaryButton label={t.orders.new.cancel} onPress={() => goBackOr(router, '/(tabs)')} />
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + Spacing.six }]}>
        <ThemedText type="small" themeColor="textSecondary">
          {insurerId ? t.orders.pharmacy.intro : t.orders.pharmacy.introUninsured}
        </ThemedText>
        {position.status === 'locating' ? (
          <ThemedText type="small" themeColor="textSecondary">
            {t.orders.pharmacy.locating}
          </ThemedText>
        ) : null}
        {position.status === 'fallback' ? (
          <ThemedText type="small" themeColor="pending">
            {t.orders.pharmacy.fallbackNotice}
          </ThemedText>
        ) : null}

        {rows.length === 0 ? (
          <Card>
            <ThemedText type="small" themeColor="textSecondary">
              {t.orders.pharmacy.empty}
            </ThemedText>
          </Card>
        ) : null}

        {rows.map((row) => {
          const badge = BADGE[row.availability];
          const badgeText = availabilityBadgeText(row, t.orders.pharmacy.availability);
          const selected = row.id === order.pharmacyId;
          return (
            <Pressable
              key={row.id}
              accessibilityRole="button"
              accessibilityLabel={`${row.name}, ${t.orders.pharmacy.availabilityLabel} : ${badgeText}`}
              onPress={() => select(row)}>
              <Card style={selected ? { borderColor: theme.brand, borderWidth: 2 } : undefined}>
                <View style={styles.heading}>
                  <ThemedText type="smallBold" style={styles.name}>
                    {row.name}
                  </ThemedText>
                  <Pill label={`${badge.icon} ${badgeText}`} fg={badge.fg} bg={badge.bg} />
                </View>
                <ThemedText type="small" themeColor="textSecondary">
                  {row.address} · {t.orders.pharmacy.away(formatKm(row.distanceKm, language))}
                </ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {todayHoursLabel(row.hours, now, {
                    today: t.network.sheet.today,
                    closed: t.network.sheet.closedToday,
                    allDay: t.network.sheet.allDay,
                  })}
                </ThemedText>
                <OpeningBadges item={row} now={now} />
              </Card>
            </Pressable>
          );
        })}

        <SecondaryButton label={t.orders.new.cancel} onPress={() => goBackOr(router, '/(tabs)')} />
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
  heading: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  name: { flexShrink: 1 },
});
