"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ASKED_ONLY_WHEN_CHOSEN = exports.LANGUAGE_OPTIONS = exports.TYPE_OPTIONS = exports.SOURCE_OPTIONS = exports.LIVE_PROVIDERS = exports.ON_NOW_SOURCES = exports.LIVE_SOURCE_KINDS = exports.READING_SOURCES = void 0;
exports.isReadingSource = isReadingSource;
exports.sourceWord = sourceWord;
exports.readSource = readSource;
exports.readType = readType;
exports.languageLabel = languageLabel;
exports.sortOf = sortOf;
exports.authorsOf = authorsOf;
exports.parseWebSearch = parseWebSearch;
exports.authorWord = authorWord;
exports.formatWebSearch = formatWebSearch;
exports.withAuthor = withAuthor;
exports.withoutAuthor = withoutAuthor;
exports.withoutFilters = withoutFilters;
exports.hasFilters = hasFilters;
exports.sourceGroups = sourceGroups;
exports.withFilter = withFilter;
exports.searchAddress = searchAddress;
exports.boxFromAddress = boxFromAddress;
exports.sourcesToAsk = sourcesToAsk;
exports.anchorsWildcard = anchorsWildcard;
exports.matchesFilters = matchesFilters;
exports.suggestFilterValues = suggestFilterValues;
exports.activeFilter = activeFilter;
const search_1 = require("./search");
const media_servers_1 = require("./media-servers");
const types_1 = require("./types");
const web_sort_1 = require("./web-sort");
const language_1 = require("./language");
const attribute_filters_1 = require("./attribute-filters");
// A media server's titles are saved rows too (SPEC-media-servers.md): read with the stream, never asked live.
const streamPlatform = (platform) => types_1.STREAM_PLATFORMS.includes(platform) || (0, media_servers_1.isMediaServerId)(platform);
/**
 * WHERE FROM's READING group (SPEC-media-feed.md, list 3): the four kinds of reading `/api/web/brief` serves. Each is a
 * SOURCE of its own, `in:news`; neither the stream nor a live source is asked for it, the page reads the brief instead
 * (WebStream.tsx), and an ALL search never shows reading. The keys say the kinds in the plural, as the spec wrote them.
 */
exports.READING_SOURCES = ['paper', 'news', 'longread', 'tech'];
const READING_LABELS = { paper: 'PAPERS', news: 'NEWS', longread: 'LONG READS', tech: 'TECH' };
function isReadingSource(source) {
    return typeof source === 'string' && exports.READING_SOURCES.includes(source);
}
/**
 * Every live source and the kinds of item it can return. The client asks exactly these
 * (scripts/check-web-live-merge.cjs holds them against the server's SEARCH_PROVIDERS).
 */
exports.LIVE_SOURCE_KINDS = {
    youtube: ['video'],
    internet_archive: ['video', 'audio', 'image', 'text', 'other'],
    wikimedia_commons: ['video', 'audio', 'image', 'text', 'other'],
    peertube: ['video'],
    openverse: ['image'],
    // TMDB's films and shows: asked only when KINO is the SOURCE (`sourcesToAsk`), never in an ALL search.
    kino: ['video'],
    // Asked only when chosen, as KINO is (`sourcesToAsk`): Open Library's books and LibriVox's audiobooks (SPEC-books.md).
    books: ['text'],
    audiobooks: ['audio'],
    // Anna's Archive (Luke, 2026-11-13: "annahs archive as a specific search option under where from"). Reaches the
    // real mirrors through the server's shadow-books fetch (DoH, proxies — Vercel's DNS refuses the real hosts). When
    // nothing is reachable the source answers with no items; the panel still lists it so the reader can pick it.
    anna: ['text'],
    // Twitch's channels live now (SPEC-live-streams.md): video, and only ever live.
    twitch: ['video'],
};
/** The live sources that can say what is on now: the only ones the `[ ● LIVE ]` key asks (SPEC-live-streams.md). */
exports.ON_NOW_SOURCES = ['twitch', 'youtube'];
exports.LIVE_PROVIDERS = Object.keys(exports.LIVE_SOURCE_KINDS);
/** How many creators the `from:` suggestion list offers at once. */
const MAX_CREATOR_SUGGESTIONS = 8;
/** A platform as it is typed after `in:`: its id with hyphens, `internet-archive`. */
function sourceWord(value) {
    return value.replace(/_/g, '-');
}
/**
 * The SOURCE choices, from the registries: KINO, then every platform the stream reads or a search asks, in
 * the labels' order. A new provider or stream adapter appears here by itself. (Vimeo, reached only by a pasted
 * link, is neither, so it is not offered.) The media servers are not choices (Luke, 2026-11-02: "remove the
 * 'server 1 server 2' search parameters"): their titles show in every search, with a SERVER button each.
 * SAVED (the hourly stream alone) is not a choice either (Luke, 2026-11-03): the stream shows in every ALL search.
 */
exports.SOURCE_OPTIONS = [
    { value: 'all', label: 'ALL' },
    { value: 'kino', label: types_1.PLATFORM_LABELS.kino },
    ...Object.keys(types_1.PLATFORM_LABELS)
        .filter((platform) => platform !== 'kino' && !(0, media_servers_1.isMediaServerId)(platform) && (platform in exports.LIVE_SOURCE_KINDS || streamPlatform(platform)))
        .map((platform) => ({ value: platform, label: types_1.PLATFORM_LABELS[platform] })),
    ...exports.READING_SOURCES.map((platform) => ({ value: platform, label: READING_LABELS[platform] })),
];
// Luke, 2026-11-13 ("two book buttons in the media filter"): the TEXT kind is back under WHAT KIND and the BOOKS group
// is back under WHERE FROM with Anna's Archive as a new source. One filter of each kind for books, as before.
exports.TYPE_OPTIONS = [
    { value: 'all', label: 'ALL' },
    { value: 'video', label: 'VIDEO' },
    { value: 'audio', label: 'AUDIO' },
    { value: 'image', label: 'IMAGE' },
    { value: 'text', label: 'TEXT' },
];
/** Short words people will type, beside each platform's own (`in:archive`, `in:commons`). */
const SOURCE_ALIASES = {
    archive: 'internet_archive',
    ia: 'internet_archive',
    commons: 'wikimedia_commons',
    wikimedia: 'wikimedia_commons',
    yt: 'youtube',
    ttv: 'twitch',
    tmdb: 'kino',
    annas: 'anna',
    annas_archive: 'anna',
    papers: 'paper',
    long_read: 'longread',
    long_reads: 'longread',
    longreads: 'longread',
    reads: 'longread',
};
function readSource(word) {
    if (typeof word !== 'string')
        return null;
    const wanted = word.trim().toLowerCase().replace(/-/g, '_');
    const alias = Object.prototype.hasOwnProperty.call(SOURCE_ALIASES, wanted) ? SOURCE_ALIASES[wanted] : undefined;
    if (alias !== undefined)
        return alias;
    // Without the hyphen is the same source: `in:server1` is `in:server-1` (Luke, 2026-11-01).
    const squashed = wanted.replace(/_/g, '');
    return (exports.SOURCE_OPTIONS.find((option) => option.value === wanted)?.value ??
        exports.SOURCE_OPTIONS.find((option) => option.value.replace(/_/g, '') === squashed)?.value ??
        null);
}
function readType(word) {
    if (typeof word !== 'string')
        return null;
    const wanted = word.trim().toLowerCase();
    return exports.TYPE_OPTIONS.find((option) => option.value === wanted)?.value ?? null;
}
const FILTER = /(^|\s)(in|type|from|vibe|sort|lang|is|dur|since|until|lic):("[^"]*"?|\S*)/gi;
/** `is:live` as typed (`is:on`, `is:now` too); `is:all` / `is:any` clears it; anything else is no change. */
function readIs(word) {
    const wanted = word.trim().toLowerCase();
    if (wanted === 'live' || wanted === 'on' || wanted === 'now')
        return true;
    return wanted === 'all' || wanted === 'any' || wanted === 'off' ? false : null;
}
/**
 * The LANGUAGE row's keys (M13), the languages most of MEDIA's sources carry. Any other is typed: `lang:` takes a code
 * (`lang:fi`), a library code (`lang:fin`) or its English name (`lang:finnish`).
 */
exports.LANGUAGE_OPTIONS = [
    { value: 'en', label: 'ENGLISH' },
    { value: 'es', label: 'SPANISH' },
    { value: 'fr', label: 'FRENCH' },
    { value: 'de', label: 'GERMAN' },
    { value: 'it', label: 'ITALIAN' },
    { value: 'pt', label: 'PORTUGUESE' },
    { value: 'nl', label: 'DUTCH' },
    { value: 'ru', label: 'RUSSIAN' },
    { value: 'ja', label: 'JAPANESE' },
    { value: 'zh', label: 'CHINESE' },
    { value: 'ko', label: 'KOREAN' },
    { value: 'ar', label: 'ARABIC' },
];
/** `lang:` as typed: a language, `all`/`any` to clear it (`'all'`), or null for no change. */
function readLang(word) {
    const wanted = word.trim().toLowerCase();
    if (wanted === 'all' || wanted === 'any')
        return 'all';
    return (0, language_1.filterLanguage)(wanted);
}
/** A language's name for the page: the key's label, else its English name in capitals. */
function languageLabel(lang) {
    return exports.LANGUAGE_OPTIONS.find((option) => option.value === lang)?.label ?? (0, language_1.languageName)(lang).toUpperCase();
}
/** Words people will type after `sort:`; the default's words (`best`, `match`) clear it. Anything else: no change. */
const SORT_WORDS = {
    best: 'best',
    match: 'best',
    relevance: 'best',
    popular: 'popular',
    popularity: 'popular',
    top: 'popular',
    newest: 'newest',
    new: 'newest',
    latest: 'newest',
    date: 'newest',
    oldest: 'oldest',
    old: 'oldest',
};
function readSortWord(word) {
    const wanted = word.trim().toLowerCase();
    return Object.prototype.hasOwnProperty.call(SORT_WORDS, wanted) ? SORT_WORDS[wanted] : null;
}
/** The order a search is shown in (web-sort.ts). */
function sortOf(search) {
    if (search.sort === 'popular')
        return { sort: 'popular', dir: 'desc' };
    if (search.sort === 'newest' || search.sort === 'oldest')
        return { sort: 'date', dir: search.sort === 'oldest' ? 'asc' : 'desc' };
    return { sort: 'best', dir: 'desc' };
}
/** The word for an order (the reverse of `sortOf`); undefined for the default. */
function sortWordOf(choice) {
    if (choice.sort === 'best')
        return undefined;
    if (choice.sort === 'popular')
        return 'popular';
    return choice.dir === 'asc' ? 'oldest' : 'newest';
}
/** `vibe:on` / `vibe:off` as typed; anything else is no change. */
function readVibe(word) {
    const wanted = word.trim().toLowerCase();
    if (wanted === 'on' || wanted === 'yes' || wanted === '1')
        return true;
    return wanted === 'off' || wanted === 'no' || wanted === '0' ? false : null;
}
/** The creators of a search, or none (an absent list and an empty one are the same search). */
function authorsOf(search) {
    return search.authors ?? [];
}
/**
 * What the box says. The last `in:` and `type:` win; every `from:` counts (the same creator once). A filter
 * with an unknown or empty value is simply dropped.
 */
function parseWebSearch(box) {
    let source = 'all';
    let type = 'all';
    let vibe = false;
    let sort = 'best';
    let lang = 'all';
    let live = false;
    const attributes = { dur: 'any', since: 'any', until: 'any', lic: 'any' };
    const authors = [];
    const text = box
        .replace(FILTER, (_whole, space, key, raw) => {
        const value = raw.replace(/^"|"$/g, '');
        const filter = key.toLowerCase();
        if (filter === 'dur' || filter === 'since' || filter === 'until' || filter === 'lic')
            attributes[filter] = readAttribute(filter, value) ?? attributes[filter];
        else if (filter === 'lang')
            lang = readLang(value) ?? lang;
        else if (filter === 'is')
            live = readIs(value) ?? live;
        else if (filter === 'in')
            source = readSource(value) ?? source;
        else if (filter === 'type')
            type = readType(value) ?? type;
        else if (filter === 'vibe')
            vibe = readVibe(value) ?? vibe;
        else if (filter === 'sort')
            sort = readSortWord(value) ?? sort;
        else if ((0, search_1.authorWords)(value) !== null)
            authors.push(value.trim());
        return space;
    })
        .replace(/\s+/g, ' ')
        .trim();
    const kept = keptAuthors(authors);
    const search = kept.length > 0 ? { text, source, type, authors: kept } : { text, source, type };
    if (vibe)
        search.vibe = true;
    if (sort !== 'best')
        search.sort = sort;
    if (lang !== 'all')
        search.lang = lang;
    if (live)
        search.live = true;
    for (const key of ATTRIBUTE_KEYS)
        if (attributes[key] !== 'any')
            setAttribute(search, key, attributes[key]);
    return search;
}
const ATTRIBUTE_KEYS = ['dur', 'since', 'until', 'lic'];
/** A value as typed after one of the four: the value kept, `any` to clear it, or null for no change. */
function readAttribute(key, word) {
    return key === 'dur' ? (0, attribute_filters_1.readDur)(word) : key === 'lic' ? (0, attribute_filters_1.readLic)(word) : (0, attribute_filters_1.readDay)(word);
}
/** Sets one of the four, or takes it out when the word is `any` or no value at all. */
function setAttribute(search, key, word) {
    const value = readAttribute(key, word);
    if (value === null || value === 'any')
        delete search[key];
    else
        Object.assign(search, { [key]: value });
}
/** Names whose words are the same are one creator; at most MAX_AUTHORS, in the order typed. */
function keptAuthors(names) {
    const seen = new Set();
    return names
        .filter((name) => {
        const key = (0, search_1.authorWords)(name)?.join(' ');
        if (key === undefined || seen.has(key))
            return false;
        seen.add(key);
        return true;
    })
        .slice(0, search_1.MAX_AUTHORS);
}
/** A creator as it is typed after `from:`: quoted when it has a space; a quote inside it is dropped. */
function authorWord(name) {
    const plain = name.replace(/"/g, '').trim();
    return /\s/.test(plain) ? `"${plain}"` : plain;
}
/** The box text for a search: the words first, then the filters that are not ALL. */
function formatWebSearch(search) {
    return [
        search.text,
        search.source === 'all' ? '' : `in:${sourceWord(search.source)}`,
        search.type === 'all' ? '' : `type:${search.type}`,
        ...authorsOf(search).map((name) => `from:${authorWord(name)}`),
        search.vibe ? 'vibe:on' : '',
        search.sort ? `sort:${search.sort}` : '',
        search.lang ? `lang:${search.lang}` : '',
        search.live ? 'is:live' : '',
        ...ATTRIBUTE_KEYS.map((key) => (search[key] ? `${key}:${search[key]}` : '')),
    ]
        .filter((part) => part.length > 0)
        .join(' ');
}
/** A creator's name pressed on a row: everything from them, under the same SOURCE and TYPE, words dropped. */
function withAuthor(box, name) {
    const search = parseWebSearch(box);
    return formatWebSearch({ source: search.source, type: search.type, text: '', authors: keptAuthors([name]), ...(search.vibe ? { vibe: true } : {}), ...(search.sort ? { sort: search.sort } : {}), ...(search.lang ? { lang: search.lang } : {}), ...(search.live ? { live: true } : {}), ...(0, attribute_filters_1.attributesOf)(search) });
}
/** `[ × NAME ]` on a chosen creator: the box without that `from:`, everything else untouched. */
function withoutAuthor(box, name) {
    const search = parseWebSearch(box);
    const left = authorsOf(search).filter((author) => author !== name);
    if (left.length > 0)
        search.authors = left;
    else
        delete search.authors;
    return formatWebSearch(search);
}
/** `[ RESET FILTERS ]`: every filter back to its start (ALL, ALL, anyone, VIBE off, BEST MATCH), the words kept. */
function withoutFilters(box) {
    return formatWebSearch({ text: parseWebSearch(box).text, source: 'all', type: 'all' });
}
/** Whether a box sets any filter at all (RESET has nothing to do otherwise). */
function hasFilters(search) {
    return search.source !== 'all' || search.type !== 'all' || authorsOf(search).length > 0 || search.vibe === true || search.sort !== undefined || search.lang !== undefined || search.live === true || (0, attribute_filters_1.hasAttributes)(search);
}
/**
 * The WHERE FROM section's small groups (Luke, 2026-11-13: "organised and much clearer"). Every SOURCE choice lands in
 * one group: a platform not named here goes to OTHER, so a new provider can never go missing from the panel
 * (`scripts/check-web-filters.cjs` holds it). ALL stays its own key above the groups.
 */
const SOURCE_GROUP_OF = {
    kino: 'FILMS AND VIDEO',
    youtube: 'FILMS AND VIDEO',
    peertube: 'FILMS AND VIDEO',
    vimeo: 'FILMS AND VIDEO',
    twitch: 'FILMS AND VIDEO',
    internet_archive: 'ARCHIVES (EVERY KIND)',
    podcast: 'SOUND',
    audiobooks: 'SOUND',
    openverse: 'PICTURES',
    wikimedia_commons: 'PICTURES',
    books: 'BOOKS',
    ipfs: 'BOOKS',
    standard_ebooks: 'BOOKS',
    anna: 'BOOKS',
    paper: 'READING',
    news: 'READING',
    longread: 'READING',
    tech: 'READING',
};
const SOURCE_GROUP_ORDER = ['FILMS AND VIDEO', 'SOUND', 'PICTURES', 'BOOKS', 'READING', 'ARCHIVES (EVERY KIND)', 'OTHER'];
function sourceGroups() {
    const groups = new Map();
    for (const option of exports.SOURCE_OPTIONS) {
        if (option.value === 'all')
            continue;
        const heading = SOURCE_GROUP_OF[option.value] ?? 'OTHER';
        groups.set(heading, [...(groups.get(heading) ?? []), option]);
    }
    return SOURCE_GROUP_ORDER.flatMap((heading) => {
        const options = groups.get(heading);
        return options === undefined ? [] : [{ heading, options }];
    });
}
/** A SOURCE or TYPE key pressed: the box with that filter set (or taken out, for ALL), words untouched. */
function withFilter(box, key, value) {
    const search = parseWebSearch(box);
    if (key === 'dur' || key === 'since' || key === 'until' || key === 'lic')
        setAttribute(search, key, value);
    else if (key === 'in')
        search.source = readSource(value) ?? 'all';
    else if (key === 'vibe') {
        if (readVibe(value) === true)
            search.vibe = true;
        else
            delete search.vibe;
    }
    else if (key === 'sort') {
        const word = readSortWord(value);
        if (word === null || word === 'best')
            delete search.sort;
        else
            search.sort = word;
    }
    else if (key === 'lang') {
        const lang = readLang(value);
        if (lang === null || lang === 'all')
            delete search.lang;
        else
            search.lang = lang;
    }
    else if (key === 'is') {
        if (readIs(value) === true)
            search.live = true;
        else
            delete search.live;
    }
    else
        search.type = readType(value) ?? 'all';
    return formatWebSearch(search);
}
/** The address for a search, so it can be shared: `/media?q=&in=&type=` with only what is set (the page was /web, then /archive). */
function searchAddress(search) {
    const params = new URLSearchParams();
    if (search.text.length > 0)
        params.set('q', search.text);
    if (search.source !== 'all')
        params.set('in', sourceWord(search.source));
    if (search.type !== 'all')
        params.set('type', search.type);
    for (const name of authorsOf(search))
        params.append('from', name);
    if (search.vibe)
        params.set('vibe', 'on');
    if (search.lang)
        params.set('lang', search.lang);
    if (search.live)
        params.set('live', '1');
    for (const key of ATTRIBUTE_KEYS) {
        const value = search[key];
        if (value)
            params.set(key, value);
    }
    const choice = sortOf(search);
    if (choice.sort === 'popular')
        params.set('sort', 'popular');
    else if (choice.sort === 'date') {
        params.set('sort', 'date');
        if (choice.dir === 'asc')
            params.set('dir', 'asc');
    }
    const query = params.toString();
    return query.length > 0 ? `/media?${query}` : '/media';
}
/** The box text an address stands for (the reverse of `searchAddress`). Unknown values are dropped. */
function boxFromAddress(params) {
    const attributes = {};
    for (const key of ATTRIBUTE_KEYS)
        setAttribute(attributes, key, params.get(key) ?? '');
    return formatWebSearch({
        ...attributes,
        text: (params.get('q') ?? '').slice(0, 600),
        source: readSource(params.get('in')) ?? 'all',
        type: readType(params.get('type')) ?? 'all',
        authors: keptAuthors((params.getAll?.('from') ?? []).map((name) => name.slice(0, 100))),
        ...(readVibe(params.get('vibe') ?? '') === true ? { vibe: true } : {}),
        ...withSortWord((0, web_sort_1.readSort)(params.get('sort'), params.get('dir'))),
        ...(params.get('live') === '1' ? { live: true } : {}),
        ...(() => {
            const lang = readLang(params.get('lang') ?? '');
            return lang === null || lang === 'all' ? {} : { lang };
        })(),
    });
}
function withSortWord(choice) {
    const word = sortWordOf(choice);
    return word === undefined ? {} : { sort: word };
}
/**
 * Which sources a search asks: the saved stream when it could match, and only the live sources whose
 * platform the SOURCE filter allows and which can return the TYPE asked for. Nothing is asked of the rest.
 */
/** Sources an ALL search never asks: each only when it is the SOURCE (KINO; BOOKS and AUDIOBOOKS, SPEC-books.md). */
exports.ASKED_ONLY_WHEN_CHOSEN = ['kino', 'books', 'audiobooks', 'anna'];
function sourcesToAsk(search) {
    // Dates that can match nothing (since after until, or after today): nobody is asked.
    if ((0, attribute_filters_1.impossibleWords)(search) !== null)
        return { stream: false, live: [] };
    const typeOk = (kinds) => search.type === 'all' || kinds.includes(search.type);
    // The `[ ● LIVE ]` key: only the sources that can say what is on now; the saved stream holds no lives.
    if (search.live === true) {
        return { stream: false, live: exports.ON_NOW_SOURCES.filter((platform) => (search.source === 'all' || search.source === platform) && typeOk(exports.LIVE_SOURCE_KINDS[platform] ?? [])) };
    }
    // KINO is asked only when it is the SOURCE: an ALL search never fills up with TMDB's titles.
    const live = exports.LIVE_PROVIDERS.filter((platform) => (search.source === platform || (search.source === 'all' && !exports.ASKED_ONLY_WHEN_CHOSEN.includes(platform))) && typeOk(exports.LIVE_SOURCE_KINDS[platform] ?? []));
    // KINO reads the stream too, for the titles a media server holds: those rows play, and take the KINO row's place.
    const stream = search.source === 'all' || search.source === 'kino' || streamPlatform(search.source);
    return { stream, live };
}
/**
 * Which single search request runs the media-server wildcard lookup, so it goes out exactly once per search
 * (wildcard-search.ts, called from the search route). The page fans an ALL search out into one request per live
 * provider and anchors the lookup on the first of them (internet-archive). A KINO search has only its own request,
 * and a media server's titles belong in KINO (`matchesFilters`), so it anchors there. Any other single source
 * (`in:youtube`, ...) never shows a media server, so it runs no lookup. `hasFirstProvider`: this request includes
 * SEARCH_PROVIDERS[0]. Before 2026-11-07 the route tested `hasFirstProvider` alone, so a KINO search — whose only
 * request is the kino one — never ran the lookup and wildcard servers never appeared under KINO.
 */
function anchorsWildcard(only, hasFirstProvider) {
    return hasFirstProvider || only === 'kino';
}
/** Whether a row belongs in the list under the filters. `fromStream`: it came from the stream, not a live search. */
function matchesFilters(item, search, fromStream) {
    if (search.type !== 'all' && item.kind !== search.type)
        return false;
    // LENGTH, DATE, LICENCE: a row that says and does not match goes; one that does not say stays (attribute-filters.ts).
    if (!(0, attribute_filters_1.matchesAttributes)(item, search))
        return false;
    // The `[ ● LIVE ]` key: only what is on now.
    if (search.live === true && item.live !== true)
        return false;
    // LANGUAGE (M13): a row whose language is known and is the one asked; for English, also a row that says none (language.ts).
    if (search.lang !== undefined && !(0, language_1.inLanguage)({ ...item, title: item.title ?? '' }, search.lang))
        return false;
    const authors = (0, search_1.authorList)(authorsOf(search));
    if (authors !== null && !(0, search_1.matchesAuthor)(item, authors))
        return false;
    if (search.source === 'all')
        return true;
    // KINO: TMDB's rows, plus any media server's film or show — a live copy from a wildcard server (its row then
    // takes the KINO row's place, live-merge.ts `swap`), or a saved copy read from the stream. Before 2026-11-07 this
    // kept a media row only when `fromStream`, so a wildcard server's titles (found live, never ingested) were dropped
    // here and every KINO row read "NO SERVER HAS THIS".
    if (search.source === 'kino')
        return item.platform === 'kino' || (item.media?.copies.length ?? 0) > 0 || (fromStream && item.media !== undefined);
    // BOOKS: Open Library's Gutenberg works and the Internet Archive's library scans it asks for (Luke, 2026-11-11), a scan
    // keeping its own source's name. The saved stream isn't asked for BOOKS, so this only keeps what BOOKS found live.
    if (search.source === 'books' && !fromStream && item.platform === 'internet_archive' && item.kind === 'text')
        return true;
    // And the books on IPFS named in the site's own list (ipfs-catalogue.ts, Luke 2026-11-11), as IPFS rows.
    if (search.source === 'books' && !fromStream && item.platform === 'ipfs')
        return true;
    // And Standard Ebooks' editions from the site's own list (R1130-01, Luke 2026-11-30), as STANDARD EBOOKS rows.
    if (search.source === 'books' && !fromStream && item.platform === 'standard_ebooks')
        return true;
    // READING keeps its own rows here (`news` for `in:news`); the brief's news videos and lectures served under a kind are
    // let through by the page itself, which knows they came from the brief (WebStream.tsx `settle`).
    // A media-server title is one row for every server holding it: `in:server-2` keeps it when server 2 has a copy.
    return item.platform === search.source || (item.media?.copies.some((copy) => copy.server === search.source) ?? false);
}
/**
 * What the suggestion list offers while a filter's value is being typed, narrowed by what was typed. For `from:`,
 * the creators of the rows on the page (`creators`), like the forum offering the people on the board.
 */
function suggestFilterValues(key, partial, creators = []) {
    const wanted = partial.trim().toLowerCase();
    if (key === 'from') {
        const typed = wanted.replace(/"/g, '');
        const seen = new Set();
        return creators
            .filter((name) => {
            const key = (0, search_1.authorWords)(name)?.join(' ');
            if (key === undefined || seen.has(key) || !name.toLowerCase().includes(typed))
                return false;
            seen.add(key);
            return true;
        })
            .slice(0, MAX_CREATOR_SUGGESTIONS)
            .map((name) => ({ word: authorWord(name), label: 'CREATOR' }));
    }
    if (key === 'sort') {
        return [
            { word: 'best', label: 'BEST MATCH' },
            { word: 'popular', label: 'POPULAR' },
            { word: 'newest', label: 'NEWEST FIRST' },
            { word: 'oldest', label: 'OLDEST FIRST' },
        ].filter((option) => wanted.length === 0 || option.word.startsWith(wanted));
    }
    if (key === 'lang') {
        return exports.LANGUAGE_OPTIONS.map((option) => ({ word: option.value, label: option.label })).filter((option) => wanted.length === 0 || option.word.startsWith(wanted) || option.label.toLowerCase().startsWith(wanted));
    }
    if (key === 'is') {
        return [
            { word: 'live', label: 'ON NOW' },
            { word: 'all', label: 'EVERYTHING' },
        ].filter((option) => wanted.length === 0 || option.word.startsWith(wanted));
    }
    if (key === 'dur') {
        return [
            { word: 'short', label: 'UNDER 4 MIN' },
            { word: 'medium', label: '4 TO 20 MIN' },
            { word: 'long', label: 'OVER 20 MIN' },
        ].filter((option) => wanted.length === 0 || option.word.startsWith(wanted));
    }
    if (key === 'lic') {
        return [
            { word: 'pd', label: 'PUBLIC DOMAIN' },
            { word: 'cc', label: 'CREATIVE COMMONS' },
            { word: 'open', label: 'OPEN' },
        ].filter((option) => wanted.length === 0 || option.word.startsWith(wanted));
    }
    // A date is typed: nothing to offer.
    if (key === 'since' || key === 'until')
        return [];
    if (key === 'vibe') {
        return [
            { word: 'on', label: 'MOOD AND TAG WORDS' },
            { word: 'off', label: 'PLAIN WORDS' },
        ].filter((option) => wanted.length === 0 || option.word.startsWith(wanted));
    }
    const all = key === 'in' ? exports.SOURCE_OPTIONS : exports.TYPE_OPTIONS;
    return all
        .filter((option) => option.value !== 'all')
        .map((option) => ({ word: key === 'in' ? sourceWord(option.value) : option.value, label: option.label }))
        .filter((option) => wanted.length === 0 || option.word.startsWith(wanted) || option.label.toLowerCase().includes(wanted));
}
/** The filter whose value the caret is in (`in:you|`), with where that value sits, or null. */
function activeFilter(box, caret) {
    // A creator may be quoted with spaces in it (`from:"rick pre|`); the other values are one word.
    const pattern = /(?:^|\s)(in|type|from|vibe|sort|lang|is|dur|since|until|lic):("[^"]*"?|\S*)/gi;
    for (let match = pattern.exec(box); match !== null; match = pattern.exec(box)) {
        const start = match.index + match[0].indexOf(':') + 1;
        const end = start + match[2].length;
        if (caret >= start && caret <= end)
            return { key: match[1].toLowerCase(), partial: match[2], start, end };
    }
    return null;
}
