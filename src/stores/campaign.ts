// src/stores/campaign.ts
import { writable, derived } from 'svelte/store';
import type { Puzzle, LevelResult } from '$engine/types';
import { load, save } from '$persistence/storage';

export interface Campaign {
  version: number;
  puzzles: Puzzle[];
}

export const puzzles = writable<Puzzle[]>([]);
export const completed = writable<Record<string, LevelResult>>(load().completed);

export async function loadCampaign(): Promise<void> {
  const res = await fetch(`${import.meta.env.BASE_URL}puzzles/campaign.json`);
  if (!res.ok) throw new Error(`Failed to load campaign: ${res.status}`);
  const data: Campaign = await res.json();
  puzzles.set(data.puzzles);
}

export const unlockedIds = derived([puzzles, completed], ([$p, $c]) => {
  const unlocked = new Set<string>();
  if ($p.length === 0) return unlocked;
  unlocked.add($p[0].id);
  for (let i = 1; i < $p.length; i++) {
    if ($c[$p[i - 1].id]) unlocked.add($p[i].id);
  }
  return unlocked;
});

export function recordResult(puzzleId: string, result: LevelResult): void {
  completed.update((map) => {
    const updated = { ...map, [puzzleId]: result };
    const all = load();
    save({ ...all, completed: updated });
    return updated;
  });
}
