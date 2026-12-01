import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CoverageSummary } from '@/components/coverage-summary';
import { InsuredCard } from '@/components/insured-card';
import { OrderRow } from '@/components/order-row';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Card, PrimaryButton } from '@/components/ui/card';
import {
  BottomTabInset,
  ContainerMargin,
  Elevation,
  MaxContentWidth,
  Radius,
  Spacing,
} from '@/constants/theme';
import { isTerminal } from '@doctoli/domain/order';
import { useCopy } from '@/hooks/use-copy';
import { useMember } from '@/hooks/use-member';
import { useOrders } from '@/hooks/use-orders';
import { useTheme } from '@/hooks/use-theme';

function EmptyState({ hasHistory }: { hasHistory: boolean }) {
  const theme = useTheme();
  const t = useCopy();

  return (
    <View style={styles.empty}>
      <View style={[styles.emptyMedallion, { backgroundColor: theme.brandSurface }]}>
        <ThemedText type="display" themeColor="brand">
          ℞
        </ThemedText>
      </View>
      <ThemedText type="headline" style={styles.centered}>
        {t.orders.list.emptyTitle}
      </ThemedText>
      <ThemedText type="default" themeColor="textSecondary" style={styles.centered}>
        {hasHistory ? t.orders.list.emptyWithHistory : t.orders.list.emptyFirstTime}
      </ThemedText>
    </View>
  );
}

export default function OrdersScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const t = useCopy();
  const { data: orders, loading } = useOrders();
  const member = useMember();

  // This screen answers one question — where is my order — so it holds only
  // the ones that still have somewhere to be. Finished orders move to the
  // history rather than accumulating under the live ones.
  const live = useMemo(
    () => (orders ?? []).filter((order) => !isTerminal(order.status)),
    [orders],
  );
  const hasHistory = useMemo(
    () => (orders ?? []).some((order) => isTerminal(order.status)),
    [orders],
  );

  return (
    <ThemedView style={styles.container}>
      <FlatList
        data={live}
        keyExtractor={(order) => order.id}
        renderItem={({ item }) => <OrderRow order={item} />}
        contentContainerStyle={[
          styles.list,
          {
            paddingTop: insets.top + Spacing.three,
            paddingBottom: insets.bottom + BottomTabInset + Spacing.six,
          },
        ]}
        ListHeaderComponent={
          <View>
            <View style={styles.insurance}>
              {member ? (
                <>
                  <InsuredCard member={member} />
                  <CoverageSummary member={member} />
                </>
              ) : (
                <Card style={styles.noInsurance}>
                  <ThemedText type="headline">{t.home.noInsurance.title}</ThemedText>
                  <PrimaryButton
                    label={t.home.noInsurance.action}
                    onPress={() => router.push('/insurance/enrol')}
                  />
                </Card>
              )}
            </View>
          <View style={styles.header}>
            <ThemedText type="display">{t.orders.list.title}</ThemedText>
            {/* Finished orders are not linked from here: they live under
                Profil, with the rest of what the account has already done. */}
            <ThemedText type="default" themeColor="textSecondary">
              {t.orders.list.subtitle}
            </ThemedText>
          </View>
          </View>
        }
        ListEmptyComponent={
          loading ? (
            <ActivityIndicator style={styles.loader} />
          ) : (
            <EmptyState hasHistory={hasHistory} />
          )
        }
        ItemSeparatorComponent={() => <View style={styles.separator} />}
      />

      {/* Floating rather than inline: the one action this screen exists to
          offer stays in thumb reach however far the list is scrolled. */}
      <View
        style={[
          styles.cta,
          Elevation.floating,
          {
            backgroundColor: theme.background,
            paddingBottom: insets.bottom + BottomTabInset,
          },
        ]}>
        <PrimaryButton label={t.orders.list.newOrder} onPress={() => router.push('/order/new')} />
      </View>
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
  insurance: { gap: Spacing.three, marginBottom: Spacing.four },
  noInsurance: { padding: Spacing.four, gap: Spacing.three, borderRadius: Radius.xl },
  header: { gap: Spacing.two, marginBottom: Spacing.four },
  separator: { height: Spacing.three },
  empty: { gap: Spacing.two, paddingVertical: Spacing.five, alignItems: 'center' },
  emptyMedallion: {
    width: 88,
    height: 88,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.two,
  },
  centered: { textAlign: 'center' },
  loader: { paddingVertical: Spacing.six },
  cta: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: ContainerMargin,
    paddingTop: Spacing.three,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
  },
});
