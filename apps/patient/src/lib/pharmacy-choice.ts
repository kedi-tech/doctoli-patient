/**
 * Pure helpers for choosing the pharmacy a prescription goes to: which
 * pharmacies, how much of the prescription each can fill, and in what order.
 * No react-native import, so they run under vitest.
 */

import { prescriptionAvailability, type Availability } from '@doctoli/domain/availability';
import type { CatalogueItemId } from '@doctoli/domain/catalogue';
import { distanceMetres } from '@doctoli/domain/checkpoint';
import type { GeoPoint } from '@doctoli/domain/dto';
import { filterNetwork, type PartnerEstablishment } from '@doctoli/domain/network';

export type PharmacyChoice = PartnerEstablishment & {
  distanceKm: number;
  availability: Availability;
  missing: CatalogueItemId[];
};

export type AvailabilityWords = {
  complete: string;
  partial: (missingCount: number) => string;
  none: string;
};

export function availabilityBadgeText(
  a: { availability: Availability; missing: readonly unknown[] },
  words: AvailabilityWords,
): string {
  if (a.availability === 'complete') return words.complete;
  if (a.availability === 'partielle') return words.partial(a.missing.length);
  return words.none;
}

const RANK: Record<Availability, number> = { complete: 0, partielle: 1, aucune: 2 };

/** Complete first, then partial, then none; within each, nearest first. */
export function sortPharmacyChoices<T extends { availability: Availability; distanceKm: number }>(
  rows: readonly T[],
): T[] {
  return [...rows].sort(
    (a, b) => RANK[a.availability] - RANK[b.availability] || a.distanceKm - b.distanceKm,
  );
}

function roundedKm(from: GeoPoint, to: GeoPoint): number {
  return Math.round((distanceMetres(from, to) / 1000) * 10) / 10;
}

/**
 * The pharmacies a prescription may go to. With `insurerId` (an insured
 * member with verified rights) only that insurer's network; without it, every
 * pharmacy in the seed.
 */
export function pharmacyChoices(
  list: PartnerEstablishment[],
  opts: {
    insurerId?: string;
    wanted: CatalogueItemId[];
    stockOf: (pharmacyId: string) => ReadonlySet<CatalogueItemId>;
    from: GeoPoint;
    now: Date;
  },
): PharmacyChoice[] {
  const candidates = opts.insurerId
    ? filterNetwork(list, { insurerId: opts.insurerId, kinds: ['pharmacie'], from: opts.from }, opts.now)
    : list.filter((e) => e.kind === 'pharmacie');

  return sortPharmacyChoices(
    candidates.map((e) => ({
      ...e,
      distanceKm: roundedKm(opts.from, e.location),
      ...prescriptionAvailability(opts.wanted, opts.stockOf(e.id)),
    })),
  );
}
