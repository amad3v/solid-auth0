import type {
  Auth0Client,
  GetTokenSilentlyOptions,
  GetTokenWithPopupOptions,
  LogoutOptions,
  PopupConfigOptions,
  PopupLoginOptions,
} from '@auth0/auth0-spa-js';
import type { RedirectLoginOptions, SolidAuthProviderProps, SolidAuthState } from './types';

import { createResource } from 'solid-js';
import { createStore } from 'solid-js/store';

import { createAuth0Client } from '@auth0/auth0-spa-js';

import {
  hasAuthParams,
  loginError,
  redirectError,
  stateError,
  tokenError,
  withBranding,
} from './utils';

export const createAuthService = (props: Required<SolidAuthProviderProps>) => {
  const [state, setState] = createStore<SolidAuthState>({
    user: null,
    isAuthenticated: false,
    isLoading: true,
    error: null,
  });

  /**
   * Synchronises the store with the current state of Auth0.
   * It is the core "Reconciliation" function. It performs an atomic
   *  pull from the SDK's internal cache to ensure the UI remains
   * a faithful mirror of the underlying authentication session.
   *
   * @param {Auth0Client} client - The vanilla Auth0 SPA SDK instance.
   * @returns {Promise<void>} Resolves once the Solid Store has been updated.
   * @example
   * ```ts
   * // Used after a popup login to update the UI
   * await client.loginWithPopup();
   * await syncState(client);
   * ```
   * @internal
   */
  const syncState = async (client: Auth0Client) => {
    try {
      const [isAuthenticated, user] = await Promise.all([
        client.isAuthenticated(),
        client.getUser(),
      ]);
      setState({ isAuthenticated, user: user ?? null, isLoading: false });
    } catch (err) {
      setState('error', stateError(err as Error));
    }
  };

  const [authResource] = createResource(async () => {
    const client = await createAuth0Client(withBranding(props.options));
    if (hasAuthParams() && !props.skipRedirectCallback) {
      try {
        const result = await client.handleRedirectCallback();
        props.onRedirectCallback(result.appState);
      } catch (err) {
        setState('error', redirectError(err));
      }
    }
    await syncState(client);
    return client;
  });

  const withClient = async <T>(fn: (client: Auth0Client) => Promise<T>): Promise<T | undefined> => {
    const client = authResource();
    if (!client) return;
    return await fn(client);
  };

  const login = (opts?: RedirectLoginOptions) =>
    withClient(async (c) => await c.loginWithRedirect(opts));

  const logout = (opts?: LogoutOptions) =>
    withClient(async (c) => {
      await c.logout(opts);
      if (opts?.openUrl === false) {
        await syncState(c);
      }
    });

  const getToken = (opts?: GetTokenSilentlyOptions) =>
    withClient(async (c) => {
      try {
        return await c.getTokenSilently(opts);
      } catch (e) {
        await syncState(c);
        throw tokenError(e);
      }
    });

  const loginWithPopup = (options?: PopupLoginOptions, config?: PopupConfigOptions) =>
    withClient(async (c) => {
      try {
        await c.loginWithPopup(options, config);
        // Once the popup closes successfully,
        // sync the state to the store.
        await syncState(c);
      } catch (err) {
        setState('error', err as Error);
        throw loginError(err); // re-throw so the caller can handle specific UI errors
      }
    });

  const getTokenWithPopup = (options?: GetTokenWithPopupOptions, config?: PopupConfigOptions) =>
    withClient(async (c) => {
      try {
        const token = await c.getTokenWithPopup(options, config);
        await syncState(c); // Sync in case the token fetch updated the user object
        return token;
      } catch (err) {
        setState('error', err as Error);
        throw tokenError(err);
      }
    });

  return {
    client: authResource,
    state,
    login,
    logout,
    getToken,
    loginWithPopup,
    getTokenWithPopup,
  };
};
