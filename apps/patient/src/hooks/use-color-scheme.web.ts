import { useSyncExternalStore } from 'react';
import { useColorScheme as useSystemColorScheme } from 'react-native';

import { usePreferences } from '@/hooks/use-preferences';

/**
 * The web build renders statically first, so the OS scheme has to be
 * recalculated on the client. Until it hydrates, light is the safe assumption —
 * it matches what the static pass painted.
 *
 * An explicit preference does not need to wait for hydration: it came from
 * storage, not from the browser's media query.
 */
const subscribeNothing = () => () => {};

export function useColorScheme(): 'light' | 'dark' {
  // false on the server snapshot (the static pass), true once on the client.
  const hasHydrated = useSyncExternalStore(subscribeNothing, () => true, () => false);
  const system = useSystemColorScheme();
  const { theme } = usePreferences();

  if (theme !== 'system') return theme;
  if (!hasHydrated) return 'light';
  return system === 'dark' ? 'dark' : 'light';
}
