import type { Page } from '@playwright/test';

import { join } from 'node:path';

import { expect, test } from '@playwright/test';

import { E2E_ORIGIN } from './constants.ts';

const envFile = join(import.meta.dirname, '..', '.env.e2e.local');
try {
  process.loadEnvFile(envFile);
} catch (err) {
  throw new Error(`${envFile} not found: run e2e/setup-tenant.ts first.`, { cause: err });
}

const required = (name: string): string => {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is missing from ${envFile}.`);
  return value;
};
const username = required('E2E_USERNAME');
const password = required('E2E_PASSWORD');
const audience = required('VITE_AUTH0_AUDIENCE');

const status = (page: Page) => page.getByTestId('status');

/**
 * Completes Auth0's Universal Login (identifier + password on one page) and
 * waits until Auth0 redirects back to the app. Auth0 always asks for consent
 * when a localhost app requests an API, until the user has accepted once.
 */
const signInOnAuth0 = async (page: Page) => {
  await page.waitForURL((url) => url.pathname.startsWith('/u/login'));
  await page.locator('input[name="username"]').fill(username);
  await page.locator('input[name="password"]').fill(password);
  await page.locator('button[type="submit"][name="action"][value="default"]').click();

  // Fail fast with Auth0's own message (e.g. wrong password) instead of a test timeout.
  await page
    .waitForURL((url) => url.origin === E2E_ORIGIN || url.pathname.startsWith('/u/consent'), {
      timeout: 15_000,
    })
    .catch(async (err: unknown) => {
      if (page.isClosed()) throw err;
      const shown = await page.locator('[id^="error-element"]').allTextContents();
      throw new Error(`Auth0 login did not complete: ${shown.join(' ') || 'no error shown'}`, {
        cause: err,
      });
    });
  if (new URL(page.url()).pathname.startsWith('/u/consent')) {
    await page.locator('button[name="action"][value="accept"]').click();
  }
};

/** Logs in from the home page with a redirect. */
const logIn = async (page: Page) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
  await signInOnAuth0(page);
  await expect(status(page)).toHaveText(`signed in as ${username}`);
};

test('shows a visitor without a session as anonymous', async ({ page }) => {
  await page.goto('/');

  await expect(status(page)).toHaveText('anonymous');
  await expect(page.getByTestId('error')).toBeEmpty();
});

test('logs in with a redirect, cleans the URL and gets an API token', async ({ page }) => {
  await logIn(page);

  expect(page.url()).toBe(`${E2E_ORIGIN}/`);
  await page.getByRole('button', { name: 'Get token' }).click();
  await expect(page.getByTestId('token-audience')).toContainText(audience);
  await expect(page.getByTestId('error')).toBeEmpty();
});

test('restores the session after a reload', async ({ page }) => {
  await logIn(page);

  await page.reload();

  await expect(status(page)).toHaveText(`signed in as ${username}`);
  expect(new URL(page.url()).origin).toBe(E2E_ORIGIN);
});

test('logs out and stays logged out after a reload', async ({ page }) => {
  await logIn(page);

  await page.getByRole('button', { name: 'Log out' }).click();
  await expect(status(page)).toHaveText('anonymous');
  await page.reload();

  await expect(status(page)).toHaveText('anonymous');
});

test('RequireAuth sends a visitor to login and back to the page they wanted', async ({ page }) => {
  await page.goto('/protected?tab=2');
  await signInOnAuth0(page);

  await expect(page.getByTestId('secret')).toHaveText('protected content');
  expect(page.url()).toBe(`${E2E_ORIGIN}/protected?tab=2`);
});

test('logs in with a popup', async ({ page }) => {
  await page.goto('/');
  const popupOpened = page.waitForEvent('popup');
  await page.getByRole('button', { name: 'Log in with popup' }).click();
  const popup = await popupOpened;

  await signInOnAuth0(popup).catch((err: unknown) => {
    // The popup closes itself once Auth0 posts the result back.
    if (!popup.isClosed()) throw err;
  });

  await expect(status(page)).toHaveText(`signed in as ${username}`);
});
