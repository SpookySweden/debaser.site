/*
 * R1130-53 (b)(i): two screens that mount on the same room together share ONE read of it. On the live board the stream
 * post's LIVE marker and its facts line (StreamRecord.tsx: StreamMarker, StreamRowFacts) mount in one render; the second
 * found the first read out, asked for "once more", and the room was read twice (queue, room, messages, crowns: 4 requests
 * more for every stream post; r3 of the live re-measure, 2026-12-04). The mount's first read now joins one in flight.
 * What still reads again, held here too: a refresh that arrives mid-read (the first-join refresh, a feed change), and a
 * writer whose save was still out when the read started (R1130-12).
 *   npx tsc app/lib/watch/use-watch-room.ts --rootDir app --outDir Temp/watch-join-out --module commonjs --target es2020 --lib es2020,dom --moduleResolution node --skipLibCheck --esModuleInterop
 *   node Temp/check-watch-join.cjs
 *
 * React is stood in for: an effect runs at once and the store's snapshot is read directly, so calling the hook twice in a
 * row is two screens mounting in the same render.
 */
const assert = require('node:assert/strict');
const path = require('node:path');

const OUT = process.env.WATCH_JOIN_OUT ? path.resolve(process.env.WATCH_JOIN_OUT) : path.join(__dirname, 'watch-join-out');

function stub(file, exports) {
  const resolved = require.resolve(path.join(OUT, file));
  require.cache[resolved] = { id: resolved, filename: resolved, loaded: true, exports: { __esModule: true, ...exports } };
}

const reactPath = require.resolve('react', { paths: [path.join(OUT, 'lib', 'watch')] });
require.cache[reactPath] = {
  id: reactPath,
  filename: reactPath,
  loaded: true,
  exports: {
    useCallback: (fn) => fn,
    useEffect: (fn) => {
      fn();
    },
    useSyncExternalStore: (_subscribe, snapshot) => snapshot(),
  },
};

/** A store whose reads are held until the check lets them answer, counted per room. */
const reads = [];
const repository = {
  source: 'supabase',
  readRoom: (id) =>
    new Promise((resolve) => {
      reads.push({ id, answer: () => resolve({ room: { id, origin: 'stream', endedAt: '2026-12-01T00:00:00Z', hostId: 'a', updatedAt: '2026-12-01T00:00:00Z' }, queue: [], messages: [], crowns: [] }) });
    }),
  subscribeRoom: () => () => undefined,
  closeStale: async () => false,
};
stub('lib/watch/repository.js', { getWatchRepository: () => repository, repositoryFor: () => repository });

const watch = require(path.join(OUT, 'lib', 'watch', 'use-watch-room.js'));

const settle = async () => {
  for (let turn = 0; turn < 12; turn += 1) await new Promise((resolve) => setImmediate(resolve));
};
const readsOf = (id) => reads.filter((r) => r.id === id);
/** Answers every read of the room still out. */
async function answerAll(id) {
  for (const r of readsOf(id)) if (!r.done) {
    r.done = true;
    r.answer();
  }
  await settle();
}

/** `WATCH_JOIN_ONLY=2` runs one part alone (to watch each fail on a wrong fix). */
const only = Number(process.env.WATCH_JOIN_ONLY || 0);
const part = (n) => only === 0 || only === n;
let passed = 0;
const ok = (what) => {
  passed += 1;
  console.log(`  ok  ${what}`);
};

(async () => {
  // 1. Two screens mount on one room together (the board's stream post: its LIVE marker and its facts line).
  if (part(1)) {
    const id = 'room-pair';
    watch.useWatchRoom(id, { follow: false });
    watch.useWatchRoom(id, { follow: false });
    assert.equal(readsOf(id).length, 1, 'one read out while both mount');
    await answerAll(id);
    await answerAll(id);
    assert.equal(readsOf(id).length, 1, `two screens mounting together read the room once (read ${readsOf(id).length} times)`);
    assert.ok(watch.peekRoom(id) !== null, 'and both see it');
    ok('two screens mounting on one room together: one read of it');
  }

  // 2. A refresh arriving while the first read is out still reads again (the first-join refresh, a feed change).
  if (part(2)) {
    const id = 'room-refresh';
    watch.useWatchRoom(id, { follow: false });
    watch.applyLocalChange(id, { kind: 'refresh' });
    await answerAll(id);
    assert.equal(readsOf(id).length, 2, `a refresh mid-read is read once more after it (read ${readsOf(id).length} times)`);
    await answerAll(id);
    assert.equal(readsOf(id).length, 2, 'and only once more');
    ok('a refresh that arrives mid-read still reads again, once');
  }

  // 3. A writer whose save was out when the read began: the read is asked again once the save has landed (R1130-12).
  if (part(3)) {
    const id = 'room-writer';
    let mark = 1;
    const stop = watch.keepOwnCopy({ id: () => id, mark: () => mark, saved: () => Promise.resolve(true), isMade: () => true });
    watch.useWatchRoom(id, { follow: false });
    mark = 2; // a write went out while the read was on its way
    await answerAll(id);
    assert.equal(readsOf(id).length, 2, `a read made while this tab was writing is asked again after the save (read ${readsOf(id).length} times)`);
    mark = 2;
    await answerAll(id);
    stop();
    ok('a read that crossed a write is asked again once the save has landed');
  }

  console.log(`watch join checks passed (${passed})`);
})().catch((failure) => {
  console.error(`check-watch-join FAILED: ${failure.message}`);
  process.exitCode = 1;
});
