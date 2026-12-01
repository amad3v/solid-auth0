import type { AccountActions, ActionContext, AppState } from '../types';
import type { GetTokenSilentlyOptions, GetTokenSilentlyVerboseResponse } from '@auth0/auth0-spa-js';

import { loginError, redirectError, tokenError } from '../utils';

/**
 * Factory to create account-related actions.
 *
 * It encapsulates the logic for navigation and token acquisition while
 * maintaining reactive sync with the store.
 * @param {ActionContext} ctx - The internal library context containing
 * state setters and client helpers.
 * @returns {AccountActions} A collection of typed methods for managing the session.
 * @internal
 */
export const createAccountActions = (ctx: ActionContext): AccountActions => {
  function getToken(
    opts: GetTokenSilentlyOptions & { detailedResponse: true },
  ): Promise<GetTokenSilentlyVerboseResponse | undefined>;
  function getToken(opts?: GetTokenSilentlyOptions): Promise<string | undefined>;
  function getToken(
    opts?: GetTokenSilentlyOptions,
  ): Promise<string | GetTokenSilentlyVerboseResponse | undefined> {
    return ctx.runAndSync((c) => c.getTokenSilently(opts), tokenError);
  }

  return {
    login: (opts) => ctx.withClient((c) => c.loginWithRedirect<AppState>(opts)),

    logout: (opts) =>
      ctx.withClient(async (c) => {
        await c.logout(opts);
        // With `openUrl: false` or a custom `openUrl` function the page does not
        // navigate away, so the store has to reflect the cleared session now.
        if (opts?.openUrl !== undefined) {
          await ctx.syncUser(c);
        }
      }),

    getToken,

    getIdTokenClaims: () => ctx.withClient((c) => c.getIdTokenClaims()),

    handleRedirectCallback: (url) =>
      ctx.runAndSync((c) => c.handleRedirectCallback<AppState>(url), redirectError),

    connectAccountWithRedirect: (opts) =>
      ctx.withClient((c) => c.connectAccountWithRedirect<AppState>(opts)),

    revokeRefreshToken: (opts) => ctx.runAndSync((c) => c.revokeRefreshToken(opts), tokenError),

    loginWithCustomTokenExchange: (opts) =>
      ctx.runAndSync((c) => c.loginWithCustomTokenExchange(opts), loginError),

    customTokenExchange: (opts) => ctx.withClient((c) => c.customTokenExchange(opts)),
  };
};
