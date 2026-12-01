import type {
  ActionContext,
  AppState,
  AuthServiceConfig,
  SolidAuthContextType,
  SolidAuthState,
} from './types';

import { createEffect, createResource, createSignal } from 'solid-js';
import { createStore, reconcile } from 'solid-js/store';
import { isServer } from 'solid-js/web';

import { Auth0Client, ResponseType } from '@auth0/auth0-spa-js';

import { createAccountActions } from './actions/account';
import { createExtraActions } from './actions/extra';
import { createPasskeyActions } from './actions/passkey';
import { createPopupActions } from './actions/popup';
import {
  hasAuthParams,
  loginError,
  logError,
  redirectError,
  stateError,
  withBranding,
} from './utils';

/**
 * Builds the Auth0 client for the provider, or returns the error that
 * prevented it (e.g. missing `options`, or `crypto.subtle` being unavailable
 * on an insecure origin).
 */
const resolveClient = (config: AuthServiceConfig): Auth0Client | Error => {
  if (config.client) {
    if (config.options) {
      logError('the `client` prop takes precedence over `options`; `options` is ignored.');
    }
    return config.client;
  }
  if (!config.options) {
    return new Error('SolidAuthProvider requires either an `options` or a `client` prop.');
  }
  try {
    return new Auth0Client(withBranding(config.options));
  } catch (err) {
    return stateError(err);
  }
};

export const createAuthService = (config: AuthServiceConfig): SolidAuthContextType => {
  const [state, setState] = createStore<SolidAuthState>({
    user: null,
    isAuthenticated: false,
    isLoading: true,
    error: null,
  });

  const resolved = isServer ? undefined : resolveClient(config);
  const initError = resolved instanceof Error ? resolved : undefined;
  const client = resolved instanceof Error ? undefined : resolved;

  /**
   * Pulls the user from the SDK cache into the store so the UI mirrors the
   * underlying session. Rejects if the SDK cannot read the user.
   */
  const loadUser = async (c: Auth0Client) => {
    const user = await c.getUser();
    setState('user', reconcile(user ?? null));
    setState('isAuthenticated', !!user);
    return user;
  };

  /**
   * Like {@link loadUser}, for use after an action has settled: errors are
   * recorded in `state.error`, never thrown.
   */
  const syncUser: ActionContext['syncUser'] = async (c) => {
    try {
      return await loadUser(c);
    } catch (err) {
      setState('error', stateError(err));
      return undefined;
    }
  };

  const requireClient = () => {
    if (!client) {
      throw (
        initError ?? new Error('The Auth0 client is not available during server-side rendering.')
      );
    }
    return client;
  };

  const withClient: ActionContext['withClient'] = async (fn) => fn(requireClient());

  const runAndSync: ActionContext['runAndSync'] = (fn, toError) =>
    withClient(async (c) => {
      try {
        return await fn(c);
      } catch (err) {
        throw toError(err);
      } finally {
        await syncUser(c);
      }
    });

  /**
   * Handles a pending redirect (login or Connected Accounts) or, otherwise,
   * restores an existing session. Rejects with the error stored in
   * `state.error` so the `ready` resource reflects what actually happened.
   * `allowRedirect` is false on a retry: a redirect callback is single-use.
   */
  const initialise = async (allowRedirect: boolean): Promise<true> => {
    if (!client) {
      throw initError ?? new Error('The Auth0 client is not available.');
    }
    const isRedirect = allowRedirect && hasAuthParams() && !config.skipRedirectCallback;
    try {
      if (isRedirect) {
        const result = await client.handleRedirectCallback<AppState>();
        const appState: AppState = { ...result.appState, response_type: result.response_type };
        if (result.response_type === ResponseType.ConnectCode) {
          const { appState: _appState, response_type: _type, ...connectedAccount } = result;
          appState.connectedAccount = connectedAccount;
        }
        const user = await loadUser(client);
        setState({ isLoading: false, error: null });
        config.onRedirectCallback(appState, user);
      } else {
        await client.checkSession();
        await loadUser(client);
        setState({ isLoading: false, error: null });
      }
      return true;
    } catch (err) {
      await syncUser(client);
      const error = (isRedirect ? redirectError : loginError)(err);
      setState({ isLoading: false, error });
      throw error;
    }
  };

  if (initError) {
    logError('failed to initialise the Auth0 client.', initError);
    setState({ isLoading: false, error: initError });
  }

  // The source drives (re-)initialisation. On the server it stays `false`, so
  // the resource never loads there and SSR does not wait on it.
  const [attempt, setAttempt] = createSignal<{ allowRedirect: boolean } | false>(
    isServer ? false : { allowRedirect: true },
  );
  const [ready] = createResource(attempt, ({ allowRedirect }) => initialise(allowRedirect));

  // A failed init leaves `ready` errored for good. If the app later becomes
  // authenticated by other means (popup, passkey, token exchange), re-check the
  // session once so `ready` reports a real outcome instead of a stale failure.
  let retried = false;
  createEffect(() => {
    if (retried || ready.state !== 'errored' || !state.isAuthenticated || !client) return;
    retried = true;
    setAttempt({ allowRedirect: false });
  });

  const context: ActionContext = { setState, syncUser, withClient, runAndSync, requireClient };

  return {
    client: () => client,
    state,
    ready,
    ...createPopupActions(context),
    ...createAccountActions(context),
    ...createExtraActions(context),
    passkey: createPasskeyActions(context),
    get mfa() {
      return requireClient().mfa;
    },
    get myAccount() {
      return requireClient().myAccount;
    },
    get anonymous() {
      return requireClient().anonymous;
    },
  };
};
