/**
 * The single place the app reaches for an API.
 *
 * Screens import `patientApi` and never the mock or the HTTP client.
 * `EXPO_PUBLIC_API_URL` set: the real backend (FRONTEND-API §1). Unset: the
 * mock, unchanged. Reference data read during render (network, catalogue,
 * member…) is switched the same way in `@/api/data`.
 */

import type { PatientAuthApi, PatientApi } from '@doctoli/domain/contract';
import { backendAuthApi } from '@/api/backend/auth';
import { USE_BACKEND } from '@/api/backend/http';
import { backendPatientApi, subscribeChanges } from '@/api/backend/patient';
import { mockAuthApi } from '@/api/mock/auth';
import { mockPatientApi } from '@/api/mock/patient';
import { subscribe as subscribeMock } from '@/api/mock/store';

export const authApi: PatientAuthApi = USE_BACKEND ? backendAuthApi : mockAuthApi;
export const patientApi: PatientApi = USE_BACKEND ? backendPatientApi : mockPatientApi;

/**
 * Fires when orders or consultations may have changed. The mock pushes on
 * every write; against the server this is a 5-second poll while subscribed.
 */
export const subscribeToMockChanges: (cb: () => void) => () => void = USE_BACKEND
  ? subscribeChanges
  : subscribeMock;

export { onSessionLost } from '@/api/backend/http';
