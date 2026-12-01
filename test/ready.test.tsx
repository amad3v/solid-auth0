import type { SolidAuthContextType } from '../src';
import type { FakeClient } from './helpers';
import type { Auth0Client } from '@auth0/auth0-spa-js';

import { ErrorBoundary, Show, Suspense } from 'solid-js';

import { cleanup, render, screen } from '@solidjs/testing-library';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { OAuthError, SolidAuthProvider, useSolidAuth } from '../src';

import { createFakeClient, renderAuth, renderReady, setUrl, USER } from './helpers';

beforeEach(() => {
  setUrl('/');
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
});

afterEach(() => {
  cleanup();
  setUrl('/');
});

/** Reads `auth.ready()` under Suspense and an ErrorBoundary with a reset button. */
const renderSuspended = (client: FakeClient) => {
  let auth: SolidAuthContextType | undefined;
  const Content = () => {
    auth = useSolidAuth();
    return (
      <Show when={auth.ready()}>
        <p>{auth.state.isAuthenticated ? 'signed in' : 'anonymous'}</p>
      </Show>
    );
  };
  render(() => (
    <SolidAuthProvider client={client as unknown as Auth0Client}>
      <ErrorBoundary
        fallback={(err: Error, reset) => (
          <button type="button" onClick={reset}>
            failed: {err.message}
          </button>
        )}
      >
        <Suspense fallback={<p>loading</p>}>
          <Content />
        </Suspense>
      </ErrorBoundary>
    </SolidAuthProvider>
  ));
  if (!auth) throw new Error('Content did not render');
  return auth;
};

describe('ready resource', () => {
  it('suspends until initialisation completes', async () => {
    const client = createFakeClient(USER);
    let finish!: () => void;
    client.checkSession.mockReturnValueOnce(
      new Promise<void>((resolve) => {
        finish = resolve;
      }),
    );

    renderSuspended(client);
    expect(screen.getByText('loading')).toBeTruthy();

    finish();
    expect(await screen.findByText('signed in')).toBeTruthy();
  });

  it('throws initialisation errors to the nearest ErrorBoundary', async () => {
    const client = createFakeClient();
    client.checkSession.mockRejectedValueOnce({
      error: 'login_required',
      error_description: 'nope',
    });

    const auth = renderSuspended(client);

    expect(await screen.findByText('failed: nope')).toBeTruthy();
    expect(auth.ready.error).toBeInstanceOf(OAuthError);
    expect(auth.ready.error).toBe(auth.state.error);
  });

  it('errors with the construction failure when there is no client', async () => {
    const { auth } = renderAuth({});
    await vi.waitFor(() => {
      expect(auth.ready.state).toBe('errored');
    });
    expect(auth.ready.error).toBe(auth.state.error);
    expect((auth.ready.error as Error).message).toMatch(
      /requires either an `options` or a `client`/,
    );
  });

  it('resolves after a handled redirect', async () => {
    setUrl('/callback?code=abc&state=xyz');
    const { auth } = await renderReady(createFakeClient());
    await vi.waitFor(() => {
      expect(auth.ready()).toBe(true);
    });
  });
});

describe('init retry', () => {
  it('re-checks the session once the app becomes authenticated after a failed init', async () => {
    const client = createFakeClient();
    client.checkSession.mockRejectedValueOnce({ error: 'login_required' });
    const auth = renderSuspended(client);
    const retry = await screen.findByText(/failed:/);

    client.loginWithPopup.mockImplementationOnce(() => {
      client.setUser(USER);
      return Promise.resolve();
    });
    await auth.loginWithPopup();

    await vi.waitFor(() => {
      expect(auth.ready.state).toBe('ready');
    });
    expect(client.checkSession).toHaveBeenCalledTimes(2);
    expect(auth.state.error).toBeNull();

    retry.click();
    expect(await screen.findByText('signed in')).toBeTruthy();
  });

  it('does not replay a redirect callback on retry', async () => {
    setUrl('/callback?code=abc&state=xyz');
    const client = createFakeClient();
    client.handleRedirectCallback.mockRejectedValueOnce({ error: 'invalid_grant' });
    const { auth } = await renderReady(client);
    expect(auth.ready.state).toBe('errored');

    client.setUser(USER);
    await auth.getToken();

    await vi.waitFor(() => {
      expect(auth.ready.state).toBe('ready');
    });
    expect(client.handleRedirectCallback).toHaveBeenCalledOnce();
    expect(client.checkSession).toHaveBeenCalledOnce();
  });

  it('retries only once and keeps reporting a failed re-check', async () => {
    const client = createFakeClient();
    client.checkSession.mockRejectedValue({
      error: 'login_required',
      error_description: 'still bad',
    });
    const { auth } = await renderReady(client);

    client.setUser(USER);
    await auth.getToken();
    await vi.waitFor(() => {
      expect(client.checkSession).toHaveBeenCalledTimes(2);
    });
    await vi.waitFor(() => {
      expect(auth.ready.state).toBe('errored');
    });

    await auth.logout({ openUrl: false });
    client.setUser(USER);
    await auth.getToken();

    expect(auth.state.isAuthenticated).toBe(true);
    expect(client.checkSession).toHaveBeenCalledTimes(2);
    expect(auth.state.error?.message).toBe('still bad');
  });

  it('does not retry after a successful init', async () => {
    const client = createFakeClient();
    const { auth } = await renderReady(client);

    client.setUser(USER);
    await auth.getToken();

    expect(auth.state.isAuthenticated).toBe(true);
    expect(client.checkSession).toHaveBeenCalledOnce();
  });
});
