import { CameraView, useCameraPermissions } from 'expo-camera';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { patientApi } from '@/api/client';
import { networkEstablishments } from '@/api/data';
import { getSeenFingerprints } from '@/api/mock/store';
import { prescriptionReader } from '@/api/readers';
import { PreAuthorisationTable } from '@/components/pre-authorisation-table';
import { getFlow, resetFlow, startReview, subscribeFlow } from '@/lib/prescription-flow';
import { resetOrderFlow, startOrderFlow } from '@/lib/order-flow';
import {
  fromReading,
  partnerIdsFor,
  prescribingClinicFrom,
  runChecks,
} from '@/lib/prescription-review';
import { useMember } from '@/hooks/use-member';
import { rightsAt } from '@doctoli/domain/coverage';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Card, PrimaryButton, SecondaryButton } from '@/components/ui/card';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { OrderKind, requiresClinic, type PrescribingClinic } from '@doctoli/domain/dto';
import { useCopy } from '@/hooks/use-copy';
import { useTheme } from '@/hooks/use-theme';
import { goBackOr } from '@doctoli/domain/navigation';

/** A prescription rarely needs more than a few frames, and each one costs upload. */
const MAX_PHOTOS = 3;

function PermissionGate({ onGrant }: { onGrant: () => void }) {
  const t = useCopy();

  return (
    <Card>
      <ThemedText type="smallBold">{t.orders.new.cameraTitle}</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {t.orders.new.cameraBody}
      </ThemedText>
      <PrimaryButton label={t.orders.new.cameraGrant} onPress={onGrant} />
    </Card>
  );
}

function PrescriptionCapture({
  photos,
  onCapture,
  onRemove,
}: {
  photos: string[];
  onCapture: (uri: string) => void;
  onRemove: (uri: string) => void;
}) {
  const theme = useTheme();
  const t = useCopy();
  const camera = useRef<CameraView>(null);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);

  const take = useCallback(async () => {
    if (!ready || busy) return;
    setBusy(true);
    try {
      const photo = await camera.current?.takePictureAsync();
      if (photo?.uri) onCapture(photo.uri);
    } finally {
      setBusy(false);
    }
  }, [ready, busy, onCapture]);

  return (
    <View style={styles.captureBlock}>
      <View style={[styles.viewfinder, { borderColor: theme.border }]}>
        <CameraView
          ref={camera}
          style={StyleSheet.absoluteFill}
          facing="back"
          onCameraReady={() => setReady(true)}
        />
        {/* A frame guide: an ordonnance photographed at an angle is the single
            most common reason a pharmacist has to ask for a retake. */}
        <View pointerEvents="none" style={[styles.frameGuide, { borderColor: theme.onBrand }]} />
      </View>

      <PrimaryButton
        label={photos.length === 0 ? t.orders.new.capture : t.orders.new.captureMore}
        onPress={take}
        disabled={!ready || busy || photos.length >= MAX_PHOTOS}
      />

      {photos.length >= MAX_PHOTOS && (
        <ThemedText type="small" themeColor="textSecondary">
          {t.orders.new.maxPhotos(MAX_PHOTOS)}
        </ThemedText>
      )}

      {photos.length > 0 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.thumbs}>
          {photos.map((uri) => (
            <Pressable
              key={uri}
              accessibilityRole="button"
              accessibilityLabel={t.orders.new.removePhoto}
              onPress={() => onRemove(uri)}>
              <Image source={{ uri }} style={styles.thumb} contentFit="cover" />
              <View style={[styles.thumbRemove, { backgroundColor: theme.negative }]}>
                <ThemedText type="smallBold" themeColor="background">
                  ×
                </ThemedText>
              </View>
            </Pressable>
          ))}
        </ScrollView>
      )}
    </View>
  );
}


/**
 * Which clinic wrote the prescription.
 *
 * The free-text row is not a fallback for laziness — plenty of legitimate
 * prescriptions in Conakry come from a cabinet with no platform account, and
 * an insured patient holding one of those must still be able to submit. The
 * pharmacy sees the typed name and can ask the insurer to accept it.
 */
function ClinicPicker({
  clinics,
  selectedId,
  onSelect,
  freeText,
  onFreeTextChange,
  required,
}: {
  clinics: PrescribingClinic[];
  selectedId?: string;
  onSelect: (id: string | undefined) => void;
  freeText: string;
  onFreeTextChange: (value: string) => void;
  required: boolean;
}) {
  const theme = useTheme();
  const t = useCopy();

  return (
    <View style={styles.pharmacyList}>
      {clinics.map((clinic) => {
        const selected = clinic.id === selectedId;
        return (
          <Pressable
            key={clinic.id}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            onPress={() => {
              onSelect(clinic.id);
              onFreeTextChange('');
            }}>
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

      <Card>
        <TextInput
          value={freeText}
          onChangeText={(value) => {
            onFreeTextChange(value);
            if (value.trim()) onSelect(undefined);
          }}
          placeholder={t.orders.new.clinicOtherPlaceholder}
          placeholderTextColor={theme.textSecondary}
          style={[styles.input, { color: theme.text, borderColor: theme.border }]}
        />
        <ThemedText type="small" themeColor="textSecondary">
          {required ? t.orders.new.clinicRequired : t.orders.new.clinicOptional}
        </ThemedText>
      </Card>
    </View>
  );
}

export default function NewOrderScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const t = useCopy();

  const [permission, requestPermission] = useCameraPermissions();
  const [photos, setPhotos] = useState<string[]>([]);
  const [clinics, setClinics] = useState<PrescribingClinic[]>([]);
  const [clinicId, setClinicId] = useState<string>();
  const [clinicFreeText, setClinicFreeText] = useState('');

  const member = useMember();
  const flow = useSyncExternalStore(subscribeFlow, getFlow);
  const confirmedDraft = flow.confirmed ? flow.draft : null;
  const [reading, setReading] = useState<'idle' | 'reading' | 'error'>('idle');
  const [proceededFor, setProceededFor] = useState<unknown>(null);
  const [beneficiaryId, setBeneficiaryId] = useState<string>();
  const readAbort = useRef<AbortController>(null);

  // A fresh screen starts a fresh prescription; leaving cancels a read.
  useEffect(() => {
    resetFlow();
    resetOrderFlow();
    return () => {
      readAbort.current?.abort();
      resetFlow();
      resetOrderFlow();
    };
  }, []);

  // "Continue" is tied to the confirmed draft, so editing it invalidates it.
  const proceeded = !!confirmedDraft && proceededFor === confirmedDraft;

  const insured = !!member && rightsAt(member, new Date()) === 'verifie';
  // Whose prescription it is: the beneficiary picked in the pre-authorisation
  // table (the titulaire until then). The duplicate check and the order agree on it.
  const forBeneficiary = insured ? (beneficiaryId ?? member?.beneficiaries[0]?.id) : undefined;
  const issues = useMemo(
    () =>
      confirmedDraft
        ? runChecks(confirmedDraft, {
            now: new Date(),
            partnerIds: member ? partnerIdsFor(member.insurerId, networkEstablishments()) : new Set<string>(),
            seen: getSeenFingerprints(),
            insured,
            beneficiaryId: forBeneficiary,
          })
        : [],
    [confirmedDraft, member, insured, forBeneficiary],
  );
  const expired = issues.includes('expiree');
  const warnings = issues.filter((i) => i !== 'expiree');
  // Uninsured patients have no pre-authorisation step: straight to the pharmacy.
  const showRest = !!confirmedDraft && !expired && (!insured || proceeded);

  const readPrescription = useCallback(async () => {
    if (photos.length === 0 || reading === 'reading') return;
    readAbort.current?.abort();
    const controller = new AbortController();
    readAbort.current = controller;
    setReading('reading');
    try {
      const result = await prescriptionReader.read(photos[0], controller.signal);
      startReview(fromReading(result));
      setReading('idle');
      router.push('/order/prescription-review');
    } catch (e) {
      if ((e as Error).name !== 'AbortError') setReading('error');
    }
  }, [photos, reading, router]);

  const onPhotosChanged = useCallback(() => {
    // A different photo set means the earlier reading no longer applies,
    // including a read still in flight.
    readAbort.current?.abort();
    resetFlow();
    setReading('idle');
  }, []);

  useEffect(() => {
    let cancelled = false;
    patientApi.listClinics().then((result) => {
      if (!cancelled) setClinics(result);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  /**
   * An insurer reimburses against a prescription from an establishment it
   * recognises, so naming the clinic is mandatory once coverage is claimed and
   * optional otherwise. The rule is `requiresClinic`, not a hand-written
   * condition, so this screen and the pharmacy agree on it.
   */
  // Same notion of "insured" as the pre-authorisation: verified rights.
  const coverageRateBps = insured ? (member?.beneficiaries[0]?.coverageRateBps ?? 0) : 0;
  const clinicRequired = requiresClinic(OrderKind.ORDONNANCE, coverageRateBps);
  // The establishment that was network-checked is the one asked to attest.
  const readClinic = useMemo(
    () => (confirmedDraft ? prescribingClinicFrom(confirmedDraft, networkEstablishments()) : undefined),
    [confirmedDraft],
  );
  const clinicNamed = !!readClinic || !!clinicId || clinicFreeText.trim().length > 2;

  const canContinue =
    photos.length > 0 && !!confirmedDraft && !expired && (!clinicRequired || clinicNamed);

  /**
   * Hands what this screen gathered to the pharmacy and checkout screens. The
   * order is submitted from checkout, once the pharmacy, pickup or delivery
   * and the payment method are chosen.
   */
  const continueToPharmacy = useCallback(() => {
    if (!canContinue) return;
    const chosenClinic = clinics.find((clinic) => clinic.id === clinicId);
    const prescriber = {
      prescriberName: confirmedDraft?.prescriberName,
      prescribedOn: confirmedDraft?.issuedAt,
    };
    startOrderFlow({
      photos,
      beneficiaryId: forBeneficiary,
      prescribingClinic: readClinic
        ? readClinic
        : chosenClinic
          ? { ...chosenClinic, ...prescriber }
          : clinicFreeText.trim()
            ? { id: 'cl-autre', name: clinicFreeText.trim(), freeTextName: clinicFreeText.trim(), ...prescriber }
            : undefined,
    });
    router.push('/order/pharmacy');
  }, [canContinue, clinics, clinicId, clinicFreeText, confirmedDraft, readClinic, photos, forBeneficiary, router]);

  return (
    <ThemedView style={styles.container}>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + Spacing.six }]}
        keyboardShouldPersistTaps="handled">
        <ThemedText type="smallBold">{t.orders.new.stepPrescription}</ThemedText>
        {!permission?.granted ? (
          <PermissionGate onGrant={requestPermission} />
        ) : (
          <PrescriptionCapture
            photos={photos}
            onCapture={(uri) => {
              setPhotos((current) => [...current, uri]);
              onPhotosChanged();
            }}
            onRemove={(uri) => {
              setPhotos((current) => current.filter((p) => p !== uri));
              onPhotosChanged();
            }}
          />
        )}

        {photos.length > 0 && !confirmedDraft ? (
          <>
            <PrimaryButton
              label={reading === 'reading' ? t.orders.prescription.reading : t.orders.prescription.read}
              onPress={readPrescription}
              disabled={reading === 'reading'}
            />
            {reading === 'error' ? (
              <ThemedText type="small" themeColor="negative">
                {t.orders.prescription.readFailed}
              </ThemedText>
            ) : null}
          </>
        ) : null}

        {confirmedDraft ? (
          <>
            <ThemedText type="smallBold">{t.orders.prescription.checksTitle}</ThemedText>
            <Card>
              {issues.length === 0 ? (
                <ThemedText type="small" themeColor="positive">
                  ✓ {t.orders.prescription.checksOk}
                </ThemedText>
              ) : null}
              {expired ? (
                <ThemedText type="small" themeColor="negative" accessibilityRole="alert">
                  ✕ {t.orders.prescription.expired(t.orders.prescription.issues.expiree)}
                </ThemedText>
              ) : null}
              {warnings.map((issue) => (
                <ThemedText key={issue} type="small" themeColor="pending">
                  ! {t.orders.prescription.issues[issue]}. {t.orders.prescription.insurerWillReview}
                </ThemedText>
              ))}
              <SecondaryButton
                label={t.orders.prescription.editPrescription}
                onPress={() => router.push('/order/prescription-review')}
              />
            </Card>

            {insured && member && !expired ? (
              <>
                <PreAuthorisationTable
                  member={member}
                  lines={confirmedDraft.lines}
                  onBeneficiaryChange={setBeneficiaryId}
                />
                {!proceeded ? (
                  <PrimaryButton
                    label={t.orders.preAuth.continue}
                    onPress={() => setProceededFor(confirmedDraft)}
                  />
                ) : null}
              </>
            ) : null}
          </>
        ) : null}

        {showRest ? (
          <>

        <ThemedText type="smallBold">{t.orders.new.stepClinic}</ThemedText>
        {readClinic ? (
          <Card>
            <ThemedText type="smallBold">
              {t.orders.prescription.prescribingEstablishment(readClinic.name)}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {t.orders.prescription.prescribingDoctor(readClinic.prescriberName ?? '')}
            </ThemedText>
          </Card>
        ) : (
          <ClinicPicker
            clinics={clinics}
            selectedId={clinicId}
            onSelect={setClinicId}
            freeText={clinicFreeText}
            onFreeTextChange={setClinicFreeText}
            required={clinicRequired}
          />
        )}

        <PrimaryButton
          label={t.orders.new.choosePharmacy}
          onPress={continueToPharmacy}
          disabled={!canContinue}
        />
        {showRest ? <SecondaryButton label={t.orders.new.cancel} onPress={() => goBackOr(router, '/(tabs)')} /> : null}

        <ThemedText type="small" themeColor="textSecondary">
          {t.orders.new.footnote}
        </ThemedText>
          </>
        ) : null}
        {!showRest ? <SecondaryButton label={t.orders.new.cancel} onPress={() => goBackOr(router, '/(tabs)')} /> : null}
      </ScrollView>
    </ThemedView>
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
  captureBlock: { gap: Spacing.two },
  viewfinder: {
    height: 280,
    borderRadius: Spacing.three,
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
  },
  frameGuide: {
    position: 'absolute',
    top: Spacing.four,
    left: Spacing.four,
    right: Spacing.four,
    bottom: Spacing.four,
    borderWidth: 2,
    borderRadius: Spacing.two,
    borderStyle: 'dashed',
    opacity: 0.8,
  },
  thumbs: { gap: Spacing.two },
  thumb: { width: 64, height: 64, borderRadius: Spacing.two },
  thumbRemove: {
    position: 'absolute',
    top: -4,
    right: -4,
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pharmacyList: { gap: Spacing.two },
  input: {
    minHeight: 48,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: Spacing.two,
    padding: Spacing.two,
    textAlignVertical: 'top',
  },
});
