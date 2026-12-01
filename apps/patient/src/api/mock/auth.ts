/**
 * In-memory auth with a persisted session, standing in for the Node API.
 *
 * The session is kept in SecureStore rather than AsyncStorage because it holds
 * a bearer token: on Android that means the Keystore, so a rooted-device dump
 * of the app's sandbox does not hand over someone's medical account. The
 * onboarding draft alongside it is not sensitive, but lives in the same record
 * so that a half-finished signup survives a cold start as one atomic thing.
 */

import * as SecureStore from 'expo-secure-store';

import type { PatientAuthApi, OtpChallenge, OtpResult } from '@doctoli/domain/contract';
import {
  clearMember,
  getMember,
  restoreMember,
  reviveMember,
  serializeMember,
  subscribeMember,
} from '@/api/mock/member';
import { DEMO_OTP_CODE } from '@doctoli/domain/session-policy';
import {
  OnboardingStage,
  normalisePhone,
  requiresConsent,
  type InsuranceLink,
  type PatientProfile,
  type Session,
} from '@doctoli/domain/session';

const SESSION_KEY = 'doctoli.session';
const MEMBER_KEY = 'doctoli.member';

async function writeStoredMember(raw: string | null): Promise<void> {
  try {
    if (raw) await SecureStore.setItemAsync(MEMBER_KEY, raw);
    else await SecureStore.deleteItemAsync(MEMBER_KEY);
  } catch {
    // Same stance as the session: no secure hardware means no persistence.
  }
}

// The enrolled member lives next to the session so a restart does not lose it.
// Every change (enrolment, verification, sign-out) is mirrored to storage.
subscribeMember((m) => void writeStoredMember(m ? serializeMember(m) : null));

/** The code every mock challenge accepts. Never ships past the mock. */

const OTP_TTL_MS = 5 * 60 * 1000;
const RESEND_COOLDOWN_MS = 30 * 1000;
const MAX_ATTEMPTS = 5;

type Challenge = {
  id: string;
  phone: string;
  expiresAt: Date;
  attempts: number;
};

/**
 * Kept on `globalThis` rather than in module scope: Fast Refresh re-runs this
 * module while the OTP screen stays mounted, and a module-level Map would come
 * back empty — every code typed after that would read as "expired".
 */
const globalForMock = globalThis as typeof globalThis & {
  __doctoliOtpChallenges?: Map<string, Challenge>;
};
const challenges = (globalForMock.__doctoliOtpChallenges ??= new Map<string, Challenge>());

/**
 * SecureStore is native-only; on web it throws. Falling back keeps the web
 * build usable for layout work without pretending it is secure storage.
 */
async function readStoredSession(): Promise<Session | null> {
  try {
    const raw = await SecureStore.getItemAsync(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    // A session saved by an older build may be waiting at a removed step
    // ('account_type' or 'pharmacy') or belong to a pharmacist account, which
    // this app no longer serves. Carry all of them on as a patient signup.
    if (
      parsed.stage === 'account_type' ||
      parsed.stage === 'pharmacy' ||
      parsed.accountType === 'pharmacist'
    ) {
      parsed.stage = OnboardingStage.PROFILE;
    }
    delete parsed.accountType;
    const consentedAt = parsed.consentedAt ? new Date(parsed.consentedAt) : undefined;
    delete parsed.pharmacy;
    const restored = {
      ...parsed,
      consentedAt,
      profile: parsed.profile
        ? { ...parsed.profile, dateOfBirth: new Date(parsed.profile.dateOfBirth) }
        : undefined,
      // A session written before the cardholder name existed still has to
      // render; the patient's own name is the assumption that field was
      // implicitly making anyway.
      insurance: parsed.insurance
        ? {
            ...parsed.insurance,
            holderName: parsed.insurance.holderName ?? parsed.profile?.fullName ?? '',
          }
        : undefined,
    } as Session;
    // A session stored before the consent step existed must give consent
    // before anything else; recordConsent then resumes it where it was.
    if (requiresConsent(restored)) restored.stage = OnboardingStage.CONSENT;
    return restored;
  } catch {
    return null;
  }
}

async function writeStoredSession(session: Session | null): Promise<void> {
  try {
    if (session) {
      await SecureStore.setItemAsync(SESSION_KEY, JSON.stringify(session));
    } else {
      await SecureStore.deleteItemAsync(SESSION_KEY);
    }
  } catch {
    // A device with no secure hardware still gets a working in-memory session
    // for this launch; it simply will not survive a restart.
  }
}

let current: Session | null = null;

function randomId(): string {
  return Math.random().toString(36).slice(2, 12);
}

export const mockAuthApi: PatientAuthApi = {
  async requestOtp(phone) {
    const id = randomId();
    challenges.set(id, {
      id,
      phone: normalisePhone(phone),
      expiresAt: new Date(Date.now() + OTP_TTL_MS),
      attempts: 0,
    });

    const challenge: OtpChallenge = {
      challengeId: id,
      expiresAt: new Date(Date.now() + OTP_TTL_MS),
      canResendAt: new Date(Date.now() + RESEND_COOLDOWN_MS),
    };
    return challenge;
  },

  async verifyOtp(challengeId, code): Promise<OtpResult> {
    const challenge = challenges.get(challengeId);
    if (!challenge) return { ok: false, reason: 'expired' };

    if (challenge.expiresAt.getTime() <= Date.now()) {
      challenges.delete(challengeId);
      return { ok: false, reason: 'expired' };
    }

    challenge.attempts += 1;
    if (challenge.attempts > MAX_ATTEMPTS) {
      // Burn the challenge rather than let it be brute-forced.
      challenges.delete(challengeId);
      return { ok: false, reason: 'too_many_attempts' };
    }

    if (code !== DEMO_OTP_CODE) return { ok: false, reason: 'invalid_code' };

    challenges.delete(challengeId);
    const session: Session = {
      token: `tok_${randomId()}`,
      userId: `usr_${randomId()}`,
      phone: challenge.phone,
      // This app is for patients only, so there is no account-type fork:
      // a verified number goes straight to the patient profile.
      stage: OnboardingStage.CONSENT,
    };
    current = session;
    await writeStoredSession(session);
    return { ok: true, session };
  },

  async recordConsent() {
    if (!current) throw new Error('Not signed in');
    // A brand-new session moves on to the profile; a legacy one that already
    // has a profile (and maybe a policy) is put back where it was.
    const stage = current.profile
      ? current.insurance
        ? OnboardingStage.COMPLETE
        : OnboardingStage.INSURANCE
      : OnboardingStage.PROFILE;
    current = { ...current, consentedAt: new Date(), stage };
    await writeStoredSession(current);
    return current;
  },

  async completeProfile(profile: PatientProfile) {
    if (!current) throw new Error('Not signed in');
    current = { ...current, profile, stage: OnboardingStage.INSURANCE };
    await writeStoredSession(current);
    return current;
  },

  async attachInsurance(insurance: InsuranceLink) {
    if (!current) throw new Error('Not signed in');
    current = { ...current, insurance, stage: OnboardingStage.COMPLETE };
    await writeStoredSession(current);
    return current;
  },

  async skipInsurance() {
    if (!current) throw new Error('Not signed in');
    // No `insurance` on the session is the single source of truth for
    // "uninsured". Nothing else needs a flag: quotes read the coverage off the
    // session, and its absence means every line falls to the patient.
    // A member enrolled earlier (and restored after a restart) must go too,
    // or Home would show a card while pricing treats the patient as uninsured.
    clearMember();
    current = { ...current, insurance: undefined, stage: OnboardingStage.COMPLETE };
    await writeStoredSession(current);
    return current;
  },

  async restoreSession() {
    current = current ?? (await readStoredSession());
    if (current && !getMember()) {
      try {
        const raw = await SecureStore.getItemAsync(MEMBER_KEY);
        const stored = raw ? reviveMember(raw) : null;
        if (stored) restoreMember(stored);
      } catch {
        // Unreadable storage: the patient simply sees no card.
      }
    }
    return current;
  },

  async signOut() {
    current = null;
    clearMember();
    challenges.clear();
    await writeStoredMember(null);
    await writeStoredSession(null);
  },
};


/**
 * The signed-in session, for the other mocks.
 *
 * Against the real API this does not exist: the server reads the caller's
 * token and prices the quote itself. It is here only so the patient mock can
 * apply the right coverage without the app telling it what to charge — which
 * is precisely the thing a client must never be trusted to do.
 */
export function currentMockSession(): Session | null {
  return current;
}
