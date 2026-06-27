export const HOURS_PER_YEAR = 1950; // DK full-time: 37h/wk × 52 wks − 5 wks vacation
export const MONTHS_PER_YEAR = 12;

export type Period = 'monthly' | 'yearly' | 'hourly';
export const PERIODS: Period[] = ['monthly', 'yearly', 'hourly'];

export const LADDER_MIN = 20000;
export const LADDER_MAX = 100000;
export const LADDER_STEP = 1000;