import type {
  AppState,
  RequireAuthProps,
  SolidAuthContextType,
  SolidAuthProviderProps,
  User,
} from '../src';
import type { GetTokenSilentlyVerboseResponse } from '@auth0/auth0-spa-js';
import type { Component, Resource } from 'solid-js';

import { describe, expectTypeOf, it } from 'vitest';

import { useEnterpriseConnect, useSolidAuth, withAuthenticationRequired } from '../src';

/**
 * Type-level tests, checked by Vitest's typecheck mode (never executed).
 */
declare const auth: SolidAuthContextType;

describe('getToken overloads', () => {
  it('returns the access token by default', () => {
    expectTypeOf(auth.getToken()).resolves.toEqualTypeOf<string | undefined>();
    expectTypeOf(auth.getToken({ cacheMode: 'off' })).resolves.toEqualTypeOf<string | undefined>();
  });

  it('returns the full response with detailedResponse: true', () => {
    expectTypeOf(auth.getToken({ detailedResponse: true })).resolves.toEqualTypeOf<
      GetTokenSilentlyVerboseResponse | undefined
    >();
  });
});

describe('useSolidAuth', () => {
  it('types custom claims on state.user', () => {
    interface MyUser extends User {
      'https://example.com/roles': string[];
    }
    expectTypeOf(useSolidAuth<MyUser>)
      .returns.toHaveProperty('state')
      .toHaveProperty('user')
      .toEqualTypeOf<MyUser | null>();
  });

  it('exposes ready as a resource', () => {
    expectTypeOf(auth.ready).toEqualTypeOf<Resource<true>>();
  });
});

describe('SolidAuthProvider props', () => {
  it('always passes an AppState object to onRedirectCallback', () => {
    type Callback = NonNullable<SolidAuthProviderProps['onRedirectCallback']>;
    expectTypeOf<Parameters<Callback>[0]>().toEqualTypeOf<AppState>();
  });
});

describe('route guard', () => {
  it('keeps the wrapped component props', () => {
    const Profile: Component<{ id: string }> = () => null;
    expectTypeOf(withAuthenticationRequired(Profile)).toEqualTypeOf<Component<{ id: string }>>();
  });

  it('accepts returnTo as a string or a function', () => {
    expectTypeOf<{ returnTo: '/a' }>().toExtend<RequireAuthProps>();
    expectTypeOf<{ returnTo: () => string }>().toExtend<RequireAuthProps>();
    expectTypeOf<{ returnTo: number }>().not.toExtend<RequireAuthProps>();
  });
});

describe('useEnterpriseConnect', () => {
  it('resolves federation checks to a boolean', () => {
    expectTypeOf(useEnterpriseConnect)
      .returns.toHaveProperty('isFederatedDomain')
      .returns.toEqualTypeOf<Promise<boolean>>();
  });
});

describe('changePassword', () => {
  it('accepts an email or an options object', () => {
    expectTypeOf(auth.changePassword)
      .parameter(0)
      .toEqualTypeOf<
        string | { email?: string; connection?: string; organization?: string } | undefined
      >();
  });
});
