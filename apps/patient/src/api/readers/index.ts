/**
 * The readers screens use. There is no server-side reading yet: both stay the
 * on-device mocks. Against the backend, the mock prescription's lines are
 * re-matched to the server's catalogue (its ids differ from the mock's), and
 * its prescriber to a real partner clinic, so the demo order is one the server
 * accepts. The patient still reviews every line before it is sent.
 */

import { cache } from '@/api/backend/cache';
import { USE_BACKEND } from '@/api/backend/http';
import type { PrescriptionReader, PrescriptionReading } from '@/api/readers/prescription-reader';
import { prescriptionReader as mockPrescriptionReader } from '@/api/readers/mock-prescription-reader';

export { cardReader } from '@/api/readers/mock-card-reader';

const fold = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();

/** The catalogue item whose active ingredient opens the written line, if any. */
function matchCatalogue(text: string): string | undefined {
  const written = fold(text);
  return cache.catalogue().find((item) => written.startsWith(fold(item.activeIngredient).split(' ')[0]!))?.id;
}

function rematch(reading: PrescriptionReading): PrescriptionReading {
  const clinics = cache.network().filter((e) => e.kind !== 'pharmacie');
  const knownPrescriber = clinics.some((c) => c.id === reading.prescriberEstablishmentId);
  return {
    ...reading,
    prescriberEstablishmentId: knownPrescriber ? reading.prescriberEstablishmentId : clinics[0]?.id,
    lines: reading.lines.map((line) => ({ ...line, catalogueItemId: matchCatalogue(line.text) })),
  };
}

export const prescriptionReader: PrescriptionReader = USE_BACKEND
  ? { read: async (uri, signal) => rematch(await mockPrescriptionReader.read(uri, signal)) }
  : mockPrescriptionReader;
