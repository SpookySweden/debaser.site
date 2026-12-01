/*
 * Scratch check for the phone's MEDIA screen (SPEC-android-app.md, step 4a, card R1130-71), run from the root:
 *   npx tsc app/components/phone/media/PhoneMedia.tsx app/components/phone/PhoneScreen.tsx --rootDir app --outDir Temp/phone-media-render --module commonjs --target es2020 --moduleResolution node --jsx react-jsx --skipLibCheck --esModuleInterop --strictNullChecks
 *   node Temp/check-phone-media-render.cjs
 *
 * A server render of the real screen, card and sheets, with the feed hook, the sign-in, the music bar, QUEUE and the
 * router faked: no network, no database. It tests what they draw: the screen wears the phone's frame (PhoneScreen fill,
 * one title line), the search box carries the search, the chips, one card per row except a KINO or media server title,
 * which is left out and said so with the desktop page one press away (same words plus layout=desktop), each card's main
 * key by kind, the SOURCE sheet without KINO, the item sheet's presses when signed in, and every key carries its words
 * for EXPLAIN. (How it behaves in a browser, the video tile and the same order as the desktop: scripts/drive-phone-media.cjs.)
 */
const assert = require('node:assert/strict');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

const el = React.createElement;
const OUT = './phone-media-render';

function stub(path, exports) {
  const resolved = require.resolve(path);
  require.cache[resolved] = { id: resolved, filename: resolved, loaded: true, exports: { __esModule: true, ...exports } };
}

/* --- the fakes ------------------------------------------------------------------------------------- */
let auth = { status: 'signed-in', user: { id: 'user-a', displayName: 'TEST ACCOUNT A' } };
let feed = null;
const noop = () => undefined;

stub(`${OUT}/components/AuthProvider.js`, { default: ({ children }) => children, useAuth: () => auth, useOptionalAuth: () => auth });
stub(`${OUT}/components/MusicPlayerProvider.js`, {
  default: ({ children }) => children,
  useMusicPlayer: () => ({ track: undefined, playing: false, queue: [], index: 0, toggle: noop, next: noop, playTrack: noop }),
});
stub(`${OUT}/components/PlayerBox.js`, { default: () => null, usePlayingHere: () => false });
stub(`${OUT}/components/QueueHalf.js`, {
  useQueueHalf: ({ title }) => ({ press: noop, disabled: false, label: `Queue ${title}`, data: 'bar', explain: { what: 'Adds this to the end of your queue.' }, words: 'QUEUE', after: null }),
});
stub(`${OUT}/lib/phone/media/use-media-feed.js`, {
  useMediaFeed: () => feed,
  phoneRowTitleId: (itemId) => `phone-row-${itemId.replace(/[^A-Za-z0-9_-]/g, '-')}`,
});
stub('next/navigation', {
  useSearchParams: () => new URLSearchParams('q=cats'),
  usePathname: () => '/m/media',
  useRouter: () => ({ back: noop, push: noop, replace: noop }),
});
stub('next/link', { default: ({ href, children, ...rest }) => el('a', { href, ...rest }, children) });

const PhoneScreen = require('./phone-media-render/components/phone/PhoneScreen.js').default;
const PhoneMedia = require('./phone-media-render/components/phone/media/PhoneMedia.js').default;
const PhoneMediaCard = require('./phone-media-render/components/phone/media/PhoneMediaCard.js').default;
const PhoneSheet = require('./phone-media-render/components/phone/PhoneSheet.js').default;
const { ItemSheetBody, SourceSheetBody, SortSheetBody } = require('./phone-media-render/components/phone/media/PhoneMediaSheets.js');
const { parseWebSearch } = require('./phone-media-render/lib/web/web-filters.js');

/* --- the rows -------------------------------------------------------------------------------------- */
const at = '2026-12-01T00:00:00.000Z';
const base = (id, platform, kind, title, more = {}) => ({ id, platform, externalId: id.split(':')[1], kind, url: `https://example.org/${id}`, canonicalUrl: `https://example.org/${id}`, title, creator: 'A MAKER', publishedAt: at, fetchedAt: at, alsoOn: [], ...more });
const video = base('youtube:abcdefghijk', 'youtube', 'video', 'A cat video', { url: 'https://www.youtube.com/watch?v=abcdefghijk', canonicalUrl: 'https://www.youtube.com/watch?v=abcdefghijk', embedUrl: 'https://www.youtube-nocookie.com/embed/abcdefghijk', thumbnailUrl: 'https://i.ytimg.com/vi/abcdefghijk/hqdefault.jpg' });
// A reading row as /api/web/brief makes one (app/lib/web/brief/feeds.ts, the BBC feed): platform `news`.
const reading = base('news:bbc-abcdefgh12', 'news', 'text', 'A long read about cats', { url: 'https://www.bbc.co.uk/news/articles/abcdefgh12', canonicalUrl: 'https://www.bbc.co.uk/news/articles/abcdefgh12' });
const page = base('openverse:0f8c2a54-3b1e-4c7d-9a6f-2e5d8b1c4a70', 'openverse', 'image', 'A cat picture', { url: 'https://openverse.org/image/0f8c2a54-3b1e-4c7d-9a6f-2e5d8b1c4a70', canonicalUrl: 'https://openverse.org/image/0f8c2a54-3b1e-4c7d-9a6f-2e5d8b1c4a70' });
const kino = base('media:tmdb-movie-348', 'kino', 'video', 'Alien', { url: 'https://www.themoviedb.org/movie/348', canonicalUrl: 'https://www.themoviedb.org/movie/348', media: { type: 'movie', tmdbId: 348, copies: [], details: { title: 'Alien', genres: [] } } });

function fakeFeed(rows, more = {}) {
  return {
    announcement: '', applyBox: noop, asking: [], browsing: false, busy: false, draft: 'cats', empty: rows.length === 0, extraHosts: {}, failed: false,
    linkOutcome: null, list: { held: [] }, liveIds: new Set(), more: noop, moreKey: 'list', nextSeed: null, pickFilter: noop, pickSort: noop,
    problems: [], refusal: null, restart: noop, rows, searchCreator: noop, setDraft: noop, showMore: noop,
    shown: { kind: 'search', query: 'cats', filters: { source: 'all', type: 'all' } }, unsorted: [], ...more,
  };
}

/* --- helpers --------------------------------------------------------------------------------------- */
let failures = 0;
function test(name, fn) {
  try {
    fn();
    console.log(`ok   ${name}`);
  } catch (error) {
    failures += 1;
    console.log(`FAIL ${name}\n     ${String(error.message).split('\n')[0]}`);
  }
}
const count = (html, needle) => html.split(needle).length - 1;
/** Every <button> and every <a> drawn as a key must carry its words for EXPLAIN. */
function unexplainedKeys(html) {
  const keys = [...html.matchAll(/<(button|a)\b[^>]*>/g)].map((m) => m[0]).filter((tag) => tag.startsWith('<button') || /class="[^"]*phone-(key|way-out-link)/.test(tag));
  return keys.filter((tag) => !/data-explain="[^"]{12,}"/.test(tag));
}
const screen = () => renderToStaticMarkup(el(PhoneScreen, { title: 'MEDIA', fill: true }, el(PhoneMedia)));

/* --- the screen ------------------------------------------------------------------------------------ */
test('screen: wears the phone frame filling the room (PhoneScreen fill), with one title line and one MEDIA title', () => {
  feed = fakeFeed([{ item: video }]);
  const html = screen();
  assert.match(html, /<main class="phone-screen phone-screen-fill">/);
  assert.equal(count(html, 'class="phone-title-line"'), 1);
  assert.match(html, /<h1 class="phone-title">MEDIA<\/h1>/);
  assert.equal(count(html, '<main'), 1, 'one main, the frame');
});

test('screen: the search box carries the search, and the chips are ALL, VIDEOS, MUSIC, READING, LIVE NOW, SOURCE, SORT', () => {
  feed = fakeFeed([{ item: video }]);
  const html = screen();
  assert.match(html, /<input[^>]*type="search"[^>]*value="cats"/);
  const chips = [...html.matchAll(/class="phone-key phone-chip"[^>]*>([^<]*)</g)].map((m) => m[1]);
  assert.deepEqual(chips, ['ALL', 'VIDEOS', 'MUSIC', 'READING', 'LIVE NOW', 'SOURCE ▾', 'SORT ▾']);
  assert.match(html, /RESULTS FOR/);
});

test('screen: one card per row; a KINO title is left out and said so, with the desktop page (same words + layout=desktop)', () => {
  feed = fakeFeed([{ item: video }, { item: kino }, { item: reading }, { item: page }]);
  const html = screen();
  const ids = [...html.matchAll(/class="phone-media-card" data-item-id="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(ids, [video.id, reading.id, page.id], 'the order kept, KINO out');
  assert.match(html, /data-left-out="1"/);
  assert.match(html, /1 TITLE FROM KINO OR A MEDIA SERVER IS ON THE DESKTOP PAGE FOR NOW\./);
  assert.match(html, /href="\/media\?q=cats&amp;layout=desktop"/);
});

test('screen: no KINO title, no left-out line', () => {
  feed = fakeFeed([{ item: video }, { item: reading }]);
  assert.doesNotMatch(screen(), /data-left-out/);
});

test('screen: nothing found says so, and LOAD MORE is offered while there is more', () => {
  feed = fakeFeed([], { moreKey: null });
  const empty = screen();
  assert.match(empty, /NOTHING MATCHES/);
  feed = fakeFeed([{ item: video }]);
  assert.match(screen(), /LOAD MORE/);
});

test('screen: every key drawn carries its words for EXPLAIN', () => {
  feed = fakeFeed([{ item: video }, { item: kino }, { item: reading }, { item: page }]);
  assert.deepEqual(unexplainedKeys(screen()), []);
});

/* --- the card -------------------------------------------------------------------------------------- */
const card = (item, why) => renderToStaticMarkup(el('ul', null, el(PhoneMediaCard, { item, why, extraHosts: {}, found: false, onCreator: noop, onMore: noop })));

test('card: a video plays in its card (▶ PLAY), with QUEUE, ⋯ and its why-line', () => {
  const html = card(video, { why: 'BECAUSE YOU WATCH CATS', people: [], block: 0 });
  assert.match(html, /▶ PLAY/);
  assert.match(html, />QUEUE</);
  assert.match(html, />⋯</);
  assert.match(html, /class="phone-media-why">BECAUSE YOU WATCH CATS</);
  assert.deepEqual(unexplainedKeys(html), []);
});

test('card: reading opens on its outlet (READ ON … ↗), a picture on its source (OPEN ON … ↗), never ▶ PLAY', () => {
  const read = card(reading);
  assert.match(read, /READ ON [^<]+ ↗/);
  assert.doesNotMatch(read, /▶ PLAY/);
  const picture = card(page);
  assert.match(picture, /OPEN ON [^<]+ ↗/);
  assert.doesNotMatch(picture, /▶ PLAY/);
});

/* --- the sheets ------------------------------------------------------------------------------------ */
test('sheet: drawn as a dialog with CLOSE, explained', () => {
  const html = renderToStaticMarkup(el(PhoneSheet, { label: 'Where from', onClose: noop }, el('p', null, 'inside')));
  assert.match(html, /role="dialog"[^>]*aria-modal="true"[^>]*aria-label="Where from"/);
  assert.match(html, />CLOSE</);
  assert.deepEqual(unexplainedKeys(html), []);
});

test('SOURCE sheet: every source but KINO (not on the phone in 4a), each explained', () => {
  const html = renderToStaticMarkup(el(SourceSheetBody, { search: parseWebSearch('cats'), onPick: noop }));
  const options = [...html.matchAll(/<button[^>]*>([^<]*)<\/button>/g)].map((m) => m[1]);
  assert.ok(options.includes('YOUTUBE'), options.join(', '));
  assert.ok(!options.includes('KINO'), options.join(', '));
  assert.ok(options.length > 5, options.join(', '));
  assert.deepEqual(unexplainedKeys(html), []);
});

test('SORT sheet: draws its orders, each explained', () => {
  const html = renderToStaticMarkup(el(SortSheetBody, { search: parseWebSearch('cats'), onPick: noop }));
  assert.ok(count(html, '<button') >= 2);
  assert.deepEqual(unexplainedKeys(html), []);
});

test('item sheet: signed in, the desktop presses (NOT FOR ME, MORE LIKE THIS); signed out, none of them', () => {
  const details = { item: video, why: undefined, link: video.url, linkLabel: 'YOUTUBE', facts: [] };
  auth = { status: 'signed-in', user: { id: 'user-a', displayName: 'TEST ACCOUNT A' } };
  const signedIn = renderToStaticMarkup(el(ItemSheetBody, { details, onCreator: noop }));
  assert.match(signedIn, /NOT FOR ME/);
  assert.match(signedIn, /MORE LIKE THIS/);
  assert.deepEqual(unexplainedKeys(signedIn), []);
  auth = { status: 'signed-out', user: null };
  const signedOut = renderToStaticMarkup(el(ItemSheetBody, { details, onCreator: noop }));
  assert.doesNotMatch(signedOut, /NOT FOR ME/);
});

if (failures > 0) {
  console.log(`\ncheck-phone-media-render: ${failures} failed`);
  process.exit(1);
}
console.log('\ncheck-phone-media-render: all passed');
