// src/stores/settings.ts
import { writable } from 'svelte/store';
import { DEFAULT_SETTINGS, type Settings } from '$engine/types';
import { load, save } from '$persistence/storage';

const initial = load().settings ?? DEFAULT_SETTINGS;

export const settings = writable<Settings>(initial);

settings.subscribe((s) => {
  const all = load();
  save({ ...all, settings: s });
});
