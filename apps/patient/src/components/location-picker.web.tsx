import type { GeoPoint } from '@doctoli/domain/dto';

/**
 * react-native-maps has no web build, and the web target is for layout work
 * only: there the address is typed by hand.
 */
export function LocationPicker(_props: {
  onConfirm: (address: string | null, pin: GeoPoint) => void;
}) {
  return null;
}
