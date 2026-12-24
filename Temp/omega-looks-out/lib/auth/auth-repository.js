"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.REQUIRES_EMAIL_CONFIRMATION = exports.GOOGLE_SIGN_IN_AVAILABLE = exports.USING_MOCK_AUTH = exports.AUTH_BACKEND = void 0;
exports.getAuthRepository = getAuthRepository;
const client_1 = require("../supabase/client");
const mock_auth_1 = require("./mock-auth");
const supabase_auth_1 = require("./supabase-auth");
/**
 * The switch that decides where accounts live.
 *
 * Default is the mock backend (accounts in this browser only) because Supabase
 * Auth is not switched on yet. To go live, enable email/password auth in the
 * Supabase dashboard and add this to `.env.local`, then restart:
 *
 *   NEXT_PUBLIC_AUTH_BACKEND=supabase
 *
 * Nothing else changes: the account page, the session plumbing and the forum's
 * author attribution all talk to the AuthRepository interface.
 *
 * One account exists on both backends - the house account debaser.site (see
 * `./builtin-account.ts`). The mock seeds it into the browser; Supabase wants it
 * created in the dashboard (Users -> Add user, address `admin1212@debaser.site`,
 * the password under "Auto Confirm User"), because Supabase Auth is what signs in
 * with a real address. Typing the identifier `ADMIN1212` keeps working either way:
 * `resolveSignInAddress` maps it to that address before sign-in.
 */
exports.AUTH_BACKEND = process.env.NEXT_PUBLIC_AUTH_BACKEND === 'supabase' && client_1.isSupabaseConfigured ? 'supabase' : 'mock';
exports.USING_MOCK_AUTH = exports.AUTH_BACKEND === 'mock';
/**
 * Whether the backend in use can sign somebody in with Google.
 *
 * Supabase only. The provider itself is configured in the Supabase dashboard
 * (Authentication -> Providers -> Google), so until the backend is switched on the
 * button says what is missing rather than pretending to work - see
 * `app/lib/auth/google.ts`.
 */
exports.GOOGLE_SIGN_IN_AVAILABLE = exports.AUTH_BACKEND === 'supabase';
/** Supabase emails a confirmation link before the first sign-in; the mock does not. */
exports.REQUIRES_EMAIL_CONFIRMATION = exports.AUTH_BACKEND === 'supabase';
function getAuthRepository() {
    return exports.AUTH_BACKEND === 'supabase' ? (0, supabase_auth_1.getSupabaseAuthRepository)() : (0, mock_auth_1.getMockAuthRepository)();
}
