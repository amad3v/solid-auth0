import type { AccountActions, ActionContext, RedirectLoginOptions } from '../types';
import type { GetTokenSilentlyOptions, LogoutOptions } from '@auth0/auth0-spa-js';

import { tokenError } from '../utils';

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
export const createAccountActions = (ctx: ActionContext): AccountActions => ({
  login: (opts?: RedirectLoginOptions) =>
    ctx.withClient(async (c) => await c.loginWithRedirect(opts)),

  logout: (opts?: LogoutOptions) =>
    ctx.withClient(async (c) => {
      await c.logout(opts);
      if (opts?.openUrl === false) {
        await ctx.syncState(c);
      }
    }),

  getToken: (opts?: GetTokenSilentlyOptions) =>
    ctx.withClient(async (c) => {
      try {
        return await c.getTokenSilently(opts);
      } catch (e) {
        await ctx.syncState(c);
        throw tokenError(e);
      }
    }),
});
