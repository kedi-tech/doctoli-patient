import { describe, expect, it } from 'vitest';

import { formatCountdown } from './countdown';

describe('formatCountdown', () => {
  it('formats milliseconds as m:ss', () => {
    expect(formatCountdown(42_000)).toBe('0:42');
    expect(formatCountdown(60_000)).toBe('1:00');
    expect(formatCountdown(125_000)).toBe('2:05');
  });

  it('floors partial seconds', () => {
    expect(formatCountdown(41_999)).toBe('0:41');
    expect(formatCountdown(999)).toBe('0:00');
  });

  it('is never negative', () => {
    expect(formatCountdown(-5_000)).toBe('0:00');
    expect(formatCountdown(0)).toBe('0:00');
  });
});
