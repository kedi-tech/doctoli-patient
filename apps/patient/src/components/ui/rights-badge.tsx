import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useCopy } from '@/hooks/use-copy';
import { useTheme } from '@/hooks/use-theme';
import type { RightsStatus } from '@doctoli/domain/coverage';

const GLYPH: Record<RightsStatus, string> = {
  en_attente: '…',
  verifie: '✓',
  refuse: '✕',
  expire: '!',
};

/**
 * The insurer's verdict on the member's rights, as a labelled badge. The label
 * and glyph carry the meaning; colour only reinforces it.
 */
export function RightsBadge({ status }: { status: RightsStatus }) {
  const theme = useTheme();
  const t = useCopy();
  const tone =
    status === 'verifie'
      ? { bg: theme.positiveSurface, fg: 'positive' as const }
      : status === 'en_attente'
        ? { bg: theme.brandSurface, fg: 'brandDeep' as const }
        : { bg: theme.negativeSurface, fg: 'negative' as const };

  return (
    <View
      accessible
      accessibilityLabel={t.auth.enrol.status[status]}
      style={[styles.badge, { backgroundColor: tone.bg }]}>
      <ThemedText type="smallBold" themeColor={tone.fg}>
        {GLYPH[status]} {t.auth.enrol.status[status]}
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
