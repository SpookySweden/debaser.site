/*
 * Scratch check for THE MEDIA window (R1205-10 stage 1, SPEC-media-window.md; it replaced R1202-12's small window), run from the root:
 *   npx tsc app/components/MediaWindow.tsx --rootDir app --outDir Temp/media-window-render --module commonjs --target es2020 --moduleResolution node --jsx react-jsx --skipLibCheck --esModuleInterop --strictNullChecks
 *   node Temp/check-media-window-render.cjs
 *
 * A server render of app/components/MediaWindow.tsx with MEDIA's feed, the queue, the account and the music bar faked: shut,
 * it draws nothing; open, one search box, OPEN IN OS, a grid 2, 3 or 4 across by width of cards each with its picture (or its
 * kind's mark), its title, UP NEXT and DOWNLOAD on the picture, and one menu key; LOAD MORE while there is more; the lines
 * for reading, nothing found and a failed read. Nothing grows or previews on the server. Pointing, the grow, the preview,
 * the keyboard and the auto-load in a browser: scripts/drive-media-window.cjs.
 */
const assert = require('node:assert/strict');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

const OUT = './media-window-render';

function stub(path, exports) {
  const resolved = require.resolve(path);
  require.cache[resolved] = { id: resolved, filename: resolved, loaded: true, exports: { __esModule: true, ...exports } };
}

// Ten cards from YouTube (on MEDIA's allow-list: a video's page is youtu.be/<id>), the odd ones with no picture.
const card = (i) => ({
  id: `youtube:v${i}`,
  platform: 'youtube',
  externalId: `vid000000${i}x`,
  kind: 'video',
  url: `https://youtu.be/vid000000${i}x`,
  canonicalUrl: `https://www.youtube.com/watch?v=vid000000${i}x`,
  embedUrl: `https://www.youtube-nocookie.com/embed/vid000000${i}x`,
  title: `CARD ${i}`,
  creator: 'BLENDER',
  publishedAt: '2026-11-30T10:00:00Z',
  durationSeconds: i === 0 ? 754 : undefined,
  thumbnailUrl: i % 2 === 0 ? `https://i.ytimg.com/vi/vid000000${i}x/hqdefault.jpg` : undefined,
  alsoOn: [],
});

let feed;
const baseFeed = () => ({
  draft: '',
  setDraft: () => undefined,
  shown: { kind: 'stream', filters: { source: 'all', type: 'all' } },
  list: { shown: [], held: [] },
  rows: Array.from({ length: 10 }, (_, i) => ({ item: card(i) })),
  busy: false,
  failed: false,
  refusal: null,
  announcement: '',
  browsing: true,
  nextSeed: null,
  empty: false,
  extraHosts: {},
  liveIds: new Set(),
  moreKey: 'feed',
  restart: () => undefined,
  showMore: () => undefined,
  more: () => undefined,
});
let signedIn = false;
stub(`${OUT}/lib/phone/media/use-media-feed.js`, { useMediaFeed: (_params, options) => ((feed.options = options), feed) });
stub(`${OUT}/components/QueueHalf.js`, { useQueueHalf: () => ({ words: '+ QUEUE', press: () => undefined, explain: { what: 'Adds this to your queue.' } }) });
stub(`${OUT}/components/AuthProvider.js`, { useAuth: () => (signedIn ? { user: { id: 'u1' }, status: 'signed-in' } : { user: null, status: 'signed-out' }) });
stub(`${OUT}/components/MusicPlayerProvider.js`, { useMusicPlayer: () => ({ track: undefined, playing: false, toggle: () => undefined }) });
stub(`${OUT}/components/WebDownloadKey.js`, { default: () => React.createElement('button', { 'data-download-key': '' }, '[ DOWNLOAD ]') });
stub(`${OUT}/components/DockWindow.js`, { default: ({ children, id }) => React.createElement('aside', { 'data-dock-window': id }, children) });
stub('next/link', { default: ({ href, children, ...rest }) => React.createElement('a', { href, ...rest }, children) });
stub('next/navigation', { usePathname: () => '/forum', useRouter: () => ({ push: () => undefined, replace: () => undefined }), useSearchParams: () => new URLSearchParams('') });

const MediaWindowModule = require('./media-window-render/components/MediaWindow.js');
const MediaWindow = MediaWindowModule.default;
const { MediaWindowBody } = MediaWindowModule;
const { MEDIA_GRID_THREE, MEDIA_GRID_FOUR } = require(`${OUT}/lib/web/media-window.js`);

let failures = 0;
function test(name, run) {
  feed = baseFeed();
  signedIn = false;
  try {
    run();
    console.log(`  ok  ${name}`);
  } catch (error) {
    failures += 1;
    console.log(`  FAIL ${name}\n       ${error.message.split('\n')[0]}`);
    // npm run checks shows a failing check's first AssertionError line: say which test, so the summary names it.
    console.error(`AssertionError (${name}): ${error.message.split('\n')[0]}`);
  }
}

const draw = (width) => renderToStaticMarkup(React.createElement(MediaWindowBody, { width }));
const count = (html, pattern) => (html.match(pattern) ?? []).length;

test('shut on the server: draws nothing', () => {
  assert.equal(renderToStaticMarkup(React.createElement(MediaWindow)), '');
});

test('one search box and OPEN IN OS; MEDIA\'s own feed, told to write no address', () => {
  const html = draw(740);
  assert.match(html, /data-media-window-search[\s\S]*placeholder="SEARCH MEDIA, OR PASTE A LINK"/);
  assert.equal(count(html, /<input/g), 1, 'one box');
  assert.match(html, /<a href="\/media"[^>]*data-media-window-open-in-os/, 'OPEN IN OS, to the MEDIA page');
  assert.equal(feed.options.address('/media?q=x'), null, 'the window writes no address');
});

test('a grid of cards, 3 across at its first size, 2 narrowed, 4 filled', () => {
  assert.match(draw(740), /data-media-grid-columns="3"/);
  assert.match(draw(MEDIA_GRID_THREE - 1), /data-media-grid-columns="2"/);
  assert.match(draw(MEDIA_GRID_FOUR + 200), /data-media-grid-columns="4"/);
  assert.match(draw(0), /data-media-grid-columns="3"/, 'before it is measured: its first size');
});

test('each card: its picture or its mark, its title, the keys on the picture, one menu key', () => {
  const html = draw(740);
  assert.equal(count(html, /data-media-card="youtube:v/g), 10, 'every row a card');
  assert.equal(count(html, /<img src="https:\/\/i\.ytimg\.com\//g), 5, 'the five with a picture show it');
  assert.ok(count(html, /data-media-mark="video"/g) >= 5, 'the rest show their kind\'s mark');
  assert.match(html, /data-media-card-title="[^"]*">CARD 0</, 'its title');
  // The words line since 2026-12-19 (card-words.ts, the same as the page's card): who · from · age, each its own piece, the full date on hover.
  const { ageFor } = require(`${OUT}/lib/web/media-age.js`);
  const age = ageFor('youtube', '2026-11-30T10:00:00Z');
  const lines = [...html.matchAll(/title="2026-11-30" data-media-card-words[^>]*>((?:<span[^>]*>[^<]*<\/span>)+)<\/span>/g)].map((found) => [...found[1].matchAll(/<span([^>]*)>([^<]*)<\/span>/g)]);
  assert.equal(lines.length, 10, 'every card has its quiet line, with the full date on hover');
  for (const parts of lines) {
    assert.deepEqual(parts.map((part) => part[2]), ['BLENDER', '· YOUTUBE', `· ${age}`], 'who made it, from where and how old, in a quiet line');
    assert.deepEqual(parts.map((part) => part[1].includes('data-words-whole')), [false, false, true], 'the age keeps its whole width; the long pieces give way');
  }
  assert.match(html, /12:34/, 'a length on the picture');
  assert.equal(count(html, /data-media-card-key="up-next"/g), 10, 'UP NEXT on each picture');
  assert.match(html, /data-media-card-key="up-next"[^>]*>UP NEXT</, 'its word');
  assert.equal(count(html, /data-media-card-key="download"/g), 10, 'DOWNLOAD on each picture');
  assert.match(html, /class="[^"]*media-card-key[^"]*"[^>]*data-media-card-key="up-next"/, 'the keys carry the 60% class');
  assert.equal(count(html, /data-media-card-menu-key/g), 10, 'one menu key each');
  assert.doesNotMatch(html, /data-media-card-menu=/, 'the menu shut until asked');
  assert.doesNotMatch(html, /data-grown="true"|data-hover-preview/, 'nothing grown or previewing on the server');
  assert.match(html, /data-media-card-press/, 'the picture is a press');
});

test('signed in, DOWNLOAD is the page\'s own download key', () => {
  signedIn = true;
  const html = draw(740);
  assert.match(html, /data-media-card-key="download"><button data-download-key/);
});

test('LOAD MORE while there is more; none at the end', () => {
  assert.match(draw(740), /data-media-window-more="feed"[^>]*>LOAD MORE</);
  feed.moreKey = null;
  assert.doesNotMatch(draw(740), /data-media-window-more/);
});

test('the lines: reading, nothing found, a failed read with TRY AGAIN', () => {
  feed.rows = [];
  feed.empty = true;
  feed.busy = true;
  feed.moreKey = null;
  assert.match(draw(740), /READING THE STREAM\.\.\./);
  feed.busy = false;
  feed.browsing = false;
  feed.shown = { kind: 'search', query: 'zzz', filters: { source: 'all', type: 'all' } };
  assert.match(draw(740), /NOTHING FOUND\. TRY OTHER WORDS\./);
  feed.failed = true;
  feed.moreKey = 'retry';
  const html = draw(740);
  assert.match(html, /COULD NOT SEARCH\./);
  assert.match(html, /data-media-window-more="retry"[^>]*>TRY AGAIN</);
});

// Stage 3: FILTERS beside SEARCH, shut until pressed; the fold drawn (hidden) under the row with the page's five rows.
test('FILTERS: one key, shut, naming its fold; the fold\'s five rows drawn hidden', () => {
  const html = draw(740);
  assert.match(html, /<button[^>]*aria-expanded="false"[^>]*aria-controls="media-window-filters"[^>]*data-media-window-filters-key[^>]*>FILTERS</, 'the key, shut');
  assert.match(html, /<div id="media-window-filters" hidden=""[^>]*data-media-window-filters/, 'the fold, hidden');
  for (const row of ['WHERE FROM', 'WHAT KIND', 'SORT', 'LANGUAGE']) assert.match(html, new RegExp(`data-filter-row="${row}"`), row);
  assert.match(html, /data-filter-row="WHAT KIND"(?:(?!data-filter-row=).)*data-media-window-live/s, 'LIVE is a key in the WHAT KIND row');
  assert.match(html, /role="combobox"[^>]*aria-expanded="false"[^>]*aria-controls="media-window-suggestions"/, 'the box is a combobox, its list shut');
});

test('FILTERS counts what the box has on; the heading says the search in plain words', () => {
  feed.draft = 'cats type:video sort:newest';
  feed.browsing = false;
  feed.shown = { kind: 'search', query: 'cats', filters: { source: 'all', type: 'video', sort: 'newest' } };
  const html = draw(740);
  assert.match(html, /data-media-window-filters-key[^>]*>FILTERS · 2</, 'two on');
  assert.match(html, /data-media-window-type="video"[^>]*aria-pressed="true"|aria-pressed="true"[^>]*data-media-window-type="video"/, 'VIDEO lit');
  assert.match(html, /data-media-window-heading[^>]*>RESULTS FOR &quot;CATS&quot;</, 'the heading names the words, quoted as on the page');
  assert.doesNotMatch(html, /data-did-you-mean/, 'no DID YOU MEAN before the platforms answer');
});

// Stage 5 (coordinator-1206's GO, (a)): WebCatalogueFinds takes the window's grid as `listClass`; the MEDIA page passes none and
// its list keeps the classes it had (the view's own, `viewListClass`).
const { default: WebCatalogueFinds } = require(`${OUT}/components/WebCatalogueFinds.js`);
const { viewListClass } = require(`${OUT}/lib/web/media-view.js`);
const findsOf = (rows) => ({ rows, more: false, loading: false, digging: false, asked: true, answer: { items: rows }, dig: () => undefined });
const found = { ...card(1), id: 'internet_archive:tagged', platform: 'internet_archive', words: [{ word: 'cats' }] };
const drawFinds = (props) => renderToStaticMarkup(React.createElement(WebCatalogueFinds, { finds: findsOf([found]), resultIds: new Set(), renderRow: (item) => React.createElement('li', { key: item.id, 'data-row': item.id }, item.title), ...props }));
const listClassOf = (html) => (html.match(/<ul class="([^"]*)"/) ?? html.match(/<ul>/) ?? [null, null])[1] ?? '';

test("the MEDIA page's catalogue finds: no listClass, the same classes as before (the view's own list)", () => {
  const html = drawFinds({});
  assert.match(html, /data-catalogue-finds="1"/, 'the finds are drawn');
  // A server render reads the page's default view, GRID: its list was `media-grid` before stage 5 and still is.
  assert.equal(listClassOf(html), viewListClass('grid'), "the page's list keeps its view's classes");
  assert.equal(listClassOf(html), 'media-grid', "the page's list: media-grid, as before");
  assert.match(html, /data-row="internet_archive:tagged"/, 'its row is the renderRow given');
});

test("the window's catalogue finds: listClass is the grid's", () => {
  const html = drawFinds({ listClass: 'grid gap-x-3 gap-y-4 grid-cols-3' });
  assert.equal(listClassOf(html), 'grid gap-x-3 gap-y-4 grid-cols-3', "the window's grid classes");
});

test("stage 5: STREAM ART at FILTERS' foot after ALSO:, shut; no live rooms with no search; no TITLE view at rest", () => {
  const html = draw(740);
  assert.match(html, /data-media-window-art-key[^>]*>\[ STREAM ART \]</, 'FILTERS ends with [ STREAM ART ]');
  assert.doesNotMatch(html, /data-media-window-live-rooms/, 'no live rooms on the feed');
  assert.doesNotMatch(html, /data-media-window-title=/, 'no TITLE view');
  assert.doesNotMatch(html, /data-media-window-art[ >=]/, 'no STREAM ART view');
});

console.log(failures === 0 ? 'check-media-window-render: all passed' : `check-media-window-render: ${failures} failed`);
process.exit(failures === 0 ? 0 : 1);
