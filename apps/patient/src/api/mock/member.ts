/**
 * The enrolled insured member, as the insurer's system would hold it.
 *
 * Pure TypeScript with no react-native import so it runs under node in tests.
 * The home screen reads it through `getMember` / `subscribeMember`.
 */

import type { Beneficiary, InsuredMember } from '@doctoli/domain/coverage';
import { bps, gnf, type Bps } from '@doctoli/domain/money';

export const DEMO_INSURERS = [
  { id: 'ins-mdc', name: 'Mutuelle Démo Conakry' },
  { id: 'ins-adk', name: 'Assurance Démo Kaloum' },
] as const;

export const ANNUAL_CEILING = gnf(2_000_000);
export const VERIFICATION_DELAY_MS = 3000;

export type EnrolmentInput = {
  source: 'photo' | 'manual';
  lastName: string;
  firstName: string;
  insurerId?: string;
  insurerName: string;
  companyName?: string;
  memberNumber: string;
  coverageRateBps?: Bps;
  validUntil?: Date;
};

export type EnrolmentOptions = {
  /** Runs `fn` after `ms`. Injected by tests; defaults to `setTimeout`. */
  schedule?: (fn: () => void, ms: number) => (() => void) | void;
  now?: () => Date;
};

type Listener = (member: InsuredMember | null) => void;

let member: InsuredMember | null = null;
let cancelPending: (() => void) | undefined;
/**
 * Runs once when the rights check flips a member to verifie. The vouchers mock
 * registers it to book the demo vouchers' insurer shares in `consumed`, so the
 * coverage summary and every remaining-ceiling figure agree with them.
 */
let onVerified: ((verified: InsuredMember) => InsuredMember) | undefined;

export function setOnVerified(fn: ((verified: InsuredMember) => InsuredMember) | undefined): void {
  onVerified = fn;
}
const listeners = new Set<Listener>();

function emit() {
  listeners.forEach((l) => l(member));
}

export function getMember(): InsuredMember | null {
  return member;
}

export function subscribeMember(cb: Listener): () => void {
  listeners.add(cb);
  return () => void listeners.delete(cb);
}

/** Test helper: forget the enrolled member and every listener. */
export function resetMember(): void {
  cancelPending?.();
  cancelPending = undefined;
  member = null;
  listeners.clear();
}

/**
 * Forgets the enrolled member and cancels the pending rights check. Called on
 * sign-out so the next user on the device never sees this member.
 */
export function clearMember(): void {
  cancelPending?.();
  cancelPending = undefined;
  member = null;
  emit();
}

function isDiabyCard(input: EnrolmentInput): boolean {
  return (
    input.source === 'photo' &&
    input.lastName.trim().toLowerCase() === 'diaby' &&
    input.firstName.trim().toLowerCase() === 'ibrahim'
  );
}

export async function submitEnrolment(
  input: EnrolmentInput,
  options: EnrolmentOptions = {},
): Promise<InsuredMember> {
  const schedule =
    options.schedule ??
    ((fn: () => void, ms: number) => {
      const handle = setTimeout(fn, ms);
      return () => clearTimeout(handle);
    });
  cancelPending?.();
  cancelPending = undefined;
  const now = options.now?.() ?? new Date();
  const rate = input.coverageRateBps ?? bps(8000);
  const insurer =
    DEMO_INSURERS.find((i) => i.id === input.insurerId) ??
    DEMO_INSURERS.find((i) => i.name === input.insurerName);
  const fullName = `${input.lastName.trim()} ${input.firstName.trim()}`.trim();
  const memberNumber = input.memberNumber.trim();

  const beneficiaries: Beneficiary[] = [
    { id: `${memberNumber}-0`, fullName, relation: 'titulaire', coverageRateBps: rate },
  ];
  if (isDiabyCard(input)) {
    beneficiaries.push(
      { id: `${memberNumber}-1`, fullName: 'Mamadou Saliou Diallo', relation: 'conjoint', coverageRateBps: bps(8000) },
      { id: `${memberNumber}-2`, fullName: 'Aliou Diallo', relation: 'enfant', coverageRateBps: bps(5000) },
    );
  }

  const oneYearOn = new Date(now);
  oneYearOn.setFullYear(oneYearOn.getFullYear() + 1);

  const created: InsuredMember = {
    id: `mem-${memberNumber}`,
    insurerId: insurer?.id ?? 'ins-unknown',
    insurerName: insurer?.name ?? input.insurerName.trim(),
    companyName: input.companyName?.trim() || undefined,
    policyNumber: memberNumber,
    memberNumber,
    validUntil: input.validUntil ?? oneYearOn,
    status: 'en_attente',
    annualCeiling: ANNUAL_CEILING,
    consumed: gnf(0),
    beneficiaries,
  };
  member = created;
  emit();

  scheduleVerification(created, schedule);

  return created;
}

function scheduleVerification(
  target: InsuredMember,
  schedule: NonNullable<EnrolmentOptions['schedule']>,
) {
  // The insurer's rights check, simulated.
  cancelPending = schedule(() => {
    cancelPending = undefined;
    if (member?.id !== target.id) return;
    const verified: InsuredMember = { ...member, status: 'verifie' };
    member = onVerified ? onVerified(verified) : verified;
    emit();
  }, VERIFICATION_DELAY_MS) ?? undefined;
}

/** JSON-safe form of a member: `validUntil` as an ISO string. */
export type StoredMember = Omit<InsuredMember, 'validUntil'> & { validUntil: string };

export function serializeMember(m: InsuredMember): string {
  const stored: StoredMember = { ...m, validUntil: m.validUntil.toISOString() };
  return JSON.stringify(stored);
}

/** Inverse of `serializeMember`; null on anything unreadable. */
export function reviveMember(raw: string): InsuredMember | null {
  try {
    const parsed = JSON.parse(raw) as StoredMember;
    const validUntil = new Date(parsed.validUntil);
    if (!parsed.id || !Array.isArray(parsed.beneficiaries) || Number.isNaN(validUntil.getTime())) {
      return null;
    }
    return { ...parsed, validUntil };
  } catch {
    return null;
  }
}

/**
 * Puts a persisted member back after a restart. A 'verifie' member starts no
 * timer; an 'en_attente' one restarts the full verification delay (the check
 * was interrupted, so it begins again).
 */
export function restoreMember(restored: InsuredMember, options: EnrolmentOptions = {}): void {
  cancelPending?.();
  cancelPending = undefined;
  member = restored;
  emit();
  if (restored.status === 'en_attente') {
    const schedule =
      options.schedule ??
      ((fn: () => void, ms: number) => {
        const handle = setTimeout(fn, ms);
        return () => clearTimeout(handle);
      });
    scheduleVerification(restored, schedule);
  }
}
