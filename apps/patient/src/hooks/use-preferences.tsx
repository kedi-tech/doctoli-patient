/**
 * The two choices a patient makes about the app itself rather than about their
 * health: what it looks like, and what language it speaks.
 *
 * Both are read on the very first render — the whole app is painted in one or
 * the other — so they live above the session and are restored before anything
 * draws. `loading` is what the splash waits on: repainting from light to dark,
 * or from French to English, a beat after launch looks like a bug.
 */

import * as SecureStore from 'expo-secure-store';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Platform } from 'react-native';

import { isLanguage, type Language } from '@/i18n/language';

/**
 * `system` is the default and the honest one: a phone in night mode at 21h in
 * Conakry should hand over a dark app without being asked twice.
 */
export type ThemePreference = 'system' | 'light' | 'dark';

const THEME_KEY = 'doctoli.preference.theme';
const LANGUAGE_KEY = 'doctoli.preference.language';

function isThemePreference(value: string | null): value is ThemePreference {
  return value === 'system' || value === 'light' || value === 'dark';
}

/**
 * SecureStore is heavier than a preference needs — it is the Keychain — but it
 * is the persistent store this app already ships, and adding a second one to
 * hold two enum values is not worth the install size. On web it throws, so
 * `localStorage` covers that build and neither path is allowed to fail loudly:
 * a preference that cannot be saved is a preference that resets, not a crash.
 */
async function readSetting(key: string): Promise<string | null> {
  try {
    if (Platform.OS === 'web') return globalThis.localStorage?.getItem(key) ?? null;
    return await SecureStore.getItemAsync(key);
  } catch {
    return null;
  }
}

async function writeSetting(key: string, value: string): Promise<void> {
  try {
    if (Platform.OS === 'web') {
      globalThis.localStorage?.setItem(key, value);
      return;
    }
    await SecureStore.setItemAsync(key, value);
  } catch {
    // This launch still honours the choice; it simply will not survive a
    // restart on a device with no secure hardware.
  }
}

type PreferencesContextValue = {
  theme: ThemePreference;
  language: Language;
  /** False once the stored choices have been read, whatever they turned out to be. */
  loading: boolean;
  setTheme: (theme: ThemePreference) => void;
  setLanguage: (language: Language) => void;
};

const PreferencesContext = createContext<PreferencesContextValue | undefined>(undefined);

export function PreferencesProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemePreference>('system');
  const [language, setLanguageState] = useState<Language>('fr');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    Promise.all([readSetting(THEME_KEY), readSetting(LANGUAGE_KEY)])
      .then(([storedTheme, storedLanguage]) => {
        if (cancelled) return;
        if (isThemePreference(storedTheme)) setThemeState(storedTheme);
        if (isLanguage(storedLanguage)) setLanguageState(storedLanguage);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // The screen changes now and the write happens behind it. A preference that
  // waits for the Keychain before repainting feels broken on a cheap handset.
  const setTheme = useCallback((next: ThemePreference) => {
    setThemeState(next);
    void writeSetting(THEME_KEY, next);
  }, []);

  const setLanguage = useCallback((next: Language) => {
    setLanguageState(next);
    void writeSetting(LANGUAGE_KEY, next);
  }, []);

  const value = useMemo(
    () => ({ theme, language, loading, setTheme, setLanguage }),
    [theme, language, loading, setTheme, setLanguage],
  );

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

export function usePreferences(): PreferencesContextValue {
  const context = useContext(PreferencesContext);
  if (!context) {
    throw new Error('usePreferences must be used inside a PreferencesProvider');
  }
  return context;
}
