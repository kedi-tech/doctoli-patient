import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { StatusPill } from '@/components/status-pill';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Card, PrimaryButton, SecondaryButton } from '@/components/ui/card';
import { CAN_SIMULATE } from '@/api/data';
import { simulateCounterHandover } from '@/api/mock/simulation';
import { trackerIndexFor, trackerStepsFor } from '@/lib/tracker';
import { ContainerMargin, MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { publicOrderId, type PatientOrderView } from '@doctoli/domain/dto';
import { formatGnf } from '@doctoli/domain/money';
import {
  isSuccessful,
  isTerminal,
  OrderStatus,
  RECEIVED_STEP,
  type TrackerStep,
} from '@doctoli/domain/order';
import { useCopy, useLocaleTag } from '@/hooks/use-copy';
import { useOrder } from '@/hooks/use-orders';
import { useTheme } from '@/hooks/use-theme';
import type { Copy } from '@/i18n';

/**
 * The devis step covers everything between the quote arriving and the bag
 * being packed, so what it says depends on where in that stretch the order is.
 * Left on the generic line it would tell a patient the pharmacy is still
 * pricing an order they have already paid for.
 */
function stepDetail(step: TrackerStep, order: PatientOrderView, t: Copy): string {
  const generic =
    order.fulfilment === 'retrait' && (step === OrderStatus.PREPARE || step === OrderStatus.LIVRE)
      ? t.orders.tracking.retraitStepDetails[step]
      : t.orders.tracking.stepDetails[step];
  if (step !== OrderStatus.EN_ATTENTE) return generic;
  if (order.payment?.confirmedAt) return t.orders.tracking.paidDetail;
  if (order.paymentMethod === 'especes' && order.quote?.lockedAt) return t.orders.tracking.paidDetail;
  if (order.payment) return t.orders.tracking.paymentPendingDetail;
  if (order.quote?.lockedAt) return t.orders.tracking.quoteAcceptedDetail;
  return generic;
}

/** A pickup order's prepared and handed-over steps read as counter steps. */
function stepLabel(step: TrackerStep, order: PatientOrderView, t: Copy): string {
  if (order.fulfilment === 'retrait' && (step === OrderStatus.PREPARE || step === OrderStatus.LIVRE)) {
    return t.orders.tracking.retraitSteps[step];
  }
  return t.orders.tracking.steps[step];
}

/** `14:32`, in the app's own locale rather than the phone's. */
function formatTime(at: Date, locale: string): string {
  return at.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
}

/**
 * When each milestone happened, keyed by step.
 *
 * Reception is the order's creation — there is no status for it because it is
 * true of every order. The rest read off the recorded timeline, taking the
 * *last* occurrence: an order that went out for delivery twice should show the
 * attempt that is actually running.
 */
function stepTimes(order: PatientOrderView): Partial<Record<TrackerStep, Date>> {
  const times: Partial<Record<TrackerStep, Date>> = { [RECEIVED_STEP]: order.createdAt };
  for (const event of order.timeline) {
    times[event.status as TrackerStep] = event.at;
  }
  return times;
}

/**
 * A vertical timeline rather than a horizontal stepper.
 *
 * Each step gets a line of its own, which is what lets it say *what is
 * happening* and not only *where we are* — the difference between a patient
 * who knows their bag is being packed and one staring at a filled dot. Each
 * completed step keeps the time it happened, so the answer to "has this
 * stalled?" is on the screen rather than in a phone call to the pharmacy.
 */
function Tracker({ order }: { order: PatientOrderView }) {
  const theme = useTheme();
  const t = useCopy();
  const locale = useLocaleTag();
  const status = order.status;
  // A pickup order never meets a courier, so its tracker has no courier step.
  const steps = trackerStepsFor(order.fulfilment);
  const current = trackerIndexFor(order.fulfilment, status);
  const times = stepTimes(order);

  // Off the happy path: the stepper would misrepresent where things stand, so
  // the interruption is stated plainly instead.
  if (current < 0) {
    return (
      <Card style={{ backgroundColor: theme.negativeSurface, borderColor: theme.negativeSurface }}>
        <ThemedText type="subtitle" themeColor="negative">
          {t.common.orderStatus[status]}
        </ThemedText>
      </Card>
    );
  }

  return (
    <Card>
      {steps.map((step, index) => {
        // Delivery is the one step that is finished the moment it is reached:
        // there is no "en cours" after the courier has scanned at the door.
        const done = index < current || (index === current && isSuccessful(status));
        const active = index === current && !done;
        const last = index === steps.length - 1;

        return (
          <View key={step} style={styles.step}>
            <View style={styles.stepRail}>
              <View
                style={[
                  styles.dot,
                  done && { backgroundColor: theme.brand, borderColor: theme.brand },
                  // The step in progress is green and hollow: it reads as
                  // "happening now" rather than as another completed tick.
                  active && { borderColor: theme.accent, borderWidth: 3 },
                  !done && !active && { borderColor: theme.border },
                ]}>
                {done && (
                  <ThemedText type="small" themeColor="onBrand" style={styles.check}>
                    ✓
                  </ThemedText>
                )}
                {active && <View style={[styles.dotCore, { backgroundColor: theme.accent }]} />}
              </View>
              {!last && (
                <View
                  style={[
                    styles.connector,
                    { backgroundColor: done ? theme.brand : theme.border },
                  ]}
                />
              )}
            </View>

            <View style={styles.stepBody}>
              <View style={styles.stepHeading}>
                <ThemedText
                  type="smallBold"
                  themeColor={active ? 'accent' : done ? 'text' : 'textSecondary'}
                  style={styles.stepLabel}>
                  {stepLabel(step, order, t)}
                </ThemedText>
                {/* A step still ahead has no time to show, and inventing an
                    estimate is how an app ends up lying about a courier. */}
                {times[step] && (
                  <ThemedText type="small" themeColor="textSecondary">
                    {formatTime(times[step], locale)}
                  </ThemedText>
                )}
              </View>
              <ThemedText type="small" themeColor="textSecondary">
                {active
                  ? t.orders.tracking.inProgress(stepDetail(step, order, t))
                  : stepDetail(step, order, t)}
              </ThemedText>
            </View>
          </View>
        );
      })}
    </Card>
  );
}

/**
 * Stands where a button would, saying what is being waited on. Deliberately
 * not a disabled button: there is nothing here to press, and a greyed-out
 * "Payer ma part" reads as a broken screen rather than a settled one.
 */
function PaymentNotice({
  tone,
  title,
  detail,
}: {
  tone: 'pending' | 'positive';
  title: string;
  detail: string;
}) {
  const theme = useTheme();
  const surface = tone === 'positive' ? theme.positiveSurface : theme.pendingSurface;

  return (
    <Card style={{ backgroundColor: surface, borderColor: surface }}>
      <ThemedText type="subtitle" themeColor={tone}>
        {title}
      </ThemedText>
      <ThemedText type="small" themeColor={tone}>
        {detail}
      </ThemedText>
    </Card>
  );
}

/**
 * The one action the patient can take right now — or, when the wait is on
 * someone else, why there is nothing to do.
 *
 * The payment branches are the ones that matter. A patient who has already
 * sent a Mobile Money request and come back to this screen must not be shown
 * "Payer ma part" a second time: the money may be seconds from landing, and a
 * second payment is a real debit and a support call, not a cosmetic slip.
 */
function NextAction({ order }: { order: PatientOrderView }) {
  const router = useRouter();
  const t = useCopy();
  const params = { id: order.id };

  if (order.status === OrderStatus.EN_ATTENTE && order.quote && !order.quote.lockedAt) {
    return (
      <PrimaryButton
        label={t.orders.tracking.seeQuote}
        onPress={() => router.push({ pathname: '/order/[id]/quote', params })}
      />
    );
  }

  if (order.status === OrderStatus.EN_ATTENTE && order.payment && !order.payment.confirmedAt) {
    return (
      <PaymentNotice
        tone="pending"
        title={t.orders.tracking.paymentPendingTitle}
        detail={t.orders.tracking.paymentPendingBody(order.payment.reference)}
      />
    );
  }

  if (order.status === OrderStatus.EN_ATTENTE && order.payment?.confirmedAt) {
    return (
      <PaymentNotice
        tone="positive"
        title={t.orders.tracking.paymentConfirmedTitle}
        detail={t.orders.tracking.paymentConfirmedBody}
      />
    );
  }

  // Cash is paid at handover: there is nothing to pay in the app.
  if (
    order.status === OrderStatus.EN_ATTENTE &&
    order.quote?.lockedAt &&
    order.paymentMethod === 'especes' &&
    order.totals
  ) {
    return (
      <PaymentNotice
        tone="pending"
        title={t.orders.tracking.cashDueTitle}
        detail={t.orders.tracking.cashDue(formatGnf(order.totals.patientPaysNow))}
      />
    );
  }

  if (order.status === OrderStatus.EN_ATTENTE && order.quote?.lockedAt) {
    return (
      <PrimaryButton
        label={t.orders.tracking.payMyShare}
        onPress={() => router.push({ pathname: '/order/[id]/pay', params })}
      />
    );
  }

  if (order.status === OrderStatus.PREPARE && order.fulfilment === 'retrait') {
    return (
      <>
        <PrimaryButton
          label={t.orders.tracking.readyForPickup}
          onPress={() => router.push({ pathname: '/order/[id]/retrait', params })}
        />
        {/* Development stand-in for the pharmacist at the counter. */}
        {/* Against the server, the pharmacist hands over in the pharmacy app. */}
        {__DEV__ && CAN_SIMULATE ? (
          <SecondaryButton
            label={t.orders.tracking.simulateHandover}
            onPress={() => {
              // A second tap lands after the order is LIVRE; ignore it rather
              // than red-box on the refused transition.
              try {
                simulateCounterHandover(order.id);
              } catch {
                /* already handed over */
              }
            }}
          />
        ) : null}
      </>
    );
  }

  if (order.status === OrderStatus.EN_COURS_DE_LIVRAISON) {
    return (
      <PrimaryButton
        label={t.orders.tracking.showReceptionQr}
        onPress={() => router.push({ pathname: '/order/[id]/reception', params })}
      />
    );
  }

  return null;
}

export default function OrderTrackingScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const theme = useTheme();
  const t = useCopy();
  const { data: order, loading } = useOrder(id ? publicOrderId(id) : undefined);

  // `dismissAll` unwinds the whole pushed stack in one go; `replace` is the
  // fallback for the case where this screen *is* the stack — a deep link
  // straight into an order has nothing to dismiss.
  const goHome = useCallback(() => {
    if (router.canDismiss()) router.dismissAll();
    else router.replace('/(tabs)');
  }, [router]);

  if (loading && !order) {
    return (
      <ThemedView style={styles.centered}>
        <ActivityIndicator />
      </ThemedView>
    );
  }

  if (!order) {
    return (
      <ThemedView style={styles.centered}>
        <ThemedText>{t.orders.tracking.notFound}</ThemedText>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + Spacing.six }]}>
        <View style={styles.header}>
          <ThemedText type="subtitle" style={styles.headerId}>
            {order.id}
          </ThemedText>
          <StatusPill status={order.status} />
        </View>

        <Tracker order={order} />

        <Card>
          <ThemedText type="label" themeColor="textSecondary">
            {t.orders.tracking.pharmacy}
          </ThemedText>
          <ThemedText type="subtitle">{order.pharmacy.name}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {order.pharmacy.addressDescription}
          </ThemedText>
        </Card>

        {order.courier && (
          <Card>
            <ThemedText type="label" themeColor="textSecondary">
              {t.orders.tracking.courier}
            </ThemedText>
            <ThemedText type="subtitle">{order.courier.firstName}</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {order.courier.vehicle}
            </ThemedText>
          </Card>
        )}

        {order.totals && (
          <Card>
            <ThemedText type="label" themeColor="textSecondary">
              {t.orders.tracking.yourShare}
            </ThemedText>
            <ThemedText type="price" themeColor="patientShare">
              {formatGnf(order.totals.patientPaysNow)}
            </ThemedText>
            <ThemedText type="small" themeColor="insurerShare">
              {t.orders.tracking.coveredByInsurer(formatGnf(order.totals.insurerShare))}
            </ThemedText>
          </Card>
        )}

        {order.fulfilment === 'retrait' ? (
          <Card>
            <ThemedText type="label" themeColor="textSecondary">
              {t.orders.tracking.pickupAt}
            </ThemedText>
            <ThemedText type="default">{order.pharmacy.addressDescription}</ThemedText>
          </Card>
        ) : (
        <Card>
          <ThemedText type="label" themeColor="textSecondary">
            {t.orders.tracking.deliveryAddress}
          </ThemedText>
          <ThemedText type="default">{order.deliveryAddress.description}</ThemedText>
          {order.deliveryAddress.arrivalNote && (
            <ThemedText type="small" themeColor="textSecondary">
              « {order.deliveryAddress.arrivalNote} »
            </ThemedText>
          )}
        </Card>
        )}

        {order.status === OrderStatus.LIVRE && (
          <Card
            style={{ backgroundColor: theme.positiveSurface, borderColor: theme.positiveSurface }}>
            <ThemedText type="subtitle" themeColor="positive">
              {order.fulfilment === 'retrait'
                ? t.orders.tracking.pickedUpTitle
                : t.orders.tracking.deliveredTitle}
            </ThemedText>
            <ThemedText type="small" themeColor="positive">
              {order.fulfilment === 'retrait'
                ? t.orders.tracking.pickedUpBody
                : t.orders.tracking.deliveredBody}
            </ThemedText>
          </Card>
        )}

        <NextAction order={order} />

        {/* A delivered order is the end of the journey, and the patient
            arrived here through a stack of quote and payment screens they
            have no reason to walk back up. This drops the lot and returns
            them to their orders. */}
        {isTerminal(order.status) && (
          <PrimaryButton
            label={t.orders.tracking.backHome}
            tone={isSuccessful(order.status) ? 'accent' : 'brand'}
            onPress={goHome}
          />
        )}

        {/* A cash order does pay at handover, so the "nothing to pay the
            courier" reassurance would be false for it. */}
        {!isTerminal(order.status) && order.fulfilment === 'retrait' && (
          <ThemedText type="small" themeColor="textSecondary">
            {t.orders.tracking.nothingToPayCounter}
          </ThemedText>
        )}
        {!isTerminal(order.status) &&
          order.fulfilment === 'livraison' &&
          order.paymentMethod !== 'especes' && (
            <ThemedText type="small" themeColor="textSecondary">
              {t.orders.tracking.nothingToPayCourier}
            </ThemedText>
          )}
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: {
    paddingHorizontal: ContainerMargin,
    paddingVertical: Spacing.three,
    gap: Spacing.three,
    maxWidth: MaxContentWidth,
    width: '100%',
    alignSelf: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  // The order number is the one thing on this screen that must never wrap: it
  // is what the patient reads out to support.
  headerId: { flexShrink: 0 },
  step: { flexDirection: 'row', gap: Spacing.three },
  stepRail: { alignItems: 'center' },
  dot: {
    width: 24,
    height: 24,
    borderRadius: Radius.full,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotCore: { width: 8, height: 8, borderRadius: Radius.full },
  check: { lineHeight: 14 },
  connector: { width: 2, flex: 1, minHeight: Spacing.four },
  stepBody: { flex: 1, gap: 2, paddingBottom: Spacing.three },
  stepHeading: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  stepLabel: { flexShrink: 1 },
});
