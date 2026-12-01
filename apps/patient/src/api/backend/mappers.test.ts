import { describe, expect, it } from 'vitest';

import { totalQuote } from '@doctoli/domain/quote';

import {
  fromDeliveryAddress,
  toCatalogueItem,
  toEstablishment,
  toMember,
  toPatientOrderView,
  toWeeklyHours,
} from './mappers';
import type { WireEstablishment, WireOrder } from './wire';

/** DOC-6193286 as https://doctoli.kedi-tech.com returned it on 2026-11-30. */
const DIRECT_ORDER: WireOrder = {
  id: 'DOC-6193286',
  kind: 'DIRECT',
  fulfilment: 'livraison',
  status: 'EN_ATTENTE',
  pharmacy: {
    id: 'pha-dixinn',
    name: 'Pharmacie de Dixinn',
    commune: 'Dixinn',
    address: 'Route de Donka, Dixinn',
    phone: '+224620100002',
    lat: 9.545,
    lng: -13.678,
  },
  beneficiary: null,
  insurer: null,
  prescription: null,
  checks: [],
  lines: [
    {
      id: 'cmx35ch1u0009l2018vus7c4m',
      catalogueItemId: 'med-paracetamol',
      name: 'Paracétamol 500 mg',
      quantity: 1,
      unitPrice: 8000,
      amount: 8000,
      covered: false,
      coverageRateBps: 0,
      requiresPriorAuthorisation: false,
      authorisationStatus: 'non_requise',
      authorisationNumber: null,
      refused: false,
      insurerShare: 0,
      patientShare: 8000,
    },
  ],
  quote: {
    status: 'brouillon',
    sentAt: null,
    expiresAt: null,
    approvedAt: null,
    deliveryFee: 15000,
    totalAmount: 23000,
    insurerShare: 0,
    patientShare: 23000,
    awaitingAuthorisation: false,
  },
  paymentMethod: 'mobile_money',
  paymentStatus: 'aucun',
  deliveryAddress: {
    lat: 9.5092,
    lng: -13.7122,
    label: 'Villa 12, Corniche Nord',
    commune: 'Dixinn',
    instructions: 'Portail bleu',
    recipientFirstName: 'Diaby',
  },
  courier: null,
  hasCounterCode: false,
  handover: null,
  rejectionReason: null,
  createdAt: '2026-11-30T10:50:05.776Z',
  updatedAt: '2026-11-30T10:50:05.776Z',
  deliveredAt: null,
  timeline: [{ from: null, to: 'EN_ATTENTE', at: '2026-11-30T10:50:05.800Z' }],
};

const PHARMACY: WireEstablishment = {
  id: 'pha-kaloum',
  kind: 'pharmacie',
  name: 'Pharmacie du Port',
  commune: 'Kaloum',
  address: 'Avenue de la République, Kaloum',
  location: { lat: 9.5092, lng: -13.7122 },
  phone: '+224620100001',
  specialties: [],
  weeklyHours: { lun: '08:00-20:00', sam: '09:00-18:00' },
  onDutyUntil: null,
  counterStatus: 'ouverte',
  inNetwork: true,
  distanceMetres: 0,
};

describe('toPatientOrderView', () => {
  it('maps the live direct order to the patient view', () => {
    const view = toPatientOrderView(DIRECT_ORDER);
    expect(view).toMatchObject({
      role: 'patient',
      id: 'DOC-6193286',
      kind: 'direct',
      fulfilment: 'livraison',
      status: 'EN_ATTENTE',
      paymentMethod: 'mobile_money',
      deliveryAddress: {
        description: 'Villa 12, Corniche Nord',
        pin: { latitude: 9.5092, longitude: -13.7122 },
        arrivalNote: 'Portail bleu',
      },
      pharmacy: { id: 'pha-dixinn', location: { latitude: 9.545, longitude: -13.678 } },
      requestedItems: [{ catalogueItemId: 'med-paracetamol', quantity: 1, indicativeUnitPrice: 8000 }],
    });
    expect(view.timeline).toEqual([{ status: 'EN_ATTENTE', at: new Date('2026-11-30T10:50:05.800Z') }]);
  });

  it('hides a draft quote: there is nothing to approve until the pharmacy sends it', () => {
    const view = toPatientOrderView(DIRECT_ORDER);
    expect(view.quote).toBeUndefined();
    expect(view.totals).toBeUndefined();
    expect(view.payment).toBeUndefined();
  });

  it('a sent quote carries the server totals, which agree with the domain arithmetic', () => {
    const sent: WireOrder = {
      ...DIRECT_ORDER,
      quote: { ...DIRECT_ORDER.quote!, status: 'envoye', expiresAt: '2026-11-30T11:50:00.000Z' },
    };
    const view = toPatientOrderView(sent);
    expect(view.totals).toEqual({
      medicines: 8000,
      patientShare: 8000,
      insurerShare: 0,
      deliveryFee: 15000,
      patientPaysNow: 23000,
    });
    expect(totalQuote(view.quote!)).toEqual(view.totals);
  });

  it('a covered line with a pending accord is not covered yet', () => {
    const insured: WireOrder = {
      ...DIRECT_ORDER,
      kind: 'ORDONNANCE',
      quote: { ...DIRECT_ORDER.quote!, status: 'envoye' },
      lines: [
        {
          ...DIRECT_ORDER.lines[0]!,
          covered: true,
          coverageRateBps: 8000,
          requiresPriorAuthorisation: true,
          authorisationStatus: 'en_attente',
        },
      ],
    };
    const line = toPatientOrderView(insured).quote!.lines[0]!;
    expect(line.requiresPriorAuthorisation).toBe(true);
    expect(line.authorisationNumber).toBeUndefined();
    expect(line.coverageRate).toBe(8000);
  });

  it('a pickup order has no address at all', () => {
    const pickup = toPatientOrderView({ ...DIRECT_ORDER, fulfilment: 'retrait', deliveryAddress: null });
    expect(pickup.fulfilment).toBe('retrait');
    expect('deliveryAddress' in pickup).toBe(false);
  });

  it('a confirmed Mobile Money payment is confirmed', () => {
    const paid = toPatientOrderView({
      ...DIRECT_ORDER,
      quote: { ...DIRECT_ORDER.quote!, status: 'accepte', approvedAt: '2026-11-30T11:00:00.000Z' },
      paymentStatus: 'confirme',
      payment: { reference: 'PAY-1', amount: 23000 },
    });
    expect(paid.payment).toMatchObject({ reference: 'PAY-1', amount: 23000 });
    expect(paid.payment!.confirmedAt).toBeInstanceOf(Date);
    expect(paid.quote!.lockedAt).toEqual(new Date('2026-11-30T11:00:00.000Z'));
  });
});

describe('network and catalogue', () => {
  it('maps the live establishment, hours and network membership', () => {
    const e = toEstablishment(PHARMACY, 'ins-demo');
    expect(e.location).toEqual({ latitude: 9.5092, longitude: -13.7122 });
    expect(e.insurerIds).toEqual(['ins-demo']);
    expect(e.hours[1]).toEqual([{ open: '08:00', close: '20:00' }]);
    expect(e.hours[0]).toEqual([]);
    expect(toEstablishment(PHARMACY, undefined).insurerIds).toEqual([]);
  });

  it('reads split opening hours', () => {
    expect(toWeeklyHours({ mar: '08:00-12:30,14:00-18:00' })[2]).toEqual([
      { open: '08:00', close: '12:30' },
      { open: '14:00', close: '18:00' },
    ]);
  });

  it('maps a live stock row; sur_ordonnance is prescription-only', () => {
    expect(
      toCatalogueItem({
        catalogueItemId: 'med-amoxicilline',
        name: 'Amoxicilline 500 mg',
        form: 'gélule, boîte de 12',
        dispensingClass: 'sur_ordonnance',
        unitPrice: 25000,
        inStock: true,
      }),
    ).toEqual({
      id: 'med-amoxicilline',
      label: 'Amoxicilline 500 mg — boîte de 12',
      activeIngredient: 'amoxicilline',
      form: 'gélule',
      dispensingClass: 'liste_i',
      unitPrice: 25000,
      inStock: true,
    });
  });

  it('writes the delivery address the way the server validates it', () => {
    expect(
      fromDeliveryAddress(
        { description: 'Villa 12', pin: { latitude: 9.5, longitude: -13.7 }, arrivalNote: '' },
        'Dixinn',
      ),
    ).toEqual({ label: 'Villa 12', commune: 'Dixinn', lat: 9.5, lng: -13.7, instructions: undefined, recipientFirstName: undefined });
  });
});

describe('toMember (unverified shape)', () => {
  it('reads the documented card fields and derives consumption from the remaining ceiling', () => {
    const member = toMember({
      id: 'mem-demo1',
      insurer: { id: 'ins-demo', name: 'Mutuelle Démo Conakry' },
      policyNumber: 'POL-2026-0001',
      memberNumber: 'ADH-000123',
      validUntil: '2027-06-30',
      status: 'verifie',
      annualCeiling: 2_000_000,
      remainingCeiling: 1_500_000,
      beneficiaries: [{ id: 'ben-demo1', fullName: 'Mariama Camara', relation: 'titulaire', coverageRateBps: 8000 }],
    });
    expect(member).toMatchObject({
      id: 'mem-demo1',
      insurerId: 'ins-demo',
      insurerName: 'Mutuelle Démo Conakry',
      status: 'verifie',
      consumed: 500_000,
    });
    expect(member!.validUntil.toISOString()).toBe('2027-06-30T00:00:00.000Z');
  });

  it('is null for anything without an id', () => {
    expect(toMember({ code: 'not_found' })).toBeNull();
    expect(toMember(null)).toBeNull();
  });
});
