import { describe, expect, it } from 'vitest';

import { isIssueFresh } from './issue';

const issue = { issuedAt: 1_000_000, nonce: 'abc', beneficiaryId: 'b1' };

describe('isIssueFresh', () => {
  it('is fresh just under 60 s', () => {
    expect(isIssueFresh(issue, 'b1', 1_000_000 + 59_999)).toBe(true);
  });

  it('is stale at exactly 60 s', () => {
    expect(isIssueFresh(issue, 'b1', 1_000_000 + 60_000)).toBe(false);
  });

  it('is stale for a different beneficiary', () => {
    expect(isIssueFresh(issue, 'b2', 1_000_000 + 1)).toBe(false);
  });

  it('is stale when no beneficiary is selected', () => {
    expect(isIssueFresh(issue, undefined, 1_000_000)).toBe(false);
  });
});
