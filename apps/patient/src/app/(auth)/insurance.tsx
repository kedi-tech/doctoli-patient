import { useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { PrimaryButton, SecondaryButton } from '@/components/ui/card';
import { ContainerMargin, MaxContentWidth, Spacing } from '@/constants/theme';
import { useCopy } from '@/hooks/use-copy';
import { useMember } from '@/hooks/use-member';
import { useInsuranceRoutes } from '@/hooks/use-insurance-routes';
import { useSession } from '@/hooks/use-session';
import { goBackOr } from '@doctoli/domain/navigation';

/**
 * Insurance choice: photograph the card (recommended), type it in, or do it
 * later. "Plus tard" stays available so uninsured patients are never blocked.
 */
export default function InsuranceChoiceScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const t = useCopy();
  const { skipInsurance } = useSession();
  const { onboarding, photo, review } = useInsuranceRoutes();
  // An enrolment saved before the app was closed: offer to pick it back up.
  const savedMember = useMember();
  const [skipping, setSkipping] = useState(false);

  const later = useCallback(async () => {
    if (skipping) return;
    setSkipping(true);
    try {
      await skipInsurance();
    } finally {
      setSkipping(false);
    }
  }, [skipping, skipInsurance]);

  return (
    <ThemedView style={styles.container}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + Spacing.five, paddingBottom: insets.bottom + Spacing.four },
        ]}>
        <View style={styles.header}>
          <ThemedText type="display">{t.auth.enrol.title}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {t.auth.enrol.intro}
          </ThemedText>
        </View>

        {savedMember ? (
          <PrimaryButton
            label={t.auth.enrol.resume}
            onPress={() => router.push({ pathname: review, params: { mode: 'manual' } })}
          />
        ) : null}
        <PrimaryButton
          label={t.auth.enrol.photo}
          onPress={() => router.push(photo)}
        />
        <SecondaryButton
          label={t.auth.enrol.manual}
          onPress={() => router.push({ pathname: review, params: { mode: 'manual' } })}
        />
        {onboarding ? (
          <>
            <SecondaryButton label={skipping ? t.common.pleaseWait : t.auth.enrol.later} onPress={later} />
            <ThemedText type="small" themeColor="textSecondary">
              {t.auth.enrol.laterNote}
            </ThemedText>
          </>
        ) : (
          <SecondaryButton label={t.common.cancel} onPress={() => goBackOr(router, '/(tabs)')} />
        )}
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: {
    paddingHorizontal: ContainerMargin,
    gap: Spacing.three,
    maxWidth: MaxContentWidth,
    width: '100%',
    alignSelf: 'center',
  },
  header: { gap: Spacing.one, marginBottom: Spacing.two },
});
