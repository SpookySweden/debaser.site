"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TAB_SITE_NAMES = exports.TAB_MOST_LINES = exports.TAB_KEEP_DAYS = exports.TAB_LINES_A_CALL = exports.TAB_MIN_SECONDS = void 0;
exports.tabSite = tabSite;
exports.tabAddress = tabAddress;
exports.tabLinesFrom = tabLinesFrom;
exports.tabMarksFrom = tabMarksFrom;
exports.tabLinesLeft = tabLinesLeft;
exports.mergeTabWatches = mergeTabWatches;
exports.playedWords = playedWords;
const hosts_1 = require("../web/hosts");
/** At least this many seconds played before anything is noted (SPEC step 8). */
exports.TAB_MIN_SECONDS = 30;
/** One hand-over says at most this many seconds of one thing (a day). */
const TAB_MOST_SECONDS = 86400;
/** A length past this (100 hours) is not a length. */
const TAB_MOST_LENGTH = 360000;
/** The database takes at most this many lines a call. */
exports.TAB_LINES_A_CALL = 200;
exports.TAB_KEEP_DAYS = 90;
exports.TAB_MOST_LINES = 2000;
const DAY_MS = 86400000;
const onHost = (host, of) => host === of || host.endsWith(`.${of}`);
/** Which media site an https address is on, or null for any other site (the same list as the database's `tab_watch_site`). */
function tabSite(address) {
    let url;
    try {
        url = new URL(address);
    }
    catch {
        return null;
    }
    if (url.protocol !== 'https:' || url.username !== '' || url.password !== '' || (url.port !== '' && url.port !== '443'))
        return null;
    const host = url.hostname.toLowerCase();
    if (onHost(host, 'youtube.com') || onHost(host, 'youtu.be'))
        return 'youtube';
    if (onHost(host, 'archive.org'))
        return 'archive';
    if (onHost(host, 'vimeo.com'))
        return 'vimeo';
    if (onHost(host, 'bandcamp.com'))
        return 'bandcamp';
    if (onHost(host, 'twitch.tv'))
        return 'twitch';
    if (onHost(host, 'soundcloud.com'))
        return 'soundcloud';
    if (hosts_1.PEERTUBE_INSTANCES.includes(host))
        return 'peertube';
    return null;
}
const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/;
/**
 * One address per thing: a YouTube video, however it was opened (watch?v=, /shorts/, /live/, /embed/, youtu.be, music.youtube.com,
 * with &t= or &list= after it), is `https://www.youtube.com/watch?v=<id>`; any other address loses its #part and its ?part, so nothing
 * typed (a search) is ever kept. Null: not a media site's, or a YouTube page that is not a video (its search results, a channel).
 */
function tabAddress(address) {
    if (tabSite(address) === null)
        return null;
    const url = new URL(address);
    url.hash = '';
    if (tabSite(address) !== 'youtube') {
        url.search = '';
        return url.toString();
    }
    const host = url.hostname.toLowerCase();
    const path = url.pathname.split('/').filter(Boolean);
    const id = host === 'youtu.be' || host.endsWith('.youtu.be') ? path[0] : path[0] === 'watch' ? url.searchParams.get('v') : ['shorts', 'live', 'embed', 'v'].includes(path[0] ?? '') ? path[1] : null;
    return id && YOUTUBE_ID.test(id) ? `https://www.youtube.com/watch?v=${id}` : null;
}
/** The site's own name for a line's list. */
exports.TAB_SITE_NAMES = {
    youtube: 'YOUTUBE',
    archive: 'INTERNET ARCHIVE',
    vimeo: 'VIMEO',
    bandcamp: 'BANDCAMP',
    twitch: 'TWITCH',
    soundcloud: 'SOUNDCLOUD',
    peertube: 'PEERTUBE',
};
const field = (value, name) => (typeof value === 'object' && value !== null ? value[name] : undefined);
const count = (value) => (typeof value === 'number' && Number.isFinite(value) ? Math.floor(value) : null);
/**
 * What the extension handed over, as lines the site may keep: media sites only, https only, 30 seconds or more, a title of plain
 * words, times within the last 90 days and not ahead of now. Anything else is dropped, never mended. Each address once (`tabAddress`;
 * two lines of one thing add up). At most `TAB_MOST_LINES`.
 */
function tabLinesFrom(value, now) {
    if (!Array.isArray(value))
        return [];
    const lines = [];
    const oldest = now - exports.TAB_KEEP_DAYS * DAY_MS;
    for (const each of value.slice(0, exports.TAB_MOST_LINES)) {
        const given = field(each, 'address');
        if (typeof given !== 'string' || given.length < 9 || given.length > 2000)
            continue;
        const address = tabAddress(given);
        if (address === null || address.length > 2000)
            continue;
        const seconds = count(field(each, 'seconds'));
        if (seconds === null || seconds < exports.TAB_MIN_SECONDS)
            continue;
        const length = count(field(each, 'length'));
        const title = field(each, 'title');
        const first = count(field(each, 'first')) ?? now;
        const last = count(field(each, 'last')) ?? now;
        const at = (time) => Math.min(now, Math.max(oldest, time));
        lines.push({
            address,
            title: typeof title === 'string' ? title.replace(/\s+/g, ' ').trim().slice(0, 300) : '',
            seconds: Math.min(seconds, TAB_MOST_SECONDS),
            length: length !== null && length >= 1 && length <= TAB_MOST_LENGTH ? length : null,
            first: at(first),
            last: Math.max(at(first), at(last)),
        });
    }
    const byAddress = new Map();
    for (const line of lines) {
        const before = byAddress.get(line.address);
        byAddress.set(line.address, before === undefined
            ? line
            : {
                address: line.address,
                title: line.title || before.title,
                seconds: Math.min(before.seconds + line.seconds, TAB_MOST_SECONDS),
                length: line.length ?? before.length,
                first: Math.min(before.first, line.first),
                last: Math.max(before.last, line.last),
            });
    }
    return [...byAddress.values()];
}
const MARKS_KEEP = 50;
/** The kept record, read back: well-formed entries of the last 14 days, the newest 50. */
function tabMarksFrom(saved, now) {
    const marks = {};
    if (typeof saved !== 'object' || saved === null)
        return marks;
    const entries = Object.entries(saved)
        .map(([mark, value]) => [mark, field(value, 'at'), field(value, 'batches')])
        .filter(([mark, at, batches]) => /^[\w.:-]{1,64}$/.test(mark) && typeof at === 'number' && now - at < 14 * DAY_MS && at <= now + 60000 && (batches === 'all' || (typeof batches === 'number' && Number.isInteger(batches) && batches >= 0)))
        .sort((a, b) => Number(b[1]) - Number(a[1]))
        .slice(0, MARKS_KEEP);
    for (const [mark, at, batches] of entries)
        marks[mark] = { at: at, batches: batches };
    return marks;
}
/** The lines of a hand-over still to be kept: none if all of it was, else those after the batches already kept. */
function tabLinesLeft(lines, marks, mark) {
    const done = Object.prototype.hasOwnProperty.call(marks, mark) ? marks[mark].batches : 0;
    if (done === 'all')
        return { lines: [], skipped: lines.length };
    const skipped = Math.min(lines.length, done * exports.TAB_LINES_A_CALL);
    return { lines: lines.slice(skipped), skipped };
}
/**
 * The lines added to what is kept (the mock site's copy; the database does the same in `tab_watches_note`): the same address adds
 * its seconds and keeps its first time; newest first; past 90 days and past 2000 go.
 */
function mergeTabWatches(kept, lines, now) {
    const byAddress = new Map(kept.map((watch) => [watch.address, watch]));
    for (const line of lines) {
        const site = tabSite(line.address);
        if (site === null)
            continue;
        const before = byAddress.get(line.address);
        const firstAt = new Date(line.first).toISOString();
        const lastAt = new Date(line.last).toISOString();
        byAddress.set(line.address, before === undefined
            ? { address: line.address, title: line.title, site, seconds: line.seconds, length: line.length, firstAt, lastAt }
            : {
                ...before,
                title: line.title || before.title,
                seconds: Math.min(before.seconds + line.seconds, 10000000),
                length: line.length ?? before.length,
                firstAt: firstAt < before.firstAt ? firstAt : before.firstAt,
                lastAt: lastAt > before.lastAt ? lastAt : before.lastAt,
            });
    }
    const oldest = new Date(now - exports.TAB_KEEP_DAYS * DAY_MS).toISOString();
    return [...byAddress.values()]
        .filter((watch) => watch.lastAt >= oldest)
        .sort((a, b) => b.lastAt.localeCompare(a.lastAt))
        .slice(0, exports.TAB_MOST_LINES);
}
/** "12 MIN OF 45", "40 S": how long it was played, and its length when known. */
function playedWords(watch) {
    const words = (seconds) => (seconds < 120 ? `${seconds} S` : seconds < 7200 ? `${Math.round(seconds / 60)} MIN` : `${Math.round(seconds / 360) / 10} H`);
    return watch.length === null ? words(watch.seconds) : `${words(watch.seconds)} OF ${words(watch.length)}`;
}
