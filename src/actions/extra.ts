import type { ActionContext, ExtraActions, SolidAuthProviderProps } from '../types';

/**
 * Factory to create supplementary account management actions.
 *
 * This factory encapsulates actions that interact with the Auth0 Authentication API
 * directly rather than through the standard OIDC flows. It requires an initialised
 * client to extract the current user's domain and client context.
 * @param {ActionContext} ctx - The internal library context.
 * @param {Required<SolidAuthProviderProps>} props - Reactive provider props to ensure
 * configuration stays synchronized.
 * @returns {ExtraActions} A collection of management methods.
 * @internal
 */
export const createExtraActions = (
  ctx: ActionContext,
  props: Required<SolidAuthProviderProps>,
): ExtraActions => ({
  /**
   * Triggers a "Change Password" request via Auth0's Database Connections API.
   *
   * This method sends a POST request to the Auth0 `/dbconnections/change_password`
   * endpoint. If successful, Auth0 will send a password reset email to the
   * specified address.
   * @param {string} [email] - The email address to reset. If not provided, it
   * defaults to the email of the currently logged-in user.
   * @returns {Promise<boolean | undefined>}
   * - `true` if the request was accepted (200 OK).
   * - `false` if the email is missing or the network request failed.
   * - `undefined` if the Auth0 client is not yet initialised.
   */
  changePassword: (email?: string): Promise<boolean | undefined> =>
    ctx.withClient(async (c) => {
      const user = await c.getUser();

      if (!user) {
        // eslint-disable-next-line no-console
        console.error('solid-auth0: No user defined.');
        return false;
      }

      const targetEmail = email || user.email;

      if (!targetEmail) {
        // eslint-disable-next-line no-console
        console.error('solid-auth0: No email provided for password reset.');
        return false;
      }

      const url = `https://${props.options.domain}/dbconnections/change_password`;

      try {
        const response = await fetch(url, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            client_id: props.options.clientId,
            email: targetEmail,
            connection: 'Username-Password-Authentication',
          }),
        });
        return response.ok;
      } catch (error) {
        // eslint-disable-next-line no-console
        console.error('solid-auth0: Password reset failed', error);
        return false;
      }
    }),
});
