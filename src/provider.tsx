import type { SolidAuthContextType, SolidAuthProviderProps } from './types';

import { createContext, mergeProps, useContext, type Component } from 'solid-js';

import { createAuthService } from './create-auth-service';
import { defaultOnRedirectCallback } from './utils';

const SolidAuthContext = createContext<SolidAuthContextType>();

/**
 * The primary provider component for `solid-auth0`.
 * This component initialises the Auth0 SDK and manages the reactive authentication state.
 * Wrap your root application component with this to enable authentication features.
 *
 * @param props - Configuration options for the Auth0 client and provider behavior.
 * * @example
 * ```tsx
 * import { SolidAuthProvider } from 'solid-auth0';
 *
 * <SolidAuthProvider
 *   options={{ domain: '...', clientId: '...' }}
 *   onRedirectCallback={(appState) => navigate(appState?.returnTo || '/')}
 * >
 *   <App />
 * </SolidAuthProvider>;
 * ```
 */
export const SolidAuthProvider: Component<SolidAuthProviderProps> = (_props) => {
  const props: Required<SolidAuthProviderProps> = mergeProps(
    {
      onRedirectCallback: defaultOnRedirectCallback,
      skipRedirectCallback: false,
    },
    _props,
  );

  const auth: SolidAuthContextType = createAuthService(props);

  return <SolidAuthContext.Provider value={auth}>{props.children}</SolidAuthContext.Provider>;
};

/**
 * A hook to access the authentication context and reactive state.
 * * This must be used within a {@link SolidAuthProvider}. It provides access to the
 * current user, authentication status, and methods for logging in/out and
 * fetching tokens.
 * @returns The {@link SolidAuthContextType} containing the reactive state and methods.
 * @throws {Error} If called outside of a `SolidAuthProvider`.
 * @example
 * ```tsx
 * const { state, login, logout } = useSolidAuth();
 *
 * return (
 *   <Show when={state.isAuthenticated} fallback={<button onClick={login}>Log In</button>}>
 *     <span>Welcome, {state.user?.name}!</span>
 *     <button onClick={logout}>Log Out</button>
 *   </Show>
 * );
 * ```
 */
export const useSolidAuth = () => {
  const context = useContext(SolidAuthContext);
  if (!context) throw new Error('useSolidAuth must be used within an SolidAuthProvider');
  return context;
};
