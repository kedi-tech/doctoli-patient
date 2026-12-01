import { beforeEach, describe, expect, it } from 'vitest';

import { remainingCeiling } from '@doctoli/domain/coverage';
import { gnf } from '@doctoli/domain/money';

import {
  clearMember,
  getMember,
  resetMember,
  restoreMember,
  reviveMember,
  serializeMember,
  submitEnrolment,
  subscribeMember,
} from './member';

/** A hand-cranked timer so tests never wait. */
function manualTimer() {
  const tasks: Array<() => void> = [];
  return {
    schedule: (fn: () => void) => {
      tasks.push(fn);
      return () => void tasks.splice(tasks.indexOf(fn), 1);
    },
    pending: () => tasks.length,
    flush: () => tasks.splice(0).forEach((f) => f()) };
}

const photo = {
  source: 'photo' as const,
  lastName: 'Diaby',
  firstName: 'Ibrahim',
  insurerName: 'Mutuelle Démo Conakry',
  companyName: 'Société Minière Démo',
  memberNumber: 'MDC-2026-00417',
  coverageRateBps: 8000 as never,
  validUntil: new Date('2027-06-30T00:00:00Z'),
};

describe('submitEnrolment', () => {
  beforeEach(() => resetMember());

  it('starts en_attente then becomes verifie after the injected delay', async () => {
    const timer = manualTimer();
    const seen: string[] = [];
    subscribeMember((m) => m && seen.push(m.status));

    const member = await submitEnrolment(photo, { schedule: timer.schedule });
    expect(member.status).toBe('en_attente');
    expect(getMember()?.status).toBe('en_attente');

    timer.flush();
    expect(getMember()?.status).toBe('verifie');
    expect(seen).toEqual(['en_attente', 'verifie']);
  });

  it('seeds dependants for the Diaby Ibrahim card, titulaire first', async () => {
    const m = await submitEnrolment(photo, { schedule: () => {} });
    expect(m.beneficiaries.map((b) => [b.fullName, b.relation, b.coverageRateBps])).toEqual([
      ['Diaby Ibrahim', 'titulaire', 8000],
      ['Mamadou Saliou Diallo', 'conjoint', 8000],
      ['Aliou Diallo', 'enfant', 5000],
    ]);
  });

  it('gives manual entries no dependants', async () => {
    const m = await submitEnrolment(
      {
        source: 'manual',
        lastName: 'Keita',
        firstName: 'Sekou',
        insurerId: 'ins-adk',
        insurerName: 'Assurance Démo Kaloum',
        memberNumber: 'ADK-1',
      },
      { schedule: () => {} },
    );
    expect(m.beneficiaries).toHaveLength(1);
    expect(m.beneficiaries[0]!.relation).toBe('titulaire');
    expect(m.insurerId).toBe('ins-adk');
  });

  it('sets a 2 000 000 GNF ceiling with nothing consumed', async () => {
    const m = await submitEnrolment(photo, { schedule: () => {} });
    expect(m.annualCeiling).toBe(2_000_000);
    expect(m.consumed).toBe(0);
    expect(remainingCeiling(m)).toBe(gnf(2_000_000));
  });

  it('clearMember cancels the pending verification and forgets the member', async () => {
    const timer = manualTimer();
    const seen: Array<string | null> = [];
    await submitEnrolment(photo, { schedule: timer.schedule });
    subscribeMember((m) => seen.push(m?.status ?? null));

    clearMember();
    expect(timer.pending()).toBe(0);
    timer.flush();

    expect(getMember()).toBeNull();
    expect(seen).toEqual([null]);
  });
});

describe('persistence', () => {
  beforeEach(() => resetMember());

  it('round-trips a member with validUntil revived as a Date', async () => {
    const created = await submitEnrolment(photo, { schedule: manualTimer().schedule });
    const revived = reviveMember(serializeMember(created));
    expect(revived).toEqual(created);
    expect(revived?.validUntil).toBeInstanceOf(Date);
  });

  it('returns null for unreadable input', () => {
    expect(reviveMember('not json')).toBeNull();
    expect(reviveMember('{}')).toBeNull();
  });

  it('restoreMember sets the member and starts no timer for a verifie member', async () => {
    const created = await submitEnrolment(photo, { schedule: manualTimer().schedule });
    const stored = reviveMember(serializeMember({ ...created, status: 'verifie' }))!;
    resetMember();
    const timer = manualTimer();
    restoreMember(stored, { schedule: timer.schedule });
    expect(getMember()).toEqual(stored);
    expect(timer.pending()).toBe(0);
  });

  it('restoreMember restarts verification for an en_attente member', async () => {
    const created = await submitEnrolment(photo, { schedule: manualTimer().schedule });
    const stored = reviveMember(serializeMember(created))!;
    resetMember();
    const timer = manualTimer();
    restoreMember(stored, { schedule: timer.schedule });
    expect(timer.pending()).toBe(1);
    timer.flush();
    expect(getMember()?.status).toBe('verifie');
  });
});
