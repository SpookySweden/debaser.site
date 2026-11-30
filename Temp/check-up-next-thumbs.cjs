/*
 * UP NEXT's thumbs (SPEC-up-next.md "Thumbs"; Luke, 2026-11-30: "Yes, add it"): a thumbed-down thing is never offered
 * again, whatever the job and however its address is written; its maker and title words come a little later, a
 * thumbed-up one's a little sooner, within that format alone; and the database table is the owner's own.
 * Offline: pure rules and the migration's words, no browser, no database.
 *   npx tsc app/lib/watch/up-next-pick.ts --outDir Temp/out-up-next-thumbs --rootDir app --module commonjs --target es2022 --lib es2022,dom,dom.iterable --skipLibCheck --esModuleInterop
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const { pickCards, playedKeys } = require('./out-up-next-thumbs/lib/watch/up-next-pick.js');

let passed = 0;
function check(name, fn) {
  fn();
  passed += 1;
  console.log(`ok  ${name}`);
}

const video = { ref: 'file:ended', siteFile: true, kind: 'video', title: 'Ended', maker: 'Ann' };
const card = (job, ref, more = {}) => ({
  job,
  ref,
  clues: { ref, siteFile: true, kind: 'video', title: more.title ?? ref, maker: more.maker ?? '' },
  title: more.title ?? ref,
  maker: more.maker ?? '',
  picture: null,
  why: '',
  add: { kind: 'file', mediaItemId: ref },
  ...(more.nextUnplayed ? { nextUnplayed: true } : {}),
  ...(more.alsoAt ? { alsoAt: more.alsoAt } : {}),
});
const thumb = (up, ref, more = {}) => ({ up, ref, format: 'video', title: '', maker: '', ...more });
const nothing = { played: new Set(), barred: new Set(), recentMakers: [] };
const refs = (cards) => cards.map((one) => one.ref);
const picked = (candidates, thumbs, context = nothing) => refs(pickCards(video, candidates, { ...context, thumbs }));

check('thumbed down: never offered, in any job, even as the next episode', () => {
  const offered = [card('carry', 'c:1', { nextUnplayed: true }), card('carry', 'c:2'), card('like', 'l:1'), card('like', 'l:2'), card('else', 'e:1')];
  assert.deepEqual(picked(offered, []), ['c:1', 'l:1', 'e:1']);
  assert.deepEqual(picked(offered, [thumb(false, 'c:1'), thumb(false, 'l:1'), thumb(false, 'e:1')]), ['c:2', 'l:2']);
});

check('thumbed down by one address, refused by its others', () => {
  const ref = 'https://www.youtube.com/watch?v=aaaaaaaaaaa';
  const youtube = { ...card('else', ref), clues: { ref: 'youtube:aaaaaaaaaaa', src: ref, youtubeCategory: '1', title: 'x', maker: '' } };
  assert.equal(playedKeys('https://youtu.be/aaaaaaaaaaa').own, 'youtube:aaaaaaaaaaa');
  assert.deepEqual(picked([youtube], []), [ref]);
  assert.deepEqual(picked([youtube], [thumb(false, 'youtube:aaaaaaaaaaa')]), []);
  assert.deepEqual(picked([card('else', 'web:one', { alsoAt: 'room:one' }), card('else', 'e:2')], [thumb(false, 'room:one')]), ['e:2']);
});

check('a thumb up does not keep a thing away', () => {
  assert.deepEqual(picked([card('else', 'e:1')], [thumb(true, 'e:1')]), ['e:1']);
});

check("a thumbed-down maker comes later, but is still offered when there is nothing else", () => {
  const offered = [card('else', 'e:kes', { maker: 'Kestrel' }), card('else', 'e:wren', { maker: 'Wren' })];
  const against = [thumb(false, 'gone', { maker: 'kestrel ' })];
  assert.deepEqual(picked(offered, []), ['e:kes']);
  assert.deepEqual(picked(offered, against), ['e:wren']);
  assert.deepEqual(picked([offered[0]], against), ['e:kes']);
});

check('title words of a thumbed-down thing come later', () => {
  const offered = [card('like', 'l:1', { title: 'Harbour lighthouse walk' }), card('like', 'l:2', { title: 'Mountain ridge' })];
  assert.deepEqual(picked(offered, []), ['l:1']);
  assert.deepEqual(picked(offered, [thumb(false, 'gone', { title: 'Lighthouse tour' })]), ['l:2']);
});

check('a thumbed-up maker or word comes sooner', () => {
  const offered = [card('else', 'e:1', { maker: 'Wren', title: 'Mountain ridge' }), card('else', 'e:2', { maker: 'Kestrel', title: 'Valley' })];
  assert.deepEqual(picked(offered, [thumb(true, 'liked', { maker: 'Kestrel' })]), ['e:2']);
  assert.deepEqual(picked(offered, [thumb(true, 'liked', { title: 'Valley floor' })]), ['e:2']);
});

check('one down among several ups of a maker does not push them back: the way most point', () => {
  const offered = [card('else', 'e:1', { maker: 'Wren' }), card('else', 'e:2', { maker: 'Kestrel' })];
  const mostly = [thumb(true, 'a', { maker: 'Kestrel' }), thumb(true, 'b', { maker: 'Kestrel' }), thumb(false, 'c', { maker: 'Kestrel' })];
  assert.deepEqual(picked(offered, mostly), ['e:2']);
});

check('music thumbs do not lean a video ending', () => {
  const offered = [card('else', 'e:kes', { maker: 'Kestrel' }), card('else', 'e:wren', { maker: 'Wren' })];
  assert.deepEqual(picked(offered, [thumb(false, 'song', { maker: 'Kestrel', format: 'music' })]), ['e:kes']);
});

check('the next episode stays CARRY ON, whatever the thumbs say of its maker', () => {
  const offered = [card('carry', 'c:other', { maker: 'Wren' }), card('carry', 'c:next', { maker: 'Kestrel', nextUnplayed: true })];
  assert.deepEqual(picked(offered, [thumb(false, 'gone', { maker: 'Kestrel' }), thumb(true, 'liked', { maker: 'Wren' })]), ['c:next']);
});

check('LIKE THIS still puts a maker you have just had a lot of lower', () => {
  const offered = [card('like', 'l:1', { maker: 'Kestrel' }), card('like', 'l:2', { maker: 'Wren' })];
  const had = { ...nothing, recentMakers: ['Kestrel', 'Kestrel'] };
  assert.deepEqual(picked(offered, [], had), ['l:2']);
  // One thumb up does not outweigh two just had.
  assert.deepEqual(picked(offered, [thumb(true, 'liked', { maker: 'Kestrel' })], had), ['l:2']);
});

const sql = (() => {
  const folder = path.join(__dirname, '..', 'supabase', 'migrations');
  const file = fs.readdirSync(folder).find((name) => name.endsWith('_up_next_ratings.sql'));
  return fs.readFileSync(path.join(folder, file), 'utf8').replace(/--.*$/gm, '').replace(/\s+/g, ' ');
})();

check('the table is the owner’s own: row level security, every policy on auth.uid, no visitor or guest', () => {
  assert.match(sql, /alter table public\.up_next_ratings enable row level security/);
  for (const what of ['select', 'insert', 'update', 'delete']) {
    assert.match(sql, new RegExp(`for ${what} to authenticated (using|with check) \\(person = auth\\.uid\\(\\)`), what);
  }
  assert.match(sql, /as restrictive for select to authenticated using \(not \(select public\.is_guest\(\)\)\)/);
  assert.match(sql, /for insert to authenticated with check \(person = auth\.uid\(\) and not \(select public\.is_guest\(\)\)\)/);
  assert.match(sql, /revoke all on public\.up_next_ratings from public, anon, authenticated;/);
  assert.match(sql, /grant select, insert, update, delete on public\.up_next_ratings to authenticated;/);
  assert.doesNotMatch(sql, /grant [^;]* to [^;]*anon/);
  assert.match(sql, /references auth\.users \(id\) on delete cascade/);
  assert.match(sql, /offset 2000/);
});

console.log(`${passed} checks passed`);
