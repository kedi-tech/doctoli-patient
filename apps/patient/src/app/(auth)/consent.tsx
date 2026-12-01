import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Card, PrimaryButton } from '@/components/ui/card';
import { ContainerMargin, MaxContentWidth, Spacing } from '@/constants/theme';
import { useCopy } from '@/hooks/use-copy';
import { useSession } from '@/hooks/use-session';
import { useTheme } from '@/hooks/use-theme';

/**
 * Explicit consent to health-data processing. The button stays disabled until
 * the box is ticked; the root guard then moves the session on.
 */
export default function ConsentScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const t = useCopy();
  const { recordConsent } = useSession();
  const [accepted, setAccepted] = useState(false);
  const [saving, setSaving] = useState(false);

  const submit = useCallback(async () => {
    if (!accepted || saving) return;
    setSaving(true);
    try {
      await recordConsent();
    } finally {
      setSaving(false);
    }
  }, [accepted, saving, recordConsent]);

  return (
    <ThemedView style={styles.container}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + Spacing.five, paddingBottom: insets.bottom + Spacing.four },
        ]}>
        <ThemedText type="display">{t.auth.consent.title}</ThemedText>
        <Card>
          <ThemedText>{t.auth.consent.body}</ThemedText>
        </Card>

        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked: accepted }}
          onPress={() => setAccepted((v) => !v)}
          style={styles.row}>
          <View
            style={[
              styles.box,
              { borderColor: theme.brand, backgroundColor: accepted ? theme.brand : 'transparent' },
            ]}>
            {accepted && (
              <ThemedText type="smallBold" themeColor="onBrand">
                ✓
              </ThemedText>
            )}
          </View>
          <ThemedText type="smallBold">{t.auth.consent.checkbox}</ThemedText>
        </Pressable>

        <PrimaryButton
          label={saving ? t.auth.consent.saving : t.auth.consent.submit}
          onPress={submit}
          disabled={!accepted || saving}
        />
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
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, minHeight: 48 },
  box: {
    width: 28,
    height: 28,
    borderRadius: 6,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
