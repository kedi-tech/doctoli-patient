import { describe, expect, it } from 'vitest';

import { ordersEn } from '@/i18n/en/orders';
import { ordersFr } from '@/i18n/fr/orders';

import { paymentCopyKey } from './payment-copy';

const FR = ordersFr.paymentCopy;
const EN = ordersEn.paymentCopy;

describe('paymentCopyKey', () => {
  it('picks one key per payment method and fulfilment', () => {
    expect(paymentCopyKey('mobile_money', 'livraison')).toBe('mobileMoneyLivraison');
    expect(paymentCopyKey('mobile_money', 'retrait')).toBe('mobileMoneyRetrait');
    expect(paymentCopyKey('especes', 'livraison')).toBe('especesLivraison');
    expect(paymentCopyKey('especes', 'retrait')).toBe('especesRetrait');
  });

  it('treats an absent method as Mobile Money', () => {
    expect(paymentCopyKey(undefined, 'livraison')).toBe('mobileMoneyLivraison');
  });
});

describe('payment copy (fr)', () => {
  it('Mobile Money livraison keeps the delivery wording', () => {
    const c = FR[paymentCopyKey('mobile_money', 'livraison')];
    expect(c.approveNote).toContain('Mobile Money');
    expect(c.yourShare).toBe('Votre part (ticket modérateur + livraison)');
    expect(c.shareBreakdown('10 000 GNF', '15 000 GNF', '25 000 GNF')).toContain('Rien à payer à la livraison.');
    expect(c.escrowNote).toContain('jusqu’à la livraison');
    expect(c.receptionNote('DOC-1', '25 000 GNF')).toContain('Vous n’avez rien à payer au coursier.');
  });

  it('Mobile Money retrait speaks of the counter, not delivery', () => {
    const c = FR[paymentCopyKey('mobile_money', 'retrait')];
    expect(c.approveNote).toContain('Mobile Money');
    expect(c.yourShare).toBe('Votre part (ticket modérateur)');
    expect(c.shareBreakdown('10 000 GNF', '0 GNF', '10 000 GNF')).not.toMatch(/livraison/);
    expect(c.escrowNote).toContain('jusqu’à la remise au comptoir');
    expect(c.escrowNote).toContain('Si la commande n’est pas retirée');
    expect(c.escrowNote).not.toMatch(/livraison/);
  });

  it('Especes livraison never says Mobile Money or "nothing to pay"', () => {
    const c = FR[paymentCopyKey('especes', 'livraison')];
    expect(c.approveNote).toContain('Vous paierez votre part en espèces à la remise.');
    expect(c.approveNote).not.toMatch(/Mobile Money/);
    expect(c.yourShare).toBe('Votre part (ticket modérateur + livraison)');
    const breakdown = c.shareBreakdown('10 000 GNF', '15 000 GNF', '25 000 GNF');
    expect(breakdown).toContain('À régler en espèces à la livraison : 25 000 GNF');
    expect(breakdown).not.toMatch(/Rien à payer/);
    const note = c.receptionNote('DOC-1', '25 000 GNF');
    expect(note).toContain('Remettez 25 000 GNF en espèces au coursier.');
    expect(note).not.toMatch(/rien à payer/);
  });

  it('Especes retrait speaks of cash at the counter', () => {
    const c = FR[paymentCopyKey('especes', 'retrait')];
    expect(c.approveNote).toContain('Vous paierez votre part en espèces à la remise.');
    expect(c.approveNote).not.toMatch(/Mobile Money/);
    expect(c.yourShare).toBe('Votre part (ticket modérateur)');
    const breakdown = c.shareBreakdown('10 000 GNF', '0 GNF', '10 000 GNF');
    expect(breakdown).toContain('10 000 GNF');
    expect(breakdown).not.toMatch(/livraison|Rien à payer/);
  });
});

describe('payment copy (en)', () => {
  it('has no Mobile Money or "nothing to pay" claim on cash orders', () => {
    for (const key of [paymentCopyKey('especes', 'livraison'), paymentCopyKey('especes', 'retrait')]) {
      expect(EN[key].approveNote).not.toMatch(/Mobile Money/);
      expect(EN[key].shareBreakdown('1', '2', '3')).not.toMatch(/Nothing to pay/i);
      expect(EN[key].receptionNote('DOC-1', '3')).not.toMatch(/nothing to pay/i);
    }
  });

  it('has no delivery wording on pickup orders', () => {
    for (const key of [paymentCopyKey('mobile_money', 'retrait'), paymentCopyKey('especes', 'retrait')]) {
      expect(EN[key].yourShare).not.toMatch(/delivery/);
      expect(EN[key].escrowNote).not.toMatch(/delivery/);
      expect(EN[key].shareBreakdown('1', '0', '1')).not.toMatch(/delivery/);
    }
  });
});
