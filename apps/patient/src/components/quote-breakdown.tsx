import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Card } from '@/components/ui/card';
import { Spacing } from '@/constants/theme';
import { useCopy } from '@/hooks/use-copy';
import { paymentCopyKey } from '@/lib/payment-copy';
import type { PaymentMethod } from '@doctoli/domain/dto';
import type { Fulfilment } from '@doctoli/domain/order';
import { useTheme } from '@/hooks/use-theme';
import { formatGnf } from '@doctoli/domain/money';
import {
  effectiveCoveragePercent,
  isLineActive,
  lineTotal,
  type Quote,
  type QuoteLine,
  type QuoteTotals,
} from '@doctoli/domain/quote';

function Row({ label, value, muted }: { label: string; value: string; muted?: boolean }) {
  return (
    <View style={styles.row}>
      <ThemedText type="small" themeColor={muted ? 'textSecondary' : 'text'} style={styles.rowLabel}>
        {label}
      </ThemedText>
      <ThemedText type={muted ? 'small' : 'smallBold'} themeColor={muted ? 'textSecondary' : 'text'}>
        {value}
      </ThemedText>
    </View>
  );
}

function LineItem({ line, onRefuse }: { line: QuoteLine; onRefuse?: (line: QuoteLine) => void }) {
  const theme = useTheme();
  const t = useCopy();
  const active = isLineActive(line);
  const uncovered = line.coverageRate === 0;

  return (
    <View style={[styles.line, !active && styles.lineRefused]}>
      <View style={styles.lineHeader}>
        <ThemedText type="small" style={styles.rowLabel}>
          {line.label}
        </ThemedText>
        <ThemedText type="smallBold">{formatGnf(lineTotal(line))}</ThemedText>
      </View>

      <ThemedText type="small" themeColor="textSecondary">
        {line.quantity} × {formatGnf(line.unitPrice)}
      </ThemedText>

      {/* The patient is entitled to know when what arrives is not literally
          what the prescriber wrote. */}
      {line.substitutedFor && (
        <ThemedText type="small" themeColor="pending">
          {t.orders.breakdown.substitution(line.substitutedFor)}
        </ThemedText>
      )}

      {line.requiresPriorAuthorisation && !line.authorisationNumber && (
        <ThemedText type="small" themeColor="pending">
          {t.orders.breakdown.awaitingAuthorisation}
        </ThemedText>
      )}

      {uncovered && (
        <ThemedText type="small" themeColor="negative">
          {t.orders.breakdown.uncovered}
        </ThemedText>
      )}

      {/* Only non-covered lines are refusable on their own; refusing a covered
          line would leave the pharmacy holding a claim it cannot substantiate. */}
      {active && uncovered && onRefuse && (
        <Pressable accessibilityRole="button" onPress={() => onRefuse(line)}>
          <ThemedText type="smallBold" themeColor="negative">
            {t.orders.breakdown.refuseLine}
          </ThemedText>
        </Pressable>
      )}

      {!active && (
        <ThemedText type="small" themeColor="textSecondary">
          {t.orders.breakdown.refused}
        </ThemedText>
      )}

      <View style={[styles.separator, { backgroundColor: theme.border }]} />
    </View>
  );
}

export function QuoteBreakdown({
  quote,
  totals,
  fulfilment,
  paymentMethod,
  onRefuseLine,
}: {
  quote: Quote;
  totals: QuoteTotals;
  fulfilment: Fulfilment;
  paymentMethod?: PaymentMethod;
  onRefuseLine?: (line: QuoteLine) => void;
}) {
  const t = useCopy();
  // Cash orders pay at handover and pickup orders have no delivery: the
  // wording below must say so.
  const pay = t.orders.paymentCopy[paymentCopyKey(paymentMethod, fulfilment)];
  const coverage = effectiveCoveragePercent(totals);
  const covered = totals.insurerShare > 0;

  return (
    <View style={styles.container}>
      <Card>
        {quote.lines.map((line) => (
          <LineItem key={line.id} line={line} onRefuse={onRefuseLine} />
        ))}
        <Row
          label={t.orders.breakdown.medicinesTotal}
          value={formatGnf(totals.medicines)}
          muted
        />
        {/* A pickup order has no courier, hence no delivery line. */}
        {totals.deliveryFee > 0 && (
          <Row
            label={t.orders.breakdown.deliveryFee}
            value={formatGnf(totals.deliveryFee)}
            muted
          />
        )}
      </Card>

      {/* Shown only when an insurer actually carries part of the bill. An
          uninsured patient being told "0 GNF covered by your insurance" reads
          as a failure rather than a fact. */}
      {covered && (
        <Card>
          <ThemedText type="small" themeColor="textSecondary">
            {t.orders.breakdown.coveredBy(coverage)}
          </ThemedText>
          <ThemedText type="subtitle" themeColor="insurerShare">
            {formatGnf(totals.insurerShare)}
          </ThemedText>
        </Card>
      )}

      <Card>
        <ThemedText type="small" themeColor="textSecondary">
          {covered ? pay.yourShare : t.orders.breakdown.totalToPay}
        </ThemedText>
        <ThemedText type="subtitle" themeColor="patientShare">
          {formatGnf(totals.patientPaysNow)}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {pay.shareBreakdown(
            formatGnf(totals.patientShare),
            formatGnf(totals.deliveryFee),
            formatGnf(totals.patientPaysNow),
          )}
        </ThemedText>
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.three,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: Spacing.three,
  },
  rowLabel: {
    flex: 1,
  },
  line: {
    gap: Spacing.half,
  },
  lineRefused: {
    opacity: 0.5,
  },
  lineHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: Spacing.three,
  },
  separator: {
    height: StyleSheet.hairlineWidth,
    marginTop: Spacing.two,
  },
});
