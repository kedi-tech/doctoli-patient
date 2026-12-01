/**
 * The enrolled member and the rolling QR code derived from it.
 *
 * The QR is re-issued every `QR_REFRESH_MS` (well inside the 2-minute TTL the
 * verifier enforces), so a screenshot goes stale. Timers stop when the app
 * leaves the foreground and, on return, a fresh code is issued at once because
 * the one on screen may be old.
 */

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';

import { http } from '@/api/backend/http';
import { getMember, subscribeMember, USE_BACKEND } from '@/api/data';
import { isIssueFresh, QR_REFRESH_MS, type QrIssue } from '@/lib/issue';
import { generateNonce } from '@/lib/nonce';
import { rightsAt, type InsuredMember, type RightsStatus } from '@doctoli/domain/coverage';
import { encodeMemberQr } from '@doctoli/domain/member-qr';

export { QR_REFRESH_MS };

/** `getMember` returns the stored object itself, so the snapshot is stable between changes. */
export function useMember(): InsuredMember | null {
  return useSyncExternalStore(subscribeMember, getMember, getMember);
}

function issue(beneficiaryId: string | undefined): QrIssue {
  return { issuedAt: Date.now(), nonce: generateNonce(), beneficiaryId };
}

/**
 * `payload` is the string to render as a QR, or undefined while there is no
 * valid code to show (rights not verified, or a new code is being issued).
 * `status` is the member's rights at the hook's 1 s clock, so the QR is issued
 * fresh when rights flip to verified and idles otherwise.
 */
function useLocalMemberQr(member: InsuredMember | null, beneficiaryId: string | undefined) {
  // Born stale (no beneficiary) so nothing is shown before the first issue.
  const [current, setCurrent] = useState<QrIssue>(() => issue(undefined));
  const [now, setNow] = useState(() => Date.now());

  const status: RightsStatus = member ? rightsAt(member, new Date(now)) : 'en_attente';
  const active = status === 'verifie';

  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | undefined;

    const stop = () => {
      if (timer !== undefined) clearInterval(timer);
      timer = undefined;
    };
    const reissue = () => {
      const next = issue(beneficiaryId);
      setNow(next.issuedAt);
      if (active) setCurrent(next);
    };
    const start = () => {
      stop();
      timer = setInterval(() => {
        const t = Date.now();
        setNow(t);
        if (active) {
          setCurrent((prev) =>
            isIssueFresh(prev, beneficiaryId, t)
              ? prev
              : { issuedAt: t, nonce: generateNonce(), beneficiaryId },
          );
        }
      }, 1000);
    };

    reissue();
    if (AppState.currentState === 'active') start();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        reissue();
        start();
      } else {
        stop();
      }
    });
    return () => {
      stop();
      sub.remove();
    };
  }, [beneficiaryId, active]);

  const memberId = member?.id;
  const payload = useMemo(() => {
    if (!active || !memberId || !beneficiaryId) return undefined;
    // Render-time freshness: never paint a code that is stale or belongs to
    // another beneficiary, even for the frame before the effect replaces it.
    if (!isIssueFresh(current, beneficiaryId, now)) return undefined;
    try {
      return encodeMemberQr({ memberId, beneficiaryId, issuedAt: current.issuedAt, nonce: current.nonce });
    } catch {
      return undefined;
    }
    // `now` is the hook's ticking clock: the freshness check re-runs every second.
  }, [active, memberId, beneficiaryId, current, now]);

  return { payload, status, remainingMs: Math.max(0, current.issuedAt + QR_REFRESH_MS - now) };
}

type ServerQr = { payload: string; issuedAt: number; beneficiaryId: string };

/**
 * Against the server, the code is issued and signed by the server
 * (`POST /patient/member/qr`, FRONTEND-API §5.2 option B), every 60 s while
 * the app is in the foreground and the rights are verified. Nothing is shown
 * until the first signed code arrives.
 */
function useServerMemberQr(member: InsuredMember | null, beneficiaryId: string | undefined) {
  const [current, setCurrent] = useState<ServerQr>();
  const [now, setNow] = useState(() => Date.now());
  const lastIssued = useRef<number | undefined>(undefined);

  const status: RightsStatus = member ? rightsAt(member, new Date(now)) : 'en_attente';
  const active = status === 'verifie';

  useEffect(() => {
    if (!active || !beneficiaryId) return;
    let cancelled = false;
    let timer: ReturnType<typeof setInterval> | undefined;

    const fetchQr = () =>
      http
        .post<{ payload?: string; qr?: string }>('/patient/member/qr', { beneficiaryId })
        .then((res) => {
          const payload = res?.payload ?? res?.qr;
          if (cancelled || !payload) return;
          lastIssued.current = Date.now();
          setCurrent({ payload, issuedAt: lastIssued.current, beneficiaryId });
        })
        .catch(() => undefined);
    const stop = () => {
      if (timer !== undefined) clearInterval(timer);
      timer = undefined;
    };
    const start = () => {
      stop();
      void fetchQr();
      timer = setInterval(() => {
        setNow(Date.now());
        if (Date.now() - (lastIssued.current ?? 0) >= QR_REFRESH_MS) void fetchQr();
      }, 1000);
    };

    if (AppState.currentState === 'active') start();
    const sub = AppState.addEventListener('change', (state) => (state === 'active' ? start() : stop()));
    return () => {
      cancelled = true;
      stop();
      sub.remove();
    };
  }, [active, beneficiaryId]);

  const fresh =
    !!current && current.beneficiaryId === beneficiaryId && now - current.issuedAt < QR_REFRESH_MS * 2;
  return {
    payload: active && fresh ? current.payload : undefined,
    status,
    remainingMs: current ? Math.max(0, current.issuedAt + QR_REFRESH_MS - now) : 0,
  };
}

/** The rolling QR: signed by the server when there is one, built on the phone on the mock. */
export const useMemberQr = USE_BACKEND ? useServerMemberQr : useLocalMemberQr;
