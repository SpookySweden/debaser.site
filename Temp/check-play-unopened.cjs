/**
 * PLAY in your main room with `{ open: false }` (the phone, SPEC-android-app.md step 6, the coordinator's (B) 2026-12-02):
 * puts the video on in your room without opening the desktop's room window, and hands back the room's id; with no
 * option the desktop's PLAY still opens the window (openWatch), as before. Held against main-room-play.ts itself.
 *
 * Steps (above the fold, because `run-checks.cjs` only reads the first 20 lines for these):
 *   npx tsc app/lib/watch/main-room-play.ts --rootDir app --outDir Temp/play-unopened-out --module commonjs --target es2020 --moduleResolution node --jsx react-jsx --skipLibCheck --esModuleInterop
 *
 * What it holds:
 *   1. The desktop path (no option), a saved room: 'room', and the room's window opens on it.
 *   2. The desktop path, a room not saved yet: the window opens on the saved room's id once it is written.
 *   3. `{ open: false }`, a saved room: the room's id, the video filed in it, and no window.
 *   4. `{ open: false }`, a room not saved yet: the saved room's id once it is written, and no window.
 *   5. `{ open: false }` with no main room yet: null, nothing filed.
 */
const assert = require('node:assert/strict');

global.window = { setTimeout, clearTimeout, location: { search: '', pathname: '/forum' }, history: { replaceState() {}, pushState() {} }, addEventListener() {}, removeEventListener() {} };

const play = require('./play-unopened-out/lib/watch/main-room-play.js');
const own = require('./play-unopened-out/lib/watch/own-room-client.js');
const watchWindow = require('./play-unopened-out/lib/watch/watch-window.js');

let passed = 0;
const pass = (what) => {
  passed += 1;
  console.log(`  ok  ${what}`);
};
const tick = () => new Promise((resolve) => setTimeout(resolve, 0));
const LINK = { url: 'https://example.test/one.mp4', kind: 'video', title: 'ONE' };

/** A main room as far as main-room-play asks of it; `savedAs` is the id the database gives a room written now. */
function room(id, made, savedAs = id) {
  let current = made ? id : null;
  const filed = [];
  return {
    filed,
    session: {
      id: () => current,
      isMade: () => current !== null,
      started: (link) => {
        filed.push(link.url);
        return { id: `entry-${filed.length}` };
      },
      startedFile: (mediaItemId) => {
        filed.push(mediaItemId);
        return { id: `entry-${filed.length}` };
      },
      saved: async () => {
        current = savedAs;
      },
      ensureMade: async () => true,
    },
  };
}
const setRoom = (r, roomId) => own.setOwnRoom({ session: r === null ? null : r.session, roomId, hostId: 'user-a', visitor: false, waiting: false });
const shownRoom = () => {
  const shown = watchWindow.watchWindowState();
  return shown.open && shown.focus?.kind === 'room' ? shown.focus.roomId : null;
};

(async () => {
  // 1. The desktop path, a saved room.
  watchWindow.closeWatch();
  const one = room('room-1', true);
  setRoom(one, 'room-1');
  assert.equal(play.playInMainRoom({ link: LINK }, 'ONE'), 'room');
  await tick();
  assert.equal(shownRoom(), 'room-1', 'the desktop PLAY opens your room window (openWatch)');
  assert.deepEqual(one.filed, [LINK.url]);
  pass('no option, a saved room: the room window opens on it, as before');

  // 2. The desktop path, a room not saved yet.
  watchWindow.closeWatch();
  const two = room('room-2', false, 'room-2-saved');
  setRoom(two, 'room-2');
  assert.equal(play.playInMainRoom({ link: LINK }, 'ONE'), 'room');
  await tick();
  await tick();
  assert.equal(shownRoom(), 'room-2-saved', 'the window opens on the room the database wrote');
  pass('no option, a room not saved yet: the window opens once it is written');

  // 3. { open: false }, a saved room.
  watchWindow.closeWatch();
  const three = room('room-3', true);
  setRoom(three, 'room-3');
  const went3 = play.playInMainRoom({ link: LINK }, 'ONE', 42, { open: false });
  assert.ok(went3 instanceof Promise, 'hands back a promise of the room id');
  assert.equal(await went3, 'room-3');
  await tick();
  assert.equal(watchWindow.watchWindowState().open, false, 'no room window');
  assert.deepEqual(three.filed, [LINK.url], 'the video is filed in your room');
  pass('{ open: false }, a saved room: its id, the video on, no window');

  // 4. { open: false }, a room not saved yet.
  const four = room('room-4', false, 'room-4-saved');
  setRoom(four, 'room-4');
  assert.equal(await play.playInMainRoom({ mediaItemId: 'file-4' }, 'FOUR', null, { open: false }), 'room-4-saved');
  await tick();
  assert.equal(watchWindow.watchWindowState().open, false, 'no room window');
  assert.deepEqual(four.filed, ['file-4']);
  pass('{ open: false }, a room not saved yet: the saved id once written, no window');

  // 5. { open: false }, no main room yet.
  setRoom(null, null);
  assert.equal(await play.playInMainRoom({ link: LINK }, 'ONE', null, { open: false }), null);
  assert.equal(watchWindow.watchWindowState().open, false);
  pass('{ open: false } with no main room yet: null');

  console.log(`check-play-unopened: ${passed} passed`);
})().catch((failure) => {
  console.error(failure);
  process.exitCode = 1;
});
