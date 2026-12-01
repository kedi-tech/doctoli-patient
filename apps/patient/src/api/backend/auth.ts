/**
 * `PatientAuthApi` against the real server (FRONTEND-API §3, §4.1).
 *
 * The server tracks onboarding as flags (`needsConsent`, `needsProfile`,
 * `insurance`); the app tracks a `stage`. `toSession` derives one from the
 * other. A few things the server does not hand back — the date of birth, the
 * free-text address, whether the patient chose "plus tard" for insurance —
 * are kept on the device next to the tokens.
 */

import * as SecureStore from 'expo-secure-store';

import type { OtpChallenge, OtpResult, PatientAuthApi } from '@doctoli/domain/contract';
import { remainingCeiling } from '@doctoli/domain/coverage';
import {
  normalisePhone,
  OnboardingStage,
  type InsuranceLink,
  type PatientProfile,
  type Session,
} from '@doctoli/domain/session';
import { isApiError, type ServerSession } from '@doctoli/api-client';

import { cache, clear as clearCache, hydrate } from './cache';
import { authClient, http } from './http';
import { toDay } from './mappers';

const LOCAL_KEY = 'doctoli.backend.local';

type Local = {
  phone?: string;
  consentedAt?: string;
  profile?: { fullName: string; dateOfBirth: string; addressDescription: string; secondaryPhone?: string };
  insurance?: InsuranceLink;
  /** The patient finished the insurance step, with or without a card. */
  insuranceDecided?: boolean;
};

let local: Local | undefined;

async function readLocal(): Promise<Local> {
  if (local) return local;
  try {
    const raw = await SecureStore.getItemAsync(LOCAL_KEY);
    local = raw ? (JSON.parse(raw) as Local) : {};
  } catch {
    local = {};
  }
  return local;
}

async function writeLocal(patch: Partial<Local>): Promise<Local> {
  local = { ...(await readLocal()), ...patch };
  try {
    await SecureStore.setItemAsync(LOCAL_KEY, JSON.stringify(local));
  } catch {
    // No secure storage (web): this launch only.
  }
  return local;
}

async function clearLocal(): Promise<void> {
  local = {};
  try {
    await SecureStore.deleteItemAsync(LOCAL_KEY);
  } catch {
    // Nothing stored.
  }
}

/** "Diaby Ibrahim" → last name first, as the card and the profile screen write it. */
export function splitFullName(fullName: string): { lastName: string; firstName: string } {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length < 2) return { lastName: parts[0] ?? '', firstName: parts[0] ?? '' };
  return { lastName: parts[0]!, firstName: parts.slice(1).join(' ') };
}

/** The verified card, as the order screens expect it on the session. */
function insuranceFromMember(): InsuranceLink | undefined {
  const member = cache.member();
  if (!member || member.status !== 'verifie') return undefined;
  const holder = member.beneficiaries.find((b) => b.relation === 'titulaire') ?? member.beneficiaries[0];
  return {
    insurerName: member.insurerName,
    holderName: holder?.fullName ?? '',
    policyNumber: member.policyNumber,
    memberNumber: member.memberNumber,
    coverageRateBps: holder?.coverageRateBps ?? 0,
    remainingCeiling: remainingCeiling(member),
  };
}

function toSession(server: ServerSession, l: Local, token: string): Session {
  const hasCard = !!server.insurance && server.insurance !== 'aucune';
  const stage = server.needsConsent
    ? OnboardingStage.CONSENT
    : server.needsProfile
      ? OnboardingStage.PROFILE
      : hasCard || l.insuranceDecided
        ? OnboardingStage.COMPLETE
        : OnboardingStage.INSURANCE;

  const fullName = server.fullName ?? l.profile?.fullName ?? '';
  const profile: PatientProfile | undefined = server.needsProfile
    ? undefined
    : {
        fullName,
        // Not returned by the server: what this device recorded, else unknown.
        dateOfBirth: new Date(l.profile?.dateOfBirth ?? '1900-01-01T00:00:00Z'),
        addressDescription: l.profile?.addressDescription ?? '',
        secondaryPhone: l.profile?.secondaryPhone,
      };

  return {
    token,
    userId: server.patientId ?? server.accountId,
    phone: l.phone ?? server.phone,
    stage,
    consentedAt: server.needsConsent ? undefined : new Date(l.consentedAt ?? 0),
    profile,
    insurance: insuranceFromMember() ?? l.insurance,
  };
}

/** Reads the server's view of the account and, once onboarded, loads the data screens read. */
async function currentSession(server?: ServerSession): Promise<Session> {
  const me = server ?? (await authClient.me());
  const l = await readLocal();
  const token = (await http.tokens.load())?.accessToken ?? '';
  // The patient endpoints refuse until consent is recorded.
  if (!me.needsConsent) await hydrate();
  return toSession(me, l, token);
}

const RESEND_FALLBACK_SEC = 60;

export const backendAuthApi: PatientAuthApi = {
  async requestOtp(phone): Promise<OtpChallenge> {
    const normalised = normalisePhone(phone);
    const sent = await authClient.requestOtp(normalised);
    const now = Date.now();
    return {
      // The server keys the challenge by phone + app, so the phone is the handle.
      challengeId: normalised,
      expiresAt: new Date(now + sent.expiresInSec * 1000),
      canResendAt: new Date(now + (sent.retryAfterSec ?? RESEND_FALLBACK_SEC) * 1000),
    };
  },

  async verifyOtp(challengeId, code): Promise<OtpResult> {
    try {
      const result = await authClient.verifyOtp(challengeId, code);
      await writeLocal({ phone: challengeId });
      return { ok: true, session: await currentSession(result.session) };
    } catch (error) {
      if (isApiError(error, 'wrong_otp')) return { ok: false, reason: 'invalid_code' };
      if (isApiError(error, 'otp_expired')) return { ok: false, reason: 'expired' };
      if (isApiError(error, 'otp_locked') || isApiError(error, 'too_many_requests')) {
        return { ok: false, reason: 'too_many_attempts' };
      }
      throw error;
    }
  },

  async recordConsent() {
    const res = await http.post<{ consentedAt?: string }>('/patient/consent', { textVersion: 'v1.0' });
    await writeLocal({ consentedAt: res?.consentedAt ?? new Date().toISOString() });
    return currentSession();
  },

  async completeProfile(profile) {
    const { lastName, firstName } = splitFullName(profile.fullName);
    await http.put('/patient/profile', {
      firstName: firstName.slice(0, 80),
      lastName: lastName.slice(0, 80),
      birthDate: Number.isNaN(profile.dateOfBirth.getTime()) ? undefined : toDay(profile.dateOfBirth),
    });
    await writeLocal({
      profile: {
        fullName: profile.fullName,
        dateOfBirth: profile.dateOfBirth.toISOString(),
        addressDescription: profile.addressDescription,
        secondaryPhone: profile.secondaryPhone,
      },
    });
    return currentSession();
  },

  async attachInsurance(insurance) {
    // The card itself was sent by `submitEnrolment`; this finishes onboarding.
    await writeLocal({ insurance, insuranceDecided: true });
    return currentSession();
  },

  async skipInsurance() {
    await http.post('/patient/insurance/skip');
    await writeLocal({ insurance: undefined, insuranceDecided: true });
    cache.setMember(null);
    return currentSession();
  },

  async restoreSession() {
    try {
      const me = await authClient.restore();
      if (!me) return null;
      return await currentSession(me);
    } catch {
      // Offline at launch, or the server is down: the patient signs in again
      // rather than landing in an app whose every screen would fail.
      return null;
    }
  },

  async signOut() {
    await authClient.logout();
    await clearLocal();
    clearCache();
  },
};
