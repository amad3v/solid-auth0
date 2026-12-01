import type {
  AnonymousSessionApiClient,
  Auth0Client,
  Auth0ClientOptions,
  RedirectLoginOptions as Auth0RedirectLoginOptions,
  ClientConfiguration,
  ConnectAccountRedirectResult,
  CustomTokenExchangeOptions,
  GetTokenSilentlyOptions,
  GetTokenSilentlyVerboseResponse,
  GetTokenWithPopupOptions,
  IdToken,
  LogoutOptions,
  MfaApiClient,
  MyAccountApiClient,
  PasskeyApiClient,
  PopupConfigOptions,
  PopupLoginOptions,
  RedirectConnectAccountOptions,
  RedirectLoginResult,
  RevokeRefreshTokenOptions,
  TokenEndpointResponse,
  User,
} from '@auth0/auth0-spa-js';
import type { JSXElement, Resource } from 'solid-js';
import type { SetStoreFunction } from 'solid-js/store';

/**
 * Application state carried through a login or Connected Accounts redirect:
 * pass it as `appState` to {@link SolidAuthContextType.login}, and receive it in
 * {@link SolidAuthProviderProps.onRedirectCallback} when the user comes back.
 * @category Provider
 */
export interface AppState {
  /**
   * The URL the user was trying to access before the redirect occurred.
   * This is typically used to redirect the user back to their original
   * destination after a successful login.
   */
  returnTo?: string;

  /**
   * The type of redirect that was handled: `code` for a login, `connect_code`
   * for a Connected Accounts flow started with `connectAccountWithRedirect`.
   * Populated by the provider before `onRedirectCallback` is called.
   */
  response_type?: 'code' | 'connect_code';

  /**
   * The result of a Connected Accounts flow. Only present when
   * `response_type` is `connect_code`.
   */
  connectedAccount?: Omit<ConnectAccountRedirectResult, 'appState' | 'response_type'>;

  /**
   * Any other state of your own. It is stored in the browser for the duration
   * of the redirect and handed back unchanged.
   */
  [key: string]: unknown;
}

/**
 * Options for {@link SolidAuthContextType.login}: the SDK's redirect login
 * options with `appState` typed as {@link AppState}, which is handed back to
 * `onRedirectCallback` after the redirect.
 * @category Provider
 */
export type RedirectLoginOptions = Auth0RedirectLoginOptions<AppState>;

/**
 * Options for {@link SolidAuthContextType.changePassword}.
 * @category Provider
 */
export interface ChangePasswordOptions {
  /**
   * The email address to send the reset link to. Defaults to the email of the
   * currently authenticated user.
   */
  email?: string;

  /**
   * The database connection the user belongs to.
   * @defaultValue `'Username-Password-Authentication'`
   */
  connection?: string;

  /**
   * The organization ID, used to brand the reset email for that organization.
   */
  organization?: string;
}

/**
 * The reactive state of the authentication session, `state` on
 * {@link useSolidAuth}. It is a Solid store, so each property is tracked on its
 * own: reading `state.user?.name` in JSX updates only that text when the user
 * changes. Read-only; use the methods to change it.
 * @category Provider
 */
export interface SolidAuthState<TUser extends User = User> {
  /**
   * The signed-in user's profile (the ID token claims), or `null` when nobody
   * is signed in or the session has expired.
   * @example
   * ```tsx
   * <p>{state.user?.email}</p>
   * ```
   */
  user: TUser | null;

  /**
   * Whether the user is currently authenticated.
   */
  isAuthenticated: boolean;

  /**
   * `true` while the SDK initialises (session check / redirect handling) and
   * while a popup login is in progress.
   */
  isLoading: boolean;

  /**
   * The last error from initialisation, a popup (`loginWithPopup`,
   * `getTokenWithPopup`) or re-reading the user after an operation, or `null`.
   * It is cleared when initialisation or a popup login succeeds. Other methods
   * report failures only by rejecting. Server errors are usually a
   * `GenericError` or one of its subclasses; see {@link OAuthError}.
   */
  error: Error | null;
}

/**
 * Passkey helpers. The token-issuing methods (`signup`, `login`,
 * `continueSignup`, `getTokenWithPasskey`) update the reactive state once they
 * complete; the challenge methods are direct pass-throughs.
 * @category Provider
 */
export type PasskeyActions = Pick<
  PasskeyApiClient,
  | 'signup'
  | 'login'
  | 'continueSignup'
  | 'getSignupChallenge'
  | 'getLoginChallenge'
  | 'getTokenWithPasskey'
>;

/**
 * What {@link useSolidAuth} returns: the reactive auth state and the methods to
 * change it. Methods that sign the user in or out, or fetch tokens, update
 * `state` when they finish.
 *
 * All methods reject if the Auth0 client is unavailable, i.e. during server-side
 * rendering or when the client failed to construct (see `state.error`).
 * @category Provider
 */
export interface SolidAuthContextType<TUser extends User = User> {
  /**
   * The reactive authentication state.
   * Use this to track `user` data, `isAuthenticated` status, and `isLoading` flags.
   * @see {@link SolidAuthState}
   */
  state: SolidAuthState<TUser>;

  /**
   * A resource that settles once initialisation (redirect handling or session
   * check) has completed. Read it under a `<Suspense>` boundary to suspend until
   * the auth state is known; if initialisation failed, reading it throws the
   * error (also stored in `state.error`) to the nearest `<ErrorBoundary>`.
   *
   * If initialisation failed and the app later becomes authenticated by other
   * means (e.g. `loginWithPopup`), the session is re-checked once and the
   * resource settles again with that outcome. It never loads on the server.
   * @example
   * ```tsx
   * <ErrorBoundary fallback={(err) => <p>{err.message}</p>}>
   *   <Suspense fallback={<Spinner />}>
   *     <Show when={auth.ready()}>
   *       <Profile />
   *     </Show>
   *   </Suspense>
   * </ErrorBoundary>
   * ```
   */
  ready: Resource<true>;

  /**
   * Provides access to the underlying Auth0 JS client.
   * @returns The {@link Auth0Client} instance, or `undefined` on the server or if
   * the client could not be constructed.
   * @example
   * ```ts
   * const client = auth.client();
   * if (client) {
   *   const claims = await client.getIdTokenClaims();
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
   * @throws The normalised login error, which is also stored in `state.error`.
   */
  loginWithPopup: (options?: PopupLoginOptions, config?: PopupConfigOptions) => Promise<void>;

  /**
   * Clears the application session and redirects to the Auth0 logout endpoint.
   * When `openUrl` is `false` or a function, the reactive state is updated
   * immediately since no page navigation happens.
   * @param options - Configure where the user is redirected after logout.
   */
  logout: (options?: LogoutOptions) => Promise<void>;

  /**
   * Retrieves an Access Token silently (without user interaction).
   * Pass `detailedResponse: true` to get the full token response.
   * @param options - Options for token retrieval, such as `audience` or `scope`.
   */
  getToken: {
    (
      options: GetTokenSilentlyOptions & { detailedResponse: true },
    ): Promise<GetTokenSilentlyVerboseResponse | undefined>;
    (options?: GetTokenSilentlyOptions): Promise<string | undefined>;
  };

  /**
   * Retrieves an Access Token interactively using a popup.
   * @param options - Options for the token request.
   * @param config - Configuration for the popup window.
   */
  getTokenWithPopup: (
    options?: GetTokenWithPopupOptions,
    config?: PopupConfigOptions,
  ) => Promise<string | undefined>;

  /**
   * Returns all claims from the ID token, if available.
   */
  getIdTokenClaims: () => Promise<IdToken | undefined>;

  /**
   * Processes an authorization redirect manually. The provider already does
   * this on startup unless `skipRedirectCallback` is set.
   * @param url - The URL to parse. Defaults to `window.location.href`.
   */
  handleRedirectCallback: (
    url?: string,
  ) => Promise<RedirectLoginResult<AppState> | ConnectAccountRedirectResult<AppState>>;

  /**
   * Redirects to the `/connect` URL to link a third-party account (Connected Accounts).
   * The result is delivered to `onRedirectCallback` as `appState.connectedAccount`.
   */
  connectAccountWithRedirect: (options: RedirectConnectAccountOptions<AppState>) => Promise<void>;

  /**
   * Revokes the refresh token (requires `useRefreshTokens`) and re-syncs the state.
   */
  revokeRefreshToken: (options?: RevokeRefreshTokenOptions) => Promise<void>;

  /**
   * Exchanges an external token for Auth0 tokens and establishes a session
   * (Custom Token Exchange). Updates the reactive state.
   */
  loginWithCustomTokenExchange: (
    options: CustomTokenExchangeOptions,
  ) => Promise<TokenEndpointResponse>;

  /**
   * Exchanges an external token for Auth0 tokens without touching the current
   * session (delegation / impersonation scenarios).
   */
  customTokenExchange: (options: CustomTokenExchangeOptions) => Promise<TokenEndpointResponse>;

  /** Returns the DPoP nonce for the given API id (DPoP must be enabled). */
  getDpopNonce: Auth0Client['getDpopNonce'];

  /** Stores a DPoP nonce for the given API id (DPoP must be enabled). */
  setDpopNonce: Auth0Client['setDpopNonce'];

  /** Generates a DPoP proof JWT (DPoP must be enabled). */
  generateDpopProof: Auth0Client['generateDpopProof'];

  /**
   * Creates a `fetch` wrapper that attaches access tokens (and DPoP proofs)
   * to requests automatically.
   */
  createFetcher: Auth0Client['createFetcher'];

  /** Returns the `domain` and `clientId` the client was configured with. */
  getConfiguration: () => Readonly<ClientConfiguration>;

  /**
   * The SDK's MFA API client: list, enroll and challenge authenticators, and
   * verify a factor after an `MfaRequiredError`. It throws `MfaError` subclasses.
   */
  readonly mfa: MfaApiClient;

  /**
   * The SDK's My Account API client, for the signed-in user to manage their own
   * profile and authentication methods. It throws `MyAccountApiError`.
   */
  readonly myAccount: MyAccountApiClient;

  /**
   * The SDK's anonymous session client, for access tokens before the user signs
   * in. It throws `AnonymousSessionError`.
   */
  readonly anonymous: AnonymousSessionApiClient;

  /** Passkey helpers that keep the reactive state in sync. */
  readonly passkey: PasskeyActions;

  /**
   * Triggers an asynchronous request to Auth0 to send a password reset email.
   * Works for logged-out users ("forgot password") when an email is supplied.
   * @param options - An email address, or {@link ChangePasswordOptions}. If no
   * email is given, the email of the currently authenticated user is used.
   * @returns `true` if the request was accepted by Auth0, `false` otherwise.
   * @example
   * ```ts
   * const success = await auth.changePassword();
   * if (success) {
   *   showNotification('Check your inbox!');
   * }
   * ```
   */
  changePassword: (options?: string | ChangePasswordOptions) => Promise<boolean>;
}

/**
 * Props for {@link SolidAuthProvider}. They are read once, when the provider
 * mounts.
 * @category Provider
 */
export interface SolidAuthProviderProps {
  /**
   * The Auth0 client configuration: `domain`, `clientId`, `authorizationParams`
   * and settings such as `cacheLocation` or `useRefreshTokens`. Required unless
   * `client` is given.
   */
  options?: Auth0ClientOptions;

  /**
   * A pre-built Auth0 client. Useful to share one client between the provider
   * and code outside the component tree (e.g. router guards). Takes precedence
   * over `options`.
   */
  client?: Auth0Client;

  /** Your application, which can then call {@link useSolidAuth}. */
  children?: JSXElement;

  /**
   * Called once a redirect back from Auth0 (a login or a Connected Accounts
   * flow) has been handled and `state` updated; not called if handling it
   * failed. `appState` is always an object: the `appState` passed to `login`,
   * plus `response_type` and, for Connected Accounts, `connectedAccount`.
   * `user` is the signed-in user, if any.
   *
   * The default replaces the URL with `appState.returnTo` (or the current
   * path) using `window.history.replaceState`, which removes the `code` and
   * `state` parameters. With a router such as `@solidjs/router`, navigate
   * instead so the router sees the change.
   * @example
   * ```tsx
   * const navigate = useNavigate();
   *
   * <SolidAuthProvider
   *   options={options}
   *   onRedirectCallback={(appState) => navigate(appState.returnTo ?? '/', { replace: true })}
   * >
   *   <App />
   * </SolidAuthProvider>;
   * ```
   */
  onRedirectCallback?: (appState: AppState, user?: User) => void;

  /**
   * By default, if the page url has code/state params, the SDK will
   * treat them as Auth0's and attempt to exchange the code for a token.
   * In some cases the code might be for something else (another OAuth SDK perhaps).
   * In these instances you can instruct the client to ignore them e.g.
   *
   * ```tsx
   * <SolidAuthProvider
   *   options={options}
   *   skipRedirectCallback={window.location.pathname === '/stripe-oauth-callback'}
   * >
   * ```
   */
  skipRedirectCallback?: boolean;
}

/**
 * A non-reactive snapshot of the provider props, taken once when the provider
 * mounts. The Auth0 client is built a single time, so later prop changes are
 * intentionally not observed.
 * @ignore
 */
export type AuthServiceConfig = Pick<SolidAuthProviderProps, 'options' | 'client'> &
  Required<Pick<SolidAuthProviderProps, 'onRedirectCallback' | 'skipRedirectCallback'>>;

/**
 * The internal "Context" passed to our action creators
 * @ignore
 */
export interface ActionContext {
  setState: SetStoreFunction<SolidAuthState>;
  /**
   * Re-reads the user from the SDK cache into the store and returns it.
   * Never throws: failures are recorded in `state.error`.
   */
  syncUser: (client: Auth0Client) => Promise<User | undefined>;
  /** Runs `fn` with the client, or rejects if it is unavailable. */
  withClient: <T>(fn: (client: Auth0Client) => Promise<T>) => Promise<T>;
  /**
   * Runs `fn` with the client, normalises any thrown error with `toError`, and
   * always re-syncs the user afterwards.
   */
  runAndSync: <T>(
    fn: (client: Auth0Client) => Promise<T>,
    toError: (error: unknown) => Error,
  ) => Promise<T>;
  /** Returns the client, or throws if it is unavailable. */
  requireClient: () => Auth0Client;
}

/**
 * @ignore
 */
export type PopupActions = Pick<SolidAuthContextType, 'loginWithPopup' | 'getTokenWithPopup'>;

/**
 * @ignore
 */
export type AccountActions = Pick<
  SolidAuthContextType,
  | 'login'
  | 'logout'
  | 'getToken'
  | 'getIdTokenClaims'
  | 'handleRedirectCallback'
  | 'connectAccountWithRedirect'
  | 'revokeRefreshToken'
  | 'loginWithCustomTokenExchange'
  | 'customTokenExchange'
>;

/**
 * @ignore
 */
export type ExtraActions = Pick<
  SolidAuthContextType,
  | 'changePassword'
  | 'getDpopNonce'
  | 'setDpopNonce'
  | 'generateDpopProof'
  | 'createFetcher'
  | 'getConfiguration'
>;
