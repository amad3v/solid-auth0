export type {
  Auth0ClientOptions,
  Cacheable,
  ConnectAccountRedirectResult,
  CustomTokenExchangeOptions,
  GetTokenSilentlyOptions,
  GetTokenSilentlyVerboseResponse,
  GetTokenWithPopupOptions,
  ICache,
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
  AnonymousSessionError,
  Auth0Client,
  AuthenticationError,
  ConnectError,
  GenericError,
  InMemoryCache,
  InvalidConfigurationError,
  LocalStorageCache,
  MfaChallengeError,
  MfaEnrollmentError,
  MfaEnrollmentFactorsError,
  MfaError,
  MfaListAuthenticatorsError,
  MfaRequiredError,
  MfaVerifyError,
  MissingRefreshTokenError,
  MissingScopesError,
  MyAccountApiError,
  NetworkError,
  PasskeyChallengeError,
  PasskeyError,
  PasskeyGetTokenError,
  PasskeyRegisterError,
  PasskeyVerificationRequiredError,
  PopupCancelledError,
  PopupOpenError,
  PopupTimeoutError,
  RefreshTokenMode,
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
