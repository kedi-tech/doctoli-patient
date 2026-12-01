import { describe, expect, it } from 'vitest';

import { gnf } from '@doctoli/domain/money';

import { DELIVERY_FEE_DEMO } from '@/api/mock/fees';

import { checkoutTotal } from './checkout';

describe('checkoutTotal', () => {
  it('adds the delivery fee for livraison', () => {
    expect(checkoutTotal(gnf(20_000), 'livraison', gnf(15_000))).toBe(35_000);
  });

  it('is the patient share alone for retrait', () => {
    expect(checkoutTotal(gnf(20_000), 'retrait', gnf(15_000))).toBe(20_000);
  });

  it('uses the single demo fee constant', () => {
    expect(DELIVERY_FEE_DEMO).toBe(15_000);
  });
});
