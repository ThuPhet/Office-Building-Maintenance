export function formatPercent(value: number | null | undefined) {
  if (value === null || value === undefined) {
    return '-';
  }

  return `${Math.round(value * 100)}%`;
}

export function formatHours(value: number | null | undefined) {
  if (value === null || value === undefined) {
    return '-';
  }

  return `${value.toFixed(1)}h`;
}
