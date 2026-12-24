"use strict";
'use client';
Object.defineProperty(exports, "__esModule", { value: true });
exports.subscribePlays = subscribePlays;
exports.signedInForHistory = signedInForHistory;
exports.historyAccountChanged = historyAccountChanged;
exports.historyKeptInBrowser = historyKeptInBrowser;
exports.readPlaysPaused = readPlaysPaused;
exports.setPlaysPaused = setPlaysPaused;
exports.armPlayContext = armPlayContext;
exports.takePlayContext = takePlayContext;
exports.notePlayEnded = notePlayEnded;
exports.subscribePlayEnded = subscribePlayEnded;
exports.notePlay = notePlay;
exports.readPlays = readPlays;
exports.readPlaysPaged = readPlaysPaged;
exports.removePlay = removePlay;
exports.erasePlays = erasePlays;
const history_1 = require("../recommender/history");
const client_1 = require("../supabase/client");
const visitor_pause_1 = require("./visitor-pause");
const repository_1 = require("./repository");
/**
 * The browser's half of HISTORY (SPEC-history.md): note a play, say where it stopped, read and trim the log, PAUSE.
 *
 * Who is asking decides where the log is: a signed-in account (not a stream room's guest) on the real site writes to
 * `user_plays`; anybody else keeps it in this browser. Writing is fire-and-forget: a refused or failed write never stops
 * what is playing. PAUSE is one switch with FOR YOU's history on an account (Luke's answer 4: one PAUSE for both); a
 * visitor's is kept in their browser.
 */
const listeners = new Set();
function changed() {
    listeners.forEach((listener) => listener());
}
/** The window redraws after a new line, a removal, ERASE or PAUSE. */
function subscribePlays(listener) {
    listeners.add(listener);
    // FOR YOU's PAUSE and ERASE are the same switch on an account: its changes redraw HISTORY too.
    const off = (0, history_1.subscribeHistory)(listener);
    return () => {
        listeners.delete(listener);
        off();
    };
}
/* --- who is asking -------------------------------------------------------------------------------- */
let account = null;
const ACCOUNT_FOR_MS = 15000;
/** True for a signed-in account that is not a guest. Read from the session itself, at most every 15 seconds. */
function signedInForHistory() {
    if (account !== null && Date.now() - account.at < ACCOUNT_FOR_MS)
        return account.signedIn;
    const db = (0, client_1.getSupabaseBrowserClient)();
    const signedIn = repository_1.HISTORY_DATA_SOURCE === 'mock' || db === null
        ? Promise.resolve(true)
        : db.auth
            .getSession()
            .then(({ data }) => Boolean(data.session && !data.session.user.is_anonymous))
            .catch(() => false);
    account = { at: Date.now(), signedIn };
    return signedIn;
}
/** Forget who was asking: a sign-in or sign-out just happened. */
function historyAccountChanged() {
    account = null;
    changed();
}
async function historyKeptInBrowser() {
    return (0, repository_1.keptInBrowser)(await signedInForHistory());
}
/* --- PAUSE ---------------------------------------------------------------------------------------- */
const visitorPaused = () => (0, visitor_pause_1.readVisitorPaused)(() => window.localStorage);
async function readPlaysPaused() {
    if (await historyKeptInBrowser())
        return visitorPaused();
    return (0, history_1.readPaused)();
}
async function setPlaysPaused(paused) {
    if (await historyKeptInBrowser()) {
        // Held for the visit when the browser's storage refuses it, so RESUME is never stuck (visitor-pause.ts).
        (0, visitor_pause_1.writeVisitorPaused)(() => window.localStorage, paused);
        changed();
        return true;
    }
    const done = await (0, history_1.setPaused)(paused);
    changed();
    return done;
}
const CONTEXT_FOR_MS = 15000;
let armed = null;
function armPlayContext(context) {
    armed = { at: Date.now(), context };
}
function takePlayContext() {
    const held = armed;
    armed = null;
    return held !== null && Date.now() - held.at < CONTEXT_FOR_MS ? held.context : null;
}
/* --- a room's player reached the end -------------------------------------------------------------- */
const endedListeners = new Set();
/** A room's screen played its queue row to the end: its play is told as finished, even where no length is known. */
function notePlayEnded(entryId) {
    endedListeners.forEach((listener) => listener(entryId));
}
function subscribePlayEnded(listener) {
    endedListeners.add(listener);
    return () => {
        endedListeners.delete(listener);
    };
}
const NOTHING = { stop: () => undefined };
/** Something started playing. Fire-and-forget; a paused history writes nothing. */
function notePlay(note) {
    if (typeof window === 'undefined' || note.ref.trim() === '')
        return NOTHING;
    const id = (async () => {
        const signedIn = await signedInForHistory();
        if ((0, repository_1.keptInBrowser)(signedIn) ? visitorPaused() : await (0, history_1.readPaused)())
            return null;
        const kept = await (0, repository_1.playsRepository)(signedIn).note(note);
        changed();
        return kept === null ? null : { kept, signedIn };
    })().catch(() => null);
    let stopped = false;
    return {
        stop(leftAtSeconds, lengthSeconds) {
            if (stopped)
                return;
            stopped = true;
            void id
                .then((line) => (line === null ? undefined : (0, repository_1.playsRepository)(line.signedIn).stop(line.kept, leftAtSeconds, lengthSeconds)))
                .catch(() => undefined);
        },
    };
}
/* --- reading and trimming ------------------------------------------------------------------------- */
async function readPlays(limit, before) {
    return (0, repository_1.playsRepository)(await signedInForHistory()).list(limit, before);
}
/** The newest `limit` lines read page by page, so a server that answers at most a thousand rows still gives them all. */
async function readPlaysPaged(limit) {
    const PAGE = 500;
    const all = [];
    const seen = new Set();
    let before;
    while (all.length < limit) {
        const asked = Math.min(PAGE, limit - all.length);
        const page = await readPlays(asked, before);
        if (page.length === 0)
            break;
        for (const play of page)
            if (!seen.has(play.id)) {
                seen.add(play.id);
                all.push(play);
            }
        before = page[page.length - 1].playedAt;
        if (page.length < asked)
            break;
    }
    return all;
}
async function removePlay(id) {
    const done = await (0, repository_1.playsRepository)(await signedInForHistory()).remove(id);
    changed();
    return done;
}
/** ERASE in the window: every HISTORY line (FOR YOU's history is left alone). */
async function erasePlays() {
    const done = await (0, repository_1.playsRepository)(await signedInForHistory()).erase();
    changed();
    return done;
}
