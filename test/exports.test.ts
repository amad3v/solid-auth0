import * as spa from '@auth0/auth0-spa-js';
import { describe, expect, it } from 'vitest';

import * as pkg from '../src';

/** Re-exported unchanged from `@auth0/auth0-spa-js`. */
const SDK_EXPORTS = [
  'Auth0Client',
  'AuthenticationError',
  'ConnectError',
  'GenericError',
  'InMemoryCache',
  'InvalidConfigurationError',
  'LocalStorageCache',
  'MfaRequiredError',
  'MissingRefreshTokenError',
  'MissingScopesError',
  'NetworkError',
  'PasskeyVerificationRequiredError',
  'PopupCancelledError',
  'PopupOpenError',
  'PopupTimeoutError',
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

  it.each(SDK_EXPORTS)('re-exports the SDK’s own %s, so instanceof checks match', (name) => {
    expect(pkg[name]).toBe(spa[name]);
  });
});
