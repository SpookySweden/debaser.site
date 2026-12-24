"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PLAYED_DAYS = exports.JOB_NAMES = exports.UP_NEXT_JOBS = void 0;
exports.cardsAllowed = cardsAllowed;
exports.endedEntry = endedEntry;
exports.playedKeys = playedKeys;
exports.playedSet = playedSet;
exports.endingTold = endingTold;
exports.titleWords = titleWords;
exports.rotated = rotated;
exports.pickCards = pickCards;
const web_audio_1 = require("../web/web-audio");
const blank_screen_1 = require("./blank-screen");
const links_1 = require("./links");
const music_rooms_1 = require("./music-rooms");
const rules_1 = require("./rules");
const up_next_format_1 = require("./up-next-format");
const up_next_series_1 = require("./up-next-series");
exports.UP_NEXT_JOBS = ['carry', 'like', 'else'];
exports.JOB_NAMES = { carry: 'CARRY ON', like: 'LIKE THIS', else: 'SOMETHING ELSE' };
/** How long a play keeps a thing off the cards. */
exports.PLAYED_DAYS = 30;
/** PLAY FOR YOU running, a repeat switch on, or following someone's listening: the queue does not end, so no cards. */
function cardsAllowed(state) {
    return !state.radio && !state.loop && !state.following;
}
/**
 * What just ended, when a room's queue has run out: the screen is black, nothing waits in the queue, and something has
 * played here since it was last cleared. Null otherwise.
 */
function endedEntry(read) {
    if (read.room.endedAt !== null || !(0, blank_screen_1.screenIsBlank)(read.room, read.queue) || (0, rules_1.upcoming)(read.queue).length > 0)
        return null;
    const played = (0, music_rooms_1.playedSinceCleared)(read);
    return played[played.length - 1] ?? null;
}
const ARCHIVE_PAGE = /^https:\/\/(?:www\.)?archive\.org\/(?:embed|details)\/([^/?#]+)/;
const ARCHIVE_FILE = /^https:\/\/(?:www\.)?archive\.org\/download\/([^/?#]+)\//;
/**
 * One name for a thing however its address is written. `own` is the thing itself; `wider` is what a play of it also
 * counts against (an episode's file counts against its Archive item, so the whole item is not offered again, while the
 * item's other episodes still are).
 */
function playedKeys(ref) {
    const web = (0, web_audio_1.parseWebAudioSrc)(ref);
    if (web)
        return { own: `${web.platform}:${web.externalId}`, wider: [] };
    const page = ARCHIVE_PAGE.exec(ref);
    if (page)
        return { own: `internet_archive:${page[1]}`, wider: [] };
    const file = ARCHIVE_FILE.exec(ref);
    if (file)
        return { own: ref, wider: [`internet_archive:${file[1]}`] };
    try {
        const url = new URL(ref);
        const video = url.protocol === 'https:' || url.protocol === 'http:' ? (0, links_1.youtubeId)(url) : null;
        if (video !== null)
            return { own: `youtube:${video}`, wider: [] };
    }
    catch {
        // Not an address: a `file:` or `platform:id` ref, kept as it is.
    }
    return { own: ref, wider: [] };
}
/** Every key the given plays count against. */
function playedSet(refs) {
    const keys = new Set();
    for (const ref of refs) {
        const { own, wider } = playedKeys(ref);
        keys.add(own);
        for (const one of wider)
            keys.add(one);
    }
    return keys;
}
/**
 * Whether what ended says which format it is. A YouTube video YouTube said nothing about, or an Archive player the
 * Archive did not describe, may be music or not: no cards then, rather than a mix.
 */
function endingTold(clues, archiveKind = null) {
    const src = clues.src ?? '';
    if (playedKeys(src).own.startsWith('youtube:'))
        return typeof clues.youtubeCategory === 'string';
    return !ARCHIVE_PAGE.test(src) || archiveKind !== null;
}
const name = (maker) => maker.trim().toLowerCase();
/** What is usually played straight after what ended counts as much as a thumb on its maker, and a little more. */
const FOLLOWS_LEAN = 1.5;
/** Words in a title that say nothing about what it is like. */
const PLAIN_WORDS = new Set('about after again also audio audiobook book chapter episode from full have here into movie music official part podcast season show some that their them then there these they this trailer video what when where which will with your lyrics remastered version feat live free'.split(' '));
/** The telling words of some titles, most often first, then as they came: what LIKE THIS looks for. */
function titleWords(titles, most = 3) {
    const counted = new Map();
    for (const title of titles) {
        for (const word of title.toLowerCase().split(/[^\p{L}\p{N}]+/u)) {
            if (word.length < 4 || /\d/.test(word) || PLAIN_WORDS.has(word))
                continue;
            counted.set(word, (counted.get(word) ?? 0) + 1);
        }
    }
    return [...counted].sort((a, b) => b[1] - a[1]).slice(0, most).map(([word]) => word);
}
/** The same list started somewhere else, always the same place for the same ending: SOMETHING ELSE is not always the first thing. */
function rotated(list, seed) {
    let sum = 0;
    for (const letter of seed)
        sum = (sum * 31 + letter.charCodeAt(0)) >>> 0;
    const start = list.length === 0 ? 0 : sum % list.length;
    return [...list.slice(start), ...list.slice(0, start)];
}
/** The names a candidate goes by: its ref, and the address a room would queue it at. */
const keysOf = (candidate) => [candidate.ref, ...(candidate.alsoAt ? [candidate.alsoAt] : [])].map((ref) => playedKeys(ref).own);
/** How much one title word leans a card, next to 1 for its maker; and the most words that count. */
const WORD_LEAN = 0.25;
const WORDS_COUNTED = 2;
/**
 * How far the thumbs lean a candidate: above 0 sooner, below 0 later. A maker, or a word, counts by which way most of
 * its thumbs point, never by how many there are: a little, not a ban.
 */
function leaning(thumbs) {
    const makers = new Map();
    const words = new Map();
    const add = (map, key, up) => map.set(key, (map.get(key) ?? 0) + (up ? 1 : -1));
    for (const thumb of thumbs) {
        if (name(thumb.maker))
            add(makers, name(thumb.maker), thumb.up);
        for (const word of titleWords([thumb.title], 20))
            add(words, word, thumb.up);
    }
    return (candidate) => {
        const maker = Math.sign(makers.get(name(candidate.maker)) ?? 0);
        let word = 0;
        for (const one of titleWords([candidate.title], 20))
            word += Math.sign(words.get(one) ?? 0);
        return maker + WORD_LEAN * Math.max(-WORDS_COUNTED, Math.min(WORDS_COUNTED, word));
    };
}
/** Up to three cards, one a job, in the jobs' order. */
function pickCards(ended, candidates, context) {
    const recent = new Map();
    for (const maker of context.recentMakers)
        if (name(maker))
            recent.set(name(maker), (recent.get(name(maker)) ?? 0) + 1);
    const justHad = (candidate) => recent.get(name(candidate.maker)) ?? 0;
    const thumbs = context.thumbs ?? [];
    const down = new Set(thumbs.filter((thumb) => !thumb.up).map((thumb) => thumb.ref));
    const format = (0, up_next_format_1.readFormat)(ended);
    const lean = leaning(thumbs.filter((thumb) => thumb.format === format));
    const taken = new Set();
    const cards = [];
    for (const job of exports.UP_NEXT_JOBS) {
        let wanted = candidates.filter((candidate) => candidate.job === job);
        // SOMETHING ELSE: a maker you have not just had.
        if (job === 'else')
            wanted = wanted.filter((candidate) => justHad(candidate) === 0);
        // CARRY ON: the next one before anything else by the same maker.
        const next = (candidate) => job === 'carry' && (candidate.nextUnplayed === true || candidate.follows === true);
        // LIKE THIS: a maker you have just had a lot of comes lower. Each job: what the thumbs lean towards comes sooner.
        const usual = (candidate) => {
            const at = Math.min(...keysOf(candidate).map((key) => context.follows?.indexOf(key) ?? -1).filter((one) => one >= 0));
            return Number.isFinite(at) ? FOLLOWS_LEAN / (1 + at / 4) : 0;
        };
        const score = (candidate) => lean(candidate) + (context.taste?.(candidate) ?? 0) + usual(candidate) - (job === 'like' ? justHad(candidate) : 0);
        wanted = [...wanted].sort((a, b) => Number(next(b)) - Number(next(a)) || score(b) - score(a));
        const card = wanted.find((candidate) => {
            const keys = keysOf(candidate);
            if (keys.some((key) => taken.has(key) || context.barred.has(key) || down.has(key)))
                return false;
            if (!(job === 'carry' && candidate.nextUnplayed === true) && keys.some((key) => context.played.has(key)))
                return false;
            // YouTube said nothing about this one: it may be music or not.
            if (keys[0].startsWith('youtube:') && typeof candidate.clues.youtubeCategory !== 'string')
                return false;
            // A single episode nobody has started: only episode one of a story. (CARRY ON's next one knows where you are.)
            const kind = (0, up_next_format_1.readFormat)(candidate.clues);
            if (!next(candidate) && kind !== 'music' && !(0, up_next_series_1.loneEpisodeAllowed)((0, up_next_series_1.showOrder)({ format: kind, itunesType: candidate.itunesType }), candidate.title, false))
                return false;
            return (0, up_next_format_1.sameFormat)(ended, candidate.clues);
        });
        if (card === undefined)
            continue;
        for (const key of keysOf(card))
            taken.add(key);
        cards.push(card);
    }
    return cards;
}
