import type { RedirectLoginOptions } from './types';

import {
  createComponent,
  createEffect,
  mergeProps,
  Show,
  untrack,
  type Component,
  type JSXElement,
} from 'solid-js';

import { useSolidAuth } from './provider';
import { logError } from './utils';

/**
 * Options shared by {@link RequireAuth} and {@link withAuthenticationRequired}.
 * @category Route Protection
 */
export interface AuthenticationRequiredOptions {
  /**
   * Where `onRedirectCallback` should send the user after login, as
   * `appState.returnTo`. Defaults to the current path and query string.
   * @example `'/profile'` or `() => window.location.hash.slice(1)`
   */
  returnTo?: string | (() => string);

  /**
   * Runs before the redirect to the login page, e.g. for analytics.
   */
  onBeforeAuthentication?: () => void | Promise<void>;

  /**
   * Extra options for the login redirect. Its `appState` is merged with
   * `returnTo`.
   */
  loginOptions?: RedirectLoginOptions;
}

/**
 * Props for {@link RequireAuth}.
 * @category Route Protection
 */
export interface RequireAuthProps extends AuthenticationRequiredOptions {
  /**
   * Rendered while the session is being checked and while redirecting to the
   * login page. Renders nothing by default.
   */
  fallback?: JSXElement;

  /** The protected content, rendered only for authenticated users. */
  children?: JSXElement;
}

/**
 * The current path, with leading slashes collapsed so that a URL like
 * `https://app.example.com//evil.com` cannot become a protocol-relative
 * open redirect once a router navigates to it.
 */
const defaultReturnTo = (): string =>
  `${window.location.pathname.replace(/^\/\/+/, '/')}${window.location.search}`;

/**
 * Renders its children only for authenticated users. Once initialisation has
 * finished, anonymous visitors are redirected to the login page and returned
 * to `returnTo` afterwards (handle it in `onRedirectCallback`). A failed
 * redirect is logged to the console. On the server it renders `fallback`.
 * Must be used within a {@link SolidAuthProvider}.
 * @category Route Protection
 * @example
 * ```tsx
 * <Route
 *   path="/profile"
 *   component={() => (
 *     <RequireAuth fallback={<p>Redirecting to login…</p>}>
 *       <Profile />
 *     </RequireAuth>
 *   )}
 * />
 * ```
 */
export const RequireAuth: Component<RequireAuthProps> = (props) => {
  const auth = useSolidAuth();

  const redirect = async () => {
    const {
      returnTo = defaultReturnTo,
      onBeforeAuthentication,
      loginOptions,
    } = untrack(() => ({
      returnTo: props.returnTo,
      onBeforeAuthentication: props.onBeforeAuthentication,
      loginOptions: props.loginOptions,
    }));
    await onBeforeAuthentication?.();
    await auth.login({
      ...loginOptions,
      appState: {
        ...loginOptions?.appState,
        returnTo: typeof returnTo === 'function' ? returnTo() : returnTo,
      },
    });
  };

  createEffect(() => {
    if (auth.state.isLoading || auth.state.isAuthenticated) return;
    redirect().catch((err: unknown) => {
      logError('RequireAuth: failed to redirect to the login page.', err);
    });
  });

  // Equivalent to `<Show when={…} fallback={props.fallback}>{props.children}</Show>`.
  // Explicit props type: inference would otherwise pick Show's `keyed: true` overload.
  return createComponent<{ when: boolean; fallback?: JSXElement; children: JSXElement }>(Show, {
    get when() {
      return auth.state.isAuthenticated;
    },
    get fallback() {
      return props.fallback;
    },
    get children() {
      return props.children;
    },
  });
};

/**
 * Options for {@link withAuthenticationRequired}.
 * @category Route Protection
 */
export interface WithAuthenticationRequiredOptions extends AuthenticationRequiredOptions {
  /**
   * Rendered while the session is being checked and while redirecting to the
   * login page. Renders nothing by default.
   */
  onRedirecting?: () => JSXElement;
}

/**
 * Wraps a component so that it only renders for authenticated users; see
 * {@link RequireAuth}, which it is built on.
 * @category Route Protection
 * @param component - The component to protect.
 * @param options - Redirect behaviour and the content shown meanwhile.
 * @returns The protected component.
 * @example
 * ```tsx
 * const ProtectedProfile = withAuthenticationRequired(Profile, {
 *   onRedirecting: () => <p>Redirecting to login…</p>,
 * });
 * ```
 */
export const withAuthenticationRequired = <P extends object>(
  component: Component<P>,
  options: WithAuthenticationRequiredOptions = {},
): Component<P> => {
  const { onRedirecting, ...rest } = options;
  return (props) =>
    createComponent(
      RequireAuth,
      mergeProps(rest, {
        get fallback() {
          return onRedirecting?.();
        },
        get children() {
          return createComponent(component, props);
        },
      }),
    );
};
