import { bps } from '@doctoli/domain/money';

import type { CardReader, CardReading } from '@/api/readers/card-reader';

export const MOCK_READ_DELAY_MS = 1500;

/**
 * Stands in for the card-reading model. Whatever is photographed, it "reads"
 * Diaby Ibrahim's card, with the member number flagged as uncertain so the
 * review screen's "À vérifier" path is always exercised.
 */
export function createMockCardReader(delayMs: number = MOCK_READ_DELAY_MS): CardReader {
  return {
    async read(_front: string, _back: string, signal?: AbortSignal): Promise<CardReading> {
      await new Promise<void>((resolve, reject) => {
        const abort = () => {
          clearTimeout(timer);
          const error = new Error('Card reading aborted');
          error.name = 'AbortError';
          reject(error);
        };
        const timer = setTimeout(() => {
          signal?.removeEventListener('abort', abort);
          resolve();
        }, delayMs);
        if (signal?.aborted) abort();
        else signal?.addEventListener('abort', abort, { once: true });
      });
      return {
        lastName: 'Diaby',
        firstName: 'Ibrahim',
        insurerName: 'Mutuelle Démo Conakry',
        companyName: 'Société Minière Démo',
        memberNumber: 'MDC-2026-00417',
        coverageRateBps: bps(8000),
        validUntil: new Date('2027-06-30T00:00:00Z'),
        confidence: 'basse',
        lowConfidenceFields: ['memberNumber'],
      };
    },
  };
}

export const cardReader: CardReader = createMockCardReader();
