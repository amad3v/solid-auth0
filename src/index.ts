export type {
  Auth0ClientOptions,
  ConnectAccountRedirectResult,
  CustomTokenExchangeOptions,
  GetTokenSilentlyOptions,
  GetTokenSilentlyVerboseResponse,
  GetTokenWithPopupOptions,
  IdToken,
  LogoutOptions,
  PopupConfigOptions,
  PopupLoginOptions,
  RedirectConnectAccountOptions,
  RedirectLoginResult,
  RevokeRefreshTokenOptions,
  TokenEndpointResponse,
  User,
} from '@auth0/auth0-spa-js';

export {
  Auth0Client,
  AuthenticationError,
  ConnectError,
  GenericError,
  InMemoryCache,
  LocalStorageCache,
  MfaRequiredError,
  MissingRefreshTokenError,
  PopupCancelledError,
  PopupOpenError,
  PopupTimeoutError,
  TimeoutError,
} from '@auth0/auth0-spa-js';

export { OAuthError } from './error';

export { SolidAuthProvider, useSolidAuth } from './provider';

export type {
  AppState,
  ChangePasswordOptions,
  PasskeyActions,
  RedirectLoginOptions,
  SolidAuthContextType,
  SolidAuthProviderProps,
  SolidAuthState,
} from './types';
