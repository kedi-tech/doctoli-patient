import { describe, expect, it } from 'vitest';

import { validateCardForm, type CardFormValues } from './card-validation';

const now = new Date('2026-11-23T12:00:00Z');
const ok: CardFormValues = {
  lastName: 'Diaby',
  firstName: 'Ibrahim',
  insurerName: 'Mutuelle Démo Conakry',
  memberNumber: 'MDC-2026-00417',
  ratePercent: '80',
  validUntil: '2027-06-30',
};

describe('validateCardForm', () => {
  it('accepts a complete card', () => expect(validateCardForm(ok, now)).toEqual({}));
  it('requires nom, prénom, assureur and numéro', () => {
    const e = validateCardForm({ ...ok, lastName: ' ', firstName: '', insurerName: '', memberNumber: '' }, now);
    expect(Object.keys(e).sort()).toEqual(['firstName', 'insurerName', 'lastName', 'memberNumber']);
  });
  it('bounds the rate to 0-100', () => {
    expect(validateCardForm({ ...ok, ratePercent: '101' }, now).ratePercent).toBe('rate');
    expect(validateCardForm({ ...ok, ratePercent: '-1' }, now).ratePercent).toBe('rate');
    expect(validateCardForm({ ...ok, ratePercent: '0' }, now).ratePercent).toBeUndefined();
    expect(validateCardForm({ ...ok, ratePercent: '100' }, now).ratePercent).toBeUndefined();
  });
  it('rejects past and malformed dates, accepts today', () => {
    expect(validateCardForm({ ...ok, validUntil: '2026-11-22' }, now).validUntil).toBe('datePast');
    expect(validateCardForm({ ...ok, validUntil: '2026-11-23' }, now).validUntil).toBeUndefined();
    expect(validateCardForm({ ...ok, validUntil: '30/06/2027' }, now).validUntil).toBe('dateFormat');
  });
});
