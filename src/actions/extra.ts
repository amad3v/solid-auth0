import type { ActionContext, ChangePasswordOptions, ExtraActions } from '../types';

import { domainUrl, logError } from '../utils';

const DEFAULT_DB_CONNECTION = 'Username-Password-Authentication';

/**
 * Factory to create supplementary actions: DPoP / fetcher pass-throughs and
 * the password-reset helper backed by the Auth0 Authentication API.
 * @param {ActionContext} ctx - The internal library context.
 * @returns {ExtraActions} A collection of management methods.
 * @internal
 */
export const createExtraActions = (ctx: ActionContext): ExtraActions => ({
  getDpopNonce: (id) => ctx.withClient((c) => c.getDpopNonce(id)),
  setDpopNonce: (nonce, id) => ctx.withClient((c) => c.setDpopNonce(nonce, id)),
  generateDpopProof: (params) => ctx.withClient((c) => c.generateDpopProof(params)),
  createFetcher: (config) => ctx.requireClient().createFetcher(config),
  getConfiguration: () => ctx.requireClient().getConfiguration(),

  /**
   * Triggers a "Change Password" request via Auth0's Database Connections API
   * (`POST /dbconnections/change_password`). If accepted, Auth0 emails a
   * password reset link to the address.
   */
  changePassword: (options?: string | ChangePasswordOptions) =>
    ctx.withClient(async (c) => {
      const opts: ChangePasswordOptions =
        typeof options === 'string' ? { email: options } : (options ?? {});
      const email = opts.email ?? (await c.getUser())?.email;

      if (!email) {
        logError('changePassword: no email provided and no authenticated user email available.');
        return false;
      }

      const { domain, clientId } = c.getConfiguration();

      try {
        const response = await fetch(`${domainUrl(domain)}/dbconnections/change_password`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            client_id: clientId,
            email,
            connection: opts.connection ?? DEFAULT_DB_CONNECTION,
            ...(opts.organization ? { organization: opts.organization } : {}),
          }),
        });
        if (!response.ok) {
          logError(
            `changePassword: request rejected (${String(response.status)}).`,
            await response.text(),
          );
        }
        return response.ok;
      } catch (error) {
        logError('changePassword: request failed.', error);
        return false;
      }
    }),
});
