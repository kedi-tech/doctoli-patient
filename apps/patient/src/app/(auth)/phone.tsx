import { useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { authApi } from '@/api/client';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Card, PrimaryButton } from '@/components/ui/card';
import { ContainerMargin, Fonts, MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { formatPhone, isValidGuineanMobile, normalisePhone } from '@doctoli/domain/session';
import { useCopy } from '@/hooks/use-copy';
import { useTheme } from '@/hooks/use-theme';

export default function PhoneScreen() {
  const router = useRouter();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const t = useCopy();

  const [phone, setPhone] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string>();

  const valid = isValidGuineanMobile(phone);

  const submit = useCallback(async () => {
    if (!valid || submitting) return;
    setSubmitting(true);
    setError(undefined);
    try {
      const normalised = normalisePhone(phone);
      const challenge = await authApi.requestOtp(normalised);
      router.push({
        pathname: '/(auth)/otp',
        params: {
          challengeId: challenge.challengeId,
          phone: normalised,
          canResendAt: String(challenge.canResendAt.getTime()),
        },
      });
    } catch {
      setError(t.auth.phone.sendFailed);
    } finally {
      setSubmitting(false);
    }
  }, [valid, submitting, phone, router, t]);

  return (
    <ThemedView style={styles.container}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={[
            styles.content,
            { paddingTop: insets.top + Spacing.six, paddingBottom: insets.bottom + Spacing.four },
          ]}
          keyboardShouldPersistTaps="handled">
          {/* The wordmark, above the card rather than inside it: the first
              screen of the app is the one place the brand is the subject. */}
          <View style={styles.brand}>
            <ThemedText type="display" themeColor="brandDeep" style={styles.wordmark}>
              DÔCTÔLI
            </ThemedText>
            <ThemedText type="bodyLarge" themeColor="accent">
              {t.auth.phone.tagline}
            </ThemedText>
          </View>

          <Card style={styles.card}>
            <View style={styles.header}>
              <ThemedText type="headline" style={styles.centered}>
                {t.auth.phone.title}
              </ThemedText>
              <ThemedText type="default" themeColor="textSecondary" style={styles.centered}>
                {t.auth.phone.intro}
              </ThemedText>
            </View>

            <View style={styles.field}>
              {/* The label stays above the field, never collapsed into the
                  placeholder — the design system's cognitive-accessibility rule. */}
              <ThemedText type="smallBold">{t.auth.phone.label}</ThemedText>
              <View
                style={[
                  styles.phoneRow,
                  { borderColor: theme.border, backgroundColor: theme.backgroundSubtle },
                ]}>
                <ThemedText type="bodyLarge">+224</ThemedText>
                <TextInput
                  value={formatPhone(phone)}
                  onChangeText={setPhone}
                  placeholder={t.auth.phone.placeholder}
                  placeholderTextColor={theme.textSecondary}
                  keyboardType="phone-pad"
                  autoFocus
                  maxLength={13}
                  style={[styles.input, { color: theme.text }]}
                />
              </View>
              {phone.length > 0 && !valid && (
                <ThemedText type="small" themeColor="negative">
                  {t.auth.phone.invalid}
                </ThemedText>
              )}
              {error && (
                <ThemedText type="small" themeColor="negative">
                  {error}
                </ThemedText>
              )}
            </View>

            <PrimaryButton
              label={submitting ? t.auth.phone.sending : t.auth.phone.submit}
              onPress={submit}
              disabled={!valid || submitting}
            />
          </Card>

          <ThemedText type="small" themeColor="textSecondary" style={styles.centered}>
            {t.auth.phone.consent}
          </ThemedText>
        </ScrollView>
      </KeyboardAvoidingView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  flex: { flex: 1 },
  content: {
    paddingHorizontal: ContainerMargin,
    gap: Spacing.four,
    maxWidth: MaxContentWidth,
    width: '100%',
    alignSelf: 'center',
    flexGrow: 1,
    justifyContent: 'center',
  },
  brand: { alignItems: 'center', gap: Spacing.half },
  wordmark: { letterSpacing: 1 },
  card: { padding: Spacing.four, gap: Spacing.four },
  header: { gap: Spacing.two },
  centered: { textAlign: 'center' },
  field: { gap: Spacing.two },
  phoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.three,
    minHeight: 56,
  },
  input: { flex: 1, fontFamily: Fonts.sansBold, fontSize: 18 },
});
