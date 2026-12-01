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
  externalSymbolLinkMappings: {
    '@auth0/auth0-spa-js': {
      Auth0Client: 'https://auth0.github.io/auth0-spa-js/classes/Auth0Client.html',
    },
  },
};

export default config;
