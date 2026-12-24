"use strict";
'use client';
Object.defineProperty(exports, "__esModule", { value: true });
exports.readTabWatches = readTabWatches;
exports.noteTabWatches = noteTabWatches;
exports.clearTabWatches = clearTabWatches;
exports.useTabWatches = useTabWatches;
exports.tabWatchSwitch = tabWatchSwitch;
exports.takeTabWatches = takeTabWatches;
const react_1 = require("react");
const history_1 = require("../recommender/history");
const own_eye_1 = require("../seeing/own-eye");
const client_1 = require("../supabase/client");
const tab_watch_lines_1 = require("./tab-watch-lines");
/**
 * MEDIA IN ORDINARY TABS on the account (`tab_watches`; SPEC-up-next.md step 8, Luke's OK 2026-11-30): one line per thing played
 * 30 seconds or more on a media site in an ordinary tab, noted by the DEBASER extension only while its own switch is on.
 *
 * Owner only, by Row Level Security: nobody else reads a line, a guest has none, 90 days and at most 2000 are kept. Written only
 * through `tab_watches_note`, which checks every value and refuses while history is paused. With no Supabase (the mock site) the
 * same calls keep a copy in this browser. CLEAR and ERASE MY HISTORY delete them all.
 */
const PAGE = 1000;
const MOCK_KEY = 'debaser.tab-watches.mock.v1';
/** The signed-in account's lines as last read, newest first. Null: not read yet. */
let held = null;
const listeners = new Set();
function hold(next) {
    held = next;
    for (const listener of listeners)
        listener();
}
function subscribe(listener) {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
}
/** Who is asking: the account's id, `mock` on the mock site, or null for a visitor or a guest. */
async function person() {
    const db = (0, client_1.getSupabaseBrowserClient)();
    if (db === null)
        return 'mock';
    const { data } = await db.auth.getSession();
    return data.session && !data.session.user.is_anonymous ? data.session.user.id : null;
}
function mockWatches() {
    try {
        const rows = JSON.parse(window.localStorage.getItem(MOCK_KEY) ?? '[]');
        return Array.isArray(rows) ? rows.filter((row) => typeof row?.address === 'string' && (0, tab_watch_lines_1.tabSite)(row.address) !== null) : [];
    }
    catch {
        return [];
    }
}
function keepMock(watches) {
    try {
        window.localStorage.setItem(MOCK_KEY, JSON.stringify(watches.slice(0, tab_watch_lines_1.TAB_MOST_LINES)));
        return true;
    }
    catch {
        return false;
    }
}
async function readRows(owner) {
    const db = (0, client_1.getSupabaseBrowserClient)();
    if (db === null)
        return (0, tab_watch_lines_1.mergeTabWatches)(mockWatches(), [], Date.now());
    const watches = [];
    for (let from = 0; from < tab_watch_lines_1.TAB_MOST_LINES; from += PAGE) {
        const { data, error } = await db
            .from('tab_watches')
            .select('address, title, site, seconds, length_seconds, first_at, last_at')
            .eq('person', owner)
            .order('last_at', { ascending: false })
            .range(from, from + PAGE - 1);
        if (error || !data)
            return null;
        for (const row of data) {
            const address = String(row.address);
            const site = (0, tab_watch_lines_1.tabSite)(address);
            if (site === null)
                continue;
            watches.push({
                address,
                title: String(row.title ?? ''),
                site,
                seconds: Number(row.seconds),
                length: typeof row.length_seconds === 'number' ? row.length_seconds : null,
                firstAt: String(row.first_at),
                lastAt: String(row.last_at),
            });
        }
        if (data.length < PAGE)
            break;
    }
    return watches;
}
/** The person's lines, newest first, read afresh. A visitor or a guest: none. */
async function readTabWatches() {
    const owner = await person();
    if (owner === null) {
        if (held !== null)
            hold(null);
        return [];
    }
    if (held !== null && held.person !== owner)
        hold(null);
    const watches = await readRows(owner);
    if (watches === null)
        return held?.watches ?? [];
    hold({ person: owner, watches });
    return watches;
}
/**
 * Lines from the extension onto the account. `saved`: kept (the extension may forget them). `paused`: history is paused, so they
 * are not kept, and the extension forgets them too (nothing new is kept while paused). `nobody`: signed out or a guest; the
 * extension keeps holding them. `failed`: try again later; the extension keeps holding them.
 */
async function noteTabWatches(lines, onBatch) {
    const owner = await person();
    if (owner === null)
        return 'nobody';
    if (lines.length === 0)
        return 'saved';
    const db = (0, client_1.getSupabaseBrowserClient)();
    if (db === null) {
        if (await (0, history_1.readPaused)().catch(() => false))
            return 'paused';
        const merged = (0, tab_watch_lines_1.mergeTabWatches)(mockWatches(), lines, Date.now());
        if (!keepMock(merged))
            return 'failed';
        hold({ person: owner, watches: merged });
        return 'saved';
    }
    for (let from = 0; from < lines.length; from += tab_watch_lines_1.TAB_LINES_A_CALL) {
        if (from > 0)
            onBatch?.(from / tab_watch_lines_1.TAB_LINES_A_CALL);
        const batch = lines.slice(from, from + tab_watch_lines_1.TAB_LINES_A_CALL).map((line) => ({
            address: line.address,
            title: line.title,
            seconds: line.seconds,
            length: line.length,
            first: new Date(line.first).toISOString(),
            last: new Date(line.last).toISOString(),
        }));
        const { error } = await db.rpc('tab_watches_note', { p_lines: batch });
        if (error !== null)
            return error.code === '55000' ? 'paused' : 'failed';
    }
    if (held?.person === owner)
        void readTabWatches().catch(() => undefined);
    return 'saved';
}
/**
 * CLEAR, and ERASE MY HISTORY: every line of the person's. What this browser's extension still holds is taken first and goes
 * with the rest, so it does not come back a minute later.
 */
async function clearTabWatches() {
    return inTurn(async () => {
        await takeHeld();
        const owner = await person();
        if (owner === null)
            return false;
        const db = (0, client_1.getSupabaseBrowserClient)();
        if (db === null) {
            if (!keepMock([]))
                return false;
        }
        else {
            const { error } = await db.from('tab_watches').delete().eq('person', owner);
            if (error !== null)
                return false;
        }
        hold({ person: owner, watches: [] });
        return true;
    });
}
let reading = null;
function readOnce() {
    reading ?? (reading = readTabWatches()
        .catch(() => [])
        .finally(() => {
        reading = null;
    }));
    return reading;
}
/** The whole list, for the PRIVACY tab. Null while it is read. */
function useTabWatches() {
    (0, react_1.useEffect)(() => {
        void readOnce();
    }, []);
    return (0, react_1.useSyncExternalStore)(subscribe, () => held?.watches ?? null, () => null);
}
const field = (value, name) => (typeof value === 'object' && value !== null ? value[name] : undefined);
/**
 * The extension's switch in this browser: on, off, or null (no extension here, or a copy too old to have it). `off`: switch it OFF.
 * The site can switch it off and never on: that is a press on the extension's own page (SPEC step 8).
 */
async function tabWatchSwitch(off = false) {
    const answer = await (0, own_eye_1.askOwnEye)(off ? { see: 'tab-watch', off: true } : { see: 'tab-watch' });
    const on = field(answer, 'on');
    return field(answer, 'see') === 'tab-watch' && typeof on === 'boolean' ? on : null;
}
const MARKS_KEY = 'debaser.tab-watches.marks.v1';
function readMarks() {
    try {
        return (0, tab_watch_lines_1.tabMarksFrom)(JSON.parse(window.localStorage.getItem(MARKS_KEY) ?? 'null'), Date.now());
    }
    catch {
        return {};
    }
}
function keepMark(mark, batches) {
    try {
        window.localStorage.setItem(MARKS_KEY, JSON.stringify((0, tab_watch_lines_1.tabMarksFrom)({ ...readMarks(), [mark]: { at: Date.now(), batches } }, Date.now())));
    }
    catch {
        // Not kept: at worst a hand-over seen again is added again.
    }
}
let turn = Promise.resolve();
/**
 * One taking or clearing at a time across every debaser.site window of this browser (the browser's own lock), so two windows never
 * keep the same hand-over at once; one at a time in this page where the browser has no lock.
 */
function inTurn(work) {
    const locks = typeof navigator !== 'undefined' ? navigator.locks : undefined;
    const run = () => (locks ? locks.request('debaser-tab-watches', work) : work());
    const next = turn.then(run, run);
    turn = next.catch(() => undefined);
    return next;
}
/** The hand-over itself; call only in turn. */
async function takeHeld() {
    if ((await person()) === null)
        return;
    const answer = await (0, own_eye_1.askOwnEye)({ see: 'tab-watches' }, 3000);
    const mark = field(answer, 'mark');
    if (field(answer, 'see') !== 'tab-watches' || typeof mark !== 'string' || !/^[\w.:-]{1,64}$/.test(mark))
        return;
    const { lines, skipped } = (0, tab_watch_lines_1.tabLinesLeft)((0, tab_watch_lines_1.tabLinesFrom)(field(answer, 'lines'), Date.now()), readMarks(), mark);
    const kept = lines.length === 0 ? 'saved' : await noteTabWatches(lines, (batches) => keepMark(mark, skipped / tab_watch_lines_1.TAB_LINES_A_CALL + batches));
    if (kept !== 'saved' && kept !== 'paused')
        return;
    keepMark(mark, 'all');
    await (0, own_eye_1.askOwnEye)({ see: 'tab-watches-taken', mark });
}
let taking = null;
/**
 * What the extension holds, onto the account, and then forgotten by the extension: only once kept (or refused because history is
 * paused, when nothing new is kept). Signed out, a guest, or a failure: the extension goes on holding them. A hand-over already
 * kept here (its mark remembered) is never kept twice: the extension is only told again that it was taken.
 */
function takeTabWatches() {
    taking ?? (taking = inTurn(takeHeld)
        .catch(() => undefined)
        .finally(() => {
        taking = null;
    }));
    return taking;
}
