/**
 * Carries a prescription order from `order/new` through `order/pharmacy` to
 * `order/checkout`, where it is submitted. The reviewed prescription itself
 * stays in `prescription-flow`; this holds what the later screens add.
 * Plain module state with subscribers; no react-native import.
 */

import type { PrescribingClinic } from '@doctoli/domain/dto';

export type OrderFlow = {
  photos: string[];
  prescribingClinic?: PrescribingClinic;
  /** The beneficiary chosen in the pre-authorisation table (insured only). */
  beneficiaryId?: string;
  pharmacyId?: string;
};

let state: OrderFlow | null = null;
const listeners = new Set<() => void>();

export function getOrderFlow(): OrderFlow | null {
  return state;
}

export function subscribeOrderFlow(cb: () => void): () => void {
  listeners.add(cb);
  return () => void listeners.delete(cb);
}

function set(next: OrderFlow | null) {
  state = next;
  listeners.forEach((l) => l());
}

export function startOrderFlow(flow: OrderFlow): void {
  set(flow);
}

export function choosePharmacy(pharmacyId: string): void {
  if (state) set({ ...state, pharmacyId });
}

export function resetOrderFlow(): void {
  set(null);
}
