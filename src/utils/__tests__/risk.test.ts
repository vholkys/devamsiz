import type { AbsenceLog } from '../../types/models';
import {
  computeCurrentAbsences,
  computeSafeDecrementDelta,
  evaluateCourseRisk,
  formatNumber,
  parseAmount,
  RISK_COLORS,
} from '../risk';

describe('evaluateCourseRisk', () => {
  it('returns safe when usage is below 55%', () => {
    const result = evaluateCourseRisk(0, 12, 1);
    expect(result.level).toBe('safe');
    expect(result.color).toBe(RISK_COLORS.safe);
    expect(result.remaining).toBe(12);
    expect(result.ratio).toBe(0);
    expect(result.isAtOrOverLimit).toBe(false);

    const mid = evaluateCourseRisk(6, 12, 1);
    expect(mid.level).toBe('safe');
    expect(mid.remaining).toBe(6);
  });

  it('returns caution when usage is between 55% and 79%', () => {
    const at55 = evaluateCourseRisk(5.5, 10, 1);
    expect(at55.level).toBe('caution');
    expect(at55.color).toBe(RISK_COLORS.caution);

    const at70 = evaluateCourseRisk(7, 10, 1);
    expect(at70.level).toBe('caution');
    expect(at70.remaining).toBe(3);
  });

  it('returns critical when usage >= 80% or remaining <= 1 step', () => {
    const at80 = evaluateCourseRisk(8, 10, 1);
    expect(at80.level).toBe('critical');
    expect(at80.color).toBe(RISK_COLORS.critical);

    // 4/6 = 66.7% ratio, remaining = 2 which is <= step (2) -> critical
    const oneStepLeft = evaluateCourseRisk(4, 6, 2);
    expect(oneStepLeft.level).toBe('critical');
    expect(oneStepLeft.remaining).toBe(2);
  });

  it('returns at_limit when used equals max', () => {
    const result = evaluateCourseRisk(6, 6, 2);
    expect(result.level).toBe('at_limit');
    expect(result.color).toBe(RISK_COLORS.at_limit);
    expect(result.remaining).toBe(0);
    expect(result.overBy).toBe(0);
    expect(result.isAtOrOverLimit).toBe(true);
  });

  it('returns over_limit when used exceeds max', () => {
    const result = evaluateCourseRisk(8, 6, 2);
    expect(result.level).toBe('over_limit');
    expect(result.color).toBe(RISK_COLORS.over_limit);
    expect(result.remaining).toBe(0);
    expect(result.overBy).toBe(2);
    expect(result.ratio).toBe(1);
    expect(result.isAtOrOverLimit).toBe(true);
  });

  it('warns before a first tap that reaches or exceeds the limit', () => {
    const result = evaluateCourseRisk(0, 2, 2);
    expect(result.level).toBe('critical');
    expect(evaluateCourseRisk(0, 2, 3).level).toBe('critical');
    expect(evaluateCourseRisk(2, 2, 2).level).toBe('at_limit');
    expect(evaluateCourseRisk(4, 2, 2).level).toBe('over_limit');
  });
});

describe('parseAmount', () => {
  it.each(['0,25','0.49','1e2','1.10','-1','0','', '1000','0x12','1.'])('rejects %s', raw => {
    expect(parseAmount(raw, 999.9)).toBeNull();
  });
  it.each(['0,5','0.5',',5'])('accepts %s', raw => {
    expect(parseAmount(raw, 999.9)).toBe(0.5);
  });
});

describe('computeCurrentAbsences', () => {
  it('sums append-only deltas and ignores other courses', () => {
    const logs: AbsenceLog[] = [
      { id: '1', courseId: 'c1', delta: 2, createdAt: '2026-12-01T10:00:00Z' },
      { id: '2', courseId: 'c2', delta: 3, createdAt: '2026-12-01T11:00:00Z' },
      { id: '3', courseId: 'c1', delta: 2, createdAt: '2026-12-02T10:00:00Z' },
      { id: '4', courseId: 'c1', delta: -1, createdAt: '2026-12-03T10:00:00Z' },
    ];
    expect(computeCurrentAbsences(logs, 'c1')).toBe(3);
    expect(computeCurrentAbsences(logs, 'c2')).toBe(3);
    expect(computeCurrentAbsences(logs, 'c3')).toBe(0);
  });

  it('clamps negative totals at 0', () => {
    const logs: AbsenceLog[] = [
      { id: '1', courseId: 'c1', delta: 1, createdAt: '2026-12-01T10:00:00Z' },
      { id: '2', courseId: 'c1', delta: -5, createdAt: '2026-12-02T10:00:00Z' },
    ];
    expect(computeCurrentAbsences(logs, 'c1')).toBe(0);
  });
});

describe('computeSafeDecrementDelta', () => {
  it('never drops below 0', () => {
    expect(computeSafeDecrementDelta(0, 2)).toBe(0);
    expect(computeSafeDecrementDelta(1, 3)).toBe(-1);
    expect(computeSafeDecrementDelta(4, 2)).toBe(-2);
  });
});

describe('formatNumber', () => {
  it('formats integers without decimal and keeps single decimal when needed', () => {
    expect(formatNumber(4)).toBe('4');
    expect(formatNumber(4.5)).toBe('4.5');
    expect(formatNumber(4.0)).toBe('4');
  });
});

it('does not deduct overlapping offline decrements from future taps', () => {
  const logs = [1, -1, -1, 1].map((delta, i) => ({
    id: String(i), courseId: 'c', delta, createdAt: new Date(i).toISOString(),
  }));
  expect(computeCurrentAbsences(logs.slice(0,3), 'c')).toBe(0);
  expect(computeCurrentAbsences(logs.reverse(), 'c')).toBe(1);
});
