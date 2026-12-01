/*
 * Scratch check for the phone's MY MUSIC screen (SPEC-android-app.md, step 5, card R1130-71), run from the root:
 *   npx tsc app/components/phone/music/PhoneMusic.tsx app/components/phone/MiniPlayer.tsx app/m/queue/route.ts app/components/phone/PhoneScreen.tsx --rootDir app --outDir Temp/phone-music-render --module commonjs --target es2020 --moduleResolution node --jsx react-jsx --skipLibCheck --esModuleInterop --strictNullChecks
 *   node Temp/check-phone-music-render.cjs
 *
 * A server render of the real screen with the player, the library, the own room, the catalogue and the router faked:
 * no network, no database. It tests what they draw: the seven tabs in order with the address's one marked, NOW PLAYING
 * with nothing on and with a song (title, clock, keys, the heart only for a song that can be kept, UP NEXT's count), the
 * QUEUE in the room's order with a handle and ▲ ▼ × on each row a crown may move (the ends disabled), the visitor's note,
 * FILES AUDIO's songs with PLAY and QUEUE, the desktop insides drawn for their tabs, /m/queue opening the QUEUE tab, the
 * mini-player's NEXT while only the queue has something next, and every key carrying its words for EXPLAIN. (The drag
 * itself, playing and reordering in a browser: scripts/drive-phone-music.cjs.)
 */
const assert = require('node:assert/strict');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

const el = React.createElement;
const OUT = './phone-music-render';

function stub(path, exports) {
  const resolved = require.resolve(path);
  require.cache[resolved] = { id: resolved, filename: resolved, loaded: true, exports: { __esModule: true, ...exports } };
}

/* --- the fakes ------------------------------------------------------------------------------------- */
const noop = () => undefined;
let address = '';
let auth = { status: 'signed-in', user: { id: 'user-a', displayName: 'TEST ACCOUNT A' } };
const song = { id: 'theme', title: 'DEBASER THEME', credit: 'LUKE', kind: 'THEME', src: '/audio/theme.mp3', length: '3:12', tags: [] };
const other = { id: 'cue', title: 'A CUE', credit: 'LUKE', kind: 'CUE', src: '/audio/cue.mp3', length: '1:00', tags: [] };
const basePlayer = { track: undefined, playing: false, loading: false, error: null, elapsed: 0, duration: NaN, loop: false, queue: [song, other], shelfSize: 2, index: 0, upNext: [], heardFrom: null, room: null, toggle: noop, next: noop, previous: noop, seek: noop, setLoop: noop, play: noop };
let player = { ...basePlayer };
let library = { likedIds: new Set(), canWrite: true, toggleLike: async () => ({ liked: true }) };
let own = { session: null, roomId: 'own-room', hostId: 'user-a', visitor: false, waiting: false };
let roomRead = null;
let catalogueItems = [];

const at = '2026-12-01T00:00:00.000Z';
const entry = (id, position, title, more = {}) => ({ id, roomId: 'own-room', position, inQueue: true, mediaItemId: null, link: { kind: 'audio', url: `https://example.org/${id}.mp3`, title }, series: null, addedBy: 'user-a', addedAt: at, playedAt: null, playIndex: null, ...more });
const room = (queue, more = {}) => ({
  room: { id: 'own-room', originalHostId: 'user-a', originalHostLabel: 'A', hostId: 'user-a', forumThreadId: null, currentEntryId: null, positionSeconds: 0, isPlaying: false, startedAt: at, updatedAt: at, endedAt: null, origin: 'music', ...more },
  queue,
  messages: [],
  crowns: [{ roomId: 'own-room', userId: 'user-a', givenBy: 'user-a', givenAt: at }],
});

stub(`${OUT}/components/AuthProvider.js`, { default: ({ children }) => children, useAuth: () => auth, useOptionalAuth: () => auth });
stub(`${OUT}/components/MusicPlayerProvider.js`, { default: ({ children }) => children, useMusicPlayer: () => player });
stub(`${OUT}/components/MusicLibraryProvider.js`, { default: ({ children }) => children, useMusicLibrary: () => library });
// The desktop windows' insides have their own checks: here only that each tab draws its own.
stub(`${OUT}/components/HistoryWindow.js`, { HistoryLog: () => el('div', { 'data-desktop-inside': 'history' }) });
stub(`${OUT}/components/PersonalLibrary.js`, { default: () => el('div', { 'data-desktop-inside': 'library' }) });
stub(`${OUT}/components/QueuePlaylists.js`, { default: () => el('div', { 'data-desktop-inside': 'playlists' }) });
stub(`${OUT}/components/RadioLoops.js`, { default: () => el('div', { 'data-desktop-inside': 'radio' }) });
stub(`${OUT}/lib/watch/own-room-client.js`, { ownRoomState: () => own, subscribeToOwnRoom: () => noop });
stub(`${OUT}/lib/watch/use-watch-room.js`, { useWatchRoom: (id) => ({ read: id === null ? undefined : roomRead, error: null }), applyLocalChange: noop });
stub(`${OUT}/lib/watch/repository.js`, { repositoryFor: () => ({ reorderQueue: async () => undefined, removeFromQueue: async () => undefined, removeSeries: async () => undefined }) });
stub(`${OUT}/lib/watch/my-queue.js`, { addToMyQueue: async () => ({ as: 'queued', where: 'own', roomId: 'own-room' }) });
stub(`${OUT}/lib/media/catalogue.js`, {
  useCatalogue: () => ({ items: catalogueItems, entries: [], answered: true, loading: false, bytesUsed: 0, reload: noop }),
  catalogueTrack: (item) => ({ id: item.path, title: item.title, credit: item.credit, kind: 'FROM THE CATALOGUE', src: item.src, length: item.length, tags: [] }),
});
let redirected = null;
stub('next/navigation', {
  useSearchParams: () => new URLSearchParams(address),
  usePathname: () => '/m/music',
  useRouter: () => ({ back: noop, push: noop, replace: noop }),
  redirect: (to) => {
    redirected = to;
  },
});
stub('next/server', {
  NextResponse: class {
    constructor(body, init) {
      this.status = init.status;
      this.location = init.headers.Location;
    }
  },
});
stub('next/link', { default: ({ href, children, ...rest }) => el('a', { href, ...rest }, children) });

const PhoneScreen = require('./phone-music-render/components/phone/PhoneScreen.js').default;
const PhoneMusic = require('./phone-music-render/components/phone/music/PhoneMusic.js').default;
const MiniPlayer = require('./phone-music-render/components/phone/MiniPlayer.js').default;
const { GET: queueForward } = require('./phone-music-render/m/queue/route.js');
const { parseMusicTab, musicTabAddress } = require('./phone-music-render/lib/phone/music/tabs.js');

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
function unexplainedKeys(html) {
  const keys = [...html.matchAll(/<(button|a|input)\b[^>]*>/g)].map((m) => m[0]).filter((tag) => tag.startsWith('<button') || tag.startsWith('<input') || /class="[^"]*phone-(key|way-out-link)/.test(tag));
  return keys.filter((tag) => !/data-explain="[^"]{12,}"/.test(tag));
}
const screen = () => renderToStaticMarkup(el(PhoneScreen, { title: 'MY MUSIC' }, el(PhoneMusic)));
const reset = () => {
  address = '';
  auth = { status: 'signed-in', user: { id: 'user-a', displayName: 'TEST ACCOUNT A' } };
  player = { ...basePlayer };
  library = { likedIds: new Set(), canWrite: true, toggleLike: async () => ({ liked: true }) };
  own = { session: null, roomId: 'own-room', hostId: 'user-a', visitor: false, waiting: false };
  roomRead = null;
  catalogueItems = [];
};

/* --- the tabs -------------------------------------------------------------------------------------- */
test('tabs: the address word picks the tab, anything else is NOW PLAYING; NOW PLAYING is the bare address', () => {
  assert.equal(parseMusicTab('queue'), 'queue');
  assert.equal(parseMusicTab(' QUEUE '), 'queue');
  assert.equal(parseMusicTab('nonsense'), 'now');
  assert.equal(parseMusicTab(null), 'now');
  assert.equal(musicTabAddress('now'), '/m/music');
  assert.equal(musicTabAddress('files'), '/m/music?tab=files');
});

test('screen: one title line, the seven tabs in order, NOW PLAYING marked with nothing asked', () => {
  reset();
  const html = screen();
  assert.equal(count(html, 'class="phone-title-line"'), 1);
  assert.match(html, /<h1 class="phone-title">MY MUSIC<\/h1>/);
  const tabs = [...html.matchAll(/role="tab" class="phone-key phone-chip" aria-selected="(true|false)"[^>]*>([^<]*)</g)].map((m) => [m[2], m[1]]);
  assert.deepEqual(tabs.map((t) => t[0]), ['NOW PLAYING', 'QUEUE', 'PLAYLISTS', 'RADI-OH', 'HISTORY', 'MY MUSIC', 'FILES AUDIO']);
  assert.deepEqual(tabs.filter((t) => t[1] === 'true').map((t) => t[0]), ['NOW PLAYING']);
  assert.match(html, /data-music-body="now"/);
  assert.deepEqual(unexplainedKeys(html), []);
});

test('screen: ?tab=history marks HISTORY and draws the desktop log inside, and only it', () => {
  reset();
  for (const [word, inside] of [['history', 'history'], ['lists', 'playlists'], ['radio', 'radio'], ['mine', 'library']]) {
    address = `tab=${word}`;
    const html = screen();
    assert.match(html, new RegExp(`aria-selected="true" data-music-tab="${word}"`), word);
    assert.equal(count(html, 'data-desktop-inside='), 1, `${word}: one inside`);
    assert.match(html, new RegExp(`data-desktop-inside="${inside}"`), word);
  }
});

/* --- NOW PLAYING ----------------------------------------------------------------------------------- */
test('NOW PLAYING: nothing on says so, with ways to start (the site\'s songs, music on MEDIA)', () => {
  reset();
  const html = screen();
  assert.match(html, /data-now-playing="none"/);
  assert.match(html, /NOTHING IS PLAYING\./);
  assert.match(html, /THE SITE&#x27;S SONGS/);
  assert.match(html, /href="\/m\/media\?type=audio"/);
  assert.deepEqual(unexplainedKeys(html), []);
});

test('NOW PLAYING: a song shows its title, credit, clock and keys; the heart for a song the shelf holds; UP NEXT counts', () => {
  reset();
  player = { ...basePlayer, track: song, playing: true, elapsed: 65, duration: 192, upNext: [other, song] };
  const html = screen();
  assert.match(html, /data-now-playing="playing"/);
  assert.match(html, /<h2 class="phone-now-title" data-now-title="true">DEBASER THEME<\/h2>/);
  assert.match(html, /<p class="phone-now-credit">LUKE<\/p>/);
  assert.match(html, /data-now-clock="true">1:05 \/ 3:12</);
  assert.match(html, /<input type="range"[^>]*max="192"[^>]*value="65"/);
  assert.match(html, /data-now-toggle="true"[^>]*>PAUSE</);
  assert.match(html, /aria-label="Like DEBASER THEME"/);
  assert.match(html, /data-now-up-next="true"[^>]*>UP NEXT: 2</);
  assert.deepEqual(unexplainedKeys(html), []);
});

test('NOW PLAYING: signed out (canWrite false) no heart; length unknown, the bar waits and the clock shows the list length', () => {
  reset();
  library = { ...library, canWrite: false };
  player = { ...basePlayer, track: song, playing: false, elapsed: 0, duration: NaN };
  const html = screen();
  assert.doesNotMatch(html, /Like DEBASER THEME/);
  assert.match(html, /<input type="range"[^>]*disabled=""/);
  assert.match(html, /data-now-clock="true">0:00 \/ 3:12</);
  assert.match(html, /data-now-toggle="true"[^>]*>PLAY</);
});

/* --- QUEUE ----------------------------------------------------------------------------------------- */
test('QUEUE: the rows in the room\'s order (by position), each with a handle and ▲ ▼ ×; the first ▲ and the last ▼ disabled', () => {
  reset();
  address = 'tab=queue';
  roomRead = room([entry('b', 2, 'SECOND'), entry('a', 1, 'FIRST'), entry('c', 3, 'THIRD')]);
  const html = screen();
  const titles = [...html.matchAll(/class="phone-queue-title" title="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(titles, ['♪ FIRST', '♪ SECOND', '♪ THIRD']);
  assert.equal(count(html, 'data-queue-handle="true"'), 3);
  assert.match(html, /disabled="" aria-label="Move ♪ FIRST up"/);
  assert.doesNotMatch(html, /disabled="" aria-label="Move ♪ SECOND up"/);
  assert.match(html, /disabled="" aria-label="Move ♪ THIRD down"/);
  assert.equal(count(html, 'aria-label="Take '), 3);
  assert.match(html, /data-own-room="account"/);
  assert.deepEqual(unexplainedKeys(html), []);
});

test('QUEUE: what plays now heads it, played rows are not in it, and nothing queued says so', () => {
  reset();
  address = 'tab=queue';
  roomRead = room([entry('p', 1, 'PLAYED', { playedAt: at }), entry('n', 2, 'ON NOW', { playedAt: at })], { currentEntryId: 'n' });
  const html = screen();
  assert.match(html, /data-queue-now="true">NOW: ♪ ON NOW</);
  assert.match(html, /NOTHING QUEUED\./);
  assert.doesNotMatch(html, /phone-queue-title/);
});

test('QUEUE: without a crown (somebody else\'s room) the rows show with no handle and no keys', () => {
  reset();
  address = 'tab=queue';
  roomRead = { ...room([entry('a', 1, 'FIRST')]), crowns: [] };
  const html = screen();
  assert.match(html, /♪ FIRST/);
  assert.doesNotMatch(html, /data-queue-handle/);
  assert.doesNotMatch(html, /aria-label="Move/);
});

test('QUEUE: signed out, the browser\'s own queue says so with LOG IN to the phone\'s account screen', () => {
  reset();
  address = 'tab=queue';
  auth = { status: 'anonymous', user: null };
  own = { ...own, visitor: true, hostId: 'browser-1' };
  roomRead = { ...room([entry('a', 1, 'FIRST')]), crowns: [{ roomId: 'own-room', userId: 'browser-1', givenBy: 'browser-1', givenAt: at }] };
  roomRead.room.hostId = 'browser-1';
  const html = screen();
  assert.match(html, /data-own-room="browser"/);
  assert.match(html, /KEPT IN THIS BROWSER ONLY\./);
  assert.match(html, /<a href="\/m\/account" class="phone-way-out-link"/);
  assert.equal(count(html, 'data-queue-handle="true"'), 1, 'still arranged by its own host');
});

test('QUEUE: no room yet reads, never a blank', () => {
  reset();
  address = 'tab=queue';
  own = { ...own, roomId: null };
  assert.match(screen(), /READING YOUR QUEUE\.\.\./);
});

test('/m/queue opens MY MUSIC on the QUEUE tab', () => {
  const answer = queueForward();
  assert.equal(answer.status, 307);
  // The path alone, never an address built from the request's (the tunnel asks the server at localhost).
  assert.equal(answer.location, '/m/music?tab=queue');
});

/* --- FILES AUDIO ----------------------------------------------------------------------------------- */
test('FILES AUDIO: the site\'s songs only (no pictures or videos), each with PLAY and QUEUE, the one playing marked', () => {
  reset();
  address = 'tab=files';
  const item = (id, kind, title) => ({ id, kind, title, credit: 'LUKE', src: `/files/${id}`, path: id, length: '2:00', tags: [], bucket: '' });
  catalogueItems = [item('s1', 'audio', 'SONG ONE'), item('p1', 'image', 'A PICTURE'), item('s2', 'audio', 'SONG TWO'), item('v1', 'video', 'A VIDEO')];
  player = { ...basePlayer, track: { ...song, src: '/files/s2' }, playing: true };
  const html = screen();
  const rows = [...html.matchAll(/data-files-song="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(rows, ['s1', 's2']);
  assert.match(html, /2 SONGS ON DEBASER\.SITE\./);
  assert.match(html, /data-files-song="s2" data-playing=""/);
  assert.match(html, /aria-label="Pause SONG TWO"/);
  assert.match(html, /aria-label="Play SONG ONE"/);
  assert.equal(count(html, 'data-files-queue="true"'), 2);
  assert.doesNotMatch(html, />MORE</);
  assert.deepEqual(unexplainedKeys(html), []);
});

test('FILES AUDIO: past thirty songs, MORE', () => {
  reset();
  address = 'tab=files';
  catalogueItems = Array.from({ length: 31 }, (_, i) => ({ id: `s${i}`, kind: 'audio', title: `SONG ${i}`, credit: 'LUKE', src: `/files/s${i}`, path: `s${i}`, length: '', tags: [], bucket: '' }));
  const html = screen();
  assert.equal(count(html, 'data-files-song='), 30);
  assert.match(html, />MORE</);
});

/* --- the mini-player ------------------------------------------------------------------------------- */
test('mini-player: its title leads to MY MUSIC; NEXT works while the queue has something next even at the shelf\'s end', () => {
  reset();
  player = { ...basePlayer, track: other, index: 1, upNext: [song] };
  let html = renderToStaticMarkup(el(MiniPlayer));
  assert.match(html, /<a href="\/m\/music" class="phone-mini-title"/);
  assert.doesNotMatch(html, /aria-label="Next"[^>]*disabled/);
  player = { ...basePlayer, track: other, index: 1, upNext: [] };
  html = renderToStaticMarkup(el(MiniPlayer));
  assert.match(html, /aria-label="Next"[^>]*disabled=""/);
});

console.log(failures === 0 ? '\nphone music render: all passed' : `\nphone music render: ${failures} failed`);
process.exit(failures === 0 ? 0 : 1);
