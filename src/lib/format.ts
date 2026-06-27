export function formatDk(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return '–';
  const rounded = Math.round(value);
  return new Intl.NumberFormat('da-DK', { maximumFractionDigits: 0 }).format(rounded);
}