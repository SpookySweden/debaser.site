/*
 * LISTEN OFFLINE push 1, KEEP OFFLINE (SPEC-listen-offline.md, card R1205-23; Luke, 2026-12-06: "1a, but it can also be
 * kept on their pc in their file system if they want to prevent wiping"; "A1: share the 2 GB"). The keep's index, pure.
 *   npx tsc app/lib/offline/keep-index.ts --outDir Temp/out-listen-offline --rootDir app --module commonjs --target es2022 --lib es2022,dom --skipLibCheck --esModuleInterop --moduleResolution node
 *   npx tsc app/lib/ui/floating-player.ts app/lib/web/hover-preview.ts --outDir Temp/out-listen-offline --rootDir app --module commonjs --target es2022 --lib es2022,dom --skipLibCheck --esModuleInterop --moduleResolution node
 *
 * - the index is per account: another account's entries, junk, repeats, a size over the room, a file name that could
 *   leave its folder, are all dropped; the key carries the account
 * - the 2 GB room is one sum for songs and videos together (A1); past it the things played longest ago go first,
 *   never what this same keep adds, and a thing bigger than the room is refused; the words say which made room
 * - sizes before keeping come from the length (about 1 MB a minute for the sound, 10 for a video), "ABOUT 40 MB"
 * - the browser's answer to keeping the space: its refusal is said, its promise is not
 * - a kept playlist follows its playlist: songs added are kept (asked first over 50), taken out are let go, unless
 *   another playlist still holds them
 * - push 2: a kept video swapped into the floating player is still "a video plays" for the MEDIA window's no-preview rule
 *   (media-window's `videoPlaying`, read through the floating player's entry and clock), and pausing its <video> pauses it
 */
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'Temp', 'out-listen-offline');

let passed = 0;
const fail = (message) => {
  console.log(`FAIL ${message}`);
  process.exit(1);
};
const ok = (condition, message) => {
  if (!condition) fail(message);
  passed += 1;
};
const same = (got, wanted, message) => {
  const a = JSON.stringify(got);
  const b = JSON.stringify(wanted);
  if (a !== b) fail(`${message}: got ${a}, wanted ${b}`);
  passed += 1;
};

const keep = require(path.join(OUT, 'lib', 'offline', 'keep-index.js'));
const GB = 1024 ** 3;
const MB = 1024 ** 2;
const A = 'acct-a';
const B = 'acct-b';
const thing = (account, id, over = {}) => ({
  key: keep.keepKey(account, id, over.form ?? 'audio'),
  accountId: account,
  thingId: id,
  form: 'audio',
  title: id,
  url: `https://example.org/${id}`,
  bytes: 10 * MB,
  keptAt: '2026-12-01T00:00:00.000Z',
  playedAt: '2026-12-01T00:00:00.000Z',
  lists: [],
  file: `${id}.m4a`,
  ...over,
});

// The index, per account.
same(keep.KEEP_ROOM_BYTES, 2 * GB, 'the room is 2 GB (Luke 1a)');
ok(keep.keepKey(A, 'song:1', 'audio') !== keep.keepKey(B, 'song:1', 'audio'), 'the key carries the account: two accounts never share an entry');
ok(keep.keepKey(A, 'song:1', 'audio') !== keep.keepKey(A, 'song:1', 'video'), 'and the form: a video kept as sound and as picture are two entries');
const mixed = [
  thing(A, 'one'),
  thing(B, 'theirs'),
  thing(A, 'one'),
  { ...thing(A, 'bad-key'), key: 'acct-b|audio|bad-key' },
  thing(A, 'huge', { bytes: 3 * GB }),
  thing(A, 'half', { bytes: 1.5 }),
  thing(A, 'climb', { file: '../escape.m4a' }),
  thing(A, 'dot', { file: '.hidden' }),
  thing(A, 'no-time', { playedAt: 'yesterday' }),
  thing(A, 'form', { form: 'picture' }),
  null,
  'junk',
  thing(A, 'two', { lists: ['list-1', 'list-1', 7], title: 'x'.repeat(900) }),
];
const read = keep.readKeepIndex(mixed, A);
same(read.map((one) => one.thingId), ['one', 'two'], "this account's good entries only: another's, repeats, a wrong key, a size over the room or not whole, a file name leaving the folder, a bad time or form, junk: dropped");
same(read[1].lists, ['list-1'], 'its lists, each once, ids only');
same(read[1].title.length, 300, 'a title cut to 300');
same(keep.readKeepIndex(mixed, B).map((one) => one.thingId), ['theirs'], 'another account reads its own and none of these');
same(keep.readKeepIndex(mixed, ''), [], 'no account: nothing');
same(keep.readKeepIndex({ not: 'a list' }, A), [], 'a store holding something else: nothing');

// The room: one sum, the oldest played go first.
const full = [
  thing(A, 'old', { bytes: 700 * MB, playedAt: '2026-11-01T00:00:00.000Z' }),
  thing(A, 'video', { form: 'video', bytes: 900 * MB, playedAt: '2026-11-20T00:00:00.000Z' }),
  thing(A, 'new', { bytes: 400 * MB, playedAt: '2026-12-05T00:00:00.000Z' }),
];
same(keep.keptBytes(full), 2000 * MB, 'songs and videos count in one sum (Luke A1)');
same(keep.makeRoom(full, 40 * MB), { fits: true, letGo: [] }, 'room left: nothing goes');
same(keep.makeRoom(full, 100 * MB).letGo.map((one) => one.thingId), ['old'], 'past the room: the one played longest ago goes first');
same(keep.makeRoom(full, 800 * MB).letGo.map((one) => one.thingId), ['old', 'video'], 'and the next oldest, only as many as it takes');
same(keep.makeRoom(full, 100 * MB, new Set([full[0].key])).letGo.map((one) => one.thingId), ['video'], 'never one this same keep is adding');
same(keep.makeRoom(full, 3 * GB), { fits: false, letGo: [] }, 'a thing bigger than the room: refused, and nothing is let go for it');
const tie = [thing(A, 'kept-later', { keptAt: '2026-12-03T00:00:00.000Z' }), thing(A, 'kept-first', { keptAt: '2026-12-02T00:00:00.000Z' })];
same(keep.makeRoom(tie, 2 * GB - 15 * MB).letGo.map((one) => one.thingId), ['kept-first'], 'played at the same time: the one kept first goes first');
same(keep.makeRoom(full, 100 * MB, new Set(), 2100 * MB).letGo, [], 'a shrunk or grown room (the test switch) is the room used');

// The words.
same(keep.madeRoomWords([thing(A, 'Pier Song'), thing(A, 'Long Walk')]), '2 SONGS MADE ROOM: PIER SONG, LONG WALK', 'the songs that made room, named');
same(keep.madeRoomWords([thing(A, 'Pier Song', { form: 'video' })]), '1 THING MADE ROOM: PIER SONG', 'a video is a THING');
same(keep.madeRoomWords(['a', 'b', 'c', 'd', 'e'].map((id) => thing(A, id))), '5 SONGS MADE ROOM: A, B, C AND 2 MORE', 'three named, then how many more');
same(keep.madeRoomWords([]), '', 'none: no words');
same([keep.sizeWords(640 * 1024), keep.sizeWords(40 * MB), keep.sizeWords(1.2 * GB), keep.sizeWords(2 * GB)], ['640 KB', '40 MB', '1.2 GB', '2 GB'], 'sizes for people');
same(keep.roomWords(1.2 * GB), '1.2 GB OF 2 GB', 'the room said as Luke reads it');
same(keep.roomWords(0), '0 KB OF 2 GB', 'nothing kept: 0, not rounded up');

// Size before keeping, from the length.
same(keep.estimateWords(40 * 60, 'audio'), 'ABOUT 40 MB', 'a 40-minute sound: about 40 MB');
same(keep.estimateWords(4 * 60, 'video'), 'ABOUT 40 MB', 'a 4-minute video: about 40 MB');
same([keep.estimateBytes(null, 'audio'), keep.estimateBytes(0, 'video'), keep.estimateBytes(Number.NaN, 'audio')], [null, null, null], 'no length known: no number made up');
same(keep.estimateWords(undefined, 'audio'), 'SIZE NOT KNOWN YET', 'and the key says so');

// The browser's answer.
same(keep.persistWords(false), 'THE BROWSER MAY CLEAR THESE WHEN THE DISK IS FULL: KEEP ON THIS PC TO BE SURE', 'refused: said, with the way to be sure');
same([keep.persistWords(true), keep.persistWords(null)], ['', ''], 'promised, or not asked yet: nothing said');

// A kept playlist follows its playlist.
const listed = [thing(A, 's1', { lists: ['L'] }), thing(A, 's2', { lists: ['L'] }), thing(A, 's3', { lists: ['L', 'M'] }), thing(A, 'own')];
const follow = keep.followPlaylist(listed, 'L', ['s1', 's4']);
same(follow.add, ['s4'], 'a song added since: kept on this visit');
same(follow.letGo.map((one) => one.thingId), ['s2'], 'a song taken out: let go');
same(follow.loosen.map((one) => one.thingId), ['s3'], 'one another playlist still keeps: only loses this list');
same(follow.ask, false, 'a short playlist: kept without asking');
const long = Array.from({ length: 51 }, (_, at) => `s${at + 1}`);
same(keep.followPlaylist(listed, 'L', long).ask, true, 'over 50 songs: asked first');
same(keep.followPlaylist(listed, 'not-kept', ['x']), { add: [], letGo: [], loosen: [], ask: false }, 'a playlist not kept: nothing follows');
// The review's finds (2026-12-06): a list not fully found, songs seen before, a keep of its own.
same(keep.followPlaylist(listed, 'L', ['s1'], { allFound: false }), { add: [], letGo: [], loosen: [], ask: false }, 'a song of the list not found yet: nothing is let go (it would look taken out)');
same(keep.followPlaylist(listed, 'L', ['s1', 's2', 's3', 'failed', 'new'], { seen: ['s1', 's2', 's3', 'failed'] }).add, ['new'], 'a song seen before and not kept (it failed, it made room): not fetched again on a visit');
const ownToo = [thing(A, 'mine', { lists: ['L'], own: true }), thing(A, 'only-l', { lists: ['L'] })];
const ownFollow = keep.followPlaylist(ownToo, 'L', []);
same([ownFollow.letGo.map((one) => one.thingId), ownFollow.loosen.map((one) => one.thingId)], [['only-l'], ['mine']], 'taken out of the list but kept on its own too: only loses the list');
same(keep.keptGroups(ownToo).map((group) => [group.listId, group.things.map((one) => one.thingId)]), [['L', ['mine', 'only-l']], [null, ['mine']]], 'kept on its own too: also among the single things');
same(keep.readKeepIndex([thing(A, 'old')], A)[0].own, true, 'an entry with no playlist reads as kept on its own');
same(keep.readKeepIndex([thing(A, 'via', { lists: ['L'] })], A)[0].own, false, 'an entry kept only by a playlist is not');

// KEPT OFFLINE's order: by playlist, then things kept on their own.
same(keep.keptGroups(listed).map((group) => [group.listId, group.things.map((one) => one.thingId)]), [['L', ['s1', 's2', 's3']], ['M', ['s3']], [null, ['own']]], 'by playlist, then the single things last');

// Push 2: the players ask the keep first.
const shelf = [
  thing(A, 'song-a', { url: '/api/web/audio/archive/a/0' }),
  thing(A, 'youtube:vid1', { form: 'video', url: 'https://www.youtube.com/watch?v=vid1' }),
  thing(A, 'youtube:vid2', { url: 'https://youtu.be/vid2' }),
];
same(keep.keptFor(shelf, { url: '/api/web/audio/archive/a/0' }, 'audio')?.thingId, 'song-a', 'the bar finds a kept song by the address it plays');
same(keep.keptFor(shelf, { thingId: 'youtube:vid2', url: 'https://www.youtube.com/embed/vid2' }, 'audio')?.thingId, 'youtube:vid2', 'and by its id, whatever address the row has');
same(keep.keptFor(shelf, { thingId: 'youtube:vid1' }, 'audio')?.form, 'video', "a kept VIDEO's sound plays in the bar");
same(keep.keptFor(shelf, { thingId: 'youtube:vid2' }, 'video'), undefined, 'SONG ONLY has no picture: the floating player plays it online');
same(keep.keptFor(shelf, { thingId: 'youtube:vid1' }, 'video')?.form, 'video', 'a kept VIDEO plays in the floating player');
same(keep.keptFor(shelf, { url: '/api/web/audio/archive/other/0', thingId: '' }, 'audio'), undefined, 'not kept: nothing');
same(keep.markPlayed(shelf, shelf[0].key, '2026-12-07T10:00:00.000Z').map((one) => one.playedAt), ['2026-12-07T10:00:00.000Z', shelf[1].playedAt, shelf[2].playedAt], 'a play from the keep marks that one played, only it');
const keptAt = new Set([1, 4]);
same(keep.nextKept(6, 1, (i) => keptAt.has(i)), 4, 'with no connection the queue skips to the next kept one');
same(keep.nextKept(6, 4, (i) => keptAt.has(i)), 1, 'the last kept one leads back round to the first');
same(keep.nextKept(6, 2, () => false), -1, 'nothing kept: nowhere to go');
same([keep.offlineWords(12, 30), keep.offlineWords(0, 5)], ['OFFLINE: PLAYING WHAT IS KEPT (12 OF 30)', 'OFFLINE: NOTHING IN THIS QUEUE IS KEPT'], "the bar's line with no connection");

// Push 2, coordinator-1206's caution (a): the kept video swapped in (keep-play.ts `withKeptVideo`'s shape: our own file, a
// video) must still count as "a video plays" for media-window's no-preview rule, and its <video> pausing must pause the clock.
const floating = require(path.join(OUT, 'lib', 'ui', 'floating-player.js'));
const preview = require(path.join(OUT, 'lib', 'web', 'hover-preview.js'));
/** As use-video-playing.ts reads it: the floating entry's shape and its clock (no room shown). */
const aVideoPlays = () => {
  const shape = floating.floatingState().entry?.shape ?? null;
  return preview.videoPlaying({ screen: shape === null ? null : shape === 'video' ? 'video' : 'other', screenPaused: floating.floatingClock()?.paused ?? null, room: null });
};
floating.setFloatingSwap((next) => ({ ...next, player: { kind: 'file', src: 'blob:http://localhost/kept-video' }, shape: 'video' }));
floating.playFloating({ id: 'web:youtube:vid1', title: 'A Kept Video', shape: 'video', player: { kind: 'frame', src: 'https://www.youtube.com/embed/vid1', allow: '', timeFrom: 'youtube' } });
const swapped = floating.floatingState().entry;
same([swapped?.player.kind, swapped?.shape], ['file', 'video'], 'the kept copy is on, as our own file, a video');
ok(aVideoPlays(), 'before its <video> says anything: a video plays (no preview)');
floating.noteClock(swapped.play, { seconds: 2, duration: 30, paused: false });
ok(aVideoPlays(), 'its <video> playing: a video plays');
floating.noteClock(swapped.play, { seconds: 3, paused: true });
same(floating.floatingClock()?.paused, true, 'its <video> paused: the clock is paused');
ok(!aVideoPlays(), 'and no video plays (previews may come back)');
floating.noteClock(swapped.play, { seconds: 3, paused: false });
ok(aVideoPlays(), 'playing again: a video plays again');
floating.closeFloating();
ok(!aVideoPlays(), 'closed: nothing plays');
floating.setFloatingSwap(null);

console.log(`check-listen-offline: ${passed} passed`);
