<script lang="ts">
  import { settings } from '$stores/settings';

  interface Props {
    onClose: () => void;
  }
  let { onClose }: Props = $props();
</script>

<div class="overlay" role="dialog" aria-modal="true">
  <div class="sheet">
    <header>
      <h2>Settings</h2>
      <button onclick={onClose} aria-label="close">×</button>
    </header>

    <label>
      <span>Highlight errors</span>
      <input type="checkbox" bind:checked={$settings.errorHighlight} />
    </label>
    <label>
      <span>Enable hints (3 per level)</span>
      <input type="checkbox" bind:checked={$settings.hintsEnabled} />
    </label>
    <label>
      <span>Sound</span>
      <input type="checkbox" bind:checked={$settings.sound} />
    </label>
  </div>
</div>

<style>
  .overlay {
    position: fixed;
    inset: 0;
    background: rgba(0, 0, 0, 0.25);
    display: grid;
    place-items: center;
    padding: 20px;
    z-index: 10;
  }
  .sheet {
    background: var(--paper);
    border-radius: var(--radius);
    padding: 20px;
    width: min(100%, 360px);
    display: grid;
    gap: 14px;
  }
  header {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  h2 { margin: 0; font-family: var(--font-body); font-weight: 400; }
  header button {
    background: none;
    border: 0;
    font-size: 1.4rem;
    cursor: pointer;
    color: var(--ink-soft);
  }
  label {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-family: var(--font-ui);
  }
</style>
