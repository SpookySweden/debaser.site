"use strict";
'use client';
Object.defineProperty(exports, "__esModule", { value: true });
exports.readThumbs = readThumbs;
exports.setThumb = setThumb;
exports.eraseThumbs = eraseThumbs;
exports.useThumbOf = useThumbOf;
exports.useThumbs = useThumbs;
const react_1 = require("react");
const client_1 = require("../supabase/client");
const MAX_THUMBS = 2000;
/** The database answers at most this many rows a question. */
const PAGE = 1000;
const MOCK_KEY = 'debaser.upnext.thumbs.mock.v1';
/** The signed-in account's thumbs as last read, newest first. Null: not read yet. */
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
const clip = (value, max) => value.replace(/\s+/g, ' ').trim().slice(0, max);
/** Who is asking: the account's id, `mock` on the mock site, or null for a visitor or a guest. */
async function person() {
    const db = (0, client_1.getSupabaseBrowserClient)();
    if (db === null)
        return 'mock';
    const { data } = await db.auth.getSession();
    return data.session && !data.session.user.is_anonymous ? data.session.user.id : null;
}
function mockThumbs() {
    try {
        const rows = JSON.parse(window.localStorage.getItem(MOCK_KEY) ?? '[]');
        return Array.isArray(rows) ? rows : [];
    }
    catch {
        return [];
    }
}
function keepMock(thumbs) {
    try {
        window.localStorage.setItem(MOCK_KEY, JSON.stringify(thumbs.slice(0, MAX_THUMBS)));
        return true;
    }
    catch {
        return false;
    }
}
async function readRows(owner) {
    const db = (0, client_1.getSupabaseBrowserClient)();
    if (db === null)
        return mockThumbs();
    const thumbs = [];
    for (let from = 0; from < MAX_THUMBS; from += PAGE) {
        const { data, error } = await db
            .from('up_next_ratings')
            .select('ref, format, title, maker, up, rated_at')
            .eq('person', owner)
            .order('rated_at', { ascending: false })
            .range(from, from + PAGE - 1);
        if (error || !data)
            return null;
        for (const row of data) {
            thumbs.push({ ref: String(row.ref), format: row.format, title: String(row.title ?? ''), maker: String(row.maker ?? ''), up: row.up === true, ratedAt: String(row.rated_at) });
        }
        if (data.length < PAGE)
            break;
    }
    return thumbs;
}
/** The person's thumbs, newest first, read afresh (another device may have rated since). A visitor: none. */
async function readThumbs() {
    const owner = await person();
    if (owner === null) {
        if (held !== null)
            hold(null);
        return [];
    }
    // Another account's lines are never shown while this one's are on the way.
    if (held !== null && held.person !== owner)
        hold(null);
    const thumbs = await readRows(owner);
    if (thumbs === null)
        return held?.thumbs ?? [];
    hold({ person: owner, thumbs });
    return thumbs;
}
/** Thumbs up (true), down (false), or taken back (null). False when it could not be saved; nothing then changes. */
async function setThumb(thing, up) {
    const owner = await person();
    const ref = thing.ref;
    if (owner === null || ref === '' || ref.length > 2048)
        return false;
    const before = held?.person === owner ? held.thumbs : [];
    const now = new Date().toISOString();
    const line = up === null ? null : { ref, format: thing.format, title: clip(thing.title, 200), maker: clip(thing.maker, 100), up, ratedAt: now };
    const after = (rows) => [...(line ? [line] : []), ...rows.filter((row) => row.ref !== ref)];
    const db = (0, client_1.getSupabaseBrowserClient)();
    if (db === null) {
        const rows = after(mockThumbs());
        if (!keepMock(rows))
            return false;
        hold({ person: owner, thumbs: rows });
        return true;
    }
    // Lit at once; put back if the database refuses.
    hold({ person: owner, thumbs: after(before) });
    const table = db.from('up_next_ratings');
    const { error } = line === null
        ? await table.delete().eq('person', owner).eq('ref', ref)
        : await table.upsert({ person: owner, ref, format: line.format, title: line.title, maker: line.maker, up: line.up, rated_at: now }, { onConflict: 'person,ref' });
    if (error === null)
        return true;
    hold({ person: owner, thumbs: before });
    return false;
}
/** ERASE MY HISTORY: every thumb of the person's. */
async function eraseThumbs() {
    const owner = await person();
    if (owner === null)
        return false;
    const db = (0, client_1.getSupabaseBrowserClient)();
    if (db === null) {
        if (!keepMock([]))
            return false;
    }
    else {
        const { error } = await db.from('up_next_ratings').delete().eq('person', owner);
        if (error !== null)
            return false;
    }
    hold({ person: owner, thumbs: [] });
    return true;
}
/** Whether this thing is thumbed up (true), down (false) or neither (null). */
function useThumbOf(ref) {
    (0, react_1.useEffect)(() => {
        if (held === null)
            void readOnce();
    }, []);
    return (0, react_1.useSyncExternalStore)(subscribe, () => held?.thumbs.find((thumb) => thumb.ref === ref)?.up ?? null, () => null);
}
/** Several cards ask as they appear: one read between them. */
let reading = null;
function readOnce() {
    reading ?? (reading = readThumbs()
        .catch(() => [])
        .finally(() => {
        reading = null;
    }));
    return reading;
}
/** The whole list, for the PRIVACY tab. Null while it is read. */
function useThumbs() {
    (0, react_1.useEffect)(() => {
        void readOnce();
    }, []);
    return (0, react_1.useSyncExternalStore)(subscribe, () => held?.thumbs ?? null, () => null);
}
