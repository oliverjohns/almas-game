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
  let currentState = $state<import('$engine/types').GameState | null>(null);
  let dismissedCompletionFor = $state<string | null>(null);

  onMount(async () => {
    await loadCampaign();
    if (import.meta.env.DEV) {
      (window as any).__almasGoToBoard = (p: Puzzle) => openLevel(p);
      (window as any).__almasGoToMap = () => (mode = 'map');
    }
  });

  game.subscribe((c) => {
    currentPuzzle = c.puzzle;
    currentState = c.state;
  });

  $effect(() => {
    if (!currentPuzzle || !currentState?.completedAt) return;
    if (dismissedCompletionFor === currentPuzzle.id) return;
    const res = $completed[currentPuzzle.id];
    if (!res) return;
    completionStars = res.stars;
    completionTime = currentState.elapsedSec;
  });

  function openLevel(p: Puzzle) {
    completionStars = null;
    dismissedCompletionFor = null;
    game.start(p);
    mode = 'board';
  }

  function nextLevel() {
    if (currentPuzzle) dismissedCompletionFor = currentPuzzle.id;
    completionStars = null;
    const idx = $puzzles.findIndex((p) => p.id === currentPuzzle?.id);
    const next = $puzzles[idx + 1];
    if (next) openLevel(next);
    else mode = 'map';
  }

  function exitBoard() {
    if (currentPuzzle) dismissedCompletionFor = currentPuzzle.id;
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
