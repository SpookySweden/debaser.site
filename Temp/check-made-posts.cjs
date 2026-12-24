/*
 * SPEC-forum-v3.md part 2, step 7 (M1A to M4A): MADE rows on the board, the switches and DRAWINGS in the search.
 * R1130-62: MADE and COMMENTS ON rows are the ACTIVITY tab; FEED is only posts people wrote; HIDE MADE is gone.
 *   npx tsc app/lib/forum/made.ts app/lib/forum/board-query.ts app/lib/forum/site-author.ts app/lib/forum/board-search.ts --rootDir app --outDir Temp/made-posts-out --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop
 *   node Temp/check-made-posts.cjs
 *
 * The rules here; filing on a make, the row growing and the row under ACTIVITY are driven in a browser: scripts/drive-forum-v3-part2.cjs.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const OUT = path.join(__dirname, 'made-posts-out');
const ROOT = path.join(__dirname, '..');
const made = require(path.join(OUT, 'lib/forum/made.js'));
const { selectBoardThreads, isActivityThread, onFeed } = require(path.join(OUT, 'lib/forum/board-query.js'));
const { parseSearch, searchBoard } = require(path.join(OUT, 'lib/forum/board-search.js'));
const { displayTitle, postCredit } = require(path.join(OUT, 'lib/forum/site-author.js'));

const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');
const PERSON = '3f2a9c10-aaaa-4bbb-8ccc-0123456789ab';
const at = (minutes) => new Date(Date.now() - minutes * 60000).toISOString();
const today = made.madeDay();
const thread = (id, anchor, minutes, extra = {}) => ({
  id, title: id, body: '', author: { id: PERSON, displayName: 'Sweden' }, createdAt: at(minutes), anchor, tags: [], comments: [], origin: 'user', ...extra,
});
const board = (id, minutes) => ({ ...thread(id, { kind: 'board', id: 'board-general', label: 'GENERAL BOARD' }, minutes), body: 'words' });

/* The anchor --------------------------------------------------------------------------------------------------- */
const anchor = made.madeAnchor(PERSON, today);
assert.equal(anchor.kind, 'board', 'a board anchor, so the one-thread-per-item rule never applies and no table changes');
assert.deepEqual(made.madeOf(anchor), { person: PERSON, day: today }, 'made:<person>:<day> reads back');
assert.equal(made.madeOf({ kind: 'board', id: 'watch:room-1', label: 'STREAM' }), null, 'a stream record is not a MADE row');
assert.equal(made.madeOf({ kind: 'board', id: 'made:nobody', label: 'MADE' }), null, 'an id with no day is not one');
assert.equal(made.madeOf({ kind: 'asset', id: `made:${PERSON}:${today}`, label: 'X' }), null, 'only a board anchor');
assert.equal(made.madeDay('2026-11-17T23:59:00Z'), '2026-11-17', 'the day is the UTC date, as stream records name theirs');

/* The heading (M4A) --------------------------------------------------------------------------------------------- */
assert.equal(made.madeHeading('Sweden', 3, today, today), 'SWEDEN MADE 3 THINGS TODAY');
assert.equal(made.madeHeading('Sweden', 1, today, today), 'SWEDEN MADE 1 THING TODAY');
assert.equal(made.madeHeading('Sweden', null, today, today), 'SWEDEN MADE THINGS TODAY', 'while the things are read');
assert.equal(made.madeHeading('Sweden', 2, '2026-11-17', '2026-11-18'), 'SWEDEN MADE 2 THINGS ON 2026-11-17', 'an earlier day says which');

/* The row on the board -------------------------------------------------------------------------------------------- */
const row = thread('made-1', anchor, 30, { title: made.madeThreadTitle('Sweden', today) });
assert.equal(displayTitle(row), 'SWEDEN MADE THINGS TODAY', 'the row is called by whose day it is');
assert.equal(postCredit(row).id, PERSON, 'and credited to its maker, not the site (its body is empty, like a stream record)');

const racer = thread('made-2', anchor, 20);
const answered = thread('made-3', anchor, 10, { comments: [{ id: 'c1', threadId: 'made-3', body: 'nice', author: { id: 'x', displayName: 'X' }, createdAt: at(5), tags: [] }] });
const kept = made.dropDuplicateMade([racer, row, board('post', 40)]);
assert.deepEqual(kept.map((one) => one.id).sort(), ['made-1', 'post'], 'two tabs raced: the first row filed stands, the board shows one');
assert.ok(made.dropDuplicateMade([row, answered]).some((one) => one.id === 'made-3'), 'a duplicate somebody replied to stays');

const query = { query: '', sourceFilter: 'all', tagKeys: [], tagMatchMode: 'any', sortMode: 'new' };
const ids = (list) => list.map((one) => one.id).sort();
assert.deepEqual(ids(selectBoardThreads([row, racer, board('post', 40)], { ...query, sourceFilter: 'activity' })), ['made-1'], 'under ACTIVITY as one row (M4A still holds)');
assert.deepEqual(ids(selectBoardThreads([row, board('post', 40)], { ...query, postsOnly: true })), ['post'], 'not on FEED (R1130-62)');
// A saved HIDE MADE means nothing now: the query has no such field, so an old value passed in changes nothing.
assert.deepEqual(ids(selectBoardThreads([row, board('post', 40)], { ...query, sourceFilter: 'activity', hideMade: true })), ['made-1'], 'a saved HIDE MADE still sees the row under ACTIVITY');

/* ACTIVITY (R1130-62): an item's own COMMENTS ON thread vs a person's post FILED UNDER the same item ---------------- */
// The item's own thread is made by the site with the auto-filed body (empty, or the old placeholder line), and the
// comment goes in as its first reply. A person's post is never sent with a body under four letters (NewPostForm).
const reply = (threadId, id, minutes, extra = {}) => ({ id, threadId, body: 'a comment', author: { id: 'x', displayName: 'X' }, createdAt: at(minutes), tags: [], ...extra });
const places = {
  lore: { kind: 'asset', id: 'lore-gate', label: 'THE GATE' },
  song: { kind: 'track', id: 'track-1', label: 'SONG ONE' },
  profile: { kind: 'profile', id: 'profile:abc', label: 'SWEDEN' },
};
const filedUnder = (key) => thread(`filed-${key}`, places[key], 15, { title: `My post on ${key}`, body: 'Words a person wrote and filed under it.' });
const itemOwn = (key, body = '') => thread(`own-${key}`, places[key], 12, { title: `COMMENTS ON ${places[key].label}`, body, comments: [reply(`own-${key}`, `c-${key}`, 11)] });
const mixed2 = [
  board('post', 40), row,
  filedUnder('lore'), filedUnder('song'), filedUnder('profile'),
  itemOwn('lore'), itemOwn('song', 'Auto-filed from a site comment box.'), itemOwn('profile'),
];
for (const key of Object.keys(places)) {
  assert.equal(isActivityThread(filedUnder(key)), false, `a person's post FILED UNDER a ${key} is not ACTIVITY`);
  assert.equal(onFeed(filedUnder(key)), true, `a person's post FILED UNDER a ${key} stays on FEED`);
}
assert.equal(isActivityThread(itemOwn('song', 'Auto-filed from a site comment box.')), true, 'an old placeholder-body COMMENTS ON thread is ACTIVITY too');
const feed = { ...query, postsOnly: true };
assert.deepEqual(ids(selectBoardThreads(mixed2, feed)), ['filed-lore', 'filed-profile', 'filed-song', 'post'], 'FEED: only posts people wrote, FILED UNDER posts included');
assert.deepEqual(ids(selectBoardThreads(mixed2, { ...query, sourceFilter: 'activity' })), ['made-1', 'own-lore', 'own-profile', 'own-song'], 'ACTIVITY: the MADE row and each item\'s COMMENTS ON thread');
assert.deepEqual(ids(selectBoardThreads(mixed2, { ...feed, sourceFilter: 'asset' })), ['filed-lore'], 'a source on FEED (ASSET) shows people\'s posts of that kind only');
assert.deepEqual(ids(selectBoardThreads(mixed2, { ...feed, sourceFilter: 'track' })), ['filed-song'], 'TRACK THREADS on FEED: the person\'s post, not the song\'s own thread');
assert.deepEqual(ids(selectBoardThreads(mixed2, { ...feed, sourceFilter: 'profile' })), ['filed-profile'], 'PROFILE COMMENTS on FEED: the same');
// GALLERY reads without postsOnly: a COMMENTS ON thread with a picture in a reply keeps its tile (the coordinator: take nothing away).
const pictured = { ...itemOwn('lore'), id: 'own-pic', comments: [reply('own-pic', 'c-pic', 9, { media: { kind: 'image', src: '/x.png', alt: 'x' } })] };
assert.deepEqual(ids(selectBoardThreads([pictured, board('post', 40)], { ...query, imageOnly: true })), ['own-pic'], 'GALLERY still shows a COMMENTS ON thread\'s picture');
// Search's IN list has ACTIVITY (the coordinator's (c)).
const inActivity = searchBoard(mixed2, parseSearch('in:activity'));
assert.deepEqual([...new Set(inActivity.map((hit) => hit.thread.id))].sort(), ['made-1', 'own-lore', 'own-profile', 'own-song'], 'in:activity finds the ACTIVITY rows only');

/* Filing (M1A) ---------------------------------------------------------------------------------------------------- */
assert.equal(made.shouldFileMade({ person: PERSON, switchOn: true, day: today, threads: [] }), true, 'the first thing of the day files a row');
assert.equal(made.shouldFileMade({ person: PERSON, switchOn: true, day: today, threads: [row] }), false, 'a second thing the same day files nothing: the row grows');
assert.equal(made.shouldFileMade({ person: PERSON, switchOn: false, day: today, threads: [] }), false, 'that kind\'s switch off files nothing');
assert.equal(made.shouldFileMade({ person: null, switchOn: true, day: today, threads: [] }), false, 'signed out files nothing');
assert.equal(made.shouldFileMade({ person: PERSON, switchOn: true, day: '2026-11-19', threads: [row] }), true, 'a new day is a new row');

const things = [
  { kind: 'files', id: 'f', title: 'F', at: new Date().toISOString(), href: '/files' },
  { kind: 'drawings', id: 'd', title: 'D', at: '2020-01-01T10:00:00Z', href: '/media?art=1' },
];
assert.deepEqual(made.thingsOfDay(things, today).map((one) => one.id), ['f'], "a row lists only its day's things");

/* Which kinds a row lists (M1A: a switch off posts nothing of that kind; only the maker can read their switches) ---- */
const allOn = { drawings: true, characters: true, files: true, tracks: true, letters: true };
assert.equal(made.madeBody(allOn), 'LISTS: drawings characters files tracks letters', 'the row says the kinds switched on');
assert.equal(made.madeBody({ ...allOn, tracks: false }), 'LISTS: drawings characters files letters', 'a kind switched off is left out');
const mixed = [{ kind: 'drawings', id: 'd1', title: 'D', at: new Date().toISOString(), href: '/' }, { kind: 'tracks', id: 't1', title: 'T', at: new Date().toISOString(), href: '/' }];
assert.deepEqual(made.thingsShown(mixed, made.madeBody({ ...allOn, tracks: false })).map((one) => one.id), ['d1'], 'TRACKS off: a track made that day is not listed on the row filed for a drawing');
assert.deepEqual(made.thingsShown(mixed, ''), [], 'a row with no kinds written lists nothing');
assert.deepEqual(made.thingsShown(mixed, 'LISTS: tracks drawings sneaky'), mixed, 'unknown words are ignored');
assert.equal(postCredit({ ...row, body: made.madeBody(allOn) }).id, PERSON, 'with its kinds in the body it is still credited to its maker');
assert.ok(read('app/lib/forum/made-filing.ts').includes('subscribeToMadeSwitches('), "a switch pressed rewrites today's row");

/* Wired where it should be ------------------------------------------------------------------------------------------- */
const privacy = read('app/components/PrivacySwitches.tsx');
assert.ok(privacy.includes('POST WHAT I MAKE TO THE BOARD') && privacy.includes('MADE_KINDS.map'), 'PRIVACY has the five switches under POST WHAT I MAKE TO THE BOARD');
const rules = read('app/lib/settings/settings-rules.ts');
for (const label of ['DRAWINGS', 'CHARACTERS', 'FILES', 'TRACKS', 'PUBLIC LETTERS']) assert.ok(rules.includes(`label: '${label}'`), `the ${label} switch`);
const forumBoard = read('app/components/ForumBoard.tsx');
assert.ok(!forumBoard.includes('[ HIDE MADE ]') && !forumBoard.includes('data-hide-made'), 'HIDE MADE is gone from FILTER (R1130-62)');
assert.ok(forumBoard.includes("{ value: 'activity', label: '[ ACTIVITY ]'"), 'the board has the ACTIVITY tab');
assert.ok(/postsOnly: view === 'feed'/.test(forumBoard), 'FEED reads posts only; GALLERY does not');
const moderation = read('app/components/ForumModerationControls.tsx');
assert.ok(moderation.includes('!isAutoFiledBody(thread.body) && body.trim().length < 4'), "an admin's rewrite keeps a person's post at 4 letters or more, so it cannot turn into an ACTIVITY row");
assert.ok(/isActivityThread\(thread\)\s*\?\s*'activity'/.test(forumBoard), 'opening a MADE or COMMENTS ON row (an old address, a wire line, a tile) lands on ACTIVITY');
assert.ok(read('app/components/ForumThreadCard.tsx').includes('<MadeMarker />'), 'the row wears [ MADE ]');
// (A section of the window's list since its tabs, SPEC-search-everything.md.)
assert.ok(read('app/components/SearchWindow.tsx').includes("title: 'DRAWINGS', tab: 'yours'"), 'SEARCH has a DRAWINGS group');
const filed = [
  ['app/lib/watch/use-room-canvas.ts', "fileMade('drawings')"],
  ['app/lib/character/show-on-profile.ts', "fileMade('characters')"],
  ['app/components/MediaCatalogue.tsx', "fileMade(item.kind === 'audio' ? 'tracks' : 'files')"],
  ['app/components/MediaCatalogue.tsx', "fileMade('tracks')"],
  ['app/components/LetterWindow.tsx', "fileMade('letters')"],
];
for (const [file, call] of filed) assert.ok(read(file).includes(call), `${file} files its kind: ${call}`);
// The row stores its anchor and which kinds it lists, never the things themselves (they are read live).
assert.ok(read('app/lib/forum/made-filing.ts').includes('body: madeBody(madeSwitches())'), 'the row is filed with the kinds switched on as its body, and nothing else');

console.log('check-made-posts: ok');
