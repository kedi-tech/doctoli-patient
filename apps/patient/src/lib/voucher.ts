/**
 * Pure helpers for the care-voucher screens. No react-native import, so they
 * run under vitest.
 */

import type { CareVoucher } from '@doctoli/domain/care-voucher';
import { formatGnf } from '@doctoli/domain/money';
import type { PartnerEstablishment } from '@doctoli/domain/network';

import { seedNetwork } from '@/api/mock/network';

export type VoucherStatusKey = 'issued' | 'used' | 'cancelled';

/** Key into `t.consultations.vouchers.status`. */
export function voucherStatusKey(status: CareVoucher['status']): VoucherStatusKey {
  switch (status) {
    case 'emis':
      return 'issued';
    case 'utilise':
      return 'used';
    case 'annule':
      return 'cancelled';
  }
}

/** A glyph so the status never rests on colour alone. */
export function voucherStatusGlyph(status: CareVoucher['status']): string {
  return status === 'emis' ? '●' : status === 'utilise' ? '✓' : '✕';
}

const p2 = (n: number) => String(n).padStart(2, '0');

/** dd/mm/yyyy. Conakry is UTC+0, so UTC getters are local time. */
export function formatVoucherDate(d: Date): string {
  return `${p2(d.getUTCDate())}/${p2(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}`;
}

/** HH:mm, Conakry time. */
export function formatVoucherTime(d: Date): string {
  return `${p2(d.getUTCHours())}:${p2(d.getUTCMinutes())}`;
}

export function establishmentOf(voucher: CareVoucher, network: PartnerEstablishment[] = seedNetwork()) {
  return network.find((e) => e.id === voucher.establishmentId);
}

export function voucherRow(voucher: CareVoucher, network?: PartnerEstablishment[]) {
  return {
    establishment: establishmentOf(voucher, network)?.name ?? voucher.establishmentId,
    act: voucher.act,
    date: formatVoucherDate(voucher.issuedAt),
    patientShare: formatGnf(voucher.patientShare),
  };
}
