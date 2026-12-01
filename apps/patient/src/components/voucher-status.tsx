import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing, type ThemeColor } from '@/constants/theme';
import { useCopy } from '@/hooks/use-copy';
import { useTheme } from '@/hooks/use-theme';
import { voucherStatusGlyph, voucherStatusKey } from '@/lib/voucher';
import type { CareVoucher } from '@doctoli/domain/care-voucher';

const TONE: Record<CareVoucher['status'], { fg: ThemeColor; bg: ThemeColor }> = {
  emis: { fg: 'brandDeep', bg: 'brandSurface' },
  utilise: { fg: 'positive', bg: 'positiveSurface' },
  annule: { fg: 'negative', bg: 'negativeSurface' },
};

/** Status with an icon and text, so colour never carries the meaning alone. */
export function VoucherStatus({ status }: { status: CareVoucher['status'] }) {
  const t = useCopy();
  const theme = useTheme();
  const tone = TONE[status];
  const label = t.consultations.vouchers.status[voucherStatusKey(status)];
  return (
    <View
      accessible
      accessibilityLabel={label}
      style={[styles.badge, { backgroundColor: theme[tone.bg] }]}>
      <ThemedText type="smallBold" themeColor={tone.fg}>
        {voucherStatusGlyph(status)} {label}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.one,
  },
});
