/**
 * The tracker's milestones per fulfilment. A pickup order never meets a
 * courier, so it goes straight from prepared to handed over at the counter.
 * No react-native import.
 */

import { OrderStatus, TRACKER_STEPS, type Fulfilment, type TrackerStep } from '@doctoli/domain/order';

const RETRAIT_STEPS: readonly TrackerStep[] = TRACKER_STEPS.filter(
  (step) => step !== OrderStatus.EN_COURS_DE_LIVRAISON,
);

export function trackerStepsFor(fulfilment: Fulfilment): readonly TrackerStep[] {
  return fulfilment === 'retrait' ? RETRAIT_STEPS : TRACKER_STEPS;
}

/** Position of `status` on this fulfilment's tracker, or -1 off its happy path. */
export function trackerIndexFor(fulfilment: Fulfilment, status: OrderStatus): number {
  return (trackerStepsFor(fulfilment) as readonly string[]).indexOf(status);
}
