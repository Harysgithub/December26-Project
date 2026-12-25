import { resolve } from 'node:path';
import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        atlas: resolve(import.meta.dirname, 'index.html'),
        eventHorizon: resolve(import.meta.dirname, 'event-horizon.html'),
      },
    },
  },
});
