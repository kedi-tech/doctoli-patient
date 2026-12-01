import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';

import { ThemedText } from '@/components/themed-text';
import { Card } from '@/components/ui/card';
import { RightsBadge } from '@/components/ui/rights-badge';
import { Radius, Spacing, TapTarget } from '@/constants/theme';
import { useCopy } from '@/hooks/use-copy';
import { useMemberQr } from '@/hooks/use-member';
import { useTheme } from '@/hooks/use-theme';
import { formatCountdown } from '@/lib/countdown';
import type { InsuredMember } from '@doctoli/domain/coverage';

const QR_SIZE = 200;
const TABULAR = { fontVariant: ['tabular-nums' as const] };

/**
 * The digital insurance card. The QR is only rendered while rights are
 * verified; otherwise the status and an explanation take its place.
 */
export function InsuredCard({ member }: { member: InsuredMember }) {
  // Keyed on the member: another card (sign-out, a new enrolment) starts on
  // its own titulaire rather than on a beneficiary id from the previous card.
  return <InsuredCardFor key={member.id} member={member} />;
}

function InsuredCardFor({ member }: { member: InsuredMember }) {
  const theme = useTheme();
  const t = useCopy();
  const [selectedId, setSelectedId] = useState(member.beneficiaries[0]?.id);
  const beneficiary =
    member.beneficiaries.find((b) => b.id === selectedId) ?? member.beneficiaries[0];

  const { payload, status, remainingMs } = useMemberQr(member, beneficiary?.id);
  const active = status === 'verifie';

  if (!beneficiary) return null;

  return (
    <Card style={styles.card}>
      <View style={styles.head}>
        <ThemedText type="label" themeColor="textSecondary">
          {t.home.card.title}
        </ThemedText>
        <ThemedText type="headline">{member.insurerName}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary" style={TABULAR}>
          {t.home.card.memberNumber} {member.memberNumber}
        </ThemedText>
      </View>

      {member.beneficiaries.length > 1 ? (
        <View
          accessibilityRole="radiogroup"
          accessibilityLabel={t.home.card.switcher}
          style={styles.switcher}>
          {member.beneficiaries.map((b) => {
            const on = b.id === beneficiary.id;
            return (
              <Pressable
                key={b.id}
                accessibilityRole="radio"
                accessibilityState={{ selected: on }}
                accessibilityLabel={`${t.home.relation[b.relation]}, ${b.fullName}${on ? `, ${t.home.card.selected}` : ''}`}
                onPress={() => setSelectedId(b.id)}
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

      <View style={styles.who}>
        <ThemedText type="bodyLarge">{beneficiary.fullName}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {t.home.relation[beneficiary.relation]}
        </ThemedText>
      </View>

      {active && !payload ? (
        <View style={styles.qrBlock}>
          <View style={[styles.qrFrame, styles.qrPlaceholder]}>
            <ThemedText type="small" style={styles.placeholderText}>
              {t.home.card.newCode}
            </ThemedText>
          </View>
        </View>
      ) : active && payload ? (
        <View style={styles.qrBlock}>
          <View
            accessible
            accessibilityLabel={t.home.card.qrLabel(beneficiary.fullName)}
            style={styles.qrFrame}>
            <QRCode value={payload} size={QR_SIZE} backgroundColor="#ffffff" color="#000000" />
          </View>
          <ThemedText type="smallBold" style={TABULAR}>
            {t.home.card.renewsIn(formatCountdown(remainingMs))}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary" style={styles.centered}>
            {t.home.card.scanHint}
          </ThemedText>
        </View>
      ) : (
        <View style={styles.inactive}>
          <RightsBadge status={status} />
          <ThemedText type="default" themeColor="textSecondary">
            {t.home.card.inactive[status]}
          </ThemedText>
        </View>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { padding: Spacing.four, gap: Spacing.three, borderRadius: Radius.xl },
  head: { gap: Spacing.half },
  switcher: { flexDirection: 'row', gap: Spacing.two, flexWrap: 'wrap' },
  segment: {
    minHeight: TapTarget,
    paddingHorizontal: Spacing.three,
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: Radius.md,
  },
  who: { gap: Spacing.half },
  qrBlock: { alignItems: 'center', gap: Spacing.two },
  qrFrame: { backgroundColor: '#ffffff', padding: Spacing.three, borderRadius: Radius.md },
  qrPlaceholder: { width: QR_SIZE + Spacing.three * 2, height: QR_SIZE + Spacing.three * 2, alignItems: 'center', justifyContent: 'center' },
  placeholderText: { color: '#434654' },
  centered: { textAlign: 'center' },
  inactive: { gap: Spacing.two },
});
