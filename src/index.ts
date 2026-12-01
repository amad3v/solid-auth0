export type {
  Auth0ClientOptions,
  ConnectAccountRedirectResult,
  CustomTokenExchangeOptions,
  GetTokenSilentlyOptions,
  GetTokenSilentlyVerboseResponse,
  GetTokenWithPopupOptions,
  IdToken,
  IsFederatedDomainOptions,
  LogoutOptions,
  MfaRequirements,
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
  InvalidConfigurationError,
  LocalStorageCache,
  MfaRequiredError,
  MissingRefreshTokenError,
  MissingScopesError,
  NetworkError,
  PasskeyVerificationRequiredError,
  PopupCancelledError,
  PopupOpenError,
  PopupTimeoutError,
  TimeoutError,
  UseDpopNonceError,
} from '@auth0/auth0-spa-js';

export { OAuthError } from './error';

export { SolidAuthProvider, useSolidAuth } from './provider';

export { useEnterpriseConnect, type EnterpriseConnect } from './enterprise-connect';

export {
  RequireAuth,
  withAuthenticationRequired,
  type AuthenticationRequiredOptions,
  type RequireAuthProps,
  type WithAuthenticationRequiredOptions,
} from './require-auth';

export type {
  AppState,
  ChangePasswordOptions,
  PasskeyActions,
  RedirectLoginOptions,
  SolidAuthContextType,
  SolidAuthProviderProps,
  SolidAuthState,
} from './types';
