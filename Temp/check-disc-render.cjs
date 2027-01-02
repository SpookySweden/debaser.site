/*
 * Scratch check for THE DISC's components (docs/disc.md), run from the root:
 *   npx tsc app/components/disc/DiscShell.tsx app/components/disc/DiscScreen.tsx app/components/disc/PhoneFrame.tsx app/components/disc/DiscMusic.tsx app/components/disc/DiscPlaying.tsx app/components/disc/DiscRooms.tsx app/components/disc/DiscMyRoom.tsx app/components/disc/DiscPerson.tsx app/components/disc/DiscSettings.tsx app/components/disc/DiscFace.tsx app/components/disc/DiscPage.tsx --rootDir app --outDir Temp/disc-render --module commonjs --target es2020 --moduleResolution node --jsx react-jsx --skipLibCheck --esModuleInterop --strictNullChecks --noCheck
 *   node Temp/check-disc-render.cjs
 *
 * A server render of the real components with the site's stores faked and every screen that is not the disc's own replaced by its name: what the
 * first drawing holds before any script runs (the names as real links, the right place and part for an address, every key with its words), and what
 * the disc's own screens say for each state they are given. How it moves and feels: scripts/drive-disc.cjs. Its laws: check-disc.cjs.
 */
const assert = require('node:assert/strict');
const Module = require('node:module');
const path = require('node:path');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

const el = React.createElement;
const OUT = path.join(__dirname, 'disc-render');
const noop = () => undefined;

let pathname = '/m/disc';
let words = '';
let auth = { status: 'signed-in', user: { id: 'me', displayName: 'TEST ACCOUNT A' } };
let player = {};
let rooms = null;
let own = { session: null, roomId: null, hostId: null, visitor: false, waiting: false };
let forum = { threads: [], ready: true };
let comms = { userId: 'me', threads: [], nameById: new Map(), unreadTotal: 0 };
let alerts = { userId: 'me', items: [], unread: 0 };
const quiet = { track: undefined, playing: false, loading: false, error: null, elapsed: 0, duration: 0, loop: false, upNext: [], queue: [], shelfSize: 0, toggle: noop, next: noop, previous: noop, seek: noop, setLoop: noop };
const song = { id: 'song-1', title: 'A SONG', credit: 'SOMEBODY', src: '/a.mp3', length: '3:00', tags: [] };

/** Everything the disc asks of the rest of the site, by the end of the file's path. */
const FAKES = {
  'components/AuthProvider': { useAuth: () => auth, useOptionalAuth: () => auth },
  'components/MusicPlayerProvider': { useMusicPlayer: () => ({ ...quiet, ...player }) },
  'components/MusicLibraryProvider': { useMusicLibrary: () => ({ likedIds: new Set(), canWrite: true, toggleLike: async () => undefined }) },
  'components/ForumProvider': { useForum: () => forum },
  'components/CommsProvider': { useComms: () => comms },
  'components/NotificationsProvider': { useNotifications: () => alerts },
  'components/CytubeLiveStreams': { useLiveStreams: () => rooms, usePrivateRoomLines: () => [] },
  'lib/watch/own-room-client': { ownRoomState: () => own, subscribeToOwnRoom: () => noop },
  'lib/watch/stream-bar': { showMusicOnBar: noop },
  'lib/phone/go-live': { goLiveOnPhone: () => noop },
  'lib/shell/asleep-worker': { registerAsleepWorker: noop },
  'lib/audio/up-next': { keepableSong: () => song },
  'lib/audio/song-notes': { songOwner: () => null },
  'lib/audio/use-song-note': { useSongNote: () => null },
  'lib/web/web-audio': { parseWebAudioSrc: () => null },
  'lib/web/repository': { getWebRepository: () => ({}) },
  'lib/web/row-addresses': { rowAddresses: () => ({}) },
  'lib/forum/board-query': { isActivityThread: () => false },
  'lib/profile/use-public-profile': { usePublicProfile: (userId) => ({ ready: true, profile: { userId, displayName: `NAME OF ${userId}`, status: 'Out walking.' } }) },
  'lib/door/try-store': { useSketch: () => ({ which: null, me: null }) },
  'lib/profile/visibility': { currentAvatarVersion: () => undefined },
  'lib/profile/avatar-crop': { displayCrop: () => null },
};
/** What is the disc's own, or plain rules it reads, is the real thing. */
const REAL = /[\\/](components[\\/]disc|lib[\\/]disc|lib[\\/]phone|lib[\\/]comms|lib[\\/]docs|lib[\\/]books|lib[\\/]audio[\\/]format)/;

const load = Module._load;
Module._load = function (request, parent, isMain) {
  if (request === 'next/navigation') return { __esModule: true, useSearchParams: () => new URLSearchParams(words), usePathname: () => pathname, useRouter: () => ({ push: noop, replace: noop, back: noop, prefetch: noop }) };
  if (request === 'next/link') return { __esModule: true, default: ({ href, children, ...rest }) => el('a', { href, ...rest }, children) };
  if (request === 'next/dynamic') {
    return { __esModule: true, default: (loader) => { const name = /require\(["'](.+?)["']\)/.exec(String(loader))?.[1] ?? '?'; return (props) => el('div', { 'data-screen': path.basename(name), 'data-given': JSON.stringify(props) }); } };
  }
  const found = request.startsWith('.') && parent !== null && parent !== undefined ? Module._resolveFilename(request, parent, isMain) : null;
  if (found !== null && found.startsWith(OUT)) {
    const key = path.relative(OUT, found).replace(/\\/g, '/').replace(/\.js$/, '');
    if (FAKES[key] !== undefined) return { __esModule: true, ...FAKES[key] };
    if (!REAL.test(found)) {
      const name = path.basename(key);
      return new Proxy({ __esModule: true }, { get: (_, each) => (each === '__esModule' ? true : each === 'then' ? undefined : each === 'default' || /^[A-Z]/.test(String(each)) ? (props) => el('div', { 'data-site': name }, props?.children) : noop) });
    }
  }
  return load.call(this, request, parent, isMain);
};

const DiscShell = require('./disc-render/components/disc/DiscShell.js').default;
const DiscScreen = require('./disc-render/components/disc/DiscScreen.js').default;
const DiscMusic = require('./disc-render/components/disc/DiscMusic.js').default;
const DiscPlaying = require('./disc-render/components/disc/DiscPlaying.js').default;
const DiscRooms = require('./disc-render/components/disc/DiscRooms.js').default;
const DiscMyRoom = require('./disc-render/components/disc/DiscMyRoom.js').default;
const DiscPerson = require('./disc-render/components/disc/DiscPerson.js').default;
const DiscSettings = require('./disc-render/components/disc/DiscSettings.js').default;
const DiscFace = require('./disc-render/components/disc/DiscFace.js').default;
const { default: DiscPage, DiscScreenFrame } = require('./disc-render/components/disc/DiscPage.js');
const PhoneFrame = require('./disc-render/components/disc/PhoneFrame.js').default;
const { SIDE_A, SIDE_B } = require(path.join(OUT, 'lib', 'disc', 'places.js'));

let failures = 0;
function test(name, run) {
  try {
    run();
    console.log(`ok   ${name}`);
  } catch (error) {
    failures += 1;
    console.log(`FAIL ${name}\n     ${String(error.stack ?? error.message).replace(/\s+/g, ' ').slice(0, 700)}`);
  }
}
const html = (component, props = {}) => renderToStaticMarkup(el(component, props));
const shell = (at, search = '') => html(DiscShell, { first: { path: at, search } });
/** Every key and link of a drawing that lacks its words for EXPLAIN. */
const wordless = (drawn) => [...drawn.matchAll(/<(?:a|button)\b[^>]*>/g)].map((each) => each[0]).filter((each) => !/data-explain="[^"]+"/.test(each));

test('the whole record: eight names as links to eight places, the first marked, every key with its words', () => {
  const drawn = shell('/');
  for (const place of SIDE_A) assert.ok(drawn.includes(`href="/m/disc${place.parts[0].at}"`) && drawn.includes(`aria-label="${place.label}: ${place.words}"`), place.label);
  assert.match(drawn, /data-near="deck"/);
  assert.equal((drawn.match(/class="disc-name"/g) ?? []).length, 8);
  assert.match(drawn, /SIDE B/);
  assert.match(drawn, /aria-label="Open MEDIA"/);
  assert.doesNotMatch(drawn, /class="disc-page"/, 'no page on it yet');
  assert.deepEqual(wordless(drawn), []);
  alerts = { ...alerts, unread: 3 };
  assert.match(shell('/'), /data-disc-waiting="alerts"[^>]*>3 ALERTS</);
  assert.doesNotMatch(shell('/'), /data-disc-sign-in/);
  auth = { status: 'anonymous', user: null };
  assert.match(shell('/'), /data-disc-sign-in/);
  auth = { status: 'signed-in', user: { id: 'me', displayName: 'TEST ACCOUNT A' } };
  alerts = { ...alerts, unread: 0 };
});

test("an address of the record's: its place, its part, its screen, and the other parts by name only", () => {
  const drawn = shell('/media', '?type=video');
  assert.match(drawn, /data-near="open"/);
  assert.match(drawn, /aria-current="page"[^>]*>VIDEOS</);
  assert.match(drawn, /data-screen="PhoneMedia"/);
  assert.equal((drawn.match(/data-screen=/g) ?? []).length, 1, 'one screen at a time');
  assert.match(drawn, /class="disc-passing">READING</);
  assert.match(drawn, /aria-label="Home: back to the whole record"/);
  assert.match(shell('/thread/x'), /aria-label="FORUM"/, 'a post is the forum\'s');
});

test('inside every place: its head has a way home and every part; the label of the record is out of reach', () => {
  for (const place of [...SIDE_A, ...SIDE_B]) {
    const [at, search = ''] = place.parts[0].at.split('?');
    const drawn = shell(at, search === '' ? '' : `?${search}`);
    const head = /<header[\s\S]*?<\/header>/.exec(drawn)?.[0] ?? '';
    assert.match(head, /data-disc-home/, place.label);
    assert.doesNotMatch(head, /data-disc-back/, `${place.label}: nothing to go back to yet`);
    const shown = [...head.matchAll(/href="\/m\/disc([^"]*)"[^>]*>([^<]*)</g)].map((each) => `${each[1].replaceAll('&amp;', '&')} ${each[2]}`);
    assert.deepEqual(shown, place.parts.length > 1 ? place.parts.map((part) => `${part.at} ${part.label}`) : [], place.label);
    assert.match(drawn, /class="disc-dome" inert=""/, place.label);
    assert.doesNotMatch(drawn, /class="disc-key/, `${place.label}: no key over the page`);
    assert.deepEqual(wordless(head), []);
  }
  player = { track: song, playing: true };
  assert.match(/<header[\s\S]*?<\/header>/.exec(shell('/forum'))[0], /aria-label="Pause A SONG"/, 'what plays can be paused inside a place');
  player = {};
});

test('a part that is only just there says its name until its screen is drawn', () => {
  assert.match(html(DiscScreenFrame, { path: '/comms', search: '', router: null, first: false, label: 'CHATS' }), />CHATS</);
  assert.doesNotMatch(html(DiscScreenFrame, { path: '/comms', search: '', router: null, first: true, label: 'CHATS' }), />CHATS</, 'the page one came to is there from the start');
});

test('side B from its own address', () => {
  const drawn = shell('/comic');
  for (const place of SIDE_B) assert.ok(drawn.includes(`>${place.label}</a>`), place.label);
});

test('which screen an address has', () => {
  const which = (at) => [...html(DiscScreen, { path: at }).matchAll(/data-screen="([^"]+)"/g)].map((each) => each[1]).join(' ');
  for (const [at, screen] of [['/media', 'PhoneMedia'], ['/music', 'DiscMusic'], ['/room', 'DiscMyRoom'], ['/room/r1', 'PhoneRoom'], ['/stream', 'DiscRooms'], ['/you', 'DiscPerson'], ['/profile/p', 'DiscPerson'], ['/forum', 'ForumPlace'], ['/thread/t', 'ForumPlace'], ['/comms', 'PhoneComms'], ['/letters/l', 'PhoneLetter'], ['/search', 'PhoneSearch'], ['/comic', 'ComicHome'], ['/comic/1/2', 'ComicChapter'], ['/projects/debaser', 'DebaserProjectBody']]) assert.equal(which(at), screen, at);
  assert.match(html(DiscScreen, { path: '/comic/x' }), /THIS CHAPTER/);
  assert.match(html(DiscScreen, { path: '/nowhere' }), /NOTHING HERE/);
});

test('the line over a name: what is going on there, in each state', () => {
  const face = (key) => html(DiscFace, { place: [...SIDE_A, ...SIDE_B].find((each) => each.key === key), shown: true });
  rooms = [];
  assert.match(face('room'), /NOBODY IS LIVE/);
  rooms = [{ roomId: 'r', hostId: 'h', hostName: 'Bee', name: null, title: '', kind: 'stream', link: null }];
  assert.match(face('room'), /1 LIVE NOW.*BEE · nothing on yet/);
  player = { track: song, playing: true };
  assert.match(face('music'), /A SONG.*SOMEBODY/);
  player = {};
  assert.match(face('music'), /NOTHING PLAYING/);
  forum = { ready: true, threads: [{ title: 'OLD', createdAt: '2026-01-01', author: { displayName: 'x' }, comments: [] }, { title: 'NEWEST', createdAt: '2026-02-01', author: { displayName: 'Cee' }, comments: [{}] }] };
  assert.match(face('forum'), /NEWEST.*CEE · 1 reply/);
  comms = { ...comms, userId: null };
  assert.match(face('comms'), /Sign in/);
  alerts = { userId: 'me', unread: 2, items: [{ actorName: 'Dee', body: 'Hello there', threadTitle: '' }] };
  assert.match(face('alerts'), /2 NEW.*DEE · Hello there/);
  assert.match(face('comic'), /READ DEBASER/);
  assert.equal(html(DiscFace, { place: SIDE_A[0], shown: false }).includes('disc-face-first'), false, 'aside while it turns');
});

test('a page on the record: its screen, or its name alone while it passes by', () => {
  assert.match(html(DiscPage, { engine: null, part: 1, label: 'QUEUE', up: false }), /inert[^>]*>.*QUEUE/);
  assert.match(html(DiscPage, { engine: null, part: 1, label: 'QUEUE', up: true, children: el('i') }), /data-up="true"[^>]*><i>/);
});

test('MUSIC: the record with its song, or the ways to one; its other parts are the phone\'s', () => {
  assert.match(html(DiscPlaying, { onTab: noop }), /NOTHING IS PLAYING.*THE SITE&#x27;S SONGS/);
  player = { track: song, playing: true, elapsed: 61, duration: 180, upNext: [1, 2] };
  const drawn = html(DiscPlaying, { onTab: noop });
  assert.match(drawn, /role="slider"[^>]*aria-valuemax="180"[^>]*aria-valuenow="61"/);
  for (const each of ['1:01', 'A SONG', 'PAUSE', 'NEXT', 'PREV', 'LOOP', '♡ LIKE', 'Place in the song']) assert.ok(drawn.includes(each), each);
  assert.deepEqual(wordless(drawn), []);
  player = {};
  words = 'tab=queue';
  assert.match(html(DiscMusic), /data-music-body="queue"/);
  words = '';
});

test('ROOM: the live ones to join, or nobody; your own before it is found', () => {
  rooms = [{ roomId: 'r 1', hostId: 'h', hostName: 'Bee', name: null, title: 'A FILM', kind: 'stream', link: null }];
  const drawn = html(DiscRooms);
  assert.match(drawn, /href="\/m\/room\/r%201"/);
  assert.match(drawn, /JOIN AND WATCH/);
  assert.match(drawn, /GO LIVE/);
  rooms = [];
  auth = { status: 'anonymous', user: null };
  assert.match(html(DiscRooms), /NOBODY IS LIVE.*SIGN IN TO GO LIVE/);
  assert.match(html(DiscMyRoom), /YOUR ROOM IS EMPTY/);
});

test('a person in their sleeve; signed out, your own is signing in', () => {
  assert.match(html(DiscPerson, { userId: 'bee' }), /NAME OF bee.*Out walking/);
  assert.doesNotMatch(html(DiscPerson, { userId: null }), /disc-sleeve/);
  auth = { status: 'signed-in', user: { id: 'me', displayName: 'ME' } };
  assert.match(html(DiscPerson, { userId: null }), /NAME OF me/);
});

test('SETTINGS has the switch for clicks; the frame steps aside on the record only', () => {
  assert.match(html(DiscSettings), /CLICKS AND BUZZES: ON/);
  pathname = '/m/disc/media';
  const inside = el('i', { id: 'inside' });
  assert.equal(html(PhoneFrame, { children: inside }), '<i id="inside"></i>');
  pathname = '/m/discover';
  assert.notEqual(html(PhoneFrame, { children: inside }), '<i id="inside"></i>');
});

console.log(failures === 0 ? 'all passed' : `${failures} failed`);
process.exit(failures === 0 ? 0 : 1);
