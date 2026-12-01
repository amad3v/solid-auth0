import type { SolidAuthContextType, SolidAuthProviderProps } from '../src';
import type { Auth0Client } from '@auth0/auth0-spa-js';
import type { Mock } from 'vitest';

import { User } from '@auth0/auth0-spa-js';
import { render } from '@solidjs/testing-library';
import { vi } from 'vitest';

import { SolidAuthProvider, useSolidAuth } from '../src';

export const USER: User = Object.assign(new User(), {
  sub: 'auth0|123',
  name: 'Ada',
  email: 'ada@example.com',
});

type AsyncMethods = Pick<
  Auth0Client,
  | 'checkSession'
  | 'connectAccountWithRedirect'
  | 'customTokenExchange'
  | 'generateDpopProof'
  | 'getDpopNonce'
  | 'getIdTokenClaims'
  | 'getTokenSilently'
  | 'getTokenWithPopup'
  | 'getUser'
  | 'handleRedirectCallback'
  | 'isAuthenticated'
  | 'loginWithCustomTokenExchange'
  | 'loginWithPopup'
  | 'loginWithRedirect'
  | 'logout'
  | 'revokeRefreshToken'
  | 'setDpopNonce'
>;

export type FakeClient = { [K in keyof AsyncMethods]: Mock } & {
  createFetcher: Mock;
  getConfiguration: Mock;
  passkey: Record<keyof SolidAuthContextType['passkey'], Mock>;
  mfa: object;
  myAccount: object;
  anonymous: object;
  /** Sets the user returned by `getUser` (i.e. the SDK's cached session). */
  setUser: (user: User | undefined) => void;
};

/**
 * A stand-in for `Auth0Client` whose `getUser` reflects a mutable session, so
 * tests can simulate the SDK establishing or clearing a session.
 */
export const createFakeClient = (initialUser?: User): FakeClient => {
  let user = initialUser;
  const fake: FakeClient = {
    setUser: (next) => {
      user = next;
    },
    getUser: vi.fn(() => Promise.resolve(user)),
    isAuthenticated: vi.fn(() => Promise.resolve(!!user)),
    checkSession: vi.fn(() => Promise.resolve()),
    handleRedirectCallback: vi.fn(() =>
      Promise.resolve({ response_type: 'code', appState: undefined }),
    ),
    loginWithRedirect: vi.fn(() => Promise.resolve()),
    loginWithPopup: vi.fn(() => Promise.resolve()),
    logout: vi.fn(() => {
      user = undefined;
      return Promise.resolve();
    }),
    getTokenSilently: vi.fn(() => Promise.resolve('access-token')),
    getTokenWithPopup: vi.fn(() => Promise.resolve('popup-token')),
    getIdTokenClaims: vi.fn(() => Promise.resolve({ __raw: 'id-token', sub: user?.sub })),
    connectAccountWithRedirect: vi.fn(() => Promise.resolve()),
    revokeRefreshToken: vi.fn(() => Promise.resolve()),
    loginWithCustomTokenExchange: vi.fn(() => Promise.resolve({ access_token: 'cte' })),
    customTokenExchange: vi.fn(() => Promise.resolve({ access_token: 'delegated' })),
    getDpopNonce: vi.fn(() => Promise.resolve('nonce')),
    setDpopNonce: vi.fn(() => Promise.resolve()),
    generateDpopProof: vi.fn(() => Promise.resolve('proof')),
    createFetcher: vi.fn(() => ({ fetchWithAuth: vi.fn() })),
    getConfiguration: vi.fn(() => ({ domain: 'tenant.auth0.com', clientId: 'client-id' })),
    passkey: {
      signup: vi.fn(() => Promise.resolve({ access_token: 'pk' })),
      login: vi.fn(() => Promise.resolve({ access_token: 'pk' })),
      continueSignup: vi.fn(() => Promise.resolve({ access_token: 'pk' })),
      getTokenWithPasskey: vi.fn(() => Promise.resolve({ access_token: 'pk' })),
      getSignupChallenge: vi.fn(() => Promise.resolve({ challenge: 'signup' })),
      getLoginChallenge: vi.fn(() => Promise.resolve({ challenge: 'login' })),
    },
    mfa: { kind: 'mfa' },
    myAccount: { kind: 'myAccount' },
    anonymous: { kind: 'anonymous' },
  };
  return fake;
};

/**
 * Renders a provider around a probe component and returns the context the
 * probe received.
 */
export const renderAuth = (props: Partial<SolidAuthProviderProps> = {}) => {
  let auth: SolidAuthContextType | undefined;
  const Probe = () => {
    auth = useSolidAuth();
    return null;
  };
  const result = render(() => (
    <SolidAuthProvider {...props}>
      <Probe />
    </SolidAuthProvider>
  ));
  if (!auth) throw new Error('Probe did not render');
  return { auth, ...result };
};

/** Renders with a fake client and waits for initialisation to settle. */
export const renderReady = async (
  client: FakeClient,
  props: Partial<SolidAuthProviderProps> = {},
) => {
  const rendered = renderAuth({ client: client as unknown as Auth0Client, ...props });
  await vi.waitFor(() => {
    if (rendered.auth.state.isLoading) throw new Error('still loading');
  });
  return rendered;
};

export const setUrl = (pathAndQuery: string) => {
  window.history.replaceState({}, '', pathAndQuery);
};
