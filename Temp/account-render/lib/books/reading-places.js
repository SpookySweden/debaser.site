"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PACE_UNITS_MIN = exports.PACE_MINUTES_MIN = exports.PAUSE_MS = exports.NO_PACE = exports.LICENCE_LABEL = exports.FINISH_LINE = exports.paceKey = exports.PACE_KEY_PREFIX = exports.placeKey = exports.PLACE_KEY_PREFIX = void 0;
exports.storyEndOf = storyEndOf;
exports.storyFraction = storyFraction;
exports.finishedAfter = finishedAfter;
exports.placeFromStored = placeFromStored;
exports.storedPlace = storedPlace;
exports.browserPlaces = browserPlaces;
exports.bookOf = bookOf;
exports.shelves = shelves;
exports.whenText = whenText;
exports.finishedWhen = finishedWhen;
exports.coverOf = coverOf;
exports.continueHref = continueHref;
exports.progressText = progressText;
exports.paceAfter = paceAfter;
exports.paceFrom = paceFrom;
exports.chapterLeftText = chapterLeftText;
exports.pageText = pageText;
exports.fingerprint = fingerprint;
const types_1 = require("./types");
/**
 * Keeping your place in every book (SPEC-reading-places.md, Luke 2026-11-13): the pure parts, shared by the reader and /read.
 * - A place as this browser keeps it (`debaser-reader-place:<ref>`): what a visitor's CONTINUE READING is built from. Before
 *   2026-11-13 it was the CFI alone; that still reads, as a place with no title or percent.
 * - The finish line, the two shelves (CONTINUE READING and READ), "when you last read it", and a row's cover.
 * - Your own reading speed in a book, for `7 MIN LEFT IN CHAPTER`.
 */
exports.PLACE_KEY_PREFIX = 'debaser-reader-place:';
const placeKey = (bookRef) => `${exports.PLACE_KEY_PREFIX}${bookRef}`;
exports.placeKey = placeKey;
exports.PACE_KEY_PREFIX = 'debaser-reader-pace:';
const paceKey = (bookRef) => `${exports.PACE_KEY_PREFIX}${bookRef}`;
exports.paceKey = paceKey;
/** The last page: the engine's fraction is where the shown page ends, so the last page reaches 1. */
exports.FINISH_LINE = 0.995;
/**
 * Project Gutenberg's licence, the last part of every one of its EPUBs: in a short story it is over half the book. The book
 * ends where it starts, so "how far" and FINISHED measure the book itself.
 */
exports.LICENCE_LABEL = /PROJECT\s+GUTENBERG\S*\s+LICEN[CS]E/i;
/** Where in the engine's whole-file fraction the book itself ends (the licence's start), from the contents and the sections. */
function storyEndOf(labels) {
    const licence = labels.find((item) => exports.LICENCE_LABEL.test(item.label));
    const start = licence?.start;
    return typeof start === 'number' && start > 0.05 && start < 1 ? start : 1;
}
/** The engine's fraction as a share of the book itself (0 to 1). */
function storyFraction(fraction, storyEnd) {
    if (!Number.isFinite(fraction))
        return 0;
    return Math.min(1, Math.max(0, fraction / (storyEnd > 0 && storyEnd <= 1 ? storyEnd : 1)));
}
/** When a book was finished, after a page turn landing at `fraction`: kept, made now, or emptied when the reader went back. */
function finishedAfter(fraction, held, now = new Date()) {
    if (!Number.isFinite(fraction))
        return held;
    if (fraction >= exports.FINISH_LINE)
        return held ?? now.toISOString();
    return null;
}
/** A place this browser kept, read back: the JSON record, or the old bare CFI. Anything else is nothing. */
function placeFromStored(bookRef, raw) {
    if (!raw)
        return null;
    if ((0, types_1.isCfi)(raw))
        return { bookRef, cfi: raw, page: 0, title: '', progress: 0, finishedAt: null, updatedAt: '' };
    let parsed;
    try {
        parsed = JSON.parse(raw);
    }
    catch {
        return null;
    }
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed))
        return null;
    const record = parsed;
    const clean = (0, types_1.cleanPlace)({
        cfi: typeof record.cfi === 'string' ? record.cfi : null,
        page: typeof record.page === 'number' ? record.page : 0,
        title: typeof record.title === 'string' ? record.title : '',
        progress: typeof record.progress === 'number' ? record.progress : 0,
        finishedAt: typeof record.finishedAt === 'string' ? record.finishedAt : null,
    });
    if (!clean.cfi)
        return null;
    const updatedAt = typeof record.updatedAt === 'string' && !Number.isNaN(Date.parse(record.updatedAt)) ? record.updatedAt : '';
    const workRef = typeof record.workRef === 'string' && /^(books:OL[1-9][0-9]{0,11}W|none)$/.test(record.workRef) ? record.workRef : null;
    return { ...clean, bookRef, updatedAt, workRef };
}
/** A place as this browser keeps it. A blank title keeps the one it had. */
function storedPlace(place, held, now = new Date()) {
    const clean = (0, types_1.cleanPlace)(place);
    return JSON.stringify({ ...clean, title: clean.title || held?.title || '', workRef: clean.workRef ?? held?.workRef ?? null, updatedAt: now.toISOString() });
}
/** Every place this browser kept (a visitor's /read), from a Storage's keys. Unreadable ones are left out. */
function browserPlaces(storage) {
    const found = [];
    for (let index = 0; index < storage.length; index += 1) {
        const key = storage.key(index);
        if (!key || !key.startsWith(exports.PLACE_KEY_PREFIX))
            continue;
        const place = placeFromStored(key.slice(exports.PLACE_KEY_PREFIX.length), storage.getItem(key));
        if (place)
            found.push(place);
    }
    return found;
}
/** The book a place counts as: its work when known (every copy of a book is one book), else its own copy. */
function bookOf(place) {
    const work = typeof place.workRef === 'string' && /^books:OL[1-9][0-9]{0,11}W$/.test(place.workRef) ? place.workRef : null;
    return work ?? /^(books:OL[1-9][0-9]{0,11}W)(?:-pg[1-9][0-9]{0,6})?$/.exec(place.bookRef)?.[1] ?? place.bookRef;
}
/**
 * CONTINUE READING (not finished, last read first) and READ (finished, last finished first). Only places with a page to go
 * back to (your own file can be matched before it is read), and one row a book: the copy last read, when there are many.
 */
function shelves(places) {
    const seen = new Set();
    const once = (place) => {
        const book = bookOf(place);
        if (seen.has(book))
            return false;
        seen.add(book);
        return true;
    };
    const started = places.filter((place) => place.cfi !== null).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    const reading = started.filter((place) => !place.finishedAt).filter(once);
    const read = started
        .filter((place) => place.finishedAt)
        .sort((a, b) => (b.finishedAt ?? '').localeCompare(a.finishedAt ?? ''))
        .filter(once);
    return { reading, read };
}
const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
/** When, as a row says it: TODAY, YESTERDAY, 3 DAYS AGO, or the date (13 NOV 2026). Nothing for an unknown time. */
function whenText(iso, now = new Date()) {
    if (!iso)
        return '';
    const then = new Date(iso);
    if (Number.isNaN(then.getTime()))
        return '';
    const day = (date) => Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
    const days = Math.round((day(now) - day(then)) / 86400000);
    if (days <= 0)
        return 'TODAY';
    if (days === 1)
        return 'YESTERDAY';
    if (days < 7)
        return `${days} DAYS AGO`;
    return `${then.getDate()} ${MONTHS[then.getMonth()]} ${then.getFullYear()}`;
}
/** When a book was finished, to follow "FINISHED": TODAY, YESTERDAY, 3 DAYS AGO, or ON 13 NOV 2026. */
function finishedWhen(iso, now = new Date()) {
    const when = whenText(iso, now);
    return /^[0-9]{1,2} [A-Z]{3} [0-9]{4}$/.test(when) ? `ON ${when}` : when;
}
/**
 * A row's cover, hotlinked from the book's own home (as every thumbnail is): Project Gutenberg's cover for a book with a
 * Gutenberg number, the Internet Archive's picture for one of its books. Null for an IPFS book or your own file.
 */
function coverOf(bookRef) {
    const gutenberg = /^books:OL[1-9][0-9]{0,11}W-pg([1-9][0-9]{0,6})$/.exec(bookRef)?.[1];
    if (gutenberg)
        return `https://www.gutenberg.org/cache/epub/${gutenberg}/pg${gutenberg}.cover.medium.jpg`;
    const archive = (0, types_1.archiveBookId)(bookRef);
    if (archive)
        return `https://archive.org/services/img/${encodeURIComponent(archive)}`;
    return null;
}
/** Where READ goes: the reader at the book, or for your own file /read asking for that file again. */
function continueHref(bookRef) {
    const hash = (0, types_1.ownHash)(bookRef);
    return hash ? `/read?file=${hash}` : `/read/${bookRef}`;
}
/** How far through, as the prompt and a row say it. */
function progressText(place) {
    return `${Math.min(100, Math.max(0, Math.floor(place.progress)))}%`;
}
exports.NO_PACE = { units: 0, minutes: 0 };
/** A turn longer than this was a pause (a cup of tea), not reading: it doesn't count. */
exports.PAUSE_MS = 5 * 60000;
/** Enough to judge: two minutes of reading, over at least three units. */
exports.PACE_MINUTES_MIN = 2;
exports.PACE_UNITS_MIN = 3;
/** One page turn: `before` and `after` are when, and how many units were left in the book. Only reading forward counts. */
function paceAfter(pace, before, after) {
    const read = before.left - after.left;
    const took = after.at - before.at;
    if (!(read > 0) || !(took > 0) || took > exports.PAUSE_MS || read > 30)
        return pace;
    return { units: pace.units + read, minutes: pace.minutes + took / 60000 };
}
/** A pace kept in this browser, read back safely. */
function paceFrom(raw) {
    if (!raw)
        return exports.NO_PACE;
    try {
        const parsed = JSON.parse(raw);
        const units = Number(parsed.units);
        const minutes = Number(parsed.minutes);
        return Number.isFinite(units) && Number.isFinite(minutes) && units >= 0 && minutes >= 0 ? { units, minutes } : exports.NO_PACE;
    }
    catch {
        return exports.NO_PACE;
    }
}
/** `7 MIN LEFT IN CHAPTER` from your own pace, once there's enough to judge; nothing before. */
function chapterLeftText(pace, unitsLeftInChapter) {
    if (pace.minutes < exports.PACE_MINUTES_MIN || pace.units < exports.PACE_UNITS_MIN)
        return '';
    if (typeof unitsLeftInChapter !== 'number' || !Number.isFinite(unitsLeftInChapter) || unitsLeftInChapter < 0)
        return '';
    const minutes = Math.ceil(unitsLeftInChapter / (pace.units / pace.minutes));
    if (minutes <= 1)
        return 'UNDER A MINUTE LEFT IN CHAPTER';
    if (minutes < 60)
        return `${minutes} MIN LEFT IN CHAPTER`;
    const hours = Math.floor(minutes / 60);
    const rest = minutes % 60;
    return `${hours} H${rest > 0 ? ` ${rest} MIN` : ''} LEFT IN CHAPTER`;
}
/** `PAGE 12 OF 300`, for a PDF or a scanned book's pictures. */
function pageText(page, pages) {
    return page > 0 && pages > 0 ? `PAGE ${page} OF ${pages}` : '';
}
// ---------- your own file's fingerprint ----------
/** The SHA-256 of a file's bytes, as 64 hex characters, worked out in this browser. The bytes go nowhere. */
async function fingerprint(file) {
    const digest = await crypto.subtle.digest('SHA-256', await file.arrayBuffer());
    return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}
