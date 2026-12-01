import { describe, expect, it } from 'vitest';

import { splitShares } from '@doctoli/domain/care-voucher';
import { remainingCeiling, type InsuredMember } from '@doctoli/domain/coverage';
import { bps, formatGnf, gnf } from '@doctoli/domain/money';

import { getMember, resetMember, submitEnrolment } from '@/api/mock/member';
import { seedVouchers } from '@/api/mock/vouchers';
import { voucherRow, voucherStatusGlyph, voucherStatusKey } from './voucher';

const NOW = new Date('2026-11-24T09:30:00Z');

function member(over: Partial<InsuredMember> = {}): InsuredMember {
  return {
    id: 'mem-1',
    insurerId: 'ins-mdc',
    insurerName: 'Mutuelle Démo Conakry',
    policyNumber: 'P-1',
    memberNumber: 'M-1',
    validUntil: new Date('2027-06-01T00:00:00Z'),
    status: 'verifie',
    annualCeiling: gnf(2_000_000),
    consumed: gnf(100_000),
    beneficiaries: [
      { id: 'M-1-0', fullName: 'Diaby Ibrahim', relation: 'titulaire', coverageRateBps: bps(8000) },
      { id: 'M-1-2', fullName: 'Aliou Diallo', relation: 'enfant', coverageRateBps: bps(5000) },
    ],
    ...over,
  };
}

describe('voucherStatusKey', () => {
  it('maps each status to its copy key', () => {
    expect(voucherStatusKey('emis')).toBe('issued');
    expect(voucherStatusKey('utilise')).toBe('used');
    expect(voucherStatusKey('annule')).toBe('cancelled');
  });
  it('gives each status its own glyph', () => {
    const glyphs = (['emis', 'utilise', 'annule'] as const).map(voucherStatusGlyph);
    expect(new Set(glyphs).size).toBe(3);
  });
});

describe('seedVouchers', () => {
  it('seeds nothing without a member', () => {
    expect(seedVouchers(null, NOW)).toEqual([]);
  });

  it('seeds nothing when rights are not verified', () => {
    expect(seedVouchers(member({ status: 'en_attente' }), NOW)).toEqual([]);
    expect(seedVouchers(member({ status: 'refuse' }), NOW)).toEqual([]);
    expect(seedVouchers(member({ validUntil: new Date('2026-01-01T00:00:00Z') }), NOW)).toEqual([]);
  });

  it('seeds an emis and an utilise voucher', () => {
    const [a, b] = seedVouchers(member(), NOW);
    expect(a.status).toBe('emis');
    expect(a.act).toBe('Consultation de médecine générale');
    expect(a.tariff).toBe(25_000);
    expect(a.issuedAt).toEqual(NOW);
    expect(b.status).toBe('utilise');
    expect(b.act).toBe('Consultation pédiatrique');
    expect(b.tariff).toBe(40_000);
    expect(NOW.getTime() - b.issuedAt.getTime()).toBe(12 * 86_400_000);
  });

  it('computes shares with splitShares at each beneficiary rate', () => {
    const m = member();
    for (const v of seedVouchers(m, NOW)) {
      const rate = m.beneficiaries.find((x) => x.id === v.beneficiaryId)!.coverageRateBps;
      expect({ insurerShare: v.insurerShare, patientShare: v.patientShare }).toEqual(
        splitShares(v.tariff, rate, remainingCeiling(m)),
      );
    }
  });

  it('uses the enfant rate for the enfant voucher', () => {
    const [a, b] = seedVouchers(member(), NOW);
    expect(a.patientShare).toBe(5_000);
    expect(b.beneficiaryId).toBe('M-1-2');
    expect(b.insurerShare).toBe(20_000);
    expect(b.patientShare).toBe(20_000);
  });

  it('uses establishments of the member insurer network', () => {
    const [a, b] = seedVouchers(member({ insurerId: 'ins-adk' }), NOW);
    expect(a.establishmentId).toBe('est-cli-matam');
    expect(b.establishmentId).toBe('est-hop-kaloum');
  });
});

describe('voucherRow', () => {
  it('formats name, act, date and the patient amount', () => {
    const [a] = seedVouchers(member(), NOW);
    const row = voucherRow(a);
    expect(row.establishment).toBe('Clinique Démo du Matam');
    expect(row.act).toBe('Consultation de médecine générale');
    expect(row.date).toBe('24/11/2026');
    expect(row.patientShare).toBe(formatGnf(gnf(5_000)));
  });
});

describe('demo vouchers and the coverage summary (T26)', () => {
  it('books the seeded vouchers’ insurer shares in member.consumed once rights are verified', async () => {
    resetMember();
    const tasks: (() => void)[] = [];
    await submitEnrolment(
      {
        source: 'photo',
        lastName: 'Diaby',
        firstName: 'Ibrahim',
        insurerName: 'Mutuelle Démo Conakry',
        memberNumber: 'MDC-2026-00417',
        validUntil: new Date('2099-06-30T00:00:00Z'),
      },
      { schedule: (fn) => void tasks.push(fn) },
    );
    expect(getMember()?.consumed).toBe(0);
    tasks.splice(0).forEach((f) => f());
    // Titulaire 25 000 × 80 % = 20 000; enfant 40 000 × 50 % = 20 000.
    expect(getMember()?.status).toBe('verifie');
    expect(getMember()?.consumed).toBe(40_000);
    expect(remainingCeiling(getMember()!)).toBe(1_960_000);
    resetMember();
  });
});
