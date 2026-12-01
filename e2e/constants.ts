/** Port of the e2e app's dev server; also registered on the Auth0 client. */
export const E2E_PORT = 5173;

/** Origin of the e2e app: callback, logout and web origin URL on the Auth0 client. */
export const E2E_ORIGIN = `http://localhost:${String(E2E_PORT)}`;
