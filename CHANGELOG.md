# Changelog

All notable changes to `solid-auth0` are listed here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [3.0.0] - 2026-12-02

The library now covers what Auth0's `auth0-react` 2.30 offers, built on `auth0-spa-js` 2.31. The breaking changes are summarised, with upgrade steps, in the README's [Migrating from 2.x](./README.md#migrating-from-2x) section.

### Breaking

- The package is ESM only: the UMD and CommonJS builds are removed. Bundlers and Vitest are unaffected; on Node, `require('solid-auth0')` works through native `require(esm)`.
- Node.js 22 or later is required, and the `solid-js` peer range is `^1.9.0`.
- Methods reject when there is no Auth0 client (during server-side rendering, or after the client failed to construct) instead of resolving `undefined`. The client is now created synchronously, so calls made before initialisation finishes run normally.
- Initialisation errors are reported: `state.error` is set and `state.isLoading` becomes `false`, instead of loading forever.
- `onRedirectCallback` always receives an `AppState` object, never `undefined`.
- `changePassword('')` no longer falls back to the signed-in user's email; only an omitted email does.

### Added

- `<RequireAuth>` and `withAuthenticationRequired` protect routes: anonymous visitors are sent to login and brought back to the page they wanted.
- `useEnterpriseConnect()`, with `isFederatedDomain` and `loginWithSSO`, sends users of an enterprise SSO domain straight to their identity provider.
- `ready`, a resource that settles when initialisation finishes, for `<Suspense>` and `<ErrorBoundary>`. After a failed initialisation, the session is checked again once the app becomes authenticated another way.
- New methods on `useSolidAuth()`: `getIdTokenClaims`, `handleRedirectCallback`, `connectAccountWithRedirect` (Connected Accounts), `revokeRefreshToken`, `loginWithCustomTokenExchange` and `customTokenExchange`, the DPoP helpers `getDpopNonce`, `setDpopNonce`, `generateDpopProof` and `createFetcher`, `getConfiguration`, and the SDK's `mfa`, `myAccount`, `anonymous` and `passkey` clients (passkey logins sync the auth state).
- `getToken` is typed per call: `getToken({ detailedResponse: true })` resolves to the full token response, other calls to the access token.
- A `client` provider prop to pass an existing `Auth0Client`, for example one shared with router guards.
- `onRedirectCallback` receives `appState.response_type` and, for Connected Accounts, `appState.connectedAccount`.
- `useSolidAuth<TUser>()` types custom claims on `state.user`.
- `changePassword` accepts `{ email?, connection?, organization? }` and works for logged-out users when given an email.
- `state.isLoading` is `true` during `loginWithPopup`.
- Re-exports of every `auth0-spa-js` error class (including the MFA, passkey, My Account and anonymous-session errors), `Auth0Client`, `InMemoryCache`, `LocalStorageCache`, `RefreshTokenMode`, and the SDK's option and result types, so apps need not import the SDK directly.

### Fixed

- `solid-js/store` was bundled into the package, giving it a second store runtime; all `solid-js` imports are now external.
- A failure to read the user during initialisation was erased: the app looked anonymous, `ready` resolved and `onRedirectCallback` ran. It now fails initialisation.
- Redirects carrying `?error=`, and Connected Accounts redirects (`connect_code`), are detected.
- The auth state is synced after `logout` with a custom `openUrl` and after every silent token request.
- Errors are normalised and cleared consistently.
- `changePassword` accepts a domain configured with a scheme.
- No client is created during server-side rendering.

### Changed

- `@auth0/auth0-spa-js` is upgraded to `^2.31.0`.
- The package is built with tsdown and checked with publint and Are the Types Wrong. It needs no Solid compiler plugin to consume.
- The API reference is published at <https://amad3v.github.io/solid-auth0/> for each release, grouped by topic, and is no longer committed to the repository.

## [2.1.0] - 2026-01-12

### Added

- `changePassword(email?)` asks Auth0 to email a password reset link through the Database Connections API, defaulting to the signed-in user's email.

## [2.0.0] - 2026-01-10

### Breaking

- The provider is rewritten on a Solid store for fine-grained reactivity. `AuthProvider` is now `SolidAuthProvider`, `useAuthContext` is now `useSolidAuth`, and `AuthContext` is no longer exported.
- The entry point exports only the library's own types, a few SDK option types and `OAuthError`; the SDK error classes are no longer re-exported.

## [1.0.9] - 2025-02-05

First published as 1.0.0 on 2025-01-28; 1.0.2 to 1.0.9 followed with reactivity and error-handling fixes.

- `AuthProvider`, `useAuthContext` and `AuthContext` wrap `auth0-spa-js` for Solid, with `OAuthError` and the SDK's error classes and option types re-exported.

[3.0.0]: https://github.com/amad3v/solid-auth0/compare/v2.1.0...v3.0.0
[2.1.0]: https://github.com/amad3v/solid-auth0/compare/v2.0.0...v2.1.0
[2.0.0]: https://github.com/amad3v/solid-auth0/compare/v1.0.3...v2.0.0
[1.0.9]: https://www.npmjs.com/package/solid-auth0/v/1.0.9
