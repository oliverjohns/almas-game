import type { LevelResult } from './types';

export interface SolveEvent {
  elapsedSec: number;
  hintsUsed: number;
  parTimeSec: number;
  solvedAt: number;
}

export function computeStars(e: Omit<SolveEvent, 'solvedAt'>): 1 | 2 | 3 {
  const underPar = e.elapsedSec <= e.parTimeSec;
  const noHints = e.hintsUsed === 0;
  if (underPar && noHints) return 3;
  if (underPar || noHints) return 2;
  return 1;
}

export function mergeResult(prev: LevelResult | null, e: SolveEvent): LevelResult {
  const stars = computeStars(e);
  if (!prev) {
    return {
      bestTimeSec: e.elapsedSec,
      stars,
      firstSolvedAt: e.solvedAt,
      solveCount: 1,
    };
  }
  return {
    bestTimeSec: Math.min(prev.bestTimeSec, e.elapsedSec),
    stars: (Math.max(prev.stars, stars) as 1 | 2 | 3),
    firstSolvedAt: prev.firstSolvedAt,
    solveCount: prev.solveCount + 1,
  };
}
