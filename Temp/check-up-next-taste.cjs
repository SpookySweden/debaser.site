/*
 * UP NEXT's bigger algorithm (SPEC-up-next.md step 7; Luke, 2026-11-28: "alter the algorithms efficiency, by drawing from
 * more elsewhere"): what was finished or played again teaches for, a skip against; taste is kept per format; what you
 * usually play next comes sooner; BROWSER's video and music pages count, no other page does; and the one new column is
 * the owner's own. Offline: pure rules and the migration's words, no browser, no database.
 *   npx tsc app/lib/watch/up-next-taste.ts --outDir Temp/out-up-next-taste --rootDir app --module commonjs --target es2022 --lib es2022,dom,dom.iterable --skipLibCheck --esModuleInterop
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const { learn, playVerdict, formatTaste, leanOf, mediaPage } = require('./out-up-next-taste/lib/watch/up-next-taste.js');
const { pickCards } = require('./out-up-next-taste/lib/watch/up-next-pick.js');

let passed = 0;
function check(name, fn) {
  fn();
  passed += 1;
  console.log(`ok  ${name}`);
}

const NOW = Date.parse('2026-11-30T12:00:00Z');
const ago = (minutes) => new Date(NOW - minutes * 60_000).toISOString();
const play = (ref, more = {}) => ({
  kind: 'video',
  ref,
  title: ref,
  maker: '',
  how: 'room',
  playedAt: ago(more.minutes ?? 60),
  stoppedAt: null,
  leftAtSeconds: null,
  lengthSeconds: null,
  ...more,
});
const video = { ref: 'file:ended', siteFile: true, kind: 'video', title: 'Ended', maker: 'Ann' };
const card = (ref, more = {}) => ({
  job: 'like',
  ref,
  clues: { ref, siteFile: true, kind: 'video', title: more.title ?? ref, maker: more.maker ?? '' },
  title: more.title ?? ref,
  maker: more.maker ?? '',
  picture: null,
  why: '',
  add: { kind: 'file', mediaItemId: ref },
});
const nothing = { played: new Set(), barred: new Set(), recentMakers: [] };
const first = (candidates, context) => pickCards(video, candidates, { ...nothing, ...context })[0]?.ref;

check('a play is finished, skipped or just played by where it was left', () => {
  assert.equal(playVerdict({ kind: 'video', leftAtSeconds: 580, lengthSeconds: 600 }), 'finished');
  assert.equal(playVerdict({ kind: 'video', leftAtSeconds: 12, lengthSeconds: 600 }), 'skipped');
  assert.equal(playVerdict({ kind: 'video', leftAtSeconds: 12, lengthSeconds: null }), 'skipped');
  assert.equal(playVerdict({ kind: 'song', leftAtSeconds: 20, lengthSeconds: 20 }), 'finished');
  assert.equal(playVerdict({ kind: 'video', leftAtSeconds: 300, lengthSeconds: 600 }), 'played');
  assert.equal(playVerdict({ kind: 'video', leftAtSeconds: null, lengthSeconds: null }), 'played');
  assert.equal(playVerdict({ kind: 'book', leftAtSeconds: 3, lengthSeconds: null }), 'played');
});

check('a skipped maker ranks below one never tried, a finished one above', () => {
  const { lessons } = learn({
    plays: [play('file:a', { maker: 'Skipped', leftAtSeconds: 5, lengthSeconds: 600 }), play('file:b', { maker: 'Finished', leftAtSeconds: 600, lengthSeconds: 600, minutes: 200 })],
    now: NOW,
  });
  const taste = leanOf(formatTaste(lessons, 'video'));
  const offered = [card('c:skipped', { maker: 'Skipped' }), card('c:new', { maker: 'New' }), card('c:finished', { maker: 'Finished' })];
  assert.equal(first(offered, { taste }), 'c:finished');
  assert.equal(first(offered.slice(0, 2), { taste }), 'c:new');
  assert.equal(first(offered.slice(0, 2), {}), 'c:skipped', 'with nothing learned the order stands');
});

check('taste is kept per format: music teaches nothing about video', () => {
  const { lessons } = learn({ plays: [], liked: [{ title: 'Tide Song', maker: 'Ann' }], now: NOW });
  assert.ok(leanOf(formatTaste(lessons, 'music'))({ title: 'Tide', maker: 'Ann' }) > 0);
  assert.equal(leanOf(formatTaste(lessons, 'video'))({ title: 'Tide', maker: 'Ann' }), 0);
});

check('what you usually play straight after it comes first', () => {
  const plays = [];
  for (const day of [3, 2, 1]) {
    plays.push(play('file:one', { minutes: day * 1440 }), play('file:after', { minutes: day * 1440 - 10 }));
  }
  plays.push(play('file:one', { minutes: 100 }), play('file:once', { minutes: 90 }));
  plays.push(play('file:one', { minutes: 5000 }), play('file:much-later', { minutes: 4900 }));
  const { follows } = learn({ plays, now: NOW });
  assert.deepEqual(follows.get('file:one'), ['file:after', 'file:once']);
  assert.equal(first([card('file:x'), card('file:once'), card('file:after')], { follows: follows.get('file:one') }), 'file:after');
});

check('a skipped play is never "what followed"', () => {
  const { follows } = learn({ plays: [play('file:one', { minutes: 40 }), play('file:no', { minutes: 35, leftAtSeconds: 3 })], now: NOW });
  assert.equal(follows.get('file:one'), undefined);
});

check('BROWSER: video and music sites count, no other page does', () => {
  assert.deepEqual(mediaPage('https://www.youtube.com/watch?v=abc'), { format: 'video' });
  assert.deepEqual(mediaPage('https://music.youtube.com/watch?v=abc'), { format: 'music' });
  assert.deepEqual(mediaPage('https://someone.bandcamp.com/track/x'), { format: 'music' });
  assert.deepEqual(mediaPage('https://archive.org/details/x'), { format: null });
  assert.equal(mediaPage('https://notyoutube.com/watch?v=abc'), null);
  assert.equal(mediaPage('https://example.com/?u=youtube.com'), null);
  const learned = learn({
    plays: [],
    browsed: [
      { address: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', title: 'Tidepools at night - YouTube', at: NOW - 60_000 },
      { address: 'https://bank.example/private', title: 'Private statement', at: NOW - 60_000 },
    ],
    now: NOW,
  });
  assert.deepEqual([...learned.seen], ['youtube:dQw4w9WgXcQ']);
  assert.deepEqual(learned.lessons.map((one) => [one.format, one.title, one.maker]), [['video', 'Tidepools at night', '']]);
});

check('the database: one column, starting on, nothing else touched', () => {
  const folder = path.join(__dirname, '..', 'supabase', 'migrations');
  const file = fs.readdirSync(folder).find((name) => name.endsWith('_browser_media_suggests.sql'));
  assert.ok(file, 'the migration is there');
  const sql = fs.readFileSync(path.join(folder, file), 'utf8').replace(/--[^\n]*/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
  assert.equal(sql, 'alter table public.user_history_settings add column if not exists browser_media_suggests boolean not null default true;');
});

console.log(`${passed} passed`);
