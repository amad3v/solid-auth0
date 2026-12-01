import type { SolidAuthContextType } from '../src';
import type { Auth0Client } from '@auth0/auth0-spa-js';

import { render } from '@solidjs/testing-library';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { GenericError, OAuthError, useSolidAuth } from '../src';

import { createFakeClient, renderAuth, renderReady, setUrl, USER } from './helpers';

beforeEach(() => {
  setUrl('/');
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
});

afterEach(() => {
  setUrl('/');
});

describe('useSolidAuth', () => {
  it('throws outside of a provider', () => {
    const Orphan = () => {
      useSolidAuth();
      return null;
    };
    expect(() => render(() => <Orphan />)).toThrow(/within a SolidAuthProvider/);
  });
});

describe('initialisation', () => {
  it('starts loading, then restores an existing session', async () => {
    const client = createFakeClient(USER);
    const { auth } = renderAuth({ client: client as unknown as Auth0Client });

    expect(auth.state.isLoading).toBe(true);
    await vi.waitFor(() => {
      expect(auth.state.isLoading).toBe(false);
    });

    expect(client.checkSession).toHaveBeenCalledOnce();
    expect(client.handleRedirectCallback).not.toHaveBeenCalled();
    expect(auth.state).toMatchObject({ isAuthenticated: true, user: USER, error: null });
    expect(auth.client()).toBe(client);
  });

  it('reports an anonymous visitor as unauthenticated', async () => {
    const { auth } = await renderReady(createFakeClient());
    expect(auth.state).toMatchObject({ isAuthenticated: false, user: null, error: null });
  });

  it('surfaces session-check failures and stops loading', async () => {
    const client = createFakeClient();
    client.checkSession.mockRejectedValueOnce({ error: 'invalid_grant', error_description: 'bad' });

    const { auth } = await renderReady(client);

    expect(auth.state.error).toBeInstanceOf(OAuthError);
    expect(auth.state.error?.message).toBe('bad');
    expect(auth.state.isAuthenticated).toBe(false);
  });

  it.each([
    ['a session check', '/'],
    ['a login redirect', '/?code=abc&state=xyz'],
  ])('fails init when the user cannot be read after %s', async (_label, url) => {
    setUrl(url);
    const client = createFakeClient(USER);
    client.getUser.mockRejectedValue(new Error('cache unreadable'));
    const onRedirectCallback = vi.fn();

    const { auth } = await renderReady(client, { onRedirectCallback });

    expect(auth.state.error?.message).toBe('cache unreadable');
    expect(auth.state.isAuthenticated).toBe(false);
    expect(auth.ready.state).toBe('errored');
    expect(onRedirectCallback).not.toHaveBeenCalled();
  });

  it('handles a login redirect and passes appState and user to onRedirectCallback', async () => {
    setUrl('/callback?code=abc&state=xyz');
    const client = createFakeClient();
    client.handleRedirectCallback.mockImplementationOnce(() => {
      client.setUser(USER);
      return Promise.resolve({
        response_type: 'code',
        appState: { returnTo: '/profile', theme: 'dark' },
      });
    });
    const onRedirectCallback = vi.fn();

    const { auth } = await renderReady(client, { onRedirectCallback });

    expect(client.checkSession).not.toHaveBeenCalled();
    expect(onRedirectCallback).toHaveBeenCalledWith(
      { returnTo: '/profile', theme: 'dark', response_type: 'code' },
      USER,
    );
    expect(auth.state).toMatchObject({ isAuthenticated: true, user: USER, error: null });
  });

  it('cleans the URL with the default onRedirectCallback', async () => {
    setUrl('/callback?code=abc&state=xyz');
    const client = createFakeClient();
    client.handleRedirectCallback.mockResolvedValueOnce({
      response_type: 'code',
      appState: { returnTo: '/home' },
    });

    await renderReady(client);

    expect(window.location.pathname + window.location.search).toBe('/home');
  });

  it('exposes the connected account after a connect_code redirect', async () => {
    setUrl('/?connect_code=abc&state=xyz');
    const client = createFakeClient(USER);
    const account = { id: 'acc', connection: 'google-oauth2', access_type: 'offline' };
    client.handleRedirectCallback.mockResolvedValueOnce({
      response_type: 'connect_code',
      appState: { returnTo: '/settings' },
      ...account,
    });
    const onRedirectCallback = vi.fn();

    await renderReady(client, { onRedirectCallback });

    expect(onRedirectCallback).toHaveBeenCalledWith(
      { returnTo: '/settings', response_type: 'connect_code', connectedAccount: account },
      USER,
    );
  });

  it('records redirect errors (e.g. ?error=access_denied) without calling onRedirectCallback', async () => {
    setUrl('/?error=access_denied&error_description=denied&state=xyz');
    const client = createFakeClient();
    client.handleRedirectCallback.mockRejectedValueOnce({
      error: 'access_denied',
      error_description: 'denied',
    });
    const onRedirectCallback = vi.fn();

    const { auth } = await renderReady(client, { onRedirectCallback });

    expect(onRedirectCallback).not.toHaveBeenCalled();
    expect(auth.state.error).toMatchObject({ error: 'access_denied', message: 'denied' });
  });

  it('ignores auth params when skipRedirectCallback is set', async () => {
    setUrl('/?code=abc&state=xyz');
    const client = createFakeClient();

    await renderReady(client, { skipRedirectCallback: true });

    expect(client.handleRedirectCallback).not.toHaveBeenCalled();
    expect(client.checkSession).toHaveBeenCalledOnce();
  });

  it('fails gracefully when neither options nor client are given', async () => {
    const { auth } = renderAuth({});

    expect(auth.state.isLoading).toBe(false);
    expect(auth.state.error?.message).toMatch(/requires either an `options` or a `client`/);
    expect(auth.client()).toBeUndefined();
    await expect(auth.login()).rejects.toBe(auth.state.error);
    expect(() => auth.mfa).toThrow(/requires either an `options` or a `client`/);
  });
});

describe('actions', () => {
  it('login forwards options to loginWithRedirect', async () => {
    const client = createFakeClient();
    const { auth } = await renderReady(client);

    await auth.login({ appState: { returnTo: '/x' } });

    expect(client.loginWithRedirect).toHaveBeenCalledWith({ appState: { returnTo: '/x' } });
  });

  it('login works immediately, before initialisation finishes', async () => {
    const client = createFakeClient();
    client.checkSession.mockReturnValueOnce(new Promise(() => undefined));
    const { auth } = renderAuth({ client: client as unknown as Auth0Client });

    await auth.login();

    expect(auth.state.isLoading).toBe(true);
    expect(client.loginWithRedirect).toHaveBeenCalledOnce();
  });

  describe('loginWithPopup', () => {
    it('updates state, toggling isLoading', async () => {
      const client = createFakeClient();
      const { auth } = await renderReady(client);
      let release!: () => void;
      client.loginWithPopup.mockImplementationOnce(
        () =>
          new Promise<void>((resolve) => {
            release = () => {
              client.setUser(USER);
              resolve();
            };
          }),
      );

      const pending = auth.loginWithPopup({ authorizationParams: { scope: 'openid' } });
      expect(auth.state.isLoading).toBe(true);
      release();
      await pending;

      expect(client.loginWithPopup).toHaveBeenCalledWith(
        { authorizationParams: { scope: 'openid' } },
        undefined,
      );
      expect(auth.state).toMatchObject({ isLoading: false, isAuthenticated: true, user: USER });
    });

    it('stores and rethrows the normalised error', async () => {
      const client = createFakeClient();
      const { auth } = await renderReady(client);
      client.loginWithPopup.mockRejectedValueOnce({ error: 'popup_closed' });

      await expect(auth.loginWithPopup()).rejects.toBeInstanceOf(OAuthError);
      expect(auth.state).toMatchObject({ isLoading: false, isAuthenticated: false });
      expect(auth.state.error).toMatchObject({ error: 'popup_closed' });
    });

    it('clears a previous error on success', async () => {
      const client = createFakeClient();
      const { auth } = await renderReady(client);
      client.loginWithPopup.mockRejectedValueOnce(new Error('first'));
      await expect(auth.loginWithPopup()).rejects.toThrow('first');

      await auth.loginWithPopup();

      expect(auth.state.error).toBeNull();
    });
  });

  describe('logout', () => {
    it('does not touch state when the SDK navigates away', async () => {
      const client = createFakeClient(USER);
      const { auth } = await renderReady(client);

      await auth.logout({ logoutParams: { returnTo: 'https://app' } });

      expect(client.logout).toHaveBeenCalledWith({ logoutParams: { returnTo: 'https://app' } });
      expect(auth.state.isAuthenticated).toBe(true);
    });

    it.each([
      ['openUrl: false', false as const],
      ['custom openUrl', vi.fn()],
    ])('clears state for %s', async (_label, openUrl) => {
      const client = createFakeClient(USER);
      const { auth } = await renderReady(client);

      await auth.logout({ openUrl });

      expect(auth.state).toMatchObject({ isAuthenticated: false, user: null });
    });
  });

  describe('getToken', () => {
    it('returns the token and syncs a newly available user', async () => {
      const client = createFakeClient();
      const { auth } = await renderReady(client);
      client.getTokenSilently.mockImplementationOnce(() => {
        client.setUser(USER);
        return Promise.resolve('fresh');
      });

      await expect(auth.getToken({ authorizationParams: { audience: 'api' } })).resolves.toBe(
        'fresh',
      );
      expect(auth.state.user).toEqual(USER);
    });

    it('supports detailedResponse', async () => {
      const client = createFakeClient(USER);
      const { auth } = await renderReady(client);
      client.getTokenSilently.mockResolvedValueOnce({ access_token: 'a', expires_in: 60 });

      const res = await auth.getToken({ detailedResponse: true });

      expect(res?.access_token).toBe('a');
    });

    it('normalises errors and syncs the (expired) session', async () => {
      const client = createFakeClient(USER);
      const { auth } = await renderReady(client);
      client.getTokenSilently.mockImplementationOnce(() => {
        client.setUser(undefined);
        return Promise.reject(new GenericError('login_required', 'Login required'));
      });

      await expect(auth.getToken()).rejects.toMatchObject({ error: 'login_required' });
      expect(auth.state.isAuthenticated).toBe(false);
    });
  });

  describe('getTokenWithPopup', () => {
    it('returns the token', async () => {
      const client = createFakeClient(USER);
      const { auth } = await renderReady(client);

      await expect(auth.getTokenWithPopup()).resolves.toBe('popup-token');
    });

    it('stores and rethrows errors', async () => {
      const client = createFakeClient(USER);
      const { auth } = await renderReady(client);
      client.getTokenWithPopup.mockRejectedValueOnce({ error: 'timeout' });

      await expect(auth.getTokenWithPopup()).rejects.toMatchObject({ error: 'timeout' });
      expect(auth.state.error).toMatchObject({ error: 'timeout' });
    });
  });

  it('handleRedirectCallback processes a URL and syncs the user', async () => {
    const client = createFakeClient();
    const { auth } = await renderReady(client);
    client.handleRedirectCallback.mockImplementationOnce(() => {
      client.setUser(USER);
      return Promise.resolve({ response_type: 'code', appState: { a: 1 } });
    });

    const result = await auth.handleRedirectCallback('https://app/?code=1&state=2');

    expect(client.handleRedirectCallback).toHaveBeenLastCalledWith('https://app/?code=1&state=2');
    expect(result.appState).toEqual({ a: 1 });
    expect(auth.state.isAuthenticated).toBe(true);
  });

  it('revokeRefreshToken re-syncs even when revocation clears the session', async () => {
    const client = createFakeClient(USER);
    const { auth } = await renderReady(client);
    client.revokeRefreshToken.mockImplementationOnce(() => {
      client.setUser(undefined);
      return Promise.resolve();
    });

    await auth.revokeRefreshToken({ audience: 'api' });

    expect(client.revokeRefreshToken).toHaveBeenCalledWith({ audience: 'api' });
    expect(auth.state.isAuthenticated).toBe(false);
  });

  it('loginWithCustomTokenExchange establishes a session', async () => {
    const client = createFakeClient();
    const { auth } = await renderReady(client);
    client.loginWithCustomTokenExchange.mockImplementationOnce(() => {
      client.setUser(USER);
      return Promise.resolve({ access_token: 'cte' });
    });
    const opts = { subject_token: 't', subject_token_type: 'urn:x' };

    await expect(auth.loginWithCustomTokenExchange(opts)).resolves.toEqual({
      access_token: 'cte',
    });
    expect(auth.state.user).toEqual(USER);
  });

  it('customTokenExchange leaves the session untouched', async () => {
    const client = createFakeClient();
    const { auth } = await renderReady(client);
    client.getUser.mockClear();

    await auth.customTokenExchange({ subject_token: 't', subject_token_type: 'urn:x' });

    expect(client.customTokenExchange).toHaveBeenCalledOnce();
    expect(client.getUser).not.toHaveBeenCalled();
  });

  it('forwards pass-through APIs to the client', async () => {
    const client = createFakeClient(USER);
    const { auth } = await renderReady(client);
    const proof = { url: 'https://api', method: 'GET', accessToken: 'a' };

    await expect(auth.getIdTokenClaims()).resolves.toMatchObject({ __raw: 'id-token' });
    await auth.connectAccountWithRedirect({ connection: 'google-oauth2' });
    await expect(auth.getDpopNonce('api')).resolves.toBe('nonce');
    await auth.setDpopNonce('n', 'api');
    await expect(auth.generateDpopProof(proof)).resolves.toBe('proof');
    auth.createFetcher({ baseUrl: 'https://api' });

    expect(client.connectAccountWithRedirect).toHaveBeenCalledWith({ connection: 'google-oauth2' });
    expect(client.setDpopNonce).toHaveBeenCalledWith('n', 'api');
    expect(client.generateDpopProof).toHaveBeenCalledWith(proof);
    expect(client.createFetcher).toHaveBeenCalledWith({ baseUrl: 'https://api' });
    expect(auth.getConfiguration()).toEqual({ domain: 'tenant.auth0.com', clientId: 'client-id' });
    expect(auth.mfa).toBe(client.mfa);
    expect(auth.myAccount).toBe(client.myAccount);
    expect(auth.anonymous).toBe(client.anonymous);
  });

  describe('passkey', () => {
    const email = { email: 'a@b.c' };
    const tokenOptions = { authSession: 's', credential: {} as PublicKeyCredential };
    type Passkey = SolidAuthContextType['passkey'];

    // Every method that issues tokens establishes a session, so the store must follow.
    it.each([
      ['signup', (p: Passkey) => p.signup(email), email],
      ['login', (p: Passkey) => p.login(), undefined],
      ['continueSignup', (p: Passkey) => p.continueSignup(email), email],
      ['getTokenWithPasskey', (p: Passkey) => p.getTokenWithPasskey(tokenOptions), tokenOptions],
    ] as const)('syncs the user after %s', async (method, call, expectedArg) => {
      const client = createFakeClient();
      const { auth } = await renderReady(client);
      client.passkey[method].mockImplementationOnce(() => {
        client.setUser(USER);
        return Promise.resolve({ access_token: 'pk' });
      });

      await expect(call(auth.passkey)).resolves.toEqual({ access_token: 'pk' });

      expect(client.passkey[method]).toHaveBeenCalledExactlyOnceWith(expectedArg);
      expect(auth.state).toMatchObject({ isAuthenticated: true, user: USER });
    });

    it('normalises passkey errors', async () => {
      const client = createFakeClient();
      const { auth } = await renderReady(client);
      client.passkey.signup.mockRejectedValueOnce({ error: 'invalid_request' });

      await expect(auth.passkey.signup({ email: 'a@b.c' })).rejects.toBeInstanceOf(OAuthError);
    });

    it('passes challenges through', async () => {
      const client = createFakeClient();
      const { auth } = await renderReady(client);

      await expect(auth.passkey.getLoginChallenge()).resolves.toEqual({ challenge: 'login' });
      await expect(auth.passkey.getSignupChallenge({ email: 'a@b.c' })).resolves.toEqual({
        challenge: 'signup',
      });
    });
  });
});
