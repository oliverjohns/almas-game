import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { VitePWA } from 'vite-plugin-pwa';
import { resolve } from 'node:path';

export default defineConfig({
  base: '/almas-game/',
  plugins: [
    svelte(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/*.png', 'puzzles/campaign.json'],
      manifest: {
        name: 'Almas',
        short_name: 'Almas',
        description: 'A calm tectonic puzzle game',
        theme_color: '#3f3cbb',
        background_color: '#faf7f2',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/almas-game/',
        scope: '/almas-game/',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,png,webmanifest,json}'],
      },
    }),
  ],
  resolve: {
    alias: {
      $engine: resolve(__dirname, 'src/engine'),
      $stores: resolve(__dirname, 'src/stores'),
      $ui: resolve(__dirname, 'src/ui'),
      $persistence: resolve(__dirname, 'src/persistence'),
      $audio: resolve(__dirname, 'src/audio'),
    },
  },
});
