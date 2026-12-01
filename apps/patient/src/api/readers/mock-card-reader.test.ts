import { describe, expect, it } from 'vitest';

import { createMockCardReader } from './mock-card-reader';

describe('mock card reader', () => {
  const reader = createMockCardReader(0);

  it("returns Diaby Ibrahim's card whatever the input", async () => {
    const a = await reader.read('file:///front.jpg', 'file:///back.jpg');
    const b = await reader.read('x', 'y');
    expect(a).toEqual(b);
    expect(a.lastName).toBe('Diaby');
    expect(a.firstName).toBe('Ibrahim');
    expect(a.insurerName).toBe('Mutuelle Démo Conakry');
    expect(a.companyName).toBe('Société Minière Démo');
    expect(a.coverageRateBps).toBe(8000);
    expect(a.memberNumber).toBe('MDC-2026-00417');
    expect(a.validUntil?.toISOString().slice(0, 10)).toBe('2027-06-30');
  });

  it('flags only the member number as low confidence', async () => {
    const r = await reader.read('a', 'b');
    expect(r.confidence).toBe('basse');
    expect(r.lowConfidenceFields).toEqual(['memberNumber']);
  });

  it('rejects with an AbortError when aborted before the delay ends', async () => {
    const slow = createMockCardReader(1500);
    const controller = new AbortController();
    const pending = slow.read('a', 'b', controller.signal);
    controller.abort();
    await expect(pending).rejects.toMatchObject({ name: 'AbortError' });
  });
});
