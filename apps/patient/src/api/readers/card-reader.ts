import type { Bps } from '@doctoli/domain/money';

/**
 * What the AI read off an insurance card.
 *
 * `confidence` is the overall verdict. `lowConfidenceFields` is an addition to
 * the original brief: the review screen has to say which fields to double-check,
 * and a single flag cannot do that.
 */
export type CardReading = {
  lastName: string;
  firstName: string;
  insurerName: string;
  memberNumber: string;
  companyName?: string;
  coverageRateBps?: Bps;
  validUntil?: Date;
  confidence: 'haute' | 'basse';
  lowConfidenceFields?: Array<keyof CardReading>;
};

export interface CardReader {
  /** `front` and `back` are local image URIs. */
  read(front: string, back: string, signal?: AbortSignal): Promise<CardReading>;
}
