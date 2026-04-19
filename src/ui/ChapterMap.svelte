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
    <img class="wordmark" src="{import.meta.env.BASE_URL}wordmark.svg" alt="Almas" />
    <button class="gear" onclick={onOpenSettings} aria-label="settings">⚙</button>
  </header>
  <div class="strip">
    {#each Object.entries(chapters) as [chStr, list]}
      {@const ch = Number(chStr)}
      <section class="chapter chapter-{((ch - 1) % 6)}">
        <h2><span class="dot"></span>Chapter {ch}</h2>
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
  .wordmark {
    height: 52px;
    width: auto;
    display: block;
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
    letter-spacing: 0.12em;
    color: var(--ink-soft);
    margin: 0 0 12px;
    display: flex;
    align-items: center;
    gap: 8px;
    font-weight: 600;
  }
  .chapter h2 .dot {
    width: 10px;
    height: 10px;
    border-radius: 3px;
    border: 1.5px solid var(--ink-soft);
  }
  .chapter-0 h2 .dot { background: var(--cage-0); }
  .chapter-1 h2 .dot { background: var(--cage-1); }
  .chapter-2 h2 .dot { background: var(--cage-2); }
  .chapter-3 h2 .dot { background: var(--cage-3); }
  .chapter-4 h2 .dot { background: var(--cage-4); }
  .chapter-5 h2 .dot { background: var(--cage-5); }
  ol {
    list-style: none;
    padding: 0;
    margin: 0;
    display: grid;
    gap: 8px;
  }
  button {
    width: 100%;
    padding: 14px 16px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    background: var(--paper-soft);
    border: 1.5px solid var(--ink-soft);
    border-radius: var(--radius);
    cursor: pointer;
    color: var(--ink);
    font-family: var(--font-ui);
    font-weight: 500;
    transition: transform var(--dur-fast) var(--ease), box-shadow var(--dur-fast) var(--ease);
    box-shadow: 0 1px 0 rgba(36, 33, 29, 0.08);
  }
  button:not(.locked):hover {
    transform: translateY(-1px);
    box-shadow: 0 3px 0 rgba(36, 33, 29, 0.12);
  }
  button.locked {
    opacity: 0.35;
    cursor: default;
    border-style: dashed;
    border-color: var(--ink-faint);
    background: transparent;
  }
  .num { font-variant-numeric: tabular-nums; color: var(--ink-soft); }
</style>
