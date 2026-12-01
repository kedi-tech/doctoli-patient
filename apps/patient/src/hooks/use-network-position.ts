/**
 * Where to measure network distances from: the device, or the centre of
 * Conakry when the position is refused, fails or takes longer than
 * `POSITION_TIMEOUT_MS`. Asked once per mount (the network tab mounts it only
 * once the member's rights are verified).
 */

import * as Location from 'expo-location';
import { useEffect, useState } from 'react';

import type { GeoPoint } from '@doctoli/domain/dto';

export const CONAKRY_CENTRE: GeoPoint = { latitude: 9.5092, longitude: -13.7122 };
export const POSITION_TIMEOUT_MS = 8000;

export type NetworkPosition =
  | { status: 'locating'; point: GeoPoint }
  | { status: 'device'; point: GeoPoint }
  | { status: 'fallback'; point: GeoPoint };

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('timeout')), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

export function useNetworkPosition(): NetworkPosition {
  const [position, setPosition] = useState<NetworkPosition>({
    status: 'locating',
    point: CONAKRY_CENTRE,
  });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const permission = await Location.requestForegroundPermissionsAsync();
        if (!permission.granted) throw new Error('denied');
        const fix = await withTimeout(
          Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
          POSITION_TIMEOUT_MS,
        );
        if (!cancelled) {
          setPosition({
            status: 'device',
            point: { latitude: fix.coords.latitude, longitude: fix.coords.longitude },
          });
        }
      } catch {
        if (!cancelled) setPosition({ status: 'fallback', point: CONAKRY_CENTRE });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return position;
}
