import { DarkTheme, DefaultTheme, Stack, ThemeProvider, useRouter, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { Pressable } from 'react-native';

import { BrandSplash } from '@/components/brand-splash';
import { ThemedText } from '@/components/themed-text';
import { Colors, Fonts } from '@/constants/theme';
import { OnboardingStage } from '@doctoli/domain/session';
import { useAppFonts } from '@/hooks/use-app-fonts';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useCopy } from '@/hooks/use-copy';
import { PreferencesProvider, usePreferences } from '@/hooks/use-preferences';
import { useOrderPopups } from '@/hooks/use-order-popups';
import { SessionProvider, useSession } from '@/hooks/use-session';
import { goBackOr } from '@doctoli/domain/navigation';

SplashScreen.preventAutoHideAsync();

/**
 * The way out of a full-screen modal. Unlike a card sheet it cannot be swiped
 * down, and the reception screen has no button of its own, so without this the
 * patient would be stuck on it.
 */
function ModalClose() {
  const router = useRouter();
  const t = useCopy();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t.common.close}
      hitSlop={12}
      onPress={() => goBackOr(router, '/(tabs)')}>
      <ThemedText type="smallBold" themeColor="brand">
        {t.common.close}
      </ThemedText>
    </Pressable>
  );
}

/**
 * Sends every launch to the right place: an unauthenticated visitor to the
 * phone screen, a half-onboarded one back to the step they abandoned, and a
 * finished patient account into the app. Pharmacists use their own app.
 *
 * This lives in a layout rather than in each screen so there is exactly one
 * place that decides. Guards scattered across screens are how a build ends up
 * with one route that forgot to check.
 */
function useAuthRedirect(loading: boolean) {
  const { session } = useSession();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;

    // `useSegments` is typed as a fixed-length tuple of the current route's
    // segments; we only ever compare the first two, so widen to read them.
    const [group, step] = segments as readonly (string | undefined)[];

    if (!session) {
      if (group !== '(auth)') router.replace('/(auth)/phone');
      return;
    }

    switch (session.stage) {
      case OnboardingStage.CONSENT:
        if (step !== 'consent') router.replace('/(auth)/consent');
        return;
      case OnboardingStage.PROFILE:
        if (step !== 'profile') router.replace('/(auth)/profile');
        return;
      case OnboardingStage.INSURANCE:
        // The insurance flow spans several screens; keep the patient inside it.
        if (!step?.startsWith('insurance')) router.replace('/(auth)/insurance');
        return;
      case OnboardingStage.COMPLETE:
        break;
    }

    // Onboarded: this app is patient-only, so leave signup for the tabs.
    if (group === '(auth)') router.replace('/(tabs)');
  }, [loading, session, segments, router]);
}

function RootNavigator() {
  const { loading } = useSession();
  const { loading: preferencesLoading } = usePreferences();
  const t = useCopy();
  // Three things gate the first screen: the stored session, the stored
  // preferences, and the two type families. None is worth showing a
  // half-painted app for — repainting from light to dark, or from French to
  // English, a beat after launch reads as a bug — so the splash covers all
  // three.
  const fontsLoaded = useAppFonts();
  useAuthRedirect(loading || !fontsLoaded);
  useOrderPopups();

  const ready = !loading && !preferencesLoading && fontsLoaded;

  return (
    <>
      {/* iOS labels the back button with the previous screen's title, and
          the tab group has none of its own, so it read "(tabs)". The arrow
          alone is what the design calls for anyway. */}
      <Stack screenOptions={{ headerBackButtonDisplayMode: 'minimal' }}>
        <Stack.Screen name="(auth)" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        {/* Adding insurance after onboarding: same screens as (auth)/insurance*,
            reachable by a completed account (the guard ejects it from (auth)). */}
        <Stack.Screen name="insurance/enrol" options={{ headerShown: false }} />
        <Stack.Screen name="insurance/photo" options={{ headerShown: false }} />
        <Stack.Screen name="insurance/review" options={{ headerShown: false }} />
        <Stack.Screen name="order/new" options={{ title: t.common.screenTitles.newOrder }} />
        <Stack.Screen
          name="order/prescription-review"
          options={{ title: t.common.screenTitles.prescriptionReview }}
        />
        <Stack.Screen
          name="order/pharmacy"
          options={{ title: t.common.screenTitles.pharmacyChoice }}
        />
        <Stack.Screen name="order/checkout" options={{ title: t.common.screenTitles.checkout }} />
        <Stack.Screen name="order/cart" options={{ title: t.common.screenTitles.cart }} />
        <Stack.Screen name="order/history" options={{ title: t.common.screenTitles.history }} />
        <Stack.Screen name="order/direct" options={{ title: t.common.screenTitles.directOrder }} />
        <Stack.Screen
          name="consultation/new"
          options={{ title: t.common.screenTitles.newConsultation }}
        />
        <Stack.Screen
          name="consultation/[id]"
          options={{ title: t.common.screenTitles.consultation }}
        />
        <Stack.Screen name="voucher/[id]" options={{ title: t.common.screenTitles.voucher }} />
        <Stack.Screen
          name="order/[id]/index"
          options={{ title: t.common.screenTitles.orderTracking }}
        />
        {/* A pop-up rather than a pushed page: the quote arrives on its own
            and is opened over whatever the patient was doing. */}
        <Stack.Screen
          name="order/[id]/quote"
          // Full-screen rather than a card sheet: a sheet dims the screen
          // behind it, and the design calls for no shade.
          options={{
            title: t.common.screenTitles.quote,
            presentation: 'fullScreenModal',
            headerLeft: () => <ModalClose />,
          }}
        />
        <Stack.Screen name="order/[id]/pay" options={{ title: t.common.screenTitles.payment }} />
        <Stack.Screen name="order/[id]/retrait" options={{ title: t.common.screenTitles.retrait }} />
        {/* Presented as a modal because showing the reception QR is a moment,
            not a destination — it opens at the door and closes on the scan. */}
        <Stack.Screen
          name="order/[id]/reception"
          options={{
            title: t.common.screenTitles.reception,
            presentation: 'fullScreenModal',
            headerLeft: () => <ModalClose />,
          }}
        />
      </Stack>

      {/* Covers the window in which the session is still being restored, so a
          signed-in user never sees the login screen flash past. */}
      <BrandSplash ready={ready} />
    </>
  );
}

/**
 * React Navigation draws the stack headers and the screen background itself,
 * so it needs the palette too — otherwise every pushed screen opens on the
 * library's default white rather than the design system's tinted surface.
 */
function navigationTheme(scheme: 'light' | 'dark') {
  const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
  const palette = Colors[scheme];

  return {
    ...base,
    colors: {
      ...base.colors,
      primary: palette.brand,
      background: palette.background,
      card: palette.background,
      text: palette.text,
      border: palette.border,
    },
    fonts: {
      ...base.fonts,
      regular: { fontFamily: Fonts.sans, fontWeight: '400' as const },
      medium: { fontFamily: Fonts.sansMedium, fontWeight: '500' as const },
      bold: { fontFamily: Fonts.heading, fontWeight: '600' as const },
      heavy: { fontFamily: Fonts.headingBold, fontWeight: '700' as const },
    },
  };
}

/**
 * Sits inside `PreferencesProvider` rather than beside it: the navigator's own
 * theme is picked from the same resolved scheme as every screen, so switching
 * to dark repaints the headers with everything else instead of leaving a white
 * bar over a dark app.
 */
function ThemedRoot() {
  const scheme = useColorScheme();

  return (
    <ThemeProvider value={navigationTheme(scheme)}>
      <RootNavigator />
    </ThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <PreferencesProvider>
      <SessionProvider>
        <ThemedRoot />
      </SessionProvider>
    </PreferencesProvider>
  );
}
