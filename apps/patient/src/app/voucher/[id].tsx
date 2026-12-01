import { useLocalSearchParams, useRouter } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getVoucher, networkEstablishments } from '@/api/data';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Card, PrimaryButton } from '@/components/ui/card';
import { VoucherStatus } from '@/components/voucher-status';
import { ContainerMargin, MaxContentWidth, Spacing } from '@/constants/theme';
import { useCopy } from '@/hooks/use-copy';
import { useMember } from '@/hooks/use-member';
import { useVouchers } from '@/hooks/use-vouchers';
import { establishmentOf, formatVoucherDate, formatVoucherTime } from '@/lib/voucher';
import { goBackOr } from '@doctoli/domain/navigation';
import { formatGnf } from '@doctoli/domain/money';

const TABULAR = { fontVariant: ['tabular-nums' as const] };

export default function VoucherScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const t = useCopy();
  const { id } = useLocalSearchParams<{ id: string }>();
  useVouchers(); // re-render when the store re-seeds
  const member = useMember();
  const voucher = id ? getVoucher(id) : undefined;
  const d = t.consultations.vouchers.detail;

  if (!voucher) {
    return (
      <ThemedView style={styles.centre}>
        <ThemedText type="subtitle">{d.notFound}</ThemedText>
        <PrimaryButton label={d.back} onPress={() => goBackOr(router, '/(tabs)/consultations')} />
      </ThemedView>
    );
  }

  const establishment = establishmentOf(voucher, networkEstablishments());
  const beneficiary = member?.beneficiaries.find((b) => b.id === voucher.beneficiaryId);

  return (
    <ThemedView style={styles.container}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + Spacing.four }]}>
        <Card>
          <VoucherStatus status={voucher.status} />
          <Fact
            label={d.establishment}
            value={
              establishment
                ? `${establishment.name} · ${establishment.commune}`
                : voucher.establishmentId
            }
          />
          <Fact label={d.act} value={voucher.act} />
          <Fact
            label={d.date}
            value={d.at(formatVoucherDate(voucher.issuedAt), formatVoucherTime(voucher.issuedAt))}
            tabular
          />
          {beneficiary ? (
            <Fact
              label={d.beneficiary}
              value={`${beneficiary.fullName} · ${t.home.relation[beneficiary.relation]}`}
            />
          ) : null}
        </Card>

        <Card>
          <Row label={d.tariff} value={formatGnf(voucher.tariff)} />
          <Row label={d.insurerShare} value={formatGnf(voucher.insurerShare)} />
          <Card tone="flat">
            <View style={styles.row}>
              <ThemedText type="subtitle" style={styles.grow}>
                {d.youPay}
              </ThemedText>
              <ThemedText type="subtitle" style={TABULAR}>
                {formatGnf(voucher.patientShare)}
              </ThemedText>
            </View>
            <ThemedText type="small" themeColor="textSecondary">
              {d.youPayHint}
            </ThemedText>
          </Card>
        </Card>

        <Fact label={d.number} value={voucher.id} tabular />
      </ScrollView>
    </ThemedView>
  );
}

function Fact({ label, value, tabular }: { label: string; value: string; tabular?: boolean }) {
  return (
    <View style={styles.fact}>
      <ThemedText type="small" themeColor="textSecondary">
        {label}
      </ThemedText>
      <ThemedText type="smallBold" style={tabular ? TABULAR : undefined}>
        {value}
      </ThemedText>
    </View>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <ThemedText type="default" style={styles.grow}>
        {label}
      </ThemedText>
      <ThemedText type="default" style={TABULAR}>
        {value}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centre: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.three,
    padding: Spacing.four,
  },
  content: {
    paddingHorizontal: ContainerMargin,
    paddingVertical: Spacing.three,
    gap: Spacing.three,
    maxWidth: MaxContentWidth,
    width: '100%',
    alignSelf: 'center',
  },
  fact: { gap: Spacing.one },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  grow: { flex: 1 },
});
