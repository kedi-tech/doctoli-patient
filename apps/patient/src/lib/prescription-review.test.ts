import { describe, expect, it } from 'vitest';

import { formularyFor } from '@doctoli/domain/demo-formulary';
import { seedNetwork } from '@/api/mock/network';
import { CATALOGUE } from '@/api/mock/store';
import { bps, gnf } from '@doctoli/domain/money';
import { preAuthorise } from '@doctoli/domain/pre-authorisation';

import {
  fromReading,
  isReviewComplete,
  lineAmounts,
  lineIdsOf,
  parseIsoDay,
  partnerIdsFor,
  prescribingClinicFrom,
  runChecks,
  fingerprintOf,
} from './prescription-review';

const reading = {
  prescriberName: 'Dr Jean Claude Kolie',
  prescriberEstablishmentId: 'est-hop-kaloum',
  issuedAt: new Date('2026-11-21T10:00:00Z'),
  lines: [
    { catalogueItemId: 'cat-amox-500', text: 'Amoxicilline 500', dosage: '1 × 3/j' },
    { catalogueItemId: 'cat-para-500', text: 'Paracétamol', dosage: '1 × 3/j' },
    { text: 'Sirop XYZ 100 ml', dosage: '1 c. à s. × 3/j' },
  ],
  confidence: 'basse' as const,
  lowConfidenceLines: [2],
};

describe('review lines', () => {
  const draft = fromReading(reading);

  it('flags low-confidence lines and gives each line a key', () => {
    expect(draft.lines.map((l) => l.lowConfidence)).toEqual([false, false, true]);
    expect(new Set(draft.lines.map((l) => l.key)).size).toBe(3);
  });

  it('is incomplete while a line is unmatched, or when empty', () => {
    expect(isReviewComplete(draft.lines)).toBe(false);
    expect(isReviewComplete([])).toBe(false);
    const fixed = draft.lines.map((l) => ({ ...l, catalogueItemId: l.catalogueItemId ?? 'cat-sro' }));
    expect(isReviewComplete(fixed)).toBe(true);
  });

  it('derives line ids and amounts (unit price x 1) from matched lines only', () => {
    expect(lineIdsOf(draft.lines)).toEqual(['cat-amox-500', 'cat-para-500']);
    expect(lineAmounts(draft.lines, CATALOGUE)).toEqual([
      { catalogueItemId: 'cat-amox-500', amount: gnf(45_000) },
      { catalogueItemId: 'cat-para-500', amount: gnf(12_000) },
    ]);
  });
});

describe('partnerIdsFor', () => {
  it('keeps hospitals and clinics of the insurer, not pharmacies or other networks', () => {
    const ids = partnerIdsFor('ins-mdc', seedNetwork());
    expect(ids.has('est-hop-kaloum')).toBe(true);
    expect(ids.has('est-pha-matam')).toBe(false);
    expect(partnerIdsFor('ins-adk', seedNetwork()).has('est-hop-dixinn')).toBe(false);
  });
});

describe('runChecks', () => {
  const now = new Date('2026-11-24T10:00:00Z');
  const draft = fromReading(reading);
  const partners = partnerIdsFor('ins-mdc', seedNetwork());

  it('insured: expired and off-network are reported', () => {
    const old = { ...draft, issuedAt: new Date('2026-01-01T00:00:00Z'), prescriberEstablishmentId: 'x' };
    expect(runChecks(old, { now, partnerIds: partners, seen: new Set(), insured: true })).toEqual([
      'expiree',
      'prescripteur_non_partenaire',
    ]);
  });

  it('uninsured: partner check skipped, expiry and duplicate kept', () => {
    const off = { ...draft, prescriberEstablishmentId: 'x' };
    expect(runChecks(off, { now, partnerIds: new Set(), seen: new Set(), insured: false })).toEqual([]);
    const old = { ...draft, issuedAt: new Date('2026-01-01T00:00:00Z') };
    expect(runChecks(old, { now, partnerIds: new Set(), seen: new Set(), insured: false })).toEqual(['expiree']);
  });

  it('flags a duplicate once the fingerprint has been seen', () => {
    const seen = new Set<string>();
    const forDiaby = { now, partnerIds: partners, seen, insured: true, beneficiaryId: 'MDC-2026-00417-0' };
    expect(runChecks(draft, forDiaby)).toEqual([]);
    seen.add('MDC-2026-00417-0|est-hop-kaloum|2026-11-21|cat-amox-500,cat-para-500');
    expect(runChecks(draft, forDiaby)).toEqual(['doublon']);
    expect(fingerprintOf(draft, 'MDC-2026-00417-0')).toBe('MDC-2026-00417-0|est-hop-kaloum|2026-11-21|cat-amox-500,cat-para-500');
  });

  it('does not flag the same lines written for another beneficiary', () => {
    const seen = new Set([fingerprintOf(draft, 'MDC-2026-00417-0')]);
    expect(
      runChecks(draft, { now, partnerIds: partners, seen, insured: true, beneficiaryId: 'MDC-2026-00417-2' }),
    ).toEqual([]);
  });
});

describe('parseIsoDay', () => {
  it('parses YYYY-MM-DD and rejects junk', () => {
    expect(parseIsoDay('2026-11-21')?.toISOString()).toBe('2026-11-21T00:00:00.000Z');
    expect(parseIsoDay('21/11/2026')).toBeUndefined();
    expect(parseIsoDay('2026-13-40')).toBeUndefined();
  });
});

describe('pre-authorisation from reviewed lines', () => {
  it('amoxicilline covered at 80%, paracétamol pending for ins-mdc', () => {
    const draft = fromReading(reading);
    const r = preAuthorise(
      lineAmounts(draft.lines, CATALOGUE),
      formularyFor('ins-mdc'),
      { id: 'b', fullName: 'Diaby Ibrahim', relation: 'titulaire', coverageRateBps: bps(8000) },
      gnf(2_000_000),
    );
    expect(r.lines[0]).toMatchObject({ covered: true, insurerShare: 36_000, patientShare: 9_000 });
    expect(r.lines[1]).toMatchObject({ requiresPriorAuthorisation: true, insurerShare: 0 });
  });
});

describe('prescribingClinicFrom', () => {
  const draft = fromReading(reading);

  it('returns the read establishment with the prescriber and date', () => {
    expect(prescribingClinicFrom(draft, seedNetwork())).toEqual({
      id: 'est-hop-kaloum',
      name: 'Hôpital Démo de Kaloum',
      prescriberName: 'Dr Jean Claude Kolie',
      prescribedOn: new Date('2026-11-21T10:00:00Z'),
    });
  });

  it('is undefined without an establishment id, or one unknown to the network', () => {
    expect(prescribingClinicFrom({ ...draft, prescriberEstablishmentId: undefined }, seedNetwork())).toBeUndefined();
    expect(prescribingClinicFrom({ ...draft, prescriberEstablishmentId: 'nope' }, seedNetwork())).toBeUndefined();
  });
});
