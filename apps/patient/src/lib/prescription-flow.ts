/**
 * Hands the prescription between `order/new` and `order/prescription-review`.
 * Plain module state with subscribers; no react-native import.
 */

import type { ReviewedPrescription } from '@/lib/prescription-review';

export type PrescriptionFlow = {
  /** The reading under review (edited in place by the review screen). */
  draft: ReviewedPrescription | null;
  /** Set when the patient confirms the review. */
  confirmed: boolean;
};

let state: PrescriptionFlow = { draft: null, confirmed: false };
const listeners = new Set<() => void>();

export function getFlow(): PrescriptionFlow {
  return state;
}

export function subscribeFlow(cb: () => void): () => void {
  listeners.add(cb);
  return () => void listeners.delete(cb);
}

function set(next: PrescriptionFlow) {
  state = next;
  listeners.forEach((l) => l());
}

export function startReview(draft: ReviewedPrescription): void {
  set({ draft, confirmed: false });
}

export function confirmReview(draft: ReviewedPrescription): void {
  set({ draft, confirmed: true });
}

export function resetFlow(): void {
  set({ draft: null, confirmed: false });
}
