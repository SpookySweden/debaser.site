/*
 * WEB one live search: how arriving results join the list, offline (SPEC-web-search.md; run by `npm run checks:web`):
 *   npx tsc app/lib/web/live-merge.ts --outDir Temp/out-web-live-merge --rootDir app --module commonjs --target es2022 --lib es2022,dom --skipLibCheck --esModuleInterop --moduleResolution node
 *
 * - each item shows once: the same platform:externalId from the stream and a live source, or an ALSO ON copy, is one row
 * - before the reader scrolls or presses anything, arrivals slot in newest first
 * - after, nothing moves: arrivals wait behind "N MORE RESULTS"; pressing it puts them at the top, newest first
 * - LOAD MORE's arrivals go at the end, never above what is shown
 * - the page asks every live source on its own (one request each) and the stream at the same time; the client's
 *   list of live sources is the server's
 * - no switch: one search box; a slow source is a status line, not a wait
 */
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { makeAsserts } = require('./web-search-check-kit.cjs');

const ROOT = join(__dirname, '..');
const OUT = join(ROOT, 'Temp', 'out-web-live-merge', 'lib', 'web');
const { arrive, freeze, release, EMPTY_LIVE } = require(join(OUT, 'live-merge.js'));
const asserts = makeAsserts('WEB one live search: merging arrivals');
const { ok, same } = asserts;

const row = (id, publishedAt, alsoOn = []) => ({ id, platform: id.split(':')[0], externalId: id.split(':')[1], publishedAt, title: id, alsoOn });
const ids = (items) => items.map((item) => item.id);

/* ---------------------------------------------------------------- once each */
let list = arrive(EMPTY_LIVE, [row('youtube:a', '2026-05-01T00:00:00.000Z'), row('peertube:b', '2026-03-01T00:00:00.000Z', [row('internet_archive:c', '2026-03-01T00:00:00.000Z')])]);
same(ids(list.shown), ['youtube:a', 'peertube:b'], 'stream rows in');
list = arrive(list, [row('youtube:a', '2026-05-01T00:00:00.000Z'), row('internet_archive:c', '2026-03-01T00:00:00.000Z'), row('youtube:d', '2026-04-01T00:00:00.000Z'), row('youtube:d', '2026-04-01T00:00:00.000Z')]);
same(ids(list.shown), ['youtube:a', 'youtube:d', 'peertube:b'], 'a live copy of a stream row, an ALSO ON copy and a repeat each show once; the new one slots in newest first');
same(arrive(list, [row('youtube:a', '2026-05-01T00:00:00.000Z')]), list, 'nothing new: the same list back (no re-render)');

/* ---------------------------------------------------------------- frozen */
const before = list.shown;
list = freeze(list);
list = arrive(list, [row('openverse:e', '2026-12-01T00:00:00.000Z'), row('openverse:f', '2026-01-01T00:00:00.000Z')]);
same(ids(list.shown), ids(before), 'after the reader scrolls nothing is added above or between their rows');
same(ids(list.held), ['openverse:e', 'openverse:f'], 'the arrivals wait');
list = arrive(list, [row('openverse:e', '2026-12-01T00:00:00.000Z')]);
same(list.held.length, 2, 'a held result is not held twice');
list = release(list);
same(ids(list.shown), ['openverse:e', 'openverse:f', 'youtube:a', 'youtube:d', 'peertube:b'], 'MORE RESULTS puts them at the top, newest first');
same(list.held.length, 0, 'none held after');
ok(list.frozen, 'still frozen after');
same(release(list), list, 'releasing nothing changes nothing');

/* ---------------------------------------------------------------- LOAD MORE */
const shownBefore = ids(list.shown);
list = arrive(list, [row('youtube:g', '2027-01-01T00:00:00.000Z'), row('youtube:h', '2020-01-01T00:00:00.000Z')], true);
same(ids(list.shown), [...shownBefore, 'youtube:g', 'youtube:h'], "LOAD MORE's arrivals go at the end, newest first among themselves");
const open = arrive(EMPTY_LIVE, [row('youtube:x', '2020-01-01T00:00:00.000Z')]);
same(ids(arrive(open, [row('youtube:y', '2030-01-01T00:00:00.000Z')], true).shown), ['youtube:x', 'youtube:y'], '... even before the reader scrolled');

/* ---------------------------------------------------------------- the page */
const client = readFileSync(join(ROOT, 'app/lib/web/everywhere-client.ts'), 'utf8');
// The live sources and what each can return live in web-filters.ts since the SOURCE / TYPE filters.
const filters = readFileSync(join(ROOT, 'app/lib/web/web-filters.ts'), 'utf8');
const live = filters.match(/LIVE_SOURCE_KINDS[^=]*= \{([^}]*)\}/);
ok(live, 'the client lists its live sources');
const clientList = [...live[1].matchAll(/^\s*([a-z_]+):/gm)].map((m) => m[1]).sort();
const index = readFileSync(join(ROOT, 'app/lib/web/search/index.ts'), 'utf8');
const serverBlock = index.match(/SEARCH_PROVIDERS: readonly SearchProvider\[\] = \[([^\]]*)\]/)[1];
const NAMES = { internetArchiveSearch: 'internet_archive', youtubeSearch: 'youtube', peertubeSearch: 'peertube', wikimediaCommonsSearch: 'wikimedia_commons', openverseSearch: 'openverse', kinoSearch: 'kino', booksSearch: 'books', audiobooksSearch: 'audiobooks', annaSearch: 'anna', twitchSearch: 'twitch' };
// Updated on purpose 2026-11-16 (list 3): Anna's Archive (Luke, 2026-11-13) joined both lists; the name map had not.
// Updated on purpose 2026-11-17 (SPEC-live-streams.md): Twitch joined both lists.
const serverList = [...serverBlock.matchAll(/(\w+Search)/g)].map((m) => NAMES[m[1]]).sort();
same(clientList, serverList, "the page asks exactly the server's live sources");
ok(/params\.set\('provider', provider\)/.test(client), 'each source is asked on its own');

// R1204-10: the page's search rules (sourcesFor, readSource and the rest) live in app/lib/web/media-request.ts, which it imports.
// R1204-10 step 2: its search state and live merge (settle, ask, LOAD MORE...) live in app/lib/web/use-media-search.ts, which it calls.
const page = ((text) => (/from '\.\.\/lib\/web\/media-request'/.test(text) ? `${text}\n${readFileSync(join(ROOT, 'app/lib/web/media-request.ts'), 'utf8')}${/from '\.\.\/lib\/web\/use-media-search'/.test(text) ? `\n${readFileSync(join(ROOT, 'app/lib/web/use-media-search.ts'), 'utf8')}` : ''}` : text))(readFileSync(join(ROOT, 'app/components/WebStream.tsx'), 'utf8'));
ok(!/EVERYWHERE \]|\[ STREAM \]|switchScope/.test(page), 'no STREAM / EVERYWHERE switch');
// Since the SOURCE / TYPE filters, a search asks the stream and every live source the filters allow
// (web-filters.ts sourcesToAsk, held by check-web-filters.cjs).
ok(/const plan = sourcesToAsk\(shown\.filters\);/.test(page) && /\[\.\.\.stream, \.\.\.plan\.live\]/.test(page), 'a search asks the stream and every live source the filters allow');
ok(/for \(const source of sources\) ask\(asked, source, next, null, false\);/.test(page), '... each one at once, not one after another');
// The rows the filters allow (`items`, check-web-filters.cjs) join as they arrive.
ok(/arrive\(current, items, end\)/.test(page), 'each answer joins the list as it arrives');
ok(/\['wheel', 'touchmove', 'pointerdown', 'keydown'\]/.test(page) && /freeze\(current\)/.test(page), 'scrolling or pressing anything freezes the list');
// R1205-24: the key's words come from moreResultsLabel (held by the section at the end).
ok(/moreResultsLabel\(list, busy\)/.test(page) &&/setList\(release\)/.test(page), 'the held results are one press away');
ok(!/Promise\.all\(/.test(page), 'the page never waits for every source together');

/* ---------------------------------------------------------------- the chosen order (SPEC-web-sort.md, 2026-11-02, on purpose) */
const { emptyLive } = require(join(OUT, 'live-merge.js'));
let oldest = arrive(emptyLive({ kind: 'date', dir: 'asc' }), [row('youtube:n', '2026-01-01T00:00:00.000Z'), row('youtube:o', '2001-01-01T00:00:00.000Z')]);
same(ids(oldest.shown), ['youtube:o', 'youtube:n'], 'arrivals slot in in the chosen order (oldest first here)');
oldest = release(arrive(freeze(oldest), [row('peertube:z', '2030-01-01T00:00:00.000Z'), row('peertube:a', '1990-01-01T00:00:00.000Z')]));
same(ids(oldest.shown), ['peertube:a', 'peertube:z', 'youtube:o', 'youtube:n'], 'MORE RESULTS still puts them at the top, in the chosen order among themselves');
ok(/arrive\(current, own, end, \{ lane: source, more: page\.nextCursor !== null, swapOnly: swapsOnly\(source, what\), page: sent, asked: what\.filters \}/.test(page), 'a search tells the merge which source each page came from and whether it has more');

/* ---------------------------------------------------------------- the MORE RESULTS count (R1205-24, Luke 2026-12-05) */
// Luke's option: the key "says the real number waiting, or just MORE RESULTS when the number isn't known yet". Seen: it
// said 1 while a source's next page, asked by the top-up, put 60 rows in that it never counted.
const { moreResultsLabel, heldBack } = require(join(OUT, 'live-merge.js'));
const day = (n) => new Date(Date.UTC(2026, 10, 30 - n)).toISOString();
const many = (lane, from, to) => Array.from({ length: to - from }, (_, i) => row(`${lane}:${from + i}`, day(from + i)));
let looking = arrive(emptyLive({ kind: 'date', dir: 'desc' }), many('youtube', 0, 10), false, { lane: 'youtube', more: true });
looking = arrive(looking, many('internet_archive', 0, 60).map((item, i) => ({ ...item, publishedAt: day(i) })), false, { lane: 'internet_archive', more: false });
looking = arrive(freeze(looking), [row('peertube:late', day(-1))], false, { lane: 'peertube', more: false });
ok(looking.held.length === 1 && heldBack(looking) > 0, 'the case seen: one result waits, and rows are still held back by date');
same(moreResultsLabel(looking, false), 'MORE RESULTS', 'rows still held back: the number is not known yet, so no number');
const settled = arrive(looking, many('youtube', 10, 20), true, { lane: 'youtube', more: false });
ok(heldBack(settled) === 0, 'the next page frees what was held back');
same(moreResultsLabel(settled, false), '1 MORE RESULTS', 'nothing more can come: the exact number waiting');
same(moreResultsLabel(settled, true), 'MORE RESULTS', 'a source still asking: no number');
same(moreResultsLabel(release(arrive(freeze(emptyLive()), [row('youtube:x', day(0))])), false), '', 'nothing waiting: no words');
same(moreResultsLabel(arrive(freeze(arrive(emptyLive(), [row('youtube:y', day(1))])), [row('youtube:x', day(0)), row('youtube:z', day(2))]), false), '2 MORE RESULTS', 'no order by date held back: the number waiting');

asserts.done();
