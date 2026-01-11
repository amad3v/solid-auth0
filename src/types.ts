import type {
  Auth0Client,
  Auth0ClientOptions,
  RedirectLoginOptions as Auth0RedirectLoginOptions,
  GetTokenSilentlyOptions,
  GetTokenWithPopupOptions,
  LogoutOptions,
  PopupConfigOptions,
  PopupLoginOptions,
  User,
} from '@auth0/auth0-spa-js';
import type { JSXElement } from 'solid-js';
import type { SetStoreFunction } from 'solid-js/store';

/**
 * The state of the application before the user was redirected to the login page.
 */
export interface AppState {
  /**
   * The URL the user was trying to access before the redirect occurred.
   * This is typically used to redirect the user back to their original
   * destination after a successful login.
   *
   * @type {?string}
   */

  returnTo?: string;
  /** Allows for additional custom state properties.
   * This data is encoded and sent to Auth0, then returned intact
   * to your application after authentication. */
  [key: string]: unknown;
}

export type RedirectLoginOptions = Auth0RedirectLoginOptions<AppState>;

/**
 * The reactive state of the authentication session.
 * Since this is a SolidJS Store, properties are tracked individually.
 */
export interface SolidAuthState {
  /**
   * The current user's profile information.
   * Will be `null` if the user is not logged in or the session has expired.
   *  @example state.user?.email
   *
   * @type {(User | null)}
   */
  user: User | null;

  /**
   * Whether the user is currently authenticated.
   *
   * @type {boolean}
   */
  isAuthenticated: boolean;

  /**
   * Indicates if an operation is in progress.
   *
   * @type {boolean}
   */
  isLoading: boolean;

  /**
   * Contains any error that occurred during the authentication process.
   * Is `null` if the last operation was successful.
   *
   * @type {(Error | null)}
   */
  error: Error | null;
}

/**
 * The management object provided by the `useSolidAuth` hook.
 * It contains the reactive authentication state and the methods to manage it.
 */
export interface SolidAuthContextType {
  /**
   * The reactive authentication state.
   * Use this to track `user` data, `isAuthenticated` status, and `isLoading` flags.
   * @see {@link SolidAuthState}
   */
  state: SolidAuthState;

  /**
   * Provides access to the underlying Auth0 JS client.
   * @returns The {@link Auth0Client} instance as a SolidJS resource value.
   * @example
   * ```ts
   * const client = auth.client();
   * if (client) {
   * const claims = await client.getIdTokenClaims();
   * }
   * ```
   */
  client: () => Auth0Client | undefined;

  /**
   * Performs a redirect to the Auth0 /authorize endpoint.
   * @param options - Custom redirect options. Pass `appState` here
   * to preserve application state across the redirect.
   */
  login: (options?: RedirectLoginOptions) => Promise<void>;

  /**
   * Opens a popup window to the Auth0 /authorize endpoint.
   * Automatically updates the reactive state once the login is complete.
   * @param options - Parameters for the login request.
   * @param config - Configuration for the popup window itself.
   */
  loginWithPopup: (
    options?: PopupLoginOptions | undefined,
    config?: PopupConfigOptions,
  ) => Promise<void>;

  /**
   * Clears the application session and redirects to the Auth0 logout endpoint.
   * * @param options - Configure where the user is redirected after logout.
   */
  logout: (options?: LogoutOptions) => Promise<void>;

  /**
   * Retrieves an Access Token silently (without user interaction).
   * @param options - Options for token retrieval, such as `audience` or `scope`.
   *
   * @returns A Promise that resolves to the access token string, or undefined if not available.
   */
  getToken: (options?: GetTokenSilentlyOptions) => Promise<string | undefined> | undefined;

  /**
   * Retrieves an Access Token interactively using a popup.
   * @param options - Options for the token request.
   * @param config - Configuration for the popup window.
   *
   * @returns A Promise that resolves to the access token string.
   */
  getTokenWithPopup: (
    options?: GetTokenWithPopupOptions | undefined,
    config?: PopupConfigOptions,
  ) => Promise<string | undefined>;

  /**
   * Triggers an asynchronous request to Auth0 to send a password reset email.
   * @param email - Optional. The email address of the user. If omitted, the method
   * will attempt to use the email address of the currently authenticated user.
   * @returns A Promise that resolves to `true` if the request was successfully
   * accepted by Auth0, or `false` if the request failed. Returns `undefined`
   * if the Auth0 client is not yet initialised.
   * @example
   * ```ts
   * const success = await auth.changePassword();
   * if (success) {
   *   showNotification('Check your inbox!');
   * }
   * ```
   */
  changePassword: (email?: string) => Promise<boolean | undefined>;
}

/**
 * Description placeholder
 */
export interface SolidAuthProviderProps {
  /**
   * @see {@link https://auth0.github.io/auth0-spa-js/interfaces/Auth0ClientOptions.html | Auth0ClientOptions} for details.
   */
  options: Auth0ClientOptions;

  /**
   * The child nodes your Provider has wrapped
   */
  children: JSXElement;

  /**
   * By default, this removes the code and state parameters from the url
   * when you are redirected from the authorise page.
   * It uses `window.history` but you might want to overwrite this
   * if you are using a custom router, like `Solid-Router`
   */
  onRedirectCallback?: (appState?: AppState, user?: User) => void;

  /**
   * By default, if the page url has code/state params, the SDK will
   * treat them as Auth0's and attempt to exchange the code for a token.
   * In some cases the code might be for something else (another OAuth SDK perhaps).
   * In these    * instances you can instruct the client to ignore them e.g.
   *
   * ```tsx
   * <Auth0Provider
   *   clientId={clientId}
   *   domain={domain}
   *   skipRedirectCallback={window.location.pathname === '/stripe-oauth-callback'}
   * >
   * ```
   */
  skipRedirectCallback?: boolean;
}

/**
 * The internal "Context" passed to our action creators
 * @ignore
 */
export interface ActionContext {
  setState: SetStoreFunction<SolidAuthState>;
  syncState: (client: Auth0Client) => Promise<void>;
  withClient: <T>(fn: (client: Auth0Client) => Promise<T>) => Promise<T | undefined>;
}

/**
 * @ignore
 */
export interface PopupActions {
  loginWithPopup: (
    options?: PopupLoginOptions | undefined,
    config?: PopupConfigOptions,
  ) => Promise<void>;
  getTokenWithPopup: (
    options?: GetTokenWithPopupOptions | undefined,
    config?: PopupConfigOptions,
  ) => Promise<string | undefined>;
}

/**
 * @ignore
 */
export interface AccountActions {
  login: (opts?: RedirectLoginOptions) => Promise<void>;
  logout: (opts?: LogoutOptions) => Promise<void>;
  getToken: (opts?: GetTokenSilentlyOptions) => Promise<string | undefined>;
}

/**
 * @ignore
 */
export interface ExtraActions {
  changePassword: (email?: string) => Promise<boolean | undefined>;
}
