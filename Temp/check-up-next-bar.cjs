/*
 * UP NEXT on the player bar (SPEC-up-next.md step 4; Luke, 2026-11-29: "Yes, start step 4"): the bar's queue running out
 * stops it and brings the cards; repeat, PLAY FOR YOU and following bring none; a list pressed as one plays to its end.
 * Offline: pure rules, no browser, no database.
 *   npx tsc app/lib/watch/up-next-bar.ts app/lib/watch/up-next-pick.ts app/lib/watch/up-next-series.ts --outDir Temp/out-up-next-bar --rootDir app --module commonjs --target es2022 --lib es2022,dom,dom.iterable --skipLibCheck --esModuleInterop
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const { barEnd, barEnded, barRanOut, noteBarRanOut, subscribeToBarRanOut } = require('./out-up-next-bar/lib/watch/up-next-bar.js');
const { cardsAllowed, endedEntry } = require('./out-up-next-bar/lib/watch/up-next-pick.js');

let passed = 0;
function check(name, fn) {
  fn();
  passed += 1;
  console.log(`ok  ${name}`);
}

const shelf = ['a', 'b', 'c', 'd'];
const plain = { shelf, at: 0, list: [], radio: false };

check('the bar with nothing queued stops: no next song off the shelf', () => {
  for (const at of [0, 1, 2, 3]) assert.deepEqual(barEnd({ ...plain, at }), { do: 'stop' });
  assert.deepEqual(barEnd({ ...plain, shelf: ['a'] }), { do: 'stop' });
  assert.deepEqual(barEnd({ ...plain, shelf: [], at: 0 }), { do: 'stop' });
});

check('a list pressed as one plays through to its own end, then stops', () => {
  const list = ['b', 'd'];
  assert.deepEqual(barEnd({ ...plain, at: 1, list }), { do: 'walk', to: 3 });
  assert.deepEqual(barEnd({ ...plain, at: 3, list }), { do: 'stop' }, 'the last of the list');
  assert.deepEqual(barEnd({ ...plain, at: 2, list }), { do: 'stop' }, 'something that is not in the list');
});

check('PLAY FOR YOU on: the shelf carries on as it did', () => {
  assert.deepEqual(barEnd({ ...plain, at: 3, radio: true }), { do: 'walk', to: 0 });
  assert.deepEqual(barEnd({ ...plain, shelf: ['a'], radio: true }), { do: 'stop' });
});

check('PLAY FOR YOU, repeat or following: no cards', () => {
  const none = { radio: false, loop: false, following: false };
  assert.equal(cardsAllowed(none), true);
  for (const one of ['radio', 'loop', 'following']) assert.equal(cardsAllowed({ ...none, [one]: true }), false, one);
});

const entry = (id, url, more = {}) => ({ id, roomId: 'r', position: 0, inQueue: true, mediaItemId: null, link: { url, kind: 'audio', title: url }, series: null, addedBy: 'me', addedAt: '2026-11-29T10:00:00.000Z', playedAt: '2026-11-29T10:00:00.000Z', playIndex: 1, ...more });
const read = (queue, room = {}) => ({ room: { id: 'r', currentEntryId: null, endedAt: null, clearedAt: null, origin: 'music', ...room }, queue });

check('which ending it was: the song the bar ran out on, whether your room still has it on or has gone black', () => {
  const last = entry('two', '/b.mp3', { playIndex: 2 });
  const queue = [entry('one', '/a.mp3'), last];
  const paused = read(queue, { currentEntryId: 'two' });
  assert.equal(endedEntry(paused), null, 'step 3 alone sees no ending while the song is still on');
  assert.equal(barEnded(paused, '/b.mp3')?.id, 'two');
  assert.equal(barEnded(read(queue), '/b.mp3')?.id, 'two', 'black, as with the room window drawn');
  assert.equal(endedEntry(read(queue))?.id, 'two', 'and step 3 names the same one, so both share the same cards');
});

check('no ending: something waits, something else has been on since, or the room never had the song', () => {
  const queue = [entry('one', '/a.mp3'), entry('two', '/b.mp3', { playIndex: 2 })];
  assert.equal(barEnded(read([...queue, entry('three', '/c.mp3', { playedAt: null, playIndex: null })], { currentEntryId: 'two' }), '/b.mp3'), null, 'queued');
  assert.equal(barEnded(read(queue, { currentEntryId: 'two' }), '/a.mp3'), null, 'an earlier song');
  assert.equal(barEnded(read(queue, { currentEntryId: 'one' }), '/b.mp3'), null, 'another is on');
  assert.equal(barEnded(read(queue), '/profile.mp3'), null, 'never filed in the room');
  assert.equal(barEnded(read(queue, { endedAt: '2026-11-29T11:00:00.000Z' }), '/b.mp3'), null);
  assert.equal(barEnded(read([]), '/b.mp3'), null);
});

check('the note is told once per change, and cleared', () => {
  let told = 0;
  const off = subscribeToBarRanOut(() => (told += 1));
  assert.equal(barRanOut(), null);
  noteBarRanOut('/b.mp3');
  noteBarRanOut('/b.mp3');
  assert.equal(barRanOut(), '/b.mp3');
  noteBarRanOut(null);
  off();
  noteBarRanOut('/c.mp3');
  noteBarRanOut(null);
  assert.equal(told, 2);
});

/* The bar itself asks the rule: it no longer walks on of its own. The drive (scripts/drive-up-next.cjs) proves it. */
check('the player asks that rule at a song’s end, and notes the ending only when it stops', () => {
  const source = fs.readFileSync(path.join(__dirname, '..', 'app', 'components', 'MusicPlayerProvider.tsx'), 'utf8');
  // The handler that moves on: from the note about ending to its own subscription (another `ended` listener comes first).
  const from = source.indexOf('// Ending: repeat this one');
  assert.ok(from >= 0);
  const ended = source.slice(from, source.indexOf("audio.addEventListener('ended', onEnded)", from));
  assert.match(ended, /barEnd\(\{/);
  assert.match(ended, /noteBarRanOut\(/);
  assert.doesNotMatch(ended, /nextIndex\(/);
});

console.log(`\n${passed} checks passed.`);
