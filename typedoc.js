/** @type {Partial<import('typedoc').TypeDocOptions>} */
const config = {
  name: 'solid-auth0',
  entryPoints: ['./src/index.ts'],
  tsconfig: './tsconfig.lib.json',
  out: './docs',
  readme: './README.md',
  excludePrivate: true,
  excludeInternal: true,
  hideGenerator: true,
  visibilityFilters: {
    protected: false,
    inherited: true,
    external: true,
  },
  highlightLanguages: ['typescript', 'javascript', 'tsx', 'jsx', 'bash', 'json'],
  // One warning is expected and cannot be fixed here: the SDK's own comment on
  // `Auth0ClientOptions.enterpriseConnect` links to `isFederatedDomain`, which
  // the SDK does not import in that file, so the link has no target.
  externalSymbolLinkMappings: {
    '@auth0/auth0-spa-js': {
      Auth0Client: 'https://auth0.github.io/auth0-spa-js/classes/Auth0Client.html',
    },
    // Linked from `AnonymousSessionError`'s docs; the package has no hosted API docs.
    '@auth0/auth0-auth-js': {
      'AnonymousSessionClient.getAccessToken': 'https://github.com/auth0/auth0-auth-js',
    },
  },
};

export default config;
