import { describe, expect, it } from 'vitest';

import { generateNonce } from './nonce';

describe('generateNonce', () => {
  it('is alphanumeric, never contains ":" and has at least 12 characters', () => {
    for (let i = 0; i < 50; i++) {
      const nonce = generateNonce();
      expect(nonce).toMatch(/^[A-Za-z0-9]+$/);
      expect(nonce).not.toContain(':');
      expect(nonce.length).toBeGreaterThanOrEqual(12);
    }
  });

  it('differs between two calls', () => {
    expect(generateNonce()).not.toBe(generateNonce());
  });
});
