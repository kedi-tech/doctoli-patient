import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { catalogue, formularyFor } from '@/api/data';
import { ThemedText } from '@/components/themed-text';
import { Card } from '@/components/ui/card';
import { Radius, Spacing } from '@/constants/theme';
import { useCopy } from '@/hooks/use-copy';
import { useTheme } from '@/hooks/use-theme';
import { lineAmounts, type ReviewedLine } from '@/lib/prescription-review';
import { remainingCeiling, type InsuredMember } from '@doctoli/domain/coverage';
import { formatGnf } from '@doctoli/domain/money';
import { preAuthorise, type LineDecision } from '@doctoli/domain/pre-authorisation';

const TABULAR = { fontVariant: ['tabular-nums' as const] };

type Status = 'covered' | 'priorAuth' | 'notCovered';

function statusOf(d: LineDecision): Status {
  if (!d.covered) return 'notCovered';
  return d.requiresPriorAuthorisation ? 'priorAuth' : 'covered';
}

const GLYPH: Record<Status, string> = { covered: '✓', priorAuth: '!', notCovered: '✕' };

/**
 * Per medicine: covered or not, and the estimated split. The beneficiary
 * picker sits at the top because the home card's selection is local to it.
 * Status is always icon plus text; colour only reinforces it.
 */
export function PreAuthorisationTable({
  member,
  lines,
  onBeneficiaryChange,
}: {
  member: InsuredMember;
  lines: ReviewedLine[];
  /** Told the selected beneficiary, initially and on every change. */
  onBeneficiaryChange?: (beneficiaryId: string | undefined) => void;
}) {
  const t = useCopy();
  const theme = useTheme();
  const [beneficiaryId, setBeneficiaryId] = useState(member.beneficiaries[0]?.id);
  const beneficiary =
    member.beneficiaries.find((b) => b.id === beneficiaryId) ?? member.beneficiaries[0];

  const result = useMemo(() => {
    if (!beneficiary) return undefined;
    return preAuthorise(
      lineAmounts(lines, catalogue()),
      formularyFor(member.insurerId),
      beneficiary,
      remainingCeiling(member),
    );
  }, [lines, member, beneficiary]);

  const selectedId = beneficiary?.id;
  useEffect(() => {
    onBeneficiaryChange?.(selectedId);
  }, [selectedId, onBeneficiaryChange]);

  if (!beneficiary || !result) return null;

  const tone: Record<Status, { fg: 'positive' | 'pending' | 'negative'; bg: string; label: string }> = {
    covered: { fg: 'positive', bg: theme.positiveSurface, label: t.orders.preAuth.covered },
    priorAuth: { fg: 'pending', bg: theme.pendingSurface, label: t.orders.preAuth.priorAuth },
    notCovered: { fg: 'negative', bg: theme.negativeSurface, label: t.orders.preAuth.notCovered },
  };

  return (
    <Card>
      <ThemedText type="smallBold">{t.orders.preAuth.title}</ThemedText>

      {member.beneficiaries.length > 1 ? (
        <View accessibilityRole="radiogroup" style={styles.switcher}>
          {member.beneficiaries.map((b) => {
            const on = b.id === beneficiary.id;
            return (
              <Pressable
                key={b.id}
                accessibilityRole="radio"
                accessibilityState={{ selected: on }}
                accessibilityLabel={`${t.orders.preAuth.beneficiary} ${b.fullName}`}
                onPress={() => setBeneficiaryId(b.id)}
                style={[
                  styles.segment,
                  {
                    borderColor: on ? theme.brand : theme.border,
                    backgroundColor: on ? theme.brandSurface : 'transparent',
                  },
                ]}>
                <ThemedText type={on ? 'smallBold' : 'small'} themeColor={on ? 'brandDeep' : 'textSecondary'}>
                  {on ? '✓ ' : ''}
                  {t.home.relation[b.relation]}
                </ThemedText>
              </Pressable>
            );
          })}
        </View>
      ) : null}
      <ThemedText type="small" themeColor="textSecondary">
        {t.orders.preAuth.beneficiary} {beneficiary.fullName}
      </ThemedText>

      {result.lines.map((d, index) => {
        const item = catalogue().find((c) => c.id === d.catalogueItemId);
        const status = statusOf(d);
        const s = tone[status];
        return (
          <View key={`${d.catalogueItemId}-${index}`} style={[styles.row, { borderColor: theme.border }]}>
            <ThemedText type="smallBold">{item?.label ?? d.catalogueItemId}</ThemedText>
            <View accessible accessibilityLabel={s.label} style={[styles.badge, { backgroundColor: s.bg }]}>
              <ThemedText type="smallBold" themeColor={s.fg}>
                {GLYPH[status]} {s.label}
              </ThemedText>
            </View>
            <View style={styles.shares}>
              <ThemedText type="small" themeColor="textSecondary" style={TABULAR}>
                {t.orders.preAuth.insurerShare} : {formatGnf(d.insurerShare)}
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary" style={TABULAR}>
                {t.orders.preAuth.patientShare} : {formatGnf(d.patientShare)}
              </ThemedText>
            </View>
          </View>
        );
      })}

      <Card tone="flat">
        <ThemedText type="small" themeColor="insurerShare" style={TABULAR}>
          {t.orders.preAuth.insurerTotal} : {formatGnf(result.insurerTotal)}
        </ThemedText>
        <ThemedText type="bodyLarge" themeColor="patientShare" style={[TABULAR, styles.bold]}>
          {t.orders.preAuth.youPay(formatGnf(result.patientTotal))}
        </ThemedText>
      </Card>

      <ThemedText type="small" themeColor="textSecondary">
        {t.orders.preAuth.footnote}
      </ThemedText>
    </Card>
  );
}

const styles = StyleSheet.create({
  switcher: { flexDirection: 'row', gap: Spacing.two, flexWrap: 'wrap' },
  segment: {
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    minHeight: 48,
    justifyContent: 'center',
  },
  row: {
    gap: Spacing.one,
    paddingVertical: Spacing.two,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  badge: {
    alignSelf: 'flex-start',
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.one,
  },
  shares: { gap: Spacing.half },
  bold: { fontWeight: '700' },
});
