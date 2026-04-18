<script lang="ts">
  import { puzzles, completed, unlockedIds } from '$stores/campaign';
  import StarRow from './StarRow.svelte';
  import type { Puzzle } from '$engine/types';

  interface Props {
    onOpenLevel: (p: Puzzle) => void;
    onOpenSettings: () => void;
  }
  let { onOpenLevel, onOpenSettings }: Props = $props();

  const chapters = $derived(groupByChapter($puzzles));

  function groupByChapter(ps: Puzzle[]): Record<number, Puzzle[]> {
    const out: Record<number, Puzzle[]> = {};
    for (const p of ps) {
      (out[p.chapter] ??= []).push(p);
    }
    return out;
  }
</script>

<div class="map">
  <header>
    <h1>Almas</h1>
    <button class="gear" onclick={onOpenSettings} aria-label="settings">⚙</button>
  </header>
  <div class="strip">
    {#each Object.entries(chapters) as [chStr, list]}
      {@const ch = Number(chStr)}
      <section class="chapter">
        <h2>Chapter {ch}</h2>
        <ol>
          {#each list as p (p.id)}
            {@const locked = !$unlockedIds.has(p.id)}
            {@const res = $completed[p.id]}
            <li>
              <button
                disabled={locked}
                class:locked
                onclick={() => !locked && onOpenLevel(p)}
              >
                <span class="num">{p.id.slice(-2)}</span>
                <StarRow stars={res?.stars ?? 0} />
              </button>
            </li>
          {/each}
        </ol>
      </section>
    {/each}
  </div>
</div>

<style>
  .map {
    padding: max(env(safe-area-inset-top), 20px) 20px 20px;
    min-height: 100vh;
  }
  header {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    margin-bottom: 24px;
  }
  h1 {
    font-family: var(--font-body);
    font-weight: 400;
    letter-spacing: 0.03em;
    font-size: 2rem;
    margin: 0;
  }
  .gear {
    background: none;
    border: 0;
    font-size: 1.4rem;
    cursor: pointer;
    color: var(--ink-soft);
  }
  .strip {
    display: flex;
    gap: 28px;
    overflow-x: auto;
    padding-bottom: 20px;
  }
  .chapter {
    flex: 0 0 auto;
    min-width: 140px;
  }
  .chapter h2 {
    font-family: var(--font-ui);
    font-size: 0.8rem;
    text-transform: uppercase;
    letter-spacing: 0.1em;
    color: var(--ink-soft);
    margin: 0 0 12px;
  }
  ol {
    list-style: none;
    padding: 0;
    margin: 0;
    display: grid;
    gap: 8px;
  }
  button {
    width: 100%;
    padding: 12px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    background: var(--paper-soft);
    border: 1px solid var(--ink-faint);
    border-radius: var(--radius);
    cursor: pointer;
    color: var(--ink);
    font-family: var(--font-ui);
  }
  button.locked {
    opacity: 0.4;
    cursor: default;
  }
  .num { font-variant-numeric: tabular-nums; }
</style>
