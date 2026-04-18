import { describe, it, expect } from 'vitest';
import { computeStars, mergeResult } from '$engine/progress';
import type { LevelResult } from '$engine/types';

describe('computeStars', () => {
  it('3 stars for under-par with no hints', () => {
    expect(computeStars({ elapsedSec: 50, hintsUsed: 0, parTimeSec: 60 })).toBe(3);
  });
  it('2 stars for under-par but with hints', () => {
    expect(computeStars({ elapsedSec: 50, hintsUsed: 1, parTimeSec: 60 })).toBe(2);
  });
  it('2 stars for over-par but no hints', () => {
    expect(computeStars({ elapsedSec: 120, hintsUsed: 0, parTimeSec: 60 })).toBe(2);
  });
  it('1 star for over-par and with hints', () => {
    expect(computeStars({ elapsedSec: 120, hintsUsed: 2, parTimeSec: 60 })).toBe(1);
  });
  it('exact par time counts as under-par', () => {
    expect(computeStars({ elapsedSec: 60, hintsUsed: 0, parTimeSec: 60 })).toBe(3);
  });
});

describe('mergeResult', () => {
  it('creates new result when none exists', () => {
    const r = mergeResult(null, { elapsedSec: 50, hintsUsed: 0, parTimeSec: 60, solvedAt: 100 });
    expect(r.stars).toBe(3);
    expect(r.bestTimeSec).toBe(50);
    expect(r.firstSolvedAt).toBe(100);
    expect(r.solveCount).toBe(1);
  });
  it('keeps best star and best time on replay', () => {
    const prev: LevelResult = { bestTimeSec: 40, stars: 3, firstSolvedAt: 10, solveCount: 2 };
    const r = mergeResult(prev, { elapsedSec: 80, hintsUsed: 1, parTimeSec: 60, solvedAt: 999 });
    expect(r.stars).toBe(3);                 // prior higher
    expect(r.bestTimeSec).toBe(40);          // prior better
    expect(r.firstSolvedAt).toBe(10);        // prior first
    expect(r.solveCount).toBe(3);
  });
});
