import type { AppState } from './types';
import type { Auth0ClientOptions } from '@auth0/auth0-spa-js';

import { LIB_NAME, LIB_VER } from './constants';
import { OAuthError } from './error';

const CODE_RE = /[?&](?:connect_)?code=[^&]+/;
const STATE_RE = /[?&]state=[^&]+/;
const ERROR_RE = /[?&]error=[^&]+/;

/**
 * Whether the query string carries an Auth0 redirect response: a login
 * (`code`), a Connected Accounts flow (`connect_code`) or an error, each
 * paired with `state`.
 * @ignore
 */
export const hasAuthParams = (searchParams: string = window.location.search): boolean =>
  (CODE_RE.test(searchParams) || ERROR_RE.test(searchParams)) && STATE_RE.test(searchParams);

/**
 * @ignore
 */
export const defaultOnRedirectCallback = (appState?: AppState): void => {
  window.history.replaceState({}, document.title, appState?.returnTo ?? window.location.pathname);
};

/**
 * Converts any thrown value into an `Error`.
 * @ignore
 */
type ErrorNormaliser = (error: unknown) => Error;

/**
 * @ignore
 */
const normaliseError =
  (fallbackMessage: string): ErrorNormaliser =>
  (error) => {
    if (error instanceof Error) {
      return error;
    }
    // try to check errors of the following form: {error: string; error_description?: string}
    if (
      error !== null &&
      typeof error === 'object' &&
      'error' in error &&
      typeof error.error === 'string'
    ) {
      if ('error_description' in error && typeof error.error_description === 'string') {
        return new OAuthError(error.error, error.error_description);
      }
      return new OAuthError(error.error);
    }
    return new Error(fallbackMessage);
  };

/**
 * @ignore
 */
export const loginError: ErrorNormaliser = normaliseError('Login failed');

/**
 * @ignore
 */
export const tokenError: ErrorNormaliser = normaliseError('Get access token failed');

/**
 * @ignore
 */
export const stateError: ErrorNormaliser = normaliseError('State error');

/**
 * @ignore
 */
export const redirectError: ErrorNormaliser = normaliseError('Redirect login failed');

/**
 * @ignore
 */
export const withBranding = (opts: Auth0ClientOptions): Auth0ClientOptions => ({
  ...opts,
  auth0Client: {
    name: LIB_NAME,
    version: LIB_VER,
  },
});

/**
 * Builds an absolute Auth0 base URL from a configured domain, which may or may
 * not include the scheme.
 * @ignore
 */
export const domainUrl = (domain: string): string =>
  (/^https?:\/\//.test(domain) ? domain : `https://${domain}`).replace(/\/+$/, '');

/**
 * @ignore
 */
export const withAppTitle = (message: string) => `${LIB_NAME}: ${message}`;

/**
 * Logs an error to the console, prefixed with the library name.
 * @ignore
 */
export const logError = (message: string, detail?: unknown): void => {
  // eslint-disable-next-line no-console
  console.error(withAppTitle(message), ...(detail === undefined ? [] : [detail]));
};
