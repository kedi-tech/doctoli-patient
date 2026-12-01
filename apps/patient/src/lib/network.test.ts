import { describe, expect, it } from 'vitest';

import type { PartnerEstablishment, WeeklyHours } from '@doctoli/domain/network';
import { filterNetwork, isOpenAt } from '@doctoli/domain/network';

import { seedNetwork } from '@/api/mock/network';

import { formatKm, isOnDuty, phoneDigits, specialtiesOf, todayHoursLabel } from './network';

describe('phoneDigits', () => {
  it('keeps the local digits only', () => {
    expect(phoneDigits('620 11 22 33')).toBe('620112233');
  });

  it('drops a leading 224 country code so tel: is not +224224…', () => {
    expect(phoneDigits('+224 620 11 22 33')).toBe('620112233');
    expect(phoneDigits('00224 620 11 22 33')).toBe('620112233');
    expect(phoneDigits('224620112233')).toBe('620112233');
  });
});

const WORDS = {
  today: (ranges: string) => `Aujourd’hui : ${ranges}`,
  closed: 'Fermé aujourd’hui',
  allDay: 'Aujourd’hui : ouvert 24 h/24',
};

const closedWeek: WeeklyHours = { 0: [], 1: [], 2: [], 3: [], 4: [], 5: [], 6: [] };

function est(over: Partial<PartnerEstablishment> = {}): PartnerEstablishment {
  return {
    id: 'x',
    kind: 'pharmacie',
    name: 'X',
    commune: 'Kaloum',
    address: 'Rue X',
    location: { latitude: 9.51, longitude: -13.71 },
    phone: '620 00 00 00',
    specialties: [],
    hours: closedWeek,
    insurerIds: ['ins-mdc'],
    ...over,
  };
}

// 2026-11-24 is a Tuesday (day 2). Conakry is UTC+0.
const TUESDAY_NOON = new Date('2026-11-24T12:00:00Z');

describe('todayHoursLabel', () => {
  it('lists today’s ranges', () => {
    const hours = { ...closedWeek, 2: [{ open: '08:00', close: '20:00' }] };
    expect(todayHoursLabel(hours, TUESDAY_NOON, WORDS)).toBe('Aujourd’hui : 08:00 – 20:00');
  });

  it('joins several ranges', () => {
    const hours = {
      ...closedWeek,
      2: [
        { open: '08:00', close: '12:00' },
        { open: '14:00', close: '18:00' },
      ],
    };
    expect(todayHoursLabel(hours, TUESDAY_NOON, WORDS)).toBe(
      'Aujourd’hui : 08:00 – 12:00, 14:00 – 18:00',
    );
  });

  it('shows an overnight range as it is written', () => {
    const hours = { ...closedWeek, 2: [{ open: '20:00', close: '08:00' }] };
    expect(todayHoursLabel(hours, TUESDAY_NOON, WORDS)).toBe('Aujourd’hui : 20:00 – 08:00');
  });

  it('says closed on a day with no range', () => {
    const hours = { ...closedWeek, 1: [{ open: '08:00', close: '20:00' }] };
    expect(todayHoursLabel(hours, TUESDAY_NOON, WORDS)).toBe('Fermé aujourd’hui');
  });

  it('treats empty or malformed ranges as closed', () => {
    const hours = {
      ...closedWeek,
      2: [
        { open: '09:00', close: '09:00' },
        { open: 'nope', close: '18:00' },
      ],
    };
    expect(todayHoursLabel(hours, TUESDAY_NOON, WORDS)).toBe('Fermé aujourd’hui');
  });

  it('says 24h for 00:00 – 24:00', () => {
    const hours = { ...closedWeek, 2: [{ open: '00:00', close: '24:00' }] };
    expect(todayHoursLabel(hours, TUESDAY_NOON, WORDS)).toBe('Aujourd’hui : ouvert 24 h/24');
  });

  // Kipé-like: 20:00 – 08:00 Monday to Saturday, nothing on Sunday.
  const night = [{ open: '20:00', close: '08:00' }];
  const kipe: WeeklyHours = { 0: [], 1: night, 2: night, 3: night, 4: night, 5: night, 6: night };

  it('counts the after-midnight tail of yesterday’s overnight range (Sunday)', () => {
    // 2026-11-29 is a Sunday; Saturday’s 20:00 – 08:00 is still running.
    const label = todayHoursLabel(kipe, new Date('2026-11-29T03:00:00Z'), WORDS);
    expect(label).toBe('Aujourd’hui : 00:00 – 08:00');
    expect(label).not.toBe(WORDS.closed);
  });

  it('puts yesterday’s tail before today’s ranges (Monday)', () => {
    // 2026-11-30 is a Monday: Sunday has no range, so no tail.
    expect(todayHoursLabel(kipe, new Date('2026-11-30T03:00:00Z'), WORDS)).toBe(
      'Aujourd’hui : 20:00 – 08:00',
    );
    // Tuesday: Monday’s night spills over, then Tuesday’s own night.
    expect(todayHoursLabel(kipe, new Date('2026-12-01T03:00:00Z'), WORDS)).toBe(
      'Aujourd’hui : 00:00 – 08:00, 20:00 – 08:00',
    );
  });

  it('ignores a yesterday range closing at 00:00 (no tail)', () => {
    const hours = { ...closedWeek, 1: [{ open: '20:00', close: '00:00' }] };
    expect(todayHoursLabel(hours, TUESDAY_NOON, WORDS)).toBe('Fermé aujourd’hui');
  });

  it('never says closed while the hours alone say open (every seed entry, hourly, one week)', () => {
    const start = Date.UTC(2026, 10, 23, 0, 30); // Monday 00:30
    for (const e of seedNetwork(new Date(start))) {
      const byHours = { ...e, onDutyUntil: undefined };
      for (let h = 0; h < 24 * 7; h++) {
        const at = new Date(start + h * 3_600_000);
        const label = todayHoursLabel(e.hours, at, WORDS);
        expect(!isOpenAt(byHours, at) || label !== WORDS.closed, `${e.id} @ ${at.toISOString()}`).toBe(
          true,
        );
      }
    }
  });

  it('uses the UTC day (Conakry time), not the device zone', () => {
    // 23:30 UTC Tuesday is still Tuesday in Conakry.
    const hours = { ...closedWeek, 2: [{ open: '08:00', close: '20:00' }] };
    expect(todayHoursLabel(hours, new Date('2026-11-24T23:30:00Z'), WORDS)).toBe(
      'Aujourd’hui : 08:00 – 20:00',
    );
  });
});

describe('formatKm', () => {
  it('uses a French decimal comma and one decimal', () => {
    expect(formatKm(2.4)).toBe('2,4 km');
    expect(formatKm(0.25)).toBe('0,3 km');
    expect(formatKm(10)).toBe('10,0 km');
  });

  it('uses a point in English', () => {
    expect(formatKm(2.4, 'en')).toBe('2.4 km');
  });
});

describe('specialtiesOf', () => {
  it('returns unique specialties sorted the French way', () => {
    const list = [
      est({ specialties: ['Pédiatrie', 'Cardiologie'] }),
      est({ specialties: ['Médecine générale', 'Cardiologie'] }),
      est({ specialties: ['Gynécologie', 'Echographie'] }),
      est({ specialties: [] }),
    ];
    expect(specialtiesOf(list)).toEqual([
      'Cardiologie',
      'Echographie',
      'Gynécologie',
      'Médecine générale',
      'Pédiatrie',
    ]);
  });

  it('is empty for an empty list', () => {
    expect(specialtiesOf([])).toEqual([]);
  });
});

describe('isOnDuty', () => {
  it('is true strictly before onDutyUntil', () => {
    const e = est({ onDutyUntil: new Date('2026-11-25T08:00:00Z') });
    expect(isOnDuty(e, TUESDAY_NOON)).toBe(true);
    expect(isOnDuty(e, new Date('2026-11-25T08:00:00Z'))).toBe(false);
    expect(isOnDuty(est(), TUESDAY_NOON)).toBe(false);
  });
});

describe('seedNetwork', () => {
  const now = new Date('2026-11-24T21:00:00Z');
  const seed = seedNetwork(now);

  it('has at least 4 hospitals/clinics and 5 pharmacies across the five communes', () => {
    expect(seed.filter((e) => e.kind !== 'pharmacie').length).toBeGreaterThanOrEqual(4);
    expect(seed.filter((e) => e.kind === 'pharmacie').length).toBeGreaterThanOrEqual(5);
    expect(new Set(seed.map((e) => e.commune))).toEqual(
      new Set(['Kaloum', 'Dixinn', 'Ratoma', 'Matam', 'Matoto']),
    );
  });

  it('only uses fictional "Démo" names and Conakry coordinates', () => {
    for (const e of seed) {
      expect(e.name).toContain('Démo');
      expect(e.location.latitude).toBeGreaterThanOrEqual(9.5);
      expect(e.location.latitude).toBeLessThanOrEqual(9.65);
      expect(e.location.longitude).toBeGreaterThanOrEqual(-13.75);
      expect(e.location.longitude).toBeLessThanOrEqual(-13.55);
      expect(e.phone).toMatch(/^6\d{2} \d{2} \d{2} \d{2}$/);
    }
  });

  it('the ins-mdc network excludes ins-adk-only establishments', () => {
    const adkOnly = seed.filter((e) => e.insurerIds.length === 1 && e.insurerIds[0] === 'ins-adk');
    expect(adkOnly.length).toBeGreaterThan(0);
    const mdc = filterNetwork(seed, { insurerId: 'ins-mdc' }, now);
    const ids = new Set(mdc.map((e) => e.id));
    for (const e of adkOnly) expect(ids.has(e.id)).toBe(false);
    expect(mdc.length).toBeGreaterThan(0);
    expect(mdc.every((e) => e.insurerIds.includes('ins-mdc'))).toBe(true);
  });

  it('has a pharmacy on duty until tomorrow 08:00 and a 24h establishment', () => {
    const onDuty = seed.find((e) => e.kind === 'pharmacie' && e.onDutyUntil);
    expect(onDuty?.onDutyUntil?.toISOString()).toBe('2026-11-25T08:00:00.000Z');
    expect(isOnDuty(onDuty!, now)).toBe(true);
    const allDay = seed.some((e) =>
      Object.values(e.hours).some((day) => day.some((r) => r.open === '00:00' && r.close === '24:00')),
    );
    expect(allDay).toBe(true);
  });
});
