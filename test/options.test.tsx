import type * as Auth0Spa from '@auth0/auth0-spa-js';
import type { Auth0Client, Auth0ClientOptions } from '@auth0/auth0-spa-js';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { createFakeClient, renderAuth, setUrl, USER } from './helpers';

/**
 * Covers the `options` path, where the provider constructs the Auth0 client
 * itself. The SDK constructor is replaced so no network or crypto is needed.
 */
const ctor = vi.hoisted(() => vi.fn<(options: Auth0ClientOptions) => unknown>());

vi.mock('@auth0/auth0-spa-js', async (importOriginal) => {
  const actual = await importOriginal<typeof Auth0Spa>();
  // A mock called with `new` returns whatever its implementation returns.
  return { ...actual, Auth0Client: ctor };
});

beforeEach(() => {
  setUrl('/');
  ctor.mockReset();
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
});

describe('options prop', () => {
  it('constructs the client once with branded options', async () => {
    ctor.mockReturnValue({
      checkSession: vi.fn(() => Promise.resolve()),
      getUser: vi.fn(() => Promise.resolve(undefined)),
    });

    const { auth } = renderAuth({ options: { domain: 'tenant.auth0.com', clientId: 'cid' } });
    await vi.waitFor(() => {
      expect(auth.state.isLoading).toBe(false);
    });

    expect(ctor).toHaveBeenCalledOnce();
    expect(ctor.mock.lastCall?.[0]).toMatchObject({
      domain: 'tenant.auth0.com',
      clientId: 'cid',
      auth0Client: { name: 'solid-auth0' },
    });
  });

  it('reports a client construction failure instead of crashing the app', async () => {
    ctor.mockImplementation(function () {
      throw new Error('auth0-spa-js must run on a secure origin');
    });

    const { auth } = renderAuth({ options: { domain: 'd', clientId: 'c' } });

    expect(auth.state.isLoading).toBe(false);
    expect(auth.state.error?.message).toMatch(/secure origin/);
    await expect(auth.getToken()).rejects.toThrow(/secure origin/);
  });
});

describe('client and options together', () => {
  it('uses the client, ignores options and warns about it', async () => {
    const client = createFakeClient(USER);

    const { auth } = renderAuth({
      client: client as unknown as Auth0Client,
      options: { domain: 'tenant.auth0.com', clientId: 'cid' },
    });
    await vi.waitFor(() => {
      expect(auth.state.isLoading).toBe(false);
    });

    expect(ctor).not.toHaveBeenCalled();
    expect(auth.client()).toBe(client);
    expect(auth.state.user).toEqual(USER);
    expect(console.error).toHaveBeenCalledWith(
      expect.stringMatching(/`client` prop takes precedence over `options`/),
    );
  });
});
