import solid from 'vite-plugin-solid';
import { defineConfig } from 'vitest/config';

import { libDefine } from './config/lib-define.ts';

export default defineConfig({
  define: libDefine,
  test: {
    restoreMocks: true,
    unstubGlobals: true,
    coverage: {
      provider: 'v8',
      include: ['src/**'],
      // Guards against regressions; raise these when coverage improves.
      thresholds: { statements: 98, branches: 97, functions: 100, lines: 98 },
    },
    projects: [
      {
        extends: true,
        // The library itself has no JSX; the plugin compiles the JSX used in tests.
        plugins: [solid()],
        test: {
          name: 'dom',
          environment: 'jsdom',
          include: ['test/**/*.test.{ts,tsx}'],
          exclude: ['test/**/*.{ssr,dist}.test.{ts,tsx}'],
          typecheck: {
            enabled: true,
            include: ['test/**/*.test-d.{ts,tsx}'],
            tsconfig: 'tsconfig.test.json',
          },
        },
      },
      {
        extends: true,
        // `ssr: true` compiles JSX for the server and resolves Solid's server
        // build, so `isServer` is true as under SolidStart / renderToString.
        plugins: [solid({ ssr: true })],
        test: {
          name: 'ssr',
          environment: 'node',
          include: ['test/**/*.ssr.test.{ts,tsx}'],
        },
      },
      {
        extends: true,
        plugins: [solid()],
        // Tests the built package in `dist/`; run through `pnpm test:dist`,
        // which builds first.
        test: {
          name: 'dist',
          environment: 'jsdom',
          include: ['test/**/*.dist.test.{ts,tsx}'],
        },
      },
    ],
  },
});
