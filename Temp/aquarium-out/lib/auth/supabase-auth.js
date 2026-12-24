"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getSupabaseAuthRepository = getSupabaseAuthRepository;
const supabase_js_1 = require("@supabase/supabase-js");
const lost_account_1 = require("./lost-account");
const account_list_cache_1 = require("./account-list-cache");
const client_1 = require("../supabase/client");
const builtin_account_1 = require("./builtin-account");
const failure_messages_1 = require("./failure-messages");
const bridge_1 = require("../shell/bridge");
const validation_1 = require("./validation");
/** The one Google permission linking YouTube asks for: read only. */
const YOUTUBE_SCOPE = 'https://www.googleapis.com/auth/youtube.readonly';
function toAccount(user) {
    const metadata = user.user_metadata ?? {};
    const displayName = typeof metadata.display_name === 'string' ? metadata.display_name : '';
    return {
        id: user.id,
        email: user.email ?? '',
        displayName: displayName.length > 0 ? displayName : (user.email ?? 'Anonymous'),
        createdAt: user.created_at ?? new Date().toISOString(),
        backend: 'supabase',
    };
}
function firstError(errors) {
    return errors.email ?? errors.displayName ?? errors.password ?? errors.confirmPassword ?? 'SOMETHING WENT WRONG.';
}
class SupabaseAuthRepository {
    constructor() {
        this.backend = 'supabase';
        this.requiresEmailConfirmation = true;
    }
    client() {
        const client = (0, client_1.getSupabaseBrowserClient)();
        if (client === null) {
            throw new Error('Supabase is not configured: set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.');
        }
        return client;
    }
    async getCurrentUser() {
        const { data, error } = await this.client().auth.getUser();
        if (error !== null) {
            // A timeout or a server fault isn't "signed out": the session may be perfectly good.
            if ((0, supabase_js_1.isAuthRetryableFetchError)(error) || error.status === undefined || error.status >= 500)
                throw error;
            return null;
        }
        return data.user === null ? null : toAccount(data.user);
    }
    peekCurrentUser() {
        if (typeof window === 'undefined')
            return undefined;
        // Back from Google with the sign-in still in the address: the session isn't stored yet.
        const address = window.location.search + window.location.hash;
        if (/[?&#](code|access_token|error_description)=/.test(address))
            return undefined;
        const key = (0, client_1.supabaseAuthStorageKey)();
        if (key === null)
            return undefined;
        try {
            const stored = window.localStorage.getItem(key);
            if (stored === null)
                return null;
            const session = JSON.parse(stored);
            return typeof session?.user?.id === 'string' ? toAccount(session.user) : undefined;
        }
        catch {
            return undefined;
        }
    }
    async signUp(input) {
        const errors = (0, validation_1.validateSignUp)(input);
        if ((0, validation_1.hasErrors)(errors))
            return { ok: false, error: firstError(errors) };
        const { data, error } = await this.client().auth.signUp({
            email: input.email.trim(),
            password: input.password,
            options: { data: { display_name: input.displayName.trim() } },
        });
        if (error !== null)
            return { ok: false, error: (0, failure_messages_1.describeSignUpFailure)(error.message) };
        // With email confirmation on, signUp returns no session until the link is used.
        if (data.session === null) {
            return { ok: true, user: null, confirmationRequired: true };
        }
        return { ok: true, user: data.user === null ? null : toAccount(data.user) };
    }
    async signIn(input) {
        const errors = (0, validation_1.validateSignIn)(input);
        if ((0, validation_1.hasErrors)(errors))
            return { ok: false, error: firstError(errors) };
        const { data, error } = await this.client().auth.signInWithPassword({
            // The house account is signed into with ADMIN1212 rather than with its
            // address, so the identifier is resolved before Supabase sees it.
            email: (0, builtin_account_1.resolveSignInAddress)(input.email),
            password: input.password,
        });
        if (error?.code === 'invalid_credentials') {
            // An old address, waiting to come back: the window asks for a new password. Anything failing here just leaves the words below.
            const address = (0, builtin_account_1.resolveSignInAddress)(input.email);
            const { data: name } = await this.client().rpc('lost_account_name', { mail: address });
            if (typeof name === 'string' && name.length > 0) {
                (0, lost_account_1.rememberLostAccount)({ email: address.trim().toLowerCase(), name });
                return { ok: false, error: 'THIS ACCOUNT NEEDS A NEW PASSWORD. SET ONE IN THE WINDOW.' };
            }
            return { ok: false, error: 'WRONG ADDRESS OR PASSWORD. EVERY ACCOUNT WAS LOST ON 6 NOVEMBER: IF YOU HAD ONE, SIGN UP AGAIN WITH THE SAME ADDRESS AND IT COMES BACK.' };
        }
        if (error !== null)
            return { ok: false, error: error.message.toUpperCase() };
        return { ok: true, user: data.user === null ? null : toAccount(data.user) };
    }
    async signOut() {
        // In the Android app, the phone's account sheet forgets the last pick too (nothing on a browser); not awaited.
        void (0, bridge_1.forgetGoogle)();
        await this.client().auth.signOut();
    }
    /**
     * Google sign-in.
     *
     * Supabase owns the whole exchange - it sends the browser to Google and brings it
     * back to /account with a session in the URL - so this only starts it. The
     * session itself lands through `onAuthStateChange`, which `subscribe` already
     * wires to the auth provider, so nothing has to await the round trip.
     *
     * Setup (Supabase dashboard): Authentication -> Providers -> Google, with the
     * client id and secret from Google Cloud, and this site's /account added to the
     * allowed redirect URLs.
     */
    async linkYouTube() {
        const auth = this.client().auth;
        const { data } = await auth.getUser();
        if (!data.user)
            return { ok: false, error: 'SIGN IN FIRST.' };
        // Someone who signs in with Google asks that identity again, with its address offered so Google picks the same
        // account; anyone else links one, so they stay the same account here.
        const google = (data.user.identities ?? []).find((identity) => identity.provider === 'google');
        const queryParams = { prompt: 'consent' };
        if (typeof google?.identity_data?.email === 'string')
            queryParams.login_hint = google.identity_data.email;
        const options = { redirectTo: `${window.location.origin}/media`, scopes: YOUTUBE_SCOPE, queryParams };
        const { error } = google
            ? await auth.signInWithOAuth({ provider: 'google', options })
            : await auth.linkIdentity({ provider: 'google', options });
        if (error !== null)
            return { ok: false, error: error.message.toUpperCase() };
        return { ok: true, user: null };
    }
    async googleLink() {
        const { data, error } = await this.client().auth.getUser();
        if (error !== null || !data.user)
            return null;
        const identities = data.user.identities ?? [];
        const google = identities.find((identity) => identity.provider === 'google');
        const email = typeof google?.identity_data?.email === 'string' ? google.identity_data.email : null;
        // Supabase refuses to unlink the last way in, so the key is only offered while another one remains.
        return { linked: google !== undefined, email, canUnlink: google !== undefined && identities.length > 1 };
    }
    /**
     * Links a Google account to this one (Luke, 2026-11-13). Needs, in the Supabase dashboard, the Google provider on and
     * "Allow manual linking" on (Authentication -> Sign In / Providers); without them Supabase's refusal is shown as it is.
     */
    async linkGoogle() {
        const auth = this.client().auth;
        // Inside the Android app, Google's page cannot open; the phone's own account sheet gives the proof instead
        // (docs/android/SIGN-IN.md). Asked first, while the press is fresh (the app opens the sheet only right after a
        // touch). Null at once in a browser: the usual trip to Google below.
        const proof = await (0, bridge_1.googleSignInProof)();
        const { data } = await auth.getUser();
        if (!data.user)
            return { ok: false, error: 'SIGN IN FIRST.' };
        if (proof !== null) {
            if ('error' in proof)
                return { ok: false, error: proof.error };
            const linked = await auth.linkIdentity({ provider: 'google', token: proof.token, nonce: proof.nonce });
            // A refusal from the sign-in server reads in plain words, with the way on (the person's own words, not Supabase's).
            if (linked.error !== null)
                return { ok: false, error: (0, bridge_1.proofError)(null) };
            // The browser's way comes back to a fresh page, linked; so does this.
            window.location.reload();
            return { ok: true, user: null };
        }
        const { error } = await auth.linkIdentity({
            provider: 'google',
            options: { redirectTo: `${window.location.origin}/account`, queryParams: { prompt: 'select_account' } },
        });
        if (error !== null)
            return { ok: false, error: error.message.toUpperCase() };
        // ok with no user yet: the browser is on its way to Google, and comes back to /account linked.
        return { ok: true, user: null };
    }
    async unlinkGoogle() {
        const auth = this.client().auth;
        const { data, error } = await auth.getUserIdentities();
        if (error !== null)
            return { ok: false, error: error.message.toUpperCase() };
        const identities = data?.identities ?? [];
        const google = identities.find((identity) => identity.provider === 'google');
        if (!google)
            return { ok: false, error: 'NO GOOGLE ACCOUNT IS LINKED.' };
        if (identities.length < 2)
            return { ok: false, error: 'GOOGLE IS YOUR ONLY WAY IN: ADD AN EMAIL AND PASSWORD FIRST.' };
        const unlinked = await auth.unlinkIdentity(google);
        if (unlinked.error !== null)
            return { ok: false, error: unlinked.error.message.toUpperCase() };
        return { ok: true, user: null };
    }
    async signInWithGoogle() {
        // Inside the Android app: the phone's own account sheet, then Supabase checks Google's token (SIGN-IN.md).
        const proof = await (0, bridge_1.googleSignInProof)();
        if (proof !== null) {
            if ('error' in proof)
                return { ok: false, error: proof.error };
            const signed = await this.client().auth.signInWithIdToken({ provider: 'google', token: proof.token, nonce: proof.nonce });
            // Until the app has its Google Cloud entry, Google or the sign-in server refuses: plain words and the way on.
            if (signed.error !== null)
                return { ok: false, error: (0, bridge_1.proofError)(null) };
            return { ok: true, user: signed.data.user === null ? null : toAccount(signed.data.user) };
        }
        const { error } = await this.client().auth.signInWithOAuth({
            provider: 'google',
            options: {
                redirectTo: `${window.location.origin}/account`,
                queryParams: { prompt: 'select_account' },
            },
        });
        if (error !== null)
            return { ok: false, error: error.message.toUpperCase() };
        // ok with no user yet: the visitor is on their way to Google.
        return { ok: true, user: null };
    }
    async updateDisplayName(displayName) {
        const problem = (0, validation_1.validateDisplayName)(displayName);
        if (problem !== undefined)
            return { ok: false, error: problem };
        const { data, error } = await this.client().auth.updateUser({
            data: { display_name: displayName.trim() },
        });
        if (error !== null)
            return { ok: false, error: error.message.toUpperCase() };
        if (data.user === null)
            return { ok: false, error: 'SIGN IN FIRST.' };
        (0, account_list_cache_1.forgetAccountList)();
        return { ok: true, user: toAccount(data.user) };
    }
    /**
     * Supabase wants a recent sign-in before an address change, so the current
     * password is proven first and then `updateUser({ email })` sends the
     * confirmation link to the new address.
     */
    async updateEmail(input) {
        const errors = (0, validation_1.validateEmailChange)(input);
        if ((0, validation_1.hasErrors)(errors))
            return { ok: false, error: errors.email ?? errors.currentPassword ?? 'CHECK THE FORM.' };
        const client = this.client();
        const { data: current } = await client.auth.getUser();
        const currentEmail = current.user?.email;
        if (current.user === null || currentEmail === undefined || currentEmail === null) {
            return { ok: false, error: 'SIGN IN FIRST.' };
        }
        const check = await client.auth.signInWithPassword({ email: currentEmail, password: input.currentPassword });
        if (check.error !== null)
            return { ok: false, error: 'WRONG PASSWORD.' };
        const { data, error } = await client.auth.updateUser({ email: input.email.trim() });
        if (error !== null)
            return { ok: false, error: error.message.toUpperCase() };
        return {
            ok: true,
            user: data.user === null ? null : toAccount(data.user),
            confirmationRequired: true,
        };
    }
    /** The password change proves the current password the same way. */
    async updatePassword(input) {
        const errors = (0, validation_1.validatePasswordChange)(input);
        if ((0, validation_1.hasErrors)(errors))
            return { ok: false, error: errors.password ?? errors.currentPassword ?? 'CHECK THE FORM.' };
        const client = this.client();
        const { data: current } = await client.auth.getUser();
        const currentEmail = current.user?.email;
        if (current.user === null || currentEmail === undefined || currentEmail === null) {
            return { ok: false, error: 'SIGN IN FIRST.' };
        }
        const check = await client.auth.signInWithPassword({ email: currentEmail, password: input.currentPassword });
        if (check.error !== null)
            return { ok: false, error: 'WRONG PASSWORD.' };
        const { data, error } = await client.auth.updateUser({ password: input.password });
        if (error !== null)
            return { ok: false, error: error.message.toUpperCase() };
        if (data.user === null)
            return { ok: false, error: 'SIGN IN FIRST.' };
        return { ok: true, user: toAccount(data.user) };
    }
    /**
     * Every account the site can see, for the user directory and the comms picker.
     *
     * Read from `profiles`, not from `auth.users`: the auth table is not readable
     * with the public key (and should not be), while a profile row is exactly what
     * the board already prints next to every post. Addresses are not part of it, so
     * `email` comes back empty - nothing on the site shows one anyway.
     */
    /**
     * Every account the site can see, for the user directory and the comms picker.
     *
     * Asked of the database (`account_list`), not read off `auth.users` or the profile rows: the auth table is not
     * readable with the public key, and neither is the marker on a test account. Addresses are not part of the
     * answer, so `email` comes back empty - nothing on the site shows one anyway.
     */
    async listAccounts() {
        // One read shared by everybody on the page who wants it, for this signed-in account (./account-list-cache.ts).
        const { data: session } = await this.client().auth.getSession();
        return (0, account_list_cache_1.sharedAccountList)(session.session?.user.id ?? null, () => this.readAccounts());
    }
    async readAccounts() {
        const { data, error } = await this.client().rpc('account_list');
        if (error !== null)
            throw new Error(error.message.toUpperCase());
        return (data ?? []).map((row) => ({
            id: row.id,
            email: '',
            displayName: row.display_name.length > 0 ? row.display_name : 'Anonymous',
            createdAt: row.created_at,
            backend: 'supabase',
            ...(row.banned_at === null ? {} : { banned: true }),
            // A test account or the house account is answered the test accounts too, so their names resolve for it, and
            // `listedAccounts` leaves them out of its lists. Anybody else is never told about them at all.
            ...(row.hidden ? { hidden: true } : {}),
        }));
    }
    /**
     * Banning an account, for the house account.
     *
     * The ban itself is three columns on the profile row, and the permission is a
     * policy (`profiles moderated by admin`, supabase/schema.sql section 12): this
     * code only writes the stamps. The write is asked to hand the row back, so a
     * visitor whose request was refused gets told rather than being shown "done" -
     * RLS refuses by touching nothing, which is otherwise silent.
     */
    async banAccount(userId, reason) {
        // Through the moderators' function (SPEC-moderation.md), which checks the moderator list and writes the log.
        const { error } = await this.client().rpc('ban_account', { person: userId, why: reason.trim() });
        if (error !== null)
            throw new Error(/give a reason/i.test(error.message) ? 'GIVE A REASON.' : 'ONLY A MODERATOR CAN BAN.');
        (0, account_list_cache_1.forgetAccountList)();
    }
    async unbanAccount(userId) {
        const { error } = await this.client().rpc('unban_account', { person: userId });
        if (error !== null)
            throw new Error('ONLY A MODERATOR CAN LIFT A BAN.');
        (0, account_list_cache_1.forgetAccountList)();
    }
    /** Every banned account id, for the `[ BANNED ]` marks on the board and directory. */
    async listBannedAccountIds() {
        const { data, error } = await this.client()
            .from('profiles')
            .select('id')
            .not('banned_at', 'is', null);
        if (error !== null)
            throw new Error(error.message.toUpperCase());
        return (data ?? []).map((row) => row.id);
    }
    /** Supabase-owned accounts are removed from the dashboard, not from here. */
    subscribe(listener) {
        const { data } = this.client().auth.onAuthStateChange((event, session) => {
            const account = session?.user === undefined || session?.user === null ? null : toAccount(session.user);
            if (event === 'SIGNED_OUT')
                listener(account, 'signed-out');
            else
                listener(account);
        });
        return () => {
            data.subscription.unsubscribe();
        };
    }
}
let supabaseAuthRepository = null;
function getSupabaseAuthRepository() {
    if (supabaseAuthRepository === null)
        supabaseAuthRepository = new SupabaseAuthRepository();
    return supabaseAuthRepository;
}
