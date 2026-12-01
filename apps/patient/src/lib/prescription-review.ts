/**
 * Pure helpers behind the prescription review and pre-authorisation screens.
 * No react-native import, so they run under vitest.
 */

import type { CatalogueItem, CatalogueItemId } from '@doctoli/domain/catalogue';
import type { PrescribingClinic } from '@doctoli/domain/dto';
import type { PartnerEstablishment } from '@doctoli/domain/network';
import { gnf, type Gnf } from '@doctoli/domain/money';
import {
  checkPrescription,
  fingerprint,
  type PrescriptionIssue,
} from '@doctoli/domain/prescription-checks';

import type { PrescriptionReading } from '@/api/readers/prescription-reader';

export type ReviewedLine = {
  /** Stable React key; survives edits and removals. */
  key: string;
  text: string;
  dosage: string;
  catalogueItemId?: CatalogueItemId;
  lowConfidence: boolean;
};

export type ReviewedPrescription = {
  prescriberName: string;
  prescriberEstablishmentId?: string;
  issuedAt: Date;
  lines: ReviewedLine[];
};

let keyCounter = 0;
export function newLineKey(): string {
  keyCounter += 1;
  return `line-${keyCounter}`;
}

export function fromReading(r: PrescriptionReading): ReviewedPrescription {
  const low = new Set(r.lowConfidenceLines ?? []);
  return {
    prescriberName: r.prescriberName,
    prescriberEstablishmentId: r.prescriberEstablishmentId,
    issuedAt: r.issuedAt,
    lines: r.lines.map((l, i) => ({
      key: newLineKey(),
      text: l.text,
      dosage: l.dosage,
      catalogueItemId: l.catalogueItemId,
      lowConfidence: low.has(i),
    })),
  };
}

/** The patient may confirm only a non-empty list in which every line is matched. */
export function isReviewComplete(lines: ReviewedLine[]): boolean {
  return lines.length > 0 && lines.every((l) => !!l.catalogueItemId);
}

export function lineIdsOf(lines: ReviewedLine[]): CatalogueItemId[] {
  return lines.flatMap((l) => (l.catalogueItemId ? [l.catalogueItemId] : []));
}

/** Catalogue unit price x quantity (always 1 for now). Unknown ids are skipped. */
export function lineAmounts(
  lines: ReviewedLine[],
  catalogue: CatalogueItem[],
): { catalogueItemId: CatalogueItemId; amount: Gnf }[] {
  const out: { catalogueItemId: CatalogueItemId; amount: Gnf }[] = [];
  for (const id of lineIdsOf(lines)) {
    const item = catalogue.find((c) => c.id === id);
    if (item) out.push({ catalogueItemId: id, amount: gnf(item.unitPrice * 1) });
  }
  return out;
}

/** Hospitals and clinics in the insurer's network: the prescribers it recognises. */
export function partnerIdsFor(insurerId: string, network: PartnerEstablishment[]): Set<string> {
  return new Set(
    network
      .filter((e) => e.kind !== 'pharmacie' && e.insurerIds.includes(insurerId))
      .map((e) => e.id),
  );
}

/** Stable identity for a prescriber: the establishment when known, else the typed name. */
export function prescriberKey(p: ReviewedPrescription): string {
  return p.prescriberEstablishmentId ?? `name:${p.prescriberName.trim().toLowerCase()}`;
}

/**
 * Whose prescription it is, for the fingerprint: the insured beneficiary when
 * coverage is claimed, else the account holder (this device's patient).
 */
export function beneficiaryKey(beneficiaryId: string | undefined): string {
  return beneficiaryId ?? 'patient';
}

export function fingerprintOf(p: ReviewedPrescription, beneficiaryId: string | undefined): string {
  return fingerprint({
    beneficiaryId: beneficiaryKey(beneficiaryId),
    prescriberId: prescriberKey(p),
    issuedAt: p.issuedAt,
    lineIds: lineIdsOf(p.lines),
  });
}

/**
 * Expiry and duplicate always; the partner-prescriber check only for an
 * insured patient with verified rights.
 */
export function runChecks(
  p: ReviewedPrescription,
  ctx: {
    now: Date;
    partnerIds: ReadonlySet<string>;
    seen: ReadonlySet<string>;
    insured: boolean;
    /** The beneficiary the prescription is for; undefined when uninsured. */
    beneficiaryId?: string;
  },
): PrescriptionIssue[] {
  const issues = checkPrescription(
    {
      beneficiaryId: beneficiaryKey(ctx.beneficiaryId),
      prescriberId: prescriberKey(p),
      issuedAt: p.issuedAt,
      lineIds: lineIdsOf(p.lines),
    },
    { now: ctx.now, partnerIds: ctx.partnerIds, seenFingerprints: ctx.seen },
  );
  return ctx.insured ? issues : issues.filter((i) => i !== 'prescripteur_non_partenaire');
}

/** `YYYY-MM-DD` to a UTC date; undefined for anything else, including impossible days. */
export function parseIsoDay(s: string): Date | undefined {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s.trim());
  if (!m) return undefined;
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  return d.toISOString().slice(0, 10) === s.trim() ? d : undefined;
}

export function formatIsoDay(d: Date): string {
  return d.toISOString().slice(0, 10);
}

/**
 * The clinic named on the order, taken from the confirmed prescription so the
 * establishment that was network-checked is the one asked to attest. Undefined
 * when the draft has no (known) establishment: the patient then names one.
 */
export function prescribingClinicFrom(
  draft: ReviewedPrescription,
  network: PartnerEstablishment[],
): PrescribingClinic | undefined {
  const est = network.find((e) => e.id === draft.prescriberEstablishmentId);
  if (!est) return undefined;
  return {
    id: est.id,
    name: est.name,
    prescriberName: draft.prescriberName,
    prescribedOn: draft.issuedAt,
  };
}
