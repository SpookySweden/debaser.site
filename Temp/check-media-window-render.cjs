/*
 * Scratch check for THE MEDIA window (R1202-12 THE DOCK step 5), run from the root:
 *   npx tsc app/components/MediaWindow.tsx --rootDir app --outDir Temp/media-window-render --module commonjs --target es2020 --moduleResolution node --jsx react-jsx --skipLibCheck --esModuleInterop --strictNullChecks
 *   node Temp/check-media-window-render.cjs
 *
 * A server render of app/components/MediaWindow.tsx with the music bar, the floating player and the playlists faked: shut,
 * it draws nothing; small shows what is playing, your playlists and a search line that searches MEDIA on its page, with no
 * finds; wider adds the newest finds with pictures, each onto its own page; big searches the stream in place and shows
 * every find, the live rooms and MORE. Pressing, resizing and OPEN IN OS in a browser: scripts/drive-dock.cjs step 13.
 */
const assert = require('node:assert/strict');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

const OUT = './media-window-render';

function stub(path, exports) {
  const resolved = require.resolve(path);
  require.cache[resolved] = { id: resolved, filename: resolved, loaded: true, exports: { __esModule: true, ...exports } };
}

let track = { id: 't1', title: 'SONG ONE', credit: 'ANNA', kind: 'file', src: '', length: '', tags: [] };
let floating = { entry: null, asked: false, floating: false };
stub(`${OUT}/components/MusicPlayerProvider.js`, { useMusicPlayer: () => ({ track, playing: true, toggle: () => undefined }) });
stub(`${OUT}/lib/ui/floating-player.js`, { floatingState: () => floating, subscribeToFloating: () => () => undefined });
stub(`${OUT}/components/QueuePlaylists.js`, { default: () => React.createElement('ul', { 'data-queue-playlists': 'yours' }) });
stub(`${OUT}/components/WebLiveRooms.js`, { default: () => React.createElement('section', { 'data-live-rooms': '' }) });
stub(`${OUT}/components/DockWindow.js`, { default: ({ children }) => React.createElement('aside', { 'data-dock-window': 'media-window' }, children) });
stub('next/link', { default: ({ href, children, ...rest }) => React.createElement('a', { href, ...rest }, children) });
stub('next/navigation', { usePathname: () => '/forum', useRouter: () => ({ push: () => undefined, replace: () => undefined }), useSearchParams: () => new URLSearchParams('') });

const MediaWindowModule = require('./media-window-render/components/MediaWindow.js');
const MediaWindow = MediaWindowModule.default;
const { MediaWindowBody } = MediaWindowModule;
const { MEDIA_TIER_WIDER, MEDIA_TIER_BIG, MEDIA_FINDS_WIDER } = require(`${OUT}/lib/web/media-window.js`);

// Ten finds from YouTube (on MEDIA's allow-list: a video's page is youtu.be/<id>), the odd ones with no picture.
const find = (i) => ({
  id: `youtube:v${i}`,
  platform: 'youtube',
  externalId: `v${i}`,
  kind: 'video',
  url: `https://youtu.be/vid000000${i}x`,
  canonicalUrl: `https://www.youtube.com/watch?v=vid000000${i}x`,
  title: `FIND ${i}`,
  creator: 'BLENDER',
  thumbnailUrl: i % 2 === 0 ? `https://i.ytimg.com/vi/vid000000${i}x/hqdefault.jpg` : undefined,
  alsoOn: [],
});
const finds = Array.from({ length: 10 }, (_, i) => find(i));

let failures = 0;
function test(name, run) {
  try {
    run();
    console.log(`  ok  ${name}`);
  } catch (error) {
    failures += 1;
    console.log(`  FAIL ${name}\n       ${error.message.split('\n')[0]}`);
  }
}

const draw = (width) => renderToStaticMarkup(React.createElement(MediaWindowBody, { width, finds }));
const count = (html, pattern) => (html.match(pattern) ?? []).length;

test('shut on the server: draws nothing', () => {
  assert.equal(renderToStaticMarkup(React.createElement(MediaWindow)), '');
});

test('small: what is playing, your playlists, a search line for MEDIA; no finds', () => {
  const html = draw(0);
  assert.match(html, /data-media-window-tier="small"/);
  assert.match(html, /data-media-window-playing="bar"[\s\S]*SONG ONE[\s\S]*ANNA/, 'the music bar\'s song and who it is by');
  assert.match(html, /aria-label="Pause"/, 'a key that pauses it');
  assert.match(html, /data-media-window-playlists[^>]*><ul data-queue-playlists="yours"/, 'your playlists, the queue window\'s tab');
  assert.match(html, /data-media-window-search[\s\S]*placeholder="SEARCH MEDIA"/, 'a search line for the MEDIA page');
  assert.doesNotMatch(html, /data-media-window-finds|data-media-window-find=/, 'no finds yet');
  assert.match(html, /<a href="\/media"[^>]*data-media-window-open-in-os/, 'OPEN IN OS at every size');
});

test('wider: the newest finds with pictures, each onto its own page', () => {
  const html = draw(MEDIA_TIER_WIDER);
  assert.match(html, /data-media-window-tier="wider"/);
  assert.match(html, /data-media-window-part="NEWEST FINDS"/);
  const shown = count(html, /data-media-window-find=/g);
  assert.equal(shown, Math.min(MEDIA_FINDS_WIDER, 5), 'only the finds with a picture, a strip of them');
  assert.equal(count(html, /<img src="https:\/\/i\.ytimg\.com\//g), shown, 'every one with its picture');
  assert.match(html, /<a href="https:\/\/youtu\.be\/vid0000000x" target="_blank" rel="noopener noreferrer"/, 'onto its own page, in a new tab');
  assert.doesNotMatch(html, /data-live-rooms|data-media-window-more/, 'no live rooms or MORE until big');
  assert.match(html, /placeholder="SEARCH MEDIA"/, 'the search still goes to the page');
});

test('big: the stream searched in place, every find, the live rooms', () => {
  const html = draw(MEDIA_TIER_BIG);
  assert.match(html, /data-media-window-tier="big"/);
  assert.match(html, /placeholder="SEARCH THE STREAM"/, 'its search runs in the window');
  assert.equal(count(html, /data-media-window-find=/g), 10, 'every find, pictures or not');
  assert.match(html, /data-live-rooms/, 'the live rooms');
});

test('a video in the floating player is what is playing, before the bar', () => {
  floating = { entry: { id: 'x', title: 'A FILM', shape: 'video', player: { kind: 'frame' }, home: '/media' }, asked: false, floating: true };
  const html = draw(0);
  assert.match(html, /data-media-window-playing="floating"[\s\S]*VIDEO[\s\S]*A FILM/);
  floating = { entry: null, asked: false, floating: false };
  track = undefined;
  assert.match(draw(0), /data-media-window-playing="nothing"/, 'with nothing on: says so');
});

console.log(failures === 0 ? 'check-media-window-render: all passed' : `check-media-window-render: ${failures} failed`);
process.exit(failures === 0 ? 0 : 1);
