// tests/engine/generator.test.ts
import { describe, it, expect } from 'vitest';
import { partition } from '$engine/generator';

function makeRng(seed: number): () => number {
  // deterministic LCG for repeatable tests
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

describe('partition', () => {
  it('covers every cell exactly once', () => {
    const rng = makeRng(1);
    const cages = partition(5, 5, rng);
    const flat = cages.flat();
    expect(flat.length).toBe(25);
    expect(new Set(flat).size).toBe(25);
  });

  it('no cage exceeds size 5', () => {
    const rng = makeRng(2);
    const cages = partition(5, 6, rng);
    for (const cage of cages) {
      expect(cage.length).toBeLessThanOrEqual(5);
      expect(cage.length).toBeGreaterThanOrEqual(1);
    }
  });

  it('is deterministic for a given seed', () => {
    const a = partition(5, 5, makeRng(42));
    const b = partition(5, 5, makeRng(42));
    expect(a).toEqual(b);
  });
});
