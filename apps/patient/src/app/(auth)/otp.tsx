import { useLocalSearchParams, useRouter } from 'expo-router';
import { type ComponentRef, useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { authApi } from '@/api/client';
import { DEMO_OTP_CODE } from '@doctoli/domain/session-policy';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { PrimaryButton } from '@/components/ui/card';
import { ContainerMargin, MaxContentWidth, Spacing } from '@/constants/theme';
import { formatPhone } from '@doctoli/domain/session';
import { useCopy } from '@/hooks/use-copy';
import { useSession } from '@/hooks/use-session';
import { useTheme } from '@/hooks/use-theme';

const CODE_LENGTH = 6;

export default function OtpScreen() {
  const { challengeId, phone, canResendAt } = useLocalSearchParams<{
    challengeId: string;
    phone: string;
    canResendAt: string;
  }>();
  const router = useRouter();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const t = useCopy();
  const { setSession } = useSession();

  const [code, setCode] = useState('');
  const [challenge, setChallenge] = useState(challengeId);
  const [error, setError] = useState<string>();
  const [verifying, setVerifying] = useState(false);
  const [secondsToResend, setSecondsToResend] = useState(0);
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);

  // Landing here without a challenge (a reload restored this route, say)
  // leaves nothing to verify against: start again from the number.
  useEffect(() => {
    if (!challengeId || !phone) router.replace('/(auth)/phone');
  }, [challengeId, phone, router]);

  useEffect(() => {
    const target = Number(canResendAt);
    if (!Number.isFinite(target)) return;
    const tick = () => setSecondsToResend(Math.max(0, Math.ceil((target - Date.now()) / 1000)));
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [canResendAt]);

  const verify = useCallback(
    async (value: string) => {
      if (verifying) return;
      setVerifying(true);
      setError(undefined);
      try {
        const result = await authApi.verifyOtp(challenge, value);
        if (result.ok) {
          // The guard in the root layout reads the new stage and moves us on;
          // this screen does not need to know where that is.
          setSession(result.session);
          return;
        }
        setCode('');
        // A lost or timed-out challenge is not the user's fault: get a fresh
        // one for the same number instead of leaving them stuck on this screen.
        if (result.reason === 'expired' && phone) {
          const next = await authApi.requestOtp(phone);
          setChallenge(next.challengeId);
          router.setParams({
            challengeId: next.challengeId,
            canResendAt: String(next.canResendAt.getTime()),
          });
          setError(t.auth.otp.renewed);
          return;
        }
        setError(t.auth.otp.failures[result.reason]);
      } catch {
        setError(t.auth.otp.verifyFailed);
      } finally {
        setVerifying(false);
      }
    },
    [challenge, verifying, setSession, t, phone, router],
  );

  // Submitting on the last digit saves a tap, which matters on a step every
  // single user has to pass through.
  const onChange = useCallback(
    (value: string) => {
      const digits = value.replace(/\D/g, '').slice(0, CODE_LENGTH);
      setCode(digits);
      if (digits.length === CODE_LENGTH) verify(digits);
    },
    [verify],
  );

  const resend = useCallback(async () => {
    if (secondsToResend > 0 || !phone) return;
    const next = await authApi.requestOtp(phone);
    setChallenge(next.challengeId);
    setCode('');
    setError(undefined);
    router.setParams({
      challengeId: next.challengeId,
      canResendAt: String(next.canResendAt.getTime()),
    });
  }, [secondsToResend, phone, router]);

  return (
    <ThemedView style={styles.container}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + Spacing.six, paddingBottom: insets.bottom + Spacing.four },
        ]}
        keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <ThemedText type="display">{t.auth.otp.title}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {t.auth.otp.sentTo(formatPhone(phone ?? ''))}
          </ThemedText>
        </View>

        <Pressable accessibilityRole="button" onPress={() => inputRef.current?.focus()}>
          <View style={styles.boxes}>
            {Array.from({ length: CODE_LENGTH }).map((_, index) => {
              const filled = index < code.length;
              const active = index === code.length;
              return (
                <View
                  key={index}
                  style={[
                    styles.box,
                    { borderColor: active ? theme.brand : theme.border },
                    filled && { backgroundColor: theme.backgroundElement },
                  ]}>
                  <ThemedText type="subtitle">{code[index] ?? ''}</ThemedText>
                </View>
              );
            })}
          </View>
        </Pressable>

        {/* The real input sits offscreen; the boxes above are presentation
            only, so the OS keyboard and autofill still behave normally. */}
        <TextInput
          ref={inputRef}
          value={code}
          onChangeText={onChange}
          keyboardType="number-pad"
          textContentType="oneTimeCode"
          autoComplete="sms-otp"
          autoFocus
          maxLength={CODE_LENGTH}
          style={styles.hiddenInput}
        />

        {error && (
          <ThemedText type="small" themeColor="negative">
            {error}
          </ThemedText>
        )}

        <PrimaryButton
          label={verifying ? t.auth.otp.verifying : t.auth.otp.submit}
          onPress={() => verify(code)}
          disabled={code.length !== CODE_LENGTH || verifying}
        />

        <Pressable accessibilityRole="button" onPress={resend} disabled={secondsToResend > 0}>
          <ThemedText
            type="smallBold"
            themeColor={secondsToResend > 0 ? 'textSecondary' : 'brand'}
            style={styles.centered}>
            {secondsToResend > 0 ? t.auth.otp.resendIn(secondsToResend) : t.auth.otp.resend}
          </ThemedText>
        </Pressable>

        <Pressable accessibilityRole="button" onPress={() => router.replace('/(auth)/phone')}>
          <ThemedText type="smallBold" themeColor="textSecondary" style={styles.centered}>
            {t.auth.otp.changeNumber}
          </ThemedText>
        </Pressable>

        {/* Development affordance: there is no SMS gateway behind the mock. */}
        {__DEV__ && (
          <ThemedText type="small" themeColor="textSecondary" style={styles.centered}>
            {t.auth.otp.demoHint(DEMO_OTP_CODE)}
          </ThemedText>
        )}
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: {
    paddingHorizontal: ContainerMargin,
    gap: Spacing.four,
    maxWidth: MaxContentWidth,
    width: '100%',
    alignSelf: 'center',
  },
  header: { gap: Spacing.two },
  boxes: { flexDirection: 'row', gap: Spacing.two, justifyContent: 'space-between' },
  box: {
    flex: 1,
    aspectRatio: 0.8,
    borderWidth: 2,
    borderRadius: Spacing.two,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hiddenInput: { position: 'absolute', opacity: 0, height: 1, width: 1 },
  centered: { textAlign: 'center' },
});
