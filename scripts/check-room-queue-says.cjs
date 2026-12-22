/*
 * What the room and the bar say is queued is what is queued (card R1206-11; Luke, 2026-12-19: "i want to open the site and
 * see what ive asked for"). No browser, no server, nothing written.
 *
 *   node scripts/check-room-queue-says.cjs            the claims, on the code in this folder
 *   node scripts/check-room-queue-says.cjs --prove    the same, then on the code before each fix (each claim must be red on
 *                                                     the commit before its own fix), then with one planted fault per claim
 *                                                     (each must turn its own claim red)
 *
 * The shelf's own PLAY and + QUEUE (QueuePlaylists.tsx), the room's own session (own-room.ts), the copy every window reads
 * (use-watch-room.ts), the browser's own room store, and the Supabase store's own writes (supabase-watch-repository.ts) run for
 * real. Stood in for: React's hooks (a small copy, one component), the sign-in, the playlists, the FILES catalogue, the music bar
 * (its NEXT takes from the room, as MusicRoomKeeper.tsx has it, or, with your room's window open, is that window's skip, as
 * MusicPlayerProvider.tsx has it), the room window's skip itself (WatchRoom.tsx: skipFromBar -> moveOn -> startRow, which starts
 * what is next by the room's own rule, from the copy every window reads, with the store's startEntry), and the wire to the
 * database (a client whose every write arrives a moment after it is sent, in the order sent, as the network's do).
 * The bar's line is the function in MusicPlayer.tsx itself, taken out of the file and run.
 *
 * The claims, each said to the reader as the room has it once its store has answered:
 *   1. PLAY on a shelf whose playlist holds one address no queue takes: the rest is queued and stays, and the room names what is next;
 *   2. the shelf says how many it left out, and why;
 *   3. PLAY starts the first song, also on a bar that was quiet;
 *   4. + QUEUE on the shelf, the other lists (LOAD, a visitor's queue brought in) and GO LIVE's way back: the same, one bad address never empties the rest;
 *   5. one thing queued by a row's QUEUE, a drag to the bar or HISTORY: it stays, or it is refused in words and nothing is shown as queued;
 *   6. a file from FILES with no title here yet is still named as next, and the words are NOTHING QUEUED only when nothing waits;
 *   7. the bar with no song on it says how many wait;
 *   8. PLAY on a playlist with nothing that plays here leaves what waits as it is;
 *   9. PLAY before the room has been read says so, rather than 0 THINGS.
 * With your own private room open (Luke's setup; the shelf counted it as a live room, so it had no PLAY and its + QUEUE said
 * "ADDED TO THE LIVE ROOM'S QUEUE"):
 *  10. the shelf has PLAY, and its keys' tips name your room's queue;
 *  11. PLAY makes the playlist your room's queue and its first song starts in the room, the bar's own song left alone;
 *  12. that start waits for the room's own write of the playlist (the browser's own store): otherwise it names a row the store
 *      does not hold yet, which then comes in as still waiting, so the song is on and next at once;
 *  13. the same on the Supabase store, whose writes arrive a moment after they are sent;
 *  14. + QUEUE says YOUR ROOM'S QUEUE there, and a live room keeps THE LIVE ROOM'S (yours gone live, yours with somebody
 *      else's crown in it, somebody else's), with no PLAY.
 */
const assert = require('node:assert/strict');
const { spawnSync, execFileSync } = require('node:child_process');
const fs = require('node:fs');
const Module = require('node:module');
const path = require('node:path');
const ts = require('typescript');

const ROOT = path.join(__dirname, '..');
const args = process.argv.slice(2);
const opt = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : null);
/** The code before each fix, pinned so the proof still means something once the fixes are on main: R1206-11 branched from here. */
const BEFORE_QUEUE_SAYS = 'f3dbc642';
/** swarm/room-queue-says-2's last commit: your own open room still counted as a live one. */
const BEFORE_OWN_ROOM = 'f65a33d3';

/** One planted fault per claim: where it goes, what is there, what is put in its place, and the claim that must go red. */
const SESSION = 'app/lib/watch/own-room.ts';
const SHELF = 'app/components/QueuePlaylists.tsx';
const LIST_FILTER = { file: SESSION, from: 'return things.filter((thing) => thing.link === undefined || queueRefusal(thing.link) === null);', to: 'return [...things];' };
const PLANTS = {
  // Both places the bad address is taken out of a playlist: the shelf's own, and the room's behind it.
  'playlist-not-filtered': { claim: 1, faults: [LIST_FILTER, { file: SHELF, from: 'const things = all.filter((thing) => thing.link === undefined || queueRefusal(thing.link) === null);', to: 'const things = all;' }] },
  'left-out-not-said': { claim: 2, faults: [{ file: SHELF, from: 'const refusedWords = refusals.length > 0 ?', to: 'const refusedWords = refusals.length > 99 ?' }] },
  'play-does-not-start': { claim: 3, faults: [{ file: SHELF, from: 'player.steer(true);', to: 'void 0;' }] },
  'list-not-filtered': { claim: 4, faults: [LIST_FILTER] },
  'one-not-refused': { claim: 5, faults: [{ file: SESSION, from: 'if (refusal !== null) throw new Error(refusal);', to: '' }] },
  'file-without-title': { claim: 6, faults: [{ file: 'app/lib/watch/queue-says.ts', from: "? 'A FILE FROM FILES' : title", to: '? null : title' }] },
  'bar-reads-its-own-song': { claim: 7, faults: [{ file: 'app/components/MusicPlayer.tsx', from: 'track === undefined ? queuedWords(waiting) : track.credit', to: "track === undefined ? 'NOTHING QUEUED' : track.credit" }] },
  'nothing-empties-the-queue': { claim: 8, faults: [{ file: SHELF, from: 'if (plays.length === 0) {', to: 'if (plays.length < 0) {' }] },
  'room-not-read-yet': { claim: 9, faults: [{ file: SHELF, from: 'if (session === null || roomId === null) throw', to: 'if (session === null) throw' }] },
  // Your own open room, as f65a33d3 had it: any room bound to the bar is a live one.
  'own-room-counts-as-live': { claim: 10, faults: [{ file: SHELF, from: 'const inLiveRoom = bound !== null && !inOwnRoom;', to: 'const inLiveRoom = bound !== null;' }] },
  'own-room-play-starts-nothing': { claim: 11, faults: [{ file: SHELF, from: 'if (session.read()?.room.currentEntryId !== first) player.next();', to: 'void first;' }] },
  // The room window's start sent at once, beside the room's own write.
  'start-does-not-wait': { claim: 12, faults: [{ file: SHELF, from: 'if (!(await session.saved())) {', to: 'if (!true) {' }] },
  // Waited one turn only: enough for the browser's store, not for one over the network.
  'start-waits-one-turn': { claim: 13, faults: [{ file: SHELF, from: 'if (!(await session.saved())) {', to: 'if (!(await Promise.resolve(true))) {' }] },
  'own-room-words-say-your-queue': { claim: 14, faults: [{ file: SHELF, from: `const yourQueue = inOwnRoom ? "YOUR ROOM'S QUEUE" : 'YOUR QUEUE';`, to: "const yourQueue = 'YOUR QUEUE';" }] },
  'live-own-room-counts-as-yours': { claim: 14, faults: [{ file: SHELF, from: ' && !ownRead.room.isPublic && ownRead.crowns.every((crown) => crown.userId === own.hostId)', to: '' }] },
};

if (args.includes('--prove')) {
  const run = (words, more) => {
    const done = spawnSync(process.execPath, [__filename, '--json', ...more], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26 });
    const line = (done.stdout ?? '').split('\n').find((one) => one.startsWith('JSON '));
    if (line === undefined) throw new Error(`${words}: no answer\n${done.stdout}\n${done.stderr}`);
    return JSON.parse(line.slice(5));
  };
  const red = (claims) => claims.filter((one) => !one.ok).map((one) => one.n);
  let bad = 0;
  const say = (ok, words) => {
    if (!ok) bad += 1;
    console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${words}`);
  };
  const mine = run('this folder', []);
  for (const one of mine) console.log(`    ${one.ok ? 'green' : 'RED  '} ${one.n}. ${one.name}${one.ok ? '' : ` :: ${one.why}`}`);
  say(red(mine).length === 0, `this folder: all ${mine.length} claims green`);
  for (const at of [...new Set(mine.map((one) => one.before))]) {
    const before = run(at, ['--ref', at]);
    for (const one of before) console.log(`    ${one.ok ? 'green' : 'RED  '} ${one.n}. ${one.name}${one.ok ? '' : ` :: ${one.why}`}`);
    const owed = mine.filter((one) => one.before === at).map((one) => one.n);
    say(owed.every((n) => red(before).includes(n)), `${at}: red on ${red(before).join(', ') || 'nothing'}; its own claims ${owed.join(', ')} all red`);
  }
  for (const [name, plant] of Object.entries(PLANTS)) {
    const claims = run(name, ['--plant', name]);
    say(red(claims).includes(plant.claim), `planted ${name}: red on ${red(claims).join(', ') || 'nothing'} (wanted ${plant.claim})`);
  }
  console.log(bad === 0 ? '\nPROVED: red before each fix, green now, every planted fault caught' : `\n${bad} FAILED`);
  process.exit(bad === 0 ? 0 : 1);
}

/* --- the site's own files, read from this folder or from a commit, with a fault planted if asked ------------------- */

const ref = opt('--ref');
const plantName = opt('--plant');
const faults = plantName === null ? [] : PLANTS[plantName].faults;
const known = ref === null ? null : new Set(execFileSync('git', ['ls-tree', '-r', '--name-only', ref, 'app'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26 }).split('\n'));
const exists = (rel) => (known === null ? fs.existsSync(path.join(ROOT, rel)) : known.has(rel));
function source(rel) {
  let text = (ref === null ? fs.readFileSync(path.join(ROOT, rel), 'utf8') : execFileSync('git', ['show', `${ref}:${rel}`], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26 })).replace(/\r\n/g, '\n');
  for (const fault of faults.filter((one) => one.file === rel)) {
    assert.equal(text.split(fault.from).length, 2, `the plant's place is there once: ${fault.from}`);
    text = text.replace(fault.from, () => fault.to);
  }
  return text;
}
const plain = (text, file) =>
  ts.transpileModule(text, { fileName: file, compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true } }).outputText;

const stubs = new Map();
const resolveReal = Module._resolveFilename;
Module._resolveFilename = function (request, parent, ...rest) {
  if (stubs.has(request)) return request;
  const from = parent?.filename ?? '';
  if (request.startsWith('.') && from.startsWith(path.join(ROOT, 'app'))) {
    const base = path.relative(ROOT, path.resolve(path.dirname(from), request)).replace(/\\/g, '/');
    const found = [base, `${base}.ts`, `${base}.tsx`, `${base}/index.ts`].find((one) => /\.(tsx?|json)$/.test(one) && exists(one));
    if (found === undefined) throw new Error(`not found: ${request} from ${from}`);
    if (stubs.has(found)) return found;
    return path.join(ROOT, found);
  }
  return resolveReal.call(this, request, parent, ...rest);
};
const loadReal = Module._load;
Module._load = function (request, parent, isMain) {
  const at = request.startsWith('.') || stubs.has(request) ? Module._resolveFilename(request, parent, isMain) : request;
  return stubs.has(at) ? stubs.get(at) : loadReal.call(this, request, parent, isMain);
};
for (const ending of ['.ts', '.tsx']) {
  Module._extensions[ending] = (module, file) => module._compile(plain(source(path.relative(ROOT, file).replace(/\\/g, '/')), file), file);
}
const site = (rel) => require(path.join(ROOT, rel));

/* --- React's hooks for one component, and what stands around it ----------------------------------------------------- */

let cells = [];
let cell = 0;
let effects = [];
const changed = (before, deps) => before === undefined || deps === undefined || deps.some((one, index) => !Object.is(one, before[index]));
const hook = (make) => {
  const at = cell++;
  if (cells[at] === undefined) cells[at] = make();
  return cells[at];
};
const useMemo = (make, deps) => {
  const held = hook(() => ({}));
  if (changed(held.deps, deps)) Object.assign(held, { deps, value: make() });
  return held.value;
};
const react = {
  useState: (first) => {
    const held = hook(() => ({ value: typeof first === 'function' ? first() : first }));
    return [held.value, (next) => (held.value = typeof next === 'function' ? next(held.value) : next)];
  },
  useMemo,
  useCallback: (call, deps) => useMemo(() => call, deps),
  useRef: (first) => hook(() => ({ current: first })),
  useSyncExternalStore: (_subscribe, now) => now(),
  useEffectEvent: (call) => call,
  useEffect: (run, deps) => {
    const held = hook(() => ({}));
    if (changed(held.deps, deps)) effects.push(run);
    held.deps = deps;
  },
  createContext: () => ({}),
  useContext: () => null,
};
stubs.set('react', { __esModule: true, default: react, ...react });
const jsx = (type, props) => ({ type, props: props ?? {} });
stubs.set('react/jsx-runtime', { jsx, jsxs: jsx, Fragment: 'fragment' });
stubs.set('next/link', { __esModule: true, default: 'a' });
for (const file of ['app/components/ConfirmKey.tsx']) stubs.set(file, { __esModule: true, default: () => null });
stubs.set('app/components/KeepOfflineKey.tsx', { KeptMark: () => null });
stubs.set('app/lib/offline/keep-play.ts', { youtubeThingOf: () => null });

const ME = 'visitor:11111111-1111-4111-8111-111111111111';
let lists = [];
let bar = null;
stubs.set('app/components/AuthProvider.tsx', { useAuth: () => ({ user: { id: ME, displayName: 'ME' } }) });
stubs.set('app/components/MusicLibraryProvider.tsx', { useMusicLibrary: () => ({ playlists: lists, canWrite: true }) });
stubs.set('app/components/MusicPlayerProvider.tsx', { useMusicPlayer: () => bar });
stubs.set('app/lib/media/catalogue.ts', { useCatalogue: () => ({ items: [], loading: false }) });

/* --- the wire to the database: the Supabase store's own writes, each arriving a moment after it is sent ---------------- */

const AT = '2026-12-19T00:00:00.000Z';
/** The two tables the Supabase store writes for your room, and the order its writes arrived in. */
const wire = { rooms: [], queue: [], arrived: [] };
/** A client with only what those writes ask for: upsert, update and delete, filtered by eq / in / is, answered after `ms`. */
function wireClient(ms = 3) {
  const from = (table) => {
    const step = { op: null, values: null, filters: [] };
    const arrive = () => {
      const rows = table === 'watch_rooms' ? wire.rooms : wire.queue;
      const hit = (row) => step.filters.every((test) => test(row));
      if (step.op === 'upsert') for (const row of step.values) if (!rows.some((one) => one.id === row.id)) rows.push({ ...row });
      if (step.op === 'update') for (const row of rows.filter(hit)) Object.assign(row, step.values);
      if (step.op === 'delete') for (const row of rows.filter(hit)) rows.splice(rows.indexOf(row), 1);
      wire.arrived.push(`${step.op} ${table}${step.op === 'update' && 'played_at' in step.values ? ' (start)' : ''}`);
    };
    const query = {
      upsert: (values) => Object.assign(step, { op: 'upsert', values }) && query,
      update: (values) => Object.assign(step, { op: 'update', values }) && query,
      delete: () => Object.assign(step, { op: 'delete' }) && query,
      eq: (column, value) => step.filters.push((row) => row[column] === value) && query,
      in: (column, values) => step.filters.push((row) => values.includes(row[column])) && query,
      is: (column, value) => step.filters.push((row) => row[column] === value) && query,
      then: (done, failed) => new Promise((answer) => setTimeout(() => answer(arrive()), ms)).then(() => ({ data: null, error: null })).then(done, failed),
    };
    return query;
  };
  return { from };
}
stubs.set('app/lib/watch/room-client.ts', { roomClient: () => wireClient(), guestClient: () => null, hasStoredGuest: () => false, whenRoomClientChanges: () => undefined, announceRoomClientChange: () => undefined });
/** The room as the database holds it, in the shape a read hands back. */
function wireRead(roomId) {
  const row = wire.rooms.find((one) => one.id === roomId);
  if (row === undefined) return null;
  const queue = wire.queue
    .filter((one) => one.room_id === roomId)
    .map((one) => ({ id: one.id, roomId, position: one.position, inQueue: one.in_queue, mediaItemId: one.media_item_id, link: one.source_url === null ? null : { url: one.source_url, kind: one.source_kind, title: one.source_title }, series: null, addedBy: one.added_by, addedAt: AT, playedAt: one.played_at, playIndex: one.play_index }));
  return { room: { ...row.room, currentEntryId: row.current_entry_id, positionSeconds: row.position_seconds, isPlaying: row.is_playing }, queue, messages: [], crowns: [{ roomId, userId: row.room.hostId, givenBy: row.room.hostId, givenAt: AT }] };
}

const { OwnRoomSession } = site('app/lib/watch/own-room.ts');
const client = site('app/lib/watch/own-room-client.ts');
const { registerBrowserRoom } = site('app/lib/watch/repository.ts');
const { getBrowserWatchRepository } = site('app/lib/watch/mock-watch-repository.ts');
const { getSupabaseWatchRepository } = site('app/lib/watch/supabase-watch-repository.ts');
const { applyBrowserChange, applyLocalChange, keepOwnCopy, peekRoom } = site('app/lib/watch/use-watch-room.ts');
const { currentEntry, nextPlayIndex, nextToPlay, upcoming } = site('app/lib/watch/rules.ts');
const QueuePlaylists = site('app/components/QueuePlaylists.tsx').default;

/** What the room's window says is next, decided as this code decides it (origin/main's lines, from WatchRoom.tsx, until R1206-11). */
const nextWords = (queue, titles = new Map()) => {
  if (exists('app/lib/watch/queue-says.ts')) return site('app/lib/watch/queue-says.ts').nextUpTitle(queue, (id) => titles.get(id)) ?? 'NOTHING QUEUED';
  const text = source('app/components/WatchRoom.tsx');
  const lines = text.slice(text.indexOf('  const nextTitle ='), text.indexOf('  // On the music bar while it shows the stream'));
  assert.ok(lines.length > 20, "the room's NEXT is found in WatchRoom.tsx");
  const { withSeries } = site('app/lib/watch/rules.ts');
  const decide = new Function('nextEntry', 'withSeries', 'itemsById', `${plain(lines, 'next.ts')}\nreturn nextTitle;`);
  return decide(upcoming([...queue])[0], withSeries, new Map([...titles].map(([id, title]) => [id, { title }]))) ?? 'NOTHING QUEUED';
};
/** The bar's line under the song: the function in MusicPlayer.tsx itself. */
const barLine = (track, waiting) => {
  const text = source('app/components/MusicPlayer.tsx');
  const body = /function uploaderCaption\([\s\S]*?\n\}/.exec(text);
  assert.ok(body !== null, "the bar's line is found in MusicPlayer.tsx");
  const queuedWords = exists('app/lib/watch/queue-says.ts') ? site('app/lib/watch/queue-says.ts').queuedWords : undefined;
  return new Function('queuedWords', `${plain(body[0], 'caption.ts')}\nreturn uploaderCaption;`)(queuedWords)(track, waiting);
};

/**
 * The Supabase store for your room, over the wire: its own writes (supabase-watch-repository.ts), with your room already in the
 * database. Only finding it and reading it are answered here, from the wire's tables, in the shape the store's read has.
 */
function overTheWire(host) {
  const id = `wire-room-${host.slice(-2)}`;
  const room = { id, originalHostId: host, originalHostLabel: 'ME', hostId: host, forumThreadId: null, startedAt: AT, updatedAt: AT, endedAt: null, origin: 'music', isPublic: false, privacy: 'private', clearedAt: null, name: null, topic: null, addMode: 'anyone', guestsCanTalk: true };
  wire.rooms = [{ id, current_entry_id: null, position_seconds: 0, is_playing: false, room }];
  wire.queue = [];
  wire.arrived = [];
  return Object.assign(Object.create(getSupabaseWatchRepository()), {
    findMusicRoom: async (hostId) => (hostId === host ? wireRead(id).room : null),
    readRoom: async (roomId) => wireRead(roomId),
  });
}

let rooms = 0;
/**
 * A room of your own, found or made as the keeper does it, and the bar whose NEXT takes from it. `open()` opens its window: the
 * bar is bound to the room, and its NEXT is the window's skip. `store` makes the store it is kept in (the browser's by default).
 */
async function freshRoom({ loaded = true, store = getBrowserWatchRepository } = {}) {
  const host = `${ME.slice(0, -2)}${String((rooms += 1)).padStart(2, '0')}`;
  const repository = store(host);
  let ids = 0;
  const session = new OwnRoomSession({
    repository,
    host: { id: host, label: 'ME' },
    store: client.sharedRoomStore,
    newId: () => `${rooms}-${(ids += 1)}`,
    now: () => Date.now(),
    onRoom: (roomId) => {
      registerBrowserRoom(roomId, repository);
      client.patchOwnRoom(session, { roomId });
    },
  });
  client.setOwnRoom({ session, roomId: null, hostId: host, visitor: true, waiting: false });
  keepOwnCopy(session);
  if (loaded) await session.load();
  // The bar's NEXT, as MusicPlayerProvider.tsx has it: the room's skip while you host a room bound to it, else your room's next.
  bar = { queue: [], room: null, started: false, next: () => (bar.room?.hosting ? bar.room.onNext() : void session.takeNext()), steer: (on) => (bar.started = on) };
  const starts = [];
  /** The room window's skip (WatchRoom.tsx: skipFromBar -> moveOn -> startRow), started by the store and read again once it lands. */
  const skip = () => {
    const roomId = session.id();
    const read = peekRoom(roomId);
    const next = read === null ? undefined : nextToPlay([...read.queue]);
    if (next === undefined) return;
    starts.push(repository.startEntry(roomId, next.id, nextPlayIndex([...read.queue])).then(() => applyLocalChange(roomId, { kind: 'refresh' })));
  };
  return {
    session,
    repository,
    host,
    /** Your room's window opens, and binds the room to the bar (WatchRoom.tsx's bindRoom while it is live, as your own room always is). */
    open: () => (bar.room = { roomId: session.id(), hosting: true, onNext: skip, onPrevious: () => undefined, onLeave: () => undefined, onPlay: () => undefined, onEnqueue: () => undefined, waiting: [] }),
    /** The queue once the store has answered every write, the window's starts have landed, and the room has been read again. */
    settled: async () => {
      await session.saved();
      await Promise.all(starts);
      for (let turns = 0; turns < 20; turns += 1) await new Promise((done) => setImmediate(done));
      return [...(peekRoom(session.id())?.queue ?? [])];
    },
  };
}

/** The shelf as it draws now, with the state its keys have left. */
const draw = () => {
  cell = 0;
  effects = [];
  const tree = QueuePlaylists({});
  for (const run of effects) run();
  return tree;
};
/** A shelf drawn new, as it opens. */
const shelf = () => {
  cells = [];
  return draw();
};
const find = (node, test) => {
  if (Array.isArray(node)) return node.map((one) => find(one, test)).find((one) => one !== undefined);
  if (node === null || typeof node !== 'object') return undefined;
  return test(node.props ?? {}) ? node : find(node.props?.children, test);
};
const words = (node) => (Array.isArray(node) ? node.map(words).join('') : node === null || node === undefined || typeof node === 'boolean' ? '' : typeof node === 'object' ? words(node.props?.children) : String(node));

/** Draws the shelf, presses a key on it, and hands back what it then says once its keys can be pressed again. */
async function press(key) {
  shelf();
  const pressIt = async () => {
    const button = find(draw(), (props) => key in props);
    assert.ok(button !== undefined, `the shelf has ${key}`);
    button.props.onClick();
    for (let turns = 0; turns < 20; turns += 1) await new Promise((done) => setImmediate(done));
    // Still busy: a store over the wire answers a moment later.
    for (let waits = 0; waits < 500 && find(draw(), (props) => key in props)?.props.disabled === true; waits += 1) await new Promise((done) => setTimeout(done, 2));
  };
  await pressIt();
  // Something already waits: it asks first, and the second press is the yes.
  if (key === 'data-playlist-play' && find(draw(), (props) => 'data-playlist-said' in props) === undefined) await pressIt();
  return words(find(draw(), (props) => 'data-playlist-said' in props));
}

const song = (n) => ({ url: `/assets/audio/song-${n}.mp3`, kind: 'audio', title: `SONG ${n}` });
const video = (n) => ({ url: `https://www.youtube.com/watch?v=aaaaaaaaaa${n}`, kind: 'youtube', title: `VIDEO ${n}` });
/** An address neither store takes: not https. The mock profiles' songs were all like it, which is how the card was seen. */
const refused = { url: 'http://old.example/tune.mp3', kind: 'audio', title: 'OLD TUNE' };
/** Plays in a live room only. */
const stream = { url: 'https://example.org/live.m3u8', kind: 'hls', title: 'A STREAM' };
const playlist = (...links) => [{ id: 'l1', ownerId: ME, name: 'MIX', createdAt: '2026-12-19T00:00:00.000Z', items: links.map((link, index) => ({ trackId: `t${index}`, addedAt: '2026-12-19T00:00:00.000Z', link })) }];
const titlesOf = (queue) => upcoming(queue).map((entry) => entry.link?.title ?? entry.mediaItemId);

const claims = [
  [
    'PLAY with one address no queue takes: the rest is queued and stays, and the room names what is next',
    async () => {
      const room = await freshRoom();
      lists = playlist(song(1), refused, video(2), song(3));
      const said = await press('data-playlist-play');
      const queue = await room.settled();
      assert.deepEqual(titlesOf(queue), ['VIDEO 2', 'SONG 3'], `the shelf said "${said}" and the room holds ${JSON.stringify(titlesOf(queue))}, saying NEXT :: ${nextWords(queue)}`);
      assert.equal(nextWords(queue), 'VIDEO 2');
      assert.match(said, /MIX IS YOUR QUEUE NOW: 3 THINGS\./);
      assert.ok(queue.some((entry) => entry.id === peekRoom(room.session.id()).room.currentEntryId), 'what is on is in the queue');
    },
  ],
  [
    'the shelf says how many it left out, and why',
    async () => {
      const room = await freshRoom();
      lists = playlist(song(1), refused, song(3));
      const said = await press('data-playlist-play');
      await room.settled();
      assert.match(said, /1 CAN'T BE QUEUED: ONLY HTTPS LINKS\./, `it said "${said}"`);
      lists = playlist(refused);
      assert.match(await press('data-playlist-queue'), /NOTHING IN THAT PLAYLIST PLAYS HERE\. 1 CAN'T BE QUEUED/);
    },
  ],
  [
    'PLAY starts the first song on a quiet bar',
    async () => {
      await freshRoom();
      lists = playlist(song(1), song(2));
      await press('data-playlist-play');
      assert.equal(bar.started, true, 'the bar was never told to start');
      // A video first: it starts on the room's screen, and the bar stays quiet.
      await freshRoom();
      lists = playlist(video(1), song(2));
      await press('data-playlist-play');
      assert.equal(bar.started, false, 'a video first leaves the bar quiet');
    },
  ],
  [
    'the other lists: one address no queue takes never empties the rest',
    async () => {
      const room = await freshRoom();
      assert.equal(room.session.enqueueThings([{ link: song(1) }, { link: refused }, { mediaItemId: 'file-1' }]), 2, 'LOAD and + QUEUE: two go in');
      assert.deepEqual(titlesOf(await room.settled()), ['SONG 1', 'file-1']);
      assert.equal(room.session.enqueueAll([video(1), refused, song(2)]), 2, "a visitor's queue brought in: two go in");
      assert.deepEqual(titlesOf(await room.settled()), ['SONG 1', 'file-1', 'VIDEO 1', 'SONG 2']);
      assert.equal(room.session.replaceWaiting([{ link: refused }, { link: song(4) }]), 1, 'a live room ended: one comes back');
      assert.deepEqual(titlesOf(await room.settled()), ['SONG 4']);
    },
  ],
  [
    'one thing queued stays, or is refused in words with nothing shown as queued',
    async () => {
      const room = await freshRoom();
      room.session.enqueue(song(1), 'end');
      room.session.enqueue(video(2), 'next');
      room.session.enqueueFile('file-1', 'end');
      assert.deepEqual(titlesOf(await room.settled()), ['VIDEO 2', 'SONG 1', 'file-1'], 'what was added is there once the store has answered');
      assert.throws(() => room.session.enqueue(refused, 'end'), /ONLY HTTPS LINKS/, 'an address the store refuses was taken, shown as queued, and then gone');
      assert.deepEqual(titlesOf(await room.settled()), ['VIDEO 2', 'SONG 1', 'file-1']);
    },
  ],
  [
    'NOTHING QUEUED only when nothing waits: a file with no title here yet is named',
    async () => {
      const room = await freshRoom();
      assert.equal(nextWords(await room.settled()), 'NOTHING QUEUED');
      room.session.enqueueFile('file-1', 'end');
      const queue = await room.settled();
      assert.equal(nextWords(queue, new Map([['file-1', 'MY FILM']])), 'MY FILM');
      assert.equal(nextWords(queue), 'A FILE FROM FILES', 'one thing waits');
    },
  ],
  [
    'the bar with no song on it says how many wait',
    async () => {
      assert.equal(barLine(undefined, 0), 'NOTHING QUEUED');
      assert.equal(barLine(undefined, 2), '2 QUEUED', 'two things wait');
      assert.equal(barLine({ credit: 'SOMEBODY' }, 2), 'SOMEBODY');
    },
  ],
  [
    'PLAY on a playlist with nothing that plays here leaves what waits as it is',
    async () => {
      const room = await freshRoom();
      room.session.enqueue(song(1), 'end');
      await room.settled();
      lists = playlist(stream);
      const said = await press('data-playlist-play');
      assert.deepEqual(titlesOf(await room.settled()), ['SONG 1'], `it said "${said}"`);
      assert.match(said, /1 PLAY IN A LIVE ROOM ONLY/);
    },
  ],
  [
    'PLAY before the room has been read says so',
    async () => {
      await freshRoom({ loaded: false });
      lists = playlist(song(1), song(2));
      assert.match(await press('data-playlist-play'), /YOUR ROOM IS NOT READY YET/);
    },
  ],
  [
    "your own private room open: the shelf has PLAY, and its keys' tips name your room's queue",
    async () => {
      const room = await freshRoom();
      room.open();
      lists = playlist(song(1), song(2));
      const play = find(shelf(), (props) => 'data-playlist-play' in props);
      assert.ok(play !== undefined, 'with your own room open the shelf has no PLAY');
      assert.match(play.props.title, /your room's queue/i);
      assert.match(find(shelf(), (props) => 'data-playlist-queue' in props).props.title, /your room's queue/i);
    },
    BEFORE_OWN_ROOM,
  ],
  [
    "PLAY in your own open room: the playlist is your room's queue and its first song starts in the room",
    async () => {
      const room = await freshRoom();
      // Something on, as Luke has his video.
      room.session.started(video(9));
      await room.settled();
      room.open();
      lists = playlist(song(1), song(2));
      const said = await press('data-playlist-play');
      const queue = await room.settled();
      const on = currentEntry(peekRoom(room.session.id()))?.link?.title;
      assert.equal(on, 'SONG 1', `the shelf said "${said}" and the room has ${on ?? 'nothing'} on`);
      assert.deepEqual(titlesOf(queue), ['SONG 2']);
      assert.match(said, /^MIX IS YOUR ROOM'S QUEUE NOW: 2 THINGS\.$/);
      assert.equal(bar.started, false, "the bar's own song was started beside the room's");
    },
    BEFORE_OWN_ROOM,
  ],
  [
    "PLAY in your own open room: the start waits for the room's own write (the browser's store)",
    () => startWaits(getBrowserWatchRepository),
    BEFORE_OWN_ROOM,
  ],
  [
    "PLAY in your own open room: the start waits for the room's own write (the Supabase store, over the wire)",
    () => startWaits(overTheWire),
    BEFORE_OWN_ROOM,
  ],
  [
    "+ QUEUE says YOUR ROOM'S QUEUE in your own private room; a live room keeps THE LIVE ROOM'S, with no PLAY",
    async () => {
      const room = await freshRoom();
      room.open();
      lists = playlist(song(1), song(2));
      const said = await press('data-playlist-queue');
      assert.match(said, /^2 ADDED TO YOUR ROOM'S QUEUE\.$/, `it said "${said}"`);
      assert.deepEqual(titlesOf(await room.settled()), ['SONG 1', 'SONG 2']);
      const id = room.session.id();
      const live = async (why) => {
        assert.equal(find(shelf(), (props) => 'data-playlist-play' in props), undefined, `${why}, and the shelf has PLAY`);
        const there = await press('data-playlist-queue');
        assert.match(there, /ADDED TO THE LIVE ROOM'S QUEUE/, `${why}, and it said "${there}"`);
      };
      applyBrowserChange(id, { kind: 'crown', crown: { roomId: id, userId: 'somebody-else', givenBy: room.host, givenAt: AT } });
      await live('somebody else holds a crown in your room');
      applyBrowserChange(id, { kind: 'uncrowned', userId: 'somebody-else' });
      applyBrowserChange(id, { kind: 'room', room: { ...peekRoom(id).room, isPublic: true, privacy: 'open' } });
      await live('your room is live');
      applyBrowserChange(id, { kind: 'room', room: { ...peekRoom(id).room, isPublic: false, privacy: 'private' } });
      bar.room = { ...bar.room, roomId: 'somebody-elses-room', hosting: false };
      await live("you are in somebody else's room");
    },
    BEFORE_OWN_ROOM,
  ],
];

/**
 * PLAY in your own open room with something on and something waiting (so the room's own write of the playlist goes behind
 * another): what the store itself holds once everything has landed is the playlist's first song on, its row played, the rest waiting.
 */
async function startWaits(store) {
  const room = await freshRoom({ store });
  room.session.started(video(9));
  room.session.enqueue(song(7), 'end');
  await room.settled();
  room.open();
  lists = playlist(song(1), song(2));
  const said = await press('data-playlist-play');
  await room.settled();
  const truth = await room.repository.readRoom(room.session.id());
  const on = truth === null ? undefined : currentEntry(truth);
  const order = wire.arrived.length > 0 && store === overTheWire ? ` (arrived: ${wire.arrived.slice(-4).join(', ')})` : '';
  assert.equal(on?.link?.title, 'SONG 1', `the shelf said "${said}"; the store has ${on?.link?.title ?? 'nothing'} on${order}`);
  assert.notEqual(on.playedAt, null, `the start reached the store before SONG 1 did: it is on and still waiting${order}`);
  assert.deepEqual(titlesOf(truth.queue), ['SONG 2'], `the store has waiting${order}`);
}

(async () => {
  const answers = [];
  for (const [index, [name, run, before = BEFORE_QUEUE_SAYS]] of claims.entries()) {
    const answer = { n: index + 1, name, ok: true, why: '', before };
    try {
      await run();
    } catch (failure) {
      Object.assign(answer, { ok: false, why: String(failure?.message ?? failure).split('\n').slice(0, 1).join('') });
    }
    answers.push(answer);
  }
  if (args.includes('--json')) console.log(`JSON ${JSON.stringify(answers)}`);
  else for (const one of answers) console.log(`  ${one.ok ? 'ok  ' : 'FAIL'} ${one.n}. ${one.name}${one.ok ? '' : ` :: ${one.why}`}`);
  const failed = answers.filter((one) => !one.ok).length;
  if (!args.includes('--json')) console.log(`\n${answers.length - failed} passed, ${failed} failed`);
  // The browser store's BroadcastChannel would keep this open.
  process.exit(failed === 0 ? 0 : 1);
})();
