/*
 * MEDIA BETWEEN THE BARS in a LIVE room (SPEC-player-bars.md, step 4; l2-bars-4): the REAL carry code (`app/lib/ui/bar-carry-run.ts`, which
 * `BarCarry.tsx` calls) run against stand-ins for the player, the room read and the calls the site's keys make, for the host, a member
 * and a guest. From the root:
 *   npx tsc app/lib/ui/bar-carry-run.ts app/lib/watch/go-live-carry.ts --rootDir app --outDir Temp/bar-carry-run-out --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop --strict
 *   node Temp/check-bar-carry-live.cjs
 *
 * The stand-in player does what the real one does when it is bound to a room (MusicPlayerProvider `play`): a play that is not marked
 * `follow` goes INTO the room when the person hosts it, and takes the person OUT of it when they do not. The check expects, in a room gone
 * live or one that is not yours: no play into the room, no leaving it, no start in the room's own player; nothing but the room's queue.
 * And in the host's own private room (bound, hosting, not public): a swap plays the personal half on the personal player alone.
 *
 * Shown red twice by planting the bug (see the hand-over): `follow: true` taken out of `startPersonal`, and the live-room guard taken out.
 */
const assert = require('node:assert/strict');
const path = require('node:path');

const OUT = path.join(__dirname, 'bar-carry-run-out');
// The page's window, as far as the room and floating modules ask of it.
global.window = { setTimeout, clearTimeout, location: { search: '', pathname: '/forum' }, history: { replaceState() {}, pushState() {} }, addEventListener() {}, removeEventListener() {}, dispatchEvent() {}, localStorage: { getItem: () => null, setItem() {}, removeItem() {} } };
const run = require(path.join(OUT, 'lib/ui/bar-carry-run.js'));
const goLive = require(path.join(OUT, 'lib/watch/go-live-carry.js'));
const floating = require(path.join(OUT, 'lib/ui/floating-player.js'));
const store = require(path.join(OUT, 'lib/ui/bar-carry-store.js'));

const SONG_A = { id: 'a', title: 'Alpha', credit: '', kind: '', src: 'https://x.test/a.mp3', length: '2:00', tags: [], folderPath: null, shelf: 'bucket' };
const SONG_B = { id: 'b', title: 'Bravo', credit: '', kind: '', src: 'https://x.test/b.mp3', length: '2:00', tags: [], folderPath: null, shelf: 'bucket' };
const link = (song) => ({ url: song.src, kind: 'audio', title: song.title });

/** A room read: its current play is Bravo, a song. */
function roomRead({ hostId, isPublic, origin }) {
  const now = new Date().toISOString();
  return {
    room: { id: 'r1', originalHostId: hostId, originalHostLabel: 'HOST', hostId, forumThreadId: null, currentEntryId: 'e1', positionSeconds: 30, isPlaying: true, startedAt: now, updatedAt: now, endedAt: null, origin, isPublic, privacy: isPublic ? 'open' : 'host', clearedAt: null, name: null, topic: null, addMode: 'everyone', guestsCanTalk: true },
    queue: [{ id: 'e1', roomId: 'r1', link: link(SONG_B), position: 0, playIndex: 0, playedAt: now, inQueue: true, addedBy: hostId }],
    crowns: [],
    members: [],
  };
}

/** The stand-ins, and the record of what the carry did to them. */
function world({ userId, hostId, isPublic, origin, bound, hosting, readFails = false, personalFails = false }) {
  const calls = [];
  const read = roomRead({ hostId, isPublic, origin });
  const player = {
    track: SONG_A,
    room: bound ? { hosting } : null,
    queue: [SONG_A],
    audioElement: () => ({ currentTime: 100, pause: () => calls.push('personal-paused') }),
    play: (track, _origin, start) => {
      if (personalFails) throw new Error('the personal player refused');
      if (start && start.follow === true) calls.push(`personal-plays:${track.title}`);
      else if (bound && hosting) calls.push(`INTO-THE-ROOM:${track.title}`);
      else if (bound) calls.push(`LEFT-THE-ROOM:${track.title}`);
      else calls.push(`personal-plays:${track.title}`);
    },
  };
  const env = {
    player,
    userId,
    roomId: 'r1',
    latest: () => ({ player, roomId: 'r1' }),
    stopFollowing: () => calls.push('stop-following'),
    readRoom: async () => {
      if (readFails) throw new Error('the network is down');
      return read;
    },
    playInMainRoom: (_room, title) => {
      calls.push(`room-plays:${title}`);
      return 'room';
    },
    putInRoom: async (_ctx, what) => {
      calls.push(`room-queue:${what.link.title}`);
      return 'queued';
    },
  };
  return { calls, env, read };
}

let steps = 0;
const step = async (name, fn) => {
  await fn();
  steps += 1;
  console.log(`  ok  ${name}`);
};
const none = (calls, re, words) => assert.deepEqual(calls.filter((call) => re.test(call)), [], words);

(async () => {
  for (const from of ['personal', 'room']) {
    await step(`the HOST of a room gone LIVE: a carry (${from}) never plays into it, leaves it or starts in it; only its queue is touched`, async () => {
      const w = world({ userId: 'host', hostId: 'host', isPublic: true, origin: 'music', bound: true, hosting: true });
      await run.carryOut(from, from === 'personal' ? 'room' : 'personal', w.env);
      none(w.calls, /INTO-THE-ROOM|LEFT-THE-ROOM|room-plays|personal-plays/, JSON.stringify(w.calls));
    });

    await step(`a MEMBER of somebody's room (${from}): nothing plays into it, nobody is taken out of it`, async () => {
      const w = world({ userId: 'guest-account', hostId: 'host', isPublic: true, origin: 'music', bound: true, hosting: false });
      await run.carryOut(from, from === 'personal' ? 'room' : 'personal', w.env);
      none(w.calls, /INTO-THE-ROOM|LEFT-THE-ROOM|room-plays|personal-plays/, JSON.stringify(w.calls));
    });

    await step(`a GUEST (signed out) (${from}): asked to log in, nothing is called`, async () => {
      const w = world({ userId: null, hostId: 'host', isPublic: true, origin: 'music', bound: true, hosting: false });
      await run.carryOut(from, from === 'personal' ? 'room' : 'personal', w.env);
      assert.deepEqual(w.calls, [], JSON.stringify(w.calls));
    });
  }

  await step('the host: personal to a live room puts the song in the room\'s QUEUE and the bar says so', async () => {
    const w = world({ userId: 'host', hostId: 'host', isPublic: true, origin: 'music', bound: true, hosting: true });
    await run.carryOut('personal', 'room', w.env);
    assert.deepEqual(w.calls, ['room-queue:Alpha'], JSON.stringify(w.calls));
    assert.match(store.carryNote().says, /ADDED TO THE ROOM/);
  });

  await step('the host in their OWN PRIVATE room (bound, hosting, not public): a swap plays the personal half on the personal player alone', async () => {
    const w = world({ userId: 'host', hostId: 'host', isPublic: false, origin: 'music', bound: true, hosting: true });
    await run.carryOut('personal', 'room', w.env);
    assert.deepEqual(w.calls, ['room-plays:Alpha', 'personal-plays:Bravo', 'stop-following'], JSON.stringify(w.calls));
    none(w.calls, /INTO-THE-ROOM|LEFT-THE-ROOM/, 'the personal half must not go into the room');
    assert.match(store.carryNote().says, /SWAPPED/);
  });

  await step('UNDO after the room went LIVE in the 8 seconds: it plays nothing into the room and says the room is live (review M2)', async () => {
    const w = world({ userId: 'host', hostId: 'host', isPublic: false, origin: 'music', bound: true, hosting: true });
    await run.carryOut('personal', 'room', w.env);
    assert.match(store.carryNote().says, /SWAPPED/);
    const undo = store.carryNote().undo;
    assert.equal(typeof undo, 'function', 'the swap offers UNDO');
    w.calls.length = 0;
    w.read.room.isPublic = true; // GO LIVE, a moment after the swap
    undo();
    await new Promise((resolve) => setTimeout(resolve, 50));
    assert.deepEqual(w.calls, [], JSON.stringify(w.calls));
    assert.match(store.carryNote().says, /LIVE/);
  });

  await step('UNDO while the room is still yours and private puts both bars back', async () => {
    const w = world({ userId: 'host', hostId: 'host', isPublic: false, origin: 'music', bound: true, hosting: true });
    await run.carryOut('personal', 'room', w.env);
    const undo = store.carryNote().undo;
    w.calls.length = 0;
    undo();
    await new Promise((resolve) => setTimeout(resolve, 50));
    assert.deepEqual(w.calls, ['room-plays:Bravo', 'personal-plays:Alpha', 'stop-following'], JSON.stringify(w.calls));
  });

  await step('two carries at once do it once (review S3)', async () => {
    const w = world({ userId: 'host', hostId: 'host', isPublic: false, origin: 'music', bound: true, hosting: true });
    await Promise.all([run.carryOut('personal', 'room', w.env), run.carryOut('personal', 'room', w.env)]);
    assert.deepEqual(w.calls, ['room-plays:Alpha', 'personal-plays:Bravo', 'stop-following'], JSON.stringify(w.calls));
  });

  const bar = { playing: false, track: undefined, audioElement: () => null };
  const onScreen = (extra) => floating.playFloating({ id: 'file:v1', title: 'A VIDEO', shape: 'video', room: { mediaItemId: 'v1' }, player: { kind: 'file', src: '/assets/v.webm' }, ...extra });
  await step('GO LIVE carries a video on the room\'s screen (the control)', async () => {
    onScreen({});
    assert.notEqual(goLive.whatToCarry(bar, false).video, null);
    floating.closeFloating();
  });
  await step('GO LIVE never carries a video on the PERSONAL bar into the room (review M1)', async () => {
    onScreen({ bar: 'personal' });
    assert.equal(goLive.whatToCarry(bar, false).video, null);
    assert.equal(goLive.whatToCarry(bar, true).video, null);
    floating.closeFloating();
  });

  await step('the room windows take no video on the PERSONAL bar as their screen (review M3), and take any other', async () => {
    onScreen({ bar: 'personal' });
    assert.equal(floating.roomScreenOf(floating.floatingState().entry), null);
    floating.closeFloating();
    onScreen({});
    assert.notEqual(floating.roomScreenOf(floating.floatingState().entry), null);
    floating.closeFloating();
  });

  await step('a room that cannot be read says so, and touches nothing (review S4)', async () => {
    const w = world({ userId: 'host', hostId: 'host', isPublic: false, origin: 'music', bound: true, hosting: true, readFails: true });
    await run.carryOut('personal', 'room', w.env);
    assert.deepEqual(w.calls, [], JSON.stringify(w.calls));
    assert.match(store.carryNote().says, /COULD NOT BE READ/);
  });

  await step('a swap whose personal half fails after the room took its part says so, not "both as they were" (review S5)', async () => {
    const w = world({ userId: 'host', hostId: 'host', isPublic: false, origin: 'music', bound: true, hosting: true, personalFails: true });
    await run.carryOut('personal', 'room', w.env);
    assert.deepEqual(w.calls, ['room-plays:Alpha'], JSON.stringify(w.calls), 'a play that throws has not ended the follow');
    assert.match(store.carryNote().says, /THE ROOM TOOK IT/);
    assert.doesNotMatch(store.carryNote().says, /BOTH BARS ARE AS THEY WERE/);
  });

  await step('a signed-out visitor whose room cannot be read is still told to LOG IN, not that the room could not be read (review)', async () => {
    const w = world({ userId: null, hostId: 'host', isPublic: false, origin: 'music', bound: false, hosting: false, readFails: true });
    await run.carryOut('personal', 'room', w.env);
    assert.deepEqual(w.calls, [], JSON.stringify(w.calls));
    assert.match(store.carryNote().says, /LOG IN/);
  });

  console.log(`${steps} steps passed`);
})().catch((error) => {
  console.error('FAILED:', error.message);
  process.exit(1);
});
