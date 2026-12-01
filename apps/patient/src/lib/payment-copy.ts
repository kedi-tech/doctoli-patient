/**
 * Which payment wording applies to an order. What the patient is told about
 * paying depends on two choices: Mobile Money or cash at handover, and
 * pickup or delivery. A cash order must never read "nothing to pay at the
 * door", and a pickup order must never mention delivery. The four variants
 * live in `orders.paymentCopy` in each language. No react-native import.
 */

import type { PaymentMethod } from '@doctoli/domain/dto';
import type { Fulfilment } from '@doctoli/domain/order';

export type PaymentCopyKey =
  | 'mobileMoneyLivraison'
  | 'mobileMoneyRetrait'
  | 'especesLivraison'
  | 'especesRetrait';

/** An absent method is Mobile Money, the only method before it was a choice. */
export function paymentCopyKey(method: PaymentMethod | undefined, fulfilment: Fulfilment): PaymentCopyKey {
  const cash = method === 'especes';
  if (fulfilment === 'retrait') return cash ? 'especesRetrait' : 'mobileMoneyRetrait';
  return cash ? 'especesLivraison' : 'mobileMoneyLivraison';
}
