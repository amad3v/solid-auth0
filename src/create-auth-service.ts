import type {
  ActionContext,
  AppState,
  AuthServiceConfig,
  SolidAuthContextType,
  SolidAuthState,
} from './types';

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
   * underlying session. Errors are recorded in `state.error`, never thrown.
   */
  const syncUser: ActionContext['syncUser'] = async (c) => {
    try {
      const user = await c.getUser();
      setState('user', reconcile(user ?? null));
      setState('isAuthenticated', !!user);
      return user;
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
   * restores an existing session.
   */
  const initialise = async (c: Auth0Client) => {
    const isRedirect = hasAuthParams() && !config.skipRedirectCallback;
    try {
      if (isRedirect) {
        const result = await c.handleRedirectCallback<AppState>();
        const appState: AppState = { ...result.appState, response_type: result.response_type };
        if (result.response_type === ResponseType.ConnectCode) {
          const { appState: _appState, response_type: _type, ...connectedAccount } = result;
          appState.connectedAccount = connectedAccount;
        }
        const user = await syncUser(c);
        setState('isLoading', false);
        config.onRedirectCallback(appState, user);
      } else {
        await c.checkSession();
        await syncUser(c);
        setState('isLoading', false);
      }
    } catch (err) {
      await syncUser(c);
      setState({ isLoading: false, error: (isRedirect ? redirectError : loginError)(err) });
    }
  };

  if (client) {
    void initialise(client);
  } else if (initError) {
    logError('failed to initialise the Auth0 client.', initError);
    setState({ isLoading: false, error: initError });
  }

  const context: ActionContext = { setState, syncUser, withClient, runAndSync, requireClient };

  return {
    client: () => client,
    state,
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
