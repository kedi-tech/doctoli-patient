import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { patientApi, subscribeToMockChanges } from '@/api/client';
import { Pill } from '@/components/status-pill';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Card, PrimaryButton } from '@/components/ui/card';
import { BottomTabInset, ContainerMargin, MaxContentWidth, Spacing } from '@/constants/theme';
import {
  ConsultationStatus,
  isAwaitingReply,
  type ConsultationView,
} from '@doctoli/domain/consultation';
import type { ThemeColor } from '@/constants/theme';
import { VoucherStatus } from '@/components/voucher-status';
import { useCopy } from '@/hooks/use-copy';
import { useVouchers } from '@/hooks/use-vouchers';
import { networkEstablishments } from '@/api/data';
import { voucherRow } from '@/lib/voucher';

const TABULAR = { fontVariant: ['tabular-nums' as const] };

function tone(status: ConsultationStatus): { fg: ThemeColor; bg: ThemeColor } {
  if (status === ConsultationStatus.ORIENTEE_URGENCE) {
    return { fg: 'negative', bg: 'negativeSurface' };
  }
  if (isAwaitingReply(status)) return { fg: 'pending', bg: 'pendingSurface' };
  return { fg: 'positive', bg: 'positiveSurface' };
}

export default function ConsultationsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const t = useCopy();
  const vouchers = useVouchers();
  const [consultations, setConsultations] = useState<ConsultationView[]>([]);

  useEffect(() => {
    const load = () => patientApi.listConsultations().then(setConsultations);
    load();
    return subscribeToMockChanges(load);
  }, []);

  return (
    <ThemedView style={styles.container}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: insets.top + Spacing.three,
            paddingBottom: insets.bottom + BottomTabInset + Spacing.four,
          },
        ]}>
        <View style={styles.header}>
          <ThemedText type="display">{t.consultations.list.title}</ThemedText>
          <ThemedText type="default" themeColor="textSecondary">
            {t.consultations.list.subtitle}
          </ThemedText>
        </View>

        <View style={styles.list}>
          <ThemedText type="subtitle">{t.consultations.vouchers.title}</ThemedText>
          {vouchers.length === 0 ? (
            <Card>
              <ThemedText type="small" themeColor="textSecondary">
                {t.consultations.vouchers.empty}
              </ThemedText>
            </Card>
          ) : (
            vouchers.map((voucher) => {
              const row = voucherRow(voucher, networkEstablishments());
              return (
                <Pressable
                  key={voucher.id}
                  accessibilityRole="button"
                  onPress={() =>
                    router.push({ pathname: '/voucher/[id]', params: { id: voucher.id } })
                  }>
                  <Card>
                    <View style={styles.row}>
                      <ThemedText type="smallBold" style={styles.grow}>
                        {row.establishment}
                      </ThemedText>
                      <ThemedText type="small" themeColor="textSecondary" style={TABULAR}>
                        {row.date}
                      </ThemedText>
                    </View>
                    <ThemedText type="small">{row.act}</ThemedText>
                    <ThemedText type="smallBold" style={TABULAR}>
                      {t.consultations.vouchers.youPay(row.patientShare)}
                    </ThemedText>
                    <VoucherStatus status={voucher.status} />
                  </Card>
                </Pressable>
              );
            })
          )}
        </View>

        <ThemedText type="subtitle">{t.consultations.list.title}</ThemedText>
        <PrimaryButton
          label={t.consultations.list.start}
          onPress={() => router.push('/consultation/new')}
        />

        {consultations.length === 0 ? (
          <Card>
            <ThemedText type="smallBold">{t.consultations.list.emptyTitle}</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {t.consultations.list.emptyBody}
            </ThemedText>
          </Card>
        ) : (
          <View style={styles.list}>
            {consultations.map((consultation) => {
              const colors = tone(consultation.status);
              return (
                <Pressable
                  key={consultation.id}
                  accessibilityRole="button"
                  onPress={() =>
                    router.push({
                      pathname: '/consultation/[id]',
                      params: { id: consultation.id },
                    })
                  }>
                  <Card>
                    <View style={styles.row}>
                      <ThemedText type="subtitle" style={styles.grow}>
                        {consultation.clinicName}
                      </ThemedText>
                      <Pill
                        label={t.common.consultationBadge[consultation.status]}
                        fg={colors.fg}
                        bg={colors.bg}
                      />
                    </View>
                    <ThemedText type="small" numberOfLines={2}>
                      {consultation.description}
                    </ThemedText>
                    {consultation.prescription ? (
                      <ThemedText type="small" themeColor="positive">
                        {t.consultations.list.prescriptionIssued(
                          consultation.prescription.lines.length,
                        )}
                      </ThemedText>
                    ) : null}
                  </Card>
                </Pressable>
              );
            })}
          </View>
        )}
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: {
    paddingHorizontal: ContainerMargin,
    paddingVertical: Spacing.three,
    gap: Spacing.four,
    maxWidth: MaxContentWidth,
    width: '100%',
    alignSelf: 'center',
  },
  header: { gap: Spacing.two },
  list: { gap: Spacing.three },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  grow: { flex: 1 },
});
