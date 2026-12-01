import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { patientApi } from '@/api/client';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Card, PrimaryButton, SecondaryButton } from '@/components/ui/card';
import { ContainerMargin, MaxContentWidth, Spacing } from '@/constants/theme';
import {
  isDescriptionUsable,
  MIN_DESCRIPTION_LENGTH,
  type Severity,
} from '@doctoli/domain/consultation';
import type { PrescribingClinic } from '@doctoli/domain/dto';
import { useCopy } from '@/hooks/use-copy';
import { useTheme } from '@/hooks/use-theme';
import { goBackOr } from '@doctoli/domain/navigation';

const SEVERITIES: Severity[] = ['legere', 'moderee', 'severe'];
const DURATIONS = [1, 2, 3, 7, 14, 30];

/**
 * One structured question, not a chat.
 *
 * Duration and severity are pickers rather than free text because they are the
 * two things a clinician triages on, and a paragraph that never mentions how
 * long it has been going on comes back as a question — which costs a day for
 * someone who is already unwell.
 */
export default function NewConsultationScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const t = useCopy();

  const [clinics, setClinics] = useState<PrescribingClinic[]>([]);
  const [clinicId, setClinicId] = useState<string>();
  const [description, setDescription] = useState('');
  const [durationDays, setDurationDays] = useState(2);
  const [severity, setSeverity] = useState<Severity>('moderee');
  const [temperature, setTemperature] = useState('');
  const [knownAllergies, setKnownAllergies] = useState('');
  const [currentTreatments, setCurrentTreatments] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    patientApi.listClinics().then((result) => {
      setClinics(result);
      setClinicId((current) => current ?? result[0]?.id);
    });
  }, []);

  const canSubmit = isDescriptionUsable(description) && !!clinicId && !submitting;

  async function submit() {
    if (!canSubmit || !clinicId) return;
    setSubmitting(true);
    try {
      const parsedTemperature = Number.parseFloat(temperature.replace(',', '.'));
      const consultation = await patientApi.requestConsultation({
        clinicId,
        description: description.trim(),
        durationDays,
        severity,
        temperatureC: Number.isFinite(parsedTemperature) ? parsedTemperature : undefined,
        knownAllergies: knownAllergies.trim() || undefined,
        currentTreatments: currentTreatments.trim() || undefined,
        attachmentUris: [],
      });
      router.replace({ pathname: '/consultation/[id]', params: { id: consultation.id } });
    } catch {
      setSubmitting(false);
    }
  }

  return (
    <ThemedView style={styles.container}>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + Spacing.six }]}
        keyboardShouldPersistTaps="handled">
        <Card style={{ backgroundColor: theme.pendingSurface }}>
          <ThemedText type="smallBold" themeColor="pending">
            {t.consultations.new.emergencyTitle}
          </ThemedText>
          <ThemedText type="small" themeColor="pending">
            {t.consultations.new.emergencyBody}
          </ThemedText>
        </Card>

        <ThemedText type="smallBold">{t.consultations.new.stepDescription}</ThemedText>
        <Card>
          <TextInput
            value={description}
            onChangeText={setDescription}
            placeholder={t.consultations.new.descriptionPlaceholder}
            placeholderTextColor={theme.textSecondary}
            multiline
            numberOfLines={6}
            style={[styles.textarea, { color: theme.text, borderColor: theme.border }]}
          />
          <ThemedText type="small" themeColor="textSecondary">
            {description.trim().length < MIN_DESCRIPTION_LENGTH
              ? t.consultations.new.charactersLeft(
                  MIN_DESCRIPTION_LENGTH - description.trim().length,
                )
              : t.consultations.new.descriptionOk}
          </ThemedText>
        </Card>

        <ThemedText type="smallBold">{t.consultations.new.stepDuration}</ThemedText>
        <View style={styles.chips}>
          {DURATIONS.map((days) => (
            <Chip
              key={days}
              label={
                days === 1
                  ? t.consultations.new.oneDay
                  : days >= 30
                    ? t.consultations.new.monthPlus
                    : t.consultations.new.days(days)
              }
              selected={durationDays === days}
              onPress={() => setDurationDays(days)}
            />
          ))}
        </View>

        <ThemedText type="smallBold">{t.consultations.new.stepSeverity}</ThemedText>
        <View style={styles.chips}>
          {SEVERITIES.map((value) => (
            <Chip
              key={value}
              label={t.common.severity[value]}
              selected={severity === value}
              onPress={() => setSeverity(value)}
            />
          ))}
        </View>

        <ThemedText type="smallBold">{t.consultations.new.stepExtras}</ThemedText>
        <Card>
          <TextInput
            value={temperature}
            onChangeText={setTemperature}
            placeholder={t.consultations.new.temperaturePlaceholder}
            placeholderTextColor={theme.textSecondary}
            keyboardType="decimal-pad"
            style={[styles.input, { color: theme.text, borderColor: theme.border }]}
          />
          <TextInput
            value={knownAllergies}
            onChangeText={setKnownAllergies}
            placeholder={t.consultations.new.allergiesPlaceholder}
            placeholderTextColor={theme.textSecondary}
            style={[styles.input, { color: theme.text, borderColor: theme.border }]}
          />
          <TextInput
            value={currentTreatments}
            onChangeText={setCurrentTreatments}
            placeholder={t.consultations.new.treatmentsPlaceholder}
            placeholderTextColor={theme.textSecondary}
            style={[styles.input, { color: theme.text, borderColor: theme.border }]}
          />
        </Card>

        <ThemedText type="smallBold">{t.consultations.new.stepClinic}</ThemedText>
        <View style={styles.list}>
          {clinics.map((clinic) => {
            const selected = clinic.id === clinicId;
            return (
              <Pressable
                key={clinic.id}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                onPress={() => setClinicId(clinic.id)}>
                <Card
                  style={[
                    selected && { backgroundColor: theme.backgroundSelected },
                    selected && { borderColor: theme.brand, borderWidth: 2 },
                  ]}>
                  <ThemedText type="smallBold">{clinic.name}</ThemedText>
                </Card>
              </Pressable>
            );
          })}
        </View>

        <PrimaryButton
          label={submitting ? t.consultations.new.sending : t.consultations.new.submit}
          onPress={submit}
          disabled={!canSubmit}
        />
        <SecondaryButton label={t.consultations.new.cancel} onPress={() => goBackOr(router, '/(tabs)/consultations')} />

        <ThemedText type="small" themeColor="textSecondary">
          {t.consultations.new.privacyNote}
        </ThemedText>
      </ScrollView>
    </ThemedView>
  );
}

function Chip({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[
        styles.chip,
        { borderColor: selected ? theme.brand : theme.border },
        selected && { backgroundColor: theme.backgroundSelected },
      ]}>
      <ThemedText type="small" themeColor={selected ? 'brand' : 'text'}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: {
    padding: Spacing.three,
    gap: Spacing.three,
    maxWidth: MaxContentWidth,
    width: '100%',
    alignSelf: 'center',
  },
  list: { gap: Spacing.two },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  chip: {
    paddingHorizontal: ContainerMargin,
    paddingVertical: Spacing.two,
    borderRadius: Spacing.four,
    borderWidth: StyleSheet.hairlineWidth * 2,
  },
  input: {
    minHeight: 48,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: Spacing.two,
    padding: Spacing.two,
  },
  textarea: {
    minHeight: 140,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: Spacing.two,
    padding: Spacing.two,
    textAlignVertical: 'top',
  },
});
