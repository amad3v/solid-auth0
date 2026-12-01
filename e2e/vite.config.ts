import { join } from 'node:path';

import { defineConfig } from 'vite';
import solid from 'vite-plugin-solid';

import { E2E_PORT } from './constants.ts';

const repo = join(import.meta.dirname, '..');

/** Serves the e2e app against the built package. */
export default defineConfig({
  root: join(import.meta.dirname, 'app'),
  // Loads `.env.e2e.local` from the repository root.
  envDir: repo,
  mode: 'e2e',
  plugins: [solid()],
  resolve: {
    alias: { 'solid-auth0': join(repo, 'dist/index.js') },
  },
  server: { port: E2E_PORT, strictPort: true },
});
