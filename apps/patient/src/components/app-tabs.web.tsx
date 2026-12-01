import {
  Tabs,
  TabList,
  TabTrigger,
  TabSlot,
  TabTriggerSlotProps,
  TabListProps,
} from 'expo-router/ui';
import { Pressable, type PressableProps, ScrollView, useWindowDimensions, View, StyleSheet } from 'react-native';

import { ThemedText } from './themed-text';
import { ThemedView } from './themed-view';

import { ContainerMargin, Elevation, MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useCopy } from '@/hooks/use-copy';
import { useTheme } from '@/hooks/use-theme';

export default function AppTabs() {
  const t = useCopy();

  return (
    <Tabs>
      <TabSlot style={{ height: '100%' }} />
      <TabList asChild>
        <CustomTabList>
          {/* The same five destinations as the native tab bar, in the same
              order. A web build that quietly drops two of them is a different
              product, and the two it dropped are the ones that start an
              order. */}
          <TabTrigger name="home" href="/" asChild>
            <TabButton>{t.common.tabs.orders}</TabButton>
          </TabTrigger>
          <TabTrigger name="reseau" href="/reseau" asChild>
            <TabButton>{t.common.tabs.network}</TabButton>
          </TabTrigger>
          <TabTrigger name="pharmacie" href="/pharmacie" asChild>
            <TabButton>{t.common.tabs.pharmacy}</TabButton>
          </TabTrigger>
          <TabTrigger name="consultations" href="/consultations" asChild>
            <TabButton>{t.common.tabs.consult}</TabButton>
          </TabTrigger>
          <TabTrigger name="profile" href="/profile" asChild>
            <TabButton>{t.common.tabs.profile}</TabButton>
          </TabTrigger>
        </CustomTabList>
      </TabList>
    </Tabs>
  );
}

export function TabButton({ children, isFocused, ...props }: TabTriggerSlotProps) {
  const theme = useTheme();

  return (
    <Pressable {...(props as PressableProps)} style={({ pressed }) => pressed && styles.pressed}>
      {/* The same Health Green pill the native tab bar uses for the active
          tab, so the web build is not a different-looking product. */}
      <View
        style={[
          styles.tabButtonView,
          isFocused && { backgroundColor: theme.accentSurface },
        ]}>
        <ThemedText type="smallBold" themeColor={isFocused ? 'accent' : 'textSecondary'}>
          {children}
        </ThemedText>
      </View>
    </Pressable>
  );
}

/** Below this the four tabs need every pixel, and the wordmark is the one
 *  thing in the bar that is decoration rather than navigation. */
const BRAND_MIN_WIDTH = 640;

export function CustomTabList(props: TabListProps) {
  const theme = useTheme();
  const { width } = useWindowDimensions();

  return (
    <View {...props} style={styles.tabListContainer}>
      <ThemedView
        type="backgroundElement"
        style={[styles.innerContainer, Elevation.card, { borderColor: theme.border }]}>
        {width >= BRAND_MIN_WIDTH && (
          <ThemedText type="subtitle" themeColor="brandDeep" style={styles.brandText}>
            DÔCTÔLI
          </ThemedText>
        )}

        {/* Four destinations plus the wordmark do not fit a phone-width
            browser. The row scrolls inside its own pill rather than letting
            the page scroll sideways, which is the one thing a layout must
            never do. */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.tabScroll}
          contentContainerStyle={styles.tabScrollContent}>
          {props.children}
        </ScrollView>
      </ThemedView>
    </View>
  );
}

const styles = StyleSheet.create({
  tabListContainer: {
    position: 'absolute',
    // Pinned, not merely absolute. Without an offset the bar lands at its
    // static position — below a slot that is already the full height of the
    // viewport — so the document grows taller than the window, and the browser
    // scrolling a freshly-focused tab button into view yanks the whole page to
    // the bottom on every tab press.
    left: 0,
    bottom: 0,
    width: '100%',
    padding: ContainerMargin,
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
  },
  innerContainer: {
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.four,
    borderRadius: Radius.full,
    borderWidth: StyleSheet.hairlineWidth * 2,
    flexDirection: 'row',
    alignItems: 'center',
    flexGrow: 1,
    flexShrink: 1,
    gap: Spacing.two,
    maxWidth: MaxContentWidth,
    // Flex items refuse to shrink below their content unless told to. Without
    // this the pill keeps its natural width and pushes the whole page sideways.
    minWidth: 0,
  },
  brandText: {
    letterSpacing: 0.5,
    flexShrink: 0,
  },
  tabScroll: { flexShrink: 1, minWidth: 0 },
  tabScrollContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    marginLeft: 'auto',
  },
  pressed: {
    opacity: 0.7,
  },
  tabButtonView: {
    minHeight: 40,
    justifyContent: 'center',
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.three,
    borderRadius: Radius.full,
  },
});
