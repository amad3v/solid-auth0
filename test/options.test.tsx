import { beforeEach, describe, expect, it, vi } from 'vitest';

import { renderAuth, setUrl } from './helpers';

/**
 * Covers the `options` path, where the provider constructs the Auth0 client
 * itself. The SDK constructor is replaced so no network or crypto is needed.
 */
const ctor = vi.hoisted(() => vi.fn());

vi.mock('@auth0/auth0-spa-js', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@auth0/auth0-spa-js')>();
  class Auth0Client {
    constructor(options: unknown) {
      return ctor(options) as Auth0Client;
    }
  }
  return { ...actual, Auth0Client };
});

beforeEach(() => {
  setUrl('/');
  ctor.mockReset();
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
});

describe('options prop', () => {
  it('constructs the client once with branded options', async () => {
    ctor.mockReturnValue({
      checkSession: vi.fn(async () => undefined),
      getUser: vi.fn(async () => undefined),
    });

    const { auth } = renderAuth({ options: { domain: 'tenant.auth0.com', clientId: 'cid' } });
    await vi.waitFor(() => expect(auth.state.isLoading).toBe(false));

    expect(ctor).toHaveBeenCalledOnce();
    expect(ctor.mock.calls[0][0]).toMatchObject({
      domain: 'tenant.auth0.com',
      clientId: 'cid',
      auth0Client: { name: 'solid-auth0' },
    });
  });

  it('reports a client construction failure instead of crashing the app', async () => {
    ctor.mockImplementation(() => {
      throw new Error('auth0-spa-js must run on a secure origin');
    });

    const { auth } = renderAuth({ options: { domain: 'd', clientId: 'c' } });

    expect(auth.state.isLoading).toBe(false);
    expect(auth.state.error?.message).toMatch(/secure origin/);
    await expect(auth.getToken()).rejects.toThrow(/secure origin/);
  });
});
