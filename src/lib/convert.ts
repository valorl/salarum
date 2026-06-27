import { RATES, type Currency } from './rates';
import { HOURS_PER_YEAR, MONTHS_PER_YEAR, type Period } from './constants';

export type { Currency, Period };

export function parseInput(raw: string): number | null {
  const s = raw.trim();
  if (!s) return null;

  const hasComma = s.includes(',');
  const hasDot = s.includes('.');

  let normalized: string;
  if (hasComma && hasDot) {
    if (s.lastIndexOf(',') > s.lastIndexOf('.')) {
      normalized = s.replace(/\./g, '').replace(',', '.');
    } else {
      normalized = s.replace(/,/g, '');
    }
  } else if (hasComma) {
    const after = s.split(',')[1] ?? '';
    if (after.length === 1 || after.length === 2) {
      normalized = s.replace(',', '.');
    } else {
      normalized = s.replace(/,/g, '');
    }
  } else if (hasDot) {
    const parts = s.split('.');
    const last = parts[parts.length - 1];
    if (parts.length > 1 && last.length === 3) {
      normalized = parts.join('');
    } else {
      normalized = s;
    }
  } else {
    normalized = s;
  }

  const value = Number(normalized);
  if (!Number.isFinite(value) || value < 0) return null;
  return value;
}

export function dkkMonthlyTo(dkkMonthly: number, ccy: Currency | null, period: Period): number {
  const ccyMonthly = ccy === null ? dkkMonthly : dkkMonthly / RATES[ccy];
  switch (period) {
    case 'monthly':
      return ccyMonthly;
    case 'yearly':
      return ccyMonthly * MONTHS_PER_YEAR;
    case 'hourly':
      return (ccyMonthly * MONTHS_PER_YEAR) / HOURS_PER_YEAR;
  }
}