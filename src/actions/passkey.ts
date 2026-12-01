import type { ActionContext, PasskeyActions } from '../types';

import { loginError } from '../utils';

/**
 * Factory for passkey actions. Methods that issue tokens establish a session,
 * so they re-sync the store afterwards; challenge methods are pass-throughs.
 * @param {ActionContext} ctx - The internal library context.
 * @returns {PasskeyActions} Passkey helpers bound to the provider's client.
 * @internal
 */
export const createPasskeyActions = (ctx: ActionContext): PasskeyActions => ({
  signup: (options) => ctx.runAndSync((c) => c.passkey.signup(options), loginError),
  login: (options) => ctx.runAndSync((c) => c.passkey.login(options), loginError),
  continueSignup: (verification) =>
    ctx.runAndSync((c) => c.passkey.continueSignup(verification), loginError),
  getTokenWithPasskey: (options) =>
    ctx.runAndSync((c) => c.passkey.getTokenWithPasskey(options), loginError),
  getSignupChallenge: (options) => ctx.withClient((c) => c.passkey.getSignupChallenge(options)),
  getLoginChallenge: (options) => ctx.withClient((c) => c.passkey.getLoginChallenge(options)),
});
