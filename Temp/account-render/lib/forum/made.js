"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.madeDay = madeDay;
exports.madeAnchor = madeAnchor;
exports.madeOf = madeOf;
exports.isMadeThread = isMadeThread;
exports.madeThreadTitle = madeThreadTitle;
exports.madeHeading = madeHeading;
exports.dropDuplicateMade = dropDuplicateMade;
exports.thingsOfDay = thingsOfDay;
exports.madeBody = madeBody;
exports.madeKindsIn = madeKindsIn;
exports.thingsShown = thingsShown;
exports.shouldFileMade = shouldFileMade;
/**
 * MADE rows (SPEC-forum-v3.md, M1A to M4A): one quiet board post per person per day, `SWEDEN MADE 3 THINGS TODAY`,
 * filed by the maker's own tab the first time they make something public that day with that kind's switch on. The post
 * stores nothing but its anchor, `made:<person>:<day>`: what it lists is read live from the things themselves
 * (`./made-things.ts`), the way a stream record is drawn from its room, so it grows without edits and a thing deleted
 * later drops out.
 *
 * A *board* anchor, so the one-thread-per-item rule (`forum_threads_anchor_key`, non-board anchors only) never applies
 * and no table changes. Two tabs racing may file two rows for one day: the board shows one (`dropDuplicateMade`).
 *
 * Pure, so `Temp/check-made-posts.cjs` asks the same questions the board does.
 */
const MADE_ANCHOR_PREFIX = 'made:';
/** A day as the row names it: the UTC date, as stream records name theirs, so every reader agrees which day it is. */
function madeDay(at = Date.now()) {
    const date = new Date(at);
    if (Number.isNaN(date.getTime()))
        return '';
    const pad = (value) => String(value).padStart(2, '0');
    return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
}
function madeAnchor(person, day) {
    return { kind: 'board', id: `${MADE_ANCHOR_PREFIX}${person}:${day}`, label: 'MADE' };
}
/** Whose day a thread is the MADE row of, or null for every other thread. */
function madeOf(anchor) {
    if (anchor.kind !== 'board' || !anchor.id.startsWith(MADE_ANCHOR_PREFIX))
        return null;
    const rest = anchor.id.slice(MADE_ANCHOR_PREFIX.length);
    const split = rest.lastIndexOf(':');
    if (split <= 0)
        return null;
    const person = rest.slice(0, split);
    const day = rest.slice(split + 1);
    return /^\d{4}-\d\d-\d\d$/.test(day) ? { person, day } : null;
}
function isMadeThread(thread) {
    return madeOf(thread.anchor) !== null;
}
/** What is stored as the title: never shown as it is (`madeHeading` is), but a search for the name still finds the row. */
function madeThreadTitle(name, day) {
    return `MADE :: ${name.toUpperCase()} :: ${day}`;
}
/**
 * The row's heading (M4A): `SWEDEN MADE 3 THINGS TODAY`, read live from how many things the day holds. While they are
 * being read it says `SWEDEN MADE THINGS TODAY`; on an earlier day, `ON 2026-11-17`.
 */
function madeHeading(name, count, day, today = madeDay()) {
    const what = count === null ? 'THINGS' : `${count} THING${count === 1 ? '' : 'S'}`;
    return `${name.toUpperCase()} MADE ${what} ${day === today ? 'TODAY' : `ON ${day}`}`;
}
/**
 * One row a person a day on the board: when two tabs raced and filed two, the first filed stands and the others are not
 * drawn, unless somebody replied to one (a MADE row with replies stays, like any post).
 */
function dropDuplicateMade(threads) {
    const first = new Map();
    for (const thread of threads) {
        if (!isMadeThread(thread))
            continue;
        const held = first.get(thread.anchor.id);
        if (held === undefined || Date.parse(thread.createdAt) < Date.parse(held.createdAt))
            first.set(thread.anchor.id, thread);
    }
    return threads.filter((thread) => !isMadeThread(thread) || first.get(thread.anchor.id) === thread || thread.comments.length > 0);
}
/** The things of one day, newest first. */
function thingsOfDay(things, day) {
    return things.filter((thing) => madeDay(thing.at) === day).sort((left, right) => Date.parse(right.at) - Date.parse(left.at));
}
/**
 * Which kinds the row lists, as its body says (M1A: a switch off means that kind is not posted). Only the maker can read
 * their own switches (`user_settings` is owner-only), so the maker's tab writes the kinds whose switch is on into the
 * row's body when it files it, and again whenever the switches change that day; every reader then lists only those.
 * The body is the one thing the row stores besides its anchor, and only its owner can change it.
 */
const KINDS_PREFIX = 'LISTS:';
const ALL_KINDS = ['drawings', 'characters', 'files', 'tracks', 'letters'];
function madeBody(switches) {
    return `${KINDS_PREFIX} ${ALL_KINDS.filter((kind) => switches[kind]).join(' ')}`.trim();
}
/** The kinds a row's body allows. An empty or unreadable body lists nothing: a row is always filed with its kinds. */
function madeKindsIn(body) {
    const text = body.trim();
    if (!text.startsWith(KINDS_PREFIX))
        return new Set();
    const words = text.slice(KINDS_PREFIX.length).trim().split(/\s+/);
    return new Set(ALL_KINDS.filter((kind) => words.includes(kind)));
}
/** The things a row shows: its day's, of the kinds its maker had switched on. */
function thingsShown(things, body) {
    const kinds = madeKindsIn(body);
    return things.filter((thing) => kinds.has(thing.kind));
}
/** Whether the maker's tab should file a row now: signed in, that kind's switch on, and no row of theirs for today yet. */
function shouldFileMade(input) {
    if (input.person === null || !input.switchOn || input.day === '')
        return false;
    const anchorId = madeAnchor(input.person, input.day).id;
    return !input.threads.some((thread) => thread.anchor.kind === 'board' && thread.anchor.id === anchorId);
}
