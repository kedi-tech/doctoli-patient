/**
 * The patient half of the mock API.
 *
 * It simulates the Mobile Money webhook here, and hands the human actors —
 * pharmacist, préparateur, courier — to `@/api/mock/simulation`, because the
 * patient's whole experience is waiting for other people, and a mock that
 * returns everything instantly hides every loading and empty state worth
 * designing.
 *
 * Each stand-in re-reads the order before acting and does nothing once the
 * order has moved on.
 */

import type {
  DirectOrderDraft,
  Eligibility,
  NewOrderDraft,
  PatientApi,
  PaymentIntent,
} from '@doctoli/domain/contract';
import { currentMockSession } from '@/api/mock/auth';
import { formularyFor } from '@doctoli/domain/demo-formulary';
import { getMember } from '@/api/mock/member';
import {
  allConsultations,
  createConsultation,
  getConsultation,
  markPrescriptionSent,
} from '@/api/mock/consultations';
import { simulatePharmacyResponse, simulatePreparation } from '@/api/mock/simulation';
import {
  allOrders,
  CATALOGUE,
  catalogueItem,
  CLINICS,
  CURRENT_PHARMACY_ID,
  getOrder,
  nextOrderId,
  PHARMACIES,
  pharmacyById,
  putOrder,
  toPatientView,
  transition,
  updateOrder,
} from '@/api/mock/store';
import { assertDirectOrderable } from '@doctoli/domain/catalogue';
import {
  encodeReceptionQr,
  RECEPTION_CODE_LENGTH,
  RECEPTION_TOKEN_TTL_MS,
} from '@doctoli/domain/checkpoint';
import { retraitCode } from '@doctoli/domain/retrait-code';
import { OrderKind, type PublicOrderId, type RequestedItem } from '@doctoli/domain/dto';
import { findBeneficiary, remainingCeiling, rightsAt } from '@doctoli/domain/coverage';
import { bps, gnf, NOT_COVERED, ZERO } from '@doctoli/domain/money';
import { OrderStatus } from '@doctoli/domain/order';
import type { QuoteLineId } from '@doctoli/domain/quote';

/** How long a pharmacy has to respond before the order re-routes. */
const PHARMACY_RESPONSE_WINDOW_MS = 15 * 60 * 1000;
/** How long the mock aggregator "takes" to call the webhook back. */
const WEBHOOK_MS = 4_000;

const payments = new Map<string, PaymentIntent>();

/**
 * The eligibility snapshot taken at submission: the beneficiary's rate, what
 * is left of the annual ceiling, and the insurer's formulary. The quote is
 * priced against it later — re-reading coverage at quote time would let a
 * ceiling that ran out in between silently change the price the patient was
 * already shown. A verified enrolled member wins over a legacy session policy.
 */
function coverageSnapshot(beneficiaryId: string | undefined) {
  const member = getMember();
  if (member && rightsAt(member, new Date()) === 'verifie') {
    const beneficiary =
      (beneficiaryId ? findBeneficiary(member, beneficiaryId) : undefined) ?? member.beneficiaries[0];
    if (beneficiary) {
      return {
        coverageRate: beneficiary.coverageRateBps,
        remainingCeiling: remainingCeiling(member),
        formulary: formularyFor(member.insurerId),
      };
    }
  }
  const insurance = currentMockSession()?.insurance;
  return {
    coverageRate: insurance ? bps(insurance.coverageRateBps) : NOT_COVERED,
    remainingCeiling: insurance?.remainingCeiling ?? ZERO,
    formulary: [],
  };
}

/** No prescription, no claim: nothing to snapshot. */
const UNCOVERED = { coverageRate: NOT_COVERED, remainingCeiling: ZERO, formulary: [] };

function randomDigits(length: number): string {
  return Array.from({ length }, () => Math.floor(Math.random() * 10)).join('');
}

export const mockPatientApi: PatientApi = {
  async checkEligibility(): Promise<Eligibility> {
    return {
      active: true,
      insurerName: 'ASCOMA Guinée',
      defaultCoverageRateBps: 8000,
      remainingCeiling: gnf(2_400_000),
    };
  },

  async listNearbyPharmacies() {
    return PHARMACIES;
  },

  async submitOrder(draft: NewOrderDraft) {
    const session = currentMockSession();
    const insurance = session?.insurance;
    const id = nextOrderId();

    putOrder({
      id,
      kind: OrderKind.ORDONNANCE,
      status: OrderStatus.EN_ATTENTE,
      createdAt: new Date(),
      pharmacyId: draft.pharmacyId,
      fulfilment: draft.fulfilment,
      paymentMethod: draft.paymentMethod ?? 'mobile_money',
      beneficiaryId: draft.beneficiaryId,
      prescriptionImageUris: draft.prescriptionImageUris,
      prescribingClinic: draft.prescribingClinic,
      patient: {
        fullName: session?.profile?.fullName ?? 'Patient',
        dateOfBirth: session?.profile?.dateOfBirth ?? new Date(1990, 0, 1),
        phone: session?.phone ?? '',
        insurerName: insurance?.insurerName,
        policyNumber: insurance?.policyNumber,
        memberNumber: insurance?.memberNumber,
      },
      ...coverageSnapshot(draft.beneficiaryId),
      // A pickup carries no address: the handover happens at the pharmacy.
      deliveryAddress: draft.fulfilment === 'livraison' ? draft.deliveryAddress : undefined,
      respondBy: new Date(Date.now() + PHARMACY_RESPONSE_WINDOW_MS),
      prescriptionViews: [],
    });

    simulatePharmacyResponse(id);
    return toPatientView(getOrder(id));
  },

  async listClinics() {
    return CLINICS;
  },

  async listCatalogue() {
    return CATALOGUE;
  },

  async submitDirectOrder(draft: DirectOrderDraft) {
    const session = currentMockSession();
    const id = nextOrderId();

    // The dispensing rule is re-checked here even though the basket screen
    // already refuses to add a listed medicine. "The client checked" is not
    // something a server may rely on, and this mock stands in for the server.
    const items: RequestedItem[] = draft.items.map((line) => {
      const item = catalogueItem(line.catalogueItemId);
      if (!item) throw new Error(`Unknown catalogue item ${line.catalogueItemId}`);
      assertDirectOrderable(item);
      return {
        catalogueItemId: item.id,
        label: item.label,
        quantity: line.quantity,
        indicativeUnitPrice: item.unitPrice,
        dispensingClass: item.dispensingClass,
      };
    });

    putOrder({
      id,
      kind: OrderKind.DIRECT,
      status: OrderStatus.EN_ATTENTE,
      createdAt: new Date(),
      pharmacyId: draft.pharmacyId,
      fulfilment: 'livraison',
      paymentMethod: 'mobile_money',
      prescriptionImageUris: [],
      requestedItems: items,
      patient: {
        fullName: session?.profile?.fullName ?? 'Patient',
        dateOfBirth: session?.profile?.dateOfBirth ?? new Date(1990, 0, 1),
        phone: session?.phone ?? '',
      },
      // No prescription, no claim: a direct basket is always paid in full,
      // whatever policy the patient holds.
      ...UNCOVERED,
      deliveryAddress: draft.deliveryAddress,
      respondBy: new Date(Date.now() + PHARMACY_RESPONSE_WINDOW_MS),
      prescriptionViews: [],
    });

    simulatePharmacyResponse(id);
    return toPatientView(getOrder(id));
  },

  async requestConsultation(draft) {
    const clinic = CLINICS.find((candidate) => candidate.id === draft.clinicId);
    return createConsultation(draft, clinic?.name ?? 'Clinique');
  },

  async listConsultations() {
    return allConsultations();
  },

  async getConsultation(id: string) {
    return getConsultation(id);
  },

  async orderFromPrescription(consultationId, pharmacyId, deliveryAddress) {
    const consultation = getConsultation(consultationId);
    const prescription = consultation.prescription;
    if (!prescription) throw new Error('Cette consultation n’a pas d’ordonnance');

    const session = currentMockSession();
    const insurance = session?.insurance;
    const id = nextOrderId();

    putOrder({
      id,
      kind: OrderKind.ORDONNANCE,
      status: OrderStatus.EN_ATTENTE,
      createdAt: new Date(),
      pharmacyId,
      fulfilment: 'livraison',
      paymentMethod: 'mobile_money',
      // Nothing to photograph: the ordonnance was issued electronically, and
      // the pharmacy reads its lines rather than an image of them.
      prescriptionImageUris: [],
      prescribingClinic: {
        id: 'cl-teleconsultation',
        name: prescription.clinicName,
        prescriberName: prescription.prescriberName,
      },
      patient: {
        fullName: session?.profile?.fullName ?? 'Patient',
        dateOfBirth: session?.profile?.dateOfBirth ?? new Date(1990, 0, 1),
        phone: session?.phone ?? '',
        insurerName: insurance?.insurerName,
        policyNumber: insurance?.policyNumber,
        memberNumber: insurance?.memberNumber,
      },
      ...coverageSnapshot(undefined),
      deliveryAddress,
      respondBy: new Date(Date.now() + PHARMACY_RESPONSE_WINDOW_MS),
      prescriptionViews: [],
    });

    markPrescriptionSent(consultationId, pharmacyById(pharmacyId).name, id);
    simulatePharmacyResponse(id);
    return toPatientView(getOrder(id));
  },

  async listOrders() {
    return allOrders().map(toPatientView);
  },

  async getOrder(id) {
    return toPatientView(getOrder(id));
  },

  async refuseLine(id, lineId: QuoteLineId) {
    const record = updateOrder(id, (current) =>
      current.quote
        ? {
            ...current,
            quote: {
              ...current.quote,
              lines: current.quote.lines.map((line) =>
                line.id === lineId ? { ...line, refusedByPatient: true } : line,
              ),
            },
          }
        : current,
    );
    return toPatientView(record);
  },

  async approveQuote(id) {
    // Locking the quote is what stops prices moving after acceptance.
    const record = updateOrder(id, (current) =>
      current.quote ? { ...current, quote: { ...current.quote, lockedAt: new Date() } } : current,
    );
    // Cash is paid at handover, so there is no webhook to wait for: an
    // accepted quote is what releases preparation.
    if (record.paymentMethod === 'especes') simulatePreparation(id);
    return toPatientView(record);
  },

  async payCoPay(id, provider) {
    const view = toPatientView(getOrder(id));
    if (!view.totals) throw new Error('Cannot pay an unquoted order');

    const reference = `MM-${randomDigits(8)}`;
    const intent: PaymentIntent = {
      reference,
      amount: view.totals.patientPaysNow,
      provider,
      status: 'pending',
    };
    payments.set(reference, intent);

    // Recorded against the order straight away, unconfirmed. A patient who
    // leaves this screen while the USSD prompt is still open comes back to
    // "paiement en cours", not to a second Payer button.
    updateOrder(id, (current) => ({
      ...current,
      payment: { reference, amount: intent.amount, initiatedAt: new Date() },
    }));

    // The aggregator's webhook lands a few seconds later, exactly as it will
    // in production — the handset's own answer never confirms a payment.
    setTimeout(() => {
      payments.set(reference, { ...intent, status: 'confirmed' });
      updateOrder(id, (current) => ({
        ...current,
        payment: current.payment
          ? { ...current.payment, confirmedAt: new Date() }
          : { reference, amount: intent.amount, initiatedAt: new Date(), confirmedAt: new Date() },
      }));
      // Confirmed funds are what release the stock, so this is the moment
      // preparation can start.
      simulatePreparation(id);
    }, WEBHOOK_MS);

    return intent;
  },

  async getPaymentStatus(reference) {
    const intent = payments.get(reference);
    if (!intent) throw new Error(`Unknown payment ${reference}`);
    return intent;
  },

  async cancelOrder(id) {
    return toPatientView(transition(id, OrderStatus.ANNULEE_PATIENT));
  },

  async requestReceptionToken(id) {
    const expiresAt = new Date(Date.now() + RECEPTION_TOKEN_TTL_MS);
    const receptionCode = randomDigits(RECEPTION_CODE_LENGTH);
    return {
      // The QR and the typed fallback carry the same code, so the courier's
      // scan and a dictated code authenticate the same way.
      qrPayload: encodeReceptionQr(id, receptionCode),
      receptionCode,
      expiresAt,
    };
  },
};

/**
 * The 6-digit code the patient reads out at the counter for a pickup order.
 * Stable per order, so reopening the screen shows the same digits.
 */
export function retraitCodeOf(orderId: PublicOrderId): string {
  return retraitCode(orderId);
}

/** The beneficiary a pickup order is for, so the counter QR names the right person. */
export function beneficiaryIdOf(orderId: PublicOrderId): string | undefined {
  return getOrder(orderId).beneficiaryId;
}

export { subscribe as subscribeToMockChanges } from '@/api/mock/store';

export { CURRENT_PHARMACY_ID };
