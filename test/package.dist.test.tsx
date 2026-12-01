import type * as Lib from '../src';
import type * as Auth0Spa from '@auth0/auth0-spa-js';
import type { Auth0Client } from '@auth0/auth0-spa-js';

import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

import { cleanup, render, screen } from '@solidjs/testing-library';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import pkg from '../package.json' with { type: 'json' };
import * as src from '../src';

import { createFakeClient, USER } from './helpers';

/**
 * Runs in the `dist` Vitest project (`pnpm test:dist`) against the built
 * package, as a consumer would get it from the registry.
 */
// Replaces the SDK constructor for the bundle too: it imports the same module.
const ctor = vi.hoisted(() => vi.fn());

vi.mock('@auth0/auth0-spa-js', async (importOriginal) => {
  const actual = await importOriginal<typeof Auth0Spa>();
  return { ...actual, Auth0Client: ctor };
});

// `import.meta.url` is an http: URL under jsdom; `dirname` is the real path.
const root = join(import.meta.dirname, '..');
const distFile = join(root, 'dist/index.js');
const srcExports = Object.keys(src).sort();

/** Runs a script with plain Node (no Vite), resolving `solid-auth0` through its `exports`. */
const node = (args: string[], script: string): unknown =>
  JSON.parse(
    execFileSync(process.execPath, [...args, '-e', script], {
      cwd: root,
      encoding: 'utf8',
    }),
  );

beforeAll(() => {
  if (!existsSync(distFile)) {
    throw new Error('dist/index.js not found: run `pnpm test:dist`, which builds first.');
  }
});

describe('built package under Node', () => {
  it('resolves through `exports` with `import`', () => {
    const keys = node(
      ['--input-type=module'],
      `const m = await import('solid-auth0');
       console.log(JSON.stringify(Object.keys(m).sort()));`,
    );
    expect(keys).toEqual(srcExports);
  });

  it('loads with `require` from CommonJS', () => {
    const keys = node(
      ['--input-type=commonjs'],
      `console.log(JSON.stringify(Object.keys(require('solid-auth0')).sort()));`,
    );
    expect(keys).toEqual(srcExports);
  });

  it("renders on the server with Solid's server build", () => {
    const result = node(
      ['--input-type=module'],
      `import { createComponent } from 'solid-js';
       import { isServer, renderToString } from 'solid-js/web';
       import { SolidAuthProvider, useSolidAuth } from 'solid-auth0';
       let auth;
       const html = renderToString(() =>
         createComponent(SolidAuthProvider, {
           options: { domain: 'tenant.auth0.com', clientId: 'client-id' },
           get children() {
             auth = useSolidAuth();
             return 'rendered';
           },
         }),
       );
       const rejection = await auth.login().catch((err) => err.message);
       console.log(JSON.stringify({
         isServer, html, isLoading: auth.state.isLoading, hasClient: !!auth.client(), rejection,
       }));`,
    );
    const { rejection, ...rendered } = result as Record<string, unknown>;
    expect(rendered).toEqual({
      isServer: true,
      html: 'rendered',
      isLoading: true,
      hasClient: false,
    });
    expect(rejection).toMatch(/not available during server-side rendering/);
  });
});

describe('built package in the browser (jsdom)', () => {
  let lib: typeof Lib;

  beforeAll(async () => {
    lib = (await import(/* @vite-ignore */ pathToFileURL(distFile).href)) as typeof Lib;
  });

  afterEach(() => {
    cleanup();
  });

  // With a second copy of Solid inside the bundle, the library's store would
  // live in a different reactive runtime and the app's DOM would never update.
  it('drives the app’s rendering through a shared Solid instance', async () => {
    const client = createFakeClient(USER);
    const Status = () => {
      const auth = lib.useSolidAuth();
      return (
        <button type="button" onClick={() => void auth.login()}>
          {auth.state.isLoading ? 'loading' : `hello ${auth.state.user?.name ?? ''}`}
        </button>
      );
    };

    render(() => (
      <lib.SolidAuthProvider client={client as unknown as Auth0Client}>
        <Status />
      </lib.SolidAuthProvider>
    ));
    const button = await screen.findByText('hello Ada');
    button.click();

    expect(client.checkSession).toHaveBeenCalledOnce();
    expect(client.loginWithRedirect).toHaveBeenCalledOnce();
  });

  it('keeps Solid and the Auth0 SDK external', () => {
    const code = readFileSync(distFile, 'utf8');
    const imports = [...code.matchAll(/^import .* from "([^"]+)";$/gm)].map((m) => m[1]);

    expect(imports.sort()).toEqual([
      '@auth0/auth0-spa-js',
      'solid-js',
      'solid-js/store',
      'solid-js/web',
    ]);
  });

  it('reports the package name and version as Auth0 telemetry', async () => {
    ctor.mockReturnValue(createFakeClient());
    let auth: Lib.SolidAuthContextType | undefined;
    const Probe = () => {
      auth = lib.useSolidAuth();
      return null;
    };

    render(() => (
      <lib.SolidAuthProvider options={{ domain: 'tenant.auth0.com', clientId: 'client-id' }}>
        <Probe />
      </lib.SolidAuthProvider>
    ));
    await expect.poll(() => auth?.state.isLoading).toBe(false);

    expect(ctor).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ auth0Client: { name: pkg.name, version: pkg.version } }),
    );
  });
});
