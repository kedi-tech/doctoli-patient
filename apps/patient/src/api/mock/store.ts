/**
 * The mock's database.
 *
 * This is the one place in the app where a *whole* order exists. `@doctoli/domain/dto`
 * deliberately has no `Order` type, because no client may hold one — but the
 * server does, and for now this mock is the server. The role views below are
 * built here, by projection, exactly as the Node API will build them: each
 * role gets a genuinely different, smaller object rather than the full record
 * with fields blanked out.
 *
 * If you are looking for the enforcement of the §E privacy rule, it is the
 * `to*View` functions. Nothing else hands a record out.
 */

import { DispensingClass, type CatalogueItem } from '@doctoli/domain/catalogue';
import {
  OrderKind,
  publicOrderId,
  type DeliveryAddress,
  type OrderEvent,
  type PatientOrderDestination,
  type PatientOrderView,
  type PaymentMethod,
  type PharmacySummary,
  type PrescribingClinic,
  type PublicOrderId,
  type RequestedItem,
} from '@doctoli/domain/dto';
import { gnf, type Bps, type Gnf } from '@doctoli/domain/money';
import { assertTransitionFor, OrderStatus, type Fulfilment } from '@doctoli/domain/order';
import type { FormularyEntry } from '@doctoli/domain/pre-authorisation';
import { totalQuote, type Quote } from '@doctoli/domain/quote';

import { DELIVERY_FEE_DEMO } from '@/api/mock/fees';
import { seedNetwork } from '@/api/mock/network';

export const PHARMACIES: PharmacySummary[] = [
  {
    // Same id, name and place as the patient network seed and the pharmacy app.
    id: 'est-pha-kaloum',
    name: 'Pharmacie Démo du Port',
    location: { latitude: 9.5142, longitude: -13.7061 },
    addressDescription: 'Boulevard du Commerce, Kaloum',
  },
  {
    id: 'ph-madina',
    name: 'Pharmacie Madina Centre',
    location: { latitude: 9.5551, longitude: -13.6689 },
    addressDescription: 'Marché de Madina, face à la mosquée',
  },
  {
    id: 'ph-ratoma',
    name: 'Pharmacie Ratoma',
    location: { latitude: 9.5951, longitude: -13.6412 },
    addressDescription: 'Route Le Prince, Ratoma',
  },
];

/** The pharmacy the mock routes orders to. */
export const CURRENT_PHARMACY_ID = 'est-pha-kaloum';

/** How long a sent quote stays honourable before the order expires. */
export const QUOTE_TTL_MS = 60 * 60 * 1000;

/** Charged to the patient in full; insurers do not reimburse delivery. */
export const DELIVERY_FEE = DELIVERY_FEE_DEMO;

/**
 * The clinics an insurer here recognises. A patient may still name one that is
 * not on the list — plenty of legitimate prescriptions come from cabinets that
 * have no platform account — which is what `freeTextName` is for.
 */
export const CLINICS: PrescribingClinic[] = [
  { id: 'cl-ambroise', name: 'Clinique Ambroise Paré' },
  { id: 'cl-pasteur', name: 'Polyclinique Pasteur' },
  { id: 'cl-donka', name: 'CHU Donka — Consultations externes' },
  { id: 'cl-jean-paul', name: 'Clinique Jean-Paul II' },
];

/**
 * What the pharmacy stocks. Prescription-only rows are present on purpose:
 * a patient searching for one must be told it needs an ordonnance, not shown
 * an empty result. `assertDirectOrderable` is what stops them being bought.
 */
export const CATALOGUE: CatalogueItem[] = [
  {
    id: 'cat-para-500',
    label: 'Paracétamol 500mg — boîte de 20',
    activeIngredient: 'paracétamol',
    form: 'comprimé',
    dispensingClass: DispensingClass.LIBRE,
    unitPrice: gnf(12_000),
    inStock: true,
    shortIndication: 'Douleurs et fièvre',
  },
  {
    id: 'cat-ibu-400',
    label: 'Ibuprofène 400mg — boîte de 20',
    activeIngredient: 'ibuprofène',
    form: 'comprimé',
    dispensingClass: DispensingClass.LIBRE,
    unitPrice: gnf(18_000),
    inStock: true,
    shortIndication: 'Douleurs et inflammation',
  },
  {
    id: 'cat-sro',
    label: 'SRO — sachets de réhydratation (×10)',
    activeIngredient: 'sels de réhydratation orale',
    form: 'sachet',
    dispensingClass: DispensingClass.LIBRE,
    unitPrice: gnf(9_000),
    inStock: true,
    shortIndication: 'Diarrhée, déshydratation',
  },
  {
    id: 'cat-tdr-palu',
    label: 'Test rapide paludisme (TDR)',
    activeIngredient: 'test de diagnostic rapide',
    form: 'dispositif',
    dispensingClass: DispensingClass.LIBRE,
    unitPrice: gnf(25_000),
    inStock: true,
    shortIndication: 'Dépistage du paludisme à domicile',
  },
  {
    id: 'cat-betadine',
    label: 'Povidone iodée 10% — flacon 125ml',
    activeIngredient: 'povidone iodée',
    form: 'pommade',
    dispensingClass: DispensingClass.LIBRE,
    unitPrice: gnf(22_000),
    inStock: true,
    shortIndication: 'Antiseptique, plaies superficielles',
  },
  {
    id: 'cat-vitc',
    label: 'Vitamine C 500mg — boîte de 20',
    activeIngredient: 'acide ascorbique',
    form: 'comprimé',
    dispensingClass: DispensingClass.LIBRE,
    unitPrice: gnf(8_000),
    inStock: false,
    shortIndication: 'Fatigue passagère',
  },
  {
    id: 'cat-amox-500',
    label: 'Amoxicilline 500mg — boîte de 12',
    activeIngredient: 'amoxicilline',
    form: 'gélule',
    dispensingClass: DispensingClass.LISTE_I,
    unitPrice: gnf(45_000),
    inStock: true,
  },
  {
    id: 'cat-arte',
    label: 'Artéméther/Luméfantrine 20/120 — boîte de 24',
    activeIngredient: 'artéméther luméfantrine',
    form: 'comprimé',
    dispensingClass: DispensingClass.LISTE_I,
    unitPrice: gnf(38_000),
    inStock: true,
  },
  {
    id: 'cat-amlo',
    label: 'Amlodipine 5mg — boîte de 30',
    activeIngredient: 'amlodipine',
    form: 'comprimé',
    dispensingClass: DispensingClass.LISTE_I,
    unitPrice: gnf(52_000),
    inStock: true,
  },
];

export function catalogueItem(id: string): CatalogueItem | undefined {
  return CATALOGUE.find((item) => item.id === id);
}

export type PrescriptionViewEvent = {
  staffName: string;
  viewedAt: Date;
};

/** The full internal order. Never leaves this module un-projected. */
export type OrderRecord = {
  id: PublicOrderId;
  kind: OrderKind;
  status: OrderStatus;
  createdAt: Date;
  /**
   * Every status this order has held, oldest first, appended by `transition`
   * and by nothing else. Kept as a list rather than a set of `preparedAt`,
   * `deliveredAt` columns because a status can recur — a failed delivery that
   * is re-attempted passes through EN_COURS_DE_LIVRAISON twice, and both
   * attempts are things the patient and the insurer may need to see.
   */
  timeline: OrderEvent[];
  pharmacyId: string;
  /** Collected at the counter, or delivered by a courier. */
  fulfilment: Fulfilment;
  /** How the patient settles their share: Mobile Money, or cash at handover. */
  paymentMethod: PaymentMethod;
  /** The insured beneficiary the prescription is for, when coverage is claimed. */
  beneficiaryId?: string;
  prescriptionImageUris: string[];
  prescribingClinic?: PrescribingClinic;
  /** Present on the direct path only. */
  requestedItems?: RequestedItem[];
  patient: {
    fullName: string;
    dateOfBirth: Date;
    phone: string;
    insurerName?: string;
    policyNumber?: string;
    memberNumber?: string;
  };
  /** The eligibility snapshot taken at submission. Zero when uninsured. */
  coverageRate: Bps;
  /**
   * What was left of the member's annual ceiling at submission; zero when
   * uninsured. The quote is capped by it, exactly as the pharmacy's invoice is.
   */
  remainingCeiling: Gnf;
  /** The insurer's formulary at submission; empty when uninsured. */
  formulary: FormularyEntry[];
  /** The door, for a delivery. A pickup has none. */
  deliveryAddress?: DeliveryAddress;
  quote?: Quote;
  respondBy?: Date;
  courier?: { firstName: string; vehicle: string };
  /**
   * Written the moment the patient sends the Mobile Money request, not when
   * the money lands: `confirmedAt` is what separates "asked" from "paid".
   * Without the pending record there is a window in which a patient who has
   * already tapped Payer is shown the pay button again, and pays twice.
   */
  payment?: { reference: string; amount: Gnf; initiatedAt: Date; confirmedAt?: Date };
  /** Every prescription-image view, so a patient can be shown who looked. */
  prescriptionViews: PrescriptionViewEvent[];
};

const orders = new Map<PublicOrderId, OrderRecord>();
const subscribers = new Set<() => void>();
let sequence = 4416;

export function nextOrderId(): PublicOrderId {
  return publicOrderId(`DOC-${++sequence}`);
}

export function notify(): void {
  subscribers.forEach((fn) => fn());
}

export function subscribe(fn: () => void): () => void {
  subscribers.add(fn);
  return () => {
    subscribers.delete(fn);
  };
}

/**
 * Takes a record without its timeline and opens one, so that no caller can
 * create an order whose history starts empty — the first thing that happened
 * to every order is that it was received.
 */
export function putOrder(record: Omit<OrderRecord, 'timeline'>): void {
  orders.set(record.id, {
    ...record,
    timeline: [{ status: record.status, at: record.createdAt }],
  });
  notify();
}

export function getOrder(id: PublicOrderId): OrderRecord {
  const record = orders.get(id);
  if (!record) throw new Error(`Unknown order ${id}`);
  return record;
}

export function allOrders(): OrderRecord[] {
  return [...orders.values()].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
}

export function updateOrder(
  id: PublicOrderId,
  fn: (record: OrderRecord) => OrderRecord,
): OrderRecord {
  const updated = fn(getOrder(id));
  orders.set(id, updated);
  notify();
  return updated;
}

/**
 * Moves an order, refusing any transition the state machine does not allow,
 * and stamping the move on its timeline. This is the only function that writes
 * `status`, which is what makes the timeline complete by construction rather
 * than by everyone remembering to append to it.
 */
export function transition(id: PublicOrderId, to: OrderStatus): OrderRecord {
  const record = getOrder(id);
  // Per fulfilment: a pickup order goes PREPARE → LIVRE at the counter and
  // never meets a courier; a delivery order cannot skip the courier.
  assertTransitionFor(record.fulfilment, record.status, to);
  return updateOrder(id, (current) => ({
    ...current,
    status: to,
    timeline: [...current.timeline, { status: to, at: new Date() }],
  }));
}

/** The partner-network pharmacies, as the summary an order carries. */
function networkPharmacy(id: string): PharmacySummary | undefined {
  const found = seedNetwork().find((e) => e.kind === 'pharmacie' && e.id === id);
  return found
    ? { id: found.id, name: found.name, location: found.location, addressDescription: found.address }
    : undefined;
}

export function pharmacyById(id: string): PharmacySummary {
  return PHARMACIES.find((p) => p.id === id) ?? networkPharmacy(id) ?? PHARMACIES[0];
}

/* ------------------------------------------------------- role projections */

export function toPatientView(record: OrderRecord): PatientOrderView {
  return {
    ...destinationOf(record),
    role: 'patient',
    id: record.id,
    kind: record.kind,
    deliveryFee: record.fulfilment === 'livraison' ? DELIVERY_FEE : undefined,
    paymentMethod: record.paymentMethod,
    status: record.status,
    createdAt: record.createdAt,
    timeline: record.timeline,
    pharmacy: pharmacyById(record.pharmacyId),
    prescriptionImageUris: record.prescriptionImageUris,
    prescribingClinic: record.prescribingClinic,
    requestedItems: record.requestedItems,
    quote: record.quote,
    // Capped by the ceiling snapshot: the share the patient is shown is the one
    // the pharmacy invoices the insurer against.
    totals: record.quote ? totalQuote(record.quote, { remaining: record.remainingCeiling }) : undefined,
    // `initiatedAt` stays server-side: the patient needs to know a payment is
    // outstanding, not when the record was opened.
    payment: record.payment
      ? {
          reference: record.payment.reference,
          amount: record.payment.amount,
          confirmedAt: record.payment.confirmedAt,
        }
      : undefined,
    courier: record.courier,
  };
}

/** A delivery carries its door; a pickup carries no address at all. */
function destinationOf(record: OrderRecord): PatientOrderDestination {
  if (record.fulfilment === 'retrait') return { fulfilment: 'retrait' };
  if (!record.deliveryAddress) throw new Error(`Delivery order ${record.id} has no address`);
  return { fulfilment: 'livraison', deliveryAddress: record.deliveryAddress };
}

/** Whether this order carries any insurer coverage at all. */
export function isInsured(record: OrderRecord): boolean {
  return record.coverageRate > 0;
}

/**
 * Fingerprints of prescriptions already submitted, for duplicate detection.
 * Mock memory only: gone on restart, like every other order here.
 */
const seenFingerprints = new Set<string>();

export function getSeenFingerprints(): ReadonlySet<string> {
  return seenFingerprints;
}

export function markFingerprintSeen(fp: string): void {
  seenFingerprints.add(fp);
}
