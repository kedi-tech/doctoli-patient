/**
 * The member's care network: the hospitals, clinics and pharmacies of THEIR
 * insurer only, on a map or as a list sorted by distance, with filters and a
 * sheet for directions and calling.
 *
 * Shown only once the member's rights are verified; before that the tab says
 * why it is empty and, when there is no insurance, how to add it.
 */

import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { networkEstablishments } from '@/api/data';
import {
  EstablishmentSheet,
  KIND_MARK,
  OpeningBadges,
  type NetworkItem,
} from '@/components/establishment-sheet';
import {
  EMPTY_FILTERS,
  FilterChip,
  isFiltered,
  NetworkFilters,
  type NetworkFilterState,
} from '@/components/network-filters';
import { NetworkMap } from '@/components/network-map';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Card, PrimaryButton, SecondaryButton } from '@/components/ui/card';
import { BottomTabInset, ContainerMargin, MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useCopy } from '@/hooks/use-copy';
import { useMember } from '@/hooks/use-member';
import { useNetworkPosition } from '@/hooks/use-network-position';
import { usePreferences } from '@/hooks/use-preferences';
import { useTheme } from '@/hooks/use-theme';
import { formatKm, specialtiesOf } from '@/lib/network';
import { rightsAt, type InsuredMember } from '@doctoli/domain/coverage';
import { filterNetwork } from '@doctoli/domain/network';

const NOW_REFRESH_MS = 60_000;

/** `now`, re-read every minute while the tab is focused and on refocus. */
function useFocusedNow(): Date {
  const [now, setNow] = useState(() => new Date());
  useFocusEffect(
    useCallback(() => {
      setNow(new Date());
      const timer = setInterval(() => setNow(new Date()), NOW_REFRESH_MS);
      return () => clearInterval(timer);
    }, []),
  );
  return now;
}

export default function NetworkScreen() {
  const t = useCopy();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const member = useMember();
  const now = useFocusedNow();
  const status = member ? rightsAt(member, now) : undefined;

  if (member && status === 'verifie') {
    return <NetworkView member={member} now={now} />;
  }

  const message = !member
    ? t.network.noInsurance
    : status === 'en_attente'
      ? t.network.pending
      : t.network.inactive;

  return (
    <ThemedView style={[styles.container, { paddingTop: insets.top + Spacing.three }]}>
      <View style={[styles.content, styles.centred]}>
        <Card>
          <ThemedText type="subtitle">🗺️ {t.common.tabs.network}</ThemedText>
          <ThemedText type="default" themeColor="textSecondary">
            {message}
          </ThemedText>
          {status !== 'en_attente' && (
            <PrimaryButton
              label={t.network.addInsurance}
              onPress={() => router.push('/insurance/enrol')}
            />
          )}
        </Card>
      </View>
    </ThemedView>
  );
}

function NetworkView({ member, now }: { member: InsuredMember; now: Date }) {
  const t = useCopy();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { language } = usePreferences();
  const position = useNetworkPosition();

  const seed = useMemo(() => networkEstablishments(), []);
  const [mode, setMode] = useState<'map' | 'list'>('map');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [filters, setFilters] = useState<NetworkFilterState>(EMPTY_FILTERS);
  const [selected, setSelected] = useState<NetworkItem | null>(null);

  // Specialties offered anywhere in this member's network, whatever the filters.
  const specialties = useMemo(
    () => specialtiesOf(filterNetwork(seed, { insurerId: member.insurerId }, now)),
    [seed, member.insurerId, now],
  );

  const items = useMemo(
    () =>
      filterNetwork(
        seed,
        {
          insurerId: member.insurerId,
          kinds: filters.kinds,
          specialty: filters.specialty,
          openNow: filters.openNow,
          maxDistanceKm: filters.maxDistanceKm,
          from: position.point,
        },
        now,
      ),
    [seed, member.insurerId, filters, position.point, now],
  );

  const bottom = insets.bottom + BottomTabInset;

  const empty = (
    <Card>
      <ThemedText type="smallBold">{t.network.empty}</ThemedText>
      <SecondaryButton label={t.network.reset} onPress={() => setFilters(EMPTY_FILTERS)} />
    </Card>
  );

  return (
    <ThemedView style={[styles.container, { paddingTop: insets.top + Spacing.three }]}>
      <View style={[styles.content, styles.top]}>
        <View style={styles.header}>
          <ThemedText type="title">{t.network.title(member.insurerName)}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {t.network.subtitle}
          </ThemedText>
        </View>

        {position.status === 'locating' && (
          <ThemedText type="small" themeColor="textSecondary">
            {t.network.locating}
          </ThemedText>
        )}
        {position.status === 'fallback' && (
          <View style={[styles.notice, { backgroundColor: theme.pendingSurface }]}>
            <ThemedText type="small" themeColor="pending">
              ⚠ {t.network.fallbackNotice}
            </ThemedText>
          </View>
        )}

        <View style={styles.controls}>
          <FilterChip
            role="radio"
            label={t.network.view.map}
            selected={mode === 'map'}
            onPress={() => setMode('map')}
          />
          <FilterChip
            role="radio"
            label={t.network.view.list}
            selected={mode === 'list'}
            onPress={() => setMode('list')}
          />
          <View style={styles.grow} />
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: filtersOpen }}
            onPress={() => setFiltersOpen((open) => !open)}
            style={({ pressed }) => [styles.filterButton, pressed && styles.pressed]}>
            <ThemedText type="smallBold" themeColor="brand">
              {filtersOpen ? t.network.filters.hide : t.network.filters.show}
              {isFiltered(filters) ? ' •' : ''}
            </ThemedText>
          </Pressable>
        </View>

        {filtersOpen && (
          <ScrollView style={styles.filters} contentContainerStyle={styles.filtersContent}>
            <NetworkFilters value={filters} onChange={setFilters} specialties={specialties} />
          </ScrollView>
        )}

        <ThemedText type="label" themeColor="textSecondary">
          {t.network.count(items.length)}
        </ThemedText>
      </View>

      {mode === 'map' ? (
        <View style={[styles.mapFrame, { marginBottom: bottom }]}>
          <NetworkMap
            items={items}
            centre={position.point}
            showsUser={position.status === 'device'}
            onSelect={setSelected}
          />
          {items.length === 0 && <View style={styles.mapEmpty}>{empty}</View>}
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => item.id}
          contentContainerStyle={[styles.content, styles.list, { paddingBottom: bottom + Spacing.four }]}
          ListEmptyComponent={empty}
          renderItem={({ item }) => (
            <Pressable accessibilityRole="button" onPress={() => setSelected(item)}>
              <Card>
                <View style={styles.row}>
                  <ThemedText type="subtitle" style={styles.grow}>
                    {item.name}
                  </ThemedText>
                  {item.distanceKm !== undefined && (
                    <ThemedText type="smallBold" themeColor="brand">
                      {formatKm(item.distanceKm, language)}
                    </ThemedText>
                  )}
                </View>
                <ThemedText type="small" themeColor="textSecondary">
                  {KIND_MARK[item.kind].icon} {t.network.kind[item.kind]} · {item.commune}
                </ThemedText>
                <OpeningBadges item={item} now={now} />
              </Card>
            </Pressable>
          )}
        />
      )}

      <EstablishmentSheet item={selected} now={now} onClose={() => setSelected(null)} />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: {
    paddingHorizontal: ContainerMargin,
    maxWidth: MaxContentWidth,
    width: '100%',
    alignSelf: 'center',
  },
  centred: { flex: 1, justifyContent: 'center' },
  top: { gap: Spacing.two, paddingBottom: Spacing.two },
  header: { gap: Spacing.one },
  notice: { borderRadius: Radius.md, padding: Spacing.two },
  controls: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  filterButton: { minHeight: 40, justifyContent: 'center', paddingHorizontal: Spacing.two },
  pressed: { opacity: 0.7 },
  filters: { maxHeight: 320 },
  filtersContent: { paddingVertical: Spacing.two },
  mapFrame: {
    flex: 1,
    marginHorizontal: ContainerMargin,
    borderRadius: Radius.lg,
    overflow: 'hidden',
  },
  mapEmpty: { position: 'absolute', left: Spacing.three, right: Spacing.three, top: Spacing.three },
  list: { gap: Spacing.three, paddingTop: Spacing.two },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  grow: { flex: 1 },
});
