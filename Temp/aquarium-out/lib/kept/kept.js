"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.keptAccountOf = keptAccountOf;
exports.keptSessionAccount = keptSessionAccount;
exports.readKept = readKept;
exports.writeKept = writeKept;
exports.dropKept = dropKept;
exports.forgetKept = forgetKept;
/**
 * KEPT: what this browser keeps of a screen so it can open at once next time (R1130-65; SPEC-up-next.md for R1130-64).
 *
 * One small store for the whole site, per account: FORUM keeps the board it last read here, and MEDIA's history and
 * first screen (R1130-64; `media.first`, its pictures' addresses, app/lib/web/first-pictures.ts) go under the same
 * module, so they all follow the same three rules:
 *   - per account: a value is kept under `<account>:<name>`, where the account is the user id or `guest`; another
 *     account's copy, or a copy of another version, reads as nothing;
 *   - only the account signed in at that moment may write: `writeKept` asks the session itself (not a tab's idea of
 *     it), so a tab left open after a sign-out elsewhere cannot write a member's copy back;
 *   - a sign-out forgets that account's copies (`forgetKept`, called by AuthProvider on its own sign-out and on the
 *     auth source's signed-out event, which reaches other tabs too).
 * Luke, 2026-11-30: "Yes, per account (Recommended)" (kept only in that browser, cleared on sign-out; a removed post may
 * flash briefly). Sign-out clears these copies only, not the older keys (read marks, the week-kept YouTube lists):
 * the coordinator's default, 2026-12-01, Luke can reverse (docs/decisions.md).
 *
 * IndexedDB through idb-keyval (Apache-2.0, 6.3.0 pinned; REUSE CARD docs/catalogue/cards/R1130-65.md): a big list is
 * stored as structured data, not parsed from a string on the main thread. Where IndexedDB is refused (a private window,
 * a full disk) every call answers as if nothing were kept and nothing throws: the screen loads as it always did.
 */
const idb_keyval_1 = require("idb-keyval");
const auth_repository_1 = require("../auth/auth-repository");
const mock_auth_1 = require("../auth/mock-auth");
/** The account a copy belongs to: the user id, or `guest` for somebody signed out. */
function keptAccountOf(userId) {
    return typeof userId === 'string' && userId !== '' ? userId : 'guest';
}
/**
 * Who the stored session names right now, as a kept account, or null for "can't tell".
 * Read from the session this browser stores (every tab shares it), not from any tab's idea of it, and synchronously,
 * so a screen can open its kept copy before the sign-in state has loaded. With a "can't tell" nothing is written: a
 * missed copy only costs a slower first paint.
 */
function keptSessionAccount() {
    if (typeof window === 'undefined')
        return null;
    try {
        if (auth_repository_1.USING_MOCK_AUTH) {
            const id = (0, mock_auth_1.peekMockSessionUserId)();
            return id === undefined ? null : keptAccountOf(id);
        }
        const peeked = (0, auth_repository_1.getAuthRepository)().peekCurrentUser?.();
        return peeked === undefined ? null : keptAccountOf(peeked?.id ?? null);
    }
    catch {
        return null;
    }
}
let store;
/** The one database, opened on first use; null where there is no IndexedDB (the server render, a refusing browser). */
function keptStore() {
    if (store !== undefined)
        return store;
    try {
        store = typeof indexedDB === 'undefined' ? null : (0, idb_keyval_1.createStore)('debaser-kept', 'kept');
    }
    catch {
        store = null;
    }
    return store;
}
const keyOf = (account, name) => `${account}:${name}`;
/** The copy kept under that account and name, or null (none, another version, or a refusing browser). */
async function readKept(account, name, version) {
    const db = keptStore();
    if (db === null)
        return null;
    try {
        const value = (await (0, idb_keyval_1.get)(keyOf(account, name), db));
        if (value === undefined || value === null || typeof value !== 'object' || value.version !== version)
            return null;
        return value;
    }
    catch {
        return null;
    }
}
/**
 * Keeps `data` under that account and name. Answers false, writing nothing, when the session is not that account at
 * this moment (signed out in another tab, or can't tell) or the browser refuses.
 */
async function writeKept(account, name, version, data) {
    if (keptSessionAccount() !== account)
        return false;
    const db = keptStore();
    if (db === null)
        return false;
    try {
        const value = { version, at: new Date().toISOString(), data };
        await (0, idb_keyval_1.set)(keyOf(account, name), value, db);
        // Checked again after the write: a sign-out that landed while it was being written takes the copy with it.
        if (keptSessionAccount() !== account) {
            await (0, idb_keyval_1.del)(keyOf(account, name), db);
            return false;
        }
        return true;
    }
    catch {
        return false;
    }
}
/** Forgets the one copy kept under that account and name (MEDIA's history after an ERASE, R1130-64). Never throws. */
async function dropKept(account, name) {
    const db = keptStore();
    if (db === null)
        return;
    try {
        await (0, idb_keyval_1.del)(keyOf(account, name), db);
    }
    catch {
        // Nothing kept that can be reached, so nothing to drop.
    }
}
/** Forgets every copy kept under that account. Never throws. */
async function forgetKept(account) {
    const db = keptStore();
    if (db === null)
        return;
    try {
        const prefix = `${account}:`;
        const all = await (0, idb_keyval_1.keys)(db);
        await Promise.all(all.filter((key) => typeof key === 'string' && key.startsWith(prefix)).map((key) => (0, idb_keyval_1.del)(key, db)));
    }
    catch {
        // Nothing kept that can be reached, so nothing to forget.
    }
}
