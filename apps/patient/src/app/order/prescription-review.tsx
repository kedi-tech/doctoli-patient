import { useRouter } from 'expo-router';
import { useState, useSyncExternalStore } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { catalogue } from '@/api/data';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Card, PrimaryButton, SecondaryButton } from '@/components/ui/card';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useCopy } from '@/hooks/use-copy';
import { useTheme } from '@/hooks/use-theme';
import { confirmReview, getFlow, subscribeFlow } from '@/lib/prescription-flow';
import {
  formatIsoDay,
  isReviewComplete,
  parseIsoDay,
  type ReviewedLine,
} from '@/lib/prescription-review';
import { goBackOr } from '@doctoli/domain/navigation';

/**
 * The patient's chance to correct what was read. Everything is editable;
 * Confirm stays disabled until every line is matched to the catalogue.
 */
export default function PrescriptionReviewScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const t = useCopy();
  const flow = useSyncExternalStore(subscribeFlow, getFlow);
  const initial = flow.draft;

  const [doctor, setDoctor] = useState(initial?.prescriberName ?? '');
  const [dateText, setDateText] = useState(initial ? formatIsoDay(initial.issuedAt) : '');
  const [lines, setLines] = useState<ReviewedLine[]>(initial?.lines ?? []);
  const [pickingKey, setPickingKey] = useState<string>();

  if (!initial) {
    // Opened without a reading (deep link, restart): nothing to review.
    return (
      <ThemedView style={styles.container}>
        <ScrollView contentContainerStyle={styles.content}>
          <SecondaryButton label={t.orders.prescription.retake} onPress={() => goBackOr(router, '/order/new')} />
        </ScrollView>
      </ThemedView>
    );
  }

  const date = parseIsoDay(dateText);
  const update = (key: string, patch: Partial<ReviewedLine>) =>
    setLines((current) => current.map((l) => (l.key === key ? { ...l, ...patch } : l)));
  const complete = isReviewComplete(lines) && !!date && doctor.trim().length > 0;

  const confirm = () => {
    if (!complete || !date) return;
    confirmReview({
      prescriberName: doctor.trim(),
      // A renamed doctor no longer matches the establishment the AI read.
      prescriberEstablishmentId:
        doctor.trim() === initial.prescriberName ? initial.prescriberEstablishmentId : undefined,
      issuedAt: date,
      lines,
    });
    goBackOr(router, '/order/new');
  };

  const input = [styles.input, { color: theme.text, borderColor: theme.border }];

  return (
    <ThemedView style={styles.container}>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + Spacing.six }]}>
        <ThemedText type="small" themeColor="textSecondary">
          {t.orders.prescription.reviewIntro}
        </ThemedText>

        <Card>
          <ThemedText type="smallBold">{t.orders.prescription.doctor}</ThemedText>
          <TextInput
            value={doctor}
            onChangeText={setDoctor}
            accessibilityLabel={t.orders.prescription.doctor}
            placeholderTextColor={theme.textSecondary}
            style={input}
          />
          <ThemedText type="smallBold">{t.orders.prescription.date}</ThemedText>
          <TextInput
            value={dateText}
            onChangeText={setDateText}
            accessibilityLabel={t.orders.prescription.date}
            placeholderTextColor={theme.textSecondary}
            autoCapitalize="none"
            style={input}
          />
          {!date ? (
            <ThemedText type="small" themeColor="negative">
              {t.orders.prescription.dateInvalid}
            </ThemedText>
          ) : null}
        </Card>

        <ThemedText type="smallBold">{t.orders.prescription.lines}</ThemedText>
        {lines.map((line) => {
          const matched = catalogue().find((c) => c.id === line.catalogueItemId);
          const picking = pickingKey === line.key;
          return (
            <Card key={line.key}>
              {line.lowConfidence ? (
                <View
                  accessible
                  accessibilityLabel={t.orders.prescription.toCheck}
                  style={[styles.badge, { backgroundColor: theme.pendingSurface }]}>
                  <ThemedText type="smallBold" themeColor="pending">
                    ⚠ {t.orders.prescription.toCheck}
                  </ThemedText>
                </View>
              ) : null}
              <TextInput
                value={line.text}
                onChangeText={(text) => update(line.key, { text })}
                accessibilityLabel={t.orders.prescription.lineText}
                placeholderTextColor={theme.textSecondary}
                style={input}
              />
              <TextInput
                value={line.dosage}
                onChangeText={(dosage) => update(line.key, { dosage })}
                accessibilityLabel={t.orders.prescription.lineDosage}
                placeholderTextColor={theme.textSecondary}
                style={input}
              />

              {matched ? (
                <ThemedText type="small" themeColor="positive">
                  ✓ {t.orders.prescription.matchedWith(matched.label)}
                </ThemedText>
              ) : (
                <ThemedText type="small" themeColor="negative">
                  ✕ {t.orders.prescription.unmatched}
                </ThemedText>
              )}

              <View style={styles.actions}>
                <SecondaryButton
                  label={matched ? t.orders.prescription.changeCatalogue : t.orders.prescription.pickCatalogue}
                  onPress={() => setPickingKey(picking ? undefined : line.key)}
                />
                <SecondaryButton
                  label={t.orders.prescription.removeLine}
                  onPress={() => setLines((current) => current.filter((l) => l.key !== line.key))}
                />
              </View>

              {picking ? (
                <View style={styles.picker}>
                  {catalogue().map((item) => {
                    const on = item.id === line.catalogueItemId;
                    return (
                      <Pressable
                        key={item.id}
                        accessibilityRole="radio"
                        accessibilityState={{ selected: on }}
                        onPress={() => {
                          update(line.key, { catalogueItemId: item.id });
                          setPickingKey(undefined);
                        }}
                        style={[
                          styles.option,
                          {
                            borderColor: on ? theme.brand : theme.border,
                            backgroundColor: on ? theme.brandSurface : 'transparent',
                          },
                        ]}>
                        <ThemedText type={on ? 'smallBold' : 'small'}>{item.label}</ThemedText>
                      </Pressable>
                    );
                  })}
                </View>
              ) : null}
            </Card>
          );
        })}

        {!isReviewComplete(lines) ? (
          <ThemedText type="small" themeColor="textSecondary">
            {t.orders.prescription.confirmBlocked}
          </ThemedText>
        ) : null}

        <PrimaryButton label={t.orders.prescription.confirm} onPress={confirm} disabled={!complete} />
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
  input: {
    minHeight: 48,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: Spacing.two,
    padding: Spacing.two,
  },
  badge: {
    alignSelf: 'flex-start',
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.one,
  },
  actions: { gap: Spacing.two },
  picker: { gap: Spacing.two },
  option: {
    minHeight: 48,
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
});
