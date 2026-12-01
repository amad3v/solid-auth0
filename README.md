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

Wrap your application in the SolidAuthProvider. Note that `v2.0.0` uses the options prop for configuration.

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
- `client()`: The underlying `Auth0Client` (`undefined` during SSR).

During server-side rendering no client is created and `state.isLoading` stays `true`; methods reject if called on the server.

### Errors

The library exports an `OAuthError` class plus the `auth0-spa-js` error classes (`GenericError`, `MfaRequiredError`, `PopupCancelledError`, `PopupTimeoutError`, ...):

```js
if (state.error instanceof OAuthError) {
  console.error(state.error.error_description);
}
```

## Development

Requires Node.js 22+ and pnpm (version pinned in `package.json#packageManager`).

```bash
pnpm test        # unit tests (Vitest + jsdom, the Auth0 SDK is faked: no tenant needed)
pnpm typecheck   # tsc -b over library, tests and tooling configs
pnpm lint        # ESLint (type-aware)
pnpm build       # tsdown: ESM + .d.ts, validated with publint and attw
pnpm check       # all of the above plus a Prettier check
```

## License

This project is licensed under the MIT License - see the [LICENSE](./LICENSE) file for details.

## Disclaimer

This library was developed for personal projects. It may not meet the quality or stability standards required for high-stakes production environments. Contributions are highly encouraged!
