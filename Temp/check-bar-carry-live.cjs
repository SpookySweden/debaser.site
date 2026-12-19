/*
 * MEDIA BETWEEN THE BARS in a LIVE room (SPEC-player-bars.md, step 4; l2-bars-4): the REAL carry code (`app/lib/ui/bar-carry-run.ts`, which
 * `BarCarry.tsx` calls) run against stand-ins for the player, the room read and the calls the site's keys make, for the host, a member
 * and a guest. From the root:
 *   npx tsc app/lib/ui/bar-carry-run.ts --rootDir app --outDir Temp/bar-carry-run-out --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop --strict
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
const run = require(path.join(OUT, 'lib/ui/bar-carry-run.js'));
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
function world({ userId, hostId, isPublic, origin, bound, hosting }) {
  const calls = [];
  const read = roomRead({ hostId, isPublic, origin });
  const player = {
    track: SONG_A,
    room: bound ? { hosting } : null,
    queue: [SONG_A],
    audioElement: () => ({ currentTime: 100, pause: () => calls.push('personal-paused') }),
    play: (track, _origin, start) => {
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
    readRoom: async () => read,
    playInMainRoom: (_room, title) => {
      calls.push(`room-plays:${title}`);
      return 'room';
    },
    putInRoom: async (_ctx, what) => {
      calls.push(`room-queue:${what.link.title}`);
      return 'queued';
    },
  };
  return { calls, env };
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
    assert.deepEqual(w.calls, ['room-plays:Alpha', 'personal-plays:Bravo'], JSON.stringify(w.calls));
    none(w.calls, /INTO-THE-ROOM|LEFT-THE-ROOM/, 'the personal half must not go into the room');
    assert.match(store.carryNote().says, /SWAPPED/);
  });

  console.log(`${steps} steps passed`);
})().catch((error) => {
  console.error('FAILED:', error.message);
  process.exit(1);
});
