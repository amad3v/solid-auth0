import type { Auth0ClientOptions } from '@auth0/auth0-spa-js';
import type { AppState } from './types';

import { LIB_NAME, LIB_VER } from './constants';
import { OAuthError } from './error';

/**
 * @ignore
 */
export const hasAuthParams = () => {
  const params = new URLSearchParams(window.location.search);
  return params.has('code') && params.has('state');
};

/**
 * @ignore
 */
export const defaultOnRedirectCallback = (appState?: AppState): void => {
  window.history.replaceState({}, document.title, appState?.returnTo || window.location.pathname);
};

/**
 * @ignore
 */
const normaliseError =
  (fallbackMessage: string) =>
  (error: unknown): Error => {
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
export const loginError = normaliseError('Login failed');

/**
 * @ignore
 */
export const tokenError = normaliseError('Get access token failed');

/**
 * @ignore
 */
export const stateError = normaliseError('State error');

/**
 * @ignore
 */
export const redirectError = normaliseError('Redirect login failed');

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
 * @ignore
 */
export const withAppTitle = (message: string) => `solid-auth0: ${message}`;

export const logError = <T>(message: string | T, withTitle = true) => {
  if (withTitle) {
    // eslint-disable-next-line no-console
    console.error(withAppTitle(message as string));
  } else {
    // eslint-disable-next-line no-console
    console.error(message);
  }
};
