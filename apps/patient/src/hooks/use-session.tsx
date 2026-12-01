/**
 * Session state for the whole app.
 *
 * `loading` matters more than it looks: on cold start we do not yet know
 * whether there is a stored session, and rendering the auth screens during
 * that gap would flash a login form at an already-signed-in patient every
 * single launch. Nothing renders until the restore settles.
 */

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { authApi, onSessionLost } from '@/api/client';
import type {
  InsuranceLink,
  PatientProfile,
  Session,
} from '@doctoli/domain/session';

type SessionContextValue = {
  session: Session | null;
  loading: boolean;
  setSession: (session: Session) => void;
  recordConsent: () => Promise<void>;
  attachInsurance: (insurance: InsuranceLink) => Promise<void>;
  completeProfile: (profile: PatientProfile) => Promise<void>;
  skipInsurance: () => Promise<void>;
  signOut: () => Promise<void>;
};

const SessionContext = createContext<SessionContextValue | undefined>(undefined);

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [session, setSessionState] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    authApi
      .restoreSession()
      .then((restored) => {
        if (!cancelled) setSessionState(restored);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // The server refused the refresh token (revoked, or replayed elsewhere):
  // back to the phone screen rather than a run of failing calls.
  useEffect(() => onSessionLost(() => setSessionState(null)), []);

  const recordConsent = useCallback(async () => {
    setSessionState(await authApi.recordConsent());
  }, []);

  const attachInsurance = useCallback(async (insurance: InsuranceLink) => {
    setSessionState(await authApi.attachInsurance(insurance));
  }, []);

  const completeProfile = useCallback(async (profile: PatientProfile) => {
    setSessionState(await authApi.completeProfile(profile));
  }, []);

  const skipInsurance = useCallback(async () => {
    setSessionState(await authApi.skipInsurance());
  }, []);

  const signOut = useCallback(async () => {
    await authApi.signOut();
    setSessionState(null);
  }, []);

  const value = useMemo(
    () => ({
      session,
      loading,
      setSession: setSessionState,
      recordConsent,
      attachInsurance,
      completeProfile,
      skipInsurance,
      signOut,
    }),
    [
      session,
      loading,
      recordConsent,
      attachInsurance,
      completeProfile,
      skipInsurance,
      signOut,
    ],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionContextValue {
  const context = useContext(SessionContext);
  if (!context) {
    throw new Error('useSession must be used inside a SessionProvider');
  }
  return context;
}
