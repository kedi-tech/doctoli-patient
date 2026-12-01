import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getMember, insurers, submitEnrolment, subscribeMember } from '@/api/data';
import type { CardReading } from '@/api/readers/card-reader';
import {
  validateCardForm,
  type CardFormErrors,
  type CardFormValues,
} from '@/api/readers/card-validation';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Card, PrimaryButton } from '@/components/ui/card';
import { RightsBadge } from '@/components/ui/rights-badge';
import { ContainerMargin, Fonts, MaxContentWidth, Spacing } from '@/constants/theme';
import { useCopy } from '@/hooks/use-copy';
import { useSession } from '@/hooks/use-session';
import { useInsuranceRoutes } from '@/hooks/use-insurance-routes';
import { useTheme } from '@/hooks/use-theme';
import { bps } from '@doctoli/domain/money';
import { remainingCeiling } from '@doctoli/domain/coverage';
import type { InsuredMember } from '@doctoli/domain/coverage';

function parseReading(raw: string | undefined): CardReading | undefined {
  if (!raw) return undefined;
  try {
    const parsed = JSON.parse(raw) as CardReading & { validUntil?: string };
    return { ...parsed, validUntil: parsed.validUntil ? new Date(parsed.validUntil) : undefined };
  } catch {
    return undefined;
  }
}

/**
 * Review of what the reader found (photo mode) or a blank form (manual mode).
 * Every field is editable; low-confidence ones carry an "À vérifier" marker
 * with an icon, never colour alone.
 */
export default function InsuranceReviewScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const t = useCopy();
  const { attachInsurance } = useSession();
  const router = useRouter();
  const { onboarding } = useInsuranceRoutes();
  const params = useLocalSearchParams<{ mode?: string; reading?: string }>();
  const isPhoto = params.mode === 'photo';
  const reading = useMemo(() => parseReading(params.reading), [params.reading]);
  const flagged = new Set<string>(reading?.lowConfidenceFields ?? []);

  const [values, setValues] = useState<CardFormValues>({
    lastName: reading?.lastName ?? '',
    firstName: reading?.firstName ?? '',
    insurerName: reading?.insurerName ?? '',
    memberNumber: reading?.memberNumber ?? '',
    ratePercent: reading?.coverageRateBps !== undefined ? String(reading.coverageRateBps / 100) : '',
    validUntil: reading?.validUntil ? reading.validUntil.toISOString().slice(0, 10) : '',
  });
  const [companyName, setCompanyName] = useState(reading?.companyName ?? '');
  const [insurerId, setInsurerId] = useState<string>();
  const [errors, setErrors] = useState<CardFormErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [member, setMember] = useState<InsuredMember | null>(getMember());

  useEffect(() => subscribeMember(setMember), []);

  const set = (key: keyof CardFormValues) => (text: string) =>
    setValues((v) => ({ ...v, [key]: text }));

  /** Stores the InsuranceLink on the session (what order pricing reads). Idempotent per member. */
  const attachedFor = useRef<string | undefined>(undefined);
  const attach = useCallback(
    async (m: InsuredMember) => {
      if (attachedFor.current === m.id) return;
      attachedFor.current = m.id;
      try {
        await attachInsurance({
          insurerName: m.insurerName,
          holderName: m.beneficiaries[0]?.fullName ?? '',
          policyNumber: m.policyNumber,
          memberNumber: m.memberNumber,
          coverageRateBps: m.beneficiaries[0]?.coverageRateBps ?? 8000,
          remainingCeiling: remainingCeiling(m),
        });
      } catch (error) {
        attachedFor.current = undefined;
        throw error;
      }
    },
    [attachInsurance],
  );

  const submit = useCallback(async () => {
    if (submitting) return;
    const found = validateCardForm(values);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    setSubmitting(true);
    try {
      const rate = values.ratePercent.trim();
      const date = values.validUntil.trim();
      const created = await submitEnrolment({
        source: isPhoto ? 'photo' : 'manual',
        lastName: values.lastName,
        firstName: values.firstName,
        insurerId,
        insurerName: values.insurerName,
        companyName,
        memberNumber: values.memberNumber,
        coverageRateBps: rate ? bps(Math.round(Number(rate.replace(',', '.')) * 100)) : undefined,
        validUntil: date ? new Date(`${date}T00:00:00Z`) : undefined,
      });
      // A completed account is attached at once: leaving by back or swipe must
      // not leave Home showing coverage while pricing treats the patient as
      // uninsured. During onboarding the attach waits for "Continuer", since
      // it advances the session stage and would skip the confirmation.
      if (!onboarding) await attach(created);
    } finally {
      setSubmitting(false);
    }
  }, [submitting, values, isPhoto, insurerId, companyName, onboarding, attach]);

  /** Leaves the flow. */
  const finish = useCallback(async () => {
    const m = getMember();
    if (!m) return;
    await attach(m);
    // During onboarding the session stage change moves the patient on; added
    // later from Home there is nothing to wait for, so go back to Home.
    if (!onboarding) router.replace('/(tabs)');
  }, [attach, onboarding, router]);

  const inputStyle = [styles.input, { color: theme.text, borderColor: theme.border }];

  if (member) {
    return (
      <ThemedView style={styles.confirmed}>
        <ThemedText type="display">{t.auth.enrol.submittedTitle}</ThemedText>
        <RightsBadge status={member.status} />
        <ThemedText type="small" themeColor="textSecondary">
          {t.auth.enrol.submittedBody}
        </ThemedText>
        <PrimaryButton label={t.auth.enrol.continue} onPress={finish} />
      </ThemedView>
    );
  }

  const renderField = (
    key: keyof CardFormValues,
    label: string,
    extra?: { keyboardType?: 'numeric'; autoCapitalize?: 'none' | 'words' | 'characters' },
  ) => {
    const error = errors[key];
    return (
      <View style={styles.field} key={key}>
        <View style={styles.labelRow}>
          <ThemedText type="smallBold">{label}</ThemedText>
          {flagged.has(key) && (
            <ThemedText type="smallBold" themeColor="negative">
              ⚠ {t.auth.enrol.toCheck}
            </ThemedText>
          )}
        </View>
        <TextInput
          value={values[key]}
          onChangeText={set(key)}
          accessibilityLabel={flagged.has(key) ? `${label}, ${t.auth.enrol.toCheck}` : label}
          placeholderTextColor={theme.textSecondary}
          autoCapitalize={extra?.autoCapitalize ?? 'words'}
          autoCorrect={false}
          keyboardType={extra?.keyboardType}
          style={[inputStyle, flagged.has(key) && { borderColor: theme.negative, borderWidth: 2 }]}
        />
        {error && (
          <ThemedText type="small" themeColor="negative">
            {t.auth.enrol.errors[error]}
          </ThemedText>
        )}
      </View>
    );
  };

  return (
    <ThemedView style={styles.container}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={[
            styles.content,
            { paddingTop: insets.top + Spacing.five, paddingBottom: insets.bottom + Spacing.four },
          ]}
          keyboardShouldPersistTaps="handled">
          <ThemedText type="display">
            {isPhoto ? t.auth.enrol.reviewTitle : t.auth.enrol.manualTitle}
          </ThemedText>
          {isPhoto && (
            <ThemedText type="small" themeColor="textSecondary">
              {t.auth.enrol.reviewIntro}
            </ThemedText>
          )}

          {renderField('lastName', t.auth.enrol.lastName)}
          {renderField('firstName', t.auth.enrol.firstName)}

          {isPhoto ? (
            renderField('insurerName', t.auth.enrol.insurer)
          ) : (
            <View style={styles.field}>
              <ThemedText type="smallBold">{t.auth.enrol.insurer}</ThemedText>
              {insurers().map((option) => {
                const selected = insurerId === option.id;
                return (
                  <Pressable
                    key={option.id}
                    accessibilityRole="radio"
                    accessibilityState={{ selected }}
                    onPress={() => {
                      setInsurerId(option.id);
                      setValues((v) => ({ ...v, insurerName: option.name }));
                    }}>
                    <Card style={selected ? { borderColor: theme.brand, borderWidth: 2 } : undefined}>
                      <ThemedText type="smallBold">
                        {selected ? '● ' : '○ '}
                        {option.name}
                      </ThemedText>
                    </Card>
                  </Pressable>
                );
              })}
              {errors.insurerName && (
                <ThemedText type="small" themeColor="negative">
                  {t.auth.enrol.errors[errors.insurerName]}
                </ThemedText>
              )}
            </View>
          )}

          <View style={styles.field}>
            <ThemedText type="smallBold">
              {isPhoto ? t.auth.enrol.company : t.auth.enrol.companyOptional}
            </ThemedText>
            <TextInput
              value={companyName}
              onChangeText={setCompanyName}
              placeholderTextColor={theme.textSecondary}
              autoCapitalize="words"
              style={inputStyle}
            />
          </View>

          {renderField('memberNumber', t.auth.enrol.memberNumber, { autoCapitalize: 'characters' })}
          {isPhoto && renderField('ratePercent', t.auth.enrol.rate, { keyboardType: 'numeric', autoCapitalize: 'none' })}
          {isPhoto && renderField('validUntil', t.auth.enrol.validUntil, { autoCapitalize: 'none' })}

          <PrimaryButton
            label={submitting ? t.auth.enrol.submitting : t.auth.enrol.submit}
            onPress={submit}
            disabled={submitting}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  flex: { flex: 1 },
  confirmed: { flex: 1, justifyContent: 'center', gap: Spacing.three, padding: Spacing.four },
  content: {
    paddingHorizontal: ContainerMargin,
    gap: Spacing.three,
    maxWidth: MaxContentWidth,
    width: '100%',
    alignSelf: 'center',
  },
  field: { gap: Spacing.two },
  labelRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  input: {
    minHeight: 52,
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderRadius: Spacing.three,
    paddingHorizontal: Spacing.three,
    fontSize: 16,
    fontFamily: Fonts.sans,
  },
});
