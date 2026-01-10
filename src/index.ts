export type {
  Auth0ClientOptions,
  GetTokenSilentlyOptions,
  GetTokenWithPopupOptions,
  LogoutOptions,
  PopupConfigOptions,
  PopupLoginOptions,
} from '@auth0/auth0-spa-js';

export { OAuthError } from './error';

export { SolidAuthProvider, useSolidAuth } from './provider';

export type {
  AppState,
  RedirectLoginOptions,
  SolidAuthContextType,
  SolidAuthProviderProps,
  SolidAuthState,
} from './types';
