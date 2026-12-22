/*
 * Private streams (SPEC-privacy-phase-2.md): who can read and write a room in the mock store, and the windows. What the
 * real database lets through is asked at home by check-private-streams.cjs.
 *   npx tsc app/lib/watch/mock-watch-repository.ts app/components/GoLiveWindow.tsx app/components/RoomDoor.tsx app/components/RoomSettingsWindow.tsx --outDir Temp/private-streams-out --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop --jsx react-jsx
 *   node Temp/check-private-streams-code.cjs
 * Its claims are counted by Temp/claims.cjs.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { claim, done } = require('./claims.cjs').claims('private streams, no database');

const OUT = path.join(__dirname, 'private-streams-out');

/* --- the mock store ------------------------------------------------------------------------------- */

async function mock() {
  let viewer = null;
  const store = new Map();
  globalThis.window = {
    localStorage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: (k) => store.delete(k) },
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    dispatchEvent: () => true,
    setInterval,
    clearInterval,
  };
  const authFile = require.resolve(path.join(OUT, 'lib', 'auth', 'mock-auth.js'));
  require.cache[authFile] = { id: authFile, filename: authFile, loaded: true, exports: { getMockAuthRepository: () => ({ getCurrentUser: async () => viewer }) } };
  const { getMockWatchRepository } = require(path.join(OUT, 'lib', 'watch', 'mock-watch-repository.js'));
  const store2 = getMockWatchRepository();
  const a = { id: 'a', displayName: 'A' };
  const b = { id: 'b', displayName: 'B' };
  const c = { id: 'c', displayName: 'C' };

  viewer = a;
  await store2.openRoom({ id: 'r1', host: { id: 'a', label: 'A' }, mediaItemId: null, privacy: 'password', password: 'secret' });
  assert.equal((await store2.readRoom('r1')).room.privacy, 'password', 'the host reads their room');

  viewer = c;
  assert.equal(await store2.readRoom('r1'), null, 'an outsider reads nothing');
  assert.equal((await store2.readDoor('r1')).title, 'THIS ROOM', 'and the door gives no host name');
  for (let i = 0; i < 4; i += 1) assert.equal(await store2.enterRoom('r1', 'nope'), 'wrong');
  assert.equal(await store2.enterRoom('r1', 'nope'), 'locked', 'the fifth wrong try locks');
  assert.equal(await store2.enterRoom('r1', 'secret'), 'locked', 'and then even the right one waits');
  assert.notEqual((await store2.readDoor('r1')).lockedUntil, null, 'the door says so');

  viewer = null;
  assert.equal((await store2.readDoor('r1')).title, null, 'a visitor with no session gets no name');
  assert.equal(await store2.enterRoom('r1', 'secret'), 'refused');

  viewer = b;
  assert.equal(await store2.enterRoom('r1', 'secret'), 'joined', 'the password lets B in');
  assert.ok(await store2.readRoom('r1'), 'and B reads the room');
  const said = await store2.sendMessage({ roomId: 'r1', queueEntryId: null, mediaItemId: null, author: { id: 'b', label: 'B' }, body: 'hello', mediaSeconds: 0 });

  viewer = c;
  await assert.rejects(store2.sendMessage({ roomId: 'r1', queueEntryId: null, mediaItemId: null, author: { id: 'c', label: 'C' }, body: 'no', mediaSeconds: 0 }), 'an outsider cannot talk');

  viewer = b;
  await assert.rejects(store2.setRoomPrivacy('r1', 'open', null), 'only the host changes the setting');
  await assert.rejects(store2.removeFromRoom('r1', 'a'), 'nobody removes the host');

  viewer = a;
  await store2.setRoomPrivacy('r1', 'open', null);
  await store2.sendMessage({ roomId: 'r1', queueEntryId: null, mediaItemId: null, author: { id: 'a', label: 'A' }, body: 'open now', mediaSeconds: 0 });
  viewer = c;
  const opened = await store2.readRoom('r1');
  assert.deepEqual(opened.messages.map((m) => m.body), ['open now'], 'opening a room never opens its past');
  assert.ok(!opened.messages.some((m) => m.id === said.id));

  viewer = a;
  await store2.removeFromRoom('r1', 'b');
  viewer = b;
  assert.equal(await store2.enterRoom('r1', null), 'removed', 'removed means out, and no way back');
  assert.equal((await store2.readDoor('r1')).removed, true);
  await assert.rejects(store2.sendMessage({ roomId: 'r1', queueEntryId: null, mediaItemId: null, author: { id: 'b', label: 'B' }, body: 'still?', mediaSeconds: 0 }));
  delete globalThis.window;
}

/* --- the go-live and door windows, drawn ------------------------------------------------------------ */

function drawn() {
  const source = fs.readFileSync(path.join(__dirname, '..', 'app', 'components', 'GoLiveWindow.tsx'), 'utf8');
  assert.match(source, /useState<RoomPrivacy>\('private'\)/, 'PRIVATE is already picked');
  const GoLiveWindow = require('./private-streams-out/components/GoLiveWindow.js');
  const RoomDoor = require('./private-streams-out/components/RoomDoor.js');
  const RoomSettingsWindow = require('./private-streams-out/components/RoomSettingsWindow.js');
  for (const component of [GoLiveWindow, RoomDoor, RoomSettingsWindow]) assert.equal(typeof component.default, 'function');
}

(async () => {
  await claim('the mock store: outsiders read nothing, the lock holds, removed stays removed, opening never opens the past', mock);
  claim('the go-live and door windows, PRIVATE already picked', drawn);
  done();
  process.exit(0);
})().catch((error) => {
  console.error(`FAILED: ${error.message}`);
  process.exit(1);
});
