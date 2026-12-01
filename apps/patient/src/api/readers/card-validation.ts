/** Validation for the card review and manual forms. Pure; no react-native. */

export type CardFormValues = {
  lastName: string;
  firstName: string;
  insurerName: string;
  memberNumber: string;
  /** Percent as typed, e.g. "80". Empty is allowed. */
  ratePercent: string;
  /** YYYY-MM-DD as typed. Empty is allowed. */
  validUntil: string;
};

export type CardFormErrorKey = 'required' | 'rate' | 'dateFormat' | 'datePast';
export type CardFormErrors = Partial<Record<keyof CardFormValues, CardFormErrorKey>>;

export function validateCardForm(v: CardFormValues, now: Date = new Date()): CardFormErrors {
  const errors: CardFormErrors = {};
  if (!v.lastName.trim()) errors.lastName = 'required';
  if (!v.firstName.trim()) errors.firstName = 'required';
  if (!v.insurerName.trim()) errors.insurerName = 'required';
  if (!v.memberNumber.trim()) errors.memberNumber = 'required';

  const rate = v.ratePercent.trim();
  if (rate) {
    const n = Number(rate.replace(',', '.'));
    if (!Number.isFinite(n) || n < 0 || n > 100) errors.ratePercent = 'rate';
  }

  const date = v.validUntil.trim();
  if (date) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
    const d = m ? new Date(Date.UTC(+m[1]!, +m[2]! - 1, +m[3]!)) : null;
    if (!m || !d || d.getUTCMonth() !== +m[2]! - 1) errors.validUntil = 'dateFormat';
    else {
      const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
      if (d.getTime() < today) errors.validUntil = 'datePast';
    }
  }
  return errors;
}
