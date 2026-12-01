import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'pathe';
import { defineConfig } from 'vite';
import dts from 'vite-plugin-dts';
import solidPlugin from 'vite-plugin-solid';
import pkg from './package.json';

const __dirname = dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  define: {
    __LIB_NAME__: JSON.stringify(pkg.name),
    __LIB_VER__: JSON.stringify(pkg.version),
  },
  build: {
    lib: {
      entry: resolve(__dirname, 'src/index.ts'),
      name: 'SolidAuth0',
      fileName: 'solid-auth0',
    },
    sourcemap: 'hidden',
    rollupOptions: {
      // make sure to externalise deps that shouldn't be bundled
      // into your library
      external: [/^@auth0\/auth0-spa-js/, /^solid-js(\/|$)/],
      output: {
        // Provide global variables to use in the UMD build
        // for externalised deps
        globals: {
          '@auth0/auth0-spa-js': 'auth0',
          'solid-js': 'Solid',
          'solid-js/store': 'SolidStore',
          'solid-js/web': 'SolidWeb',
        },
      },
    },
  },
  plugins: [solidPlugin(), dts({ rollupTypes: true, tsconfigPath: './tsconfig.json' })],
});
