import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, FadeOut } from 'react-native-reanimated';

import { Colors, Spacing } from '@/constants/theme';
import { useCopy } from '@/hooks/use-copy';

/**
 * The DÔCTÔLI splash.
 *
 * It replaces the starter's Expo logo, and it stays up until the session
 * restore finishes rather than for a fixed interval. That is the point: the
 * first thing the app does is read a stored session off the Keystore, and
 * holding the splash over that read is what stops a signed-in patient seeing
 * a login form flash past on every launch.
 *
 * A floor of MIN_VISIBLE_MS keeps it from strobing when the read is instant.
 */

const MIN_VISIBLE_MS = 900;
const FADE_MS = 350;

export function BrandSplash({ ready }: { ready: boolean }) {
  const t = useCopy();
  const [minimumElapsed, setMinimumElapsed] = useState(false);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    // Hand off from the native splash as soon as this has painted, so there is
    // no gap of blank window between the two.
    SplashScreen.hideAsync().catch(() => {});
    const timer = setTimeout(() => setMinimumElapsed(true), MIN_VISIBLE_MS);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (ready && minimumElapsed) {
      const timer = setTimeout(() => setHidden(true), FADE_MS);
      return () => clearTimeout(timer);
    }
  }, [ready, minimumElapsed]);

  if (hidden) return null;

  return (
    <Animated.View
      pointerEvents="none"
      exiting={FadeOut.duration(FADE_MS).easing(Easing.out(Easing.quad))}
      style={styles.overlay}>
      <View style={styles.mark}>
        <Text style={styles.wordmark}>DÔCTÔLI</Text>
        <Text style={styles.tagline}>{t.common.splashTagline}</Text>
      </View>
      <View style={styles.footer}>
        <ActivityIndicator color={Colors.light.brand} />
        <Text style={styles.status}>{t.common.splashStatus}</Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,
    // Matches the native splash background in app.json, so the handoff between
    // the two is invisible rather than a colour flash.
    backgroundColor: Colors.light.background,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
  },
  mark: {
    alignItems: 'center',
    gap: Spacing.two,
  },
  // Set in the system font on purpose: this paints before `useAppFonts`
  // resolves, and asking for Outfit here would render blank on first frame.
  wordmark: {
    color: Colors.light.brandDeep,
    fontSize: 40,
    fontWeight: '700',
    letterSpacing: 2,
  },
  tagline: {
    color: Colors.light.textSecondary,
    fontSize: 15,
    fontWeight: '500',
  },
  footer: {
    position: 'absolute',
    bottom: 96,
    alignItems: 'center',
    gap: Spacing.two,
  },
  status: {
    color: Colors.light.textSecondary,
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 1.2,
  },
});
