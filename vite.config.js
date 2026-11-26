import { defineConfig } from 'vite';

export default defineConfig({
  // Relative base so dist/ works unchanged on GitHub Pages, Netlify or itch.io.
  base: './',
  build: {
    // Phaser alone is ~1.2 MB minified; a single chunk is fine for a one-stage game.
    chunkSizeWarningLimit: 1600,
  },
});
