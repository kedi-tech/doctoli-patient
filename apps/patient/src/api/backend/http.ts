/**
 * The patient app's connection to the DÔCTÔLI backend.
 *
 * `EXPO_PUBLIC_API_URL` switches the app from the mock to the real server
 * (FRONTEND-API §1). It is read with a literal `process.env.EXPO_PUBLIC_…`
 * because Expo inlines only that exact form at build time.
 */

import * as SecureStore from 'expo-secure-store';

import { createAuthClient, createHttpClient, IntentKeys, keyValueTokenStore } from '@doctoli/api-client';

export const API_URL: string | undefined = process.env.EXPO_PUBLIC_API_URL?.trim() || undefined;

/** True when the app talks to the real server rather than the mock. */
export const USE_BACKEND = API_URL !== undefined;

const sessionLostListeners = new Set<() => void>();

/** Called when the refresh token is refused: the patient has to sign in again. */
export function onSessionLost(cb: () => void): () => void {
  sessionLostListeners.add(cb);
  return () => void sessionLostListeners.delete(cb);
}

export const http = createHttpClient({
  baseUrl: API_URL ?? 'http://localhost:3000',
  tokens: keyValueTokenStore(SecureStore, 'doctoli.tokens'),
  onSessionLost: () => sessionLostListeners.forEach((l) => l()),
});

export const authClient = createAuthClient(http, 'patient');

/** One Idempotency-Key per user intent (FRONTEND-API §2.2). */
export const intents = new IntentKeys();
