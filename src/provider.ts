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
 * Creates the Auth0 client, handles the login redirect or checks for an
 * existing session, and provides the reactive auth state to
 * {@link useSolidAuth}. Wrap your application with it once, near the root.
 *
 * The client is created once, when the provider mounts: later changes to its
 * props are not observed. On the server no client is created and
 * `state.isLoading` stays `true`.
 *
 * @param props - The Auth0 client configuration and redirect handling; see
 * {@link SolidAuthProviderProps}.
 * @example
 * ```tsx
 * import { SolidAuthProvider } from 'solid-auth0';
 *
 * <SolidAuthProvider
 *   options={{
 *     domain: 'your-tenant.eu.auth0.com',
 *     clientId: 'your-client-id',
 *     authorizationParams: { redirect_uri: window.location.origin },
 *   }}
 *   onRedirectCallback={(appState) => navigate(appState.returnTo ?? '/')}
 * >
 *   <App />
 * </SolidAuthProvider>;
 * ```
 * @category Provider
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
 * Returns the reactive auth state and the auth methods of the nearest
 * {@link SolidAuthProvider}: the current user, whether they are signed in,
 * and methods to log in and out, get tokens and use the SDK's other APIs.
 * @typeParam TUser - Your user profile type, to type custom claims on
 * `state.user`. It only narrows the static type: the claims are not checked.
 * @returns The {@link SolidAuthContextType} with the reactive state and methods.
 * @throws {Error} If called outside a `SolidAuthProvider`.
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
 * @category Provider
 */
export const useSolidAuth = <TUser extends User = User>(): SolidAuthContextType<TUser> => {
  const context = useContext(SolidAuthContext);
  if (!context) throw new Error('useSolidAuth must be used within a SolidAuthProvider');
  // The SDK returns whatever claims the ID token carries; TUser only narrows the static type.
  return context as SolidAuthContextType<TUser>;
};
