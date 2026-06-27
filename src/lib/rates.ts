export const RATES = {
  EUR: 7.45,
  USD: 6.85,
  GBP: 8.62
} as const;

export type Currency = keyof typeof RATES;

export const RATES_AS_OF = '27-06-2026';