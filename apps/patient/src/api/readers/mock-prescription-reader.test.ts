import { describe, expect, it } from 'vitest';

import { seedNetwork } from '@/api/mock/network';
import { catalogueItem } from '@/api/mock/store';

import { createMockPrescriptionReader } from './mock-prescription-reader';

describe('mock prescription reader', () => {
  const now = new Date('2026-11-24T10:00:00Z');
  const reader = createMockPrescriptionReader(0, () => now);

  it('reads Dr Jean Claude Kolie, issued three days ago, from a network establishment', async () => {
    const r = await reader.read('file:///x.jpg');
    expect(r.prescriberName).toBe('Dr Jean Claude Kolie');
    expect(r.issuedAt.toISOString()).toBe('2026-11-21T10:00:00.000Z');
    const est = seedNetwork().find((e) => e.id === r.prescriberEstablishmentId);
    expect(est?.insurerIds).toContain('ins-mdc');
  });

  it('returns two matched lines and one unmatched low-confidence line', async () => {
    const r = await reader.read('x');
    expect(r.lines).toHaveLength(3);
    expect(catalogueItem(r.lines[0].catalogueItemId!)).toBeDefined();
    expect(catalogueItem(r.lines[1].catalogueItemId!)).toBeDefined();
    expect(r.lines[2]).toMatchObject({ text: 'Sirop XYZ 100 ml', dosage: '1 c. à s. × 3/j' });
    expect(r.lines[2].catalogueItemId).toBeUndefined();
    expect(r.lowConfidenceLines).toEqual([2]);
    expect(r.confidence).toBe('basse');
  });

  it('rejects with an AbortError when aborted', async () => {
    const slow = createMockPrescriptionReader(1500);
    const c = new AbortController();
    const pending = slow.read('a', c.signal);
    c.abort();
    await expect(pending).rejects.toMatchObject({ name: 'AbortError' });
  });
});
