import type { Auth0Client } from '@auth0/auth0-spa-js';
import type { SolidAuthProviderProps, SolidAuthState } from '../types';

import { createResource } from 'solid-js';
import { createStore } from 'solid-js/store';

import { createAuth0Client } from '@auth0/auth0-spa-js';

import { hasAuthParams, redirectError, stateError, withBranding } from '../utils';

export const createCoreAuth = (props: Required<SolidAuthProviderProps>) => {
  const [state, setState] = createStore<SolidAuthState>({
    user: null,
    isAuthenticated: false,
    isLoading: true,
    error: null,
  });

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

  return { state, setState, authResource, syncState };
};
