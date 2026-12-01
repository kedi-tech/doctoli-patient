import { describe, expect, it } from 'vitest';

import { seedNetwork } from '@/api/mock/network';
import { stockOf } from '@/api/mock/stock';
import { ordersFr } from '@/i18n/fr/orders';

import {
  availabilityBadgeText,
  pharmacyChoices,
  sortPharmacyChoices,
  type PharmacyChoice,
} from './pharmacy-choice';

const WORDS = ordersFr.pharmacy.availability;
const NOW = new Date(Date.UTC(2026, 10, 24, 10, 0));
const CONAKRY = { latitude: 9.5092, longitude: -13.7122 };
// The Task 24 mock prescription: amoxicilline + paracétamol.
const WANTED = ['cat-amox-500', 'cat-para-500'];

function choice(
  id: string,
  availability: PharmacyChoice['availability'],
  distanceKm: number,
): PharmacyChoice {
  return { id, availability, distanceKm, missing: [] } as unknown as PharmacyChoice;
}

describe('availabilityBadgeText', () => {
  it('names each level, with the French plural on the missing count', () => {
    expect(availabilityBadgeText({ availability: 'complete', missing: [] }, WORDS)).toBe('Complète');
    expect(availabilityBadgeText({ availability: 'partielle', missing: ['a'] }, WORDS)).toBe(
      'Partielle (1 manquant)',
    );
    expect(availabilityBadgeText({ availability: 'partielle', missing: ['a', 'b'] }, WORDS)).toBe(
      'Partielle (2 manquants)',
    );
    expect(availabilityBadgeText({ availability: 'aucune', missing: ['a', 'b'] }, WORDS)).toBe('Aucune');
  });
});

describe('sortPharmacyChoices', () => {
  it('puts complete first, then partial, then none, each by distance', () => {
    const sorted = sortPharmacyChoices([
      choice('none-near', 'aucune', 0.5),
      choice('partial-far', 'partielle', 6),
      choice('complete-far', 'complete', 9),
      choice('partial-near', 'partielle', 1),
      choice('complete-near', 'complete', 2),
    ]);
    expect(sorted.map((c) => c.id)).toEqual([
      'complete-near',
      'complete-far',
      'partial-near',
      'partial-far',
      'none-near',
    ]);
  });
});

describe('pharmacyChoices', () => {
  const seed = seedNetwork(NOW);

  it('lists only the insurer network pharmacies for an insured member', () => {
    const rows = pharmacyChoices(seed, {
      insurerId: 'ins-adk',
      wanted: WANTED,
      stockOf,
      from: CONAKRY,
      now: NOW,
    });
    expect(rows.every((r) => r.kind === 'pharmacie' && r.insurerIds.includes('ins-adk'))).toBe(true);
    expect(rows.map((r) => r.id).sort()).toEqual(['est-pha-kaloum', 'est-pha-matoto', 'est-pha-ratoma']);
  });

  it('lists every seed pharmacy for an uninsured patient', () => {
    const rows = pharmacyChoices(seed, { wanted: WANTED, stockOf, from: CONAKRY, now: NOW });
    expect(rows).toHaveLength(seed.filter((e) => e.kind === 'pharmacie').length);
    expect(rows.every((r) => r.kind === 'pharmacie')).toBe(true);
  });

  it('has a complete, a partial and an empty pharmacy for the mock prescription, sorted that way', () => {
    for (const insurerId of ['ins-mdc', 'ins-adk']) {
      const rows = pharmacyChoices(seed, { insurerId, wanted: WANTED, stockOf, from: CONAKRY, now: NOW });
      const levels = rows.map((r) => r.availability);
      expect(levels).toContain('complete');
      expect(levels).toContain('partielle');
      expect(levels).toContain('aucune');
      expect(levels.indexOf('complete')).toBeLessThan(levels.indexOf('partielle'));
      expect(levels.lastIndexOf('partielle')).toBeLessThan(levels.indexOf('aucune'));
      expect(rows.every((r) => typeof r.distanceKm === 'number')).toBe(true);
    }
  });
});
