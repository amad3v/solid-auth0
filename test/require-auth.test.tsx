import type { RequireAuthProps, SolidAuthContextType } from '../src';
import type { FakeClient } from './helpers';
import type { Auth0Client } from '@auth0/auth0-spa-js';

import { cleanup, render, screen } from '@solidjs/testing-library';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { RequireAuth, SolidAuthProvider, useSolidAuth, withAuthenticationRequired } from '../src';

import { createFakeClient, setUrl, USER } from './helpers';

beforeEach(() => {
  setUrl('/');
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
});

afterEach(() => {
  cleanup();
  setUrl('/');
});

const renderGuard = (client: FakeClient, props: Omit<RequireAuthProps, 'children'> = {}) => {
  let auth: SolidAuthContextType | undefined;
  const Probe = () => {
    auth = useSolidAuth();
    return null;
  };
  render(() => (
    <SolidAuthProvider client={client as unknown as Auth0Client}>
      <Probe />
      <RequireAuth fallback={<p>redirecting</p>} {...props}>
        <p>secret</p>
      </RequireAuth>
    </SolidAuthProvider>
  ));
  if (!auth) throw new Error('Probe did not render');
  return auth;
};

describe('RequireAuth', () => {
  it('shows the fallback and does not redirect while loading', async () => {
    const client = createFakeClient();
    client.checkSession.mockReturnValueOnce(new Promise(() => undefined));

    renderGuard(client);
    await Promise.resolve();

    expect(screen.getByText('redirecting')).toBeTruthy();
    expect(client.loginWithRedirect).not.toHaveBeenCalled();
  });

  it('renders the children for an authenticated user', async () => {
    const client = createFakeClient(USER);
    renderGuard(client);

    expect(await screen.findByText('secret')).toBeTruthy();
    expect(client.loginWithRedirect).not.toHaveBeenCalled();
  });

  it('redirects an anonymous visitor back to the current path', async () => {
    setUrl('/orders?page=2');
    const client = createFakeClient();
    renderGuard(client);

    await vi.waitFor(() => {
      expect(client.loginWithRedirect).toHaveBeenCalledOnce();
    });
    expect(client.loginWithRedirect).toHaveBeenCalledWith({
      appState: { returnTo: '/orders?page=2' },
    });
    expect(screen.getByText('redirecting')).toBeTruthy();
    expect(screen.queryByText('secret')).toBeNull();
  });

  it('collapses leading slashes in the default returnTo', async () => {
    // An absolute URL: jsdom rejects `//evil.com` as a cross-origin relative URL.
    setUrl(`${window.location.origin}//evil.com/path`);
    const client = createFakeClient();
    renderGuard(client);

    await vi.waitFor(() => {
      expect(client.loginWithRedirect).toHaveBeenCalledWith({
        appState: { returnTo: '/evil.com/path' },
      });
    });
  });

  it('merges loginOptions and calls onBeforeAuthentication first', async () => {
    const client = createFakeClient();
    const calls: string[] = [];
    const onBeforeAuthentication = vi.fn(() => {
      calls.push('before');
      return Promise.resolve();
    });
    client.loginWithRedirect.mockImplementationOnce(() => {
      calls.push('login');
      return Promise.resolve();
    });

    renderGuard(client, {
      returnTo: () => '/from-fn',
      onBeforeAuthentication,
      loginOptions: {
        appState: { theme: 'dark', returnTo: 'ignored' },
        authorizationParams: { screen_hint: 'signup' },
      },
    });

    await vi.waitFor(() => {
      expect(client.loginWithRedirect).toHaveBeenCalledOnce();
    });
    expect(calls).toEqual(['before', 'login']);
    expect(client.loginWithRedirect).toHaveBeenCalledWith({
      appState: { theme: 'dark', returnTo: '/from-fn' },
      authorizationParams: { screen_hint: 'signup' },
    });
  });

  it('redirects when the session ends without a page navigation', async () => {
    const client = createFakeClient(USER);
    const auth = renderGuard(client, { returnTo: '/after' });
    await screen.findByText('secret');

    await auth.logout({ openUrl: false });

    await vi.waitFor(() => {
      expect(client.loginWithRedirect).toHaveBeenCalledWith({ appState: { returnTo: '/after' } });
    });
    expect(screen.queryByText('secret')).toBeNull();
  });

  it('logs instead of leaking an unhandled rejection when login fails', async () => {
    const client = createFakeClient();
    client.loginWithRedirect.mockRejectedValueOnce(new Error('blocked'));

    renderGuard(client);

    await vi.waitFor(() => {
      expect(console.error).toHaveBeenCalledWith(
        expect.stringContaining('RequireAuth: failed to redirect'),
        expect.objectContaining({ message: 'blocked' }),
      );
    });
  });
});

describe('withAuthenticationRequired', () => {
  const Profile = (props: { name: string }) => <p>profile of {props.name}</p>;

  const renderWrapped = (client: FakeClient) => {
    const Protected = withAuthenticationRequired(Profile, {
      returnTo: '/profile',
      onRedirecting: () => <p>please wait</p>,
    });
    render(() => (
      <SolidAuthProvider client={client as unknown as Auth0Client}>
        <Protected name="Ada" />
      </SolidAuthProvider>
    ));
  };

  it('renders the wrapped component with its props when authenticated', async () => {
    renderWrapped(createFakeClient(USER));
    expect(await screen.findByText('profile of Ada')).toBeTruthy();
  });

  it('renders onRedirecting and redirects when anonymous', async () => {
    const client = createFakeClient();
    renderWrapped(client);

    await vi.waitFor(() => {
      expect(client.loginWithRedirect).toHaveBeenCalledWith({ appState: { returnTo: '/profile' } });
    });
    expect(screen.getByText('please wait')).toBeTruthy();
  });
});
