import type { CatalogueItemId } from '@doctoli/domain/catalogue';

/**
 * What the AI read off a paper prescription.
 *
 * `lowConfidenceLines` (line indexes) is an addition to the original brief: the
 * review screen must say which lines to double-check, and one overall flag
 * cannot do that.
 */
export type PrescriptionReading = {
  prescriberName: string;
  prescriberEstablishmentId?: string;
  issuedAt: Date;
  lines: Array<{ catalogueItemId?: CatalogueItemId; text: string; dosage: string }>;
  confidence: 'haute' | 'basse';
  lowConfidenceLines?: number[];
};

export interface PrescriptionReader {
  /** `uri` is a local image URI. Rejects with an AbortError when `signal` aborts. */
  read(uri: string, signal?: AbortSignal): Promise<PrescriptionReading>;
}
