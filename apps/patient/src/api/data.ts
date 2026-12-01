/**
 * The data screens read synchronously, from the mock or from the backend.
 *
 * `@/api/client` chooses the API; this chooses the reference data that the
 * mock seeded in code and the server serves over HTTP. Screens import from
 * here and never from `@/api/mock/*` or `@/api/backend/*`, so the switch on
 * `EXPO_PUBLIC_API_URL` is made in these two files only.
 */

import type { CareVoucher } from '@doctoli/domain/care-voucher';
import type { CatalogueItem, CatalogueItemId } from '@doctoli/domain/catalogue';
import type { InsuredMember } from '@doctoli/domain/coverage';
import type { PublicOrderId } from '@doctoli/domain/dto';
import type { Gnf } from '@doctoli/domain/money';
import type { PartnerEstablishment } from '@doctoli/domain/network';
import type { FormularyEntry } from '@doctoli/domain/pre-authorisation';

import { cache } from '@/api/backend/cache';
import { USE_BACKEND } from '@/api/backend/http';
import { beneficiaryOfOrder, fetchRetraitCode, submitBackendEnrolment } from '@/api/backend/patient';
import { DELIVERY_FEE_DEMO } from '@/api/mock/fees';
import { formularyFor as mockFormularyFor } from '@doctoli/domain/demo-formulary';
import * as mockMember from '@/api/mock/member';
import { seedNetwork } from '@/api/mock/network';
import { beneficiaryIdOf as mockBeneficiaryIdOf, retraitCodeOf } from '@/api/mock/patient';
import { stockOf as mockStockOf } from '@/api/mock/stock';
import { CATALOGUE, CURRENT_PHARMACY_ID } from '@/api/mock/store';
import * as mockVouchers from '@/api/mock/vouchers';

export { USE_BACKEND };

/** The partner network (hospitals, clinics, pharmacies). */
export function networkEstablishments(): PartnerEstablishment[] {
  return USE_BACKEND ? cache.network() : seedNetwork();
}

/** What a pharmacy has on its shelves, by catalogue item id. */
export function stockOf(pharmacyId: string): ReadonlySet<CatalogueItemId> {
  return USE_BACKEND ? cache.stockOf(pharmacyId) : mockStockOf(pharmacyId);
}

/** What the insurer covers, by catalogue item. */
export function formularyFor(insurerId: string): FormularyEntry[] {
  return USE_BACKEND ? cache.formulary(insurerId) : mockFormularyFor(insurerId);
}

/** The medicines catalogue with indicative prices, for estimates. The quote is what counts. */
export function catalogue(): CatalogueItem[] {
  return USE_BACKEND ? cache.catalogue() : CATALOGUE;
}

/** The pharmacy whose shelves the "Pharmacie" tab and the basket show. */
export function currentPharmacyId(): string {
  if (!USE_BACKEND) return CURRENT_PHARMACY_ID;
  return cache.rawNetwork().find((e) => e.kind === 'pharmacie' && e.counterStatus !== 'fermee')?.id ?? 'pha-kaloum';
}

/** The delivery fee shown before the quote; the server's quote carries the real one. */
export const DELIVERY_FEE: Gnf = DELIVERY_FEE_DEMO;

/** The insurers a patient can enrol with. */
export function insurers(): readonly { id: string; name: string }[] {
  return USE_BACKEND ? cache.insurers() : mockMember.DEMO_INSURERS;
}

/* ---------------------------------------------------------------- member */

export function getMember(): InsuredMember | null {
  return USE_BACKEND ? cache.member() : mockMember.getMember();
}

export function subscribeMember(cb: (m: InsuredMember | null) => void): () => void {
  return USE_BACKEND ? cache.subscribeMember(cb) : mockMember.subscribeMember(cb);
}

export type EnrolmentInput = mockMember.EnrolmentInput & { cardFrontUri?: string; cardBackUri?: string };

/** Sends the card for verification; the member comes back `en_attente`. */
export function submitEnrolment(input: EnrolmentInput): Promise<InsuredMember> {
  return USE_BACKEND ? submitBackendEnrolment(input) : mockMember.submitEnrolment(input);
}

/* -------------------------------------------------------------- vouchers */

export function listVouchers(): CareVoucher[] {
  return USE_BACKEND ? cache.vouchers() : mockVouchers.listVouchers();
}

export function getVoucher(id: string): CareVoucher | undefined {
  return listVouchers().find((v) => v.id === id);
}

export function subscribeVouchers(cb: (v: CareVoucher[]) => void): () => void {
  return USE_BACKEND ? cache.subscribeVouchers(cb) : mockVouchers.subscribeVouchers(cb);
}

/* ---------------------------------------------------------------- orders */

/** The 6-digit counter code for a pickup order. */
export function loadRetraitCode(orderId: PublicOrderId): Promise<string> {
  return USE_BACKEND ? fetchRetraitCode(orderId) : Promise.resolve(retraitCodeOf(orderId));
}

/** The beneficiary a pickup order is for, so the counter QR names the right person. */
export function beneficiaryIdOf(orderId: PublicOrderId): string | undefined {
  if (USE_BACKEND) return beneficiaryOfOrder(orderId);
  try {
    return mockBeneficiaryIdOf(orderId);
  } catch {
    return undefined;
  }
}

/**
 * Whether the development stand-ins for the pharmacy and courier are offered.
 * Against the server, real people act in the other apps.
 */
export const CAN_SIMULATE = !USE_BACKEND;
