import type { PrescriptionReader, PrescriptionReading } from '@/api/readers/prescription-reader';

export const MOCK_PRESCRIPTION_READ_DELAY_MS = 1500;

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Stands in for the prescription-reading model. Whatever is photographed, it
 * "reads" an ordonnance from Dr Jean Claude Kolie (Clinique Démo Matam, in
 * both demo networks) issued three days ago: two lines matched to the
 * catalogue and one unmatched, low-confidence line so the review screen's
 * "À vérifier" path is always exercised.
 */
export function createMockPrescriptionReader(
  delayMs: number = MOCK_PRESCRIPTION_READ_DELAY_MS,
  now: () => Date = () => new Date(),
): PrescriptionReader {
  return {
    async read(_uri: string, signal?: AbortSignal): Promise<PrescriptionReading> {
      await new Promise<void>((resolve, reject) => {
        const abort = () => {
          clearTimeout(timer);
          const error = new Error('Prescription reading aborted');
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
        prescriberName: 'Dr Jean Claude Kolie',
        prescriberEstablishmentId: 'est-cli-matam',
        issuedAt: new Date(now().getTime() - 3 * DAY_MS),
        lines: [
          { catalogueItemId: 'cat-amox-500', text: 'Amoxicilline 500 mg', dosage: '1 gélule × 3/j pendant 7 jours' },
          { catalogueItemId: 'cat-para-500', text: 'Paracétamol 500 mg', dosage: '1 comprimé × 3/j si douleur' },
          { text: 'Sirop XYZ 100 ml', dosage: '1 c. à s. × 3/j' },
        ],
        confidence: 'basse',
        lowConfidenceLines: [2],
      };
    },
  };
}

export const prescriptionReader: PrescriptionReader = createMockPrescriptionReader();
