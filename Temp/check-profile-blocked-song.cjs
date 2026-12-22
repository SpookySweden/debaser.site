/*
 * check-profile-blocked-song: a blocked person's profile song never starts, not for a moment (docs/lanes/lost-pieces.md row 1).
 *
 * The real ModerationProvider, the real PublicProfileWindow and the real useProfileAutoplay are run together, with the block
 * list's answer held back by hand, and every song handed to the player is written down. React's hooks are played by the
 * small runner below, because effects do not run in a server render and there is no browser here.
 *
 * Steps: the runner reads `npx tsc ...` lines inside this comment block.
 *   npx tsc app/components/PublicProfileWindow.tsx app/components/ModerationProvider.tsx --outDir Temp/blocked-song-out --module commonjs --target es2020 --moduleResolution node --jsx react-jsx --skipLibCheck --esModuleInterop --strict
 */
const assert = require('node:assert/strict');
const React = require('react');

/* --- the hooks, played by hand ------------------------------------------------------------------------------------- */

let now = null; // The component being rendered.
let context = null; // What `useContext` answers: the provider's value, the one context read here.

const changed = (before, deps) => before === undefined || deps === undefined || deps.length !== before.length || deps.some((dep, i) => !Object.is(dep, before[i]));
const slot = (make) => {
  const at = now.at++;
  if (!(at in now.slots)) now.slots[at] = make();
  return now.slots[at];
};
const memo = (make, deps) => {
  const held = slot(() => ({}));
  if (changed(held.deps, deps)) Object.assign(held, { deps, value: make() });
  return held.value;
};
React.useState = (first) => {
  const own = now;
  const held = slot(() => ({ value: typeof first === 'function' ? first() : first }));
  held.set ??= (next) => {
    const value = typeof next === 'function' ? next(held.value) : next;
    if (!Object.is(value, held.value)) own.dirty = true;
    held.value = value;
  };
  return [held.value, held.set];
};
React.useRef = (first) => slot(() => ({ current: first }));
React.useMemo = memo;
React.useCallback = (fn, deps) => memo(() => fn, deps);
React.useContext = () => context;
React.useSyncExternalStore = (_subscribe, read) => read();
React.useEffect = (run, deps) => {
  const held = slot(() => ({}));
  if (!changed(held.deps, deps)) return;
  held.deps = deps;
  now.effects.push(run);
};

function mount(component, props) {
  const self = { slots: [], effects: [], at: 0, dirty: false };
  return function render() {
    let out;
    do {
      Object.assign(self, { at: 0, dirty: false });
      now = self;
      out = component(props);
      for (const effect of self.effects.splice(0)) effect();
    } while (self.dirty);
    return out;
  };
}

/* --- the stores ---------------------------------------------------------------------------------------------------- */

const values = new Map();
globalThis.window = {
  localStorage: { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => values.set(key, String(value)), removeItem: (key) => values.delete(key) },
  addEventListener: () => undefined,
  removeEventListener: () => undefined,
  setTimeout,
  location: { search: '' },
};

function stub(path, exports) {
  const resolved = require.resolve(path);
  require.cache[resolved] = { id: resolved, filename: resolved, loaded: true, exports: { __esModule: true, ...exports } };
}

// Next's own picture and link need a browser to load, and nothing here draws them.
stub('next/image', { default: () => null });
stub('next/link', { default: () => null });
stub('next/dynamic', { default: () => () => null });

const OUT = './blocked-song-out';
const OWNER = 'user-mia';
const SONG = '/mia.mp3';
const profile = {
  userId: OWNER,
  displayName: 'mia',
  bio: '',
  country: '',
  songAutoplay: true,
  avatar: { versions: [], currentVersionId: null },
  song: { versions: [{ id: 'm1', version: 1, src: SONG, title: 'SONG', credit: 'mia', note: '', createdAt: '2026-09-03T00:00:00.000Z' }], currentVersionId: 'm1' },
  visibility: { showTags: true, showProfileComments: true, showAvatarComments: true, showSongComments: true },
  tags: [],
  comments: [],
  updatedAt: '2026-09-04T00:00:00.000Z',
};

let auth; // Set by each case.
let blocks; // The block list's answer, held until a case gives it.
let played = [];

stub(`${OUT}/components/AuthProvider.js`, { useAuth: () => auth });
stub(`${OUT}/components/ForumProvider.js`, { useForum: () => ({ threads: [] }) });
stub(`${OUT}/components/MusicPlayerProvider.js`, {
  useMusicPlayer: () => ({ playing: false, room: null, track: undefined, autoplayedSrc: null, playProfileSong: (track) => played.push(track.src), stopAutoplayed: () => undefined }),
});
stub(`${OUT}/lib/profile/use-public-profile.js`, { usePublicProfile: () => ({ profile, read: true, repository: {}, refresh: async () => undefined }) });
stub(`${OUT}/lib/profile/borrowed-look.js`, { useWearProfileLook: () => undefined, useLookChoice: () => 'theirs', setLookChoice: () => undefined });
// The browser already allows sound: the case in which a song can start at once.
stub(`${OUT}/lib/watch/sound-gate.js`, { askForSound: () => undefined, soundAllowed: () => true, soundWaiting: () => false, subscribeSoundGate: () => () => undefined });
stub(`${OUT}/lib/audio/repository.js`, { getMusicRepository: () => ({ recordProfileVisit: async () => undefined }) });
stub(`${OUT}/lib/moderation/repository.js`, {
  getModerationStore: () => ({
    myRole: async () => ({ moderator: false, admin: false }),
    myStanding: async () => ({ banned: false }),
    listBlocks: () => blocks.promise,
    hiddenMarks: () => ({}),
    subscribePulse: () => () => undefined,
  }),
});

const { ModerationProvider } = require(`${OUT}/components/ModerationProvider.js`);
const PublicProfileWindow = require(`${OUT}/components/PublicProfileWindow.js`).default;

/* --- the cases ----------------------------------------------------------------------------------------------------- */

const settle = () => new Promise((resolve) => setImmediate(resolve));
const READER = { user: { id: 'user-reader', displayName: 'reader' }, status: 'ready' };

/** A profile opened by `who`: `draw()` renders the provider, then the page under what it says. */
function open(who) {
  auth = who;
  played = [];
  values.clear();
  blocks = {};
  blocks.promise = new Promise((resolve, reject) => Object.assign(blocks, { resolve, reject }));
  const provider = mount(ModerationProvider, { children: null });
  const page = mount(PublicProfileWindow, { userId: OWNER });
  return async function draw() {
    // Twice with the answers let in between, as the browser draws again when a read lands.
    for (let i = 0; i < 3; i += 1) {
      context = provider().props.value;
      page();
      await settle();
    }
  };
}

(async () => {
  let draw = open(READER);
  await draw();
  assert.deepEqual(played, [], 'a blocked person: nothing starts while the block list is still being read');
  blocks.resolve([OWNER]);
  await draw();
  assert.deepEqual(played, [], 'a blocked person: nothing starts once the list says so');

  draw = open(READER);
  await draw();
  assert.deepEqual(played, [], 'not blocked: the song waits for the list too');
  blocks.resolve(['user-somebody-else']);
  await draw();
  assert.deepEqual(played, [SONG], 'not blocked: then it starts, once');

  draw = open(READER);
  blocks.reject(new Error('YOUR BLOCKED LIST COULD NOT BE READ.'));
  await draw();
  assert.deepEqual(played, [], 'a list that could not be read says nothing about this person: nothing starts');

  draw = open({ user: null, status: 'loading' });
  await draw();
  assert.deepEqual(played, [], 'before it is known who is reading, nothing starts');

  draw = open({ user: null, status: 'ready' });
  await draw();
  assert.deepEqual(played, [SONG], 'nobody signed in has no list to wait for');

  console.log('check-profile-blocked-song: the song starts only once the block list has been read and does not name its owner');
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
