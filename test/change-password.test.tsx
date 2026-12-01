import { beforeEach, describe, expect, it, vi } from 'vitest';

import { createFakeClient, renderReady, setUrl, USER } from './helpers';

const fetchMock = vi.fn();

beforeEach(() => {
  setUrl('/');
  fetchMock.mockReset().mockResolvedValue(new Response('ok', { status: 200 }));
  vi.stubGlobal('fetch', fetchMock);
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
});

const lastRequest = () => {
  const [url, init] = fetchMock.mock.lastCall as [string, RequestInit];
  return { url, init, body: JSON.parse(init.body as string) as Record<string, unknown> };
};

describe('changePassword', () => {
  it("defaults to the authenticated user's email and the default DB connection", async () => {
    const { auth } = await renderReady(createFakeClient(USER));

    await expect(auth.changePassword()).resolves.toBe(true);

    const { url, init, body } = lastRequest();
    expect(url).toBe('https://tenant.auth0.com/dbconnections/change_password');
    expect(init.method).toBe('POST');
    expect(body).toEqual({
      client_id: 'client-id',
      email: USER.email,
      connection: 'Username-Password-Authentication',
    });
  });

  it('works for logged-out users when an email is given ("forgot password")', async () => {
    const { auth } = await renderReady(createFakeClient());

    await expect(auth.changePassword('someone@example.com')).resolves.toBe(true);
    expect(lastRequest().body.email).toBe('someone@example.com');
  });

  it('accepts connection and organization overrides', async () => {
    const { auth } = await renderReady(createFakeClient(USER));

    await auth.changePassword({ connection: 'my-db', organization: 'org_1' });

    expect(lastRequest().body).toMatchObject({
      email: USER.email,
      connection: 'my-db',
      organization: 'org_1',
    });
  });

  it('handles domains configured with a scheme', async () => {
    const client = createFakeClient(USER);
    client.getConfiguration.mockReturnValue({
      domain: 'https://login.example.com/',
      clientId: 'c',
    });
    const { auth } = await renderReady(client);

    await auth.changePassword();

    expect(lastRequest().url).toBe('https://login.example.com/dbconnections/change_password');
  });

  it('returns false without a request when no email is available', async () => {
    const { auth } = await renderReady(createFakeClient());

    await expect(auth.changePassword()).resolves.toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('returns false when Auth0 rejects the request', async () => {
    fetchMock.mockResolvedValueOnce(new Response('bad connection', { status: 400 }));
    const { auth } = await renderReady(createFakeClient(USER));

    await expect(auth.changePassword()).resolves.toBe(false);
  });

  it('returns false on network failure', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    const { auth } = await renderReady(createFakeClient(USER));

    await expect(auth.changePassword()).resolves.toBe(false);
  });
});
