/*
 * R1130-42: GO LIVE a second time, after END FOR EVERYBODY, opens the room. Your new main room is held only in this
 * browser until something needs it written. The live database's line to a room reads it again as soon as it joins, and
 * a room that is not written yet answers "no such room": that answer must not wipe the browser's copy. The mock store
 * never reads on joining, so only a stand-in like the live one shows the fault.
 *   npx tsc app/lib/watch/use-watch-room.ts app/lib/watch/own-room.ts --rootDir app --outDir Temp/room-wipe-out --module commonjs --target es2020 --lib es2020,dom --moduleResolution node --skipLibCheck --esModuleInterop
 *   node Temp/check-room-wipe.cjs
 */
const assert = require('node:assert/strict');
const path = require('node:path');

const OUT = path.join(__dirname, 'room-wipe-out');

function stub(file, exports) {
  const resolved = require.resolve(path.join(OUT, file));
  require.cache[resolved] = { id: resolved, filename: resolved, loaded: true, exports: { __esModule: true, ...exports } };
}

/** The live store as far as this needs it: a room exists once it has been written. */
const written = new Map();
const database = { refuse: null };
const repository = {
  source: 'supabase',
  findMusicRoom: async () => null,
  readRoom: async (id) => written.get(id) ?? null,
  openOwnRoom: async ({ id, host }) => {
    if (database.refuse !== null) throw database.refuse;
    const made = { room: { id, hostId: host.id, origin: 'music', endedAt: null, currentEntryId: null }, queue: [], messages: [], crowns: [] };
    written.set(id, made);
    return made;
  },
  // The live line: it reads the room again as soon as it has joined (`subscribeRoom`, supabase-watch-repository.ts).
  subscribeRoom: (_id, onChange) => {
    queueMicrotask(() => onChange({ kind: 'refresh' }));
    return () => undefined;
  },
  closeStale: async () => false,
};
stub('lib/watch/repository.js', { getWatchRepository: () => repository, repositoryFor: () => repository });

const watch = require(path.join(OUT, 'lib', 'watch', 'use-watch-room.js'));
const { OwnRoomSession, OwnRoomRefusal } = require(path.join(OUT, 'lib', 'watch', 'own-room.js'));

const settle = async () => {
  for (let turn = 0; turn < 12; turn += 1) await new Promise((resolve) => setImmediate(resolve));
};

let made = 0;
function mine() {
  const session = new OwnRoomSession({
    repository,
    host: { id: 'me', label: 'ME' },
    store: { get: watch.peekRoom, prime: watch.primeRoom, apply: watch.applyBrowserChange },
    newId: () => `room-${(made += 1)}`,
    now: () => Date.now(),
  });
  watch.keepOwnCopy(session);
  return session;
}

/** What the page does for your room: follows it, which on the live store reads it again at once. */
async function joined(id) {
  watch.applyLocalChange(id, { kind: 'refresh' });
  await settle();
}

/** A write for the old room is still out at END; its answer comes after the next GO LIVE was pressed. */
async function lateAnswer(answer) {
  const session = mine();
  await session.load();
  await session.ensureMade();
  const ended = session.id();
  let held;
  repository.addOwnEntries = () => new Promise((resolve, reject) => (held = { resolve, reject }));
  // (A link the room's store takes: one it would refuse is turned down before anything is written, since 2026-12-19.)
  session.enqueue({ url: 'https://x.test/song.mp3', kind: 'audio', title: 'A SONG' }, 'end');
  session.renew(ended);
  const id = session.id();
  const pressed = session.ensureMade();
  answer(held);
  assert.equal(await pressed, true);
  assert.ok(written.has(id), 'said yes, but the new room was never written: the late answer took its write away');
}

const STEPS = {
  async 'a late refusal for the ended room does not take the new room with it'() {
    await lateAnswer((held) => held.reject(new OwnRoomRefusal('THE ROOM HAS ENDED')));
  },
  async 'nor does a late success'() {
    await lateAnswer((held) => held.resolve());
  },
  async 'a new room not written yet stays in the browser, and GO LIVE writes it'() {
    const session = mine();
    await session.load();
    const id = session.id();
    await joined(id);
    assert.notEqual(watch.peekRoom(id), null, 'the join-time read wiped the room that is only in this browser');
    assert.equal(await session.ensureMade(), true);
    assert.ok(written.has(id), 'the room reached the database');
  },
  async 'after END FOR EVERYBODY the next room does the same'() {
    const session = mine();
    await session.load();
    await session.ensureMade();
    const ended = session.id();
    session.renew(ended);
    const id = session.id();
    assert.notEqual(id, ended);
    await joined(id);
    assert.notEqual(watch.peekRoom(id), null, 'the new room was wiped');
    assert.equal(await session.ensureMade(), true);
    assert.ok(written.has(id));
  },
  async 'a refused write is not reported as a room that is there'() {
    const session = mine();
    await session.load();
    database.refuse = new OwnRoomRefusal('NOT ALLOWED');
    try {
      assert.equal(await session.ensureMade(), false, 'ensureMade said yes to a room the database refused');
    } finally {
      database.refuse = null;
    }
    assert.equal(await session.ensureMade(), true, 'and the next press asks again');
  },
  async 'a press that finds no copy of the room does not leave it marked as there'() {
    let gone = false;
    const session = new OwnRoomSession({
      repository,
      host: { id: 'me', label: 'ME' },
      store: { get: (id) => (gone ? null : watch.peekRoom(id)), prime: watch.primeRoom, apply: watch.applyBrowserChange },
      newId: () => `room-${(made += 1)}`,
      now: () => Date.now(),
    });
    await session.load();
    gone = true;
    await assert.rejects(session.ensureMade(), /NOT READY/);
    assert.equal(session.isMade(), false, 'marked as there, though nothing was written: the next press opens NO SUCH STREAM');
    gone = false;
    assert.equal(await session.ensureMade(), true);
    assert.ok(written.has(session.id()), 'the next press writes it');
  },
  async 'a written room that has gone is still shown as gone'() {
    const session = mine();
    await session.load();
    await session.ensureMade();
    const id = session.id();
    written.delete(id);
    await joined(id);
    assert.equal(watch.peekRoom(id), null);
  },
};

(async () => {
  let failed = 0;
  for (const [name, run] of Object.entries(STEPS)) {
    try {
      database.refuse = null;
      await run();
      console.log(`  ok   ${name}`);
    } catch (failure) {
      failed += 1;
      console.log(`  FAIL ${name}: ${failure.message.split('\n')[0]}`);
    }
  }
  console.log(failed > 0 ? `room wipe: ${failed} failed` : 'room wipe: ok');
  process.exit(failed > 0 ? 1 : 0);
})();
