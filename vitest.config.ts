import solid from 'vite-plugin-solid';
import { defineConfig } from 'vitest/config';

import { libDefine } from './config/lib-define.ts';

export default defineConfig({
  // The library itself has no JSX; the plugin compiles the JSX used in tests.
  plugins: [solid()],
  define: libDefine,
  test: {
    environment: 'jsdom',
    include: ['test/**/*.test.{ts,tsx}'],
    restoreMocks: true,
    unstubGlobals: true,
    typecheck: { tsconfig: 'tsconfig.test.json' },
  },
});
