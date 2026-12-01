/**
 * The app driven by the end-to-end tests: a home page with the auth actions
 * and a `/protected` page behind `<RequireAuth>`. It imports `solid-auth0`,
 * which the e2e Vite config resolves to the built `dist/`.
 */
import type { AppState } from 'solid-auth0';

import { createSignal, Match, Show, Switch } from 'solid-js';
import { render } from 'solid-js/web';

import { RequireAuth, SolidAuthProvider, useSolidAuth } from 'solid-auth0';

const env = import.meta.env as Record<string, string | undefined>;
const setting = (name: string): string => {
  const value = env[name];
  if (!value) throw new Error(`${name} is missing: run e2e/setup-tenant.ts first.`);
  return value;
};

const [path, setPath] = createSignal(window.location.pathname);

const onRedirectCallback = (appState: AppState) => {
  const to = appState.returnTo ?? '/';
  window.history.replaceState({}, '', to);
  setPath(new URL(to, window.location.origin).pathname);
};

/** Reads the `aud` claim of a JWT access token, for display only. */
const audienceOf = (token: string): string => {
  const payload = token.split('.')[1] ?? '';
  const claims = JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/'))) as {
    aud: string | string[];
  };
  return ([] as string[]).concat(claims.aud).join(' ');
};

const Home = () => {
  const auth = useSolidAuth();
  const [audience, setAudience] = createSignal('');

  const showTokenAudience = async () => {
    const token = await auth.getToken();
    setAudience(token ? audienceOf(token) : 'no token');
  };

  return (
    <Show when={!auth.state.isLoading} fallback={<p data-testid="status">loading</p>}>
      <Show
        when={auth.state.isAuthenticated}
        fallback={
          <>
            <p data-testid="status">anonymous</p>
            <button type="button" onClick={() => void auth.login()}>
              Log in
            </button>
            <button type="button" onClick={() => void auth.loginWithPopup()}>
              Log in with popup
            </button>
          </>
        }
      >
        <p data-testid="status">signed in as {auth.state.user?.email}</p>
        <button type="button" onClick={() => void showTokenAudience()}>
          Get token
        </button>
        <output data-testid="token-audience">{audience()}</output>
        <button
          type="button"
          onClick={() => void auth.logout({ logoutParams: { returnTo: window.location.origin } })}
        >
          Log out
        </button>
      </Show>
      <p data-testid="error">{auth.state.error?.message}</p>
    </Show>
  );
};

const App = () => (
  <SolidAuthProvider
    options={{
      domain: setting('VITE_AUTH0_DOMAIN'),
      clientId: setting('VITE_AUTH0_CLIENT_ID'),
      authorizationParams: {
        redirect_uri: window.location.origin,
        audience: setting('VITE_AUTH0_AUDIENCE'),
      },
      // Keeps the session across reloads without third-party cookies.
      useRefreshTokens: true,
      cacheLocation: 'localstorage',
    }}
    onRedirectCallback={onRedirectCallback}
  >
    <Switch fallback={<Home />}>
      <Match when={path() === '/protected'}>
        <RequireAuth fallback={<p data-testid="status">redirecting</p>}>
          <p data-testid="secret">protected content</p>
        </RequireAuth>
      </Match>
    </Switch>
  </SolidAuthProvider>
);

const root = document.getElementById('root');
if (!root) throw new Error('#root not found');
render(() => <App />, root);
