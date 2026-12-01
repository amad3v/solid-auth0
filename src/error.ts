/**
 * An OAuth2 error will come from the authorisation server and will have at least an `error` property which will
 * be the error code. And possibly an `error_description` property
 *
 * @see: {@link https://openid.net/specs/openid-connect-core-1_0.html#rfc.section.3.1.2.6 | OpenID}
 *
 * @ignore
 */
export class OAuthError extends Error {
  constructor(
    public error: string,
    public error_description?: string,
  ) {
    // An empty description carries no information, so fall back to the error code.
    super(error_description === undefined || error_description === '' ? error : error_description);
    this.name = 'OAuthError';
  }
}
