import { LADDER_MAX, LADDER_MIN, LADDER_STEP } from './constants';

export const LADDER: number[] = Array.from(
  { length: (LADDER_MAX - LADDER_MIN) / LADDER_STEP + 1 },
  (_, i) => LADDER_MIN + i * LADDER_STEP
).reverse();