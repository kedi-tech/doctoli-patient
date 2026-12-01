/**
 * The partner network on a map. Each marker carries the kind's letter and
 * pictogram (H / C / P) — never colour alone — and its callout names the
 * establishment and its kind. Tapping a marker opens the establishment sheet.
 */

import { StyleSheet, View } from 'react-native';
import MapView, { Marker } from 'react-native-maps';

import { KIND_MARK, type NetworkItem } from '@/components/establishment-sheet';
import { ThemedText } from '@/components/themed-text';
import { Radius } from '@/constants/theme';
import { useCopy } from '@/hooks/use-copy';
import { useTheme } from '@/hooks/use-theme';
import type { GeoPoint } from '@doctoli/domain/dto';

/** Wide enough for the five communes of Conakry. */
const SPAN = { latitudeDelta: 0.14, longitudeDelta: 0.14 };

export function NetworkMap({
  items,
  centre,
  showsUser,
  onSelect,
}: {
  items: NetworkItem[];
  centre: GeoPoint;
  showsUser: boolean;
  onSelect: (item: NetworkItem) => void;
}) {
  const t = useCopy();
  const theme = useTheme();

  return (
    <MapView
      style={StyleSheet.absoluteFill}
      initialRegion={{ ...centre, ...SPAN }}
      showsUserLocation={showsUser}>
      {items.map((item) => (
        <Marker
          key={item.id}
          coordinate={item.location}
          title={item.name}
          description={`${t.network.kind[item.kind]} · ${item.commune}`}
          accessibilityLabel={`${t.network.kind[item.kind]} ${item.name}`}
          onCalloutPress={() => onSelect(item)}
          onPress={() => onSelect(item)}>
          <View
            style={[
              styles.marker,
              item.kind === 'pharmacie' ? styles.round : styles.square,
              { backgroundColor: theme.backgroundElement, borderColor: theme.brand },
            ]}>
            <ThemedText type="label" style={styles.icon}>
              {KIND_MARK[item.kind].icon}
            </ThemedText>
            <ThemedText type="smallBold" themeColor="brand">
              {KIND_MARK[item.kind].letter}
            </ThemedText>
          </View>
        </Marker>
      ))}
    </MapView>
  );
}

const styles = StyleSheet.create({
  marker: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderWidth: 2,
  },
  round: { borderRadius: Radius.full },
  square: { borderRadius: Radius.sm },
  icon: { textTransform: 'none' },
});
