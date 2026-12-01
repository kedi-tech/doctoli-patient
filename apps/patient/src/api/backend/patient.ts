/**
 * `PatientApi` against the real server (FRONTEND-API §4.2, §5.3).
 *
 * Every order view comes back from the server and is converted once, in
 * `toPatientOrderView`. Nothing about money, rights or state is decided here.
 */

import type { InsuredMember } from '@doctoli/domain/coverage';
import type {
  DirectOrderDraft,
  Eligibility,
  NewOrderDraft,
  PatientApi,
  PaymentIntent,
} from '@doctoli/domain/contract';
import type { ConsultationView } from '@doctoli/domain/consultation';
import { distanceMetres } from '@doctoli/domain/checkpoint';
import type { DeliveryAddress, GeoPoint, PatientOrderView, PublicOrderId } from '@doctoli/domain/dto';
import { gnf } from '@doctoli/domain/money';

import { cache, refreshMember } from './cache';
import { http, intents } from './http';
import {
  consultationSymptoms,
  fromDeliveryAddress,
  toCatalogueItem,
  toConsultation,
  toDay,
  toDate,
  toMember,
  toPatientOrderView,
  toPharmacySummary,
  toPrescribingClinic,
} from './mappers';
import type { WireEstablishment, WireOrder, WireStockRow } from './wire';

/* ------------------------------------------------------------ change feed */

/**
 * The mock pushed a change on every write; the server cannot. Screens that
 * subscribe get a tick every few seconds while they are mounted, and one
 * straight after each write the app makes, so the order tracker follows the
 * pharmacy and the courier without a socket.
 */
const listeners = new Set<() => void>();
let ticker: ReturnType<typeof setInterval> | undefined;
const POLL_MS = 5_000;

export function subscribeChanges(cb: () => void): () => void {
  listeners.add(cb);
  ticker ??= setInterval(() => listeners.forEach((l) => l()), POLL_MS);
  return () => {
    listeners.delete(cb);
    if (listeners.size === 0 && ticker) {
      clearInterval(ticker);
      ticker = undefined;
    }
  };
}

function changed() {
  listeners.forEach((l) => l());
}

/* --------------------------------------------------------------- helpers */

/** What the server said about each order last, for the screens that need more than the view. */
const lastSeen = new Map<string, WireOrder>();

function view(order: WireOrder): PatientOrderView {
  lastSeen.set(order.id, order);
  return toPatientOrderView(order);
}

const path = (id: string) => `/patient/orders/${encodeURIComponent(id)}`;

/** The server asks for a commune; the nearest partner establishment's is the best guess. */
function communeNear(pin: GeoPoint): string {
  let best: { commune: string; d: number } | undefined;
  for (const e of cache.rawNetwork()) {
    const d = distanceMetres(pin, { latitude: e.location.lat, longitude: e.location.lng });
    if (!best || d < best.d) best = { commune: e.commune, d };
  }
  return best?.commune ?? 'Conakry';
}

function address(a: DeliveryAddress) {
  return fromDeliveryAddress(a, communeNear(a.pin));
}

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

/** A local photo as a data URL (FRONTEND-API §5.1). Undefined if it cannot be read or is too big. */
async function toDataUrl(uri: string | undefined): Promise<string | undefined> {
  if (!uri) return undefined;
  if (uri.startsWith('data:')) return uri;
  try {
    const blob = await (await fetch(uri)).blob();
    if (blob.size > MAX_IMAGE_BYTES) return undefined;
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(blob);
    });
  } catch {
    return undefined;
  }
}

function toIntent(raw: unknown, fallbackAmount: number): PaymentIntent {
  const p = (raw ?? {}) as Record<string, unknown>;
  const status = String(p.status ?? p.paymentStatus ?? 'en_attente');
  return {
    reference: String(p.reference ?? ''),
    amount: gnf(typeof p.amount === 'number' ? p.amount : fallbackAmount),
    provider: p.provider === 'mtn_momo' ? 'mtn_momo' : 'orange_money',
    status:
      status === 'confirme' || status === 'encaisse' || status === 'SUCCESS'
        ? 'confirmed'
        : status === 'echoue' || status === 'FAILED'
          ? 'failed'
          : 'pending',
  };
}

const paymentOrders = new Map<string, string>();

/* ------------------------------------------------------------------- api */

export const backendPatientApi: PatientApi = {
  async checkEligibility(): Promise<Eligibility> {
    const raw = await http.get<Record<string, unknown>>('/patient/eligibility');
    const member = cache.member();
    const holder = member?.beneficiaries[0];
    return {
      active: raw.insured === true && (raw.rights === 'verifie' || raw.rights == null),
      insurerName: String(raw.insurerName ?? member?.insurerName ?? ''),
      defaultCoverageRateBps: Number(raw.coverageRateBps ?? holder?.coverageRateBps ?? 0),
      remainingCeiling: typeof raw.remainingCeiling === 'number' ? gnf(raw.remainingCeiling) : undefined,
    };
  },

  async listNearbyPharmacies(near) {
    const rows = await http.get<WireEstablishment[]>('/patient/pharmacies/nearby', {
      query: { lat: near.latitude, lng: near.longitude },
    });
    return rows.map(toPharmacySummary);
  },

  async listClinics() {
    const rows = await http.get<WireEstablishment[]>('/patient/clinics');
    return rows.map(toPrescribingClinic);
  },

  async submitOrder(draft: NewOrderDraft) {
    const rx = draft.prescription;
    if (!rx || rx.lines.length === 0) {
      throw new Error('Ordonnance sans ligne : relisez-la avant de l’envoyer.');
    }
    const body = {
      pharmacyId: draft.pharmacyId,
      fulfilment: draft.fulfilment,
      paymentMethod: draft.paymentMethod ?? 'mobile_money',
      beneficiaryId: draft.beneficiaryId,
      deliveryAddress: draft.fulfilment === 'livraison' ? address(draft.deliveryAddress) : undefined,
      prescription: {
        source: 'photo' as const,
        prescriberEstablishmentId: rx.prescriberEstablishmentId ?? draft.prescribingClinic?.id,
        prescriberName: rx.prescriberName.slice(0, 120) || draft.prescribingClinic?.prescriberName || 'Inconnu',
        issuedAt: rx.issuedAt.toISOString(),
        lines: rx.lines.slice(0, 30).map((l) => ({
          catalogueItemId: l.catalogueItemId,
          name: l.name.slice(0, 160),
          quantity: l.quantity,
          dosage: l.dosage?.slice(0, 160) || undefined,
        })),
        image: await toDataUrl(draft.prescriptionImageUris[0]),
      },
    };
    const created = await intents.run(`order:${JSON.stringify({ ...body, prescription: { ...body.prescription, image: undefined } })}`, (key) =>
      http.post<WireOrder>('/patient/orders', body, { idempotencyKey: key }),
    );
    changed();
    return view(created);
  },

  async listCatalogue(pharmacyId) {
    const rows = await http.get<WireStockRow[]>(`/patient/pharmacies/${encodeURIComponent(pharmacyId)}/stock`);
    return rows.map(toCatalogueItem);
  },

  async submitDirectOrder(draft: DirectOrderDraft) {
    const body = {
      pharmacyId: draft.pharmacyId,
      fulfilment: 'livraison' as const,
      paymentMethod: 'mobile_money' as const,
      deliveryAddress: address(draft.deliveryAddress),
      items: draft.items,
    };
    const created = await intents.run(`direct:${JSON.stringify(body)}`, (key) =>
      http.post<WireOrder>('/patient/orders/direct', body, { idempotencyKey: key }),
    );
    changed();
    return view(created);
  },

  async requestConsultation(draft) {
    const motive = draft.description.trim().split(/[.\n]/)[0]!.slice(0, 255) || 'Téléconsultation';
    const created = await http.post<unknown>('/patient/consultations', {
      clinicId: draft.clinicId,
      motive,
      symptoms: consultationSymptoms(draft),
    });
    changed();
    const mapped = toConsultation(created, clinicNames());
    if (!mapped) throw new Error('Réponse inattendue du serveur.');
    return mapped;
  },

  async listConsultations() {
    const rows = await http.get<unknown[]>('/patient/consultations');
    const names = clinicNames();
    return rows
      .flatMap((r) => toConsultation(r, names) ?? [])
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  },

  async getConsultation(id) {
    const raw = await http.get<unknown>(`/patient/consultations/${encodeURIComponent(id)}`);
    const mapped = toConsultation(raw, clinicNames());
    if (!mapped) throw new Error(`Téléconsultation ${id} introuvable.`);
    return mapped;
  },

  async orderFromPrescription(consultationId, pharmacyId, deliveryAddress) {
    const consultation: ConsultationView = await backendPatientApi.getConsultation(consultationId);
    const prescriptionId = consultation.prescription?.id;
    if (!prescriptionId) throw new Error('Cette consultation n’a pas d’ordonnance');
    const body = {
      pharmacyId,
      fulfilment: 'livraison' as const,
      paymentMethod: 'mobile_money' as const,
      deliveryAddress: address(deliveryAddress),
      prescription: { prescriptionId },
    };
    const created = await intents.run(`erx:${prescriptionId}:${pharmacyId}`, (key) =>
      http.post<WireOrder>('/patient/orders', body, { idempotencyKey: key }),
    );
    changed();
    return view(created);
  },

  async listOrders() {
    const rows = await http.get<WireOrder[]>('/patient/orders');
    return rows.map(view);
  },

  async getOrder(id) {
    return view(await http.get<WireOrder>(path(id)));
  },

  async refuseLine(id, lineId) {
    const order = await http.post<WireOrder>(`${path(id)}/lines/${encodeURIComponent(lineId)}/refuse`);
    changed();
    return view(order);
  },

  async approveQuote(id) {
    // Mobile Money starts here, server-side (FRONTEND-API §5.3): the key is
    // kept until the call succeeds, so a retry never pays twice.
    const res = await intents.run(`approve:${id}`, (key) =>
      http.post<WireOrder | { order: WireOrder }>(`${path(id)}/approve-quote`, undefined, { idempotencyKey: key }),
    );
    changed();
    const order = 'order' in res ? res.order : res;
    return view(order);
  },

  async payCoPay(id) {
    // The payment was launched by approve-quote; this reads where it stands.
    // Provider and wallet are chosen in the operator's USSD prompt.
    const raw = await http.get<unknown>(`${path(id)}/payment`);
    const order = lastSeen.get(id);
    const intent = toIntent(raw, order?.quote?.patientShare ?? 0);
    if (intent.reference) paymentOrders.set(intent.reference, id);
    return intent;
  },

  async getPaymentStatus(reference) {
    const orderId = paymentOrders.get(reference);
    if (!orderId) throw new Error(`Paiement ${reference} inconnu.`);
    const raw = await http.get<unknown>(`${path(orderId)}/payment`);
    return toIntent(raw, lastSeen.get(orderId)?.quote?.patientShare ?? 0);
  },

  async cancelOrder(id) {
    const order = await http.post<WireOrder>(`${path(id)}/cancel`);
    changed();
    return view(order);
  },

  async requestReceptionToken(id) {
    const raw = await http.get<Record<string, unknown>>(`${path(id)}/reception-token`);
    const qr = String(raw.qr ?? raw.qrPayload ?? raw.payload ?? '');
    const code = String(raw.code ?? raw.receptionCode ?? qr.split(':').at(-1) ?? '');
    return {
      qrPayload: qr,
      receptionCode: code,
      expiresAt: toDate(raw.expiresAt) ?? new Date(Date.now() + 30_000),
    };
  },
};

function clinicNames(): ReadonlyMap<string, string> {
  return new Map(cache.rawNetwork().map((e) => [e.id, e.name]));
}

/* ------------------------------------------------- outside the contract */

/** The counter code for a pickup order; random and server-held (FRONTEND-API §6). */
export async function fetchRetraitCode(id: PublicOrderId): Promise<string> {
  const raw = await http.get<Record<string, unknown>>(`${path(id)}/retrait-code`);
  return String(raw.code ?? raw.retraitCode ?? '');
}

/** The beneficiary an order is for, from the last server answer. */
export function beneficiaryOfOrder(id: PublicOrderId): string | undefined {
  return lastSeen.get(id)?.beneficiary?.id;
}

export type BackendEnrolmentInput = {
  source: 'photo' | 'manual';
  lastName: string;
  firstName: string;
  insurerId?: string;
  insurerName: string;
  companyName?: string;
  memberNumber: string;
  validUntil?: Date;
  cardFrontUri?: string;
  cardBackUri?: string;
};

/** Sends the card to the insurer's queue (FRONTEND-API §5.1). The rights check is theirs. */
export async function submitBackendEnrolment(input: BackendEnrolmentInput): Promise<InsuredMember> {
  const insurerId =
    input.insurerId ??
    cache.insurers().find((i) => i.name.toLowerCase() === input.insurerName.trim().toLowerCase())?.id;
  if (!insurerId) throw new Error('Choisissez votre assureur dans la liste.');
  const memberNumber = input.memberNumber.trim();
  const created = await http.post<unknown>('/patient/enrolment', {
    source: input.source,
    insurerId,
    // The card shows one number; the server wants both.
    policyNumber: memberNumber,
    memberNumber,
    holderName: `${input.lastName.trim()} ${input.firstName.trim()}`.trim().slice(0, 120),
    validUntil: input.validUntil ? toDay(input.validUntil) : undefined,
    companyName: input.companyName?.trim() || undefined,
    cardFront: await toDataUrl(input.cardFrontUri),
    cardBack: await toDataUrl(input.cardBackUri),
    beneficiaries: [],
  });
  const member = toMember(created);
  await refreshMember().catch(() => undefined);
  const current = cache.member() ?? member;
  if (!current) throw new Error('Réponse inattendue du serveur.');
  if (!cache.member()) cache.setMember(current);
  return current;
}
