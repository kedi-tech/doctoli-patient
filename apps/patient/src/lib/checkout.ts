/**
 * Pure helpers for the checkout screen. No react-native import.
 */

import { addGnf, type Gnf } from '@doctoli/domain/money';
import type { Fulfilment } from '@doctoli/domain/order';

/** The patient's estimated outlay: their share, plus the delivery fee for livraison only. */
export function checkoutTotal(patientShare: Gnf, fulfilment: Fulfilment, deliveryFee: Gnf): Gnf {
  return fulfilment === 'livraison' ? addGnf(patientShare, deliveryFee) : patientShare;
}
