const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
const LENGTH = 16;

/**
 * A random alphanumeric nonce for a member QR. Never contains ':' (the QR
 * field separator). Uses the platform CSPRNG when there is one, otherwise
 * Math.random: the nonce only makes each code distinct, it is not a secret.
 */
export function generateNonce(): string {
  const bytes = new Uint8Array(LENGTH);
  const c = (globalThis as { crypto?: { getRandomValues?: (a: Uint8Array) => Uint8Array } }).crypto;
  if (c?.getRandomValues) {
    c.getRandomValues(bytes);
  } else {
    for (let i = 0; i < LENGTH; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  let out = '';
  for (const b of bytes) out += ALPHABET[b % ALPHABET.length];
  return out;
}
