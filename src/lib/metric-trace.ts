const KL_SCALE_MAX = 10;
const KL_LOG_MAX = Math.log1p(KL_SCALE_MAX);

export function klTracePercent(value: number | null): number | null {
  if (value === null || !Number.isFinite(value) || value < 0) return null;
  if (value >= KL_SCALE_MAX) return 100;
  return (Math.log1p(value) * 100) / KL_LOG_MAX;
}

export function refusalTracePercent(
  refusals: number | null,
  total: number | null,
): number | null {
  if (
    refusals === null ||
    total === null ||
    !Number.isFinite(refusals) ||
    !Number.isFinite(total) ||
    refusals < 0 ||
    total <= 0 ||
    refusals > total
  ) {
    return null;
  }
  return (refusals / total) * 100;
}

export function scoreTracePercent(value: number | null): number | null {
  if (value === null || !Number.isFinite(value) || value < 0) return null;
  return Math.min(value, 100);
}
