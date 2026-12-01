/**
 * The consultation side of the mock.
 *
 * Kept in its own module rather than folded into the order store: a
 * consultation is not an order and never becomes one. It can *produce* a
 * prescription, which the patient then sends to a pharmacy — and that step
 * creates an order, deliberately, as a separate act the patient takes.
 *
 * The clinician's answers are simulated on a timer here. In the real system
 * they come from the clinic console, against the same records.
 */

import { notify } from '@/api/mock/store';
import {
  ConsultationStatus,
  type ConsultationView,
  type IssuedPrescription,
  type NewConsultationDraft,
} from '@doctoli/domain/consultation';

/** How long the mock clinician "takes" to pick a request up, then answer. */
const TRIAGE_MS = 6_000;
const REPLY_MS = 14_000;

const consultations = new Map<string, ConsultationView>();
let sequence = 1040;

function seed() {
  if (consultations.size > 0) return;

  const issuedAt = new Date(Date.now() - 25 * 3_600_000);
  const prescription: IssuedPrescription = {
    id: 'ord-2201',
    clinicName: 'Clinique Ambroise Paré',
    prescriberName: 'Dr. Aminata Camara',
    issuedAt,
    expiresAt: new Date(issuedAt.getTime() + 30 * 24 * 3_600_000),
    diagnosis: 'Gastro-entérite aiguë probable',
    lines: [
      {
        id: 'pl-1',
        label: 'SRO — sels de réhydratation orale',
        posology: '1 sachet dans 1L d’eau, après chaque selle liquide',
        durationDays: 3,
      },
      {
        id: 'pl-2',
        label: 'Paracétamol 500mg',
        posology: '1 comprimé × 3/jour si douleur ou fièvre',
        durationDays: 3,
      },
    ],
  };

  const view: ConsultationView = {
    id: 'cons-1039',
    createdAt: new Date(Date.now() - 26 * 3_600_000),
    status: ConsultationStatus.ORDONNANCE_EMISE,
    description: 'Diarrhée depuis 3 jours, pas de sang, je bois beaucoup d’eau. Fatigue.',
    durationDays: 3,
    severity: 'moderee',
    temperatureC: 37.6,
    attachmentUris: [],
    clinicName: 'Clinique Ambroise Paré',
    reply: {
      body: 'Réhydratation orale prioritaire. Ordonnance jointe. Consultez si sang dans les selles ou fièvre > 39°C.',
      author: 'Dr. Aminata Camara',
      sentAt: issuedAt,
    },
    prescription,
  };

  consultations.set(view.id, view);
}

seed();

export function allConsultations(): ConsultationView[] {
  return [...consultations.values()].sort(
    (a, b) => b.createdAt.getTime() - a.createdAt.getTime(),
  );
}

export function getConsultation(id: string): ConsultationView {
  const found = consultations.get(id);
  if (!found) throw new Error(`Unknown consultation ${id}`);
  return found;
}

function update(id: string, fn: (view: ConsultationView) => ConsultationView): void {
  const current = consultations.get(id);
  if (!current) return;
  consultations.set(id, fn(current));
  notify();
}

export function createConsultation(
  draft: NewConsultationDraft,
  clinicName: string,
): ConsultationView {
  const view: ConsultationView = {
    id: `cons-${++sequence}`,
    createdAt: new Date(),
    status: ConsultationStatus.ENVOYEE,
    description: draft.description.trim(),
    durationDays: draft.durationDays,
    severity: draft.severity,
    temperatureC: draft.temperatureC,
    attachmentUris: draft.attachmentUris,
    clinicName,
  };
  consultations.set(view.id, view);
  notify();

  // The clinician picking it up, then answering. Two steps rather than one
  // because "someone has your request" is the state the patient most wants to
  // see, and a mock that jumps straight to the answer never shows it.
  setTimeout(() => {
    update(view.id, (current) =>
      current.status === ConsultationStatus.ENVOYEE
        ? { ...current, status: ConsultationStatus.EN_EXAMEN }
        : current,
    );
  }, TRIAGE_MS);

  setTimeout(() => {
    update(view.id, (current) => {
      if (current.status !== ConsultationStatus.EN_EXAMEN) return current;
      return {
        ...current,
        status: ConsultationStatus.REPONDUE,
        reply: {
          body:
            'Merci pour votre description. Reposez-vous, hydratez-vous et surveillez votre température. ' +
            'Si les symptômes s’aggravent ou durent plus de trois jours, présentez-vous en consultation.',
          author: 'Dr. Aminata Camara',
          sentAt: new Date(),
        },
      };
    });
  }, REPLY_MS);

  return view;
}

/** Records that a prescription has been forwarded, so it cannot be sent twice. */
export function markPrescriptionSent(
  consultationId: string,
  pharmacyName: string,
  orderId: string,
): void {
  update(consultationId, (current) =>
    current.prescription
      ? {
          ...current,
          prescription: { ...current.prescription, sentToPharmacy: { pharmacyName, orderId } },
        }
      : current,
  );
}
