import type { RedirectLoginOptions } from './types';
import type { IsFederatedDomainOptions } from '@auth0/auth0-spa-js';

import { isFederatedDomain as spaIsFederatedDomain } from '@auth0/auth0-spa-js';

import { useSolidAuth } from './provider';

/**
 * The helpers returned by {@link useEnterpriseConnect}.
 * @category Enterprise Connect
 */
export interface EnterpriseConnect {
  /**
   * Runs WebFinger domain discovery for the given email domain against the
   * Auth0 domain configured on the {@link SolidAuthProvider}. Resolves `true`
   * only if the domain is managed by Auth0 for enterprise SSO. This is a
   * routing hint, not a security control: it resolves `false` on any lookup
   * failure, and rejects only when the Auth0 client is unavailable.
   * @param emailDomain - The domain part of the user's email, e.g. `acme.com`.
   * @param options - Lookup options, e.g. a `customFetch` implementation.
   */
  isFederatedDomain: (emailDomain: string, options?: IsFederatedDomainOptions) => Promise<boolean>;

  /**
   * Starts the enterprise SSO redirect, passing `email` as `login_hint` so
   * Home Realm Discovery can resolve the connection and organization. Other
   * `authorizationParams` are preserved.
   * @param email - The user's email address.
   * @param options - Additional redirect options.
   */
  loginWithSSO: (email: string, options?: RedirectLoginOptions) => Promise<void>;
}

/**
 * Helpers for the Enterprise Connect flow: check whether an email domain is
 * federated, then send the user straight to their identity provider.
 * Must be used within a {@link SolidAuthProvider}.
 * @returns The {@link EnterpriseConnect} helpers.
 * @category Enterprise Connect
 * @example
 * ```tsx
 * const { isFederatedDomain, loginWithSSO } = useEnterpriseConnect();
 *
 * const onSubmit = async (email: string) => {
 *   const domain = email.split('@')[1] ?? '';
 *   if (await isFederatedDomain(domain)) {
 *     await loginWithSSO(email);
 *   } else {
 *     showPasswordField();
 *   }
 * };
 * ```
 */
export const useEnterpriseConnect = (): EnterpriseConnect => {
  const auth = useSolidAuth();

  return {
    // `async` so a missing client rejects instead of throwing synchronously.
    isFederatedDomain: async (emailDomain, options) =>
      spaIsFederatedDomain(auth.getConfiguration().domain, emailDomain, options),

    loginWithSSO: (email, options) =>
      auth.login({
        ...options,
        authorizationParams: { ...options?.authorizationParams, login_hint: email },
      }),
  };
};
