"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MOCK_HIDDEN_ACCOUNT_ID = void 0;
exports.locallyBannedAccountIds = locallyBannedAccountIds;
exports.peekMockSessionUserId = peekMockSessionUserId;
exports.getMockAuthRepository = getMockAuthRepository;
exports.resetMockAuth = resetMockAuth;
const ids_1 = require("../forum/ids");
const builtin_account_1 = require("./builtin-account");
const google_1 = require("./google");
const validation_1 = require("./validation");
/**
 * Mock auth backend: accounts live in this browser only.
 *
 * It exists so the account screens, the session plumbing and the forum's author
 * attribution can be built and tested before Supabase Auth is switched on.
 *
 * NOT SECURITY. Passwords are salted and hashed so nothing is stored in plain
 * text, but everything sits in localStorage: anyone with access to this browser
 * owns these accounts. Switch to the Supabase backend for real accounts.
 */
const STORAGE_KEY = 'debaser.auth.mock.v1';
let state = null;
const listeners = new Set();
function hasStorage() {
    return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}
function isStoredUser(value) {
    if (typeof value !== 'object' || value === null)
        return false;
    const row = value;
    return (typeof row.id === 'string' &&
        typeof row.email === 'string' &&
        typeof row.displayName === 'string' &&
        typeof row.createdAt === 'string' &&
        typeof row.salt === 'string' &&
        typeof row.secretHash === 'string');
}
function readState() {
    if (state !== null)
        return state;
    const empty = { users: [], sessionUserId: null, bannedIds: [] };
    if (!hasStorage()) {
        state = empty;
        return state;
    }
    try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw === null || raw.length === 0) {
            state = empty;
            return state;
        }
        const parsed = JSON.parse(raw);
        if (typeof parsed !== 'object' || parsed === null) {
            state = empty;
            return state;
        }
        const candidate = parsed;
        state = {
            users: Array.isArray(candidate.users) ? candidate.users.filter(isStoredUser) : [],
            sessionUserId: typeof candidate.sessionUserId === 'string' ? candidate.sessionUserId : null,
            bannedIds: Array.isArray(candidate.bannedIds)
                ? candidate.bannedIds.filter((id) => typeof id === 'string')
                : [],
        };
        return state;
    }
    catch {
        state = empty;
        return state;
    }
}
function writeState(next) {
    state = next;
    if (!hasStorage())
        return;
    try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    }
    catch {
        // Storage disabled: the session still works for this tab.
    }
}
function toAccount(user, banned = false) {
    return {
        id: user.id,
        email: user.email,
        displayName: user.displayName,
        createdAt: user.createdAt,
        backend: 'mock',
        ...(banned ? { banned: true } : {}),
        ...(user.hidden === true ? { hidden: true } : {}),
    };
}
/**
 * The banned ids, read straight out of the local store.
 *
 * Sync on purpose: the board redraws from a snapshot, and asking an async store
 * whether an author is banned on every row would turn that into a promise. The
 * mock's ban lives beside its accounts; Supabase keeps it on the profile row.
 */
function locallyBannedAccountIds() {
    return [...readState().bannedIds];
}
function currentAccount() {
    const current = readState();
    const user = current.users.find((item) => item.id === current.sessionUserId);
    return user === undefined ? null : toAccount(user, current.bannedIds.includes(user.id));
}
function notify(event) {
    const account = currentAccount();
    for (const listener of listeners)
        listener(account, event);
}
/**
 * Who this browser's stored session names right now, read from localStorage itself rather than this tab's copy, so a
 * tab left open after a sign-out in another one sees it: the id, null for nobody, undefined for "can't tell".
 * What app/lib/kept/kept.ts asks before it writes (AuthProvider registers it on the mock backend).
 */
function peekMockSessionUserId() {
    if (!hasStorage())
        return undefined;
    try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw === null)
            return null;
        const stored = JSON.parse(raw);
        return typeof stored?.sessionUserId === 'string' ? stored.sessionUserId : null;
    }
    catch {
        return undefined;
    }
}
/** First message in form order, so the UI always reports the topmost problem. */
function firstError(errors) {
    return (errors.email ??
        errors.displayName ??
        errors.password ??
        errors.confirmPassword ??
        'SOMETHING WENT WRONG.');
}
async function hashSecret(secret, salt) {
    const encoder = new TextEncoder();
    const subtle = globalThis.crypto?.subtle;
    if (subtle !== undefined) {
        const digest = await subtle.digest('SHA-256', encoder.encode(`${salt}|${secret}`));
        return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
    }
    // Non-secure context fallback: still not plain text, still not real security.
    let hash = 5381;
    for (const byte of encoder.encode(`${salt}|${secret}`))
        hash = (hash * 33) ^ byte;
    return `fallback:${(hash >>> 0).toString(16)}`;
}
/**
 * The house account, planted once per session (see ./builtin-account.ts).
 *
 * Storing a password means hashing it, which is async, so this runs on the way
 * into the first async call instead of at import time. It only ever *adds* an
 * account that is not already there: a browser that has signed in before keeps
 * whatever it has, and a house account somebody has deleted stays deleted.
 */
let builtInAccount = null;
/**
 * The mock's stand-in for the site's hidden test accounts (TEST ACCOUNT A-D on Supabase): somebody who
 * exists, so the lists have someone to leave out, and whom no list ever shows. Nobody signs in as it - the
 * stored hash is no hash of any password - and a browser that already holds it keeps it.
 */
exports.MOCK_HIDDEN_ACCOUNT_ID = 'mock-test-account';
function seedHiddenAccount() {
    const current = readState();
    if (current.users.some((user) => user.id === exports.MOCK_HIDDEN_ACCOUNT_ID))
        return;
    const user = {
        id: exports.MOCK_HIDDEN_ACCOUNT_ID,
        email: 'test-mock@debaser.site',
        displayName: 'TEST ACCOUNT (MOCK)',
        createdAt: new Date().toISOString(),
        salt: '',
        secretHash: '',
        hidden: true,
    };
    writeState({ ...current, users: [...current.users, user] });
}
async function seedBuiltInAccount() {
    seedHiddenAccount();
    const current = readState();
    if (current.users.some((user) => user.id === builtin_account_1.SITE_ACCOUNT_ID))
        return;
    const salt = (0, ids_1.createLocalId)('salt');
    const user = {
        id: builtin_account_1.SITE_ACCOUNT_ID,
        // The store keeps addresses lower-cased, so ADMIN1212 and
        // admin1212@debaser.site both find this row (see resolveSignInAddress).
        email: (0, validation_1.normaliseEmail)(builtin_account_1.SITE_ACCOUNT_ADDRESS),
        displayName: builtin_account_1.SITE_ACCOUNT_DISPLAY_NAME,
        createdAt: new Date().toISOString(),
        salt,
        secretHash: await hashSecret(builtin_account_1.SITE_ACCOUNT_PASSWORD, salt),
        builtIn: true,
    };
    writeState({ ...current, users: [user, ...current.users] });
}
function ensureBuiltInAccount() {
    builtInAccount ?? (builtInAccount = seedBuiltInAccount());
    return builtInAccount;
}
class MockAuthRepository {
    constructor() {
        this.backend = 'mock';
        this.requiresEmailConfirmation = false;
    }
    async getCurrentUser() {
        await ensureBuiltInAccount();
        return currentAccount();
    }
    async signUp(input) {
        await ensureBuiltInAccount();
        const errors = (0, validation_1.validateSignUp)(input);
        if ((0, validation_1.hasErrors)(errors))
            return { ok: false, error: firstError(errors) };
        const email = (0, validation_1.normaliseEmail)(input.email);
        const current = readState();
        if (current.users.some((item) => item.email === email)) {
            return { ok: false, error: 'THAT EMAIL ALREADY HAS AN ACCOUNT.' };
        }
        const salt = (0, ids_1.createLocalId)('salt');
        const user = {
            id: (0, ids_1.createLocalId)('mock-user'),
            email,
            displayName: input.displayName.trim(),
            createdAt: new Date().toISOString(),
            salt,
            secretHash: await hashSecret(input.password, salt),
        };
        writeState({ ...current, users: [...current.users, user], sessionUserId: user.id });
        notify();
        return { ok: true, user: toAccount(user) };
    }
    async signIn(input) {
        await ensureBuiltInAccount();
        const errors = (0, validation_1.validateSignIn)(input);
        if ((0, validation_1.hasErrors)(errors))
            return { ok: false, error: firstError(errors) };
        const email = (0, validation_1.normaliseEmail)((0, builtin_account_1.resolveSignInAddress)(input.email));
        const current = readState();
        const user = current.users.find((item) => item.email === email);
        if (user === undefined)
            return { ok: false, error: 'NO ACCOUNT FOR THAT EMAIL.' };
        const secretHash = await hashSecret(input.password, user.salt);
        if (secretHash !== user.secretHash)
            return { ok: false, error: 'WRONG PASSWORD.' };
        writeState({ ...current, sessionUserId: user.id });
        notify();
        return { ok: true, user: toAccount(user) };
    }
    async signOut() {
        writeState({ ...readState(), sessionUserId: null });
        notify('signed-out');
    }
    /**
     * Google sign-in is a Supabase feature: OAuth needs a provider to talk to, and
     * the mock backend is this browser's localStorage. It answers with that rather
     * than a dead button, so the UI never claims something happened.
     */
    async linkYouTube() {
        return { ok: false, error: 'THE MOCK ACCOUNTS HAVE NO GOOGLE TO LINK.' };
    }
    async signInWithGoogle() {
        return { ok: false, error: google_1.GOOGLE_NEEDS_SUPABASE };
    }
    /** The mock accounts live in this browser, so there is never a Google account linked to one. */
    async googleLink() {
        return { linked: false, email: null, canUnlink: false };
    }
    async linkGoogle() {
        return { ok: false, error: google_1.GOOGLE_NEEDS_SUPABASE };
    }
    async unlinkGoogle() {
        return { ok: false, error: 'NO GOOGLE ACCOUNT IS LINKED.' };
    }
    async updateEmail(input) {
        await ensureBuiltInAccount();
        const errors = (0, validation_1.validateEmailChange)(input);
        if ((0, validation_1.hasErrors)(errors))
            return { ok: false, error: firstError(errors) };
        const current = readState();
        const user = current.users.find((item) => item.id === current.sessionUserId);
        if (user === undefined)
            return { ok: false, error: 'SIGN IN FIRST.' };
        const secretHash = await hashSecret(input.currentPassword, user.salt);
        if (secretHash !== user.secretHash)
            return { ok: false, error: 'WRONG PASSWORD.' };
        const email = (0, validation_1.normaliseEmail)(input.email);
        if (email === user.email)
            return { ok: false, error: 'THAT IS ALREADY YOUR EMAIL.' };
        if (current.users.some((item) => item.email === email && item.id !== user.id)) {
            return { ok: false, error: 'THAT EMAIL ALREADY HAS AN ACCOUNT.' };
        }
        const updated = { ...user, email };
        writeState({
            ...current,
            users: current.users.map((item) => (item.id === user.id ? updated : item)),
        });
        notify();
        return { ok: true, user: toAccount(updated) };
    }
    async updatePassword(input) {
        await ensureBuiltInAccount();
        const errors = (0, validation_1.validatePasswordChange)(input);
        if ((0, validation_1.hasErrors)(errors))
            return { ok: false, error: firstError(errors) };
        const current = readState();
        const user = current.users.find((item) => item.id === current.sessionUserId);
        if (user === undefined)
            return { ok: false, error: 'SIGN IN FIRST.' };
        const secretHash = await hashSecret(input.currentPassword, user.salt);
        if (secretHash !== user.secretHash)
            return { ok: false, error: 'WRONG PASSWORD.' };
        const salt = (0, ids_1.createLocalId)('salt');
        const updated = { ...user, salt, secretHash: await hashSecret(input.password, salt) };
        writeState({
            ...current,
            users: current.users.map((item) => (item.id === user.id ? updated : item)),
        });
        notify();
        return { ok: true, user: toAccount(updated) };
    }
    async updateDisplayName(displayName) {
        await ensureBuiltInAccount();
        const problem = (0, validation_1.validateDisplayName)(displayName);
        if (problem !== undefined)
            return { ok: false, error: problem };
        const current = readState();
        const user = current.users.find((item) => item.id === current.sessionUserId);
        if (user === undefined)
            return { ok: false, error: 'SIGN IN FIRST.' };
        const updated = { ...user, displayName: displayName.trim() };
        writeState({
            ...current,
            users: current.users.map((item) => (item.id === user.id ? updated : item)),
        });
        notify();
        return { ok: true, user: toAccount(updated) };
    }
    async deleteAccount() {
        await ensureBuiltInAccount();
        const current = readState();
        if (current.sessionUserId === null)
            return { ok: false, error: 'SIGN IN FIRST.' };
        const user = current.users.find((item) => item.id === current.sessionUserId);
        // The house account is the archive's own byline: it signs in, it is not deleted.
        if (user !== undefined && user.builtIn === true) {
            return { ok: false, error: 'THE HOUSE ACCOUNT CANNOT BE DELETED.' };
        }
        writeState({
            ...current,
            users: current.users.filter((item) => item.id !== current.sessionUserId),
            sessionUserId: null,
            bannedIds: current.bannedIds.filter((id) => id !== user?.id),
        });
        notify();
        return { ok: true, user: null };
    }
    /** Every account this browser holds, so comms can offer somebody to write to. */
    async listAccounts() {
        await ensureBuiltInAccount();
        const current = readState();
        return current.users
            .map((user) => toAccount(user, current.bannedIds.includes(user.id)))
            .sort((a, b) => a.displayName.localeCompare(b.displayName) || a.id.localeCompare(b.id));
    }
    /**
     * Banning, locally.
     *
     * The mock has no database to enforce this, so the ban is a list beside the
     * accounts and the board asks it before drawing a row (`locallyBannedAccountIds`);
     * the reason is not kept, because nothing local reads it. Supabase keeps the
     * reason and enforces the rest in Row Level Security - see the ban section of
     * supabase/schema.sql.
     */
    async banAccount(userId) {
        const current = readState();
        if (current.users.every((user) => user.id !== userId)) {
            throw new Error('NO SUCH ACCOUNT.');
        }
        if (!current.bannedIds.includes(userId)) {
            writeState({ ...current, bannedIds: [...current.bannedIds, userId] });
        }
        notify();
    }
    async unbanAccount(userId) {
        const current = readState();
        writeState({ ...current, bannedIds: current.bannedIds.filter((id) => id !== userId) });
        notify();
    }
    async listBannedAccountIds() {
        return locallyBannedAccountIds();
    }
    subscribe(listener) {
        listeners.add(listener);
        // A sign-out in another tab of this browser: its write to localStorage is the only word this tab gets of it.
        const otherTab = (event) => {
            if (event.key !== STORAGE_KEY || event.newValue === null)
                return;
            try {
                const before = JSON.parse(event.oldValue ?? 'null')?.sessionUserId;
                const after = JSON.parse(event.newValue)?.sessionUserId;
                if (typeof before === 'string' && after === null)
                    listener(null, 'signed-out');
            }
            catch {
                // Not a state this store wrote: nothing to say.
            }
        };
        if (typeof window !== 'undefined')
            window.addEventListener('storage', otherTab);
        return () => {
            listeners.delete(listener);
            if (typeof window !== 'undefined')
                window.removeEventListener('storage', otherTab);
        };
    }
}
let mockAuthRepository = null;
function getMockAuthRepository() {
    if (mockAuthRepository === null)
        mockAuthRepository = new MockAuthRepository();
    return mockAuthRepository;
}
/**
 * Wipes every account this browser holds (used by the account page's reset).
 *
 * The house account is re-planted straight away rather than on the next visit to
 * the site: without it nobody could sign in again until a reload, and the board's
 * item-owned posts would lose the account behind their byline.
 */
function resetMockAuth() {
    writeState({ users: [], sessionUserId: null, bannedIds: [] });
    builtInAccount = null;
    void ensureBuiltInAccount();
    notify();
}
