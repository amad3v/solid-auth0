import type { SolidAuthContextType, SolidAuthProviderProps } from './types';
import type { User } from '@auth0/auth0-spa-js';

import {
  createComponent,
  createContext,
  mergeProps,
  untrack,
  useContext,
  type Component,
} from 'solid-js';

import { createAuthService } from './create-auth-service';
import { defaultOnRedirectCallback } from './utils';

const SolidAuthContext = createContext<SolidAuthContextType>();

/**
 * The primary provider component for `solid-auth0`.
 * This component initialises the Auth0 SDK and manages the reactive authentication state.
 * Wrap your root application component with this to enable authentication features.
 *
 * @param props - Configuration options for the Auth0 client and provider behavior.
 * @example
 * ```tsx
 * import { SolidAuthProvider } from 'solid-auth0';
 *
 * <SolidAuthProvider
 *   options={{ domain: '...', clientId: '...' }}
 *   onRedirectCallback={(appState) => navigate(appState.returnTo || '/')}
 * >
 *   <App />
 * </SolidAuthProvider>;
 * ```
 */
export const SolidAuthProvider: Component<SolidAuthProviderProps> = (_props) => {
  const props = mergeProps(
    {
      onRedirectCallback: defaultOnRedirectCallback,
      skipRedirectCallback: false,
    },
    _props,
  );

  // The client is created once; configuration is read a single time on mount.
  const auth = createAuthService(
    untrack(() => ({
      options: props.options,
      client: props.client,
      skipRedirectCallback: props.skipRedirectCallback,
      onRedirectCallback: props.onRedirectCallback,
    })),
  );

  // Equivalent to `<SolidAuthContext.Provider value={auth}>{props.children}</…>`; written
  // without JSX so the library needs no Solid compile step and is renderer-agnostic.
  return createComponent(SolidAuthContext.Provider, {
    value: auth,
    get children() {
      return props.children;
    },
  });
};

/**
 * A hook to access the authentication context and reactive state.
 * This must be used within a {@link SolidAuthProvider}. It provides access to the
 * current user, authentication status, and methods for logging in/out and
 * fetching tokens.
 * @typeParam TUser - A custom user profile type, e.g. one including custom claims.
 * @returns The {@link SolidAuthContextType} containing the reactive state and methods.
 * @throws {Error} If called outside of a `SolidAuthProvider`.
 * @example
 * ```tsx
 * const { state, login, logout } = useSolidAuth();
 *
 * return (
 *   <Show when={state.isAuthenticated} fallback={<button onClick={() => login()}>Log In</button>}>
 *     <span>Welcome, {state.user?.name}!</span>
 *     <button onClick={() => logout()}>Log Out</button>
 *   </Show>
 * );
 * ```
 */
export const useSolidAuth = <TUser extends User = User>(): SolidAuthContextType<TUser> => {
  const context = useContext(SolidAuthContext);
  if (!context) throw new Error('useSolidAuth must be used within a SolidAuthProvider');
  // The SDK returns whatever claims the ID token carries; TUser only narrows the static type.
  return context as SolidAuthContextType<TUser>;
};
