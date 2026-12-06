/*
 * Scratch check for WATCHING, the MEDIA window's stage 2 (R1205-10, SPEC-media-window.md; Luke, 2026-12-05: "Your room +
 * WATCHING (Recommended)"), run from the root:
 *   npx tsc app/components/MediaWatching.tsx --rootDir app --outDir Temp/media-watching-render --module commonjs --target es2020 --moduleResolution node --jsx react-jsx --skipLibCheck --esModuleInterop --strictNullChecks
 *   node Temp/check-media-watching-render.cjs
 *
 * A server render of app/components/MediaWatching.tsx with your room, its queue, the account and the music bar faked: BACK,
 * PLAYING IN YOUR ROOM and SHOW YOUR ROOM; the title big, who made it, where from and when; DETAILS, ALSO ON (only with other
 * copies, drawn shut), COMMENTS AT the source; UP NEXT IN YOUR ROOM in the order it plays (a YouTube row's own picture, a
 * file's mark), or its empty line; RELATED asked at once and MORE FROM on view, each saying LOOKING... until answered. In a
 * browser: scripts/drive-media-window.cjs step 13.
 */
const assert = require('node:assert/strict');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

const OUT = './media-watching-render';

function stub(path, exports) {
  const resolved = require.resolve(path);
  require.cache[resolved] = { id: resolved, filename: resolved, loaded: true, exports: { __esModule: true, ...exports } };
}

const item = (over = {}) => ({
  id: 'youtube:vid0000001x',
  platform: 'youtube',
  externalId: 'vid0000001x',
  kind: 'video',
  url: 'https://youtu.be/vid0000001x',
  canonicalUrl: 'https://www.youtube.com/watch?v=vid0000001x',
  embedUrl: 'https://www.youtube-nocookie.com/embed/vid0000001x',
  title: 'Big Buck Bunny (Official Trailer)',
  creator: 'BLENDER',
  publishedAt: '2026-11-30T10:00:00Z',
  thumbnailUrl: 'https://i.ytimg.com/vi/vid0000001x/hqdefault.jpg',
  alsoOn: [],
  ...over,
});
const entry = (id, position, link, over = {}) => ({ id, roomId: 'r1', position, inQueue: true, mediaItemId: link === null ? 'm1' : null, link, series: null, addedBy: null, addedAt: '2026-12-05T10:00:00Z', playedAt: null, playIndex: null, ...over });

let room;
let roomId;
stub(`${OUT}/lib/watch/use-watch-room.js`, { useWatchRoom: (id) => ({ read: id === null ? undefined : room, error: null }) });
stub(`${OUT}/lib/watch/own-room-client.js`, { ownRoomState: () => ({ roomId }), subscribeToOwnRoom: () => () => undefined });
stub(`${OUT}/lib/watch/main-room-play.js`, { showMainRoom: () => true });
stub(`${OUT}/components/QueueHalf.js`, { useQueueHalf: () => ({ words: '+ QUEUE', press: () => undefined, explain: { what: 'Adds this to your queue.' } }) });
stub(`${OUT}/components/AuthProvider.js`, { useAuth: () => ({ user: null, status: 'signed-out' }) });
stub(`${OUT}/components/MusicPlayerProvider.js`, { useMusicPlayer: () => ({ track: undefined, playing: false, toggle: () => undefined }) });
stub(`${OUT}/components/WebDownloadKey.js`, { default: () => React.createElement('button', { 'data-download-key': '' }, '[ DOWNLOAD ]') });
stub('next/navigation', { usePathname: () => '/forum', useRouter: () => ({ push: () => undefined, replace: () => undefined }), useSearchParams: () => new URLSearchParams('') });

const MediaWatching = require(`${OUT}/components/MediaWatching.js`).default;

let failures = 0;
function test(name, run) {
  roomId = 'r1';
  room = { room: { id: 'r1' }, queue: [], messages: [], crowns: [] };
  try {
    run();
    console.log(`  ok  ${name}`);
  } catch (error) {
    failures += 1;
    console.log(`  FAIL ${name}\n       ${error.message.split('\n')[0]}`);
  }
}

const draw = (watched = { item: item() }, columns = 3) =>
  renderToStaticMarkup(React.createElement(MediaWatching, { watched, columns, extraHosts: {}, canGrow: true, onBack: () => undefined, onWatch: () => undefined }));
const count = (html, pattern) => (html.match(pattern) ?? []).length;

test('the strip: BACK, PLAYING IN YOUR ROOM, SHOW YOUR ROOM; Esc kept by the page', () => {
  const html = draw();
  assert.match(html, /data-media-watching="youtube:vid0000001x"[^>]*data-keeps-escape/);
  assert.match(html, /data-media-watching-back[^>]*>← BACK</);
  assert.match(html, /PLAYING IN YOUR ROOM/);
  assert.match(html, /data-media-watching-key="show-room"[^>]*>SHOW YOUR ROOM</);
});

test('no room yet: no SHOW YOUR ROOM, UP NEXT empty', () => {
  roomId = null;
  const html = draw();
  assert.doesNotMatch(html, /show-room/);
  assert.match(html, /NOTHING QUEUED\. UP NEXT ON A CARD ADDS IT HERE\./);
});

test('the title big, who made it, where from, when; its picture', () => {
  const html = draw();
  assert.match(html, /<h2[^>]*data-media-watching-title[^>]*>Big Buck Bunny \(Official Trailer\)<\/h2>/);
  assert.match(html, /BLENDER · YOUTUBE · 2026-11-30/);
  assert.match(html, /<img src="https:\/\/i\.ytimg\.com\/vi\/vid0000001x\/hqdefault\.jpg"/);
});

test('DETAILS and COMMENTS AT the source; ALSO ON only with other copies, drawn shut', () => {
  let html = draw();
  assert.match(html, /data-media-watching-key="details"[^>]*>DETAILS</);
  assert.match(html, /<a href="https:\/\/(www\.youtube\.com\/watch\?v=|youtu\.be\/)vid0000001x"[^>]*target="_blank"[^>]*data-media-watching-key="comments"[^>]*>COMMENTS AT YOUTUBE ↗</);
  assert.doesNotMatch(html, /also-on/);
  html = draw({ item: item({ alsoOn: [item({ id: 'peertube:x', platform: 'peertube', title: 'Copy', alsoOn: [] })] }) });
  assert.match(html, /data-media-watching-key="also-on"[^>]*>ALSO ON ▾</);
  assert.match(html, /<ul id="media-watching-also-youtube-vid0000001x" hidden=""/, 'drawn shut, so opening it moves nothing above');
});

test('UP NEXT IN YOUR ROOM: what waits, in the order it plays, played and additions left out', () => {
  room.queue = [
    entry('e2', 2, { url: 'https://www.youtube.com/watch?v=bbbbbbbbbbb', kind: 'youtube', title: 'SECOND' }),
    entry('e1', 1, { url: 'https://www.youtube.com/watch?v=aaaaaaaaaaa', kind: 'youtube', title: 'FIRST' }),
    entry('e0', 0, { url: 'https://www.youtube.com/watch?v=ccccccccccc', kind: 'youtube', title: 'PLAYED' }, { playedAt: '2026-12-05T10:01:00Z', playIndex: 0 }),
    entry('e3', 3, { url: 'https://example.com/a.mp4', kind: 'file', title: 'SOMEONE ELSE' }, { inQueue: false }),
    entry('e4', 4, null),
  ];
  const html = draw();
  const titles = [...html.matchAll(/data-media-watching-queued[^>]*>([^<]*)</g)].map((m) => m[1]);
  assert.deepEqual(titles, ['FIRST', 'SECOND', 'A FILE FROM FILES']);
  assert.match(html, /i\.ytimg\.com\/vi\/aaaaaaaaaaa\/mqdefault\.jpg/, 'a YouTube row\'s own picture');
  assert.doesNotMatch(html, /NOTHING QUEUED/);
});

test('RELATED asked at once, MORE FROM on view: each says LOOKING... until answered, never NOTHING before asking', () => {
  const html = draw();
  assert.match(html, /data-media-watching-related="RELATED"/);
  assert.match(html, /data-media-watching-related="MORE FROM BLENDER"[\s\S]*>SHOW</);
  assert.equal(count(html, /LOOKING\.\.\./g), 1, 'RELATED is looking; MORE FROM waits for its SHOW');
  assert.doesNotMatch(html, /NOTHING MORE HERE/);
});

test('no words in the title and no maker: no related rows at all', () => {
  const html = draw({ item: item({ title: '「 」', creator: '' }) });
  assert.doesNotMatch(html, /data-media-watching-related/);
});

console.log(failures === 0 ? 'media watching render: all checks passed' : `${failures} failed`);
process.exit(failures === 0 ? 0 : 1);
