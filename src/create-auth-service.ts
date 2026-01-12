import type {
  ActionContext,
  SolidAuthContextType,
  SolidAuthProviderProps,
  SolidAuthState,
} from './types';
import type { Auth0Client } from '@auth0/auth0-spa-js';

import { createResource } from 'solid-js';
import { createStore } from 'solid-js/store';

import { createAuth0Client } from '@auth0/auth0-spa-js';

import { createAccountActions } from './actions/account';
import { createExtraActions } from './actions/extra';
import { createPopupActions } from './actions/popup';
import { hasAuthParams, redirectError, stateError, withBranding } from './utils';

export const createAuthService = (
  props: Required<SolidAuthProviderProps>,
): SolidAuthContextType => {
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

  // Resource Initialisation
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

  const withClient = async <T>(fn: (client: Auth0Client) => Promise<T>) => {
    const client = authResource();
    if (!client) return;
    return await fn(client);
  };

  const context: ActionContext = {
    setState,
    syncState,
    withClient,
  };

  // Compose and Return
  return {
    client: authResource,
    state,
    ...createPopupActions(context),
    ...createAccountActions(context),
    ...createExtraActions(context, props),
  };
};
