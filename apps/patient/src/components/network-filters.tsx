/**
 * The partner-network filters: type (multi-select), specialty (one of those
 * present in the member's network), "open now / on duty" and distance. The
 * state is plain data that the screen hands to `filterNetwork`.
 */

import { Pressable, ScrollView, StyleSheet, Switch, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useCopy } from '@/hooks/use-copy';
import { useTheme } from '@/hooks/use-theme';
import type { EstablishmentKind } from '@doctoli/domain/network';

export const KINDS: readonly EstablishmentKind[] = ['hopital', 'clinique', 'pharmacie'];
export const DISTANCES_KM = [1, 3, 5, 10] as const;

export type NetworkFilterState = {
  kinds: EstablishmentKind[];
  specialty?: string;
  openNow: boolean;
  maxDistanceKm?: number;
};

export const EMPTY_FILTERS: NetworkFilterState = { kinds: [], openNow: false };

export function isFiltered(f: NetworkFilterState): boolean {
  return f.kinds.length > 0 || f.specialty !== undefined || f.openNow || f.maxDistanceKm !== undefined;
}

/** A selectable chip. Selection shows as a ✓ and a border, not colour alone. */
export function FilterChip({
  label,
  selected,
  onPress,
  role = 'checkbox',
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  role?: 'checkbox' | 'radio';
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole={role}
      accessibilityState={role === 'checkbox' ? { checked: selected } : { selected }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        { borderColor: selected ? theme.brand : theme.border },
        selected && { backgroundColor: theme.brandSurface },
        pressed && styles.pressed,
      ]}>
      <ThemedText type="small" themeColor={selected ? 'brandDeep' : 'text'}>
        {selected ? `✓ ${label}` : label}
      </ThemedText>
    </Pressable>
  );
}

export function NetworkFilters({
  value,
  onChange,
  specialties,
}: {
  value: NetworkFilterState;
  onChange: (next: NetworkFilterState) => void;
  specialties: string[];
}) {
  const t = useCopy();
  const theme = useTheme();

  const toggleKind = (kind: EstablishmentKind) =>
    onChange({
      ...value,
      kinds: value.kinds.includes(kind)
        ? value.kinds.filter((k) => k !== kind)
        : [...value.kinds, kind],
    });

  return (
    <View style={styles.container}>
      <View style={styles.group}>
        <ThemedText type="label" themeColor="textSecondary">
          {t.network.filters.type}
        </ThemedText>
        <View style={styles.chips}>
          {KINDS.map((kind) => (
            <FilterChip
              key={kind}
              label={t.network.kind[kind]}
              selected={value.kinds.includes(kind)}
              onPress={() => toggleKind(kind)}
            />
          ))}
        </View>
      </View>

      {specialties.length > 0 && (
        <View style={styles.group}>
          <ThemedText type="label" themeColor="textSecondary">
            {t.network.filters.specialty}
          </ThemedText>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
            <FilterChip
              role="radio"
              label={t.network.filters.allSpecialties}
              selected={value.specialty === undefined}
              onPress={() => onChange({ ...value, specialty: undefined })}
            />
            {specialties.map((s) => (
              <FilterChip
                key={s}
                role="radio"
                label={s}
                selected={value.specialty === s}
                onPress={() => onChange({ ...value, specialty: s })}
              />
            ))}
          </ScrollView>
        </View>
      )}

      <View style={styles.toggle}>
        <ThemedText type="smallBold" style={styles.grow}>
          {t.network.filters.openNow}
        </ThemedText>
        <Switch
          accessibilityLabel={t.network.filters.openNow}
          value={value.openNow}
          onValueChange={(openNow) => onChange({ ...value, openNow })}
          trackColor={{ true: theme.brand, false: theme.border }}
        />
      </View>

      <View style={styles.group}>
        <ThemedText type="label" themeColor="textSecondary">
          {t.network.filters.distance}
        </ThemedText>
        <View style={styles.chips}>
          {DISTANCES_KM.map((km) => (
            <FilterChip
              key={km}
              role="radio"
              label={t.network.filters.km(km)}
              selected={value.maxDistanceKm === km}
              onPress={() => onChange({ ...value, maxDistanceKm: km })}
            />
          ))}
          <FilterChip
            role="radio"
            label={t.network.filters.anyDistance}
            selected={value.maxDistanceKm === undefined}
            onPress={() => onChange({ ...value, maxDistanceKm: undefined })}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: Spacing.three },
  group: { gap: Spacing.two },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  row: { flexDirection: 'row', gap: Spacing.two },
  chip: {
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: Radius.full,
    borderWidth: StyleSheet.hairlineWidth * 2,
  },
  pressed: { opacity: 0.7 },
  toggle: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  grow: { flex: 1 },
});
