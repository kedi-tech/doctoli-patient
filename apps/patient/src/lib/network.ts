/**
 * Pure helpers for the partner-network screen: today's hours, distances and
 * the specialty list. No react-native import, so they run under vitest.
 *
 * Africa/Conakry is UTC+0 with no DST, so the UTC getters give local time
 * whatever zone the device is set to (same rule as `isOpenAt`).
 */

import type { PartnerEstablishment, WeeklyHours } from '@doctoli/domain/network';

export type TodayHoursWords = {
  today: (ranges: string) => string;
  closed: string;
  allDay: string;
};

const TIME = /^(\d{1,2}):(\d{2})$/;

function minutes(s: unknown): number | null {
  const m = TIME.exec(typeof s === 'string' ? s : '');
  if (!m) return null;
  const min = Number(m[2]);
  if (min > 59) return null;
  const total = Number(m[1]) * 60 + min;
  return total > 1440 ? null : total;
}

/**
 * "Aujourd’hui : 08:00 – 20:00", "Fermé aujourd’hui" or the 24h label.
 *
 * Mirrors `isOpenAt`: yesterday's overnight ranges (close < open) spill into
 * today, so their after-midnight tail is listed first as "00:00 – <close>",
 * then today's own ranges. Closed only when there is neither.
 */
export function todayHoursLabel(hours: WeeklyHours, now: Date, words: TodayHoursWords): string {
  const day = now.getUTCDay() as keyof WeeklyHours;
  const yesterday = ((day + 6) % 7) as keyof WeeklyHours;

  // Same acceptance rules as isOpenAt for today's ranges…
  const today = (hours[day] ?? []).filter((r) => {
    const o = minutes(r?.open);
    const c = minutes(r?.close);
    return o !== null && c !== null && o < 1440 && o !== c;
  });
  // …and for the after-midnight part of yesterday's overnight ranges.
  const tails = (hours[yesterday] ?? []).flatMap((r) => {
    const o = minutes(r?.open);
    const c = minutes(r?.close);
    return o !== null && c !== null && o < 1440 && c < o && c > 0 ? [`00:00 – ${r.close}`] : [];
  });

  if (today.some((r) => minutes(r.open) === 0 && minutes(r.close) === 1440)) return words.allDay;
  const ranges = [...tails, ...today.map((r) => `${r.open} – ${r.close}`)];
  return ranges.length === 0 ? words.closed : words.today(ranges.join(', '));
}

/** One decimal, with the decimal separator of the app's language. */
export function formatKm(km: number, language: 'fr' | 'en' = 'fr'): string {
  const fixed = (Math.round(km * 10) / 10).toFixed(1);
  return `${language === 'fr' ? fixed.replace('.', ',') : fixed} km`;
}

/** Every specialty in the list, once, in French alphabetical order. */
export function specialtiesOf(list: readonly PartnerEstablishment[]): string[] {
  const set = new Set<string>();
  for (const e of list) for (const s of e.specialties) set.add(s);
  return [...set].sort((a, b) => a.localeCompare(b, 'fr'));
}

/** De garde right now: strictly before `onDutyUntil`, as `isOpenAt` decides. */
export function isOnDuty(e: PartnerEstablishment, now: Date): boolean {
  return !!e.onDutyUntil && now.getTime() < e.onDutyUntil.getTime();
}

/**
 * The national digits only, for a `tel:+224…` link: a number already written
 * with the Guinea country code (+224, 00224, 224…) loses it, so the link never
 * reads +224224….
 */
export function phoneDigits(phone: string): string {
  let digits = phone.replace(/\D/g, '');
  if (digits.startsWith('00')) digits = digits.slice(2);
  if (digits.startsWith('224') && digits.length > 9) digits = digits.slice(3);
  return digits;
}
