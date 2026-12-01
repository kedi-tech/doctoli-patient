import { describe, expect, it } from 'vitest';

import { bps, gnf } from '@doctoli/domain/money';

import { ceilingUsedPercent, formatBpsPercent } from './percent';

describe('ceilingUsedPercent', () => {
  it('returns an integer percentage of the ceiling consumed', () => {
    expect(ceilingUsedPercent(gnf(500_000), gnf(2_000_000))).toBe(25);
    expect(ceilingUsedPercent(gnf(333_333), gnf(1_000_000))).toBe(33);
    expect(ceilingUsedPercent(gnf(0), gnf(2_000_000))).toBe(0);
  });

  it('clamps to 0-100', () => {
    expect(ceilingUsedPercent(gnf(3_000_000), gnf(2_000_000))).toBe(100);
    expect(ceilingUsedPercent(-100 as ReturnType<typeof gnf>, gnf(2_000_000))).toBe(0);
  });

  it('is 0 when the ceiling is not positive', () => {
    expect(ceilingUsedPercent(gnf(10), gnf(0))).toBe(0);
  });
});

describe('formatBpsPercent', () => {
  const NNBSP = ' ';
  it('formats whole percentages with a narrow no-break space', () => {
    expect(formatBpsPercent(bps(8000))).toBe(`80${NNBSP}%`);
    expect(formatBpsPercent(bps(5000))).toBe(`50${NNBSP}%`);
  });

  it('uses a decimal comma', () => {
    expect(formatBpsPercent(bps(7550))).toBe(`75,5${NNBSP}%`);
  });
});
