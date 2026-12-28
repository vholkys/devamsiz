import type { AbsenceLog, RiskLevel, RiskSummary } from '../types/models';

export const RISK_COLORS: Record<RiskLevel, string> = {
  safe: '#10B981',
  caution: '#F59E0B',
  critical: '#EF4444',
  at_limit: '#DC2626',
  over_limit: '#991B1B',
};

export function roundOneDecimal(value: number): number {
  return Math.round(value * 10) / 10;
}

export function formatNumber(value: number): string {
  const rounded = roundOneDecimal(value);
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

/**
 * Derives current absence total from append-only logs for a given course.
 * Clamped at >= 0 so counters can never display negative absences.
 */
export function computeCurrentAbsences(
  logs: readonly AbsenceLog[],
  courseId: string,
): number {
  return summarizeAbsences(logs).get(courseId) ?? 0;
}

// Replay once per snapshot. An overlapping decrement cannot consume a later tap.
export function summarizeAbsences(logs: readonly AbsenceLog[]) {
  const totals = new Map<string, number>();
  const ordered = [...logs].sort((a, b) =>
    Date.parse(a.createdAt) - Date.parse(b.createdAt) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0),
  );
  for (const { courseId, delta } of ordered) {
    const next = roundOneDecimal((totals.get(courseId) ?? 0) + delta);
    totals.set(courseId, Math.max(0, next));
  }
  return totals;
}

export function parseAmount(raw: string, max: number): number | null {
  const value = raw.trim().replace(',', '.');
  if (!/^(?:\d+|\d*\.\d)$/.test(value)) return null;
  const number = Number(value);
  return number >= 0.5 && number <= max ? number : null;
}

/**
 * Computes a safe negative delta for the `-` button so current absences never drop below 0.
 */
export function computeSafeDecrementDelta(current: number, step: number): number {
  const safeCurrent = Math.max(0, roundOneDecimal(current));
  const safeStep = step > 0 ? roundOneDecimal(step) : 1;
  if (safeCurrent <= 0) {
    return 0;
  }
  return -roundOneDecimal(Math.min(safeCurrent, safeStep));
}

/**
 * Evaluates risk thresholds matching PROJECT_DECISIONS.md Section 6:
 * - over_limit: current > max
 * - at_limit: current === max
 * - critical: ratio >= 0.8 or remaining <= step
 * - caution: 0.55 <= ratio < 0.8
 * - safe: ratio < 0.55
 */
export function evaluateCourseRisk(
  current: number,
  max: number,
  step = 1,
): RiskSummary {
  const safeMax = max > 0 ? roundOneDecimal(max) : 1;
  const safeCurrent = Math.max(0, roundOneDecimal(current));
  const safeStep = step > 0 ? roundOneDecimal(step) : 1;
  const rawRatio = safeCurrent / safeMax;
  const ratio = Math.min(1, Math.max(0, rawRatio));
  const remaining = Math.max(0, roundOneDecimal(safeMax - safeCurrent));
  const overBy =
    safeCurrent > safeMax ? roundOneDecimal(safeCurrent - safeMax) : 0;

  let level: RiskLevel;
  if (safeCurrent > safeMax) {
    level = 'over_limit';
  } else if (safeCurrent === safeMax) {
    level = 'at_limit';
  } else if (rawRatio >= 0.8 || remaining <= safeStep) {
    level = 'critical';
  } else if (rawRatio >= 0.55) {
    level = 'caution';
  } else {
    level = 'safe';
  }

  return {
    level,
    color: RISK_COLORS[level],
    ratio,
    remaining,
    overBy,
    isAtOrOverLimit: level === 'at_limit' || level === 'over_limit',
  };
}
