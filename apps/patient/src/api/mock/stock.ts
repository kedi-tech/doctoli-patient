/**
 * What each demo network pharmacy has on its shelves, by catalogue item.
 *
 * Shaped around the mock prescription (amoxicilline + paracétamol) so that,
 * in both demo insurers' networks, one pharmacy can fill it completely, one
 * only partly and one not at all. Pure TypeScript, so it runs in tests.
 */

import type { CatalogueItemId } from '@doctoli/domain/catalogue';

const EVERYTHING: CatalogueItemId[] = [
  'cat-para-500',
  'cat-ibu-400',
  'cat-sro',
  'cat-tdr-palu',
  'cat-betadine',
  'cat-vitc',
  'cat-amox-500',
  'cat-arte',
  'cat-amlo',
];

const STOCK: Record<string, ReadonlySet<CatalogueItemId>> = {
  // Complete, in both networks.
  'est-pha-kaloum': new Set(EVERYTHING),
  // Complete (Mutuelle Démo Conakry only).
  'est-pha-matam': new Set(EVERYTHING.filter((id) => id !== 'cat-arte')),
  // Partial: paracétamol but no amoxicilline (Mutuelle Démo Conakry).
  'est-pha-dixinn': new Set(['cat-para-500', 'cat-ibu-400', 'cat-sro', 'cat-betadine']),
  // Partial: amoxicilline but no paracétamol (Assurance Démo Kaloum).
  'est-pha-ratoma': new Set(['cat-amox-500', 'cat-arte', 'cat-sro']),
  // None of the prescription, in both networks.
  'est-pha-matoto': new Set(['cat-sro', 'cat-tdr-palu', 'cat-vitc']),
};

const EMPTY: ReadonlySet<CatalogueItemId> = new Set();

export function stockOf(pharmacyId: string): ReadonlySet<CatalogueItemId> {
  return STOCK[pharmacyId] ?? EMPTY;
}
