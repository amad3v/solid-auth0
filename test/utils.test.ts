import { describe, expect, it } from 'vitest';

import { OAuthError } from '../src/error';
import {
  defaultOnRedirectCallback,
  domainUrl,
  hasAuthParams,
  loginError,
  tokenError,
  withBranding,
} from '../src/utils';

describe('hasAuthParams', () => {
  it.each([
    ['?code=abc&state=xyz', true],
    ['?state=xyz&code=abc', true],
    ['?connect_code=abc&state=xyz', true],
    ['?error=access_denied&error_description=nope&state=xyz', true],
    ['?code=abc', false],
    ['?state=xyz', false],
    ['?error=access_denied', false],
    ['?mycode=abc&state=xyz', false],
    ['?code=&state=xyz', false],
    ['', false],
  ])('%s -> %s', (search, expected) => {
    expect(hasAuthParams(search)).toBe(expected);
  });

  it('reads window.location.search by default', () => {
    window.history.replaceState({}, '', '/cb?code=1&state=2');
    expect(hasAuthParams()).toBe(true);
    window.history.replaceState({}, '', '/');
    expect(hasAuthParams()).toBe(false);
  });
});

describe('error normalisation', () => {
  it('passes Error instances through untouched', () => {
    const err = new TypeError('boom');
    expect(loginError(err)).toBe(err);
  });

  it('converts OAuth-shaped objects into OAuthError', () => {
    const err = tokenError({ error: 'login_required', error_description: 'Login required' });
    expect(err).toBeInstanceOf(OAuthError);
    expect(err).toMatchObject({ error: 'login_required', message: 'Login required' });
  });

  it('uses the code as message when no description is present', () => {
    const err = tokenError({ error: 'consent_required' });
    expect(err).toBeInstanceOf(OAuthError);
    expect(err.message).toBe('consent_required');
  });

  it('falls back to a generic message for unknown values', () => {
    expect(loginError('nope').message).toBe('Login failed');
    expect(tokenError(null).message).toBe('Get access token failed');
    expect(tokenError({ error: 42 }).message).toBe('Get access token failed');
  });
});

describe('domainUrl', () => {
  it.each([
    ['tenant.auth0.com', 'https://tenant.auth0.com'],
    ['https://tenant.auth0.com', 'https://tenant.auth0.com'],
    ['https://tenant.auth0.com/', 'https://tenant.auth0.com'],
    ['http://localhost:3000', 'http://localhost:3000'],
  ])('%s -> %s', (domain, expected) => {
    expect(domainUrl(domain)).toBe(expected);
  });
});

describe('withBranding', () => {
  it('stamps the library name/version without losing options', () => {
    const opts = withBranding({ domain: 'd', clientId: 'c', cacheLocation: 'localstorage' });
    expect(opts).toMatchObject({
      domain: 'd',
      clientId: 'c',
      cacheLocation: 'localstorage',
      auth0Client: { name: 'solid-auth0' },
    });
    expect(opts.auth0Client?.version).toMatch(/^\d+\.\d+\.\d+/);
  });
});

describe('defaultOnRedirectCallback', () => {
  it('replaces the URL with returnTo', () => {
    window.history.replaceState({}, '', '/callback?code=1&state=2');
    defaultOnRedirectCallback({ returnTo: '/dashboard' });
    expect(window.location.pathname + window.location.search).toBe('/dashboard');
  });

  it('strips the query string when there is no returnTo', () => {
    window.history.replaceState({}, '', '/callback?code=1&state=2');
    defaultOnRedirectCallback({});
    expect(window.location.pathname + window.location.search).toBe('/callback');
  });
});
