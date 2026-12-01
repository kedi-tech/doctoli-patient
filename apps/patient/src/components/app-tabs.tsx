import { NativeTabs } from 'expo-router/unstable-native-tabs';

import { Colors, Fonts } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useCopy } from '@/hooks/use-copy';

/**
 * The five things a patient came for.
 *
 * Icons are declared as `sf` + `md` rather than bundled PNGs: that gives the
 * real SF Symbol on iOS and the real Material glyph on Android, both of which
 * are already on the device, so the tab bar looks native on each platform
 * instead of looking like the same drawing twice.
 */
export default function AppTabs() {
  // The app's own scheme, not the phone's: a patient who chose dark gets a
  // dark tab bar even in daylight.
  const colors = Colors[useColorScheme()];
  const t = useCopy();

  return (
    <NativeTabs
      backgroundColor={colors.backgroundElement}
      // The active tab reads as a Health Green pill, per the design system —
      // green is the app's "you are here / this went right" colour, and the
      // tab bar is the one place it appears on every screen.
      indicatorColor={colors.accentSurface}
      tintColor={colors.accent}
      labelStyle={{
        fontFamily: Fonts.sansMedium,
        selected: { color: colors.accent, fontFamily: Fonts.sansBold },
      }}>
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>{t.common.tabs.orders}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="list.bullet.rectangle" md="receipt_long" />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="reseau">
        <NativeTabs.Trigger.Label>{t.common.tabs.network}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="map" md="map" />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="pharmacie">
        <NativeTabs.Trigger.Label>{t.common.tabs.pharmacy}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="pills" md="medication" />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="consultations">
        <NativeTabs.Trigger.Label>{t.common.tabs.consult}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="stethoscope" md="stethoscope" />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="profile">
        <NativeTabs.Trigger.Label>{t.common.tabs.profile}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="person.crop.circle" md="person" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
