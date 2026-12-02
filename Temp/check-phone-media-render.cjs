/*
 * Scratch check for the phone's MEDIA screen (SPEC-android-app.md, step 4a, card R1130-71), run from the root:
 *   npx tsc app/components/phone/media/PhoneMedia.tsx app/components/phone/PhoneScreen.tsx --rootDir app --outDir Temp/phone-media-render --module commonjs --target es2020 --moduleResolution node --jsx react-jsx --skipLibCheck --esModuleInterop --strictNullChecks
 *   node Temp/check-phone-media-render.cjs
 *
 * A server render of the real screen, card and sheets, with the feed hook, the sign-in, the music bar, QUEUE and the
 * router faked: no network, no database. It tests what they draw: the screen wears the phone's frame (PhoneScreen fill,
 * one title line), the search box carries the search, the chips, one card per row in the feed's order, a KINO or media server
 * title as a title card (step 4b: what it is, where, and WATCH on the desktop page with the same words), each card's main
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
let address = 'q=cats';
/** YOUR YOUTUBE (use-your-youtube.ts), faked: the shelf and its state, changed per test. */
let yt = { items: [], needsLink: true, problem: null, link: async () => undefined, unlink: noop };
// The switch youtube-link.ts reads when it loads: on, as in .env.production.
process.env.NEXT_PUBLIC_GOOGLE_VIDEOS_LINK = 'on';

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
stub(`${OUT}/lib/web/use-your-youtube.js`, { useYourYouTube: () => yt });
// The desktop's IMPORT key (rendered by Temp/check-youtube-home-render.cjs): here only where it stands.
stub(`${OUT}/components/ImportYouTubeHistory.js`, { default: ({ keyClass }) => el('button', { type: 'button', className: keyClass, 'data-youtube-import': '', 'data-explain': 'The desktop import key, faked here.' }, '[ IMPORT YOUTUBE HISTORY ]') });
stub('next/navigation', {
  useSearchParams: () => new URLSearchParams(address),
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
const kino = base('media:tmdb-movie-348', 'kino', 'video', 'Alien', { url: 'https://www.themoviedb.org/movie/348', canonicalUrl: 'https://www.themoviedb.org/movie/348', media: { type: 'movie', tmdbId: 348, copies: [], details: { title: 'Alien', genres: [], date: '1979-05-25' } } });
// A media server's title (app/lib/web/media-titles.ts): a show one server holds, TMDB giving no date.
const served = base('media:tmdb-tv-1399', 'luke_server', 'video', 'A Server Show', { url: 'https://www.themoviedb.org/tv/1399', canonicalUrl: 'https://www.themoviedb.org/tv/1399', media: { type: 'tv', tmdbId: 1399, copies: [{ server: 'luke_server', episodes: [[1, 1]] }], details: { title: 'A Server Show', genres: [] } } });

/** The room key's and NOT FOR ME's state (use-browsed.ts), faked. */
const browsedKeys = { me: 'user-a', cards: [], place: 'queue', said: {}, open: noop, send: noop, hide: noop };
function fakeFeed(rows, more = {}) {
  return {
    entries: rows.map((row) => ({ kind: 'feed', row })), browsedKeys,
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
  assert.deepEqual(chips, ['ALL', 'VIDEOS', 'MUSIC', 'READING', 'LIVE NOW', 'YOUR YOUTUBE', 'SOURCE ▾', 'SORT ▾']);
  assert.match(html, /aria-pressed="false" data-youtube-home-key/);
  assert.doesNotMatch(html, /data-youtube-home=/);
  assert.match(html, /RESULTS FOR/);
});

test('screen: one card per row in feed order, a KINO title and a server title among them (step 4b), nothing left out', () => {
  feed = fakeFeed([{ item: video }, { item: kino }, { item: reading }, { item: served }, { item: page }]);
  const html = screen();
  const ids = [...html.matchAll(/class="phone-media-card" data-item-id="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(ids, [video.id, kino.id, reading.id, served.id, page.id], 'the order kept, every row drawn');
  assert.doesNotMatch(html, /data-left-out/);
  assert.doesNotMatch(html, /ON THE DESKTOP PAGE FOR NOW/);
});

test('screen: a KINO title card says FILM, its year and KINO, and WATCH opens the desktop MEDIA on the same words (layout=desktop)', () => {
  feed = fakeFeed([{ item: kino }]);
  const html = screen();
  const card = html.match(/<li class="phone-media-card" data-item-id="media:tmdb-movie-348"[^>]*>[\s\S]*?<\/li>/)?.[0] ?? '';
  assert.match(card, /data-media-title="kino"/);
  assert.match(card, /<p class="phone-media-title">Alien<\/p>/);
  assert.match(card, /<p class="phone-media-facts">FILM · 1979 · KINO<\/p>/);
  assert.match(card, /<a href="\/media\?q=cats&amp;layout=desktop"[^>]*>WATCH ON THE DESKTOP PAGE<\/a>/);
  assert.match(card, /KINO&#x27;s ways to watch it/);
});

test('screen: a server title card names the server it is on, with no year when TMDB gives none', () => {
  feed = fakeFeed([{ item: served }]);
  const card = screen().match(/<li class="phone-media-card" data-item-id="media:tmdb-tv-1399"[^>]*>[\s\S]*?<\/li>/)?.[0] ?? '';
  assert.match(card, /data-media-title="server"/);
  assert.match(card, /<p class="phone-media-facts">SHOW · ON LUKE’S SERVER<\/p>/);
  assert.match(card, /its server, season and episode choices/);
});

/* --- YOUR YOUTUBE (step 4b) --------------------------------------------------------------------------- */
const ytVideo = (n) => base(`youtube:yt${String(n).padStart(9, '0')}`, 'youtube', 'video', `Your video ${n}`, { url: `https://www.youtube.com/watch?v=yt${String(n).padStart(9, '0')}`, canonicalUrl: `https://www.youtube.com/watch?v=yt${String(n).padStart(9, '0')}` });
const inYouTube = (fn) => {
  address = 'home=youtube';
  try {
    return fn();
  } finally {
    address = 'q=cats';
    yt = { items: [], needsLink: true, problem: null, link: async () => undefined, unlink: noop };
    auth = { status: 'signed-in', user: { id: 'user-a', displayName: 'TEST ACCOUNT A' } };
  }
};

test('YOUR YOUTUBE: ?home=youtube opens its view (chip pressed) in place of the feed', () => inYouTube(() => {
  feed = fakeFeed([{ item: video }]);
  const html = screen();
  assert.match(html, /aria-pressed="true" data-youtube-home-key/);
  assert.match(html, /<section aria-label="Your YouTube" data-youtube-home="true">/);
  assert.doesNotMatch(html, new RegExp(`data-item-id="${video.id}"`), 'the feed is not drawn behind it');
  assert.doesNotMatch(html, /RESULTS FOR/);
  assert.equal([...html.matchAll(/class="phone-key phone-chip" aria-pressed="true"/g)].length, 1, 'only YOUR YOUTUBE is lit');
}));

test('YOUR YOUTUBE signed out: LOG IN goes to the phone ACCOUNT', () => inYouTube(() => {
  auth = { status: 'signed-out', user: null };
  feed = fakeFeed([]);
  const html = screen();
  assert.match(html, /<a href="\/m\/account"[^>]*>LOG IN<\/a> TO LINK YOUR YOUTUBE\./);
  assert.doesNotMatch(html, /LINK YOUTUBE</);
  assert.deepEqual(unexplainedKeys(html), []);
}));

test('YOUR YOUTUBE not linked: LINK YOUTUBE and IMPORT YOUTUBE HISTORY, and a line saying what linking does', () => inYouTube(() => {
  feed = fakeFeed([]);
  const html = screen();
  assert.match(html, /data-youtube-link[^>]*>LINK YOUTUBE<\/button><button[^>]*data-youtube-import/);
  assert.doesNotMatch(html, /REFRESH|UNLINK/);
  assert.match(html, /LINK YOUR YOUTUBE TO SEE NEW VIDEOS FROM YOUR CHANNELS HERE\./);
  assert.deepEqual(unexplainedKeys(html), []);
}));

test('YOUR YOUTUBE linked: IMPORT, REFRESH, UNLINK; twelve videos as cards, then MORE; a problem is said', () => inYouTube(() => {
  yt = { items: Array.from({ length: 14 }, (_, i) => ytVideo(i + 1)), needsLink: false, problem: 'COULD NOT READ YOUR YOUTUBE.', link: async () => undefined, unlink: noop };
  feed = fakeFeed([]);
  const html = screen();
  assert.match(html, /data-youtube-import[^>]*>\[ IMPORT YOUTUBE HISTORY \]<\/button><button[^>]*data-youtube-refresh[^>]*>REFRESH<\/button><button[^>]*>UNLINK<\/button>/);
  assert.doesNotMatch(html, />LINK YOUTUBE</);
  const ids = [...html.matchAll(/class="phone-media-card" data-item-id="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(ids, yt.items.slice(0, 12).map((item) => item.id));
  assert.match(html, /data-youtube-more[^>]*>MORE<\/button>/);
  assert.match(html, /role="alert" class="phone-media-line">COULD NOT READ YOUR YOUTUBE\./);
  assert.deepEqual(unexplainedKeys(html), []);
}));

test('YOUR YOUTUBE: twelve or fewer videos, no MORE', () => inYouTube(() => {
  yt = { items: Array.from({ length: 12 }, (_, i) => ytVideo(i + 1)), needsLink: false, problem: null, link: async () => undefined, unlink: noop };
  feed = fakeFeed([]);
  assert.doesNotMatch(screen(), /data-youtube-more/);
}));

test('YOUR YOUTUBE: another home word is not the view', () => {
  address = 'home=other';
  try {
    feed = fakeFeed([{ item: video }]);
    assert.doesNotMatch(screen(), /data-youtube-home=/);
  } finally {
    address = 'q=cats';
  }
});

test('screen: nothing found says so, and LOAD MORE is offered while there is more', () => {
  feed = fakeFeed([], { moreKey: null });
  const empty = screen();
  assert.match(empty, /NOTHING MATCHES/);
  feed = fakeFeed([{ item: video }]);
  assert.match(screen(), /LOAD MORE/);
});

/* --- BROWSER among the feed (R1201-19's fold, feed-fold.ts) ---------------------------------------- */
const browsedVideo = { key: 'media:https://www.youtube.com/watch?v=zzzzzzzzzzz', ref: 'https://www.youtube.com/watch?v=zzzzzzzzzzz', title: 'A video I watched', site: 'youtube.com', picture: null, kind: 'video', why: 'YOU WATCHED THIS IN BROWSER · 30 NOV', at: 0, open: 'https://www.youtube.com/watch?v=zzzzzzzzzzz', copy: false, item: { kind: 'video', title: 'A video I watched', link: 'https://www.youtube.com/watch?v=zzzzzzzzzzz', rung: 1 } };
const keptPage = { id: 'page-1', address: 'https://example.org/kept', title: 'A kept page', site: 'example.org', picture: null, ownerLabel: 'Test Account B', hasCopy: true, private: false };
test("fold: a browsed card and a kept page sit in the feed's order, marked in words, with their keys explained", () => {
  feed = fakeFeed([], { entries: [{ kind: 'feed', row: { item: video } }, { kind: 'browsed', card: browsedVideo, block: 0 }, { kind: 'feed', row: { item: reading } }, { kind: 'kept', card: keptPage, block: 0 }], empty: false });
  const html = screen();
  const order = [...html.matchAll(/<li class="phone-media-card"[^>]*?(data-item-id="([^"]+)"|data-feed-lane="([^"]+)")/g)].map((m) => m[2] ?? m[3]);
  assert.deepEqual(order, ['youtube:abcdefghijk', 'browsed', 'news:bbc-abcdefgh12', 'kept']);
  assert.match(html, /VIDEO · youtube\.com · <strong data-fold-mark="true">FROM YOUR BROWSING<\/strong>/);
  assert.match(html, /PAGE · example\.org · <strong data-fold-mark="true">KEPT IN BROWSER<\/strong>/);
  assert.match(html, /KEPT BY TEST ACCOUNT B/);
  assert.match(html, /YOU WATCHED THIS IN BROWSER/);
  // The browsed video: OPEN, QUEUE (the room key goes where BROWSER's MEDIA tray last sent), NOT FOR ME; the kept page: OPEN only.
  assert.equal(count(html, 'aria-label="Open &quot;'), 2);
  assert.match(html, /data-browsed-room="queue"[^>]*>QUEUE</);
  assert.equal(count(html, '>NOT FOR ME<'), 1);
  assert.deepEqual(unexplainedKeys(html), []);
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
