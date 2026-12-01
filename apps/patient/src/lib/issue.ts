/** How long one issued QR stays on screen before it is replaced. */
export const QR_REFRESH_MS = 60_000;

export type QrIssue = { issuedAt: number; nonce: string; beneficiaryId: string | undefined };

/**
 * Whether an issued code may be shown right now: it must belong to the
 * beneficiary currently selected and be younger than the refresh interval.
 * Checked at render time, so a stale code is never painted while an effect
 * that would replace it is still pending.
 */
export function isIssueFresh(issue: QrIssue, beneficiaryId: string | undefined, now: number): boolean {
  return beneficiaryId !== undefined && issue.beneficiaryId === beneficiaryId && now - issue.issuedAt < QR_REFRESH_MS;
}
