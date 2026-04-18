// scripts/generate-campaign.ts
import { generatePuzzle } from '../src/engine/generator';
import type { Puzzle } from '../src/engine/types';
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

interface ChapterSpec {
  chapter: number;
  rows: number;
  cols: number;
  count: number;
}

const CHAPTERS: ChapterSpec[] = [
  { chapter: 1, rows: 5, cols: 5, count: 20 },
  { chapter: 2, rows: 5, cols: 6, count: 20 },
  { chapter: 3, rows: 6, cols: 6, count: 20 },
  { chapter: 4, rows: 6, cols: 7, count: 20 },
  { chapter: 5, rows: 7, cols: 7, count: 20 },
  { chapter: 6, rows: 7, cols: 8, count: 20 },
];

function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

function padLevel(n: number): string {
  return n.toString().padStart(2, '0');
}

async function main() {
  const all: Puzzle[] = [];
  let seedBase = 1;
  for (const ch of CHAPTERS) {
    const t0 = Date.now();
    console.log(`Generating chapter ${ch.chapter} (${ch.rows}x${ch.cols}) ...`);
    const chapterPuzzles: Puzzle[] = [];
    let attempts = 0;
    while (chapterPuzzles.length < ch.count && attempts < ch.count * 100) {
      attempts++;
      const id = `ch${ch.chapter}-${padLevel(chapterPuzzles.length + 1)}`;
      const rng = seeded(seedBase + attempts * 17);
      try {
        const p = generatePuzzle({
          rows: ch.rows,
          cols: ch.cols,
          chapter: ch.chapter,
          id,
          rng,
          maxAttempts: 3000,
        });
        chapterPuzzles.push(p);
        if (chapterPuzzles.length % 5 === 0) {
          console.log(`  ${chapterPuzzles.length}/${ch.count} (${Date.now() - t0}ms, attempts=${attempts})`);
        }
      } catch {
        // retry with different seed
      }
    }
    if (chapterPuzzles.length < ch.count) {
      throw new Error(`Chapter ${ch.chapter}: only produced ${chapterPuzzles.length}/${ch.count}`);
    }
    all.push(...chapterPuzzles);
    seedBase += 10_000;
  }

  const out = { version: 1, puzzles: all };
  const path = 'public/puzzles/campaign.json';
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, JSON.stringify(out, null, 0));
  console.log(`Wrote ${all.length} puzzles to ${path}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
