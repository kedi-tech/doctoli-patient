import { beforeEach, describe, expect, it, vi } from 'vitest';

// SecureStore is native-only: stub it with an in-memory map.
const store = vi.hoisted(() => new Map<string, string>());
vi.mock('expo-secure-store', () => ({
  getItemAsync: async (k: string) => store.get(k) ?? null,
  setItemAsync: async (k: string, v: string) => void store.set(k, v),
  deleteItemAsync: async (k: string) => void store.delete(k),
}));

import { DEMO_OTP_CODE } from '@doctoli/domain/session-policy';

import { mockAuthApi } from './auth';
import { getMember, submitEnrolment } from './member';

describe('skipInsurance', () => {
  beforeEach(() => store.clear());

  it('forgets a restored member and removes it from storage', async () => {
    const challenge = await mockAuthApi.requestOtp('+224620000000');
    await mockAuthApi.verifyOtp(challenge.challengeId, DEMO_OTP_CODE);
    await submitEnrolment(
      { source: 'manual', lastName: 'Diaby', firstName: 'Ibrahim', insurerName: 'Mutuelle Démo Conakry', memberNumber: 'MDC-1' },
      { schedule: () => undefined },
    );
    await Promise.resolve();
    expect(store.has('doctoli.member')).toBe(true);

    const session = await mockAuthApi.skipInsurance();

    await Promise.resolve();
    expect(session.insurance).toBeUndefined();
    expect(getMember()).toBeNull();
    expect(store.has('doctoli.member')).toBe(false);
  });
});
