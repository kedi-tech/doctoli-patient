/**
 * The backend data the screens read synchronously.
 *
 * The screens were written against seeded mock modules — `seedNetwork()`,
 * `stockOf(id)`, `CATALOGUE`, `getMember()` — and read them during render.
 * Rather than turn each into a loading state, the backend client fills this
 * cache before it hands the app a completed session (`hydrate`), and the
 * getters below answer from it. The member and vouchers change while the app
 * runs (the insurer verifies a card), so those two are polled and published.
 */

import type { CareVoucher } from '@doctoli/domain/care-voucher';
import type { CatalogueItem, CatalogueItemId } from '@doctoli/domain/catalogue';
import type { InsuredMember } from '@doctoli/domain/coverage';
import type { PartnerEstablishment } from '@doctoli/domain/network';
import type { FormularyEntry } from '@doctoli/domain/pre-authorisation';

import { http } from './http';
import {
  toCatalogueItem,
  toEstablishment,
  toFormulary,
  toMember,
  toUnpricedCatalogueItem,
  toVoucher,
} from './mappers';
import type { WireCatalogueItem, WireEstablishment, WireStockRow } from './wire';

type State = {
  insurers: { id: string; name: string }[];
  network: PartnerEstablishment[];
  /** Raw rows, kept for the patient's pharmacy list. */
  rawNetwork: WireEstablishment[];
  catalogue: CatalogueItem[];
  stock: Map<string, CatalogueItem[]>;
  formulary: FormularyEntry[];
  member: InsuredMember | null;
  vouchers: CareVoucher[];
};

const empty = (): State => ({
  insurers: [],
  network: [],
  rawNetwork: [],
  catalogue: [],
  stock: new Map(),
  formulary: [],
  member: null,
  vouchers: [],
});

let state: State = empty();

/* ------------------------------------------------------------ publishing */

const memberListeners = new Set<(m: InsuredMember | null) => void>();
const voucherListeners = new Set<(v: CareVoucher[]) => void>();

function setMember(next: InsuredMember | null) {
  state = { ...state, member: next };
  memberListeners.forEach((l) => l(next));
}

function setVouchers(next: CareVoucher[]) {
  state = { ...state, vouchers: next };
  voucherListeners.forEach((l) => l(next));
}

/* --------------------------------------------------------------- loading */

async function optional<T>(p: Promise<T>, fallback: T): Promise<T> {
  try {
    return await p;
  } catch {
    return fallback;
  }
}

async function loadMember(): Promise<InsuredMember | null> {
  // 404 means no card is attached: a normal state, not an error.
  return optional(http.get<unknown>('/patient/member').then(toMember), null);
}

async function loadVouchers(): Promise<CareVoucher[]> {
  const raw = await optional(http.get<unknown[]>('/patient/vouchers'), []);
  return raw.flatMap((v) => toVoucher(v) ?? []);
}

/**
 * Loads everything the screens read synchronously. Called once the session is
 * past consent (the patient endpoints refuse before that).
 */
export async function hydrate(): Promise<void> {
  const [insurers, rawNetwork, catalogue, formulary, member, vouchers] = await Promise.all([
    optional(http.get<{ id: string; name: string }[]>('/insurers', { auth: false }), []),
    http.get<WireEstablishment[]>('/network/establishments'),
    optional(http.get<WireCatalogueItem[]>('/catalogue'), []),
    optional(http.get<unknown>('/patient/formulary').then(toFormulary), []),
    loadMember(),
    loadVouchers(),
  ]);

  const pharmacies = rawNetwork.filter((e) => e.kind === 'pharmacie');
  const stockRows = await Promise.all(
    pharmacies.map((p) =>
      optional(http.get<WireStockRow[]>(`/patient/pharmacies/${encodeURIComponent(p.id)}/stock`), []),
    ),
  );
  const stock = new Map(pharmacies.map((p, i) => [p.id, stockRows[i]!.map(toCatalogueItem)]));

  // The catalogue the prescription screens price against: the first
  // pharmacy's prices, falling back to an unpriced row. The server's quote is
  // what the patient actually pays; this is only the estimate.
  const priced = new Map<string, CatalogueItem>();
  for (const rows of stock.values()) for (const row of rows) if (!priced.has(row.id)) priced.set(row.id, row);
  const merged = catalogue.map((c) => priced.get(c.id) ?? toUnpricedCatalogueItem(c));

  state = {
    insurers,
    rawNetwork,
    network: rawNetwork.map((e) => toEstablishment(e, member?.insurerId)),
    catalogue: merged,
    stock,
    formulary,
    member: state.member,
    vouchers: state.vouchers,
  };
  setMember(member);
  setVouchers(vouchers);
  startPolling();
}

/** Re-reads the member and vouchers, e.g. while the insurer checks a new card. */
export async function refreshMember(): Promise<void> {
  const [member, vouchers] = await Promise.all([loadMember(), loadVouchers()]);
  const insurerChanged = member?.insurerId !== state.member?.insurerId;
  if (insurerChanged) {
    state = {
      ...state,
      network: state.rawNetwork.map((e) => toEstablishment(e, member?.insurerId)),
      formulary: await optional(http.get<unknown>('/patient/formulary').then(toFormulary), []),
    };
  }
  if (JSON.stringify(member) !== JSON.stringify(state.member)) setMember(member);
  if (JSON.stringify(vouchers) !== JSON.stringify(state.vouchers)) setVouchers(vouchers);
}

let poll: ReturnType<typeof setInterval> | undefined;

function startPolling() {
  if (poll) return;
  // A pending card is the one state that changes without the patient doing
  // anything; poll faster while it waits, slowly otherwise.
  let ticks = 0;
  poll = setInterval(() => {
    ticks += 1;
    const waiting = state.member?.status === 'en_attente';
    if (waiting || ticks % 6 === 0) void refreshMember().catch(() => undefined);
  }, 10_000);
}

export function clear(): void {
  if (poll) clearInterval(poll);
  poll = undefined;
  state = empty();
  setMember(null);
  setVouchers([]);
}

/* --------------------------------------------------------------- getters */

export const cache = {
  insurers: () => state.insurers,
  network: () => state.network,
  rawNetwork: () => state.rawNetwork,
  catalogue: () => state.catalogue,
  stockOf: (pharmacyId: string): ReadonlySet<CatalogueItemId> =>
    new Set((state.stock.get(pharmacyId) ?? []).filter((i) => i.inStock).map((i) => i.id)),
  pricedCatalogue: (pharmacyId: string): CatalogueItem[] | undefined => state.stock.get(pharmacyId),
  /** The backend knows one formulary: the patient's own insurer's. */
  formulary: (insurerId: string) => (state.member?.insurerId === insurerId ? state.formulary : []),
  member: () => state.member,
  setMember,
  subscribeMember(cb: (m: InsuredMember | null) => void) {
    memberListeners.add(cb);
    return () => void memberListeners.delete(cb);
  },
  vouchers: () => state.vouchers,
  subscribeVouchers(cb: (v: CareVoucher[]) => void) {
    voucherListeners.add(cb);
    return () => void voucherListeners.delete(cb);
  },
};
