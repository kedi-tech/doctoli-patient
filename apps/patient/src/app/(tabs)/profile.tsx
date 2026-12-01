import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { Linking, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Card } from '@/components/ui/card';
import {
  BottomTabInset,
  ContainerMargin,
  MaxContentWidth,
  Radius,
  Spacing,
  TapTarget,
} from '@/constants/theme';
import { formatGnf } from '@doctoli/domain/money';
import { isTerminal } from '@doctoli/domain/order';
import { formatPhone } from '@doctoli/domain/session';
import { useCopy, useLocaleTag } from '@/hooks/use-copy';
import { useOrders } from '@/hooks/use-orders';
import { usePreferences, type ThemePreference } from '@/hooks/use-preferences';
import { useSession } from '@/hooks/use-session';
import { useTheme } from '@/hooks/use-theme';
import { LANGUAGES, LANGUAGE_NAMES, type Language } from '@/i18n';

/**
 * A titled group of rows — the shape the whole screen is built from.
 *
 * Everything a patient might come here to check is a fact about their account,
 * and facts read faster in labelled groups than as a stack of loose cards.
 */
function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <ThemedText type="label" themeColor="brand">
        {title}
      </ThemedText>
      <Card style={styles.sectionCard}>{children}</Card>
    </View>
  );
}

/**
 * One line inside a section: a label, what it currently says, and — when the
 * row leads somewhere — a chevron. A row with no `onPress` is not pressable
 * rather than pressable-and-inert, so nothing on this screen looks like it
 * does something it does not.
 */
function Row({
  label,
  value,
  onPress,
  tone,
  last,
}: {
  label: string;
  value?: string;
  onPress?: () => void;
  tone?: 'default' | 'negative';
  last?: boolean;
}) {
  const theme = useTheme();
  const colour = tone === 'negative' ? 'negative' : undefined;

  const body = (
    <View
      style={[
        styles.row,
        !last && { borderBottomColor: theme.border, borderBottomWidth: StyleSheet.hairlineWidth },
      ]}>
      <View style={styles.grow}>
        <ThemedText type="smallBold" themeColor={colour}>
          {label}
        </ThemedText>
        {value !== undefined && (
          <ThemedText type="small" themeColor="textSecondary">
            {value}
          </ThemedText>
        )}
      </View>
      {onPress && (
        <ThemedText type="smallBold" themeColor="brand">
          ›
        </ThemedText>
      )}
    </View>
  );

  if (!onPress) return body;

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => pressed && styles.pressed}>
      {body}
    </Pressable>
  );
}

/**
 * A row whose value is a choice between two or three options.
 *
 * Segmented rather than a modal picker: with this few options, showing them
 * all is both fewer taps and a plainer statement of what the alternatives are
 * — which matters most for the language row, where a patient stranded in the
 * wrong language cannot read a menu to get out of it.
 */
function ChoiceRow<T extends string>({
  label,
  hint,
  options,
  selected,
  onSelect,
  last,
}: {
  label: string;
  hint?: string;
  options: { id: T; label: string }[];
  selected: T;
  onSelect: (id: T) => void;
  last?: boolean;
}) {
  const theme = useTheme();

  return (
    <View
      style={[
        styles.choiceRow,
        !last && { borderBottomColor: theme.border, borderBottomWidth: StyleSheet.hairlineWidth },
      ]}>
      <ThemedText type="smallBold">{label}</ThemedText>

      <View style={[styles.segments, { borderColor: theme.border }]}>
        {options.map((option) => {
          const active = option.id === selected;
          return (
            <Pressable
              key={option.id}
              accessibilityRole="radio"
              accessibilityState={{ selected: active }}
              onPress={() => onSelect(option.id)}
              style={({ pressed }) => [
                styles.segment,
                active && { backgroundColor: theme.brandSurface },
                pressed && styles.pressed,
              ]}>
              <ThemedText type="smallBold" themeColor={active ? 'brandDeep' : 'textSecondary'}>
                {option.label}
              </ThemedText>
            </Pressable>
          );
        })}
      </View>

      {hint && (
        <ThemedText type="small" themeColor="textSecondary">
          {hint}
        </ThemedText>
      )}
    </View>
  );
}

/**
 * The patient's account in one place: who they are, what covers them, what
 * they have already ordered, and the handful of switches an app this size
 * needs.
 *
 * The coverage shown here is the session's, not an order's. What a quote is
 * priced against is the eligibility snapshot taken when that order was placed
 * — a patient whose ceiling ran out mid-order should not be surprised by a
 * quote priced against yesterday's answer, so the note below says so.
 */
export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const theme = useTheme();
  const t = useCopy();
  const locale = useLocaleTag();
  const { session, signOut } = useSession();
  const { data: orders } = useOrders();
  const { theme: themePreference, language, setTheme, setLanguage } = usePreferences();

  const insurance = session?.insurance;
  const profile = session?.profile;

  const finished = useMemo(
    () => (orders ?? []).filter((order) => isTerminal(order.status)).length,
    [orders],
  );

  const themeOptions = (['system', 'light', 'dark'] as ThemePreference[]).map((id) => ({
    id,
    label: t.profile.settings.themeOptions[id],
  }));

  const languageOptions = LANGUAGES.map((id) => ({ id, label: LANGUAGE_NAMES[id] }));

  return (
    <ThemedView style={styles.container}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: insets.top + Spacing.three,
            paddingBottom: insets.bottom + BottomTabInset + Spacing.four,
          },
        ]}>
        <View style={styles.identity}>
          <View style={[styles.medallion, { backgroundColor: theme.brandSurface }]}>
            <ThemedText type="title" themeColor="brandDeep">
              {(profile?.fullName ?? '?').trim().charAt(0).toUpperCase()}
            </ThemedText>
          </View>
          <ThemedText type="display">{t.profile.title}</ThemedText>
          {profile && <ThemedText type="subtitle">{profile.fullName}</ThemedText>}
          {session && (
            <ThemedText type="small" themeColor="textSecondary">
              +224 {formatPhone(session.phone)}
            </ThemedText>
          )}
        </View>

        {profile && (
          <Section title={t.profile.personal.section}>
            <Row label={t.profile.personal.fullName} value={profile.fullName} />
            <Row
              label={t.profile.personal.dateOfBirth}
              value={profile.dateOfBirth.toLocaleDateString(locale, {
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              })}
            />
            <Row label={t.profile.personal.address} value={profile.addressDescription} />
            <Row
              label={t.profile.personal.secondaryPhone}
              value={
                profile.secondaryPhone
                  ? `+224 ${formatPhone(profile.secondaryPhone)}`
                  : t.common.none
              }
              last
            />
          </Section>
        )}

        <View style={styles.section}>
          <ThemedText type="label" themeColor="brand">
            {t.profile.health.section}
          </ThemedText>

          {insurance ? (
            <>
              {/* The one card on the screen that is allowed to be green: an
                  active policy is the good news the patient came to confirm. */}
              <Card
                style={{
                  backgroundColor: theme.positiveSurface,
                  borderColor: theme.positiveSurface,
                }}>
                <ThemedText type="headline" themeColor="positive">
                  {t.profile.health.covered(insurance.coverageRateBps / 100)}
                </ThemedText>
                <ThemedText type="smallBold" themeColor="positive">
                  {insurance.insurerName}
                </ThemedText>
              </Card>

              <Card style={styles.sectionCard}>
                <Row label={t.profile.health.holder} value={insurance.holderName} />
                <Row label={t.profile.health.policy} value={insurance.policyNumber} />
                <Row
                  label={t.profile.health.member}
                  value={insurance.memberNumber}
                  last={insurance.remainingCeiling === undefined}
                />
                {insurance.remainingCeiling !== undefined && (
                  <Row
                    label={t.profile.health.remainingCeiling}
                    value={formatGnf(insurance.remainingCeiling)}
                    last
                  />
                )}
              </Card>
            </>
          ) : (
            <Card>
              <ThemedText type="subtitle">{t.profile.health.noneTitle}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {t.profile.health.noneBody}
              </ThemedText>
            </Card>
          )}

          <Card tone="flat">
            <ThemedText type="subtitle">{t.profile.health.howTitle}</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {t.profile.health.howBody}
            </ThemedText>
          </Card>

          <ThemedText type="small" themeColor="textSecondary">
            {t.profile.health.rateNote}
          </ThemedText>
        </View>

        {/* Finished orders live here rather than on the orders tab: that tab
            answers "where is my order", and last March's delivery answers it
            slowly. Nothing is deleted — a patient claiming against their
            insurance needs last quarter as much as this morning. */}
        <Section title={t.profile.history.section}>
          <Row
            label={t.profile.history.row}
            value={finished > 0 ? t.profile.history.count(finished) : t.profile.history.empty}
            onPress={() => router.push('/order/history')}
            last
          />
        </Section>

        <Section title={t.profile.settings.section}>
          <ChoiceRow
            label={t.profile.settings.theme}
            hint={themePreference === 'system' ? t.profile.settings.themeHint : undefined}
            options={themeOptions}
            selected={themePreference}
            onSelect={setTheme}
          />
          <ChoiceRow<Language>
            label={t.profile.settings.language}
            hint={t.profile.settings.languageHint}
            options={languageOptions}
            selected={language}
            onSelect={setLanguage}
            last={Platform.OS === 'web'}
          />
          {/* Notifications are an OS permission, not an app setting, so this
              row opens the place that actually owns it. There is no such place
              on the web build, where it would only be a dead row. */}
          {Platform.OS !== 'web' && (
            <Row
              label={t.profile.settings.notifications}
              value={t.profile.settings.notificationsValue}
              onPress={() => Linking.openSettings()}
              last
            />
          )}
        </Section>

        <Section title={t.profile.account.section}>
          <Row label={t.profile.account.signOut} tone="negative" onPress={signOut} last />
        </Section>
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: {
    paddingHorizontal: ContainerMargin,
    gap: Spacing.four,
    maxWidth: MaxContentWidth,
    width: '100%',
    alignSelf: 'center',
  },
  identity: { alignItems: 'center', gap: Spacing.one },
  medallion: {
    width: 72,
    height: 72,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.one,
  },
  section: { gap: Spacing.two },
  // Rows draw their own separators, so the card holds them flush rather than
  // padding each one away from the divider above it.
  sectionCard: { paddingVertical: 0, paddingHorizontal: Spacing.three, gap: 0 },
  row: {
    minHeight: TapTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.three,
  },
  choiceRow: { gap: Spacing.two, paddingVertical: Spacing.three },
  segments: {
    flexDirection: 'row',
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderRadius: Radius.full,
    overflow: 'hidden',
  },
  segment: {
    flex: 1,
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.two,
  },
  grow: { flex: 1, gap: Spacing.half },
  pressed: { opacity: 0.85 },
});
