import type { ActionContext, PopupActions } from '../types';

import { loginError, tokenError } from '../utils';

/**
 * Factory to create popup-based authentication actions.
 *
 * Manages the lifecycle of Auth0 popup windows. It ensures that
 * after a popup is closed (successfully or via error), the Solid Store is
 * synchronised or updated with the relevant error state.
 * @param {ActionContext} ctx - The internal library context.
 * @returns {PopupActions} A collection of methods for popup-driven flows.
 * @internal
 */
export const createPopupActions = (ctx: ActionContext): PopupActions => ({
  loginWithPopup: (options, config) =>
    ctx.withClient(async (c) => {
      ctx.setState('isLoading', true);
      try {
        await c.loginWithPopup(options, config);
        ctx.setState('error', null);
        await ctx.syncUser(c);
        ctx.setState('isLoading', false);
      } catch (err) {
        const error = loginError(err);
        ctx.setState({ isLoading: false, error });
        throw error; // re-throw so the caller can handle specific UI errors
      }
    }),

  getTokenWithPopup: (options, config) =>
    ctx.withClient(async (c) => {
      try {
        const token = await c.getTokenWithPopup(options, config);
        await ctx.syncUser(c); // the popup may have established or switched the session
        return token;
      } catch (err) {
        const error = tokenError(err);
        ctx.setState('error', error);
        throw error;
      }
    }),
});
