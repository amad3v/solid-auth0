import type { SolidAuthContextType } from '../src';
import type * as Auth0Spa from '@auth0/auth0-spa-js';

import { Show, Suspense } from 'solid-js';
import { isServer, renderToString, renderToStringAsync } from 'solid-js/web';

import { describe, expect, it, vi } from 'vitest';

import { RequireAuth, SolidAuthProvider, useEnterpriseConnect, useSolidAuth } from '../src';

/**
 * Runs in the `ssr` Vitest project: Node environment and Solid's server build,
 * as under SolidStart or a custom `renderToString` setup.
 */
const ctor = vi.hoisted(() => vi.fn());

vi.mock('@auth0/auth0-spa-js', async (importOriginal) => {
  const actual = await importOriginal<typeof Auth0Spa>();
  return { ...actual, Auth0Client: ctor };
});

const options = { domain: 'tenant.auth0.com', clientId: 'client-id' };

/** Renders the provider on the server and returns the context a child received. */
const renderOnServer = () => {
  let auth: SolidAuthContextType | undefined;
  const Probe = () => {
    auth = useSolidAuth();
    return <p>probe</p>;
  };
  const html = renderToString(() => (
    <SolidAuthProvider options={options}>
      <Probe />
    </SolidAuthProvider>
  ));
  if (!auth) throw new Error('Probe did not render');
  return { auth, html };
};

describe('server-side rendering', () => {
  it('runs against the server build of Solid', () => {
    expect(isServer).toBe(true);
  });

  it('renders without creating a client and stays loading', () => {
    const { auth, html } = renderOnServer();

    expect(html).toContain('probe');
    expect(ctor).not.toHaveBeenCalled();
    expect(auth.client()).toBeUndefined();
    expect(auth.state).toMatchObject({
      isLoading: true,
      isAuthenticated: false,
      user: null,
      error: null,
    });
  });

  it('rejects actions instead of resolving undefined', async () => {
    const { auth } = renderOnServer();
    const unavailable = /not available during server-side rendering/;

    await expect(auth.login()).rejects.toThrow(unavailable);
    await expect(auth.getToken()).rejects.toThrow(unavailable);
    await expect(auth.logout()).rejects.toThrow(unavailable);
    expect(() => auth.getConfiguration()).toThrow(unavailable);
  });

  it('never loads `ready`, so async rendering does not wait on auth', async () => {
    let auth: SolidAuthContextType | undefined;
    const Content = () => {
      auth = useSolidAuth();
      return (
        <Show when={auth.ready()} fallback={<p>auth pending</p>}>
          <p>auth ready</p>
        </Show>
      );
    };

    const html = await renderToStringAsync(() => (
      <SolidAuthProvider options={options}>
        <Suspense fallback={<p>suspended</p>}>
          <Content />
        </Suspense>
      </SolidAuthProvider>
    ));

    expect(html).toContain('auth pending');
    expect(html).not.toContain('suspended');
    expect(auth?.ready.state).toBe('unresolved');
  });

  it('renders the RequireAuth fallback without redirecting', () => {
    const html = renderToString(() => (
      <SolidAuthProvider options={options}>
        <RequireAuth fallback={<p>checking session</p>}>
          <p>secret</p>
        </RequireAuth>
      </SolidAuthProvider>
    ));

    expect(html).toContain('checking session');
    expect(html).not.toContain('secret');
  });

  it('rejects enterprise domain checks', async () => {
    let connect: ReturnType<typeof useEnterpriseConnect> | undefined;
    const Probe = () => {
      connect = useEnterpriseConnect();
      return null;
    };
    renderToString(() => (
      <SolidAuthProvider options={options}>
        <Probe />
      </SolidAuthProvider>
    ));

    await expect(connect?.isFederatedDomain('acme.com')).rejects.toThrow(
      /not available during server-side rendering/,
    );
  });
});
