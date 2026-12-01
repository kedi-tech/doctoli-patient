import { BPS_DENOMINATOR, type Bps, type Gnf } from '@doctoli/domain/money';

/** Share of the annual ceiling already consumed: an integer clamped to 0-100. */
export function ceilingUsedPercent(consumed: Gnf, ceiling: Gnf): number {
  if (!(ceiling > 0)) return 0;
  const pct = Math.floor((consumed / ceiling) * 100);
  return Math.min(100, Math.max(0, pct));
}

/** Basis points as a French percentage: 8000 -> "80 %", 7550 -> "75,5 %" (narrow no-break space). */
export function formatBpsPercent(rate: Bps): string {
  const value = (rate * 100) / BPS_DENOMINATOR;
  const text = String(Math.round(value * 100) / 100).replace('.', ',');
  return `${text} %`;
}
