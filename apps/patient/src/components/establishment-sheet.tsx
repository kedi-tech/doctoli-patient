/**
 * One partner establishment, as a bottom sheet: address, today's hours, the
 * open / on-duty badges, and the two things a patient does next — get
 * directions or call. Built from a transparent `Modal` and the app's own
 * cards and buttons; no bottom-sheet library.
 */

import { useState } from 'react';
import { Linking, Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Pill } from '@/components/status-pill';
import { ThemedText } from '@/components/themed-text';
import { PrimaryButton, SecondaryButton } from '@/components/ui/card';
import { ContainerMargin, MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useCopy } from '@/hooks/use-copy';
import { usePreferences } from '@/hooks/use-preferences';
import { useTheme } from '@/hooks/use-theme';
import { formatKm, isOnDuty, phoneDigits, todayHoursLabel } from '@/lib/network';
import {
  directionsUrl,
  isOpenAt,
  type EstablishmentKind,
  type PartnerEstablishment,
} from '@doctoli/domain/network';

/** A letter and a pictogram per kind, so the kind never rests on colour alone. */
export const KIND_MARK: Record<EstablishmentKind, { letter: string; icon: string }> = {
  hopital: { letter: 'H', icon: '🏥' },
  clinique: { letter: 'C', icon: '🩺' },
  pharmacie: { letter: 'P', icon: '💊' },
};

export type NetworkItem = PartnerEstablishment & { distanceKm?: number };

/** "Ouvert" / "Fermé" and, when it applies, "De garde" — as text badges. */
export function OpeningBadges({ item, now }: { item: PartnerEstablishment; now: Date }) {
  const t = useCopy();
  const open = isOpenAt(item, now);
  return (
    <View style={styles.badges}>
      <Pill
        label={open ? `● ${t.network.open}` : `○ ${t.network.closed}`}
        fg={open ? 'positive' : 'negative'}
        bg={open ? 'positiveSurface' : 'negativeSurface'}
      />
      {isOnDuty(item, now) && <Pill label={`☾ ${t.network.onDuty}`} fg="pending" bg="pendingSurface" />}
    </View>
  );
}

function hhmm(d: Date): string {
  // Conakry is UTC+0: the UTC clock is the local clock.
  return `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
}

export function EstablishmentSheet({
  item,
  now,
  onClose,
}: {
  item: NetworkItem | null;
  now: Date;
  onClose: () => void;
}) {
  const t = useCopy();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { language } = usePreferences();
  // Tied to the establishment it was raised for, so it never shows on another.
  const [linkError, setLinkError] = useState<{ id: string; message: string } | null>(null);

  const open = (url: string, failure: string) => {
    if (!item) return;
    const id = item.id;
    setLinkError(null);
    Linking.openURL(url).catch(() => setLinkError({ id, message: failure }));
  };

  return (
    <Modal visible={item !== null} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t.network.sheet.close}
        style={styles.backdrop}
        onPress={onClose}
      />
      {item && (
        <View
          style={[
            styles.sheet,
            {
              backgroundColor: theme.backgroundElement,
              borderColor: theme.border,
              paddingBottom: insets.bottom + Spacing.four,
            },
          ]}>
          <View style={[styles.handle, { backgroundColor: theme.border }]} />

          <View style={styles.header}>
            <View style={[styles.mark, { borderColor: theme.brand }]}>
              <ThemedText type="smallBold" themeColor="brand">
                {KIND_MARK[item.kind].letter}
              </ThemedText>
            </View>
            <View style={styles.grow}>
              <ThemedText type="subtitle">{item.name}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {KIND_MARK[item.kind].icon} {t.network.kind[item.kind]} · {item.commune}
                {item.distanceKm !== undefined
                  ? ` · ${t.network.sheet.away(formatKm(item.distanceKm, language))}`
                  : ''}
              </ThemedText>
            </View>
          </View>

          <OpeningBadges item={item} now={now} />

          <View style={styles.details}>
            <ThemedText type="small">{item.address}</ThemedText>
            <ThemedText type="smallBold">
              {todayHoursLabel(item.hours, now, {
                today: t.network.sheet.today,
                closed: t.network.sheet.closedToday,
                allDay: t.network.sheet.allDay,
              })}
            </ThemedText>
            {item.onDutyUntil && isOnDuty(item, now) && (
              <ThemedText type="small" themeColor="pending">
                {t.network.sheet.onDutyUntil(hhmm(item.onDutyUntil))}
              </ThemedText>
            )}
            {item.specialties.length > 0 && (
              <ThemedText type="small" themeColor="textSecondary">
                {t.network.sheet.specialties} : {item.specialties.join(', ')}
              </ThemedText>
            )}
            <ThemedText type="small" themeColor="textSecondary">
              ☎ {item.phone}
            </ThemedText>
          </View>

          <View style={styles.actions}>
            <PrimaryButton
              label={t.network.sheet.directions}
              onPress={() => open(directionsUrl(item), t.network.sheet.directionsFailed)}
            />
            <SecondaryButton
              label={t.network.sheet.call}
              onPress={() =>
                open(`tel:+224${phoneDigits(item.phone)}`, t.network.sheet.callFailed(item.phone))
              }
            />
          </View>
          {linkError && linkError.id === item.id ? (
            <ThemedText accessibilityRole="alert" type="small" themeColor="negative">
              ⚠ {linkError.message}
            </ThemedText>
          ) : null}
        </View>
      )}
    </Modal>
  );
}

const styles = StyleSheet.create({
  // Transparent on purpose: no dimming shade behind the sheet. The area above
  // it still closes the sheet on a tap.
  backdrop: { flex: 1, backgroundColor: 'transparent' },
  sheet: {
    borderTopLeftRadius: Radius.lg,
    borderTopRightRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth * 2,
    paddingTop: Spacing.two,
    paddingHorizontal: ContainerMargin,
    gap: Spacing.three,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  handle: { alignSelf: 'center', width: 40, height: 4, borderRadius: Radius.full },
  header: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  mark: {
    width: 36,
    height: 36,
    borderRadius: Radius.full,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  grow: { flex: 1 },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  details: { gap: Spacing.one },
  actions: { gap: Spacing.two },
});
