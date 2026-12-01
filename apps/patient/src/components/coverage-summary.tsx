import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Card } from '@/components/ui/card';
import { Radius, Spacing } from '@/constants/theme';
import { useCopy } from '@/hooks/use-copy';
import { useTheme } from '@/hooks/use-theme';
import { ceilingUsedPercent, formatBpsPercent } from '@/lib/percent';
import { remainingCeiling, type InsuredMember } from '@doctoli/domain/coverage';
import { formatGnf } from '@doctoli/domain/money';

const TABULAR = { fontVariant: ['tabular-nums' as const] };

/** dd/mm/yyyy, whatever the app language: this is a contractual date. */
function formatDate(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(d.getUTCDate())}/${p(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}`;
}

export function CoverageSummary({ member }: { member: InsuredMember }) {
  const t = useCopy();
  const theme = useTheme();
  const used = ceilingUsedPercent(member.consumed, member.annualCeiling);

  return (
    <Card style={styles.card}>
      <ThemedText type="headline">{t.home.coverage.title}</ThemedText>

      <View style={styles.facts}>
        <Fact label={t.home.coverage.insurer} value={member.insurerName} />
        {member.companyName ? <Fact label={t.home.coverage.company} value={member.companyName} /> : null}
        <Fact label={t.home.coverage.policy} value={member.policyNumber} tabular />
        <Fact label={t.home.coverage.validUntil} value={formatDate(member.validUntil)} tabular />
      </View>

      <View style={styles.ceiling}>
        <ThemedText type="smallBold" style={TABULAR}>
          {t.home.coverage.ceiling(formatGnf(remainingCeiling(member)), formatGnf(member.annualCeiling))}
        </ThemedText>
        <View
          accessible
          accessibilityRole="progressbar"
          accessibilityValue={{ min: 0, max: 100, now: used }}
          accessibilityLabel={t.home.coverage.used(used)}
          style={[styles.track, { backgroundColor: theme.backgroundSelected }]}>
          <View style={[styles.fill, { width: `${used}%`, backgroundColor: theme.brand }]} />
        </View>
        <ThemedText type="small" themeColor="textSecondary" style={TABULAR}>
          {t.home.coverage.used(used)}
        </ThemedText>
      </View>

      <View style={styles.list}>
        <ThemedText type="label" themeColor="textSecondary">
          {t.home.coverage.beneficiaries}
        </ThemedText>
        {member.beneficiaries.map((b) => (
          <View key={b.id} style={styles.row}>
            <View style={styles.rowText}>
              <ThemedText type="default">{b.fullName}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {t.home.relation[b.relation]}
              </ThemedText>
            </View>
            <ThemedText
              type="smallBold"
              style={TABULAR}
              accessibilityLabel={`${formatBpsPercent(b.coverageRateBps)}, ${t.home.coverage.rate}`}>
              {formatBpsPercent(b.coverageRateBps)}
            </ThemedText>
          </View>
        ))}
      </View>
    </Card>
  );
}

function Fact({ label, value, tabular }: { label: string; value: string; tabular?: boolean }) {
  return (
    <View style={styles.row}>
      <ThemedText type="small" themeColor="textSecondary">
        {label}
      </ThemedText>
      <ThemedText type="smallBold" style={tabular ? TABULAR : undefined}>
        {value}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { padding: Spacing.four, gap: Spacing.four, borderRadius: Radius.xl },
  facts: { gap: Spacing.two },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: Spacing.three },
  rowText: { flex: 1 },
  ceiling: { gap: Spacing.two },
  track: { height: 10, borderRadius: Radius.full, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: Radius.full },
  list: { gap: Spacing.two },
});
