import { describe, expect, it } from 'vitest';

import { OrderStatus, RECEIVED_STEP } from '@doctoli/domain/order';

import { trackerIndexFor, trackerStepsFor } from './tracker';

describe('trackerStepsFor', () => {
  it('keeps the courier step for livraison', () => {
    expect(trackerStepsFor('livraison')).toEqual([
      RECEIVED_STEP,
      OrderStatus.EN_ATTENTE,
      OrderStatus.PREPARE,
      OrderStatus.EN_COURS_DE_LIVRAISON,
      OrderStatus.LIVRE,
    ]);
  });

  it('skips the courier step for retrait', () => {
    expect(trackerStepsFor('retrait')).toEqual([
      RECEIVED_STEP,
      OrderStatus.EN_ATTENTE,
      OrderStatus.PREPARE,
      OrderStatus.LIVRE,
    ]);
  });
});

describe('trackerIndexFor', () => {
  it('places a handed-over order on its last step', () => {
    expect(trackerIndexFor('retrait', OrderStatus.LIVRE)).toBe(3);
    expect(trackerIndexFor('livraison', OrderStatus.LIVRE)).toBe(4);
  });

  it('is -1 off the happy path', () => {
    expect(trackerIndexFor('retrait', OrderStatus.ANNULEE_PATIENT)).toBe(-1);
    expect(trackerIndexFor('retrait', OrderStatus.EN_COURS_DE_LIVRAISON)).toBe(-1);
  });
});
