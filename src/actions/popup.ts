import type {
  GetTokenWithPopupOptions,
  PopupConfigOptions,
  PopupLoginOptions,
} from '@auth0/auth0-spa-js';
import type { ActionContext, PopupActions } from '../types';

import { loginError, tokenError } from '../utils';

/**
 * Factory to create popup-based authentication actions.
 *
 * Manages the lifecycle of Auth0 popup windows. It ensures that
 * after a popup is closed (successfully or via error), the Solid Store is
 * synchronized or updated with the relevant error state.
 * @param {ActionContext} ctx - The internal library context.
 * @returns {PopupActions} A collection of methods for popup-driven flows.
 * @internal
 */
export const createPopupActions = (ctx: ActionContext): PopupActions => ({
  loginWithPopup: (options?: PopupLoginOptions, config?: PopupConfigOptions) =>
    ctx.withClient(async (c) => {
      try {
        await c.loginWithPopup(options, config);
        // Once the popup closes successfully,
        // sync the state to the store.
        await ctx.syncState(c);
      } catch (err) {
        ctx.setState('error', err as Error);
        throw loginError(err); // re-throw so the caller can handle specific UI errors
      }
    }),

  getTokenWithPopup: (options?: GetTokenWithPopupOptions, config?: PopupConfigOptions) =>
    ctx.withClient(async (c) => {
      try {
        const token = await c.getTokenWithPopup(options, config);
        await ctx.syncState(c); // Sync in case the token fetch updated the user object
        return token;
      } catch (err) {
        ctx.setState('error', err as Error);
        throw tokenError(err);
      }
    }),
});
