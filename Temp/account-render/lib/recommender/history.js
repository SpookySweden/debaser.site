"use strict";
'use client';
Object.defineProperty(exports, "__esModule", { value: true });
exports.keptRef = void 0;
exports.subscribeHistory = subscribeHistory;
exports.noteHistory = noteHistory;
exports.pressHistory = pressHistory;
exports.notForMe = notForMe;
exports.readHistoryKnown = readHistoryKnown;
exports.readHistoryKept = readHistoryKept;
exports.readHistory = readHistory;
exports.readPaused = readPaused;
exports.setPaused = setPaused;
exports.readBrowserSuggests = readBrowserSuggests;
exports.setBrowserSuggests = setBrowserSuggests;
exports.eraseHistory = eraseHistory;
exports.forgetOne = forgetOne;
const kept_1 = require("../kept/kept");
const mock_wait_1 = require("../mock-wait");
const client_1 = require("../supabase/client");
const watch_summary_1 = require("./watch-summary");
const watch_signals_1 = require("./watch-signals");
const types_1 = require("./types");
/**
 * The browser's half of FOR YOU's private history (`user_history`, `user_history_settings`; Luke's OK 2026-11-13).
 *
 * Owner only, by Row Level Security: a page writes through `history_note` as the signed-in person, and the database
 * itself refuses a guest or a paused history. A visitor writes nothing. Writing is fire-and-forget: a failure never
 * stops what the reader was doing. With no Supabase (the mock site) the same calls keep a copy in this browser.
 *
 * Metadata only: an address, a title and maker as the site shows them, and words. Never counts, never DM text.
 *
 * Since 2026-11-14 (Luke's OK, `20261114223034_history_presses.sql`) a row may also say SKIPPED (a video closed within
 * 30 seconds), MORE LIKE THIS or SHOW LESS (the feedback key), and SHOW LESS is one row about a maker.
 */
const MOCK_KEY = 'debaser.history.mock.v1';
const MOCK_PAUSED_KEY = 'debaser.history.mock-paused.v1';
const MOCK_BROWSER_OFF_KEY = 'debaser.history.mock-browser-off.v1';
/** The same thing noted again within this long is not sent again. */
const QUIET_MS = 10 * 60000;
const recent = new Map();
const listeners = new Set();
const clip = (value, max) => (value ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
/** An address as the history keeps it (at most `MAX_REF` long): compare with this one, never the whole address. */
const keptRef = (ref) => clip(ref, types_1.MAX_REF);
exports.keptRef = keptRef;
const cleanWords = (words) => [...new Set((words ?? []).map((word) => clip(word, 60).toLowerCase()).filter(Boolean))].slice(0, types_1.MAX_WORDS);
function changed() {
    lastRead = null;
    // What this browser kept goes too, so an ERASE, a forgotten row or NOT FOR ME never comes back from it (R1130-64).
    generation += 1;
    const account = (0, kept_1.keptSessionAccount)();
    if (account !== null && account !== 'guest')
        void (0, kept_1.dropKept)(account, KEPT_NAME);
    listeners.forEach((listener) => listener());
}
/** Lets FOR YOU redraw after ERASE, PAUSE or NOT FOR ME. */
function subscribeHistory(listener) {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
}
async function signedIn() {
    const db = (0, client_1.getSupabaseBrowserClient)();
    if (db === null)
        return true;
    const { data } = await db.auth.getSession();
    return Boolean(data.session && !data.session.user.is_anonymous);
}
/* --- the mock site's copy ---------------------------------------------------------------------- */
function mockRows() {
    try {
        const rows = JSON.parse(window.localStorage.getItem(MOCK_KEY) ?? '[]');
        return Array.isArray(rows) ? rows : [];
    }
    catch {
        return [];
    }
}
function keepMock(rows) {
    try {
        window.localStorage.setItem(MOCK_KEY, JSON.stringify(rows.slice(0, 3000)));
    }
    catch {
        // Kept for this visit only.
    }
}
function mockNote(kind, ref, fields) {
    if (mockPaused())
        return;
    const now = new Date().toISOString();
    const rows = mockRows();
    const at = rows.findIndex((row) => row.kind === kind && row.ref === ref);
    const before = at === -1 ? null : rows[at];
    const row = {
        kind,
        ref,
        ...fields,
        words: fields.words.length > 0 ? fields.words : (before?.words ?? []),
        action: (0, types_1.actionAfter)(before?.action ?? null, fields.action),
        firstAt: before?.firstAt ?? now,
        lastAt: now,
    };
    keepMock([row, ...rows.filter((_, index) => index !== at)]);
}
function mockPaused() {
    try {
        return window.localStorage.getItem(MOCK_PAUSED_KEY) === '1';
    }
    catch {
        return false;
    }
}
/* --- writing ----------------------------------------------------------------------------------- */
/** True when the row was kept; false when it wasn't (signed out, a guest, or history paused, refused by the database). */
async function send(kind, ref, fields) {
    const db = (0, client_1.getSupabaseBrowserClient)();
    if (db === null) {
        if (mockPaused())
            return false;
        mockNote(kind, ref, fields);
        return true;
    }
    if (!(await signedIn()))
        return false;
    const { error } = await db.rpc('history_note', { p_kind: kind, p_ref: ref, p_title: fields.title, p_maker: fields.maker, p_words: fields.words, p_action: fields.action });
    return error === null;
}
/** Something opened, played or read. Fire-and-forget; the same thing again within ten minutes is not sent again. */
function noteHistory(note) {
    if (typeof window === 'undefined' || !types_1.HISTORY_KINDS.includes(note.kind))
        return;
    const ref = clip(note.ref, types_1.MAX_REF);
    if (ref === '')
        return;
    const key = `${note.kind}:${ref}:${note.action}`;
    const last = recent.get(key);
    if (last !== undefined && Date.now() - last < QUIET_MS)
        return;
    recent.set(key, Date.now());
    // A video just started: its end (FINISHED) or a quick close (SKIPPED) is noted when it comes (watch-signals.ts).
    if (note.kind === 'media' && note.action === 'played')
        (0, watch_signals_1.watchPlayback)({ ...note, ref }, noteHistory);
    void send(note.kind, ref, { title: clip(note.title, types_1.MAX_TITLE), maker: clip(note.maker, types_1.MAX_MAKER), words: cleanWords(note.words), action: note.action }).catch(() => {
        // History is a convenience: a failed write changes nothing the reader sees.
    });
}
/**
 * The feedback key's other two presses (Luke, 2026-11-14). MORE LIKE THIS is about the thing: its words and maker count
 * more. SHOW LESS FROM THIS CHANNEL is about the maker alone, kept as one row for that maker whatever was pressed on.
 * True when it was kept.
 */
async function pressHistory(note, action) {
    const maker = clip(note.maker, types_1.MAX_MAKER);
    const about = action === 'less'
        ? { kind: 'maker', ref: (0, types_1.makerRef)(maker), title: maker, maker, words: [] }
        : { kind: note.kind, ref: clip(note.ref, types_1.MAX_REF), title: clip(note.title, types_1.MAX_TITLE), maker, words: cleanWords(note.words) };
    if (about.ref === '')
        return false;
    const kept = await send(about.kind, about.ref, { title: about.title, maker: about.maker, words: about.words, action }).catch(() => false);
    if (kept)
        changed();
    return kept;
}
/** `[ NOT FOR ME ]`: this thing is hidden from FOR YOU, and its words and maker count less. */
async function notForMe(note) {
    const ref = (0, exports.keptRef)(note.ref);
    if (ref === '')
        return false;
    const kept = await send(note.kind, ref, { title: clip(note.title, types_1.MAX_TITLE), maker: clip(note.maker, types_1.MAX_MAKER), words: cleanWords(note.words), action: 'not_for_me' }).catch(() => false);
    if (kept)
        changed();
    return kept;
}
/* --- reading and the controls ------------------------------------------------------------------- */
/** A read asked for again within this long is the same read: several parts of a page ask as it loads. */
const SAME_READ_MS = 3000;
let lastRead = null;
/** The same read as `readHistory`, but `null` when it could not be done (an error, or not signed in) instead of an empty list that looks like a person with no history. */
function readHistoryKnown(limit = 3000) {
    if (lastRead !== null && lastRead.limit === limit && Date.now() - lastRead.at < SAME_READ_MS)
        return lastRead.rows;
    const account = (0, kept_1.keptSessionAccount)();
    const startedAt = generation;
    const rows = readHistoryNow(limit).catch(() => null);
    lastRead = { limit, at: Date.now(), rows };
    void rows.then((found) => {
        if (found !== null && account !== null && account !== 'guest' && startedAt === generation)
            void keepHistory(account, limit, found, startedAt);
    });
    return rows;
}
/*
 * KEPT (R1130-64; Luke, 2026-11-30: "Store history locally and have it cached ready for quick results before someone
 * clicks media"): the last fresh read of a member's history is kept in this browser (app/lib/kept/kept.ts, per account,
 * dropped on sign-out and on every change above), so MEDIA's rankers can start from it before the fresh read answers.
 * Only the rankers read it (`readHistoryKept`, through useHistoryRows): PRIVACY, and anything that lists the history to
 * the person, reads `readHistory` alone, so a row erased on another device is never shown from this copy (the
 * coordinator's condition, 2026-12-02).
 */
const KEPT_NAME = 'media.history';
const KEPT_VERSION = 1;
/** Counts the changes; a read that started before one is not kept. */
let generation = 0;
async function keepHistory(account, limit, rows, startedAt) {
    const kept = await (0, kept_1.writeKept)(account, KEPT_NAME, KEPT_VERSION, { limit, rows });
    // A change that landed while it was being written takes it back out.
    if (kept && startedAt !== generation)
        await (0, kept_1.dropKept)(account, KEPT_NAME);
}
/** The history this browser kept for the signed-in member, newest first, or null (none kept, a visitor, can't tell). For ranking only, never for showing. */
async function readHistoryKept(limit = 3000) {
    const account = (0, kept_1.keptSessionAccount)();
    if (account === null || account === 'guest')
        return null;
    const startedAt = generation;
    const kept = await (0, kept_1.readKept)(account, KEPT_NAME, KEPT_VERSION);
    if (kept === null || startedAt !== generation || !Array.isArray(kept.data?.rows) || typeof kept.data.limit !== 'number')
        return null;
    // A copy read with a smaller limit than asked is whole only if it came back short of that limit.
    if (kept.data.limit < limit && kept.data.rows.length >= kept.data.limit)
        return null;
    return kept.data.rows.slice(0, limit);
}
/** The person's own history, newest first (at most `limit` rows). Signed out: nothing. */
async function readHistory(limit = 3000) {
    return (await readHistoryKnown(limit)) ?? [];
}
async function readHistoryNow(limit) {
    const db = (0, client_1.getSupabaseBrowserClient)();
    if (db === null)
        return (0, mock_wait_1.mockWait)().then(() => mockRows().slice(0, limit));
    if (!(await signedIn()))
        return null;
    const { data, error } = await db
        .from('user_history')
        .select('kind, ref, title, maker, words, action, first_at, last_at')
        .order('last_at', { ascending: false })
        .limit(limit);
    if (error || !data)
        return null;
    return data.map((row) => ({
        kind: row.kind,
        ref: String(row.ref),
        title: String(row.title ?? ''),
        maker: String(row.maker ?? ''),
        words: Array.isArray(row.words) ? row.words.map(String) : [],
        action: row.action,
        firstAt: String(row.first_at),
        lastAt: String(row.last_at),
    }));
}
async function readPaused() {
    const db = (0, client_1.getSupabaseBrowserClient)();
    if (db === null)
        return mockPaused();
    if (!(await signedIn()))
        return false;
    const { data, error } = await db.from('user_history_settings').select('paused').maybeSingle();
    // A read that failed cannot say the history is running: it reads as paused (nothing is saved on a guess), as the Watch Later guard does.
    if (error !== null)
        return true;
    return data?.paused === true;
}
/** PAUSE HISTORY / RESUME HISTORY. The database refuses new rows while it is paused. */
async function setPaused(paused) {
    const db = (0, client_1.getSupabaseBrowserClient)();
    if (db === null) {
        try {
            window.localStorage.setItem(MOCK_PAUSED_KEY, paused ? '1' : '0');
        }
        catch {
            return false;
        }
        changed();
        return true;
    }
    const { data } = await db.auth.getSession();
    const person = data.session?.user.id;
    if (!person)
        return false;
    const { error } = await db.from('user_history_settings').upsert({ person, paused, changed_at: new Date().toISOString() });
    changed();
    return error === null;
}
/** May BROWSER's video and music pages feed your suggestions? Yes until switched off (SPEC-up-next.md step 7). */
async function readBrowserSuggests() {
    const db = (0, client_1.getSupabaseBrowserClient)();
    if (db === null) {
        try {
            return window.localStorage.getItem(MOCK_BROWSER_OFF_KEY) !== '1';
        }
        catch {
            return true;
        }
    }
    if (!(await signedIn()))
        return false;
    const { data, error } = await db.from('user_history_settings').select('browser_media_suggests').maybeSingle();
    // A switch that cannot be read is taken as off: nothing is used against a choice we cannot see.
    return error === null && data?.browser_media_suggests !== false;
}
async function setBrowserSuggests(on) {
    const db = (0, client_1.getSupabaseBrowserClient)();
    if (db === null) {
        try {
            window.localStorage.setItem(MOCK_BROWSER_OFF_KEY, on ? '0' : '1');
        }
        catch {
            return false;
        }
        changed();
        return true;
    }
    const { data } = await db.auth.getSession();
    const person = data.session?.user.id;
    if (!person)
        return false;
    const { error } = await db.from('user_history_settings').upsert({ person, browser_media_suggests: on, changed_at: new Date().toISOString() });
    changed();
    return error === null;
}
/** ERASE MY HISTORY: every row of the person's, at once, and an imported YouTube history's summary with them. */
async function eraseHistory() {
    recent.clear();
    void (0, watch_summary_1.removeSummary)();
    const db = (0, client_1.getSupabaseBrowserClient)();
    if (db === null) {
        keepMock([]);
        changed();
        return true;
    }
    const { data } = await db.auth.getSession();
    const person = data.session?.user.id;
    if (!person)
        return false;
    const { error } = await db.from('user_history').delete().eq('person', person);
    changed();
    return error === null;
}
/** Undo a NOT FOR ME, or take one thing out of the history: its row is deleted. */
async function forgetOne(kind, ref) {
    const db = (0, client_1.getSupabaseBrowserClient)();
    if (db === null) {
        keepMock(mockRows().filter((row) => !(row.kind === kind && row.ref === ref)));
    }
    else {
        const { data } = await db.auth.getSession();
        const person = data.session?.user.id;
        if (person)
            await db.from('user_history').delete().eq('person', person).eq('kind', kind).eq('ref', ref);
    }
    recent.clear();
    changed();
}
