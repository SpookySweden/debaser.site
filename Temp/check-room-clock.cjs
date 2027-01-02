/*
 * A write about something else never moves the song on (R1130-11, R1130-25). The database stamps a room anew on every
 * write and the clock runs from the stamp, so WHO CAN JOIN, CHAT ON DISCUSSION and GO LIVE write the clock first. Offline.
 *   npx tsc app/lib/watch/mock-watch-repository.ts app/lib/watch/keep-clock.ts --outDir Temp/out-room-clock --rootDir app --module commonjs --target es2022 --lib es2022,dom --skipLibCheck --esModuleInterop --moduleResolution node
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
// The mock store asks who is signed in: the host, here.
const authFile = require.resolve('./out-room-clock/lib/auth/mock-auth.js');
require.cache[authFile] = { id: authFile, filename: authFile, loaded: true, exports: { getMockAuthRepository: () => ({ getCurrentUser: async () => ({ id: 'host', displayName: 'HOST' }) }) } };
const { hostPosition } = require('./out-room-clock/lib/watch/rules.js');
const { writeClockFirst } = require('./out-room-clock/lib/watch/keep-clock.js');
const { getMockWatchRepository } = require('./out-room-clock/lib/watch/mock-watch-repository.js');

const later = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
/** How far a room's clock may sit from where it should after a write: a write's own time, never the age of the song. */
const CLOSE = 0.25;

(async () => {
  const repo = getMockWatchRepository();
  const read = async (id) => (await repo.readRoom(id)).room;

  /** A playing room whose place was last written a while ago, then `change`: how far the clock moved from where it was due. */
  async function slip(id, change, { first = true } = {}) {
    await repo.openRoom({ id, host: { id: 'host', label: 'HOST' }, mediaItemId: null });
    await repo.writePlayback(id, { currentEntryId: 'song', positionSeconds: 100, isPlaying: true });
    await later(700);
    const room = await read(id);
    const due = hostPosition(room, Date.now());
    const asked = Date.now();
    if (first) await writeClockFirst(repo, room);
    await change(id);
    const now = Date.now();
    return hostPosition(await read(id), now) - (due + (now - asked) / 1000);
  }

  const door = (id) => repo.setRoomPrivacy(id, 'private', null);
  const discuss = (id) => repo.setChatOnDiscuss(id, false);

  // The mock stamps as the database does, so without the clock written first both writes take the song back.
  assert.ok((await slip('clock-1', door, { first: false })) < -0.5, 'WHO CAN JOIN alone restamps the room');
  assert.ok((await slip('clock-2', discuss, { first: false })) < -0.5, 'CHAT ON DISCUSSION alone restamps the room');

  assert.ok(Math.abs(await slip('clock-3', door)) < CLOSE, 'WHO CAN JOIN keeps the song where it was');
  assert.ok(Math.abs(await slip('clock-4', discuss)) < CLOSE, 'CHAT ON DISCUSSION keeps the song where it was');

  // Paused, ended or empty: nothing is written.
  const writes = [];
  const spy = { writePlayback: async (...args) => writes.push(args) };
  const base = { id: 'r', endedAt: null, currentEntryId: 'song', isPlaying: true, positionSeconds: 5, updatedAt: new Date().toISOString() };
  for (const room of [{ ...base, isPlaying: false }, { ...base, endedAt: 'x' }, { ...base, currentEntryId: null }]) await writeClockFirst(spy, room);
  assert.equal(writes.length, 0, 'nothing to keep, nothing written');

  // Every key that makes one of these writes asks for the clock first.
  const settings = fs.readFileSync('app/components/RoomSettingsWindow.tsx', 'utf8');
  assert.match(settings, /await writeClockFirst\(getWatchRepository\(\), room\);\s*await getWatchRepository\(\)\.setRoomPrivacy\(/, 'WHO CAN JOIN');
  assert.match(settings, /await writeClockFirst\(getWatchRepository\(\), room\);\s*await getWatchRepository\(\)\.setChatOnDiscuss\(/, 'CHAT ON DISCUSSION');
  const keys = fs.readFileSync('app/components/MainRoomKeys.tsx', 'utf8');
  assert.match(keys, /await writeClockFirst\(getWatchRepository\(\), room\);\s*const roomId = await ownRoomWritten\(room\.id\);\s*await getWatchRepository\(\)\.announceRoom\(roomId, /, 'GO LIVE');

  console.log('ok');
  process.exit(0);
})().catch((failure) => {
  console.error(failure);
  process.exit(1);
});
