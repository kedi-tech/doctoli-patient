import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { patientApi, subscribeToMockChanges } from '@/api/client';
import { Pill } from '@/components/status-pill';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Card, PrimaryButton } from '@/components/ui/card';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import {
  ConsultationStatus,
  isAwaitingReply,
  type ConsultationView,
} from '@doctoli/domain/consultation';
import type { PharmacySummary } from '@doctoli/domain/dto';
import { useCopy, useLocaleTag } from '@/hooks/use-copy';
import { useSession } from '@/hooks/use-session';
import { useTheme } from '@/hooks/use-theme';

const APPROXIMATE_POSITION = { latitude: 9.5092, longitude: -13.7122 };

export default function ConsultationScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const t = useCopy();
  const locale = useLocaleTag();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session } = useSession();

  const [consultation, setConsultation] = useState<ConsultationView | null>(null);
  const [pharmacies, setPharmacies] = useState<PharmacySummary[]>([]);
  const [pharmacyId, setPharmacyId] = useState<string>();
  // Pre-filled with the delivery address from the patient's profile, as the
  // checkout does; they can still edit it for this one delivery.
  const [address, setAddress] = useState(session?.profile?.addressDescription ?? '');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (!id) return;
    const load = () => patientApi.getConsultation(id).then(setConsultation);
    load();
    return subscribeToMockChanges(load);
  }, [id]);

  useEffect(() => {
    patientApi.listNearbyPharmacies(APPROXIMATE_POSITION).then((result) => {
      setPharmacies(result);
      setPharmacyId((current) => current ?? result[0]?.id);
    });
  }, []);

  if (!consultation) {
    return (
      <ThemedView style={styles.centre}>
        <ThemedText type="small" themeColor="textSecondary">
          {t.common.loading}
        </ThemedText>
      </ThemedView>
    );
  }

  const prescription = consultation.prescription;
  const alreadySent = !!prescription?.sentToPharmacy;
  const urgent = consultation.status === ConsultationStatus.ORIENTEE_URGENCE;

  async function sendToPharmacy() {
    if (!id || !pharmacyId || address.trim().length === 0 || sending) return;
    setSending(true);
    try {
      const order = await patientApi.orderFromPrescription(id, pharmacyId, {
        description: address.trim(),
        pin: APPROXIMATE_POSITION,
      });
      router.replace({ pathname: '/order/[id]', params: { id: order.id } });
    } catch {
      setSending(false);
    }
  }

  return (
    <ThemedView style={styles.container}>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + Spacing.six }]}
        keyboardShouldPersistTaps="handled">
        {/* The badge names the state in two words; the sentence under it says
            what that means for the patient. Both in the pill is what pushed
            the clinic's name onto three lines. */}
        <View style={styles.header}>
          <View style={styles.row}>
            <ThemedText type="smallBold" style={styles.grow}>
              {consultation.clinicName}
            </ThemedText>
            <Pill
              label={t.common.consultationBadge[consultation.status]}
              fg={
                urgent ? 'negative' : isAwaitingReply(consultation.status) ? 'pending' : 'positive'
              }
              bg={
                urgent
                  ? 'negativeSurface'
                  : isAwaitingReply(consultation.status)
                    ? 'pendingSurface'
                    : 'positiveSurface'
              }
            />
          </View>
          <ThemedText type="small" themeColor="textSecondary">
            {t.common.consultationStatus[consultation.status]}
          </ThemedText>
        </View>

        <Card>
          <ThemedText type="smallBold">{t.consultations.detail.yourRequest}</ThemedText>
          <ThemedText type="small">{consultation.description}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {t.consultations.detail.since(
              consultation.durationDays,
              t.common.severity[consultation.severity].toLowerCase(),
            )}
            {consultation.temperatureC
              ? t.consultations.detail.temperature(consultation.temperatureC.toFixed(1))
              : ''}
          </ThemedText>
        </Card>

        {isAwaitingReply(consultation.status) && (
          <Card>
            <ThemedText type="smallBold">{t.consultations.detail.waitingTitle}</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {consultation.status === ConsultationStatus.EN_EXAMEN
                ? t.consultations.detail.waitingOpened
                : t.consultations.detail.waitingQueued}
            </ThemedText>
          </Card>
        )}

        {consultation.reply && (
          <Card
            style={urgent ? { backgroundColor: theme.negativeSurface } : undefined}>
            <ThemedText type="smallBold" themeColor={urgent ? 'negative' : 'text'}>
              {urgent
                ? t.consultations.detail.urgentTitle
                : t.consultations.detail.replyFrom(consultation.reply.author)}
            </ThemedText>
            <ThemedText type="small" themeColor={urgent ? 'negative' : 'text'}>
              {consultation.reply.body}
            </ThemedText>
            {!urgent ? (
              <ThemedText type="small" themeColor="textSecondary">
                {consultation.reply.author} ·{' '}
                {consultation.reply.sentAt.toLocaleDateString(locale)}
              </ThemedText>
            ) : null}
          </Card>
        )}

        {prescription && (
          <>
            <ThemedText type="smallBold">{t.consultations.detail.yourPrescription}</ThemedText>
            <Card>
              <ThemedText type="smallBold">
                {prescription.diagnosis ?? t.consultations.detail.prescriptionFallback}
              </ThemedText>
              {prescription.lines.map((line) => (
                <View key={line.id} style={styles.line}>
                  <ThemedText type="small">{line.label}</ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    {t.consultations.detail.posology(line.posology, line.durationDays)}
                  </ThemedText>
                </View>
              ))}
              <ThemedText type="small" themeColor="textSecondary">
                {t.consultations.detail.validUntil(
                  prescription.prescriberName,
                  prescription.expiresAt.toLocaleDateString(locale),
                )}
              </ThemedText>
            </Card>

            {alreadySent ? (
              <Card>
                <ThemedText type="smallBold" themeColor="positive">
                  {t.consultations.detail.sentTo(
                    prescription.sentToPharmacy?.pharmacyName ?? '',
                  )}
                </ThemedText>
                <PrimaryButton
                  label={t.consultations.detail.seeOrder}
                  onPress={() =>
                    router.push({
                      pathname: '/order/[id]',
                      params: { id: prescription.sentToPharmacy?.orderId ?? '' },
                    })
                  }
                />
              </Card>
            ) : (
              <>
                <ThemedText type="smallBold">{t.consultations.detail.sendToPharmacy}</ThemedText>
                <View style={styles.list}>
                  {pharmacies.map((pharmacy) => {
                    const selected = pharmacy.id === pharmacyId;
                    return (
                      <Pressable
                        key={pharmacy.id}
                        accessibilityRole="radio"
                        accessibilityState={{ selected }}
                        onPress={() => setPharmacyId(pharmacy.id)}>
                        <Card
                          style={[
                            selected && { backgroundColor: theme.backgroundSelected },
                            selected && { borderColor: theme.brand, borderWidth: 2 },
                          ]}>
                          <ThemedText type="smallBold">{pharmacy.name}</ThemedText>
                          <ThemedText type="small" themeColor="textSecondary">
                            {pharmacy.addressDescription}
                          </ThemedText>
                        </Card>
                      </Pressable>
                    );
                  })}
                </View>

                <Card>
                  <TextInput
                    value={address}
                    onChangeText={setAddress}
                    placeholder={t.consultations.detail.addressPlaceholder}
                    placeholderTextColor={theme.textSecondary}
                    multiline
                    style={[styles.input, { color: theme.text, borderColor: theme.border }]}
                  />
                </Card>

                {/* No photograph step: this ordonnance was issued
                    electronically, so the pharmacy receives its lines rather
                    than an image of a document the patient never held. */}
                <PrimaryButton
                  label={sending ? t.consultations.detail.sending : t.consultations.detail.submit}
                  onPress={sendToPharmacy}
                  disabled={!pharmacyId || address.trim().length === 0 || sending}
                />
              </>
            )}
          </>
        )}
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centre: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: {
    padding: Spacing.three,
    gap: Spacing.three,
    maxWidth: MaxContentWidth,
    width: '100%',
    alignSelf: 'center',
  },
  header: { gap: Spacing.one },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  grow: { flex: 1 },
  list: { gap: Spacing.two },
  line: { gap: 2 },
  input: {
    minHeight: 48,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: Spacing.two,
    padding: Spacing.two,
    textAlignVertical: 'top',
  },
});
