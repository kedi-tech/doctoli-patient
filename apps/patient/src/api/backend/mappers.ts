/**
 * Backend JSON → the domain types the screens already render, and back.
 *
 * Pure TypeScript with no react-native import, so it runs under vitest. The
 * screens were built against `dto.ts`; the backend speaks its own shapes
 * (`{ lat, lng }`, `lines[]` with shares, `kind: 'DIRECT'`…). Converting at
 * this one boundary keeps every screen unchanged.
 */

import { DispensingClass, type CatalogueItem } from '@doctoli/domain/catalogue';
import { ConsultationStatus, type ConsultationView, type Severity } from '@doctoli/domain/consultation';
import type { CareVoucher } from '@doctoli/domain/care-voucher';
import type { Beneficiary, InsuredMember, Relation, RightsStatus } from '@doctoli/domain/coverage';
import {
  OrderKind,
  publicOrderId,
  type DeliveryAddress,
  type PatientOrderView,
  type PharmacySummary,
  type PrescribingClinic,
} from '@doctoli/domain/dto';
import { bps, gnf, type Gnf } from '@doctoli/domain/money';
import type { PartnerEstablishment, WeeklyHours } from '@doctoli/domain/network';
import type { OrderStatus } from '@doctoli/domain/order';
import type { FormularyEntry } from '@doctoli/domain/pre-authorisation';
import type { Quote, QuoteLine, QuoteTotals } from '@doctoli/domain/quote';

import type {
  WireCatalogueItem,
  WireEstablishment,
  WireOrder,
  WireOrderLine,
  WireStockRow,
  WireWeeklyHours,
} from './wire';

/* ----------------------------------------------------------------- helpers */

type Loose = Record<string, unknown>;

const str = (v: unknown): string | undefined => (typeof v === 'string' && v.length > 0 ? v : undefined);
const num = (v: unknown): number | undefined => (typeof v === 'number' && Number.isFinite(v) ? v : undefined);
const obj = (v: unknown): Loose | undefined => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Loose) : undefined);
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);

export function toDate(v: unknown): Date | undefined {
  if (v instanceof Date) return v;
  if (typeof v !== 'string' || !v) return undefined;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? undefined : d;
}

/** `YYYY-MM-DD` for a calendar-day field (birthDate, validUntil). */
export function toDay(d: Date): string {
  return d.toISOString().slice(0, 10);
}

/* --------------------------------------------------------------- network */

const DAY_INDEX: Record<keyof WireWeeklyHours, 0 | 1 | 2 | 3 | 4 | 5 | 6> = {
  dim: 0,
  lun: 1,
  mar: 2,
  mer: 3,
  jeu: 4,
  ven: 5,
  sam: 6,
};

/** `"08:00-12:30,14:00-18:00"` → ranges. Anything unparseable is dropped. */
export function toWeeklyHours(wire: WireWeeklyHours | null | undefined): WeeklyHours {
  const hours: WeeklyHours = { 0: [], 1: [], 2: [], 3: [], 4: [], 5: [], 6: [] };
  for (const [day, value] of Object.entries(wire ?? {})) {
    const index = DAY_INDEX[day as keyof WireWeeklyHours];
    if (index === undefined || typeof value !== 'string') continue;
    for (const range of value.split(',')) {
      const [open, close] = range.trim().split('-');
      if (open && close) hours[index].push({ open: open.trim(), close: close.trim() });
    }
  }
  return hours;
}

/**
 * `insurerIds` is what the screens filter the network by. The backend answers
 * "in my insurer's network?" as one boolean, so it becomes that insurer's id.
 */
export function toEstablishment(e: WireEstablishment, memberInsurerId: string | undefined): PartnerEstablishment {
  return {
    id: e.id,
    kind: e.kind,
    name: e.name,
    commune: e.commune,
    address: e.address,
    location: { latitude: e.location.lat, longitude: e.location.lng },
    phone: e.phone,
    specialties: e.specialties ?? [],
    hours: toWeeklyHours(e.weeklyHours),
    onDutyUntil: toDate(e.onDutyUntil),
    insurerIds: e.inNetwork && memberInsurerId ? [memberInsurerId] : [],
  };
}

export function toPharmacySummary(e: WireEstablishment): PharmacySummary {
  return {
    id: e.id,
    name: e.name,
    location: { latitude: e.location.lat, longitude: e.location.lng },
    addressDescription: e.address,
  };
}

export function toPrescribingClinic(e: WireEstablishment): PrescribingClinic {
  return { id: e.id, name: e.name };
}

/* ------------------------------------------------------------- catalogue */

const FORMS: CatalogueItem['form'][] = ['comprimé', 'gélule', 'sirop', 'sachet', 'injectable', 'pommade', 'dispositif'];

function toForm(wire: string): CatalogueItem['form'] {
  const head = wire.split(',')[0]!.trim().toLowerCase();
  if (head.startsWith('stylo') || head.startsWith('aérosol') || head.startsWith('ampoule')) return 'injectable';
  return FORMS.find((f) => head.startsWith(f)) ?? 'comprimé';
}

/** The backend has two classes; anything not free is prescription-only. */
export function toDispensingClass(wire: string): DispensingClass {
  return wire === 'libre' ? DispensingClass.LIBRE : DispensingClass.LISTE_I;
}

function activeIngredientOf(name: string): string {
  // "Amoxicilline 500 mg" → "amoxicilline"; the name up to its first dose.
  return name.split(/\s\d/)[0]!.trim().toLowerCase();
}

function labelOf(name: string, form: string): string {
  const pack = form.split(',')[1]?.trim();
  return pack ? `${name} — ${pack}` : name;
}

export function toCatalogueItem(row: WireStockRow): CatalogueItem {
  return {
    id: row.catalogueItemId,
    label: labelOf(row.name, row.form),
    activeIngredient: activeIngredientOf(row.name),
    form: toForm(row.form),
    dispensingClass: toDispensingClass(row.dispensingClass),
    unitPrice: gnf(row.unitPrice),
    inStock: row.inStock,
  };
}

/** A catalogue entry with no pharmacy behind it: no price, not orderable. */
export function toUnpricedCatalogueItem(item: WireCatalogueItem): CatalogueItem {
  return {
    id: item.id,
    label: labelOf(item.name, item.form),
    activeIngredient: activeIngredientOf(item.name),
    form: toForm(item.form),
    dispensingClass: toDispensingClass(item.dispensingClass),
    unitPrice: gnf(0),
    inStock: false,
  };
}

/* ----------------------------------------------------------------- orders */

const KNOWN_STATUSES = new Set<string>([
  'EN_ATTENTE',
  'EN_ATTENTE_ACCORD',
  'PREPARE',
  'EN_COURS_DE_LIVRAISON',
  'LIVRE',
  'REJETEE_PHARMACIE',
  'ANNULEE_PATIENT',
  'EXPIREE',
  'ECHEC_PAIEMENT',
  'LIVRAISON_ECHOUEE',
  'RETOURNEE',
]);

function toStatus(s: string): OrderStatus {
  return (KNOWN_STATUSES.has(s) ? s : 'EN_ATTENTE') as OrderStatus;
}

export function toQuoteLine(line: WireOrderLine): QuoteLine {
  const granted = line.authorisationStatus === 'accordee';
  const refusedByInsurer = line.authorisationStatus === 'refusee';
  return {
    id: line.id,
    label: line.name,
    catalogueItemId: line.catalogueItemId ?? undefined,
    quantity: line.quantity,
    unitPrice: gnf(line.unitPrice),
    coverageRate: bps(line.covered && !refusedByInsurer ? line.coverageRateBps : 0),
    requiresPriorAuthorisation: line.requiresPriorAuthorisation || undefined,
    // The app reads "has a number" as "authorised"; an accord without a
    // number still counts as granted.
    authorisationNumber: granted ? (line.authorisationNumber ?? 'accordée') : undefined,
    refusedByPatient: line.refused || undefined,
  };
}

/** The server's figures, never recomputed on the phone. */
export function toTotals(order: WireOrder): QuoteTotals | undefined {
  const q = order.quote;
  if (!q) return undefined;
  const active = order.lines.filter((l) => !l.refused);
  const deliveryFee = order.fulfilment === 'livraison' ? q.deliveryFee : 0;
  return {
    medicines: gnf(active.reduce((sum, l) => sum + l.amount, 0)),
    patientShare: gnf(active.reduce((sum, l) => sum + l.patientShare, 0)),
    insurerShare: gnf(q.insurerShare),
    deliveryFee: gnf(deliveryFee),
    patientPaysNow: gnf(q.patientShare),
  };
}

/**
 * The quote exists for the patient once the pharmacy has sent it. A draft the
 * counter is still editing is not something to approve.
 */
function toQuote(order: WireOrder): Quote | undefined {
  const q = order.quote;
  if (!q || q.status === 'brouillon') return undefined;
  return {
    lines: order.lines.map(toQuoteLine),
    deliveryFee: gnf(order.fulfilment === 'livraison' ? q.deliveryFee : 0),
    expiresAt: toDate(q.expiresAt) ?? new Date(Date.now() + 60 * 60 * 1000),
    lockedAt: toDate(q.approvedAt),
  };
}

export function toDeliveryAddress(a: NonNullable<WireOrder['deliveryAddress']>): DeliveryAddress {
  return {
    description: a.label,
    pin: { latitude: a.lat, longitude: a.lng },
    arrivalNote: a.instructions ?? undefined,
  };
}

/** The reverse, for submitOrder: the server wants a commune; Conakry addresses rarely name one. */
export function fromDeliveryAddress(a: DeliveryAddress, commune: string, recipientFirstName?: string) {
  return {
    label: a.description.slice(0, 255),
    commune: commune.slice(0, 80) || 'Conakry',
    lat: a.pin.latitude,
    lng: a.pin.longitude,
    instructions: a.arrivalNote?.slice(0, 255) || undefined,
    recipientFirstName: recipientFirstName?.slice(0, 80) || undefined,
  };
}

const PAID: ReadonlySet<string> = new Set(['confirme', 'encaisse']);
const PAYMENT_STARTED: ReadonlySet<string> = new Set(['en_attente', 'confirme', 'echoue', 'encaisse']);

export function toPatientOrderView(order: WireOrder): PatientOrderView {
  const quote = toQuote(order);
  const totals = quote ? toTotals(order) : undefined;
  const p = order.prescription;
  const prescribingClinic: PrescribingClinic | undefined =
    p && (p.prescriberEstablishmentId || p.prescriberName)
      ? {
          id: p.prescriberEstablishmentId ?? 'inconnu',
          name: p.prescriberEstablishmentName ?? p.prescriberEstablishmentId ?? '',
          prescriberName: p.prescriberName ?? undefined,
          prescribedOn: toDate(p.issuedAt),
        }
      : undefined;

  const reference = order.payment?.reference;
  const payment =
    PAYMENT_STARTED.has(order.paymentStatus) && order.paymentMethod === 'mobile_money'
      ? {
          reference: reference ?? `PAY-${order.id}`,
          amount: gnf(order.payment?.amount ?? order.quote?.patientShare ?? 0),
          confirmedAt: PAID.has(order.paymentStatus)
            ? (toDate(order.payment?.confirmedAt) ?? toDate(order.updatedAt))
            : undefined,
        }
      : undefined;

  const courier = order.courier
    ? {
        firstName: order.courier.firstName ?? '',
        photoUri: order.courier.photoUrl ?? undefined,
        vehicle: order.courier.vehicle ?? 'moto',
      }
    : undefined;

  const base = {
    role: 'patient' as const,
    id: publicOrderId(order.id),
    kind: order.kind === 'DIRECT' ? OrderKind.DIRECT : OrderKind.ORDONNANCE,
    paymentMethod: order.paymentMethod,
    status: toStatus(order.status),
    createdAt: toDate(order.createdAt) ?? new Date(),
    timeline: order.timeline.map((e) => ({ status: toStatus(e.to), at: toDate(e.at) ?? new Date() })),
    pharmacy: {
      id: order.pharmacy.id,
      name: order.pharmacy.name,
      location: { latitude: order.pharmacy.lat, longitude: order.pharmacy.lng },
      addressDescription: order.pharmacy.address,
    },
    // The image is served only to the pharmacy and the insurer.
    prescriptionImageUris: [],
    prescribingClinic,
    requestedItems:
      order.kind === 'DIRECT'
        ? order.lines.map((l) => ({
            catalogueItemId: l.catalogueItemId ?? l.id,
            label: l.name,
            quantity: l.quantity,
            indicativeUnitPrice: gnf(l.unitPrice),
            dispensingClass: DispensingClass.LIBRE,
          }))
        : undefined,
    quote,
    totals,
    payment,
    courier,
  };

  if (order.fulfilment === 'livraison' && order.deliveryAddress) {
    return {
      ...base,
      fulfilment: 'livraison',
      deliveryAddress: toDeliveryAddress(order.deliveryAddress),
      deliveryFee: order.quote ? gnf(order.quote.deliveryFee) : undefined,
    };
  }
  return { ...base, fulfilment: 'retrait' };
}

/* -------------------------------------------------------- member (unverified) */

const RIGHTS: ReadonlySet<string> = new Set(['en_attente', 'verifie', 'refuse', 'expire']);
const RELATIONS: ReadonlySet<string> = new Set(['titulaire', 'conjoint', 'enfant']);

export function toMember(raw: unknown): InsuredMember | null {
  const m = obj(raw);
  if (!m) return null;
  const insurer = obj(m.insurer);
  const id = str(m.id) ?? str(m.memberId);
  if (!id) return null;
  const status = str(m.status) ?? str(m.rights) ?? 'en_attente';
  const annualCeiling = num(m.annualCeiling) ?? num(m.ceiling) ?? 0;
  const remaining = num(m.remainingCeiling);
  const consumed = num(m.consumed) ?? (remaining !== undefined ? Math.max(0, annualCeiling - remaining) : 0);
  const defaultRate = num(m.coverageRateBps) ?? num(m.defaultCoverageRateBps) ?? 0;
  const beneficiaries: Beneficiary[] = arr(m.beneficiaries).flatMap((b, i) => {
    const o = obj(b);
    const bid = o && (str(o.id) ?? str(o.beneficiaryId));
    if (!o || !bid) return [];
    const relation = str(o.relation);
    return [
      {
        id: bid,
        fullName: str(o.fullName) ?? str(o.name) ?? '',
        relation: (relation && RELATIONS.has(relation) ? relation : i === 0 ? 'titulaire' : 'enfant') as Relation,
        coverageRateBps: bps(num(o.coverageRateBps) ?? defaultRate),
      },
    ];
  });
  return {
    id,
    insurerId: str(m.insurerId) ?? str(insurer?.id) ?? '',
    insurerName: str(m.insurerName) ?? str(insurer?.name) ?? '',
    companyId: str(m.companyId),
    companyName: str(m.companyName) ?? str(obj(m.company)?.name),
    policyNumber: str(m.policyNumber) ?? '',
    memberNumber: str(m.memberNumber) ?? '',
    validUntil: toDate(m.validUntil) ?? toDate(`${str(m.validUntil) ?? ''}T00:00:00Z`) ?? new Date(Date.now() + 365 * 86_400_000),
    status: (RIGHTS.has(status) ? status : 'en_attente') as RightsStatus,
    annualCeiling: gnf(annualCeiling),
    consumed: gnf(consumed),
    beneficiaries,
  };
}

/* ------------------------------------------------------ formulary (unverified) */

export function toFormulary(raw: unknown): FormularyEntry[] {
  return arr(raw).flatMap((e) => {
    const o = obj(e);
    const id = o && (str(o.catalogueItemId) ?? str(o.itemId));
    if (!o || !id) return [];
    const rate = num(o.rateBps) ?? num(o.coverageRateBps);
    return [
      {
        catalogueItemId: id,
        covered: o.covered !== false,
        rateBps: rate !== undefined ? bps(rate) : undefined,
        requiresPriorAuthorisation: o.requiresPriorAuthorisation === true || undefined,
      },
    ];
  });
}

/* ------------------------------------------------------- vouchers (unverified) */

const VOUCHER_STATUSES: ReadonlySet<string> = new Set(['emis', 'utilise', 'annule']);

export function toVoucher(raw: unknown): CareVoucher | null {
  const v = obj(raw);
  const id = v && str(v.id);
  if (!v || !id) return null;
  const status = str(v.status) ?? 'emis';
  return {
    id,
    memberId: str(v.memberId) ?? '',
    beneficiaryId: str(v.beneficiaryId) ?? str(obj(v.beneficiary)?.id) ?? '',
    establishmentId: str(v.establishmentId) ?? str(obj(v.establishment)?.id) ?? '',
    act: str(v.actLabel) ?? str(v.label) ?? str(v.act) ?? '',
    tariff: gnf(num(v.tariff) ?? 0),
    insurerShare: gnf(num(v.insurerShare) ?? 0),
    patientShare: gnf(num(v.patientShare) ?? 0),
    issuedAt: toDate(v.issuedAt) ?? toDate(v.createdAt) ?? new Date(),
    status: (VOUCHER_STATUSES.has(status) ? status : 'emis') as CareVoucher['status'],
  };
}

/* -------------------------------------------------- consultations (unverified) */

const CONSULTATION_STATUSES = new Set<string>(Object.values(ConsultationStatus));

export function toConsultation(raw: unknown, clinicNames: ReadonlyMap<string, string>): ConsultationView | null {
  const c = obj(raw);
  const id = c && str(c.id);
  if (!c || !id) return null;
  const status = (str(c.status) ?? '').toUpperCase();
  const clinic = obj(c.clinic);
  const clinicId = str(c.clinicId) ?? str(clinic?.id);
  const reply = obj(c.reply);
  const lastMessage = obj(arr(c.messages).at(-1));
  const rx = obj(c.prescription);
  const issuedAt = toDate(rx?.issuedAt) ?? toDate(rx?.createdAt);
  const description = [str(c.motive), str(c.symptoms) ?? str(c.description)].filter(Boolean).join('\n');
  return {
    id,
    createdAt: toDate(c.createdAt) ?? new Date(),
    status: (CONSULTATION_STATUSES.has(status) ? status : ConsultationStatus.ENVOYEE) as ConsultationStatus,
    description,
    durationDays: num(c.durationDays) ?? 0,
    severity: ((str(c.severity) as Severity | undefined) ?? 'moderee'),
    temperatureC: num(c.temperatureC),
    attachmentUris: [],
    clinicName: str(clinic?.name) ?? (clinicId ? clinicNames.get(clinicId) : undefined) ?? '',
    reply:
      reply || lastMessage
        ? {
            body: str(reply?.body) ?? str(reply?.message) ?? str(lastMessage?.body) ?? str(lastMessage?.message) ?? '',
            author: str(reply?.author) ?? str(lastMessage?.author) ?? '',
            sentAt: toDate(reply?.sentAt) ?? toDate(lastMessage?.sentAt) ?? toDate(lastMessage?.at) ?? new Date(),
          }
        : undefined,
    prescription:
      rx && str(rx.id) && issuedAt
        ? {
            id: str(rx.id)!,
            clinicName: str(clinic?.name) ?? '',
            prescriberName: str(rx.prescriberName) ?? '',
            issuedAt,
            expiresAt: toDate(rx.expiresAt) ?? new Date(issuedAt.getTime() + 30 * 86_400_000),
            diagnosis: str(rx.diagnosis),
            lines: arr(rx.lines).map((l, i) => {
              const o = obj(l) ?? {};
              return {
                id: str(o.id) ?? `l-${i}`,
                label: str(o.name) ?? str(o.label) ?? '',
                posology: str(o.dosage) ?? str(o.posology) ?? '',
                durationDays: num(o.durationDays) ?? 0,
              };
            }),
            sentToPharmacy: str(rx.orderId) ? { pharmacyName: str(rx.pharmacyName) ?? '', orderId: str(rx.orderId)! } : undefined,
          }
        : undefined,
  };
}

/** Free text for the clinician: the app's structured draft folded into `symptoms`. */
export function consultationSymptoms(draft: {
  description: string;
  durationDays: number;
  severity: Severity;
  temperatureC?: number;
  knownAllergies?: string;
  currentTreatments?: string;
}): string {
  const lines = [
    draft.description.trim(),
    `Durée : ${draft.durationDays} jour(s). Intensité : ${draft.severity}.`,
    draft.temperatureC !== undefined ? `Température : ${draft.temperatureC} °C.` : undefined,
    draft.knownAllergies ? `Allergies : ${draft.knownAllergies}.` : undefined,
    draft.currentTreatments ? `Traitements en cours : ${draft.currentTreatments}.` : undefined,
  ];
  return lines.filter(Boolean).join('\n').slice(0, 4000);
}

/** The amount on a GNF field the server sent, for places that need a plain number. */
export function amountOf(value: unknown): Gnf {
  return gnf(num(value) ?? 0);
}
