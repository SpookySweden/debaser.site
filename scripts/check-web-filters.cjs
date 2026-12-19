/*
 * WEB search filters (SOURCE and TYPE), offline (SPEC-web-search.md; run by `npm run checks:web`):
 *   npx tsc app/lib/web/web-filters.ts --outDir Temp/out-web-filters --rootDir app --module commonjs --target es2022 --lib es2022,dom --skipLibCheck --esModuleInterop --moduleResolution node
 *
 * - the SOURCE choices come from the platform registries (every stream or search platform; not Vimeo, not SAVED)
 * - typed filters (`in:youtube`, `type:audio`, aliases, quotes) are read out of the box; unknown values are dropped
 * - the keys write into the box, so keys and typed words never disagree; words are untouched
 * - the address carries the same search (`?q=&in=&type=`) and reads back to the same box
 * - the filters decide which sources are asked: YouTube only when YouTube and video are allowed
 * - rows are kept only when they match
 * - the page: keys with names and pressed states, the suggestion list drawn over the page, the address updated
 */
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { makeAsserts } = require('./web-search-check-kit.cjs');

const ROOT = join(__dirname, '..');
const OUT = join(ROOT, 'Temp', 'out-web-filters', 'lib', 'web');
const f = require(join(OUT, 'web-filters.js'));
const asserts = makeAsserts('WEB search filters');
const { ok, same } = asserts;

/* ---------------------------------------------------------------- the choices */
same(
  f.SOURCE_OPTIONS.map((option) => option.label),
  // Updated on purpose 2026-11-02 (Luke): KINO (TMDB alone) after ALL, and no media server is a choice any more
  // ("remove the 'server 1 server 2' search parameters"). 2026-11-03 (Luke): SAVED is no choice any more.
  // 2026-11-10 (Luke, SPEC-books.md): BOOKS and AUDIOBOOKS, each asked only when chosen, as KINO is.
  // 2026-11-16 (list 3): ANNA'S ARCHIVE (Luke, 2026-11-13, 45a0e9f; this list was never updated for it), and the four READING
  // kinds of SPEC-media-feed.md's WHERE FROM group, read from /api/web/brief.
  // 2026-11-17: TWITCH (SPEC-live-streams.md), a search source for its live channels.
  ['ALL', 'KINO', 'INTERNET ARCHIVE', 'PEERTUBE', 'OPENVERSE', 'PODCAST', 'YOUTUBE', 'WIKIMEDIA COMMONS', 'BOOKS', 'AUDIOBOOKS', "ANNA'S ARCHIVE", 'TWITCH', 'PAPERS', 'NEWS', 'LONG READS', 'TECH'],
  'SOURCE: ALL, KINO, every platform the stream reads or a search asks (Vimeo, link-only, is not one), then READING; no media server, no SAVED',
);
/* ---------------------------------------------------------------- READING (SPEC-media-feed.md, list 3) */
same(f.sourceGroups().find((group) => group.heading === 'READING')?.options.map((option) => option.label), ['PAPERS', 'NEWS', 'LONG READS', 'TECH'], 'WHERE FROM has a READING group: PAPERS, NEWS, LONG READS, TECH');
same(f.sourceGroups().map((group) => group.heading).indexOf('READING'), f.sourceGroups().map((group) => group.heading).indexOf('BOOKS') + 1, '... right after BOOKS');
same(['in:news', 'in:papers', 'in:long-read', 'in:longreads', 'in:tech'].map((box) => f.parseWebSearch(`x ${box}`).source), ['news', 'paper', 'longread', 'longread', 'tech'], 'in:news, in:papers, in:long-read and in:tech are typed READING filters');
same(f.withFilter('rain', 'in', 'news'), 'rain in:news', 'the NEWS key writes in:news');
same(f.searchAddress(f.parseWebSearch('rain in:longread')), '/media?q=rain&in=longread', 'the address carries a READING kind');
same(f.sourcesToAsk({ source: 'news', type: 'all' }), { stream: false, live: [] }, 'a READING kind asks neither the stream nor a live source (the page reads the brief)');
ok(!f.sourcesToAsk({ source: 'all', type: 'all' }).live.some((source) => f.isReadingSource(source)), 'an ALL search never asks for reading');
ok(f.matchesFilters({ platform: 'news', kind: 'text' }, { source: 'news', type: 'all' }, false), 'NEWS keeps its own rows');
ok(!f.matchesFilters({ platform: 'news', kind: 'text' }, { source: 'tech', type: 'all' }, false), 'and TECH does not keep them');
ok(!f.matchesFilters({ platform: 'youtube', kind: 'video' }, { source: 'news', type: 'all' }, false), 'a READING kind keeps no other platform here (RECOMMENDED and DISCOVER show none under it; the page lets the brief`s own videos through)');
ok(!f.matchesFilters({ platform: 'paper', kind: 'text' }, { source: 'paper', type: 'video' }, false), 'WHAT KIND still applies');
ok(f.suggestFilterValues('in', 'ne').some((option) => option.word === 'news'), 'the suggestion list offers in:news');
same(f.TYPE_OPTIONS.map((option) => option.label), ['ALL', 'VIDEO', 'AUDIO', 'IMAGE', 'TEXT'], 'TYPE choices');

/* ---------------------------------------------------------------- reading the box */
same(f.parseWebSearch('night of the living dead in:youtube type:video'), { text: 'night of the living dead', source: 'youtube', type: 'video' }, 'filters taken out of the words');
same(f.parseWebSearch('type:AUDIO piano IN:Internet-Archive'), { text: 'piano', source: 'internet_archive', type: 'audio' }, 'any case, any order, hyphenated names');
same(f.parseWebSearch('in:archive x in:commons'), { text: 'x', source: 'wikimedia_commons', type: 'all' }, 'aliases; the last of a filter wins');
same(f.parseWebSearch('in:"kino" y'), { text: 'y', source: 'kino', type: 'all' }, 'a quoted value');
same(f.parseWebSearch('in:saved y in:stream'), { text: 'y', source: 'all', type: 'all' }, 'SAVED is no SOURCE any more (in:saved, in:stream dropped like any unknown value)');
same(f.parseWebSearch('star wars in:server1'), { text: 'star wars', source: 'all', type: 'all' }, 'a media server is no SOURCE any more (dropped like any unknown value)');
same(f.parseWebSearch('in:kino alien'), { text: 'alien', source: 'kino', type: 'all' }, 'in:kino');
same(f.parseWebSearch('in:tmdb alien'), { text: 'alien', source: 'kino', type: 'all' }, 'in:tmdb is KINO');
same(f.parseWebSearch('cosy rain vibe:on'), { text: 'cosy rain', source: 'all', type: 'all', vibe: true }, 'vibe:on');
same(f.parseWebSearch('cosy vibe:on vibe:off'), { text: 'cosy', source: 'all', type: 'all' }, 'the last vibe: wins; off is no vibe');
same(f.parseWebSearch('cosy vibe:maybe'), { text: 'cosy', source: 'all', type: 'all' }, 'an unknown vibe value is dropped');
same(f.withFilter('cosy', 'vibe', 'on'), 'cosy vibe:on', 'the VIBE key writes vibe:on');
same(f.withFilter('cosy vibe:on in:kino', 'vibe', 'off'), 'cosy in:kino', 'and takes it out');
same(f.searchAddress(f.parseWebSearch('cosy vibe:on')), '/media?q=cosy&vibe=on', 'the address carries vibe');
same(f.boxFromAddress(new URLSearchParams('q=cosy&vibe=on')), 'cosy vibe:on', 'and reads it back');
same(f.sourcesToAsk({ source: 'kino', type: 'all' }), { stream: true, live: ['kino'] }, 'KINO asks TMDB alone (and the stream, for titles a server holds)');
ok(!f.sourcesToAsk({ source: 'all', type: 'all' }).live.includes('kino'), 'an ALL search never asks KINO');
same(f.sourcesToAsk({ source: 'kino', type: 'audio' }).live, [], 'KINO is never asked for audio');
ok(f.matchesFilters({ platform: 'kino', kind: 'video' }, { source: 'kino', type: 'all' }, false), 'KINO keeps its own rows');
ok(f.matchesFilters({ platform: 'server_1', kind: 'video', media: { type: 'movie', copies: [{ server: 'server_1' }] } }, { source: 'kino', type: 'all' }, true), 'and a media server title from the stream');
// Regression (Luke, 2026-11-07: titles the server has read "NO SERVER HAS THIS" in KINO). A wildcard server's row is
// found live, never ingested, so it never comes `fromStream`; KINO must still keep it (it then swaps the KINO row).
ok(f.matchesFilters({ platform: 'server_1', kind: 'video', media: { type: 'movie', copies: [{ server: 'server_1' }] } }, { source: 'kino', type: 'all' }, false), 'and a media server title found live (a wildcard server, not from the stream)');
ok(!f.matchesFilters({ platform: 'youtube', kind: 'video' }, { source: 'kino', type: 'all' }, true), 'and nothing else from the stream');
ok(f.matchesFilters({ platform: 'kino', kind: 'video', media: { type: 'movie', copies: [], details: { title: 'x', genres: [] } } }, { source: 'kino', type: 'all' }, false), 'a KINO row with no copy is still kept, by its platform');
// BOOKS (Luke, 2026-11-11: "currently only two books show"): its live rows include the Internet Archive's library scans.
ok(f.matchesFilters({ platform: 'books', kind: 'text' }, { source: 'books', type: 'all' }, false), 'BOOKS keeps its Gutenberg rows');
ok(f.matchesFilters({ platform: 'internet_archive', kind: 'text' }, { source: 'books', type: 'all' }, false), 'and the Archive`s library scans it found live');
ok(!f.matchesFilters({ platform: 'internet_archive', kind: 'video' }, { source: 'books', type: 'all' }, false), 'but no Archive film');
ok(!f.matchesFilters({ platform: 'internet_archive', kind: 'text' }, { source: 'books', type: 'all' }, true), 'and nothing from the saved stream');
same(f.parseWebSearch('in:vidsrc type:movie z'), { text: 'z', source: 'all', type: 'all' }, 'unknown values are dropped, never passed on');
same(f.parseWebSearch('in:__proto__ in:constructor q'), { text: 'q', source: 'all', type: 'all' }, 'object-key tricks are unknown values');
same(f.parseWebSearch('within:youtube tin:x'), { text: 'within:youtube tin:x', source: 'all', type: 'all' }, 'only whole in: / type: words are filters');
same(f.parseWebSearch('https://youtu.be/aqz-KE-bpKQ').text, 'https://youtu.be/aqz-KE-bpKQ', 'a pasted link is left alone');

/* ---------------------------------------------------------------- keys write the box */
same(f.withFilter('night dead', 'in', 'youtube'), 'night dead in:youtube', 'a key adds its filter');
same(f.withFilter('night in:youtube type:audio', 'in', 'peertube'), 'night in:peertube type:audio', 'a key replaces its filter');
same(f.withFilter('night in:youtube type:audio', 'in', 'all'), 'night type:audio', 'ALL takes it out');
same(f.withFilter('in:youtube', 'type', 'video'), 'in:youtube type:video', 'with no words');
for (const option of f.SOURCE_OPTIONS) {
  same(f.parseWebSearch(f.withFilter('w', 'in', option.value)).source, option.value, `the ${option.label} key and the typed word agree`);
}
for (const option of f.TYPE_OPTIONS) {
  same(f.parseWebSearch(f.withFilter('w', 'type', option.value)).type, option.value, `the ${option.label} type key and the typed word agree`);
}

/* ---------------------------------------------------------------- the address */
same(f.searchAddress({ text: 'night dead', source: 'internet_archive', type: 'audio' }), '/media?q=night+dead&in=internet-archive&type=audio', 'the address');
same(f.searchAddress({ text: '', source: 'all', type: 'all' }), '/media', 'nothing set: just /media (the page was /web)');
same(f.boxFromAddress(new URLSearchParams('q=night+dead&in=internet-archive&type=audio')), 'night dead in:internet-archive type:audio', 'the address reads back to the box');
same(f.boxFromAddress(new URLSearchParams('q=x&in=evil.example&type=<b>')), 'x', 'unknown address values are dropped');

/* ---------------------------------------------------------------- who is asked */
const asked = (search) => f.sourcesToAsk(search);
// Twitch since 2026-11-17 (SPEC-live-streams.md): an ALL search asks it for live channels.
same(asked({ source: 'all', type: 'all' }), { stream: true, live: ['youtube', 'internet_archive', 'wikimedia_commons', 'peertube', 'openverse', 'twitch'] }, 'no filter: everyone');
same(asked({ source: 'all', type: 'audio' }).live, ['internet_archive', 'wikimedia_commons'], 'type:audio never asks YouTube, PeerTube or Openverse');
same(asked({ source: 'all', type: 'image' }).live, ['internet_archive', 'wikimedia_commons', 'openverse'], 'type:image');
ok(!asked({ source: 'all', type: 'text' }).live.includes('youtube'), 'type:text never asks YouTube');
same(asked({ source: 'youtube', type: 'all' }), { stream: true, live: ['youtube'] }, 'in:youtube asks YouTube (and the stream, which holds YouTube channels)');
same(asked({ source: 'youtube', type: 'audio' }).live, [], 'in:youtube type:audio asks no live source');
same(asked({ source: 'wikimedia_commons', type: 'all' }), { stream: false, live: ['wikimedia_commons'] }, 'in:wikimedia-commons does not read the stream (it holds none)');
same(asked({ source: 'podcast', type: 'all' }), { stream: true, live: [] }, 'in:podcast: the stream only');

/* ---------------------------------------------------------------- which rows stay */
const yt = { platform: 'youtube', kind: 'video' };
ok(f.matchesFilters(yt, { source: 'all', type: 'all' }, false), 'no filter keeps everything');
ok(!f.matchesFilters(yt, { source: 'all', type: 'audio' }, true), 'a video is not audio');
ok(!f.matchesFilters(yt, { source: 'peertube', type: 'all' }, true), 'a YouTube row is not PeerTube');

/* ---------------------------------------------------------------- suggestions */
same(f.suggestFilterValues('in', 'you').map((s) => s.word), ['youtube'], 'in:you suggests youtube');
same(f.suggestFilterValues('type', '').map((s) => s.word), ['video', 'audio', 'image', 'text'], 'type: suggests every kind');
same(f.activeFilter('night in:you', 12), { key: 'in', partial: 'you', start: 9, end: 12 }, 'the caret in a filter value');
same(f.activeFilter('night in:you', 3), null, 'the caret in a word');

/* ---------------------------------------------------------------- sort: (SPEC-web-sort.md, 2026-11-02, on purpose) */
same(f.parseWebSearch('night sort:popular in:youtube').sort, 'popular', 'sort: is a fourth filter word');
same(f.formatWebSearch(f.parseWebSearch('sort:oldest night')), 'night sort:oldest', '... written after the others');
same(f.suggestFilterValues('sort', 'o').map((s) => s.word), ['oldest'], 'sort:o suggests oldest');
same(f.activeFilter('night sort:pop', 14), { key: 'sort', partial: 'pop', start: 11, end: 14 }, 'the caret in a sort value');
same(f.withAuthor('night sort:popular', 'Rick'), 'from:Rick sort:popular', 'a creator search keeps the sort');

/* ---------------------------------------------------------------- the wildcard anchor (SPEC-media-servers.md: a media server shows in KINO) */
// Fire the media-server wildcard lookup exactly once per search. Regression (Luke, 2026-11-07: a test server did
// not show in KINO): before, the route tested `hasFirstProvider` alone, so a KINO search — whose only request is
// the kino one, never internet-archive — never ran the lookup, and wildcard servers never appeared under KINO.
ok(f.anchorsWildcard(null, true) === true, 'an ALL search (no provider named) runs the lookup once');
ok(f.anchorsWildcard('internet_archive', true) === true, '... anchored on the first provider in the fan-out');
ok(f.anchorsWildcard('youtube', false) === false, 'a non-first single source (in:youtube) runs no lookup: a media server is not YouTube');
ok(f.anchorsWildcard('kino', false) === true, 'a KINO search runs it on the kino request, so wildcard media servers DO show in KINO');

/* ---------------------------------------------------------------- the page */
// R1204-10: the page's search rules (readSource and the rest) live in app/lib/web/media-request.ts, which it imports.
// R1204-10 step 2: its search state and live merge (settle, ask, LOAD MORE...) live in app/lib/web/use-media-search.ts, which it calls.
const page = ((text) => (/from '\.\.\/lib\/web\/media-request'/.test(text) ? `${text}\n${readFileSync(join(ROOT, 'app/lib/web/media-request.ts'), 'utf8')}${/from '\.\.\/lib\/web\/use-media-search'/.test(text) ? `\n${readFileSync(join(ROOT, 'app/lib/web/use-media-search.ts'), 'utf8')}` : ''}` : text))(readFileSync(join(ROOT, 'app/components/WebStream.tsx'), 'utf8'));
// Updated on purpose 2026-11-13 (Luke: "expandable, organised and much clearer"): the SOURCE keys are drawn from
// sourceGroups(), which every SOURCE choice lands in (held below), plus ALL; the keys are the panel's larger ones.
// Updated on purpose 2026-12-18 (MEDIA FILTERS, piece 3): the SOURCE list is narrowed by its own box, narrowSources(sourceGroups(), text).map.
ok(/(narrowSources\()?sourceGroups\(\)(, \w+\))?\.map/.test(page) && /sourceKey\(SOURCE_OPTIONS\[0\]\)/.test(page) && /TYPE_OPTIONS\.map/.test(page), 'the keys are drawn from the choices');
{
  const grouped = f.sourceGroups().flatMap((group) => group.options.map((option) => option.value));
  same([...grouped].sort(), f.SOURCE_OPTIONS.filter((option) => option.value !== 'all').map((option) => option.value).sort(), 'every SOURCE choice but ALL sits in exactly one WHERE FROM group');
  ok(!f.sourceGroups().some((group) => group.heading === 'OTHER'), '... and each has a named group (a new platform lands in OTHER until it gets one)');
}
same(f.withoutFilters('trains in:youtube type:video from:prelinger vibe:on sort:oldest'), 'trains', 'RESET FILTERS: every filter gone, the words kept');
same(f.withoutAuthor('trains from:a from:b in:youtube', 'a'), 'trains in:youtube from:b', 'dropping one creator keeps the rest');
ok(!f.hasFilters(f.parseWebSearch('trains')) && f.hasFilters(f.parseWebSearch('trains sort:popular')), 'hasFilters: words alone are no filter');
// A SOURCE key may read `!art && ...` (SPEC-stream-art.md, 2026-11-03): while STREAM ART shows, it is the SOURCE
// key that is on, so no other is. Changed on purpose; the rule (each key says whether it is on) is the same.
ok((page.match(/aria-pressed=\{(?:!art && )?boxFilters\.(source|type) === option\.value\}/g) ?? []).length === 2, 'each key says whether it is on');
ok(/aria-pressed=\{art\}/.test(page), '... the STREAM ART key too');
ok(/aria-label=\{`Source: \$\{option\.label\}`\}/.test(page) && /aria-label=\{`Type: \$\{option\.label\}`\}/.test(page), 'each key has a name');
ok(/className=\{(?:!art && )?boxFilters\.source === option\.value \? FILTER_KEY_ON : FILTER_KEY\}/.test(page) && /export const FILTER_KEY = PLATE_LARGE;/.test(readFileSync(join(ROOT, 'app/components/WebFilterFold.tsx'), 'utf8')), "keys are the site's largest plate (44px tap height on a phone)");
ok(/onClick=\{\(\) => pickFilter\('in', option\.value\)\}/.test(page) && /const next = withFilter\(draft, key, value\);/.test(page), 'a key writes its filter into the box');
// The list is the shared FilterSuggestions since MEDIA WINDOW stage 3 (R1205-10), which the page draws.
ok(/<FilterSuggestions /.test(page) && /className="absolute top-full right-0 left-0 z-menu/.test(readFileSync(join(ROOT, 'app/components/FilterSuggestions.tsx'), 'utf8')), 'the suggestion list is drawn over the page, so typing never moves the rows');
const listPiece = readFileSync(join(ROOT, 'app/components/FilterSuggestions.tsx'), 'utf8');
const listHook = readFileSync(join(ROOT, 'app/lib/web/use-filter-suggestions.ts'), 'utf8');
ok(/max-sm:min-h-tap/.test(listPiece.slice(listPiece.indexOf('role="option"'))), 'a suggestion row is 44px tall on a phone');
ok(/choose\(suggestions\[[^\]]*\]\.word, event\.key === 'Enter'\)/.test(listHook) && /if \(search\) onSearch\(next\);/.test(listHook) && /onSearch: \(box: string\) => \{\s*rememberSearch\(box\);\s*restart\(box\);/.test(page), 'Enter on a suggestion fills it in and searches (one Enter always searches)');
// The type is followed by VIBE and a related keyword since 2026-11-02, so `type,` as well as `type)`.
ok(/authorsOf\(what\.filters\)\[0\] \?\? null, what\.filters\.type[,)]/.test(page), 'each live source is told the type, so it can search for that kind itself');
const client = readFileSync(join(ROOT, 'app/lib/web/everywhere-client.ts'), 'utf8');
ok(/if \(type !== 'all'\) params\.set\('type', type\);/.test(client), '... and the request carries it');
const route = readFileSync(join(ROOT, 'app/api/web/search/route.ts'), 'utf8');
ok(/SEARCH_KINDS\.find\(\(value\) => value === type\)/.test(route) && /author, kind\);/.test(route), '... and the route hands only a known type on');
ok(/anchorsWildcard\(only, providers\.includes\(SEARCH_PROVIDERS\[0\]\)\)/.test(route), 'the route gates the wildcard lookup through anchorsWildcard, so a KINO search runs it (media servers show in KINO)');
ok(/window\.history\.replaceState\(/.test(page) && /searchAddress\(/.test(page), 'the search is put in the address');
// Updated on purpose 2026-11-16 (list 3): since bda7fbd (Luke's list M14, "retains the way it was when you switch around
// tabs") a kept MEDIA comes back as it was; otherwise the box is still the address's search.
ok(/useState\(\(\) => (?:back\?\.draft \?\? )?boxFromAddress\(params\)\)/.test(page), 'the page opens on the address search');
// Updated on purpose 2026-11-16 (list 3): a READING kind's rows are held to the filters through `readingAware` (its news
// videos and lectures count as the kind); every other source's rows to the filters as they are.
ok(/matchesFilters\(item, readingAware\(source, what\.filters\), source === 'stream'\)/.test(page), 'arriving rows are kept only when they match');
ok(!/transition|animate-/.test(page.slice(page.indexOf('data-filter-panel'), page.indexOf('emptyLine !== null'))), 'no transitions on the filter keys');
{
  // Updated on purpose 2026-11-14 (Luke: "more space efficient, showing all the selectable filters organised but not
  // needing so many clicks"): no folds inside the panel; every filter is one labelled row, all shown once FILTERS opens.
  const fold = readFileSync(join(ROOT, 'app/components/WebFilterFold.tsx'), 'utf8');
  ok(/role="group" aria-label=\{label\}/.test(fold) && /export function FilterRow/.test(fold), 'each filter is a named group of keys');
  // Updated on purpose 2026-11-14 (Luke: "make the order settings be a separate expandable button to the right of view and
  // filters"): ORDER left the panel for its own key; LANGUAGE (M13) joined it.
  for (const row of ['PICKS', 'WHERE FROM', 'WHAT KIND', 'LANGUAGE', 'MOOD SEARCH']) ok(page.includes(`<FilterRow label="${row}">`), `the ${row} row is always shown in the open panel`);
  ok(!page.includes('<FilterRow label="ORDER">'), 'ORDER is not a row in the panel');
  ok(!/WebFilterFold id=/.test(page), 'no fold inside the panel: one press opens FILTERS, one more picks anything');
  ok(/data-reset-filters/.test(page) && /withoutFilters\(draft\)/.test(page), 'RESET FILTERS keeps the words');
  ok(/filtersInWords\(boxFilters, art\)/.test(page), 'one plain line says what is chosen');
  // Luke, 2026-11-14: "more optimised and one initial expansion".
  ok(/<div id="media-filters-panel" data-filter-panel hidden=\{!folds\.has\('media-filters'\)\}>/.test(page), 'every section sits in one FILTERS fold');
  ok(/useState<ReadonlySet<string>>\(\(\) => new Set\(\)\)/.test(page) && /'media-filters',/.test(page), '... shut on a first visit, remembered by this browser after that');
  ok(page.indexOf('data-filters-key') < page.indexOf('filtersInWords(boxFilters, art)') && page.indexOf('filtersInWords(boxFilters, art)') < page.indexOf('data-reset-filters'), 'shut, one row: FILTERS, what is chosen, RESET');
  ok(/data-quick-picks/.test(page) && /label: 'VIDEO'[^\n]*type: 'video'/.test(page) && /label: 'BOOKS'[^\n]*source: 'books'/.test(page), 'quick picks at the top of the panel');
  ok(/applyBox\(formatWebSearch\(\{ \.\.\.parseWebSearch\(draft\), source: pick\.source, type: pick\.type \}\)\)/.test(page), '... each sets WHERE FROM and WHAT KIND together: one search, not two');
  ok(/if \(!alreadyShowing\(next\)\) restart\(next\);/.test(page) && (page.match(/if \(!alreadyShowing\(next\)\) restart\(next\);/g) ?? []).length === 2, 'a press that changes nothing asks no source again');
  // Updated on purpose 2026-11-14 (Luke: "separate the view button as a separate button next to the filters").
  ok(/data-view-toggle/.test(page) && page.indexOf('data-filters-key') < page.indexOf('data-view-toggle'), 'VIEW is its own key, beside FILTERS');
}
// Updated on purpose 2026-11-13: ORDER's four keys (DATE's two directions as NEWEST FIRST and OLDEST FIRST) replace
// DATE and the flip key; the same three orders underneath.
// Updated on purpose 2026-11-14: they now sit in ORDER's own fold (`media-order-panel`), one to a line, beside VIEW.
ok(/<div id="media-order-panel" role="group" aria-label="Order" hidden=\{!folds\.has\('media-order'\)\}/.test(page) && /ORDER_KEYS\.map/.test(page) && /const on = boxSort\.sort === key\.choice\.sort && boxSort\.dir === key\.choice\.dir;/.test(page) && /aria-pressed=\{on\}/.test(page), 'the ORDER keys are drawn from the choices and say which is on');

// The IMDB key (Luke, 2026-11-04) was taken off MEDIA on purpose on 2026-11-14 ("Remove both"): KINO is reached under
// WHERE FROM, as before. The stream room's own IMDB key is another screen (check-queue-filters).
ok(page.indexOf('data-imdb-key') === -1, 'no IMDB key on MEDIA');
ok(/\{ value: 'all', label: 'ALL' \},\n  \{ value: 'kino', label: PLATFORM_LABELS\.kino \}/.test(require('node:fs').readFileSync(join(ROOT, 'app/lib/web/web-filters.ts'), 'utf8').replace(/\r\n/g, '\n')), '... KINO is still a WHERE FROM choice');
// Updated on purpose 2026-11-14 (Luke: "the reccomended and discover need to also be filters, rather than header options,
// add kino and the youtube homepage as header options"): the top row is KINO, YOUR YOUTUBE and READ YOUR OWN BOOK.
ok(/data-top-row/.test(page) && /data-kino-key/.test(page) && /data-youtube-home-key/.test(page) && /\[ READ YOUR OWN BOOK \]/.test(page) && !/data-list-key/.test(page), 'the top row: KINO, YOUR YOUTUBE, READ YOUR OWN BOOK');
ok(/const next = withFilter\(draft, 'in', 'kino'\);/.test(page), '... KINO is the KINO source');
ok(page.includes('<FilterRow label="PICKS">') && /\{ value: null, label: 'ALL'/.test(page) && /value: 'recommended', label: 'RECOMMENDED'/.test(page) && /value: 'discover', label: 'DISCOVER'/.test(page), 'RECOMMENDED and DISCOVER are PICKS in FILTERS, ALL the default');
ok(/filters=\{boxFilters\}/.test(page) && /if \(picked !== null\) return;\n?\r?\n?\s*if \(!alreadyShowing\(next\)\) restart\(next\);/.test(page), '... the other filters narrow the picks without asking anything again');
ok(/if \(next === picked && !art && !home\) return;/.test(page), '... and choosing the PICKS already on asks nothing');
ok(/picked !== null && !home \? ` · \$\{picked\.toUpperCase\(\)\}` : ''/.test(page), '... and the SHOWING line says them');
ok(/hasFilters\(boxFilters\) \|\| art \|\| picked !== null/.test(page), '... and RESET goes back to ALL');
ok(!/\[ CLEAR \]/.test(page) && !/const clear = /.test(page), 'no CLEAR key on MEDIA (Luke, 2026-11-14): RESET FILTERS is the one way back');
ok(
  require('node:fs').readFileSync('next.config.ts', 'utf8').includes("{ source: '/cytube', destination: '/stream', permanent: true }"),
  'an old /cytube address lands on /stream',
);

// Luke, 2026-11-16: YOUR YOUTUBE has no description under it ("VIDEOS FROM THE CHANNELS YOU STILL WATCH...").
ok(!/STILL WATCH|NOTHING IS EVER POSTED/.test(readFileSync(join(ROOT, 'app/components/WebYouTubeHome.tsx'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')), 'YOUR YOUTUBE has no description line under it');

asserts.done();
