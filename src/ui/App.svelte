<script lang="ts">
  import { onMount } from 'svelte';
  import ChapterMap from './ChapterMap.svelte';
  import Board from './Board.svelte';
  import Settings from './Settings.svelte';
  import CompletionOverlay from './CompletionOverlay.svelte';
  import { loadCampaign, puzzles, completed } from '$stores/campaign';
  import { game } from '$stores/game';
  import type { Puzzle } from '$engine/types';

  type Mode = 'map' | 'board';
  let mode = $state<Mode>('map');
  let settingsOpen = $state(false);
  let completionStars = $state<1 | 2 | 3 | null>(null);
  let completionTime = $state(0);
  let currentPuzzle = $state<Puzzle | null>(null);

  onMount(async () => {
    await loadCampaign();
    if (import.meta.env.DEV) {
      (window as any).__almasGoToBoard = (p: Puzzle) => openLevel(p);
      (window as any).__almasGoToMap = () => (mode = 'map');
    }
  });

  game.subscribe((c) => {
    currentPuzzle = c.puzzle;
    if (c.puzzle && c.state?.completedAt && completionStars === null) {
      const res = $completed[c.puzzle.id];
      if (res) {
        completionStars = res.stars;
        completionTime = c.state.elapsedSec;
      }
    }
  });

  function openLevel(p: Puzzle) {
    completionStars = null;
    game.start(p);
    mode = 'board';
  }

  function nextLevel() {
    completionStars = null;
    const idx = $puzzles.findIndex((p) => p.id === currentPuzzle?.id);
    const next = $puzzles[idx + 1];
    if (next) openLevel(next);
    else mode = 'map';
  }

  function exitBoard() {
    completionStars = null;
    mode = 'map';
  }
</script>

{#if mode === 'map'}
  <ChapterMap
    onOpenLevel={openLevel}
    onOpenSettings={() => (settingsOpen = true)}
  />
{:else if mode === 'board'}
  <Board onExit={exitBoard} />
{/if}

{#if settingsOpen}
  <Settings onClose={() => (settingsOpen = false)} />
{/if}

{#if completionStars !== null}
  <CompletionOverlay
    stars={completionStars}
    elapsedSec={completionTime}
    onNext={nextLevel}
  />
{/if}
