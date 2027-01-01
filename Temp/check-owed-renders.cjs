/*
 * Scratch check for the ten components that arrived with no render (check-structure's OWED_RENDERS), run from the root:
 *   npx tsc app/components/LostAccountWindow.tsx app/components/CatCursor.tsx app/components/CytubeLiveStreams.tsx app/components/CytubePage.tsx app/components/MusicRoomKeeper.tsx app/components/TabWatchKeeper.tsx app/components/WatchLaterDoneKeeper.tsx app/components/StreamArtShelf.tsx app/components/WebBridgeKeys.tsx app/components/WebMediaRow.tsx app/components/WebSiteFiles.tsx app/components/WebStream.tsx app/components/FloatingPlayer.tsx app/components/SiteHistoryKeeper.tsx app/components/WatchInRoomKey.tsx app/components/AuthProvider.tsx app/components/ForumProvider.tsx app/components/MusicPlayerProvider.tsx app/components/PresenceProvider.tsx app/components/PopoutWindow.tsx app/components/CommentWindow.tsx app/lib/auth/builtin-account.ts app/lib/media/catalogue.ts app/lib/ui/cursor-slot.ts app/lib/watch/canvas-repository.ts app/lib/watch/go-live.ts app/lib/watch/repository.ts app/lib/watch/use-music-room.ts app/lib/watch/use-watch-room.ts app/lib/watch/use-watching.ts app/lib/watch/watch-window.ts app/lib/web/bridges.ts app/lib/web/everywhere-client.ts app/lib/web/live-merge.ts app/lib/web/media-servers.ts app/lib/web/media-titles.ts app/lib/web/repository.ts app/lib/web/site-server.ts app/lib/web/web-filters.ts app/lib/web/web-session.ts --rootDir app --outDir Temp/owed-render --module commonjs --target es2020 --moduleResolution node --jsx react-jsx --skipLibCheck --esModuleInterop
 *   node Temp/check-owed-renders.cjs
 *
 * What it is for: a server render shows a component's first paint and nothing else, and most of these read their data in
 * an effect or draw it after a press. So a render here can go three steps further, all real code from the component:
 *
 *   - `seeds` start a component's own `useState` where a person would have got to (the rows have arrived, the player is open);
 *   - `runEffects` runs the effects the render asked for, against a small fake window and document, and hands back the cleanup;
 *   - `press` calls the handler the component really put on a key.
 *
 * Fake data and a fake browser, no network and no database. The media servers are two test servers added to the list, so
 * what is on Luke's own list (rewritten by the Debaser Servers program) never changes what this tests.
 */
const assert = require('node:assert/strict');
const { existsSync, readFileSync } = require('node:fs');
const { join } = require('node:path');
const React = require('react');
const jsxRuntime = require('react/jsx-runtime');
const { renderToStaticMarkup } = require('react-dom/server');

const ROOT = join(__dirname, '..');
const el = React.createElement;

/* --- the harness ------------------------------------------------------------------------------------ */

/** A module replaced before anything requires it. */
function stub(path, exports) {
  const resolved = require.resolve(path);
  // `__esModule`: a compiled `import X from` takes `default` from it, rather than wrapping the stub in another one.
  require.cache[resolved] = { id: resolved, filename: resolved, loaded: true, exports: { __esModule: true, ...exports } };
}

/** Exports of a real module replaced in place, so every module reading it sees them, whichever loaded first. */
function override(path, patch) {
  Object.assign(require(path), patch);
}

/** Every host element the last render made, with its props: where `press` finds a real handler. */
let drawn = [];
for (const name of ['jsx', 'jsxs']) {
  const real = jsxRuntime[name];
  jsxRuntime[name] = (type, props, key) => {
    if (typeof type === 'string') drawn.push({ type, props });
    return real(type, props, key);
  };
}

/** The effects the last render asked for. A server render never runs them; `runEffects` does. */
let effects = [];
React.useEffect = (effect) => {
  effects.push(effect);
};

/**
 * `useState` started somewhere else, per component: `{ ComponentName: (initial, position) => value or undefined }`, where
 * position counts that component's `useState` calls in this render. The caller's name comes off the stack.
 */
const realUseState = React.useState;
let seeds = {};
let stateCalls = new Map();
React.useState = (initial) => {
  const value = typeof initial === 'function' ? initial() : initial;
  const owner = /at (\w+) /.exec(new Error().stack.split('\n')[2] ?? '')?.[1] ?? '';
  const position = stateCalls.get(owner) ?? 0;
  stateCalls.set(owner, position + 1);
  const seeded = seeds[owner]?.(value, position);
  return realUseState(() => (seeded === undefined ? value : seeded));
};
/** A seed by position: `slots(undefined, true)` starts the component's second `useState` at true. */
const slots =
  (...values) =>
  (_initial, position) =>
    values[position];

function draw(element, seedsFor = {}) {
  drawn = [];
  effects = [];
  seeds = seedsFor;
  stateCalls = new Map();
  return renderToStaticMarkup(element);
}

/** Runs what the last render's effects asked for; the returned function is the unmount's cleanup. */
function runEffects() {
  const cleanups = effects.splice(0).map((effect) => effect());
  return () => {
    for (const cleanup of cleanups) if (typeof cleanup === 'function') cleanup();
  };
}

const textOf = (node) => {
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(textOf).join('');
  return node?.props ? textOf(node.props.children) : '';
};

/** The last render's key with this visible text or spoken name. */
function keyNamed(name) {
  const key = drawn.find(({ props }) => props.onClick && (textOf(props.children) === name || props['aria-label'] === name));
  assert.ok(key, `no key "${name}" on the screen`);
  return key;
}
const press = (name) => keyNamed(name).props.onClick();
const tick = () => new Promise((resolve) => setImmediate(resolve));

/** What a person reads: the markup with its tags gone and its entities undone. */
const visible = (html) =>
  html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&#x27;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();

/** The opening tag of the element whose text starts with `label`: its attributes are what the key says about itself. */
function openingTag(html, label) {
  const end = html.indexOf(`>${label}`);
  assert.notEqual(end, -1, `"${label}" is not on the screen`);
  return html.slice(html.lastIndexOf('<', end), end + 1);
}

/**
 * A target under the pointer that knows its own tag: enough of `closest` for the selector lists the cursor reads, by
 * each selector's leading tag name.
 */
class FakeElement {
  constructor(tag, { disabled = false } = {}) {
    this.tag = tag;
    this.disabled = disabled;
  }
  closest(selector) {
    const tags = selector
      .replace(/\([^)]*\)/g, '')
      .split(',')
      .map((part) => /^\s*([a-z]+)/.exec(part)?.[1]);
    return tags.includes(this.tag) ? this : null;
  }
  matches() {
    return this.disabled;
  }
}

/** A browser small enough to read: listeners kept by where, type and capture, as a real one matches a removal. */
function fakeBrowser({ fine = true, still = false } = {}) {
  const listeners = [];
  const captureOf = (options) => options === true || options?.capture === true;
  const target = (where) => ({
    addEventListener: (type, fn, options) => listeners.push({ where, type, fn, capture: captureOf(options) }),
    removeEventListener: (type, fn, options) => {
      const at = listeners.findIndex((entry) => entry.where === where && entry.type === type && entry.fn === fn && entry.capture === captureOf(options));
      if (at !== -1) listeners.splice(at, 1);
    },
  });
  const media = (query) => ({ matches: query.includes('any-pointer: fine') ? fine : query.includes('reduced-motion') ? still : false });
  const addresses = [];
  const root = { dataset: {} };
  return {
    listeners,
    root,
    addresses,
    fire: (type, event) => {
      for (const entry of listeners.filter((listener) => listener.type === type)) entry.fn(event);
    },
    window: {
      ...target('window'),
      matchMedia: media,
      setInterval: () => 0,
      clearInterval: () => undefined,
      // Added on purpose 2026-11-16 (list 3, MEDIA): the default feed's 2.5-second wait (WebStream.tsx, fccc05e) sets a
      // timer in an effect; like setInterval above, it never fires here.
      setTimeout: () => 0,
      clearTimeout: () => undefined,
      history: { state: null, replaceState: (_state, _title, address) => addresses.push(address) },
      location: { origin: 'https://debaser.site', href: 'https://debaser.site/media', pathname: '/media', search: '' },
    },
    document: {
      ...target('document'),
      documentElement: root,
      getElementById: () => null,
      elementFromPoint: () => null,
      createElement: (tag) => paintable(tag),
    },
  };
}

/** An element the cursor can write to and animate; `animated` lists the animations by how long each runs. */
function paintable(tag) {
  const node = {
    tag,
    style: {},
    children: [],
    animated: [],
    animate: (_frames, options) => {
      node.animated.push(options.duration);
      return { finished: new Promise(() => undefined) };
    },
    appendChild: (child) => node.children.push(child),
    remove: () => undefined,
  };
  return node;
}

async function inBrowser(browser, work) {
  global.window = browser.window;
  global.document = browser.document;
  global.Element = FakeElement;
  try {
    return await work();
  } finally {
    delete global.window;
    delete global.document;
    delete global.Element;
  }
}

/* --- the world the components read, changed between renders ------------------------------------------ */

const USER = { id: 'reader-1', displayName: 'Reader' };
const SECOND = 1000;
const ago = (seconds) => new Date(Date.now() - seconds * SECOND).toISOString();

/** Everything the screens asked the outside world for, in order. */
let asked = [];
const say = (...entry) => asked.push(entry);
const said = (name) => asked.filter((entry) => entry[0] === name);

let auth = { status: 'signed-out', user: null };
let address = '';
let watching = null;
let watchRead;
let liveRooms = null;
let musicRoom = null;
let watchWindowOpen = false;
let readRoomAnswer = null;
let cursor = 'contrast';
let catalogue = { entries: [], items: [] };
let commentCount = 0;
let playerNow = { queue: [], track: undefined, playing: false };
/** What the last GO LIVE or WATCH IN ROOM window asked for. */
let lastChoice = null;

const FORUM = {
  commentCountForAnchor: (anchor) => {
    say('count', anchor.id);
    return commentCount;
  },
  createThread: async () => ({ id: 'thread-1' }),
  threadForAnchor: () => undefined,
};

stub('./owed-render/components/AuthProvider.js', { default: ({ children }) => children, useAuth: () => auth });
// (UP NEXT step 8) What TabWatchKeeper takes from the extension: counted, never a real call.
let tabTakes = 0;
// (WATCH LATER's DONE, 2026-12-22) The list's own write, counted: a finish asks for one line to be marked, never the whole list.
const laterMarked = [];
// Replaced in place, not stubbed: the MEDIA page's list reads the same module, and keeps its other calls.
override('./owed-render/lib/watch-later/store.js', { markDone: async (person, address) => (laterMarked.push([person, address]), true) });
stub('./owed-render/lib/watch/tab-watches.js', { takeTabWatches: async () => { tabTakes += 1; return null; } });
// Who moderates is the moderator list since SPEC-moderation.md (Luke, 2026-11-20, 1A); the mock store's moderator is the house
// account, so it stands in for the list here.
stub('./owed-render/components/ModerationProvider.js', {
  ModerationProvider: ({ children }) => children,
  useModeration: () => {
    const moderator = auth?.user?.id === 'debaser-site';
    return {
      role: { moderator, owner: moderator },
      // The moderator tools start hidden (Luke, 2026-11-20); the `[ MOD ]` key shows them. Shown here unless a test says.
      toolsOn: moderator,
      setToolsShown: () => undefined,
      standing: { banned: false, reason: '', appealOpen: false },
      blocked: new Set(),
      version: 0,
      isBlocked: () => false,
      block: async () => undefined,
      unblock: async () => undefined,
      refresh: () => undefined,
      markFor: (_kind, _id, own) => own ?? null,
      shows: () => true,
    };
  },
});
stub('./owed-render/components/ForumProvider.js', { default: ({ children }) => children, useForum: () => FORUM });
stub('./owed-render/components/MusicPlayerProvider.js', {
  default: ({ children }) => children,
  useMusicPlayer: () => ({
    ...playerNow,
    play: (track, origin) => say('play', track.src, origin.href),
    playList: (tracks, origin) => say('playList', tracks.length, origin.href),
    toggle: () => say('toggle'),
    // (2026-11-14, SPEC-rooms-queues.md) What your own room's keeper needs of the bar.
    loading: false,
    room: null,
    bindOwnRoom: (binding) => say('bindOwnRoom', binding === null ? null : binding.roomId),
    audioElement: () => null,
    cue: (track) => say('cue', track.src),
    steer: (playing) => say('steer', playing),
  }),
});
stub('./owed-render/components/PresenceProvider.js', { default: ({ children }) => children, usePresence: () => ({ ready: true, status: 'offline', record: undefined }) });
// A pop-up only draws through a portal in a browser, so a render sees its insides this way.
stub('./owed-render/components/PopoutWindow.js', { default: ({ title, children }) => el('div', { 'data-window': title }, children) });
// The comment window has its own check; what matters here is which thread it is opened on.
stub('./owed-render/components/CommentWindow.js', { default: ({ anchor }) => el('div', { 'data-comments': anchor.id, 'data-comments-label': anchor.label }) });
stub('next/navigation', {
  useSearchParams: () => new URLSearchParams(address),
  usePathname: () => '/here',
  useRouter: () => ({ replace: (...args) => say('replace', ...args), push: (...args) => say('push', ...args) }),
});

// Two test servers, before anything reads the list (types.ts, hosts.ts and bridges.ts each read it as they load).
const SERVER_ONE = {
  id: 'owed_one',
  label: 'OWED ONE',
  base: 'https://owed-one.test',
  listPath: '/list.json',
  play: { movie: '/play/movie/{tmdb}', tv: '/play/tv/{tmdb}/{season}/{episode}', series: '/play/series/{tmdb}' },
};
const SERVER_TWO = { ...SERVER_ONE, id: 'owed_two', label: 'OWED TWO', base: 'https://owed-two.test', play: { movie: SERVER_ONE.play.movie, tv: SERVER_ONE.play.tv } };
const mediaServers = require('./owed-render/lib/web/media-servers.js');
mediaServers.MEDIA_SERVERS.push(SERVER_ONE, SERVER_TWO);
mediaServers.MEDIA_SERVER_IDS.push(SERVER_ONE.id, SERVER_TWO.id);

let canvasPieces = [];
const canvasRepo = {
  listPieces: async (options) => {
    say('listPieces', options);
    return canvasPieces;
  },
  // PAST CANVASES under CANVASES (CANVAS, 2026-11-17): the unsaved drawings of finished rooms the reader was in.
  listPastCanvases: async (by) => {
    say('listPastCanvases', by);
    return [];
  },
  setHidden: async (...args) => say('setHidden', ...args),
  findOpenCanvas: async (roomId) => {
    say('findOpenCanvas', roomId);
    return null;
  },
  listSnapshots: async () => [],
  readInputs: async () => [],
};
const watchRepo = {
  findMusicRoom: async (userId) => {
    say('findMusicRoom', userId);
    if (musicRoom === 'unreadable') throw new Error('no answer');
    return musicRoom;
  },
  setRoomPublic: async (...args) => say('setRoomPublic', ...args),
  readRoom: async (roomId) => {
    say('readRoom', roomId);
    return readRoomAnswer;
  },
  addToQueue: async (input) => say('addToQueue', input),
  // The account's own line between its devices (the bar's volume following them): nothing to hear here.
  joinOwnDevices: () => ({ send: () => undefined, leave: () => undefined }),
};
const EMPTY_PAGE = { items: [], nextCursor: null };
const webRepo = {
  listItems: async (options) => {
    say('listItems', options);
    return EMPTY_PAGE;
  },
  searchItems: async (options) => {
    say('searchItems', options.query);
    return EMPTY_PAGE;
  },
  itemWords: async () => new Map(),
};

override('./owed-render/lib/media/catalogue.js', { useCatalogue: () => catalogue });
override('./owed-render/lib/ui/cursor-slot.js', { cursorState: () => ({ id: cursor }) });
override('./owed-render/lib/watch/repository.js', { getWatchRepository: () => watchRepo, repositoryFor: () => watchRepo, registerBrowserRoom: (roomId) => say('registerBrowserRoom', roomId) });
override('./owed-render/lib/watch/canvas-repository.js', { getCanvasRepository: () => canvasRepo });
override('./owed-render/lib/watch/go-live.js', { goLiveEmpty: async (user, createThread, choice) => {
    lastChoice = choice;
    say('goLiveEmpty', user.id, createThread === FORUM.createThread);
  } });
override('./owed-render/lib/watch/use-music-room.js', {
  useLiveRooms: () => ({ rooms: liveRooms, error: null }),
  enterRoom: (...args) => say('enterRoom', ...args),
});
override('./owed-render/lib/watch/use-watching.js', { useWatching: () => watching });
override('./owed-render/lib/watch/use-watch-room.js', {
  useWatchRoom: (roomId) => ({ read: roomId === null ? undefined : watchRead }),
  applyLocalChange: (...args) => say('applyLocalChange', ...args),
});
override('./owed-render/lib/watch/watch-window.js', {
  watchWindowState: () => ({ open: watchWindowOpen }),
  openWatch: (focus) => say('openWatch', focus),
});
override('./owed-render/lib/web/repository.js', { getWebRepository: () => webRepo });
override('./owed-render/lib/web/everywhere-client.js', {
  searchEverywhere: async (query, _after, source) => {
    say('searchEverywhere', source, query);
    return EMPTY_PAGE;
  },
  loadRelated: async () => null,
  loadPeertubeHosts: async () => [],
});
override('./owed-render/lib/web/web-session.js', { webSessionHeaders: async () => ({}) });

const { SITE_ACCOUNT_ID } = require('./owed-render/lib/auth/builtin-account.js');
const { watchLinkForItem, webAnchor } = require('./owed-render/lib/web/bridges.js');
const { arrive, emptyLive } = require('./owed-render/lib/web/live-merge.js');
const { mediaPlayUrl } = require('./owed-render/lib/web/media-titles.js');
const { SITE_FILES_SHOWN, siteFileHref } = require('./owed-render/lib/web/site-server.js');
const { sourcesToAsk } = require('./owed-render/lib/web/web-filters.js');

const CatCursor = require('./owed-render/components/CatCursor.js').default;
const { liveRows, useLiveStreams } = require('./owed-render/components/CytubeLiveStreams.js');
const CytubePage = require('./owed-render/components/CytubePage.js').default;
const MusicRoomKeeper = require('./owed-render/components/MusicRoomKeeper.js').default;
const TabWatchKeeper = require('./owed-render/components/TabWatchKeeper.js').default;
const WatchLaterDoneKeeper = require('./owed-render/components/WatchLaterDoneKeeper.js').default;
/** No main room in hand (SPEC-rooms-perpetual.md): a row's PLAY then plays where it is pressed (before your room is found). */
const noMainRoom = () => require('./owed-render/lib/watch/own-room-client.js').setOwnRoom({ session: null, roomId: null, hostId: null, visitor: false, waiting: false });
const StreamArtShelf = require('./owed-render/components/StreamArtShelf.js').default;
const WatchInRoomKey = require('./owed-render/components/WatchInRoomKey.js').default;
const { canWatch, WebDiscussKey } = require('./owed-render/components/WebBridgeKeys.js');
const LostAccountWindow = require('./owed-render/components/LostAccountWindow.js').default;
const WebMediaRowModule = require('./owed-render/components/WebMediaRow.js');
const WebSiteFiles = require('./owed-render/components/WebSiteFiles.js').default;
const WebStream = require('./owed-render/components/WebStream.js').default;
const FloatingPlayer = require('./owed-render/components/FloatingPlayer.js').default;
const SiteHistoryKeeper = require('./owed-render/components/SiteHistoryKeeper.js').default;
const floating = require('./owed-render/lib/ui/floating-player.js');
const WebMediaRow = WebMediaRowModule.default;
const { KinoRow, isKinoRow, isMediaRow } = WebMediaRowModule;

/* --- fixtures --------------------------------------------------------------------------------------- */

const room = (patch = {}) => ({
  id: 'room-1',
  originalHostId: 'host-1',
  originalHostLabel: 'Alice',
  hostId: 'host-1',
  forumThreadId: null,
  currentEntryId: null,
  positionSeconds: 0,
  isPlaying: true,
  startedAt: ago(600),
  updatedAt: ago(1),
  endedAt: null,
  origin: 'stream',
  isPublic: true,
  clearedAt: null,
  ...patch,
});
const entry = (patch = {}) => ({ id: 'entry-1', roomId: 'room-1', position: 0, inQueue: true, link: null, series: null, mediaItemId: null, addedBy: 'host-1', addedAt: ago(60), playedAt: null, playIndex: null, ...patch });

const YT_ID = 'abcdefghijk';
const VIDEO = {
  id: `youtube:${YT_ID}`,
  platform: 'youtube',
  externalId: YT_ID,
  kind: 'video',
  url: `https://youtu.be/${YT_ID}`,
  canonicalUrl: `https://youtu.be/${YT_ID}`,
  title: 'A Train Film',
  creator: 'Prelinger',
  description: '<b>not markup</b>',
  thumbnailUrl: `https://i.ytimg.com/vi/${YT_ID}/hqdefault.jpg`,
  embedUrl: `https://www.youtube-nocookie.com/embed/${YT_ID}`,
  publishedAt: '2026-10-01T10:00:00.000Z',
  alsoOn: [],
};
const PICTURE = { ...VIDEO, id: 'openverse:pic-1', platform: 'openverse', externalId: 'pic-1', kind: 'image', title: 'A Train Picture', url: 'https://example.invalid/pic', thumbnailUrl: undefined, embedUrl: undefined };

const FILM = {
  ...VIDEO,
  id: 'owed_one:film-1',
  platform: 'owed_one',
  externalId: 'film-1',
  title: 'A Long Film',
  thumbnailUrl: undefined,
  embedUrl: undefined,
  publishedAt: '2026-09-01T10:00:00.000Z',
  media: {
    type: 'movie',
    tmdbId: 157336,
    copies: [{ server: 'owed_one' }, { server: 'owed_two' }],
    details: { title: 'A Long Film', date: '2014-11-05', runtimeMinutes: 169, genres: ['Science Fiction'] },
  },
};
const SHOW = {
  ...FILM,
  id: 'owed_one:show-1',
  title: 'A Long Show',
  media: {
    type: 'tv',
    tmdbId: 1399,
    copies: [
      { server: 'owed_one', episodes: [[1, 1], [1, 2], [2, 1]] },
      { server: 'owed_two', episodes: [[2, 1]] },
    ],
  },
};
const KINO = {
  ...FILM,
  id: 'kino:film-2',
  platform: 'kino',
  title: 'A Film Nobody Holds',
  url: 'https://www.themoviedb.org/movie/603',
  media: { type: 'tv', tmdbId: 603, copies: [], details: { title: 'A Film Nobody Holds', genres: ['Drama'], seasons: [{ season: 0, episodes: 3 }, { season: 1, episodes: 8 }] } },
};

const file = (kind, patch = {}) => ({
  item: {
    id: `file-${kind}`,
    kind,
    bucket: '',
    path: `files/${kind}`,
    src: `/assets/${kind}.bin`,
    sha256: 'x',
    bytes: 1,
    mime: 'x/x',
    width: 100,
    height: 100,
    length: kind === 'image' ? '' : '3:30',
    title: `Trains ${kind}`,
    credit: 'Luke',
    tags: [],
    source: 'upload',
    uploadedBy: 'someone',
    uploadedByLabel: 'Uploader',
    createdAt: '2026-10-02T00:00:00.000Z',
    ...patch,
  },
  uses: [],
});

const CANVAS = {
  id: 'canvas-1',
  roomId: 'room-1',
  hostId: 'host-1',
  hostLabel: 'Alice',
  title: 'A Saved Canvas',
  openedAt: ago(9000),
  closedAt: null,
  savedAt: ago(8000),
  savedBy: 'saver-1',
  savedByLabel: 'Saver',
  hidden: false,
};
const SNAPSHOT = {
  id: 'snap-1',
  canvasId: 'canvas-1',
  takenAt: ago(8000),
  takenBy: 'saver-1',
  takenByLabel: 'Saver',
  imageUrl: null,
  placements: [],
  credits: [{ id: 'artist-1', label: 'Artist' }],
  participants: [],
  inputCount: 3,
};
const PIECE = { canvas: CANVAS, latest: SNAPSHOT, snapshotCount: 2, participants: [{ id: 'host-1', label: 'Alice', crowned: true }, { id: 'guest-1', label: 'Guest', crowned: false }] };

/* --- the cases ------------------------------------------------------------------------------------- */

const cases = [];
const test = (label, fn) => cases.push({ label, fn });

function reset() {
  asked = [];
  auth = { status: 'signed-in', user: USER };
  address = '';
  watching = null;
  watchRead = undefined;
  liveRooms = null;
  musicRoom = null;
  watchWindowOpen = false;
  readRoomAnswer = null;
  cursor = 'contrast';
  catalogue = { entries: [], items: [] };
  commentCount = 0;
  playerNow = { queue: [], track: undefined, playing: false };
  canvasPieces = [];
}

// --- CytubeLiveStreams
const LIVE_ROOMS = () => [
  { room: room({ id: 'paused', isPlaying: false, originalHostLabel: 'Paused Pat' }), current: null },
  { room: room({ id: 'older', startedAt: ago(900), originalHostLabel: 'Older Olly' }), current: entry({ link: { url: 'https://youtu.be/x', kind: 'youtube', title: 'Episode 2' }, series: { title: 'The Series' } }) },
  { room: room({ id: 'newer', startedAt: ago(100), originalHostLabel: 'Newer Nell', origin: 'music' }), current: entry({ mediaItemId: 'known' }) },
  { room: room({ id: 'unknown-file', startedAt: ago(1000), originalHostLabel: 'Unknown Una' }), current: entry({ mediaItemId: 'gone' }) },
  { room: room({ id: 'ended', endedAt: ago(5), originalHostLabel: 'Ended Ed' }), current: null },
  { room: room({ id: 'quiet-stream', updatedAt: ago(200), originalHostLabel: 'Quiet Quin' }), current: null },
  { room: room({ id: 'private-music', origin: 'music', isPublic: false, originalHostLabel: 'Private Pip' }), current: null },
];
test('CytubeLiveStreams: rows say who, what and which kind; a file nobody knows is A FILE, nothing on is empty', () => {
  const rows = liveRows(LIVE_ROOMS().slice(0, 4), new Map([['known', 'A Known Song']]));
  assert.deepEqual(
    rows.map((row) => [row.roomId, row.hostName, row.title, row.kind]),
    [
      ['paused', 'Paused Pat', '', 'stream'],
      ['older', 'Older Olly', 'The Series :: Episode 2', 'stream'],
      ['newer', 'Newer Nell', 'A Known Song', 'music'],
      ['unknown-file', 'Unknown Una', 'A FILE', 'stream'],
    ],
  );
});
test('CytubeLiveStreams: null until the first answer, then only live rooms, playing before paused and newest first', () => {
  let rows = 'not drawn';
  const Probe = () => {
    rows = useLiveStreams();
    return null;
  };
  liveRooms = null;
  draw(el(Probe));
  assert.equal(rows, null);
  liveRooms = LIVE_ROOMS();
  catalogue = { entries: [], items: [{ id: 'known', title: 'A Known Song' }] };
  draw(el(Probe));
  assert.deepEqual(rows.map((row) => row.roomId), ['newer', 'older', 'unknown-file', 'paused']);
  assert.equal(rows[0].title, 'A Known Song', 'the title comes from the catalogue the page reads');
});

// --- CytubePage
test('CytubePage: signed out, ROOMS and ABOUT to join from and no way to go live (SPEC-guests.md); still checking, a prompt', () => {
  auth = { status: 'signed-out', user: null };
  let html = draw(el(CytubePage));
  assert.doesNotMatch(visible(html), /SIGN IN TO USE \w+/);
  assert.match(visible(html), /YOU CAN JOIN A ROOM WITHOUT AN ACCOUNT/);
  assert.match(openingTag(html, '[ LOG IN ]'), /href="\/account"/);
  assert.ok(html.includes('role="tablist"') && visible(html).includes('[ ROOMS ]') && visible(html).includes('[ ABOUT ]'));
  assert.ok(!html.includes('GO LIVE ]') && !html.includes('data-cytube-layout-key') && !visible(html).includes('[ CANVASES ]'));
  auth = { status: 'loading', user: null };
  html = draw(el(CytubePage));
  assert.equal(visible(html), 'CHECKING YOUR SIGN-IN...');
});
// (2026-11-14, Luke: "re order the sub pages so that 'rooms' is the default and 'about' is the last option") These three
// pinned ABOUT first and the default, and the tab reading ROOM; changed on purpose to ROOMS first and ABOUT last.
test('CytubePage: opens on ROOMS, whatever the address says that is not a tab; an old ?tab=live link opens them too', () => {
  for (const at of ['', 'tab=nonsense', 'tab=live']) {
    address = at;
    const html = draw(el(CytubePage));
    assert.match(openingTag(html, '[ ROOMS ]'), /aria-selected="true"/, at);
    assert.match(openingTag(html, '[ ABOUT ]'), /aria-selected="false"/, at);
    assert.ok(html.includes('id="cytube-panel-live"'), at);
    assert.ok(!html.includes('data-cytube-about'), at);
  }
});
test('CytubePage: the tabs read ROOMS, CANVASES, ABOUT in that order, and ?tab=about opens ABOUT', () => {
  address = 'tab=about';
  const html = draw(el(CytubePage));
  const words = visible(html);
  const at = ['[ ROOMS ]', '[ CANVASES ]', '[ ABOUT ]'].map((label) => words.indexOf(label));
  assert.ok(at[0] >= 0 && at[0] < at[1] && at[1] < at[2], `ROOMS, CANVASES, ABOUT: ${at}`);
  assert.ok(!words.includes('[ ROOM ]'), 'the tab reads ROOMS now');
  assert.match(openingTag(html, '[ ABOUT ]'), /aria-selected="true"/);
  assert.ok(html.includes('id="cytube-panel-about"'));
  for (const heading of ['ROOMS', 'CROWNS', 'THE CANVAS', 'YOUR LOOK']) assert.ok(html.includes(`>${heading}</h2>`), heading);
});
test('CytubePage: a tab key writes the address, and ROOMS clears it', () => {
  draw(el(CytubePage));
  press('[ ABOUT ]');
  press('[ ROOMS ]');
  assert.deepEqual(said('replace'), [
    ['replace', '/here?tab=about', { scroll: false }],
    ['replace', '/here', { scroll: false }],
  ]);
});
// (2026-11-05, SPEC-privacy-phase-2.md) The key opens the WHO CAN JOIN window; START in that window starts the room.
test('CytubePage: GO LIVE alone starts nothing; hosting already, the same key goes back to it', async () => {
  let html = draw(el(CytubePage));
  assert.match(openingTag(html, '[ GO LIVE ]'), /data-cytube-go-live="new"/);
  // Updated on purpose 2026-11-16 (list 3, ROOMS): pressed before your room is read, GO LIVE waits for it with a timer on
  // `window` (never a separate room), so the press runs in the fake browser like every other press that touches the page.
  await inBrowser(fakeBrowser(), async () => {
    press('[ GO LIVE ]');
    await tick();
  });
  assert.deepEqual(said('goLiveEmpty'), [], 'one press is not a room');

  asked = [];
  watching = { userId: USER.id, roomId: 'mine', hosting: true };
  html = draw(el(CytubePage));
  assert.match(openingTag(html, '[ BACK TO YOUR ROOM ]'), /data-cytube-go-live="back"/);
  press('[ BACK TO YOUR ROOM ]');
  await tick();
  assert.deepEqual(asked, [['openWatch', { kind: 'room', roomId: 'mine' }]], 'never a second room');
});
test('CytubePage: LIVE lists the rooms with JOIN and QUEUE; an empty list and a slow one each say so', () => {
  address = 'tab=live';
  liveRooms = null;
  assert.ok(visible(draw(el(CytubePage))).includes('READING THE ROOMS...'));
  liveRooms = [];
  assert.ok(visible(draw(el(CytubePage))).includes('NOBODY IS LIVE.'));
  liveRooms = LIVE_ROOMS();
  catalogue = { entries: [], items: [{ id: 'known', title: 'A Known Song' }] };
  const html = draw(el(CytubePage));
  const words = visible(html);
  assert.ok(words.includes('NEWER NELL MUSIC :: A Known Song'));
  assert.ok(words.includes('OLDER OLLY STREAM :: The Series :: Episode 2'));
  assert.ok(words.includes('PAUSED PAT STREAM :: NOTHING ON YET'));
  assert.ok(!words.includes('ENDED ED') && !words.includes('PRIVATE PIP'));
  assert.ok(html.includes('id="cytube-panel-live"'));
  press("Join Newer Nell's room");
  assert.deepEqual(said('enterRoom'), [['enterRoom', 'newer', 'music']]);
  keyNamed("Older Olly's queue");
});
test('CytubePage: CANVASES asks each live room about its canvas, up to twelve, and shows the saved shelf', async () => {
  address = 'tab=canvases';
  liveRooms = Array.from({ length: 14 }, (_, index) => ({ room: room({ id: `room-${index}`, startedAt: ago(100 + index) }), current: null }));
  const html = draw(el(CytubePage));
  assert.ok(visible(html).includes('LIVE NOW'));
  assert.ok(html.includes('data-stream-art'), 'the archive shelf itself');
  await inBrowser(fakeBrowser(), async () => {
    const stop = runEffects();
    await tick();
    stop();
  });
  assert.equal(said('findOpenCanvas').length, 12);
  assert.equal(said('listPieces').length, 1);
  assert.equal(said('listPastCanvases').length, 1, 'PAST CANVASES is read once, for the reader (CANVAS, 2026-11-17)');
});

// --- TabWatchKeeper (UP NEXT step 8, MEDIA IN ORDINARY TABS): draws nothing; signed in, it takes what the extension noted as the page
// opens, only while the page is in view; signed out, never.
async function tabKeeperRuns(visible) {
  assert.equal(draw(el(TabWatchKeeper)), '', 'it draws nothing');
  const browser = fakeBrowser();
  browser.document.visibilityState = visible ? 'visible' : 'hidden';
  await inBrowser(browser, async () => runEffects());
  await tick();
}
test('TabWatchKeeper: draws nothing, and signed out takes nothing from the extension', async () => {
  auth = { status: 'signed-out', user: null };
  tabTakes = 0;
  await tabKeeperRuns(true);
  assert.equal(tabTakes, 0, 'a visitor: nothing taken');
});
test('TabWatchKeeper: signed in, it takes what was noted as the page opens, only while the page is in view', async () => {
  auth = { status: 'signed-in', user: USER };
  tabTakes = 0;
  await tabKeeperRuns(true);
  assert.equal(tabTakes, 1, 'taken once as the page opens');
  tabTakes = 0;
  await tabKeeperRuns(false);
  assert.equal(tabTakes, 0, 'a page out of view takes nothing');
});

// --- WatchLaterDoneKeeper (SPEC-bring-your-history.md, step 2, 2026-12-22): draws nothing; signed in, a video of the site watched to nine tenths,
// or to its end, or a room's screen reaching its end, marks that one line DONE; signed out, never; unmounted, no longer.
test('WatchLaterDoneKeeper: draws nothing, and signed out marks nothing', async () => {
  auth = { status: 'signed-out', user: null };
  laterMarked.length = 0;
  assert.equal(draw(el(WatchLaterDoneKeeper)), '', 'it draws nothing');
  await inBrowser(fakeBrowser(), async () => runEffects());
  require('./owed-render/lib/watch-later/finished.js').noteLinkFinished('https://youtu.be/dQw4w9WgXcQ');
  await tick();
  assert.deepEqual(laterMarked, [], 'a visitor: nothing marked');
});
test('WatchLaterDoneKeeper: signed in, a room reaching the end of a video marks that video, and only a video with an address', async () => {
  auth = { status: 'signed-in', user: { ...USER, email: 'reader@debaser.site' } };
  laterMarked.length = 0;
  const { noteLinkFinished } = require('./owed-render/lib/watch-later/finished.js');
  draw(el(WatchLaterDoneKeeper));
  let stop = () => undefined;
  await inBrowser(fakeBrowser(), async () => {
    stop = runEffects();
  });
  noteLinkFinished('https://youtu.be/dQw4w9WgXcQ');
  noteLinkFinished('http://example.com/not-https');
  noteLinkFinished(null);
  await tick();
  assert.deepEqual(laterMarked, [['reader-1', 'https://www.youtube.com/watch?v=dQw4w9WgXcQ']], 'the one line, by the address the list keeps it under');
  stop();
  noteLinkFinished('https://youtu.be/dQw4w9WgXcQ');
  await tick();
  assert.equal(laterMarked.length, 1, 'unmounted, it hears nothing more');
});
test('WatchLaterDoneKeeper: the floating player\'s clock marks the video at nine tenths, once, and not before', async () => {
  auth = { status: 'signed-in', user: { ...USER, email: 'reader@debaser.site' } };
  laterMarked.length = 0;
  const floating = require('./owed-render/lib/ui/floating-player.js');
  const link = { url: 'https://youtu.be/aaaaaaaaaaa', kind: 'youtube', title: 'A VIDEO' };
  draw(el(WatchLaterDoneKeeper));
  let stop = () => undefined;
  await inBrowser(fakeBrowser(), async () => {
    stop = runEffects();
    floating.playFloating({ id: 'later-drive', title: 'A VIDEO', shape: 'video', room: { link }, player: { kind: 'file', src: 'https://example.com/a.mp4' } });
    floating.noteClock(floating.playCount(), { seconds: 89, duration: 100 });
    await tick();
    assert.deepEqual(laterMarked, [], 'at 89 of 100 it is not watched');
    floating.noteClock(floating.playCount(), { seconds: 91, duration: 100 });
    floating.noteClock(floating.playCount(), { seconds: 95, duration: 100 });
    await tick();
    assert.deepEqual(laterMarked, [['reader-1', 'https://www.youtube.com/watch?v=aaaaaaaaaaa']], 'at 91 it is, and said once for this play');
  });
  stop();
});

// --- MusicRoomKeeper
async function keeperRuns({ stopFirst = false } = {}) {
  assert.equal(draw(el(MusicRoomKeeper)), '', 'it draws nothing');
  await inBrowser(fakeBrowser(), async () => {
    const stop = runEffects();
    // Before the read can answer: the page has gone while it was out.
    if (stopFirst) stop();
  });
  await tick();
}
// (2026-11-14, SPEC-rooms-queues.md, phase 1) The keeper used to reopen a music room left public, folded, and switch
// one off that had gone quiet. GO PUBLIC is gone: it keeps your own room now, which never opens a window by itself and is
// never switched public. What the room does with plays and its queue is held by check-own-room and driven by
// scripts/drive-own-room.cjs; here it is held that the keeper draws nothing, asks the right store, and opens nothing.
const siteAsked = () => asked.filter(([what]) => what !== 'bindOwnRoom' && what !== 'registerBrowserRoom');
test('MusicRoomKeeper: draws nothing, and signed out asks the site for nothing', async () => {
  auth = { status: 'anonymous', user: null };
  await keeperRuns();
  assert.deepEqual(siteAsked(), [], "a visitor's room lives in their browser: the site's store is never asked");
});
test('MusicRoomKeeper: signed in, it looks for your own room and opens no window', async () => {
  for (const found of [null, room({ id: 'mine', origin: 'music', isPublic: false, updatedAt: ago(60) })]) {
    asked = [];
    musicRoom = found;
    await keeperRuns();
    assert.deepEqual(siteAsked()[0], ['findMusicRoom', USER.id]);
    assert.deepEqual(said('enterRoom'), [], 'your own room never opens a window by itself');
    assert.deepEqual(said('openWatch'), []);
    assert.deepEqual(said('setRoomPublic'), [], 'and nothing switches it public or off: there is no such switch');
  }
});
test('MusicRoomKeeper: no room yet writes nothing: the room is made with the first thing played', async () => {
  musicRoom = null;
  await keeperRuns();
  assert.deepEqual(siteAsked(), [['findMusicRoom', USER.id]]);
});
test('MusicRoomKeeper: not after the page has gone', async () => {
  musicRoom = room({ id: 'mine', origin: 'music', isPublic: false, updatedAt: ago(60) });
  await keeperRuns({ stopFirst: true });
  assert.deepEqual(said('enterRoom'), []);
  assert.deepEqual(said('readRoom'), [], 'a session closed before its answer reads no further');
});
test('MusicRoomKeeper: an unreadable room is swallowed, with no failure left unhandled', async () => {
  const unhandled = [];
  const note = (reason) => unhandled.push(reason);
  process.on('unhandledRejection', note);
  musicRoom = 'unreadable';
  await keeperRuns();
  await tick();
  process.off('unhandledRejection', note);
  assert.deepEqual(unhandled, []);
  assert.deepEqual(said('enterRoom'), []);
});

// --- CatCursor
function drawnCat() {
  const html = draw(el(CatCursor));
  const find = (test) => {
    const found = drawn.find(({ props }) => test(props));
    assert.ok(found?.props.ref, 'the cursor reads this element through a ref');
    return found.props;
  };
  const parts = {
    rest: find((props) => props.src?.includes('cat-rest')),
    paw: find((props) => props.src?.includes('cat-paw')),
    place: find((props) => props.style?.width === 30),
    body: find((props) => props.className === 'relative h-full w-full'),
    hearts: find((props) => props.className === 'absolute inset-0' && props.src === undefined),
  };
  const nodes = {};
  for (const [name, props] of Object.entries(parts)) {
    nodes[name] = paintable(name);
    props.ref.current = nodes[name];
  }
  return { html, parts, nodes };
}
const mouse = (target, patch = {}) => ({ pointerType: 'mouse', clientX: 100, clientY: 50, button: 0, target, ...patch });

test('CatCursor: on any other cursor it draws nothing and touches nothing', async () => {
  for (const id of ['contrast', 'system', 'pink']) {
    const browser = fakeBrowser();
    cursor = id;
    assert.equal(draw(el(CatCursor)), '');
    await inBrowser(browser, async () => {
      runEffects();
      assert.deepEqual(browser.listeners, []);
      assert.deepEqual(browser.root.dataset, {});
    });
  }
});
test('CatCursor: on CAT it draws the two cats, hidden until a pointer moves, on a layer that takes no pointer', () => {
  cursor = 'cat';
  const { html, parts } = drawnCat();
  assert.match(html, /<div aria-hidden="true" class="[^"]*pointer-events-none[^"]*fixed/);
  assert.ok(existsSync(join(ROOT, parts.rest.src)), 'the resting cat is a real file');
  assert.ok(existsSync(join(ROOT, parts.paw.src)), 'the paw is a real file');
  assert.match(html, /<div class="invisible absolute left-0 top-0" style="width:30px;height:30px">/);
  assert.match(html, new RegExp(`src="${parts.paw.src}"[^>]*class="invisible`), 'the paw is down at first');
  assert.equal(parts.rest.alt, '');
});
test('CatCursor: a phone with no fine pointer keeps its own behaviour', async () => {
  cursor = 'cat';
  const browser = fakeBrowser({ fine: false });
  drawnCat();
  await inBrowser(browser, async () => {
    runEffects();
    assert.deepEqual(browser.listeners, []);
    assert.deepEqual(browser.root.dataset, {}, 'the pointer stays visible');
  });
});
test('CatCursor: running, the page hides the pointer by the mark globals.css reads; unmounted, the mark and every listener go', async () => {
  cursor = 'cat';
  const browser = fakeBrowser();
  drawnCat();
  await inBrowser(browser, async () => {
    const stop = runEffects();
    assert.equal(browser.root.dataset.catCursor, '');
    assert.ok(browser.listeners.length > 0);
    stop();
    assert.deepEqual(browser.root.dataset, {});
    assert.deepEqual(browser.listeners.map((entry) => entry.type), []);
  });
  assert.match(readFileSync(join(ROOT, 'app/globals.css'), 'utf8'), /:root\[data-cat-cursor\],\s*:root\[data-cat-cursor\] \*\s*\{\s*cursor: none !important;/);
});
test('CatCursor: follows the mouse by its ear, not a touch; the paw comes up over a live control and it hides over a field or an embed', async () => {
  cursor = 'cat';
  const browser = fakeBrowser();
  const { nodes } = drawnCat();
  await inBrowser(browser, async () => {
    const stop = runEffects();
    browser.fire('pointermove', mouse(new FakeElement('div'), { pointerType: 'touch' }));
    assert.equal(nodes.place.style.transform, undefined, 'a touch has no pointer');
    browser.fire('pointermove', mouse(new FakeElement('div')));
    assert.equal(nodes.place.style.transform, 'translate3d(95px, 49px, 0)');
    assert.equal(nodes.place.style.visibility, 'visible');
    browser.fire('pointermove', mouse(new FakeElement('button', { disabled: true })));
    assert.equal(nodes.paw.style.visibility, undefined, 'a disabled key is not a control');
    browser.fire('pointermove', mouse(new FakeElement('button')));
    assert.equal(nodes.paw.style.visibility, 'visible');
    assert.equal(nodes.rest.style.visibility, 'hidden');
    assert.deepEqual(nodes.body.animated, [280], 'the wobble');
    for (const tag of ['input', 'iframe']) {
      browser.fire('pointermove', mouse(new FakeElement('div')));
      assert.equal(nodes.place.style.visibility, 'visible');
      browser.fire('pointermove', mouse(new FakeElement(tag)));
      assert.equal(nodes.place.style.visibility, 'hidden', tag);
    }
    stop();
  });
});
test('CatCursor: a click sends up a heart, a right-click flashes; a press where it has stepped aside sends nothing', async () => {
  cursor = 'cat';
  const browser = fakeBrowser();
  const { nodes } = drawnCat();
  await inBrowser(browser, async () => {
    const stop = runEffects();
    browser.fire('pointerdown', mouse(new FakeElement('div')));
    assert.equal(nodes.hearts.children.length, 0, 'not shown yet');
    browser.fire('pointermove', mouse(new FakeElement('div')));
    browser.fire('pointerdown', mouse(new FakeElement('div')));
    assert.equal(nodes.hearts.children.length, 1);
    assert.deepEqual(nodes.body.animated, [360]);
    browser.fire('pointerdown', mouse(new FakeElement('div'), { button: 2 }));
    assert.equal(nodes.hearts.children.length, 1, 'no heart on a right-click');
    assert.deepEqual(nodes.body.animated, [360, 320]);
    stop();
  });
});
test('CatCursor: under reduced motion the wobble and the heart stop, and the right-click flash stays', async () => {
  cursor = 'cat';
  const browser = fakeBrowser({ still: true });
  const { nodes } = drawnCat();
  await inBrowser(browser, async () => {
    const stop = runEffects();
    browser.fire('pointermove', mouse(new FakeElement('button')));
    assert.equal(nodes.paw.style.visibility, 'visible', 'the paw is a picture swap, not motion');
    browser.fire('pointerdown', mouse(new FakeElement('button')));
    assert.deepEqual(nodes.body.animated, []);
    assert.equal(nodes.hearts.children.length, 0);
    browser.fire('pointerdown', mouse(new FakeElement('button'), { button: 2 }));
    assert.deepEqual(nodes.body.animated, [320]);
    stop();
  });
});

// --- StreamArtShelf
const ADMIN = { id: SITE_ACCOUNT_ID, displayName: 'House' };
test('StreamArtShelf: reads the pieces, hidden ones only for the house account', async () => {
  const shelf = async () => {
    asked = [];
    const html = draw(el(StreamArtShelf));
    assert.ok(visible(html).includes('READING...'));
    await inBrowser(fakeBrowser(), async () => runEffects());
    await tick();
    return said('listPieces');
  };
  assert.deepEqual(await shelf(), [['listPieces', { includeHidden: false }]]);
  auth = { status: 'signed-in', user: ADMIN };
  assert.deepEqual(await shelf(), [['listPieces', { includeHidden: true }]]);
});
test('StreamArtShelf: an empty shelf and a failed read each say so', () => {
  assert.ok(visible(draw(el(StreamArtShelf), { StreamArtShelf: slots([]) })).includes('NOTHING SAVED YET.'));
  const html = draw(el(StreamArtShelf), { StreamArtShelf: slots(undefined, 'STREAM ART COULD NOT BE READ.') });
  assert.match(openingTag(html, 'STREAM ART COULD NOT BE READ.'), /role="alert"/);
});
test('StreamArtShelf: a piece shows its title, who saved it, how many snapshots and who drew it, with no HIDE for a reader', () => {
  const html = draw(el(StreamArtShelf), { StreamArtShelf: slots([PIECE]) });
  const words = visible(html);
  assert.ok(html.includes('data-stream-art-piece="canvas-1"'));
  for (const word of ['A Saved Canvas', 'SAVED BY', 'Saver', '2 SNAPSHOTS', 'DRAWN BY', 'Artist', '[ OPEN ]']) assert.ok(words.includes(word), word);
  assert.ok(!words.includes('[ HIDE ]') && !words.includes('HIDDEN'));
  assert.ok(visible(draw(el(StreamArtShelf), { StreamArtShelf: slots([{ ...PIECE, snapshotCount: 1 }]) })).includes('1 SNAPSHOT '), 'one is singular');
});
test('StreamArtShelf: the house account can HIDE a piece, and SHOW one hidden', async () => {
  auth = { status: 'signed-in', user: ADMIN };
  draw(el(StreamArtShelf), { StreamArtShelf: slots([PIECE]) });
  press('[ HIDE ]');
  await tick();
  assert.deepEqual(said('setHidden'), [['setHidden', 'canvas-1', true, ADMIN.id]]);
  asked = [];
  const html = draw(el(StreamArtShelf), { StreamArtShelf: slots([{ ...PIECE, canvas: { ...CANVAS, hidden: true } }]) });
  assert.ok(visible(html).includes('HIDDEN'));
  press('[ SHOW ]');
  await tick();
  assert.deepEqual(said('setHidden'), [['setHidden', 'canvas-1', false, ADMIN.id]]);
});
test('StreamArtShelf: OPEN draws the final snapshot and its credit; the timeline waits for its inputs', () => {
  const html = draw(el(StreamArtShelf), { StreamArtShelf: slots([PIECE], undefined, PIECE) });
  assert.ok(html.includes('data-window="A Saved Canvas"'));
  const words = visible(html);
  assert.ok(words.includes('FINAL SNAPSHOT, TAKEN BY Saver'));
  assert.match(openingTag(html, '[ FINAL ]'), /aria-pressed="true"/);
  assert.match(openingTag(html, '[ TIMELINE ]'), /disabled=""/);
});
test('StreamArtShelf: WHO WAS THERE lists everybody and crowns those who held one; with no record, the host', () => {
  let html = draw(el(StreamArtShelf), { StreamArtShelf: slots([PIECE], undefined, undefined, PIECE) });
  assert.ok(html.includes('data-window="WHO WAS THERE :: A Saved Canvas"'));
  assert.match(html, /data-stream-art-person="host-1" data-crowned="yes"/);
  assert.match(html, /data-stream-art-person="guest-1" data-crowned="no"/);
  html = draw(el(StreamArtShelf), { StreamArtShelf: slots([PIECE], undefined, undefined, { ...PIECE, participants: [] }) });
  assert.match(html, /data-stream-art-person="host-1" data-crowned="yes"/);
  assert.ok(!html.includes('guest-1'));
});

// --- WebBridgeKeys
test('WebBridgeKeys: DISCUSS counts the item\'s own thread and opens a window filed under it', () => {
  let html = draw(el(WebDiscussKey, { item: VIDEO }));
  assert.ok(visible(html).includes('[ DISCUSS ]'));
  assert.deepEqual(said('count'), [['count', VIDEO.id]]);
  commentCount = 3;
  html = draw(el(WebDiscussKey, { item: VIDEO, onOpen: () => say('opened') }));
  assert.match(openingTag(html, '[ DISCUSS (3) ]'), /aria-label="Discuss &quot;A Train Film&quot; on the forum \(3 comments\)"/);
  assert.ok(!html.includes('data-comments'), 'no window until it is pressed');
  press('[ DISCUSS (3) ]');
  assert.deepEqual(said('opened'), [['opened']]);
  html = draw(el(WebDiscussKey, { item: VIDEO }), { WebDiscussKey: slots(true) });
  const anchor = webAnchor(VIDEO);
  assert.ok(html.includes(`data-comments="${anchor.id}"`));
  assert.ok(html.includes(`data-comments-label="${anchor.label}"`));
});
// Replaced on purpose 2026-11-06 (SPEC-floating-player.md, part 3): one key for the situation, in place of WATCH/ADD TO ROOM's
// panel and the catalogue's STREAM key. Who may add, and where it goes, is unchanged.
const source = () => ({ link: watchLinkForItem(VIDEO) });
const roomKey = (seedsFor) => draw(el(WatchInRoomKey, { source: source(), playId: 'web:v', title: 'A Train Film' }), seedsFor);
test('WatchInRoomKey: a room is only offered for what can play in one', () => {
  assert.equal(canWatch(VIDEO), true);
  assert.equal(canWatch(PICTURE), false);
  assert.equal(canWatch(FILM), false, 'a media server plays on its own row only');
});
test('WatchInRoomKey: a visitor has no key', () => {
  auth = { status: 'signed-out', user: null };
  assert.equal(roomKey(), '');
});
test('WatchInRoomKey: in no room, it reads WATCH IN ROOM, and a press only opens the menu', () => {
  auth = { status: 'signed-in', user: USER };
  watching = null;
  const html = roomKey();
  assert.match(openingTag(html, '[ WATCH IN ROOM ]'), /aria-haspopup="dialog"/);
  assert.ok(!visible(html).includes('[ ADD TO ROOM ]'), 'one key, never both');
  asked = [];
  press('[ WATCH IN ROOM ]');
  assert.deepEqual(said('goLiveEmpty'), [], 'a stray press starts nothing');
});
// Replaced on purpose 2026-11-16 (list 3, ROOMS item 3): WATCH IN ROOM no longer opens a menu that makes a separate room. It
// puts the video on in your own always-on room and opens that room on WHO CAN JOIN, as GO LIVE does
// (scripts/drive-rooms-perpetual.cjs step 10 drives it). Here, with your room not found yet, it says so and makes nothing.
test('WatchInRoomKey: in no room, a press uses your own room: with it not found yet, it says so, and no other room is made', async () => {
  auth = { status: 'signed-in', user: USER };
  watching = null;
  noMainRoom();
  asked = [];
  roomKey();
  // Updated on purpose 2026-11-16 (list 3, MEDIA, after merging ROOMS): the press sets a timer on `window`, so it runs in the
  // fake browser like every other press that touches the page; it had passed only on a `window` left behind by an earlier case.
  await inBrowser(fakeBrowser(), async () => {
    press('[ WATCH IN ROOM ]');
    await tick();
  });
  assert.deepEqual(said('goLiveEmpty'), [], 'no separate stream room');
  const html = roomKey({ useRoomKey: slots({ kind: 'loading' }) });
  assert.ok(!html.includes('data-window="WATCH IN ROOM"'), 'no menu of its own');
  assert.ok(visible(html).includes('YOUR ROOM IS STILL BEING READ. TRY AGAIN IN A MOMENT.'), visible(html));
});
test('WatchInRoomKey: holding a crown, it reads ADD TO ROOM, and one press goes to the back of the queue', async () => {
  auth = { status: 'signed-in', user: USER };
  watching = { userId: USER.id, roomId: 'room-1', hosting: false };
  watchRead = { room: room(), queue: [{ position: 4 }], crowns: [{ userId: USER.id }] };
  readRoomAnswer = watchRead;
  const html = roomKey();
  assert.ok(visible(html).includes('[ ADD TO ROOM ]') && !visible(html).includes('[ WATCH IN ROOM ]'), 'one key, never both');
  asked = [];
  press('[ ADD TO ROOM ]');
  await tick();
  assert.deepEqual(said('addToQueue'), [['addToQueue', { roomId: 'room-1', link: watchLinkForItem(VIDEO), addedBy: USER.id, position: 5, inQueue: true }]]);
  assert.deepEqual(said('applyLocalChange'), [['applyLocalChange', 'room-1', { kind: 'refresh' }]]);
});
test('WatchInRoomKey: in somebody else\'s room with no crown, it goes on your own list', async () => {
  auth = { status: 'signed-in', user: USER };
  watching = { userId: USER.id, roomId: 'room-1', hosting: false };
  watchRead = { room: room(), queue: [], crowns: [] };
  readRoomAnswer = watchRead;
  roomKey();
  asked = [];
  press('[ ADD TO ROOM ]');
  await tick();
  assert.equal(said('addToQueue')[0][1].inQueue, false);
});
test('WatchInRoomKey: a crowns-only room you hold no crown in takes nothing, so the key starts your own', () => {
  auth = { status: 'signed-in', user: USER };
  watching = { userId: USER.id, roomId: 'room-1', hosting: false };
  watchRead = { room: room({ addMode: 'crowns' }), queue: [], crowns: [] };
  assert.ok(visible(roomKey()).includes('[ WATCH IN ROOM ]'));
});
test('WatchInRoomKey: a room gone quiet takes nothing', async () => {
  auth = { status: 'signed-in', user: USER };
  watching = { userId: USER.id, roomId: 'room-1', hosting: true };
  watchRead = { room: room({ hostId: USER.id }), queue: [], crowns: [] };
  readRoomAnswer = { ...watchRead, room: room({ hostId: USER.id, updatedAt: ago(600) }) };
  roomKey();
  asked = [];
  press('[ ADD TO ROOM ]');
  await tick();
  assert.deepEqual(said('addToQueue'), []);
});

// --- LostAccountWindow
test('LostAccountWindow: the server draws nothing, because only a browser can know', () => {
  assert.equal(draw(el(LostAccountWindow)), '');
});

// --- WebMediaRow
const mediaServer = (id) => [SERVER_ONE, SERVER_TWO].find((server) => server.id === id);
// Updated on purpose 2026-11-06 (Luke): a row's servers are lines in its WATCH list, each with its own PLAY, so these draw the list open.
const row = (item, seedsFor = {}) => draw(el(WebMediaRow, { item, titleId: 'row-title' }), { WatchList: slots(true), ...seedsFor });
const rowPhase = (phase) => ({ WebMediaRow: (initial) => (initial === 'closed' ? phase : undefined) });

test('WebMediaRow: a film says what it is and offers each server, and nothing from a server loads before PLAY', () => {
  const html = row(FILM);
  const words = visible(html);
  assert.match(html, /id="row-title"/);
  for (const word of ['A Long Film', '2014 · 169 MIN · SCIENCE FICTION', 'Prelinger', 'THIS WEBSITE USES TMDB AND THE TMDB APIS', '[ WATCH · 2 ▴ ]', '[ ▶ ON OWED ONE ]', '[ ▶ ON OWED TWO ]']) assert.ok(words.includes(word), word);
  assert.ok(!html.includes('<iframe'));
  assert.ok(!html.includes('owed-one.test'), 'no address of the server on the page yet');
});
test('WebMediaRow: its WATCH key starts shut, with no line of any server showing', () => {
  const words = visible(draw(el(WebMediaRow, { item: FILM, titleId: 'row-title' })));
  assert.ok(words.includes('[ WATCH · 2 ▾ ]'), words);
  assert.ok(!words.includes('[ ▶ ON OWED ONE ]'));
});
test('WebMediaRow: with the list shut, a playing server video has no box here, so it floats', async () => {
  await playRow(FILM);
  assert.ok(row(FILM).includes('data-player-box='), 'list open: its box');
  assert.ok(!draw(el(WebMediaRow, { item: FILM, titleId: 'row-title' }), { WatchList: slots(false) }).includes('data-player-box='), 'list shut: no box');
  floating.closeFloating();
});
test('WatchList: back with a free copy playing, it opens once; after that, shutting it stays shut', () => {
  const { WatchList } = require('./owed-render/components/KinoSources.js');
  const copy = { platform: 'internet_archive', id: 'a-free-copy', publicDomain: false };
  const list = (seeds) => visible(draw(el(WatchList, { sources: { watch: null, free: [copy] }, title: 'A Film', audio: null }), seeds));
  assert.ok(list({}).includes('[ WATCH · 1 ▾ ]'), 'nothing playing: shut');
  floating.playFloating({ id: 'kino-free:internet_archive:a-free-copy', title: 'A Film', shape: 'video', player: { kind: 'frame', src: 'https://archive.org/embed/a-free-copy', frameTitle: 'x', referrerPolicy: 'no-referrer', sandbox: '', allow: '', allowFullScreen: true, timeFrom: null } });
  try {
    assert.ok(list({}).includes('[ WATCH · 1 ▴ ]'), 'copies first known with one playing: open');
    assert.ok(list({ WatchList: slots(false, true) }).includes('[ WATCH · 1 ▾ ]'), 'already looked, and shut by the reader: stays shut while it plays');
  } finally {
    floating.closeFloating();
  }
});
// (2026-12-25: 92b732917 counted four embeds that may not have the title, so WATCH said 6 for a film with 2 servers.)
test('WatchList: the number never counts an embed nobody knows to play, and does not jump while VidSrc is asked', () => {
  const { WatchList } = require('./owed-render/components/KinoSources.js');
  const list = (state, serverCount, tmdbId = 603) =>
    visible(
      draw(el(WatchList, { sources: null, title: 'A Film', audio: null, serverCount, vidsrc: { kinoTitle: { type: 'movie', tmdbId: 603 } } }), {
        WatchList: slots(true),
        useVidsrcAvailable: slots(state === 'loading' ? null : { type: 'movie', tmdbId, state }),
      }),
    );
  // Updated on purpose 2026-12-26 (Luke: "we need some extra sources"): VIDLINK and NONTONGO always listed (no availability check), so
  // VidSrc-loading or -unavailable still shows the 2 fallback sources alongside the servers.
  assert.ok(list('loading', 2).includes('[ WATCH · 4 '), 'still asking: the two servers plus the two fallback sources');
  assert.ok(!list('loading', 2).includes('VIDSRC'), 'still asking: VidSrc not offered yet');
  assert.ok(list('loading', 2).includes('VIDLINK') && list('loading', 2).includes('NONTONGO'), 'still asking: fallback sources listed');
  assert.ok(list('unavailable', 2).includes('[ WATCH · 4 ') && !list('unavailable', 2).includes('VIDSRC'), 'VidSrc has not got it: the two servers plus two fallback sources');
  assert.ok(!list('unavailable', 2).includes('NO SERVER HAS THIS.'), 'two servers have it');
  assert.ok(list('available', 2).includes('[ WATCH · 5 ') && list('available', 2).includes('▶ VIDSRC'), 'VidSrc has it: listed and counted alongside fallback sources');
  assert.ok(list('available', 2, 604).includes('[ WATCH · 4 ') && !list('available', 2, 604).includes('VIDSRC'), 'the answer kept is about another title: still asking, fallback sources still listed');
  assert.ok(list('loading', 0).includes('[ WATCH · 2 '), 'no servers, VidSrc loading: the two fallback sources still shown');
  assert.ok(list('unavailable', 0).includes('[ WATCH · 2 ') && !list('unavailable', 0).includes('VIDSRC'), 'nobody has it and VidSrc unavailable: fallback sources still listed as alternatives');
  assert.ok(!list('unavailable', 0).includes('NO SERVER HAS THIS.'), 'NO SERVER HAS THIS. does not show when fallback sources are listed');
  for (const dead of ['2EMBED', 'EMBED.SU', 'MULTIEMBED', 'AUTOEMBED']) assert.ok(!list('available', 2).includes(dead), `${dead} is not offered: it can't play here`);
});
test('WatchList: best first: the server on top while it has the pick, under VidSrc when it has not; fallback sources after VidSrc', () => {
  const { WatchList } = require('./owed-render/components/KinoSources.js');
  const order = (serversLast) => {
    const html = visible(draw(el(WatchList, { sources: null, title: 'A Show', audio: null, serverCount: 1, serversLast, servers: el('p', null, 'HIS SERVER'), vidsrc: { kinoTitle: { type: 'tv', tmdbId: 603 }, season: 1, episode: 2 } }), { WatchList: slots(true), useVidsrcAvailable: slots({ type: 'tv', tmdbId: 603, state: 'available' }) }));
    assert.ok(html.includes('▶ VIDSRC S1E2') && html.includes('HIS SERVER'), 'both listed, the episode named');
    assert.ok(html.includes('VIDLINK') && html.includes('NONTONGO'), 'fallback sources listed');
    assert.ok(html.indexOf('▶ VIDSRC') < html.indexOf('VIDLINK'), 'VidSrc before fallback sources (best quality first)');
    return html.indexOf('HIS SERVER') < html.indexOf('▶ VIDSRC');
  };
  assert.equal(order(false), true);
  assert.equal(order(true), false);
});
test('VidSrc: its player gets the picked episode and no sandbox, which it refuses to start in', () => {
  const { floatingForLink } = require('./owed-render/lib/watch/own-screen.js');
  const { vidsrcTvEmbed } = require('./owed-render/lib/web/vidsrc-embeds.js');
  const url = vidsrcTvEmbed(12609, 1, 2);
  assert.equal(url, 'https://vidsrc.sh/embed/tv/12609/1/2');
  const entry = floatingForLink({ url, kind: 'embed', title: 'x' }, 'x', 'https://debaser.site');
  assert.equal(entry.player.src, url);
  assert.equal(entry.player.sandbox, undefined);
});
test('WebMediaRow: third-party words are text, never markup', () => {
  const html = row({ ...FILM, title: '<img src=x onerror=alert(1)>' });
  assert.ok(!html.includes('<img src=x'));
  assert.ok(visible(html).includes('<img src=x onerror=alert(1)>'));
  assert.ok(html.includes('&lt;b&gt;not markup&lt;/b&gt;'));
});
test('WebMediaRow: PLAY asks our own route whether that server answers, before anything loads', async () => {
  const seen = [];
  const realFetch = global.fetch;
  global.fetch = async (url) => {
    seen.push(url);
    return { ok: true, json: async () => ({ up: true }) };
  };
  try {
    row(FILM);
    press('[ ▶ ON OWED ONE ]');
    await tick();
    await tick();
  } finally {
    global.fetch = realFetch;
  }
  assert.deepEqual(seen, ['/api/web/media/ping?server=owed_one']);
  floating.closeFloating();
});
/** Presses a server row's PLAY with its server answering, as far as the player starting. */
async function playRow(item) {
  // Updated on purpose 2026-11-16 (list 3, ROOMS item 2): a server row's PLAY opens your own room when you have one, as a
  // MEDIA video does (scripts/drive-rooms-perpetual.cjs step 11); these tests are about the row's own player, so no room.
  noMainRoom();
  const realFetch = global.fetch;
  global.fetch = async () => ({ ok: true, json: async () => ({ up: true }) });
  try {
    row(item);
    press('[ ▶ ON OWED ONE ]');
    await tick();
    await tick();
  } finally {
    global.fetch = realFetch;
  }
}
// Updated on purpose 2026-11-05 (SPEC-floating-player.md): the row keeps a reserved box and the player is in the site's
// one layer, FloatingPlayer.tsx, so it never reloads as the reader walks the site. The frame's rules are unchanged.
test('WebMediaRow: playing, the server\'s own player in a sandboxed frame that sends no referrer, with CLOSE in place of PLAY', async () => {
  await playRow(FILM);
  const html = row(FILM);
  const src = mediaPlayUrl(mediaServer('owed_one'), FILM.media, {});
  assert.equal(src, 'https://owed-one.test/play/movie/157336');
  assert.ok(!html.includes('<iframe'), 'the row draws a box, not a frame');
  assert.ok(html.includes('data-player-box="media:owed_one-film-1"') || html.includes('data-player-box="media:'), 'the reserved box');
  assert.ok(visible(html).includes('[ PIP ]'));
  const frame = /<iframe[^>]*>/.exec(draw(el(FloatingPlayer)))?.[0];
  assert.ok(frame, 'the player frame');
  assert.ok(frame.includes(`src="${src}"`));
  assert.ok(frame.includes('referrerPolicy="no-referrer"'));
  assert.ok(frame.includes(`sandbox="${mediaServers.playerSandbox(SERVER_ONE)}"`));
  assert.ok(mediaServers.playerSandbox(SERVER_ONE).length > 0);
  assert.ok(visible(html).includes('[ ■ CLOSE ]') && !visible(html).includes('[ ▶ ON OWED ONE ]'));
  assert.ok(visible(html).includes('[ ▶ ON OWED TWO ]'), 'the other server can still be chosen');
  row(FILM);
  press(`Close the player for "${FILM.title}"`);
  assert.equal(floating.floatingState().entry, null, 'CLOSE stops it');
  assert.equal(draw(el(FloatingPlayer)), '', 'and nothing of the server is left on the page');
  assert.ok(visible(row(FILM)).includes('[ ▶ ON OWED ONE ]'));
});
test('WebMediaRow: back on the page with its video still playing, it draws what it had picked', async () => {
  await playRow(SHOW);
  const entry = floating.floatingState().entry;
  floating.closeFloating();
  floating.playFloating({ ...entry, details: { ...entry.details, season: 2, episode: 1 } });
  assert.ok(visible(row(SHOW)).includes('PLAYING: SEASON 2 · EPISODE 1'));
  floating.closeFloating();
});
test('WebMediaRow: a server not answering says so in plain words and offers the next, or says there is none', () => {
  let html = row(FILM, rowPhase('down'));
  assert.ok(visible(html).includes('OWED ONE IS NOT ANSWERING.'));
  assert.ok(visible(html).includes('[ TRY OWED TWO ]'));
  assert.ok(visible(html).includes('[ ▶ ON OWED ONE ]') && !visible(html).includes('[ ■ CLOSE ]'), 'a server that did not answer can be pressed again, with nothing to close');
  assert.ok(visible(draw(el(WebMediaRow, { item: FILM, titleId: 'row-title' }), rowPhase('down'))).includes('OWED ONE IS NOT ANSWERING.'), 'and it says so with the list shut too');
  assert.ok(!html.includes('<iframe'));
  html = row({ ...FILM, media: { ...FILM.media, copies: [{ server: 'owed_one' }] } }, rowPhase('unasked'));
  assert.ok(visible(html).includes('COULD NOT REACH OWED ONE. TRY AGAIN.'));
  assert.ok(visible(html).includes('NO OTHER SERVER HAS IT.'));
});
test('WebMediaRow: a show picks season and episode; a server without that episode cannot be pressed, and says why', async () => {
  const html = row(SHOW);
  const words = visible(html);
  for (const word of ['SEASON 1', 'SEASON 2', 'EPISODE 1', 'EPISODE 2', 'PICKED: SEASON 1 · EPISODE 1', '[ ▶ ON OWED ONE ]', '[ OWED TWO: NOT THIS EPISODE ]', '[ WHOLE SERIES ]']) assert.ok(words.includes(word), word);
  assert.match(openingTag(html, '[ OWED TWO: NOT THIS EPISODE ]'), /disabled=""/);
  await playRow(SHOW);
  assert.equal(floating.floatingState().entry.player.src, 'https://owed-one.test/play/tv/1399/1/1');
  floating.closeFloating();
});
test('WebMediaRow: KinoRow, TMDB\'s details and its link, its real seasons only; no "NO SERVER" because embed sources cover it', () => {
  const html = draw(el(KinoRow, { item: KINO, titleId: 'kino-title' }));
  const words = visible(html);
  // Updated on purpose 2026-11-14 (Luke's list M8): the TMDB link is the small ↗ in the poster's corner.
  // (2026-12-25, dc7fa8529+92b732917: "NO SERVER HAS THIS." hidden for any KINO item with a TMDB ID, because VidSrc and
  // fallback embed sources can play it. Luke: "no server has this needs to be removed next to titles that are actually available".)
  for (const word of ['A Film Nobody Holds', 'SHOW', 'DRAMA', 'SEASON 1', 'EPISODE 8', 'NOT ENDORSED, CERTIFIED, OR OTHERWISE APPROVED BY TMDB.']) assert.ok(words.includes(word), word);
  assert.ok(!words.includes('NO SERVER HAS THIS.'), 'a KINO title with a TMDB ID does not say NO SERVER: embed sources cover it');
  // (Its seasons are a picker since VIDSRC, 2026-12-23, no longer a line of words.)
  for (const word of ['SEASON 0', 'EPISODE 9']) assert.ok(!words.includes(word), word + ': the specials are not a season here, and a season has no more episodes than TMDB says');
  assert.match(html, /<a href="https:\/\/www\.themoviedb\.org\/movie\/603"[^>]*aria-label="&quot;A Film Nobody Holds&quot; on TMDB \(opens a new tab\)"[^>]*data-thumb-open/);
  assert.equal(isKinoRow(KINO), true);
  assert.equal(isMediaRow(KINO), false);
  assert.equal(isMediaRow(FILM), true);
  assert.equal(isKinoRow(VIDEO), false);
});

// --- WebSiteFiles
test('WebSiteFiles: no matches, nothing at all', () => {
  assert.equal(draw(el(WebSiteFiles, { matches: [] })), '');
});
test('WebSiteFiles: a track names itself and its server, plays in the bar, and links to the catalogue', () => {
  const audio = file('audio');
  const html = draw(el(WebSiteFiles, { matches: [audio] }));
  const words = visible(html);
  for (const word of ['FROM DEBASER.SITE :: 1 FILE', 'Trains audio', 'Luke', 'AUDIO', '2026-10-02', '3:30', 'DEBASER.SITE', '[ ▶ PLAY ]']) assert.ok(words.includes(word), word);
  assert.ok(!words.includes('1 FILES'));
  assert.ok(html.includes(`href="${siteFileHref(audio)}"`));
  press('Play "Trains audio" in the music player');
  assert.deepEqual(said('play'), [['play', audio.item.src, '/media']]);
});
test('WebSiteFiles: no credit falls back to who filed it', () => {
  assert.ok(visible(draw(el(WebSiteFiles, { matches: [file('audio', { credit: '' })] }))).includes('Uploader'));
});
test('WebSiteFiles: a video loads no player until asked, and only a signed-in reader can stream it', () => {
  const video = file('video');
  let html = draw(el(WebSiteFiles, { matches: [video] }));
  assert.ok(!html.includes('<video'));
  assert.ok(visible(html).includes('[ WATCH IN ROOM ]'), 'signed in, in no room: it can start one');
  // Updated on purpose 2026-11-05 (SPEC-floating-player.md): a box in the row, the <video> in the one layer.
  // And 2026-11-16 (SPEC-rooms-perpetual.md): held as a reader without a main room in hand, as in the WebStream case.
  noMainRoom();
  press(`Play "${video.item.title}" here`);
  html = draw(el(WebSiteFiles, { matches: [video] }));
  assert.ok(!html.includes('<video') && html.includes(`data-player-box="file:${video.item.id}"`));
  assert.ok(visible(html).includes('[ ■ CLOSE ]') && visible(html).includes('[ PIP ]'));
  assert.match(draw(el(FloatingPlayer)), new RegExp(`<video[^>]*src="${video.item.src}"`));
  draw(el(WebSiteFiles, { matches: [video] }));
  press(`Close the player for "${video.item.title}"`);
  assert.equal(floating.floatingState().entry, null);
  auth = { status: 'signed-out', user: null };
  assert.ok(!visible(draw(el(WebSiteFiles, { matches: [video] }))).includes('[ WATCH IN ROOM ]'), 'a visitor has no room key');
});
test('WebSiteFiles: a picture opens larger when asked, and shows no PLAY', () => {
  const image = file('image');
  let html = draw(el(WebSiteFiles, { matches: [image] }));
  assert.ok(visible(html).includes('[ VIEW ]'));
  assert.ok(!visible(html).includes('PLAY'));
  assert.equal((html.match(/<img/g) ?? []).length, 1, 'the thumbnail only');
  html = draw(el(WebSiteFiles, { matches: [image] }), { SiteFileRow: slots(true) });
  assert.ok(visible(html).includes('[ ■ CLOSE ]'));
  assert.equal((html.match(/<img/g) ?? []).length, 2, 'and the larger one');
});
test('WebSiteFiles: a long list stops at the limit behind ALL n FILES, which shows the rest', () => {
  const many = Array.from({ length: SITE_FILES_SHOWN + 3 }, (_, index) => ({ ...file('audio'), item: { ...file('audio').item, id: `f${index}`, title: `Track ${index}` } }));
  let html = draw(el(WebSiteFiles, { matches: many }));
  const rows = (markup) => (markup.match(/data-site-file="/g) ?? []).length;
  assert.equal(rows(html), SITE_FILES_SHOWN);
  assert.ok(visible(html).includes(`[ ALL ${many.length} FILES ]`));
  html = draw(el(WebSiteFiles, { matches: many }), { WebSiteFiles: slots(true) });
  assert.equal(rows(html), many.length);
  assert.ok(!visible(html).includes('[ ALL'));
});

// --- WebStream
/** The list as it stands once these rows have arrived and nobody is being waited on. */
// Updated on purpose 2026-12-04 (R1204-10 step 2): the list and what is being asked are held by the search hook the page
// calls (app/lib/web/use-media-search.ts, useMediaSearch), so the same seed starts them there too.
/** The same, with the card's three dots already pressed (its second `useState` in useMediaRow is moreOpen). */
const arrivedOpen = (items) => ({ ...arrived(items), useMediaRow: slots(undefined, true) });
const arrived = (items, order = { kind: 'date', dir: 'desc' }) => {
  const seed = (initial) => {
    if (initial && typeof initial === 'object' && 'shown' in initial && 'held' in initial) return arrive(emptyLive(order), items);
    if (Array.isArray(initial) && initial.length > 0) return [];
    return undefined;
  };
  return { WebStream: seed, useMediaSearch: seed };
};

test('WebStream: the plain stream draws the search box and every filter, says it is reading, and asks only the saved stream', async () => {
  const html = draw(el(WebStream));
  const words = visible(html);
  assert.ok(html.includes('role="search"') && html.includes('id="web-search"'));
  // Updated on purpose 2026-11-13 (Luke: "expandable, organised and much clearer"): the filters are folding sections
  // with plain headings and one line of what is chosen; shut, their keys are still drawn (hidden).
  for (const group of ['WHERE FROM', 'WHAT KIND', 'ORDER', 'MOOD SEARCH', 'OPTIONS', 'READING MEDIA...', '[ YOUTUBE ]', '[ STREAM ART ]']) assert.ok(words.includes(group), group);
  // Updated on purpose 2026-11-14 ("more space efficient"): every filter is a labelled row of keys, all shown once FILTERS
  // opens; a key that is on reads without its brackets, as every pressed key on the site does.
  assert.match(openingTag(html, 'OFF</button'), /aria-pressed="true"/, 'MOOD SEARCH starts OFF');
  assert.match(openingTag(html, '[ ON ]'), /aria-pressed="false"/);
  assert.match(openingTag(html, 'ALL SOURCES</button'), /aria-pressed="true"/, 'SOURCE starts on ALL');
  assert.ok(!words.includes('[ RESET FILTERS ]'), 'nothing to reset yet');
  // Updated on purpose 2026-11-14 (Luke: "Remove both"): MEDIA has no CLEAR key; RESET FILTERS is the one way back.
  assert.ok(!words.includes('[ CLEAR ]'), 'no CLEAR key');
  assert.ok(!html.includes('data-imdb-key'), 'no IMDB key: films and shows are KINO under WHERE FROM');
  await inBrowser(fakeBrowser(), async () => runEffects());
  await tick();
  // Updated on purpose 2026-11-17 (SPEC-media-feed-v2.md, Luke: "All A"): plain /media is the ranked default feed, which
  // weighs every saved row, so the whole stream is read once a visit (use-feed-signals.ts `useStreamPool`) besides the
  // list's own first page. Still only the saved stream: no live source, no search.
  assert.deepEqual(said('listItems').length, 2);
  assert.deepEqual(said('searchEverywhere'), []);
  assert.deepEqual(said('searchItems'), []);
});
test('WebStream: a search in the address fills the box and asks the stream and every live source, never KINO unasked', async () => {
  address = 'q=trains';
  const browser = fakeBrowser();
  const html = draw(el(WebStream));
  assert.match(html, /<input[^>]*id="web-search"[^>]*value="trains"/);
  assert.ok(visible(html).includes('ASKING: THE STREAM'));
  assert.ok(!visible(html).includes('[ CLEAR ]'), 'no CLEAR key even with a search in the box (Luke, 2026-11-14)');
  await inBrowser(browser, async () => {
    const stop = runEffects();
    await tick();
    assert.ok(browser.listeners.length > 0, 'it listens for the reader, to stop rows moving under them');
    stop();
    assert.deepEqual(browser.listeners, []);
  });
  assert.deepEqual(said('searchItems'), [['searchItems', 'trains']]);
  const live = said('searchEverywhere').map((call) => call[1]);
  assert.deepEqual([...live].sort(), [...sourcesToAsk({ source: 'all', type: 'all' }).live].sort());
  assert.ok(live.includes('youtube') && live.includes('internet_archive'));
  assert.ok(!live.includes('kino'), 'an ALL search never fills up with TMDB');
});
test('WebStream: SOURCE in the address presses that key and asks that source alone', async () => {
  address = 'q=trains&in=kino';
  const html = draw(el(WebStream));
  // Updated on purpose 2026-11-14: a key that is on reads without its brackets (the top row's KINO and WHERE FROM's KINO).
  assert.match(openingTag(html, 'KINO</button'), /aria-pressed="true"/);
  assert.match(openingTag(html, '[ ALL SOURCES ]'), /aria-pressed="false"/);
  assert.ok(visible(html).includes('[ RESET FILTERS ]'), 'a filter set: RESET shows');
  await inBrowser(fakeBrowser(), async () => {
    runEffects();
    await tick();
  });
  assert.deepEqual(said('searchEverywhere'), [['searchEverywhere', 'kino', 'trains']]);
});
test('WebStream: a filter key writes itself into the box and the address, and searches', async () => {
  address = 'q=trains';
  draw(el(WebStream));
  const browser = fakeBrowser();
  await inBrowser(browser, async () => {
    press('Source: YOUTUBE');
    await tick();
  });
  assert.ok(said('searchEverywhere').some((call) => call[1] === 'youtube' && call[2] === 'trains'));
  assert.ok(!said('searchEverywhere').some((call) => call[1] === 'internet_archive'));
  assert.equal(browser.addresses.length, 1);
  assert.match(browser.addresses[0], /in=youtube/);
  assert.match(browser.addresses[0], /q=trains/);
});
test('WebStream: ?art=1 is the saved shelf in place of the stream', () => {
  address = 'art=1';
  const html = draw(el(WebStream));
  assert.ok(html.includes('data-stream-art'));
  assert.match(openingTag(html, '[ STREAM ART ]'), /aria-pressed="true"/);
  assert.ok(!visible(html).includes('READING MEDIA'));
});
test('WebStream: a row names its source, its words as text, and links only where its address passes; no player until asked', () => {
  // Updated on purpose 2026-11-16 (list 3, MEDIA): plain /media is the default feed since fccc05e (SPEC-media-feed.md), which
  // draws no rows until its first block is ready; NEWEST FIRST shows the saved stream as it is, so the row itself is tested.
  address = 'sort=date';
  const also = { ...VIDEO, id: 'vimeo:123', platform: 'vimeo', externalId: '123', url: 'https://vimeo.com/123', title: 'A Train Film' };
  const html = draw(el(WebStream), arrived([{ ...VIDEO, alsoOn: [also] }]));
  const words = visible(html);
  // Updated on purpose 2026-11-14 (Luke's list M5-M11): OPEN is a small ↗ in the picture's corner, DISCUSS is the pen alone,
  // PLAY is the first half of one key, and the other copies fold open under `[ ALSO ON ▾ ]` (drawn, hidden, while shut).
  // Updated on purpose 2026-11-16 (Luke: "only play and queue, with an arrow on the same row beside them that reveals the rest
  // of the options"): the pen and ALSO ON wait behind the row's arrow, which starts folded.
  // Updated on purpose 2026-11-17 (list 4, MEDIACARD; Luke: "with the source also only showing on expansion"): the facts are
  // VIDEO · DATE; YOUTUBE, and the other copies (`[ VIMEO ↗ ]`), wait in the area the arrow opens (`▾`), drawn only once open.
  // Updated on purpose 2026-11-20 (MEDIADETAILS, Luke: "make grid view default view in media page too"): the server draws GRID
  // now, whose key holds the arrow (`[ ▶ PLAY│+ QUEUE│▾ ]`), and whose card leaves the description to DETAILS.
  for (const word of ['A Train Film', 'Prelinger', 'YOUTUBE', '···']) assert.ok(words.includes(word), `${word} in: ${words.slice(words.indexOf('A Train Film'), words.indexOf('A Train Film') + 200)}`);
  // The row alone: the page's own WHERE FROM keys name YOUTUBE too.
  const rowAt = html.lastIndexOf('<li', html.indexOf('A Train Film'));
  const rowWords = visible(html.slice(rowAt, html.indexOf('</li>', rowAt)));
  assert.ok(rowAt >= 0 && rowWords.includes('Prelinger') && html.slice(rowAt, html.indexOf('</li>', rowAt)).includes('title="2026-10-01'), 'the row is found, its whole date on hover: ' + rowWords.slice(0, 300));
  // Updated on purpose 2026-12-16 (MEDIA redesign phase 1, Luke: source and kind always shown): the source is on the facts line; the other copies still wait behind the arrow.
  assert.ok(rowWords.includes('YOUTUBE') && !rowWords.includes('[ VIMEO ↗ ]'), 'where it is from shows on the facts line; the other copies wait behind the arrow');
  assert.ok(html.includes('data-more-keys="shut"'), 'the row has its arrow');
  assert.ok(!words.includes('[ ✎ ]') && !words.includes('[ ALSO ON ▾ ]'), 'the rest waits behind it');
  // Updated on purpose 2026-11-20 (MEDIADETAILS): the corner is DETAILS' `i`, named for a screen reader; the window, and its
  // GO TO, are drawn only once it is pressed; no why-line on the card.
  assert.match(html, /<button[^>]*aria-label="More for &quot;A Train Film&quot;"[^>]*data-card-dots|<button[^>]*data-card-dots[^>]*aria-label="More for &quot;A Train Film&quot;"/, 'the three dots, and they say what they open');
  assert.ok(!html.includes('data-thumb-open') && !html.includes('data-details') && !html.includes('data-why'), 'no ↗, no window until asked, no why-line');
  // Updated on purpose 2026-11-17 (MEDIACARD): they sit in the area the arrow opens, which is drawn only once open.
  assert.ok(!/<div id="[^"]*-also"/.test(html) && !/-more"/.test(html), 'the other copies are folded until asked for');
  assert.ok(html.includes(`src="https://i.ytimg.com/vi/${YT_ID}/hqdefault.jpg"`) && html.includes('referrerPolicy="no-referrer"'));
  assert.ok(!html.includes('not markup'), "a GRID card leaves the platform's description to DETAILS (drive-media-details: plain text there)");
  assert.ok(!html.includes('<iframe'), 'nothing from the platform loads until the reader asks');
  assert.ok(!words.includes('NOTHING YET'));
});
test('WebStream: a hostile address is dropped: no link, no picture and no player', () => {
  // Updated on purpose 2026-11-16 (list 3, MEDIA): plain /media is the default feed since fccc05e (SPEC-media-feed.md), which
  // draws no rows until its first block is ready; NEWEST FIRST shows the saved stream as it is, so the row itself is tested.
  address = 'sort=date';
  const html = draw(el(WebStream), arrived([{ ...VIDEO, url: 'https://evil.invalid/x', thumbnailUrl: 'javascript:alert(1)', embedUrl: 'https://evil.invalid/embed/abcdefghijk' }]));
  assert.ok(visible(html).includes('A Train Film'));
  assert.ok(!html.includes('evil.invalid') && !html.includes('javascript:'));
  assert.ok(!html.includes('data-thumb-open') && !visible(html).includes('▶ PLAY'));
});
// Updated on purpose 2026-11-05 (SPEC-floating-player.md): the player is in the site's one layer, and YouTube is also asked
// to say where it has got to (enablejsapi, origin). The sandbox, referrer and autoplay rules are unchanged.
// Updated on purpose 2026-11-16 (SPEC-rooms-perpetual.md): with a main room in hand, PLAY opens it instead (driven by
// scripts/drive-rooms-perpetual.cjs). The keeper mounted by an earlier case leaves one here, so this case lets go of it:
// it holds the row and the frame as a reader without a main room (a signed-out visitor's browser room) gets them.
test('WebStream: PLAY opens the platform\'s own sandboxed player; only YouTube is told our origin', async () => {
  // Updated on purpose 2026-11-16 (list 3, MEDIA): plain /media is the default feed since fccc05e (SPEC-media-feed.md), which
  // draws no rows until its first block is ready; NEWEST FIRST shows the saved stream as it is, so the row itself is tested.
  address = 'sort=date';
  await inBrowser(fakeBrowser(), async () => {
    noMainRoom();
    draw(el(WebStream), arrivedOpen([VIDEO]));
    press(`Play "${VIDEO.title}" (loads the YOUTUBE player)`);
    let html = draw(el(WebStream), arrivedOpen([VIDEO]));
    assert.ok(!html.includes('<iframe'), 'the row draws a box, not a frame');
    assert.ok(visible(html).includes('■ CLOSE') && visible(html).includes('[ PIP ]'));
    assert.ok(html.includes(`data-player-box="web:${VIDEO.id}"`));
    let frame = /<iframe[^>]*>/.exec(draw(el(FloatingPlayer)))?.[0];
    assert.ok(frame, 'the player frame');
    assert.ok(frame.includes(`src="https://www.youtube-nocookie.com/embed/${YT_ID}?autoplay=1&amp;enablejsapi=1&amp;origin=https%3A%2F%2Fdebaser.site"`), frame);
    assert.ok(frame.includes('sandbox="allow-scripts allow-same-origin"'));
    assert.ok(frame.includes('referrerPolicy="strict-origin"'));
    floating.closeFloating();
    const archive = { ...VIDEO, id: 'internet_archive:train', platform: 'internet_archive', externalId: 'train', url: 'https://archive.org/details/train', thumbnailUrl: undefined, embedUrl: 'https://archive.org/embed/train' };
    draw(el(WebStream), arrivedOpen([archive]));
    press(`Play "${archive.title}" (loads the INTERNET ARCHIVE player)`);
    html = draw(el(FloatingPlayer));
    frame = /<iframe[^>]*>/.exec(html)?.[0];
    assert.ok(frame.includes('referrerPolicy="no-referrer"'));
    assert.ok(frame.includes('src="https://archive.org/embed/train?autoplay=1"'), 'a player that cannot say its time is framed exactly as before');
    floating.closeFloating();
  });
});
// Changed on purpose 2026-11-11 (Luke: "options 2 for epubs and 1 for eveyrthing else", "replace the position of the
// "open" button with the read button"): an Archive book no longer plays the Archive's viewer in its row. READ opens it at
// /read (its own EPUB in the site's reader, or the Archive's viewer there), standing first, where OPEN was.
test('WebStream: a book reads at /read, READ first where OPEN was', () => {
  // Updated on purpose 2026-11-16 (list 3, MEDIA): plain /media is the default feed since fccc05e (SPEC-media-feed.md), which
  // draws no rows until its first block is ready; NEWEST FIRST shows the saved stream as it is, so the row itself is tested.
  address = 'sort=date';
  const book = { ...VIDEO, id: 'internet_archive:book', kind: 'text', platform: 'internet_archive', externalId: 'book', url: 'https://archive.org/details/book', thumbnailUrl: undefined, embedUrl: 'https://archive.org/embed/book' };
  const html = draw(el(WebStream), arrivedOpen([book]));
  const words = visible(html);
  assert.ok(html.includes('href="/read/internet_archive:book"'), 'READ goes to the reader');
  assert.ok(!words.includes('[ ▶ PLAY ]'), 'no player in the row');
  // Updated on purpose 2026-11-14 (Luke's list M8): the way out to the source is the ↗ in the picture's corner, so READ is
  // the row's first key.
  // Updated on purpose 2026-11-16 (Luke: only the main keys and an arrow): the pen waits behind the arrow, so READ comes before it.
  // Updated on purpose 2026-11-17 (MEDIACARD): the arrow points down (`▾`), as the rest opens under the keys.
  assert.ok(words.indexOf('[ READ ]') >= 0, 'READ is among the dots\' keys');
  // Updated on purpose 2026-11-20 (MEDIADETAILS): the corner is DETAILS' `i`; its window's GO TO is the way out to the Archive.
  assert.match(html, /aria-label="Details of &quot;A Train Film&quot;"[^>]*data-menu-details/, 'DETAILS is a key behind the dots');
  assert.equal(floating.floatingState().entry, null, 'nothing floats');
});
test('FloatingPlayer: nothing until PLAY; then one player, its keys only while floating, POP OUT only for our own file', async () => {
  assert.equal(draw(el(FloatingPlayer)), '', 'nothing loads until the reader asks');
  await inBrowser(fakeBrowser(), async () => {
    global.document.pictureInPictureEnabled = true;
    floating.playFloating({ id: 'file:one', title: 'One', shape: 'video', player: { kind: 'file', src: '/one.mp4' } });
    let html = draw(el(FloatingPlayer));
    assert.match(html, /data-floating-player="in-box"/);
    assert.match(html, /<video[^>]*src="\/one\.mp4"/);
    assert.ok(!visible(html).includes('[ BACK ]'), 'in its box it has no bar of its own');
    floating.noteFloating(true);
    html = draw(el(FloatingPlayer));
    assert.match(html, /data-floating-player="floating"/);
    for (const key of ['[ POP OUT ]', '[ × ]']) assert.ok(visible(html).includes(key), key);
    // Updated on purpose 2026-11-16 (Luke's ROOMFIX list, item 8): BACK, FULL and GO LIVE came off the floating picture.
    for (const gone of ['[ BACK ]', '[ FULL ]', '[ GO LIVE ]', '[ WATCH IN ROOM ]']) assert.ok(!visible(html).includes(gone), `no ${gone}`);
    assert.ok(html.includes('z-float'));
    press('Close "One"');
    assert.equal(floating.floatingState().entry, null);
    floating.playFloating({ id: 'web:two', title: 'Two', shape: 'video', player: { kind: 'frame', src: 'https://www.youtube-nocookie.com/embed/x', frameTitle: 'Two', referrerPolicy: 'strict-origin', sandbox: 'allow-scripts allow-same-origin', allow: 'autoplay', allowFullScreen: false, timeFrom: null } });
    floating.noteFloating(true);
    html = draw(el(FloatingPlayer));
    assert.ok(!visible(html).includes('[ POP OUT ]'), 'an outside player cannot be lifted out');
    assert.ok(!visible(html).includes('[ BACK ]'), 'and has no BACK either (ROOMFIX item 8): its way back is its page, or a room\'s key above the player');
    floating.closeFloating();
  });
});
test('SiteHistoryKeeper: draws nothing', () => {
  assert.equal(draw(el(SiteHistoryKeeper)), '');
});
test('WebStream: each row is drawn by its kind: a server\'s title with its keys, a KINO title with no player', () => {
  // Updated on purpose 2026-11-16 (list 3, MEDIA): plain /media is the default feed since fccc05e (SPEC-media-feed.md), which
  // draws no rows until its first block is ready; NEWEST FIRST shows the saved stream as it is, so the row itself is tested.
  address = 'sort=date';
  const html = draw(el(WebStream), arrived([FILM, KINO]));
  const words = visible(html);
  assert.ok(words.includes('[ WATCH · 2 ▾ ]'), 'the server row has its WATCH key, shut');
  assert.ok(!words.includes('NO SERVER HAS THIS.'), 'the KINO row does not say NO SERVER: embed sources cover it (2026-12-25)');
  assert.ok(html.includes('id="web-row-owed_one-film-1"') && html.includes('id="web-row-kino-film-2"'));
});
test('WebStream: when nothing arrived it says so, for the stream and for a search', () => {
  // Not one wording for the stream: what an empty stream does next is its own feature, and it may still be reading.
  assert.match(draw(el(WebStream), arrived([])), /<p role="status"[^>]*>(NOTHING|READING)[^<]*<\/p>/);
  address = 'q=trains';
  assert.ok(visible(draw(el(WebStream), arrived([]))).includes('NOTHING MATCHES "TRAINS".'));
});
test('WebStream: a search lists the site\'s own files first, and the plain stream does not', () => {
  const audio = file('audio');
  catalogue = { entries: [audio], items: [audio.item] };
  address = 'q=trains';
  const html = draw(el(WebStream), arrived([VIDEO]));
  assert.ok(visible(html).includes('FROM DEBASER.SITE :: 1 FILE'));
  assert.ok(html.indexOf('data-site-files') < html.indexOf(`web-row-youtube-${YT_ID}`), 'before the other rows');
  address = '';
  assert.ok(!draw(el(WebStream), arrived([VIDEO])).includes('data-site-files'));
});

/* --- the run --------------------------------------------------------------------------------------- */

(async () => {
  const lines = [];
  const failures = [];
  for (const { label, fn } of cases) {
    reset();
    try {
      await fn();
      lines.push(`  ok  ${label}`);
    } catch (failure) {
      failures.push(label);
      lines.push(`  FAIL ${label}`);
      lines.push(`       ${String(failure.message).split('\n')[0]}`);
      console.error(`${label}\n${failure.stack}`);
    }
  }
  console.log(failures.length === 0 ? `owed renders passed: ${cases.length} cases across 10 components` : `${failures.length} of ${cases.length} owed render cases failed`);
  console.log(lines.join('\n'));
  // The real modules these load may leave a timer running; nothing here waits on one.
  process.exit(failures.length === 0 ? 0 : 1);
})();
