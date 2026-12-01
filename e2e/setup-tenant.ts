/**
 * Provisions an Auth0 development tenant for the end-to-end tests and writes
 * the resulting settings to `.env.e2e.local` (git-ignored).
 *
 * Safe to re-run: resources are looked up by name and updated in place, and
 * the test user's password is reset to a new random value each time.
 *
 * Usage (the token needs the Management API scopes for clients, connections,
 * resource servers and users):
 *   AUTH0_DOMAIN=tenant.eu.auth0.com AUTH0_MGMT_TOKEN=… node e2e/setup-tenant.ts
 */
import { randomBytes } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { E2E_ORIGIN } from './constants.ts';

const CLIENT_NAME = 'solid-auth0 e2e';
const API_NAME = 'solid-auth0 e2e API';
const API_IDENTIFIER = 'https://solid-auth0-e2e.test/api';
const CONNECTION = 'Username-Password-Authentication';
const USER_EMAIL = 'solid-auth0-e2e@example.com';

const required = (name: string): string => {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is required.`);
  return value;
};

const domain = required('AUTH0_DOMAIN')
  .replace(/^https?:\/\//, '')
  .replace(/\/$/, '');
const token = required('AUTH0_MGMT_TOKEN');

const api = async <T>(method: string, path: string, body?: unknown): Promise<T> => {
  const response = await fetch(`https://${domain}/api/v2${path}`, {
    method,
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!response.ok) {
    throw new Error(
      `${method} ${path} failed: ${String(response.status)} ${await response.text()}`,
    );
  }
  return response.status === 204 ? (undefined as T) : ((await response.json()) as T);
};

interface Named {
  name: string;
}

/** Updates the resource with the given name, or creates it. */
const upsert = async <T extends Named>(
  collection: string,
  idKey: keyof T & string,
  settings: Named & Record<string, unknown>,
  createOnly: Record<string, unknown> = {},
): Promise<T> => {
  const existing = (await api<T[]>('GET', `/${collection}`)).find((r) => r.name === settings.name);
  if (!existing) return api<T>('POST', `/${collection}`, { ...settings, ...createOnly });
  return api<T>('PATCH', `/${collection}/${encodeURIComponent(String(existing[idKey]))}`, settings);
};

interface Client extends Named {
  client_id: string;
}
interface ResourceServer extends Named {
  id: string;
  identifier: string;
}
interface Connection extends Named {
  id: string;
}
interface UserRecord {
  user_id: string;
}

const client = await upsert<Client>('clients', 'client_id', {
  name: CLIENT_NAME,
  app_type: 'spa',
  oidc_conformant: true,
  token_endpoint_auth_method: 'none',
  grant_types: ['authorization_code', 'refresh_token'],
  callbacks: [E2E_ORIGIN],
  allowed_logout_urls: [E2E_ORIGIN],
  web_origins: [E2E_ORIGIN],
  allowed_origins: [E2E_ORIGIN],
  refresh_token: {
    rotation_type: 'rotating',
    expiration_type: 'expiring',
    leeway: 0,
    token_lifetime: 86_400,
    idle_token_lifetime: 3_600,
    infinite_token_lifetime: false,
    infinite_idle_token_lifetime: false,
  },
});

// The identifier cannot change after creation, so it is only sent on create.
const resourceServer = await upsert<ResourceServer>(
  'resource-servers',
  'id',
  {
    name: API_NAME,
    signing_alg: 'RS256',
    allow_offline_access: true,
    token_lifetime: 3_600,
    skip_consent_for_verifiable_first_party_clients: true,
  },
  { identifier: API_IDENTIFIER },
);

const connections = await api<Connection[]>(
  'GET',
  `/connections?name=${encodeURIComponent(CONNECTION)}`,
);
const connection = connections[0];
if (!connection) throw new Error(`Connection ${CONNECTION} not found.`);
await api('PATCH', `/connections/${connection.id}/clients`, [
  { client_id: client.client_id, status: true },
]);

// Long enough for any password policy, with every character class present.
const password = `${randomBytes(18).toString('base64url')}Aa1!`;
const [existingUser] = await api<UserRecord[]>(
  'GET',
  `/users-by-email?email=${encodeURIComponent(USER_EMAIL)}`,
);
if (existingUser) {
  await api('PATCH', `/users/${encodeURIComponent(existingUser.user_id)}`, {
    password,
    connection: CONNECTION,
  });
} else {
  await api('POST', '/users', {
    connection: CONNECTION,
    email: USER_EMAIL,
    password,
    email_verified: true,
    name: 'E2E User',
  });
}

const envFile = join(import.meta.dirname, '..', '.env.e2e.local');
writeFileSync(
  envFile,
  [
    '# Written by e2e/setup-tenant.ts. Contains a test password: never commit.',
    `VITE_AUTH0_DOMAIN=${domain}`,
    `VITE_AUTH0_CLIENT_ID=${client.client_id}`,
    `VITE_AUTH0_AUDIENCE=${resourceServer.identifier}`,
    `E2E_USERNAME=${USER_EMAIL}`,
    `E2E_PASSWORD=${password}`,
    '',
  ].join('\n'),
  { mode: 0o600 },
);

console.log(`Tenant ready: client ${client.client_id}, API ${resourceServer.identifier}.`);
console.log(`Settings written to ${envFile}.`);
