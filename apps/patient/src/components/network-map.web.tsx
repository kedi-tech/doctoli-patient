import { StyleSheet, View } from 'react-native';

import type { NetworkItem } from '@/components/establishment-sheet';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useCopy } from '@/hooks/use-copy';
import type { GeoPoint } from '@doctoli/domain/dto';

/**
 * react-native-maps has no web build, and the web target is for layout work
 * only: there the network is read from the list.
 */
export function NetworkMap(_props: {
  items: NetworkItem[];
  centre: GeoPoint;
  showsUser: boolean;
  onSelect: (item: NetworkItem) => void;
}) {
  const t = useCopy();
  return (
    <View style={styles.box}>
      <ThemedText type="small" themeColor="textSecondary">
        {t.network.mapUnavailable}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.four },
});
