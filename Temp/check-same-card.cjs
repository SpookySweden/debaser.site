/*
 * MEDIA's own card in other places (Luke, 2026-12-16 to 18: "Same card (Recommended)"; "In the ... menu (Recommended)"), drawn on the
 * server from the real components:
 *   npx tsc app/components/TagStationParts.tsx app/components/media-card/MediaCard.tsx app/lib/tag-station/mock-tag-repository.ts app/lib/tag-station/graph.ts --rootDir app --outDir Temp/same-card-out --module commonjs --target es2020 --moduleResolution node --jsx react-jsx --skipLibCheck --esModuleInterop --strictNullChecks
 *   node Temp/check-same-card.cjs
 *
 * 1. Whatever view the reader keeps for MEDIA, an item in Tag Station and the same item in MEDIA's GRID are one card: the same frame, picture box and words line, letter for letter.
 * 2. What differs is the keys: the station's title is "Go to ...", its corner FIND IN MEDIA for an item only seen and nothing for a saved
 *    one, and no + QUEUE; MEDIA's title is plain words and its corner + QUEUE.
 * 3. MEDIA's card never carries anything of a host's, in any view.
 * 4. A hostile item draws no markup and no address of its own, on the card or behind its dots.
 * The behaviour (presses, the dots, the keyboard, pictures landing) is scripts/drive-same-card.cjs.
 */
const assert = require('node:assert/strict');
const path = require('node:path');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

const OUT = path.join(__dirname, 'same-card-out');
const el = React.createElement;
function stub(file, exports) {
  const resolved = require.resolve(file);
  require.cache[resolved] = { id: resolved, filename: resolved, loaded: true, exports: { __esModule: true, ...exports } };
}
stub('next/navigation', { useRouter: () => ({ push() {}, replace() {} }), useSearchParams: () => new URLSearchParams(), usePathname: () => '/discover' });
const alone = ({ children }) => children;
stub(path.join(OUT, 'components/AuthProvider.js'), { useAuth: () => ({ status: 'signed-in', user: { id: 'reader' } }) });
stub(path.join(OUT, 'components/ForumProvider.js'), { useForum: () => ({ threads: [] }), default: alone });
stub(path.join(OUT, 'components/CommsProvider.js'), { useComms: () => ({ accounts: [] }), default: alone });
stub(path.join(OUT, 'components/MusicPlayerProvider.js'), { useMusicPlayer: () => ({ track: null, playing: false, toggle() {}, playList() {}, queue: [] }), default: alone });

// The reader's own MEDIA view, CATALOGUE for most of this check: the station must not follow it.
const views = require(path.join(OUT, 'lib/web/media-view.js'));
let kept = 'dense';
views.useMediaView = () => kept;

// BROWSER on the reader's bar, so SEE is drawn for an address that may be seen.
const BAR = { on: { browser: true }, colours: {} };
stub(path.join(OUT, 'lib/ui/modules-slot.js'), { modulesState: () => BAR, serverModules: () => BAR, subscribeToModules: () => () => {} });

// What the station hands MEDIA's card, kept as it passes, so that the same card can be drawn with its dots open (no press can be made here).
const card = require(path.join(OUT, 'components/media-card/MediaCard.js'));
const WebRow = card.WebRow;
let handed = null;
stub(path.join(OUT, 'components/media-card/MediaCard.js'), { ...card, WebRow: (props) => ((handed = props), el(WebRow, props)) });
const { CardMore } = require(path.join(OUT, 'components/media-card/card-sections.js'));
const { useMediaRow } = require(path.join(OUT, 'components/media-card/use-media-row.js'));

const { ItemCards } = require(path.join(OUT, 'components/TagStationParts.js'));
const { MOCK_STATION_ROWS } = require(path.join(OUT, 'lib/tag-station/mock-tag-repository.js'));
const { buildStationGraph } = require(path.join(OUT, 'lib/tag-station/graph.js'));

const items = buildStationGraph(MOCK_STATION_ROWS).items;
assert.ok(items.length >= 30, 'the mock station has items to draw');
const station = (item, note) => renderToStaticMarkup(el(ItemCards, { items: [{ item, note }], extraHosts: {}, onPick() {} }));
const media = (item, view = 'grid') => {
  kept = view;
  const html = renderToStaticMarkup(el(WebRow, { item: { ...item, alsoOn: [] }, extraHosts: {}, found: false }));
  kept = 'dense';
  return html;
};
const part = (html, from, to) => {
  const start = html.indexOf(from);
  assert.notEqual(start, -1, `${from} is drawn`);
  return html.slice(start, html.indexOf(to, start) + to.length);
};
/** The dots' area of the station's card for this item, open. */
function menu(item) {
  station(item);
  const { item: row, extraHosts, host, view } = handed;
  const Open = () => el(CardMore, { m: { ...useMediaRow(row, extraHosts, false, undefined, view), host, moreOpen: true } });
  return renderToStaticMarkup(el(Open));
}
/** The picture's box and what is in it, without the presses over it. */
const picture = (html) => part(html, '<span data-card-thumb', '</span></span>').replace(/<(button|a) .*?<\/\1>/g, '');

// 1 and 2.
for (const item of items) {
  const here = station(item);
  const there = media(item);
  assert.equal(part(here, '<li', '>'), part(there, '<li', '>'), `${item.title}: one frame`);
  assert.equal(picture(here), picture(there), `${item.title}: one picture box`);
  assert.equal(part(here, '<p class="flex min-w-0 items-center', '</p>'), part(there, '<p class="flex min-w-0 items-center', '</p>'), `${item.title}: one words line`);
  assert.ok(here.includes('class="media-grid"') && here.includes('data-media-density="dense"'), 'in the uniform grid');
  assert.match(here, /<button type="button" aria-label="Go to [^"]+"[^>]*data-card-press/, 'the title is the station\'s main key');
  assert.ok(!there.includes('data-card-press'), 'and plain words in MEDIA');
  assert.ok(here.includes('data-card-dots') && there.includes('data-card-dots'), 'the dots are on both');
  assert.ok(!/aria-label="(Queue|Play)/.test(here), 'no + QUEUE in the station');
  assert.ok(!here.includes('FIND IN MEDIA'), 'a saved item needs no finding');
}
const find = station({ ...items[0], title: 'ONLY & SEEN', seenOnly: true, url: '', thumbnailUrl: undefined });
assert.ok(find.includes('href="/media?q=ONLY%20%26%20SEEN"') && find.includes('aria-label="Find &quot;ONLY &amp; SEEN&quot; in MEDIA"'), 'an item only seen can be found in MEDIA');
assert.ok(station(items[0], 'ADDS dub').includes('data-card-note="true">ADDS dub</p>'), 'why it is here, where there is a why');
assert.ok(!station(items[0]).includes('data-card-note'), 'and no empty line where there is none');

// 3.
for (const view of ['grid', 'list', 'large', 'editorial', 'dense']) {
  const html = items.map((item) => media(item, view)).join('');
  assert.ok(html.includes(`data-view="${view}"`), `${view} is drawn`);
  assert.ok(!/data-card-press|data-card-note|data-card-corner|GO TO|Go to /.test(html), `${view}: nothing of a host's in MEDIA`);
}
assert.ok(items.some((item) => /data-queue-hover="true"/.test(media(item))), 'MEDIA keeps + QUEUE on the picture');

// 4. The dots hold OPEN and SEE for a good address, and neither for a bad one.
const good = menu(items.find((item) => item.platform === 'youtube' && !item.seenOnly && item.url !== ''));
assert.ok(good.includes('data-row-more') && good.includes('[ OPEN ↗ ]') && good.includes('data-see-key'), 'a good address has OPEN and SEE behind the dots');
const bad = menu({ ...items[0], url: 'javascript:alert(1)' });
assert.ok(bad.includes('data-row-more') && bad.includes('Text size S'), 'the dots are open');
assert.ok(!bad.includes('[ OPEN ↗ ]') && !bad.includes('data-see-key') && !bad.includes('javascript:'), 'a bad address has neither OPEN nor SEE behind the dots');

const hostile = station({ ...items[0], id: 'peertube:x', platform: 'peertube', title: '<img src=x onerror=alert(1)>', creator: '<script>bad()</script>', url: 'javascript:alert(1)', thumbnailUrl: 'https://evil.example/t.png', embedUrl: 'https://evil.example/f', words: [] }, '<b>note</b>');
assert.ok(!hostile.includes('<img src=x') && !hostile.includes('<script>') && !hostile.includes('<b>note'), 'text is only ever text');
assert.ok(!hostile.includes('evil.example') && !hostile.includes('javascript:'), 'a bad address draws nothing on the shut card');

// 5. A YouTube card dated exactly "12 months ago" (360 days, as youtube-innertube.ts dates it) says 12 mo, on MEDIA's own card.
const yearOld = { ...items.find((item) => item.platform === 'youtube'), publishedAt: new Date(Date.now() - 360 * 86_400_000).toISOString() };
assert.match(media(yearOld), />12 mo<\/time>/, 'MEDIA\'s card: 12 months ago reads 12 mo');

console.log(`check-same-card: all passed (${items.length} items, station beside MEDIA)`);
