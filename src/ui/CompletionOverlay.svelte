<script lang="ts">
  import { onMount } from 'svelte';
  import StarRow from './StarRow.svelte';
  import { playChime } from '$audio/chime';
  import { settings } from '$stores/settings';

  interface Props {
    stars: 1 | 2 | 3;
    elapsedSec: number;
    onNext: () => void;
  }
  let { stars, elapsedSec, onNext }: Props = $props();

  onMount(() => {
    playChime($settings.sound);
  });

  function fmt(s: number): string {
    const m = Math.floor(s / 60);
    return `${m}:${(s % 60).toString().padStart(2, '0')}`;
  }
</script>

<div class="overlay">
  <svg class="bloom" viewBox="0 0 200 200" aria-hidden="true">
    <defs>
      <radialGradient id="bloom-g">
        <stop offset="0%" stop-color="var(--accent)" stop-opacity="0.3" />
        <stop offset="70%" stop-color="var(--accent)" stop-opacity="0.0" />
      </radialGradient>
    </defs>
    <circle cx="100" cy="100" r="100" fill="url(#bloom-g)">
      <animate attributeName="r" from="10" to="140" dur="1.4s" fill="freeze" />
    </circle>
  </svg>
  <div class="card">
    <h2>Solved</h2>
    <StarRow stars={stars} size={28} />
    <p class="time">{fmt(elapsedSec)}</p>
    <button onclick={onNext}>Next level →</button>
  </div>
</div>

<style>
  .overlay {
    position: fixed;
    inset: 0;
    display: grid;
    place-items: center;
    background: rgba(250, 247, 242, 0.9);
    backdrop-filter: blur(4px);
    z-index: 20;
    animation: fade var(--dur-med) var(--ease) both;
  }
  .bloom {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
  }
  .card {
    position: relative;
    text-align: center;
    display: grid;
    gap: 14px;
    padding: 32px;
  }
  h2 { font-family: var(--font-body); font-weight: 400; font-size: 2rem; margin: 0; }
  .time { font-variant-numeric: tabular-nums; color: var(--ink-soft); margin: 0; }
  button {
    padding: 10px 20px;
    border-radius: var(--radius);
    border: 1px solid var(--accent);
    background: var(--accent);
    color: var(--paper);
    font-family: var(--font-ui);
    cursor: pointer;
  }
  @keyframes fade { from { opacity: 0; } to { opacity: 1; } }
</style>
