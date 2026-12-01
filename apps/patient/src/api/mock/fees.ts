/**
 * What the patient pays on top of their share. The PDF leaves the delivery
 * amount to be decided, so it lives in this one constant until it is.
 * Charged to the patient in full: insurers do not reimburse delivery.
 */

import { gnf } from '@doctoli/domain/money';

export const DELIVERY_FEE_DEMO = gnf(15_000);
