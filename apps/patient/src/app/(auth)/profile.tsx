import { useCallback, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LocationPicker } from '@/components/location-picker';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { PrimaryButton } from '@/components/ui/card';
import { ContainerMargin, Fonts, MaxContentWidth, Spacing } from '@/constants/theme';
import { isValidGuineanMobile, normalisePhone } from '@doctoli/domain/session';
import { useCopy } from '@/hooks/use-copy';
import { useSession } from '@/hooks/use-session';
import { useTheme } from '@/hooks/use-theme';

/**
 * Expands a written year to a full one.
 *
 * Two digits are read as the most recent year ending in them that is not in
 * the future — today `85` is 1985 and `26` is 2026. A date of birth is always
 * behind us, so the future half of the window is never the intended answer.
 */
function expandYear(written: string): number {
  const value = Number(written);
  if (written.length === 4) return value;

  const currentYear = new Date().getFullYear();
  const candidate = Math.floor(currentYear / 100) * 100 + value;
  return candidate > currentYear ? candidate - 100 : candidate;
}

/**
 * Accepts `JJ/MM/AAAA`, the format written on Guinean ID documents, and the
 * `JJ/MM/AA` shorthand people actually use by hand. Refusing the short form
 * only makes someone type two more digits to say the same thing.
 */
function parseDateOfBirth(input: string): Date | undefined {
  const match = /^(\d{2})\/(\d{2})\/(\d{2}|\d{4})$/.exec(input.trim());
  if (!match) return undefined;

  const [, dd, mm, yy] = match;
  const day = Number(dd);
  const month = Number(mm);
  const year = expandYear(yy);

  const date = new Date(year, month - 1, day);
  // Round-tripping catches impossible dates like 31/02, which the Date
  // constructor silently rolls forward instead of rejecting.
  const valid =
    date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
  if (!valid) return undefined;

  const now = new Date();
  if (date > now || year < 1900) return undefined;
  return date;
}

function autoFormatDate(input: string, previous: string): string {
  const digits = input.replace(/\D/g, '').slice(0, 8);
  // Only insert separators while typing forward, so backspace can delete them.
  if (input.length < previous.length) return input;

  const parts = [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4, 8)].filter(Boolean);
  return parts.join('/');
}

export default function ProfileScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const t = useCopy();
  const { completeProfile } = useSession();

  const [fullName, setFullName] = useState('');
  const [dob, setDob] = useState('');
  const [address, setAddress] = useState('');
  const [secondaryPhone, setSecondaryPhone] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const dateOfBirth = parseDateOfBirth(dob);
  const secondaryValid = secondaryPhone.length === 0 || isValidGuineanMobile(secondaryPhone);
  const canSubmit =
    fullName.trim().length > 2 && !!dateOfBirth && address.trim().length > 0 && secondaryValid;

  const submit = useCallback(async () => {
    if (!canSubmit || !dateOfBirth || submitting) return;
    setSubmitting(true);
    try {
      await completeProfile({
        fullName: fullName.trim(),
        dateOfBirth,
        addressDescription: address.trim(),
        secondaryPhone: secondaryPhone ? normalisePhone(secondaryPhone) : undefined,
      });
    } finally {
      setSubmitting(false);
    }
  }, [canSubmit, dateOfBirth, submitting, completeProfile, fullName, address, secondaryPhone]);

  const inputStyle = [styles.input, { color: theme.text, borderColor: theme.border }];

  return (
    <ThemedView style={styles.container}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={[
            styles.content,
            { paddingTop: insets.top + Spacing.five, paddingBottom: insets.bottom + Spacing.four },
          ]}
          keyboardShouldPersistTaps="handled">
          <View style={styles.header}>
            <ThemedText type="small" themeColor="brand">
              {t.auth.profile.step}
            </ThemedText>
            <ThemedText type="display">{t.auth.profile.title}</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {t.auth.profile.intro}
            </ThemedText>
          </View>

          <View style={styles.field}>
            <ThemedText type="smallBold">{t.auth.profile.fullName}</ThemedText>
            <TextInput
              value={fullName}
              onChangeText={setFullName}
              placeholder={t.auth.profile.fullNamePlaceholder}
              placeholderTextColor={theme.textSecondary}
              autoCapitalize="words"
              style={inputStyle}
            />
          </View>

          <View style={styles.field}>
            <ThemedText type="smallBold">{t.auth.profile.dateOfBirth}</ThemedText>
            <TextInput
              value={dob}
              onChangeText={(value) => setDob(autoFormatDate(value, dob))}
              placeholder={t.auth.profile.dateOfBirthPlaceholder}
              placeholderTextColor={theme.textSecondary}
              keyboardType="number-pad"
              maxLength={10}
              style={inputStyle}
            />
            {/* Only the two lengths that can be a whole date are judged. A
                three-digit year is someone mid-way through typing a four-digit
                one, and flashing an error at them is just noise. */}
            {(dob.length === 8 || dob.length === 10) && !dateOfBirth && (
              <ThemedText type="small" themeColor="negative">
                {t.auth.profile.dateOfBirthInvalid}
              </ThemedText>
            )}
            <ThemedText type="small" themeColor="textSecondary">
              {t.auth.profile.dateOfBirthHint}
            </ThemedText>
          </View>

          <View style={styles.field}>
            <ThemedText type="smallBold">{t.auth.profile.address}</ThemedText>
            <TextInput
              value={address}
              onChangeText={setAddress}
              placeholder={t.auth.profile.addressPlaceholder}
              placeholderTextColor={theme.textSecondary}
              multiline
              style={[...inputStyle, styles.multiline]}
            />
            <LocationPicker onConfirm={(found) => found && setAddress(found)} />
            <ThemedText type="small" themeColor="textSecondary">
              {t.auth.profile.addressHint}
            </ThemedText>
          </View>

          <View style={styles.field}>
            <ThemedText type="smallBold">{t.auth.profile.secondaryPhone}</ThemedText>
            <TextInput
              value={secondaryPhone}
              onChangeText={setSecondaryPhone}
              placeholder={t.auth.profile.secondaryPhonePlaceholder}
              placeholderTextColor={theme.textSecondary}
              keyboardType="phone-pad"
              style={inputStyle}
            />
            {!secondaryValid && (
              <ThemedText type="small" themeColor="negative">
                {t.auth.profile.secondaryPhoneInvalid}
              </ThemedText>
            )}
          </View>

          <PrimaryButton
            label={submitting ? t.auth.profile.saving : t.common.continue}
            onPress={submit}
            disabled={!canSubmit || submitting}
          />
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
    gap: Spacing.three,
    maxWidth: MaxContentWidth,
    width: '100%',
    alignSelf: 'center',
  },
  header: { gap: Spacing.one, marginBottom: Spacing.two },
  field: { gap: Spacing.two },
  input: {
    minHeight: 52,
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderRadius: Spacing.three,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    fontSize: 16,
    fontFamily: Fonts.sans,
  },
  multiline: { minHeight: 88, textAlignVertical: 'top' },
});
