"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.QUEUE_LOOKUP_SOURCE = exports.QUEUE_TYPES = exports.QUEUE_SOURCES = exports.QUEUE_LATER_SOURCE = exports.QUEUE_MINE_SOURCE = exports.QUEUE_STREAM_SOURCE = exports.AUDIOBOOK_WORD = exports.BLANK_KEYS = void 0;
exports.blankPrefill = blankPrefill;
exports.queueSearchPlan = queueSearchPlan;
exports.withQueueFilter = withQueueFilter;
exports.keepsKind = keepsKind;
exports.roomListable = roomListable;
exports.mineRows = mineRows;
exports.laterRows = laterRows;
exports.screenIsBlank = screenIsBlank;
exports.afterFile = afterFile;
exports.blankStart = blankStart;
const later_1 = require("../watch-later/later");
const bridges_1 = require("../web/bridges");
const web_audio_1 = require("../web/web-audio");
const search_1 = require("../web/search");
const web_filters_1 = require("../web/web-filters");
const rules_1 = require("./rules");
/** In Luke's order (2026-11-03: "Books green, video red, music pink"). */
exports.BLANK_KEYS = [
    { key: 'books', label: 'BOOKS' },
    { key: 'video', label: 'VIDEO' },
    { key: 'music', label: 'MUSIC' },
];
/**
 * What a key puts in the queue window's bar: the search's own filter word, written the archive's way
 * (`type:video`), so the person sees what was asked for and can change or delete it.
 */
function blankPrefill(key) {
    return `type:${key} `;
}
/** `type:audio` is the archive page's word for what the queue calls MUSIC. */
const PRESET = /(^|\s)type:(video|music|audio|books)(?=\s|$)/gi;
/** A word that marks an audiobook, added to a BOOKS search so YouTube and the Archive find the read-aloud ones. */
exports.AUDIOBOOK_WORD = 'audiobook';
/**
 * A source a room can play from: a video its player or an official embed takes, or audio the music bar streams (an
 * audiobook's chapters too, as a block: Luke, 2026-11-11). PODCAST is the saved stream's, not a live source: the queue
 * reads the stream's podcast episodes for it (Luke, 2026-11-11: "audiobooks and other audio" in the queue).
 */
exports.QUEUE_STREAM_SOURCE = 'podcast';
function roomPlays(platform) {
    if (platform === exports.QUEUE_STREAM_SOURCE)
        return true;
    const kinds = web_filters_1.LIVE_SOURCE_KINDS[platform] ?? [];
    return (bridges_1.WATCH_KIND_BY_PLATFORM[platform] !== null && kinds.includes('video')) || ((0, web_audio_1.isBarAudioPlatform)(platform) && kinds.includes('audio'));
}
/**
 * YOUR YOUTUBE (SPEC-up-next.md step 1; Luke, 2026-11-28: "add your youtube to queue search"): the person's likes, the
 * new videos of channels they follow and their playlists' videos, read by the YouTube link the site already has. Not one
 * of the archive's sources: nothing is searched, their own lists are narrowed (`mineRows`). Typed `in:your-youtube`.
 */
exports.QUEUE_MINE_SOURCE = 'your_youtube';
/**
 * WATCH LATER (SPEC-bring-your-history.md, step 2): the list the person keeps on the site, as a source of the queue. Like YOUR YOUTUBE it is
 * one of their own lists, narrowed by the rest of the bar and never searched for (`laterRows`). Typed `in:watch-later`.
 */
exports.QUEUE_LATER_SOURCE = 'watch_later';
/** Either of the person's own lists, typed. */
const OWN_WORD = /(^|\s)in:(?:your[-_]youtube|watch[-_]later)(?=\s|$)/gi;
/** Which of the person's own lists the bar's last `in:` is, or null (the last wins, as on the archive page). */
function ownSaid(bar) {
    const said = bar.match(/(^|\s)in:\S+/gi);
    const last = said === null ? '' : said[said.length - 1];
    if (/in:your[-_]youtube$/i.test(last))
        return exports.QUEUE_MINE_SOURCE;
    return /in:watch[-_]later$/i.test(last) ? exports.QUEUE_LATER_SOURCE : null;
}
/** The word a person's own list is typed as. */
const ownWord = (source) => (source === exports.QUEUE_MINE_SOURCE ? 'in:your-youtube' : 'in:watch-later');
/** The queue search's SOURCE keys (Luke, 2026-11-04: "similar search filters" to the archive's), from the registries. */
exports.QUEUE_SOURCES = web_filters_1.SOURCE_OPTIONS.filter((option) => option.value === 'all' || ((option.value in web_filters_1.LIVE_SOURCE_KINDS || option.value === exports.QUEUE_STREAM_SOURCE) && roomPlays(option.value))).flatMap((option) => (option.value === 'youtube' ? [option, { value: exports.QUEUE_MINE_SOURCE, label: 'YOUR YOUTUBE' }, { value: exports.QUEUE_LATER_SOURCE, label: 'WATCH LATER' }] : [option]));
/** The TYPE keys: the blank screen's three, in Luke's order, behind ALL. A room cannot play a picture or a text. */
exports.QUEUE_TYPES = [
    { value: 'all', label: 'ALL' },
    ...exports.BLANK_KEYS.map(({ key, label }) => ({ value: key, label })),
];
function isQueueSource(value) {
    return exports.QUEUE_SOURCES.some((option) => option.value === value);
}
/**
 * The IMDB key's source (Luke, 2026-11-05: posters and info inside the stream UI). KINO, TMDB's films and shows: a room
 * cannot play them, so it has no SOURCE key and its rows have no ADD. They are for looking a title up.
 */
exports.QUEUE_LOOKUP_SOURCE = 'kino';
/** The bar's `type:` word (the last wins) and the rest of the bar. */
function takePreset(bar) {
    let preset = null;
    const rest = bar
        .replace(PRESET, (_whole, space, word) => {
        const said = word.toLowerCase();
        preset = (said === 'audio' ? 'music' : said);
        return space;
    })
        .replace(/\s+/g, ' ')
        .trim();
    return { preset: preset, rest };
}
/**
 * How the queue window searches for what is in its bar.
 *
 * - No `type:` word: as before - the site's videos and songs, and (with words) every archive row the room can play.
 * - `type:video`: the site's videos; the archive asked for videos only.
 * - `type:music`: the site's songs; the archive's audio, and its videos too - a song or an album uploaded as a
 *   video (YouTube) is music the room plays in the picture.
 * - `type:books`: audiobooks, as audio and as video (read-aloud books on YouTube), found by adding the word
 *   "audiobook" to the words; with no words it lists audiobooks at large. A book's text cannot play in a room,
 *   so text rows are never listed.
 * - `in:`, `from:`, `vibe:` and `sort:` read as on the archive page (web-filters.ts). As there, the site's own files
 *   are for a search with SOURCE ALL; one source is about that source.
 * - `in:your-youtube`: only the person's own YouTube lists, narrowed by the rest of the bar (`mineRows`). Nothing is asked.
 * - `in:watch-later`: only the person's WATCH LATER, narrowed the same way (`laterRows`). Nothing is asked.
 */
function queueSearchPlan(bar) {
    const { preset, rest } = takePreset(bar);
    const typed = (0, web_filters_1.parseWebSearch)(rest);
    const words = typed.text;
    const authors = (0, web_filters_1.authorsOf)(typed);
    const own = ownSaid(rest);
    const lookup = own === null && typed.source === exports.QUEUE_LOOKUP_SOURCE;
    const source = own !== null ? own : isQueueSource(typed.source) || lookup ? typed.source : 'all';
    const anywhere = source === 'all';
    const filters = { source, authors, vibe: typed.vibe === true, sort: (0, web_filters_1.sortOf)(typed) };
    if (own !== null)
        return { words, preset, site: { videos: false, songs: false }, ask: null, ...filters };
    // Films and shows, whatever TYPE was typed: nothing of the site's, and words are the only thing TMDB can look for.
    if (lookup)
        return { words, preset: null, site: { videos: false, songs: false }, ask: words.length === 0 ? null : { words, type: 'video', keep: 'video' }, ...filters };
    // A creator is something to look for, with no words at all.
    const empty = words.length === 0 && authors.length === 0;
    if (preset === 'video')
        return { words, preset, site: { videos: anywhere, songs: false }, ask: empty ? null : { words, type: 'video', keep: 'video' }, ...filters };
    if (preset === 'music')
        return { words, preset, site: { videos: false, songs: anywhere }, ask: empty ? null : { words, type: 'all', keep: 'both' }, ...filters };
    if (preset === 'books') {
        const asked = words.length === 0 ? exports.AUDIOBOOK_WORD : `${words} ${exports.AUDIOBOOK_WORD}`;
        return { words, preset, site: { videos: false, songs: false }, ask: { words: asked, type: 'all', keep: 'both' }, ...filters };
    }
    return { words, preset: null, site: { videos: anywhere, songs: anywhere }, ask: empty ? null : { words, type: 'all', keep: 'both' }, ...filters };
}
/**
 * A filter key pressed: the bar with that filter set (or taken out, for ALL and the defaults), its words untouched,
 * and any filter the queue does not read (`type:image`, `in:podcast`) tidied away. The bar stays the one truth, as on the
 * archive page. `type:` goes first, where a blank screen's key puts it. IMDB's lookup has no TYPE: pressing IMDB drops
 * the TYPE, and pressing a TYPE leaves the lookup for a search of what a room can play.
 */
function withQueueFilter(bar, key, value) {
    // YOUR YOUTUBE's or WATCH LATER's word is kept aside while the others are read, and goes last, where typing goes on from.
    const unmined = bar.replace(OWN_WORD, '$1').replace(/\s+/g, ' ').trim();
    const pressedOwn = key === 'in' && (value === exports.QUEUE_MINE_SOURCE || value === exports.QUEUE_LATER_SOURCE) ? value : null;
    const own = pressedOwn ?? (key !== 'in' ? ownSaid(bar) : null);
    if (own !== null) {
        const others = pressedOwn !== null ? siteFilter(unmined, 'in', 'all') : siteFilter((0, web_filters_1.withFilter)(unmined, 'in', 'all'), key, value);
        return [others, ownWord(own)].filter((part) => part.length > 0).join(' ');
    }
    return siteFilter(unmined, key, value);
}
/** `withQueueFilter` for every other source. */
function siteFilter(bar, key, value) {
    const { preset, rest } = takePreset(bar);
    const typed = (0, web_filters_1.parseWebSearch)(key === 'type' ? rest : (0, web_filters_1.withFilter)(rest, key, value));
    const lookup = typed.source === exports.QUEUE_LOOKUP_SOURCE && key !== 'type';
    const typeKey = key === 'type' ? exports.QUEUE_TYPES.find((option) => option.value === value && option.value !== 'all')?.value ?? null : preset;
    const chosen = lookup ? null : typeKey;
    const others = (0, web_filters_1.formatWebSearch)({ ...typed, type: 'all', source: isQueueSource(typed.source) || lookup ? typed.source : 'all' });
    return [chosen === null ? '' : `type:${chosen}`, others].filter((part) => part.length > 0).join(' ');
}
/** Whether a row of one of the plan's searches is kept. */
function keepsKind(keep, kind) {
    if (keep === 'video')
        return kind === 'video';
    if (keep === 'audio')
        return kind === 'audio';
    return kind === 'video' || kind === 'audio';
}
/**
 * Whether a search result is listed in a room's queue browser: of a kind the search keeps, and something a room can play, or a
 * KINO lookup (looked up, not added). A title on a friend's media server plays in a room from that server (its WATCH ON row);
 * it has no platform player, so until 2026-11-08 it was dropped from every search but a KINO one.
 */
function roomListable(item, keep, lookingUp) {
    if (!keepsKind(keep, item.kind))
        return false;
    if (lookingUp)
        return true;
    if ((0, web_audio_1.playsInBar)(item))
        return true;
    if (item.media !== undefined && item.media.copies.length > 0)
        return true;
    const link = (0, bridges_1.watchLinkForItem)(item);
    return link !== null && (0, bridges_1.isQueueableWebLink)(link);
}
/**
 * YOUR YOUTUBE's rows: likes (newest like first), new uploads (newest first), playlist videos, Watch Later and watch history
 * take turns, each video once. The words narrow them as they are typed, part words too, against the title and the channel (`vibe:on` takes any
 * word, else every word); `from:` keeps a channel; BOOKS keeps what says audiobook; DATE orders by the video's own day.
 * There are no counts here, so POPULAR is the plain order.
 */
function mineRows(lists, plan) {
    const newestFirst = (a, b) => b.publishedAt.localeCompare(a.publishedAt);
    const turns = [lists.liked, [...lists.uploads].sort(newestFirst), lists.playlistVideos, lists.watchLater ?? [], lists.watched ?? []];
    const once = new Map();
    for (let at = 0; at < Math.max(...turns.map((list) => list.length)); at += 1) {
        for (const list of turns)
            if (at < list.length && !once.has(list[at].id))
                once.set(list[at].id, list[at]);
    }
    const lower = (text) => text.normalize('NFKC').toLowerCase();
    const wanted = lower(plan.words).split(/\s+/).filter((word) => word.length > 0);
    const authors = (0, search_1.authorList)(plan.authors);
    const rows = [...once.values()].filter((item) => {
        if (!roomListable(item, 'video', false))
            return false;
        if (authors !== null && !(0, search_1.matchesAuthor)(item, authors))
            return false;
        if (plan.preset === 'books' && !lower(item.title).includes(exports.AUDIOBOOK_WORD))
            return false;
        const have = lower(`${item.title} ${item.creator ?? ''}`);
        if (wanted.length === 0)
            return true;
        return plan.vibe ? wanted.some((word) => have.includes(word)) : wanted.every((word) => have.includes(word));
    });
    if (plan.sort.sort !== 'date')
        return rows;
    return rows.sort(plan.sort.dir === 'asc' ? (a, b) => -newestFirst(a, b) : newestFirst);
}
/**
 * WATCH LATER's rows for the queue (kind-aware: each is the MEDIA card the line was saved from, `itemOfThing`, so QUEUE draws it as it draws
 * any result). Only what is still to watch, and only what a room can play (`roomListable`). The words narrow them as they are typed, part words too,
 * against the title and the channel (`vibe:on` takes any word, else every word); `from:` keeps a channel; BOOKS keeps what says audiobook;
 * DATE orders by the day it was saved, newest first. Nothing is asked of anybody.
 */
function laterRows(things, plan) {
    const lower = (text) => text.normalize('NFKC').toLowerCase();
    const wanted = lower(plan.words).split(/\s+/).filter((word) => word.length > 0);
    const authors = (0, search_1.authorList)(plan.authors);
    const kept = (0, later_1.toWatch)(things).filter((thing) => {
        const item = (0, later_1.itemOfThing)(thing);
        if (item === null || !roomListable(item, 'both', false))
            return false;
        if (authors !== null && !(0, search_1.matchesAuthor)(item, authors))
            return false;
        if (plan.preset === 'books' && !lower(item.title).includes(exports.AUDIOBOOK_WORD))
            return false;
        if (plan.preset === 'video' && item.kind !== 'video')
            return false;
        if (plan.preset === 'music' && item.kind !== 'audio')
            return false;
        const have = lower(`${item.title} ${item.creator ?? ''}`);
        if (wanted.length === 0)
            return true;
        return plan.vibe ? wanted.some((word) => have.includes(word)) : wanted.every((word) => have.includes(word));
    });
    // The list is newest saved first; DATE oldest first turns it round.
    const rows = kept.map((thing) => (0, later_1.itemOfThing)(thing));
    return plan.sort.sort === 'date' && plan.sort.dir === 'asc' ? rows.reverse() : rows;
}
/** Black: nothing on screen - no current play, or one the queue no longer holds. */
function screenIsBlank(room, queue) {
    return room.currentEntryId === null || !queue.some((entry) => entry.id === room.currentEntryId);
}
/**
 * What the host's player does when a file ends (or SKIP is pressed): the next thing queued, or, with nothing
 * left, back to black. A live stream never ends, so it never gets here.
 */
function afterFile(queue) {
    const next = (0, rules_1.nextToPlay)(queue);
    return next === undefined ? { kind: 'black' } : { kind: 'next', entry: next };
}
/** A black screen with something now in the queue: the host starts it. Null while there is nothing, or a file is on. */
function blankStart(room, queue) {
    if (!screenIsBlank(room, queue))
        return null;
    return (0, rules_1.nextToPlay)(queue) ?? null;
}
