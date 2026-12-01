/**
 * API docs (`pnpm build:docs`). Generated into `docs/`, which is not committed:
 * `.github/workflows/docs.yml` builds and publishes them to GitHub Pages for
 * every release tag.
 * @type {Partial<import('typedoc').TypeDocOptions>}
 */
const config = {
  name: 'solid-auth0',
  includeVersion: true,
  entryPoints: ['./src/index.ts'],
  tsconfig: './tsconfig.lib.json',
  out: './docs',
  readme: './README.md',
  hostedBaseUrl: 'https://amad3v.github.io/solid-auth0/',
  navigationLinks: {
    GitHub: 'https://github.com/amad3v/solid-auth0',
    npm: 'https://www.npmjs.com/package/solid-auth0',
  },
  excludePrivate: true,
  excludeInternal: true,
  hideGenerator: true,
  searchInComments: true,
  // List the library's own API first, by topic, with the SDK's re-exports after
  // it under the categories the SDK gives them (e.g. "Errors"); the plugin
  // categorises the re-exports the SDK leaves uncategorised.
  plugin: ['./config/typedoc-categories.js'],
  categorizeByGroup: false,
  categoryOrder: ['Provider', 'Route Protection', 'Enterprise Connect', 'Errors', '*'],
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
