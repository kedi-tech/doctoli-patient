/**
 * The patient's care vouchers (bons de prise en charge), seeded locally.
 *
 * The clinic console issues vouchers in its own mock store; this app has no
 * link to it, so the member's two demo vouchers are built here with the shared
 * `issueVoucher`, which makes the shares real rather than typed in. They exist
 * only while the member's rights are verified, and are rebuilt whenever the
 * member changes.
 *
 * Pure TypeScript with no react-native import so it runs under node in tests.
 */

import { issueVoucher, type CareVoucher } from '@doctoli/domain/care-voucher';
import { rightsAt, type InsuredMember } from '@doctoli/domain/coverage';
import { addGnf, gnf } from '@doctoli/domain/money';
import type { PartnerEstablishment } from '@doctoli/domain/network';

import { getMember, setOnVerified, subscribeMember } from './member';
import { seedNetwork } from './network';

const DAY_MS = 86_400_000;

function pickEstablishment(
  member: InsuredMember,
  kind: PartnerEstablishment['kind'],
  specialty: string,
): PartnerEstablishment | undefined {
  const inNetwork = seedNetwork().filter(
    (e) => e.kind === kind && e.insurerIds.includes(member.insurerId),
  );
  return inNetwork.find((e) => e.specialties.includes(specialty)) ?? inNetwork[0];
}

/**
 * The demo vouchers for `member` at `now`: an 'emis' one today for the
 * titulaire, and a 'utilise' paediatric one 12 days ago for the enfant (when
 * the card has one). Nothing unless rights are verified.
 */
export function seedVouchers(member: InsuredMember | null, now: Date = new Date()): CareVoucher[] {
  if (!member || rightsAt(member, now) !== 'verifie') return [];
  const result: CareVoucher[] = [];

  const clinic = pickEstablishment(member, 'clinique', 'Médecine générale');
  if (clinic) {
    result.push(
      issueVoucher({
        member,
        beneficiaryId: member.beneficiaries[0].id,
        establishmentId: clinic.id,
        act: 'Consultation de médecine générale',
        tariff: gnf(25_000),
        now,
        id: `bon-${member.memberNumber}-1`,
      }),
    );
  }

  const child = member.beneficiaries.find((b) => b.relation === 'enfant');
  const hospital = pickEstablishment(member, 'hopital', 'Pédiatrie');
  if (child && hospital) {
    result.push({
      ...issueVoucher({
        member,
        beneficiaryId: child.id,
        establishmentId: hospital.id,
        act: 'Consultation pédiatrique',
        tariff: gnf(40_000),
        now: new Date(now.getTime() - 12 * DAY_MS),
        id: `bon-${member.memberNumber}-2`,
      }),
      status: 'utilise',
    });
  }
  return result;
}

type Listener = (vouchers: CareVoucher[]) => void;

// The demo vouchers were paid out of the member's ceiling: book their insurer
// shares in `consumed` when rights are verified (once, on the flip), so the
// coverage summary, the pre-authorisation and the checkout see the same figure.
setOnVerified((verified) => ({
  ...verified,
  consumed: addGnf(verified.consumed, ...seedVouchers(verified).map((v) => v.insurerShare)),
}));

let vouchers: CareVoucher[] = seedVouchers(getMember());
const listeners = new Set<Listener>();

subscribeMember((m) => {
  vouchers = seedVouchers(m);
  listeners.forEach((l) => l(vouchers));
});

export function listVouchers(): CareVoucher[] {
  return vouchers;
}

export function getVoucher(id: string): CareVoucher | undefined {
  return vouchers.find((v) => v.id === id);
}

export function subscribeVouchers(cb: Listener): () => void {
  listeners.add(cb);
  return () => void listeners.delete(cb);
}
