/**
 * "Use my current location": finds the patient, shows them on a map with the
 * address it resolves to, and only fills the form once they confirm.
 *
 * The confirmation step matters: GPS in a building in Kaloum can be off by a
 * street, and a wrong pin sent silently is worse than no pin. The patient can
 * drag the marker to their actual door before accepting.
 */

import * as Location from 'expo-location';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Modal, StyleSheet, View } from 'react-native';
import MapView, { Marker, type Region } from 'react-native-maps';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { PrimaryButton, SecondaryButton } from '@/components/ui/card';
import { ContainerMargin, Spacing } from '@/constants/theme';
import type { GeoPoint } from '@doctoli/domain/dto';
import { useCopy } from '@/hooks/use-copy';

type Props = {
  /** `address` is null when the pin resolved to no address; keep what was typed. */
  onConfirm: (address: string | null, pin: GeoPoint) => void;
};

type State =
  | { kind: 'locating' }
  | { kind: 'error'; message: string }
  | { kind: 'ready'; pin: GeoPoint; address: string | null; resolving: boolean };

/** Close enough to see the street and the next one over. */
const ZOOM = { latitudeDelta: 0.004, longitudeDelta: 0.004 };

function formatAddress(place: Location.LocationGeocodedAddress | undefined): string | null {
  if (!place) return null;
  if (place.formattedAddress) return place.formattedAddress;
  const parts = [place.name, place.street, place.district, place.subregion, place.city];
  const unique = parts.filter((part, index): part is string =>
    !!part && parts.indexOf(part) === index,
  );
  return unique.length > 0 ? unique.join(', ') : null;
}

async function lookUp(pin: GeoPoint): Promise<string | null> {
  try {
    const [place] = await Location.reverseGeocodeAsync(pin);
    return formatAddress(place);
  } catch {
    return null;
  }
}

export function LocationPicker({ onConfirm }: Props) {
  const t = useCopy();
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<State>({ kind: 'locating' });

  const locate = useCallback(async () => {
    setOpen(true);
    setState({ kind: 'locating' });
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!permission.granted) {
        setState({ kind: 'error', message: t.common.location.denied });
        return;
      }
      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });
      const pin = { latitude: position.coords.latitude, longitude: position.coords.longitude };
      setState({ kind: 'ready', pin, address: null, resolving: true });
      const address = await lookUp(pin);
      setState({ kind: 'ready', pin, address, resolving: false });
    } catch {
      setState({ kind: 'error', message: t.common.location.failed });
    }
  }, [t]);

  const moveTo = useCallback(async (pin: GeoPoint) => {
    setState({ kind: 'ready', pin, address: null, resolving: true });
    const address = await lookUp(pin);
    // Ignore a slow answer for a pin the patient has since dragged elsewhere.
    setState((current) =>
      current.kind === 'ready' &&
      current.pin.latitude === pin.latitude &&
      current.pin.longitude === pin.longitude
        ? { kind: 'ready', pin, address, resolving: false }
        : current,
    );
  }, []);

  const confirm = useCallback(() => {
    if (state.kind !== 'ready' || state.resolving) return;
    onConfirm(state.address, state.pin);
    setOpen(false);
  }, [state, onConfirm]);

  const region: Region | undefined =
    state.kind === 'ready' ? { ...state.pin, ...ZOOM } : undefined;

  return (
    <>
      <SecondaryButton label={`📍 ${t.common.location.useCurrent}`} onPress={locate} />

      <Modal
        visible={open}
        animationType="slide"
        // Full screen, not a page sheet: the sheet dims the screen behind it.
        presentationStyle="fullScreen"
        onRequestClose={() => setOpen(false)}>
        <ThemedView style={[styles.sheet, { paddingBottom: insets.bottom + Spacing.three }]}>
          <ThemedText type="subtitle" style={styles.title}>
            {t.common.location.title}
          </ThemedText>

          <View style={styles.mapFrame}>
            {region ? (
              <MapView style={StyleSheet.absoluteFill} initialRegion={region} showsUserLocation>
                <Marker
                  coordinate={state.kind === 'ready' ? state.pin : region}
                  draggable
                  onDragEnd={(event) => moveTo(event.nativeEvent.coordinate)}
                />
              </MapView>
            ) : (
              <View style={styles.placeholder}>
                {state.kind === 'locating' ? (
                  <>
                    <ActivityIndicator />
                    <ThemedText type="small" themeColor="textSecondary">
                      {t.common.location.locating}
                    </ThemedText>
                  </>
                ) : (
                  state.kind === 'error' && (
                    <ThemedText type="small" themeColor="negative" style={styles.centered}>
                      {state.message}
                    </ThemedText>
                  )
                )}
              </View>
            )}
          </View>

          {state.kind === 'ready' && (
            <View style={styles.details}>
              <ThemedText type="smallBold">
                {state.resolving
                  ? t.common.location.resolving
                  : (state.address ?? t.common.location.unknownAddress)}
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {t.common.location.dragHint}
              </ThemedText>
            </View>
          )}

          <View style={styles.actions}>
            {state.kind === 'error' ? (
              <PrimaryButton label={t.common.retry} onPress={locate} />
            ) : (
              <PrimaryButton
                label={t.common.location.confirm}
                onPress={confirm}
                disabled={state.kind !== 'ready' || state.resolving}
              />
            )}
            <SecondaryButton label={t.common.cancel} onPress={() => setOpen(false)} />
          </View>
        </ThemedView>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  sheet: { flex: 1, paddingTop: Spacing.four, paddingHorizontal: ContainerMargin, gap: Spacing.three },
  title: { textAlign: 'center' },
  mapFrame: { flex: 1, borderRadius: Spacing.three, overflow: 'hidden' },
  placeholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
    padding: Spacing.four,
  },
  centered: { textAlign: 'center' },
  details: { gap: Spacing.one },
  actions: { gap: Spacing.two },
});
