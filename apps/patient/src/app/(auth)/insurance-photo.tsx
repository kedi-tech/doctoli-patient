import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { cardReader } from '@/api/readers';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Card, PrimaryButton, SecondaryButton } from '@/components/ui/card';
import { ContainerMargin, MaxContentWidth, Spacing } from '@/constants/theme';
import { useCopy } from '@/hooks/use-copy';
import { useInsuranceRoutes } from '@/hooks/use-insurance-routes';
import { useTheme } from '@/hooks/use-theme';

type Step = 'front' | 'back' | 'reading';

/** Recto, then verso (camera only), then "Lecture en cours…", then review. */
export default function InsurancePhotoScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { review } = useInsuranceRoutes();
  const t = useCopy();
  const [step, setStep] = useState<Step>('front');
  const [front, setFront] = useState<string>();
  const [denied, setDenied] = useState(false);
  const [failed, setFailed] = useState(false);
  const cancelled = useRef(false);
  const abort = useRef<AbortController | null>(null);

  // Leaving the screen (or the session ending) abandons any read in flight.
  useEffect(() => {
    cancelled.current = false;
    return () => {
      cancelled.current = true;
      abort.current?.abort();
    };
  }, []);

  const manual = useCallback(
    () => router.replace({ pathname: review, params: { mode: 'manual' } }),
    [router, review],
  );

  const read = useCallback(
    async (frontUri: string, backUri: string) => {
      setStep('reading');
      const controller = new AbortController();
      abort.current = controller;
      try {
        const reading = await cardReader.read(frontUri, backUri, controller.signal);
        if (cancelled.current) return;
        router.replace({
          pathname: review,
          params: { mode: 'photo', reading: JSON.stringify(reading) },
        });
      } catch {
        if (cancelled.current) return;
        setFailed(true);
        setFront(undefined);
        setStep('front');
      }
    },
    [router, review],
  );

  const capture = useCallback(async () => {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      setDenied(true);
      return;
    }
    setDenied(false);
    setFailed(false);
    const result = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.7 });
    const uri = result.canceled ? undefined : result.assets[0]?.uri;
    if (!uri || cancelled.current) return;
    if (step === 'front') {
      setFront(uri);
      setStep('back');
    } else if (front) {
      await read(front, uri);
    }
  }, [step, front, read]);

  if (step === 'reading') {
    return (
      <ThemedView style={styles.centered}>
        <ActivityIndicator size="large" color={theme.brand} />
        <ThemedText accessibilityLiveRegion="polite">{t.auth.enrol.reading}</ThemedText>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + Spacing.five, paddingBottom: insets.bottom + Spacing.four },
        ]}>
        <ThemedText type="display">{t.auth.enrol.photoTitle}</ThemedText>
        <ThemedText type="smallBold" themeColor="brand">
          {step === 'front' ? t.auth.enrol.front : t.auth.enrol.back}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {step === 'front' ? t.auth.enrol.frontHint : t.auth.enrol.backHint}
        </ThemedText>

        {denied && (
          <Card style={{ backgroundColor: theme.negativeSurface }}>
            <ThemedText type="small" themeColor="negative">
              {t.auth.enrol.permissionDenied}
            </ThemedText>
          </Card>
        )}
        {failed && (
          <Card style={{ backgroundColor: theme.negativeSurface }}>
            <ThemedText type="small" themeColor="negative">
              {t.auth.enrol.readFailed}
            </ThemedText>
          </Card>
        )}

        <View style={styles.actions}>
          <PrimaryButton label={t.auth.enrol.takePhoto} onPress={capture} />
          <SecondaryButton label={t.auth.enrol.switchToManual} onPress={manual} />
        </View>
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: Spacing.three },
  content: {
    paddingHorizontal: ContainerMargin,
    gap: Spacing.three,
    maxWidth: MaxContentWidth,
    width: '100%',
    alignSelf: 'center',
  },
  actions: { gap: Spacing.two },
});
