import { defineConfig } from 'tsdown';

import { libDefine } from './config/lib-define.ts';

export default defineConfig({
  entry: 'src/index.ts',
  format: 'esm',
  platform: 'browser',
  target: 'es2022',
  tsconfig: 'tsconfig.lib.json',
  define: libDefine,
  sourcemap: true,
  dts: true,
  // Validate the published package shape on every build.
  publint: true,
  attw: { profile: 'esm-only' },
  failOnWarn: true,
});
