/**
 * The backend's JSON, as observed on https://doctoli.kedi-tech.com (2026-11-30).
 *
 * The OpenAPI has no response schemas, so these types are written from live
 * responses where the test account could reach them (session, network, stock,
 * catalogue, orders) and from docs/FRONTEND-API.md otherwise (member,
 * vouchers, consultations, payment, reception token). The latter are marked
 * "unverified" and their mappers read every field defensively.
 */

export type WireLatLng = { lat: number; lng: number };

/** `{ lun: "08:00-20:00", … }`; a missing day is closed. */
export type WireWeeklyHours = Partial<Record<'dim' | 'lun' | 'mar' | 'mer' | 'jeu' | 'ven' | 'sam', string>>;

export type WireEstablishment = {
  id: string;
  kind: 'hopital' | 'clinique' | 'pharmacie';
  name: string;
  commune: string;
  address: string;
  location: WireLatLng;
  phone: string;
  specialties: string[];
  weeklyHours: WireWeeklyHours | null;
  onDutyUntil: string | null;
  counterStatus: 'ouverte' | 'en_garde' | 'fermee' | null;
  /** Relative to the caller's insurer; null when the patient is uninsured. */
  inNetwork: boolean | null;
  distanceMetres?: number | null;
  stock?: { allInStock: boolean; missing: string[]; prices: Record<string, number> } | null;
};

export type WireCatalogueItem = {
  id: string;
  name: string;
  form: string;
  dispensingClass: 'libre' | 'sur_ordonnance' | string;
};

export type WireStockRow = {
  catalogueItemId: string;
  name: string;
  form: string;
  dispensingClass: 'libre' | 'sur_ordonnance' | string;
  unitPrice: number;
  inStock: boolean;
};

export type WireOrderLine = {
  id: string;
  catalogueItemId: string | null;
  name: string;
  quantity: number;
  unitPrice: number;
  amount: number;
  covered: boolean;
  coverageRateBps: number;
  requiresPriorAuthorisation: boolean;
  authorisationStatus: 'non_requise' | 'en_attente' | 'accordee' | 'refusee' | string;
  authorisationNumber: string | null;
  refused: boolean;
  insurerShare: number;
  patientShare: number;
};

export type WireQuote = {
  status: 'brouillon' | 'envoye' | 'accepte' | 'expire' | string;
  sentAt: string | null;
  expiresAt: string | null;
  approvedAt: string | null;
  deliveryFee: number;
  totalAmount: number;
  insurerShare: number;
  patientShare: number;
  awaitingAuthorisation: boolean;
};

export type WirePaymentStatus = 'aucun' | 'en_attente' | 'confirme' | 'echoue' | 'a_encaisser' | 'encaisse';

export type WireOrder = {
  id: string;
  kind: 'ORDONNANCE' | 'DIRECT';
  fulfilment: 'livraison' | 'retrait';
  status: string;
  pharmacy: { id: string; name: string; commune: string; address: string; phone: string; lat: number; lng: number };
  beneficiary: { id: string; fullName?: string } | null;
  insurer: { id: string; name: string } | null;
  /** Unverified beyond `null` on a direct order. */
  prescription: {
    id?: string;
    prescriberEstablishmentId?: string | null;
    prescriberEstablishmentName?: string | null;
    prescriberName?: string | null;
    issuedAt?: string | null;
    hasImage?: boolean;
  } | null;
  checks: string[];
  lines: WireOrderLine[];
  quote: WireQuote | null;
  paymentMethod: 'mobile_money' | 'especes';
  paymentStatus: WirePaymentStatus;
  /** Unverified: present once a payment is started (see the Postman capture script). */
  payment?: { reference?: string; amount?: number; status?: string; confirmedAt?: string | null } | null;
  deliveryAddress?: {
    lat: number;
    lng: number;
    label: string;
    commune: string;
    instructions?: string | null;
    recipientFirstName?: string | null;
  } | null;
  /** Unverified shape. */
  courier: { firstName?: string; photoUrl?: string | null; vehicle?: string | null } | null;
  hasCounterCode: boolean;
  handover: { kind: string; at: string; by?: string } | null;
  rejectionReason: string | null;
  createdAt: string;
  updatedAt: string;
  deliveredAt: string | null;
  timeline: { from: string | null; to: string; at: string }[];
};

export type WireSession = {
  accountId: string;
  app: string;
  role: string;
  phone: string;
  fullName: string | null;
  patientId: string | null;
  needsConsent?: boolean;
  needsProfile?: boolean;
  /** `aucune` until a card is attached; then the card's rights status. */
  insurance?: string;
};

/** Unverified: written from FRONTEND-API §5.1 and the domain's InsuredMember. */
export type WireMember = Record<string, unknown>;
export type WireVoucher = Record<string, unknown>;
export type WireConsultation = Record<string, unknown>;
