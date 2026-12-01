/**
 * Order reads for the patient app.
 *
 * These subscribe to the mock's change feed so that the simulated pharmacy,
 * webhook and courier appear on screen without a pull-to-refresh. Against the
 * real API the subscription becomes a websocket or a poll; the hook signatures
 * are meant to survive that swap unchanged.
 */

import { useCallback, useEffect, useState } from 'react';

import { patientApi, subscribeToMockChanges } from '@/api/client';
import type { PatientOrderView, PublicOrderId } from '@doctoli/domain/dto';

export type Query<T> = {
  data: T | undefined;
  loading: boolean;
  error: Error | undefined;
  reload: () => void;
};

function useQuery<T>(run: () => Promise<T>): Query<T> {
  const [data, setData] = useState<T>();
  const [error, setError] = useState<Error>();
  const [loading, setLoading] = useState(true);
  // Bumping this re-runs the effect, which is also how `reload` works.
  const [nonce, setNonce] = useState(0);

  const reload = useCallback(() => setNonce((n) => n + 1), []);

  useEffect(() => {
    let cancelled = false;

    run()
      .then((result) => {
        if (cancelled) return;
        setData(result);
        setError(undefined);
      })
      .catch((cause: Error) => {
        if (cancelled) return;
        setError(cause);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
    // Callers memoize `run`, so it changes exactly when the thing being
    // fetched changes (a new order id); `nonce` covers explicit reloads.
  }, [run, nonce]);

  useEffect(() => subscribeToMockChanges(reload), [reload]);

  return { data, loading, error, reload };
}

export function useOrders(): Query<PatientOrderView[]> {
  return useQuery(useCallback(() => patientApi.listOrders(), []));
}

export function useOrder(id: PublicOrderId | undefined): Query<PatientOrderView | undefined> {
  return useQuery(
    useCallback(() => (id ? patientApi.getOrder(id) : Promise.resolve(undefined)), [id]),
  );
}
