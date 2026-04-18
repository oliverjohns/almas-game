<script lang="ts">
  interface Props {
    stars: 0 | 1 | 2 | 3;
    size?: number;
  }
  let { stars, size = 14 }: Props = $props();
</script>

<div class="row" style:--sz={`${size}px`}>
  {#each [0, 1, 2] as i}
    <svg viewBox="0 0 24 24" class:filled={i < stars}>
      <path d="M12 2 L14.8 8.6 L22 9.2 L16.6 13.7 L18.2 20.6 L12 17.2 L5.8 20.6 L7.4 13.7 L2 9.2 L9.2 8.6 Z" />
    </svg>
  {/each}
</div>

<style>
  .row { display: inline-flex; gap: 3px; }
  svg {
    width: var(--sz);
    height: var(--sz);
    fill: none;
    stroke: var(--ink-faint);
    stroke-width: 1.5;
  }
  svg.filled {
    fill: var(--accent);
    stroke: var(--accent);
  }
</style>
