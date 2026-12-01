import { useColorScheme as useSystemColorScheme } from 'react-native';

import { usePreferences } from '@/hooks/use-preferences';

/**
 * The scheme the app is actually painted in.
 *
 * The stored preference wins, and `system` defers to the phone. Everything
 * that needs a colour goes through here rather than through React Native's
 * hook directly — a screen that reads the OS value straight would ignore the
 * patient's choice and end up light while the rest of the app is dark.
 */
export function useColorScheme(): 'light' | 'dark' {
  const system = useSystemColorScheme();
  const { theme } = usePreferences();

  if (theme === 'system') return system === 'dark' ? 'dark' : 'light';
  return theme;
}
