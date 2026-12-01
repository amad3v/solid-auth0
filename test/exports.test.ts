import * as spa from '@auth0/auth0-spa-js';
import { describe, expect, it } from 'vitest';

import * as pkg from '../src';

/** Re-exported unchanged from `@auth0/auth0-spa-js`. */
const SDK_EXPORTS = [
  'AnonymousSessionError',
  'Auth0Client',
  'AuthenticationError',
  'ConnectError',
  'GenericError',
  'InMemoryCache',
  'InvalidConfigurationError',
  'LocalStorageCache',
  'MfaChallengeError',
  'MfaEnrollmentError',
  'MfaEnrollmentFactorsError',
  'MfaError',
  'MfaListAuthenticatorsError',
  'MfaRequiredError',
  'MfaVerifyError',
  'MissingRefreshTokenError',
  'MissingScopesError',
  'MyAccountApiError',
  'NetworkError',
  'PasskeyChallengeError',
  'PasskeyError',
  'PasskeyGetTokenError',
  'PasskeyRegisterError',
  'PasskeyVerificationRequiredError',
  'PopupCancelledError',
  'PopupOpenError',
  'PopupTimeoutError',
  'RefreshTokenMode',
  'TimeoutError',
  'UseDpopNonceError',
] as const;

const OWN_EXPORTS = [
  'OAuthError',
  'RequireAuth',
  'SolidAuthProvider',
  'useEnterpriseConnect',
  'useSolidAuth',
  'withAuthenticationRequired',
] as const;

describe('package entry point', () => {
  // Removing or renaming a runtime export is a breaking change: update this
  // list deliberately, together with the version.
  it('exposes exactly the public runtime API', () => {
    expect(Object.keys(pkg).sort()).toEqual([...SDK_EXPORTS, ...OWN_EXPORTS].sort());
  });

  // The same object, not a copy: `instanceof` on SDK errors must match.
  it.each(SDK_EXPORTS)('re-exports the SDK’s own %s', (name) => {
    expect(pkg[name]).toBe(spa[name]);
  });
});
