/**
 * The partner establishments of the demo insurers, in Conakry.
 *
 * Every name is fictional ("Démo"), every phone number is a dummy. Pure
 * TypeScript with no react-native import so it runs under node in tests.
 * Insurers: `ins-mdc` (Mutuelle Démo Conakry), `ins-adk` (Assurance Démo Kaloum).
 */

import type { PartnerEstablishment, WeeklyHours } from '@doctoli/domain/network';

type Range = { open: string; close: string };

function week(weekday: Range[], saturday: Range[] = weekday, sunday: Range[] = []): WeeklyHours {
  return { 0: sunday, 1: weekday, 2: weekday, 3: weekday, 4: weekday, 5: weekday, 6: saturday };
}

const ALL_DAY: Range[] = [{ open: '00:00', close: '24:00' }];
const ALL_WEEK = week(ALL_DAY, ALL_DAY, ALL_DAY);

/** Tomorrow 08:00 Conakry time (UTC+0) relative to `now`. */
function tomorrowAtEight(now: Date): Date {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1, 8, 0));
}

export function seedNetwork(now: Date = new Date()): PartnerEstablishment[] {
  return [
    {
      id: 'est-hop-kaloum',
      kind: 'hopital',
      name: 'Hôpital Démo de Kaloum',
      commune: 'Kaloum',
      address: 'Avenue de la République, Kaloum',
      location: { latitude: 9.5096, longitude: -13.7128 },
      phone: '620 11 22 33',
      specialties: ['Médecine générale', 'Cardiologie', 'Urgences'],
      hours: ALL_WEEK,
      insurerIds: ['ins-mdc', 'ins-adk'],
    },
    {
      id: 'est-hop-dixinn',
      kind: 'hopital',
      name: 'Centre Hospitalier Démo de Dixinn',
      commune: 'Dixinn',
      address: 'Route du Niger, Dixinn',
      location: { latitude: 9.5455, longitude: -13.6749 },
      phone: '621 45 67 89',
      specialties: ['Pédiatrie', 'Gynécologie', 'Médecine générale'],
      hours: week([{ open: '07:30', close: '20:00' }], [{ open: '08:00', close: '14:00' }]),
      insurerIds: ['ins-mdc'],
    },
    {
      id: 'est-cli-ratoma',
      kind: 'clinique',
      name: 'Clinique Démo Ratoma',
      commune: 'Ratoma',
      address: 'Carrefour Hamdallaye, Ratoma',
      location: { latitude: 9.5872, longitude: -13.6431 },
      phone: '622 30 40 50',
      specialties: ['Gynécologie', 'Pédiatrie'],
      hours: week([{ open: '08:00', close: '19:00' }], [{ open: '09:00', close: '13:00' }]),
      insurerIds: ['ins-adk'],
    },
    {
      id: 'est-cli-matam',
      kind: 'clinique',
      name: 'Clinique Démo du Matam',
      commune: 'Matam',
      address: 'Marché Madina, Matam',
      location: { latitude: 9.5387, longitude: -13.6612 },
      phone: '623 10 20 30',
      specialties: ['Cardiologie', 'Médecine générale'],
      hours: week([
        { open: '08:00', close: '12:30' },
        { open: '14:00', close: '18:00' },
      ], []),
      insurerIds: ['ins-mdc', 'ins-adk'],
    },
    {
      id: 'est-cli-matoto',
      kind: 'clinique',
      name: 'Polyclinique Démo de Matoto',
      commune: 'Matoto',
      address: 'Route de l’aéroport, Matoto',
      location: { latitude: 9.5781, longitude: -13.6105 },
      phone: '624 55 66 77',
      specialties: ['Médecine générale', 'Pédiatrie'],
      hours: week([{ open: '08:00', close: '20:00' }]),
      insurerIds: ['ins-mdc'],
    },
    {
      id: 'est-pha-kaloum',
      kind: 'pharmacie',
      name: 'Pharmacie Démo du Port',
      commune: 'Kaloum',
      address: 'Boulevard du Commerce, Kaloum',
      location: { latitude: 9.5142, longitude: -13.7061 },
      phone: '625 12 34 56',
      specialties: [],
      hours: week([{ open: '08:00', close: '21:00' }], [{ open: '09:00', close: '18:00' }]),
      insurerIds: ['ins-mdc', 'ins-adk'],
    },
    {
      id: 'est-pha-dixinn',
      kind: 'pharmacie',
      name: 'Pharmacie Démo de Dixinn',
      commune: 'Dixinn',
      address: 'Dixinn Port, Dixinn',
      location: { latitude: 9.5523, longitude: -13.6801 },
      phone: '626 98 76 54',
      specialties: [],
      hours: week([{ open: '08:00', close: '20:00' }]),
      // De garde tonight: open until tomorrow 08:00.
      onDutyUntil: tomorrowAtEight(now),
      insurerIds: ['ins-mdc'],
    },
    {
      id: 'est-pha-ratoma',
      kind: 'pharmacie',
      name: 'Pharmacie Démo de Kipé',
      commune: 'Ratoma',
      address: 'Kipé centre, Ratoma',
      location: { latitude: 9.6112, longitude: -13.6488 },
      phone: '627 21 43 65',
      specialties: [],
      hours: week([{ open: '20:00', close: '08:00' }], [{ open: '20:00', close: '08:00' }]),
      insurerIds: ['ins-adk'],
    },
    {
      id: 'est-pha-matam',
      kind: 'pharmacie',
      name: 'Pharmacie Démo de Matam',
      commune: 'Matam',
      address: 'Carrefour Matam, Matam',
      location: { latitude: 9.5341, longitude: -13.6556 },
      phone: '628 33 44 55',
      specialties: [],
      hours: ALL_WEEK,
      insurerIds: ['ins-mdc'],
    },
    {
      id: 'est-pha-matoto',
      kind: 'pharmacie',
      name: 'Pharmacie Démo de Matoto',
      commune: 'Matoto',
      address: 'Marché de Matoto, Matoto',
      location: { latitude: 9.5847, longitude: -13.5982 },
      phone: '629 66 77 88',
      specialties: [],
      hours: week([{ open: '08:00', close: '22:00' }], [{ open: '08:00', close: '22:00' }], [
        { open: '09:00', close: '13:00' },
      ]),
      insurerIds: ['ins-mdc', 'ins-adk'],
    },
  ];
}
