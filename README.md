# solid-auth0

---

> ⚠️ Warning: **This library is not thoroughly tested.** Use it at your own risk, especially in production environments. Contributions and feedback are welcome to improve the library's reliability and functionality.

---

`solid-auth0` is a lightweight, SolidJS wrapper for the [`auth0-spa-js`](https://github.com/auth0/auth0-spa-js).

This library is designed to integrate Auth0 authentication capabilities while leveraging SolidJS's reactivity.

## Features

- **Fine-Grained Reactivity**: Uses SolidJS Store for atomic state updates.
- **Auto-Sync Engine**: Automatically synchronises the UI state after logins, logouts, and token refreshes.
- **Lightweight**: Zero bloat—only exports what you actually need to build a Solid app

## Installation

```bash
pnpm add solid-auth0
```

## Usage Example

Wrap your application in the `SolidAuthProvider` and pass the SDK configuration through the `options` prop. Upgrading from 2.x? See [Migrating from 2.x](#migrating-from-2x).

```tsx
/* @refresh reload */
import { Auth0ClientOptions, SolidAuthProvider, useSolidAuth } from 'solid-auth0';
import { MyComponent } from './MyComponent';
import { render } from 'solid-js/web';

const root = document.getElementById('root');

if (import.meta.env.DEV && !(root instanceof HTMLElement)) {
  throw new Error(
    'Root element not found. Did you forget to add it to your index.html? Or maybe the id attribute got misspelled?',
  );
}

const options: Auth0ClientOptions = {
  domain: import.meta.env.VITE_APP_DOMAIN,
  clientId: import.meta.env.VITE_APP_CLIENT_ID,
  authorizationParams: {
    audience: import.meta.env.VITE_APP_AUDIENCE,
    redirect_uri: window.location.origin,
    max_age: 12 * 3600,
    ui_locales: 'en',
  },
};

render(
  () => (
    <SolidAuthProvider options={options}>
      <MyComponent />
    </SolidAuthProvider>
  ),
  root!,
);
```

### Consuming Auth State

Use the `useSolidAuth` hook to access the reactive state and authentication methods.

```tsx
const MyComponent: Component = () => {
  const { state, login, logout } = useSolidAuth();

  return (
    <Show when={!state.isLoading} fallback={<p>Checking session...</p>}>
      <Show when={state.isAuthenticated} fallback={<button onClick={() => login()}>Log In</button>}>
        <div>
          <span>Welcome, {state.user?.name}</span>
          <img src={state.user?.picture} width="30" style={{ 'border-radius': '50%' }} />
          <button type="button" onClick={() => logout()}>
            Log Out
          </button>
        </div>
      </Show>
    </Show>
  );
};
```

### Protecting Routes

`<RequireAuth>` renders its children only for authenticated users. Once the session check has finished, anonymous visitors are sent to the login page with `appState.returnTo` set to the current path and query string:

```tsx
import { RequireAuth } from 'solid-auth0';

<Route
  path="/profile"
  component={() => (
    <RequireAuth fallback={<p>Redirecting to login…</p>}>
      <Profile />
    </RequireAuth>
  )}
/>;
```

The default `onRedirectCallback` restores `returnTo` with `history.replaceState`. With a router, navigate to it instead so the router sees the change:

```tsx
const navigate = useNavigate();

<SolidAuthProvider
  options={options}
  onRedirectCallback={(appState) => navigate(appState.returnTo ?? '/')}
>
  ...
</SolidAuthProvider>;
```

Props (all optional):

- `fallback`: rendered while the session is checked and while redirecting.
- `returnTo`: a string or a function returning one; defaults to the current path and query string.
- `onBeforeAuthentication`: runs (and is awaited) before the redirect, e.g. for analytics.
- `loginOptions`: extra `login()` options; its `appState` is merged with `returnTo`.

`withAuthenticationRequired(Component, options)` wraps a component the same way, with `onRedirecting: () => JSX` in place of `fallback`:

```tsx
const ProtectedProfile = withAuthenticationRequired(Profile, {
  onRedirecting: () => <p>Redirecting to login…</p>,
  returnTo: '/profile',
});
```

### Waiting for Auth with Suspense

`ready` is a resource that settles once initialisation (redirect handling or the session check) has finished. Read it under `<Suspense>` to hold rendering until the auth state is known. If initialisation fails, reading it throws the error (also in `state.error`) to the nearest `<ErrorBoundary>`:

```tsx
const auth = useSolidAuth();

<ErrorBoundary fallback={(err) => <p>{err.message}</p>}>
  <Suspense fallback={<Spinner />}>
    <Show when={auth.ready()}>
      <Profile />
    </Show>
  </Suspense>
</ErrorBoundary>;
```

If initialisation failed and the app later becomes authenticated another way (e.g. `loginWithPopup`), the session is checked once more and `ready` settles again with the result. `ready` never loads on the server, so SSR (including `renderToStringAsync`) does not wait for it.

### Enterprise Connect

`useEnterpriseConnect()` checks whether an email domain uses enterprise SSO and sends the user straight to their identity provider:

```tsx
import { useEnterpriseConnect } from 'solid-auth0';

const { isFederatedDomain, loginWithSSO } = useEnterpriseConnect();

const onSubmit = async (email: string) => {
  const domain = email.split('@')[1] ?? '';
  if (await isFederatedDomain(domain)) {
    await loginWithSSO(email);
  } else {
    showPasswordField();
  }
};
```

- `isFederatedDomain(emailDomain, options?)`: WebFinger discovery against the provider's Auth0 domain. Resolves `false` on any lookup failure; it is a routing hint, not a security control. `options` accepts `customFetch` and `telemetry`.
- `loginWithSSO(email, options?)`: `login()` with `email` as `authorizationParams.login_hint`; other options are kept.

### `AuthOptions` Interface

You can configure the authentication options by passing an object of type [`Auth0ClientOptions`](https://auth0.github.io/auth0-spa-js/interfaces/Auth0ClientOptions.html) to the `SolidAuthProvider`. This object includes settings like `domain`, `clientId`, and `authorizationParams`.

## API Reference

### `state` Object (Reactive Store)

The `state` object provided by `useSolidAuth()` contains:

- user: The authenticated user object (or null).
- isAuthenticated: Boolean indicating if the session is active.
- isLoading: `true` while the SDK initialises / processes a redirect, and during `loginWithPopup`.
- error: The last authentication error (an `OAuthError` or an `auth0-spa-js` error class), or `null`.

`useSolidAuth<TUser>()` accepts a user type to type custom claims on `state.user`.

### Provider props

- `options`: [`Auth0ClientOptions`](https://auth0.github.io/auth0-spa-js/interfaces/Auth0ClientOptions.html).
- `client`: an existing `Auth0Client` (takes precedence over `options`), handy for sharing one client with router guards.
- `onRedirectCallback(appState, user)`: called after a redirect is handled. `appState.response_type` is `code` or `connect_code`; for Connected Accounts the result is in `appState.connectedAccount`. Defaults to cleaning the URL with `history.replaceState`.
- `skipRedirectCallback`: ignore `code`/`state` params that belong to another OAuth flow.

The client is created once when the provider mounts; later changes to these props are not observed.

### Methods

- `login(options?)`: Redirect to Auth0 Login.
- `loginWithPopup(options?, config?)`: Open Auth0 Login in a popup (throws on failure, also stored in `state.error`).
- `logout(options?)`: Log out the user. With `openUrl: false` or a custom `openUrl` function, the state is cleared immediately.
- `getToken(options?)`: Get an Access Token silently (cached). Pass `detailedResponse: true` for the full response.
- `getTokenWithPopup(options?, config?)`: Get an Access Token via popup.
- `getIdTokenClaims()`: Read the ID token claims.
- `handleRedirectCallback(url?)`: Manually process a redirect (the provider does it automatically).
- `connectAccountWithRedirect(options)`: Start a Connected Accounts flow.
- `revokeRefreshToken(options?)`: Revoke the refresh token.
- `loginWithCustomTokenExchange(options)` / `customTokenExchange(options)`: Custom Token Exchange, with or without establishing a session.
- `getDpopNonce`, `setDpopNonce`, `generateDpopProof`, `createFetcher`: DPoP helpers and an authenticated `fetch` wrapper.
- `getConfiguration()`: The configured `domain` and `clientId`.
- `mfa`, `myAccount`, `anonymous`: The SDK's MFA, My Account and anonymous-session API clients.
- `passkey`: Passkey `signup` / `login` / `continueSignup` / `getTokenWithPasskey` (state is synced afterwards) and challenge helpers.
- `changePassword(emailOrOptions?)`: Ask Auth0 to email a password reset link. Accepts an email or `{ email?, connection?, organization? }`; defaults to the current user's email and the `Username-Password-Authentication` connection. Works for logged-out users when an email is given.
- `client()`: The underlying `Auth0Client` (`undefined` during SSR or if it failed to construct).
- `ready`: A resource that settles when initialisation finishes; see [Waiting for Auth with Suspense](#waiting-for-auth-with-suspense).

During server-side rendering no client is created and `state.isLoading` stays `true`; methods reject if called on the server.

### Errors

The library exports an `OAuthError` class plus the `auth0-spa-js` error classes (`GenericError`, `MfaRequiredError`, `NetworkError`, `PopupCancelledError`, `PopupTimeoutError`, ...):

```js
if (state.error instanceof OAuthError) {
  console.error(state.error.error_description);
}
```

## Migrating from 2.x

- **ESM only.** The UMD and CommonJS builds are gone. Bundlers (Vite, SolidStart, Rspack, webpack 5) and Vitest are unaffected. On Node, `require('solid-auth0')` works through native `require(esm)`.
- **Node.js 22 or later** (`engines.node >=22`).
- **`solid-js` peer range is `^1.9.0`.** Solid 2 is not supported yet.
- **Methods reject when there is no client.** Previously they resolved `undefined` during SSR, after a failed initialisation, or when called before initialisation finished. The client is now created synchronously, so calls made before initialisation finishes run normally, and calls on the server or after the client failed to construct reject. Add a `catch` where you relied on the silent no-op.
- **Initialisation errors are reported.** A failure (for example `crypto.subtle` missing on an insecure origin) now sets `state.error` and `isLoading: false`, instead of leaving `isLoading: true` forever.
- **`onRedirectCallback` always receives an `AppState` object**, never `undefined`: `(appState: AppState, user?: User) => void`. Drop `appState?.` guards if you like. It also carries `response_type` and, for Connected Accounts, `connectedAccount`.
- **`changePassword('')` no longer falls back to the user's email.** Only an omitted email (`undefined`) does, so an empty form field cannot send a reset to someone else. It also accepts `{ email?, connection?, organization? }` now, and works for logged-out users when an email is given.

## Development

Requires Node.js 22+ and pnpm (version pinned in `package.json#packageManager`).

```bash
pnpm test        # Vitest: DOM tests (jsdom), SSR tests (Node, Solid's server build) and type tests;
                 # the Auth0 SDK is faked, no tenant needed
pnpm test:coverage  # the same with V8 coverage and minimum thresholds
pnpm typecheck   # tsc -b over library, tests and tooling configs
pnpm lint        # ESLint (type-aware)
pnpm build       # tsdown: ESM + .d.ts, validated with publint and attw
pnpm test:dist   # build, then test the built package: import/require via `exports`, SSR, jsdom
pnpm check       # all of the above plus a Prettier check
```

### End-to-end tests

`e2e/` drives a small Solid app built on the packaged library through real Auth0 logins with Playwright: redirect and popup login, an API access token, session restore after a reload, logout, and `RequireAuth`. They need a network connection and an Auth0 tenant, so `pnpm check` does not run them.

1. Get a Management API token for a **development** tenant (Dashboard → Applications → APIs → Auth0 Management API → API Explorer).
2. Provision the tenant. This creates or updates a SPA application and an API named `solid-auth0 e2e`, enables the `Username-Password-Authentication` connection for the application and creates a test user with a random password. The settings are written to `.env.e2e.local` (git-ignored); re-running it is safe and resets the password.

   ```bash
   AUTH0_DOMAIN=your-tenant.eu.auth0.com AUTH0_MGMT_TOKEN=… node e2e/setup-tenant.ts
   ```

3. Install the browser once, then run the tests:

   ```bash
   pnpm exec playwright install chromium
   pnpm test:e2e    # builds, serves e2e/app on http://localhost:5173 and runs Playwright
   ```

## License

This project is licensed under the MIT License - see the [LICENSE](./LICENSE) file for details.

## Disclaimer

This library was developed for personal projects. It may not meet the quality or stability standards required for high-stakes production environments. Contributions are highly encouraged!
