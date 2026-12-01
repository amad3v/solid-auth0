/**
 * An OAuth 2.0 error from the authorization server: an `error` code and, possibly,
 * an `error_description`. Failures reported as such plain objects rather than
 * `Error` instances are wrapped in this class before they reach `state.error`
 * or reject a method; errors that already are `Error` instances (such as the
 * SDK's `GenericError`) are passed through unchanged.
 *
 * Most server errors arrive as the SDK's `GenericError`, which has the same
 * `error` and `error_description` fields, so check for both. The message is
 * the description, or the error code when there is none.
 * @see {@link https://openid.net/specs/openid-connect-core-1_0.html#AuthError | OpenID Connect Core, Authentication Error Response}
 * @example
 * ```ts
 * import { GenericError, OAuthError } from 'solid-auth0';
 *
 * const err = state.error;
 * if ((err instanceof GenericError || err instanceof OAuthError) && err.error === 'login_required') {
 *   await login();
 * }
 * ```
 * @category Errors
 */
export class OAuthError extends Error {
  /**
   * @param error - The OAuth error code, e.g. `login_required`.
   * @param error_description - A human-readable explanation, if the server sent one.
   */
  constructor(
    /** The OAuth error code, e.g. `login_required` or `access_denied`. */
    public error: string,
    /** A human-readable explanation, if the server sent one. */
    public error_description?: string,
  ) {
    // An empty description carries no information, so fall back to the error code.
    super(error_description === undefined || error_description === '' ? error : error_description);
    this.name = 'OAuthError';
  }
}
