export function formatDk(value: number | null, roundTo: number = 1): string {
  if (value === null || !Number.isFinite(value)) return '–';
  const rounded = Math.round(value / roundTo) * roundTo;
  return new Intl.NumberFormat('da-DK', { maximumFractionDigits: 0 }).format(rounded);
}