/*
 * FOR YOU for an account with nothing to go on yet (R1130-58, VISITOR 26), offline. Compiled fresh on every run:
 *   npx tsc app/lib/recommender/cold-start.ts app/lib/recommender/engine.ts app/lib/recommender/types.ts app/lib/web/recommend.ts --rootDir app/lib --outDir Temp/for-you-cold-out --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop
 *   node Temp/check-for-you-cold.cjs
 *
 * Held here:
 *   1. the rule: cold only once the history and the lessons are read and hold nothing; one history row, one browser-taste word, one maker, one platform or one lesson ends it;
 *   2. the songs: only those somebody has played, most played first, then A to Z, as many as the lane takes; none played = no picks (the lane keeps its own);
 *   3. the rooms: those with something on right now first, in the order they came otherwise, and those say why;
 *   4. no number anywhere: the line and every why have no digit (MEDIA's rule: an order, never a count), and a pick carries no plays;
 *   5. read from the files: ForYou.tsx shows the line only when cold, puts SONGS first only when cold, never draws plays; ForYouCommunity.tsx puts OPEN ROOMS first only when cold.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const { nothingToGoOn, coldSongPicks, coldRoomPicks, coldLine, leadsWithPlays, COLD_LINE, COLD_LINE_BARE, COLD_SONG_WHY, COLD_ROOM_WHY } = require('./for-you-cold-out/recommender/cold-start.js');

const { keyOf } = require('./for-you-cold-out/recommender/engine.js');

const NO_TASTE ={ tags: {}, creators: {}, platforms: {} };
const base = { ready: true, failed: false, rows: [], taste: NO_TASTE, lessons: [] };

// 1. The rule.
assert.equal(nothingToGoOn(base), true, 'nothing read, nothing there: cold');
assert.equal(nothingToGoOn({ ...base, ready: false }), false, 'still being read: not cold (no flash for somebody who has some)');
assert.equal(nothingToGoOn({ ...base, rows: [{ kind: 'media' }] }), false, 'one history row ends it');
assert.equal(nothingToGoOn({ ...base, taste: { ...NO_TASTE, tags: { jazz: 1 } } }), false, 'one browser-taste word ends it');
assert.equal(nothingToGoOn({ ...base, taste: { ...NO_TASTE, creators: { murnau: 1 } } }), false, 'one maker ends it');
assert.equal(nothingToGoOn({ ...base, taste: { ...NO_TASTE, platforms: { youtube: 1 } } }), false, 'one platform ends it');
assert.equal(nothingToGoOn({ ...base, lessons: [{ format: 'music', maker: 'x', title: 'y', weight: 1 }] }), false, 'one lesson ends it');
assert.equal(nothingToGoOn({ ...base, failed: true }), false, 'a read that failed (history, taste or lessons) is never taken for nothing to go on');
assert.equal(nothingToGoOn({ ...base, ready: false, failed: true }), false, 'failed and not ready: not cold');
console.log('  ok  cold only when everything read holds nothing; any one thing ends it; a failed read is not cold');

// 2. The songs.
const song = (src, title, plays) => ({ track: { id: src, src, title, credit: '' }, artist: 'A', album: null, uploaderId: null, plays });
const songs = [song('/a/c.mp3', 'Charlie', 5), song('/a/b.mp3', 'Bravo', 9), song('/a/a.mp3', 'Alpha', 5), song('/a/z.mp3', 'Zulu', 0), song('/a/d.mp3', 'Delta', 1)];
const picks = coldSongPicks(songs, 3);
assert.deepEqual(picks.map((pick) => pick.item.track.title), ['Bravo', 'Alpha', 'Charlie'], 'most played first, a tie A to Z, cut to the lane size');
assert.deepEqual(coldSongPicks(songs, 10).map((pick) => pick.item.track.title), ['Bravo', 'Alpha', 'Charlie', 'Delta'], 'nobody played Zulu: it is not here');
assert.equal(songs[0].track.title, 'Charlie', 'and the list it was given is left as it was');
assert.deepEqual(coldSongPicks([song('/a/z.mp3', 'Zulu', 0)], 5), [], 'none played: no picks, the lane keeps its own');
assert.ok(picks.every((pick) => pick.why === COLD_SONG_WHY && pick.fresh === false && pick.key === keyOf('song', pick.item.track.src)), 'each has its why and the key the other lanes use for a song');
console.log('  ok  songs: played ones only, most played first then A to Z, cut to size, none played = none');

// 3. The rooms.
const room = (id, current) => ({ key: `room:${id}`, item: { room: { id }, current }, why: 'NEW TO YOU', fresh: true });
const rooms = coldRoomPicks([room('quiet1', null), room('on1', { link: {} }), room('quiet2', null), room('on2', { link: {} })]);
assert.deepEqual(rooms.map((pick) => pick.item.room.id), ['on1', 'on2', 'quiet1', 'quiet2'], 'rooms with something on first, the order they came otherwise');
assert.deepEqual(rooms.map((pick) => pick.why), [COLD_ROOM_WHY, COLD_ROOM_WHY, 'NEW TO YOU', 'NEW TO YOU'], 'those with something on say why; the others keep theirs');
console.log('  ok  rooms: the ones with something on first, saying why');

// 3b. The line's last sentence is only there when something leads with what people play.
const playedPick = coldSongPicks([song('/a/b.mp3', 'Bravo', 9)], 3)[0];
const sampled = { key: 'song:/a/q.mp3', item: song('/a/q.mp3', 'Q', 0), why: 'NEW TO YOU', fresh: true };
assert.equal(leadsWithPlays([], false), false, 'no song played and no room on: nothing leads');
assert.equal(leadsWithPlays([sampled], false), false, 'the ordinary picks do not lead with what people play');
assert.equal(leadsWithPlays([sampled, playedPick], false), true, 'a song somebody played leads');
assert.equal(leadsWithPlays([], true), true, 'an open room with something on leads');
assert.equal(coldLine(true), COLD_LINE, 'something leads: the full line');
assert.equal(coldLine(false), COLD_LINE_BARE, 'nothing leads: the short line');
assert.ok(COLD_LINE_BARE.endsWith('LEARN FROM THEM.') && !/FIRST|PLAYING/.test(COLD_LINE_BARE), 'the short line stops after THESE PICKS LEARN FROM THEM.');
assert.ok(COLD_LINE.startsWith(COLD_LINE_BARE) && COLD_LINE.endsWith('FIRST, WHAT PEOPLE HERE ARE PLAYING.'), 'the full line is the short one plus the last sentence');
console.log('  ok  the line: the last sentence only when a played song or a room with something on leads');

// 4. No number anywhere.
for (const words of [COLD_LINE, COLD_LINE_BARE, COLD_SONG_WHY, COLD_ROOM_WHY]) assert.ok(!/\d/.test(words), `no digit in "${words}"`);
assert.ok(!('plays' in picks[0]), 'a pick carries no plays of its own');
console.log('  ok  no digit in the line or any why; picks carry no plays');

// 5. The files.
const root = path.join(__dirname, '..', 'app', 'components');
const forYou = fs.readFileSync(path.join(root, 'ForYou.tsx'), 'utf8');
const community = fs.readFileSync(path.join(root, 'ForYouCommunity.tsx'), 'utf8');
assert.ok(/nothingToGoOn\(/.test(forYou), 'ForYou asks the rule');
assert.ok(/cold \? \(?\s*<p[^>]*>\s*\{coldLine\(leadsWithPlays\(visible\(songs\), roomsOn\)\)\}/.test(forYou), 'the line is drawn only when cold, with its last sentence only when something leads');
assert.ok(forYou.includes('onRoomsOn={setRoomsOn}') && community.includes('onRoomsOn?.(roomsOn);') && community.includes("pick.why === COLD_ROOM_WHY"), 'the rooms tell the line when one with something on leads');
assert.ok(/cold \? 'order-first/.test(forYou), 'SONGS goes first only when cold');
assert.ok(/coldSongPicks\(/.test(forYou), 'the SONGS lane takes the played order when cold');
assert.ok(!/playsLabel|\.plays\b/.test(forYou), 'ForYou never draws a plays figure');
assert.ok(/cold \? 'order-first/.test(community) && /coldRoomPicks\(/.test(community), 'OPEN ROOMS goes first, rooms with something on first, only when cold');
assert.ok(/cold=\{cold\}/.test(forYou), 'ForYou tells the community lanes');
// 6. A failed read is not cold: the empty answer of a failed read must reach the rule as "failed", not as "nothing".
assert.ok(forYou.includes("readHistoryKnown(3000).then((read) => {"), "ForYou reads the history through the version that says null on failure");
assert.ok(forYou.includes("setHistoryFailed(read === null);"), "and notes a null as a failed read");
assert.ok(forYou.includes("failed: historyFailed || lessonsFailed"), "and hands history and lessons failures to the rule");
assert.ok(forYou.includes("setLessonsFailed(read.failed || missed);"), "a failed lessons read is noted");
assert.ok(forYou.includes("missed = true;"), "and so is a failed thumbs read");
const history = fs.readFileSync(path.join(__dirname, '..', 'app', 'lib', 'recommender', 'history.ts'), 'utf8');
assert.ok(history.includes("if (!(await signedIn())) return null;"), "history.ts: no sign-in is null, not an empty list");
assert.ok(history.includes("if (error || !data) return null;"), "an error or a missing answer is null");
assert.ok(history.includes("readHistoryNow(limit).catch(() => null)"), "a throw is null");
assert.ok(history.includes("return (await readHistoryKnown(limit)) ?? [];"), "readHistory still gives its other callers an empty list");
const learned = fs.readFileSync(path.join(__dirname, '..', 'app', 'lib', 'watch', 'up-next-learned.ts'), 'utf8');
assert.equal(learned.split('.catch(left(').length - 1, 4, 'every part readLearned leaves out on failure is noted as failed');
assert.ok(learned.includes("learned: NOTHING_LEARNED, failed: true"), "the whole read failing is noted");
assert.ok(learned.includes("return (await readLearnedChecked(userId, songs, plays)).learned;"), "readLearned gives its other callers what it always did");
console.log('  ok  failed reads: history null, lessons failed, handed to the rule');
console.log('  ok  files: the line, the order and the rooms only when cold; no plays drawn');

console.log('check-for-you-cold: all passed');
