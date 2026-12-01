import type { EnterpriseConnect } from '../src';
import type * as Auth0Spa from '@auth0/auth0-spa-js';
import type { Auth0Client } from '@auth0/auth0-spa-js';

import { cleanup, render } from '@solidjs/testing-library';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { SolidAuthProvider, useEnterpriseConnect } from '../src';

import { createFakeClient, setUrl } from './helpers';

const isFederatedDomain = vi.hoisted(() =>
  vi.fn<(auth0Domain: string, emailDomain: string, options?: object) => Promise<boolean>>(),
);

vi.mock('@auth0/auth0-spa-js', async (importOriginal) => {
  const actual = await importOriginal<typeof Auth0Spa>();
  return { ...actual, isFederatedDomain };
});

beforeEach(() => {
  setUrl('/');
  isFederatedDomain.mockReset();
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
});

afterEach(cleanup);

const renderEnterprise = (client?: ReturnType<typeof createFakeClient>) => {
  let helpers: EnterpriseConnect | undefined;
  const Probe = () => {
    helpers = useEnterpriseConnect();
    return null;
  };
  render(() => (
    <SolidAuthProvider client={client as Auth0Client | undefined}>
      <Probe />
    </SolidAuthProvider>
  ));
  if (!helpers) throw new Error('Probe did not render');
  return helpers;
};

describe('useEnterpriseConnect', () => {
  it('checks the email domain against the configured Auth0 domain', async () => {
    isFederatedDomain.mockResolvedValueOnce(true);
    const { isFederatedDomain: check } = renderEnterprise(createFakeClient());

    const options = { customFetch: vi.fn<typeof fetch>() };

    await expect(check('acme.com', options)).resolves.toBe(true);
    expect(isFederatedDomain).toHaveBeenCalledWith('tenant.auth0.com', 'acme.com', options);
  });

  it('rejects instead of throwing when there is no client', async () => {
    const { isFederatedDomain: check } = renderEnterprise();

    await expect(check('acme.com')).rejects.toThrow(/requires either/);
    expect(isFederatedDomain).not.toHaveBeenCalled();
  });

  it('starts an SSO redirect with the email as login_hint, keeping other params', async () => {
    const client = createFakeClient();
    const { loginWithSSO } = renderEnterprise(client);

    await loginWithSSO('ada@acme.com', {
      appState: { returnTo: '/home' },
      authorizationParams: { scope: 'openid', login_hint: 'overridden' },
    });

    expect(client.loginWithRedirect).toHaveBeenCalledWith({
      appState: { returnTo: '/home' },
      authorizationParams: { scope: 'openid', login_hint: 'ada@acme.com' },
    });
  });
});
