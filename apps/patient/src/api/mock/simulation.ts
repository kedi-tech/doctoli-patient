/**
 * The actors an order waits on, for builds where nobody is playing them.
 *
 * A patient's experience of DÔCTÔLI is almost entirely waiting for other
 * people: a pharmacist to price the ordonnance, a préparateur to pack it, a
 * courier to ride across Conakry and scan at the door. Those people have their
 * own apps (pharmacy, courier), but each app runs its own mock data until the
 * backend exists, so nothing they do reaches this one. Without these stand-ins
 * an order submitted on a phone sits at EN_ATTENTE for ever and the tracker
 * never moves — which is exactly the part of the product worth looking at.
 *
 * Every one of these is a **development stand-in and nothing more**. They live
 * in their own module, they are only ever wired in from the mock API, and each
 * re-reads the order before acting and does nothing once it has moved on.
 * Deleting this file is what "the real backend arrived" looks like.
 */

import {
  catalogueItem,
  DELIVERY_FEE,
  getOrder,
  notify,
  QUOTE_TTL_MS,
  transition,
  updateOrder,
} from '@/api/mock/store';
import { OrderKind, type PublicOrderId } from '@doctoli/domain/dto';
import { gnf, NOT_COVERED } from '@doctoli/domain/money';
import { formularyLine } from '@doctoli/domain/pre-authorisation';
import { assertTransitionFor, OrderStatus } from '@doctoli/domain/order';
import type { Quote, QuoteLine } from '@doctoli/domain/quote';

/** How long the pharmacy "takes" to price an ordonnance and send the devis. */
const QUOTE_MS = 12_000;
/** How long the préparateur "takes" to pack the sealed bag once paid. */
const PREPARATION_MS = 10_000;
/** How long the courier "takes" to reach the pharmacy and scan the label. */
const PICKUP_MS = 8_000;
/** How long the ride across town "takes" before the reception scan. */
const RIDE_MS = 12_000;

/**
 * What the simulated pharmacist puts on an ordonnance it cannot actually read.
 * Two lines rather than one, and deliberately of different coverage, because a
 * quote where every line behaves the same never exercises the breakdown the
 * patient is meant to understand.
 */
const SIMULATED_PRESCRIPTION = [
  { catalogueItemId: 'cat-amox-500', quantity: 1, covered: true },
  { catalogueItemId: 'cat-para-500', quantity: 2, covered: false },
] as const;

/**
 * Runs `act` after `ms`, swallowing the case where the order has moved on in
 * the meantime. A stand-in that throws inside a timer would take the app down
 * with it, and none of this is load-bearing enough to be worth that.
 */
function later(ms: number, act: () => void): void {
  setTimeout(() => {
    try {
      act();
    } catch {
      // The order was cancelled, refused, or advanced by a real actor. Either
      // way this stand-in has nothing left to do.
    }
  }, ms);
}

/* ------------------------------------------------------------- the pharmacy */

function simulatedLines(id: PublicOrderId): QuoteLine[] {
  const record = getOrder(id);

  // A direct basket is already priced: the patient chose the items, so the
  // "quote" is those lines at the catalogue price, uncovered as ever.
  if (record.kind === OrderKind.DIRECT) {
    return (record.requestedItems ?? []).map((item, index) => ({
      id: `ln-${index + 1}`,
      label: item.label,
      quantity: item.quantity,
      unitPrice: item.indicativeUnitPrice,
      coverageRate: NOT_COVERED,
    }));
  }

  return SIMULATED_PRESCRIPTION.flatMap((line, index) => {
    const item = catalogueItem(line.catalogueItemId);
    if (!item) return [];
    // An enrolled member's order carries the insurer's formulary: the stand-in
    // prices from it, like the counter does, so the quote matches the
    // pre-authorisation the patient saw. A legacy policy has no formulary.
    const coverage =
      record.formulary.length > 0
        ? formularyLine(item.id, record.formulary, { coverageRateBps: record.coverageRate })
        : { coverageRate: line.covered ? record.coverageRate : NOT_COVERED };
    return [
      {
        id: `ln-${index + 1}`,
        label: item.label,
        quantity: line.quantity,
        unitPrice: item.unitPrice,
        ...coverage,
      },
    ];
  });
}

/**
 * The pharmacy prices the order and sends the devis — unless the order already
 * has one, in which case this does nothing.
 */
export function simulatePharmacyResponse(id: PublicOrderId): void {
  later(QUOTE_MS, () => {
    const record = getOrder(id);
    if (record.status !== OrderStatus.EN_ATTENTE || record.quote) return;

    const quote: Quote = {
      lines: simulatedLines(id),
      // Pickup has no courier, so nothing to charge for one.
      deliveryFee: record.fulfilment === 'livraison' ? DELIVERY_FEE : gnf(0),
      expiresAt: new Date(Date.now() + QUOTE_TTL_MS),
    };

    updateOrder(id, (current) => ({ ...current, quote, respondBy: undefined }));
  });
}

/**
 * The préparateur packs the bag once the money has landed. Gated on the
 * payment for the same reason the counter is: stock is committed against
 * confirmed funds, never against a patient's intention to pay.
 */
export function simulatePreparation(id: PublicOrderId): void {
  later(PREPARATION_MS, () => {
    const record = getOrder(id);
    if (record.status !== OrderStatus.EN_ATTENTE) return;
    // Cash is settled at handover; every other order waits on confirmed funds.
    const paid = record.paymentMethod === 'especes' ? !!record.quote?.lockedAt : !!record.payment?.confirmedAt;
    if (!paid) return;

    transition(id, OrderStatus.PREPARE);
    // A pickup order waits at the counter; only a delivery dispatches a courier.
    if (record.fulfilment === 'livraison') simulateDelivery(id);
  });
}

/* -------------------------------------------------------------- the courier */

/**
 * The courier's two checkpoint scans, which are the only things that move an
 * order once it is packed: the label at the pharmacy, then the patient's
 * rotating QR at the door.
 *
 * The second scan is simulated here rather than left to the patient's
 * reception screen on purpose — checkpoint 2 is the *courier's* action, and a
 * patient app that could mark its own order delivered would be forging the
 * evidence the insurer pays against.
 */
export function simulateDelivery(id: PublicOrderId): void {
  later(PICKUP_MS, () => {
    if (getOrder(id).status !== OrderStatus.PREPARE) return;

    updateOrder(id, (current) => ({
      ...current,
      courier: { firstName: 'Mamadou', vehicle: 'Moto — Yamaha rouge' },
    }));
    transition(id, OrderStatus.EN_COURS_DE_LIVRAISON);
    notify();

    later(RIDE_MS, () => {
      if (getOrder(id).status !== OrderStatus.EN_COURS_DE_LIVRAISON) return;
      transition(id, OrderStatus.LIVRE);
      notify();
    });
  });
}

/* -------------------------------------------------------------- the counter */

/**
 * Development only: the pharmacist hands a prepared pickup order over at the
 * counter, after checking the member QR or the 6-digit code. Moves the order
 * PREPARE → LIVRE through the pickup transition, which the store refuses for a
 * delivery order.
 */
export function simulateCounterHandover(id: PublicOrderId): void {
  const record = getOrder(id);
  assertTransitionFor('retrait', record.status, OrderStatus.LIVRE);
  if (record.fulfilment !== 'retrait') throw new Error(`${id} is not a pickup order`);
  transition(id, OrderStatus.LIVRE);
}
