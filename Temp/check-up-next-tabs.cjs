/*
 * UP NEXT steps 8 and 9 (SPEC-up-next.md; Luke, 2026-11-30: "Build both (Recommended)"). Step 8, MEDIA IN ORDINARY TABS: only
 * media sites, only 30 seconds or more, what the extension hands over is checked and never mended, the same address adds up,
 * 90 days and 2000 at most, and the lines teach taste per format (an Archive page only counts as seen); the table is the owner's
 * own, written only through its checked function. Step 9, Watch Later and history: only well-formed YouTube ids and plain words
 * are taken, a kept copy is the account's own and a week long, and the two lists join YOUR YOUTUBE's rows.
 * Offline: pure rules and the migration's words, no browser, no database.
 *   npx tsc app/lib/watch/tab-watch-lines.ts app/lib/watch/up-next-taste.ts app/lib/web/youtube-own-lists.ts app/lib/watch/blank-screen.ts --outDir Temp/out-up-next-tabs --rootDir app --module commonjs --target es2022 --lib es2022,dom,dom.iterable --skipLibCheck --esModuleInterop
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const OUT = './out-up-next-tabs/lib';
const { tabSite, tabAddress, tabLinesFrom, tabLinesLeft, tabMarksFrom, mergeTabWatches, playedWords, TAB_MOST_LINES } = require(`${OUT}/watch/tab-watch-lines.js`);
const { learn, formatTaste } = require(`${OUT}/watch/up-next-taste.js`);
const { ownListFrom, ownListsAnswer, keptOwnLists, OWN_LISTS_KEEP_MS } = require(`${OUT}/web/youtube-own-lists.js`);
const { mineRows, queueSearchPlan } = require(`${OUT}/watch/blank-screen.js`);

let passed = 0;
function check(name, fn) {
  fn();
  passed += 1;
  console.log(`ok  ${name}`);
}

const NOW = Date.parse('2026-11-30T12:00:00Z');
const DAY = 86_400_000;
const line = (address, more = {}) => ({ address, title: 'A Song - YouTube', seconds: 45, length: 200, first: NOW - DAY, last: NOW - DAY, ...more });

// --- step 8: which sites -------------------------------------------------------------------------------------------
check('only the media sites, over https, count', () => {
  assert.equal(tabSite('https://www.youtube.com/watch?v=abcdefghijk'), 'youtube');
  assert.equal(tabSite('https://music.youtube.com/watch?v=abcdefghijk'), 'youtube');
  assert.equal(tabSite('https://youtu.be/abcdefghijk'), 'youtube');
  assert.equal(tabSite('https://archive.org/details/x'), 'archive');
  assert.equal(tabSite('https://vimeo.com/1'), 'vimeo');
  assert.equal(tabSite('https://someband.bandcamp.com/track/x'), 'bandcamp');
  assert.equal(tabSite('https://www.twitch.tv/x'), 'twitch');
  assert.equal(tabSite('https://soundcloud.com/x/y'), 'soundcloud');
  assert.equal(tabSite('https://video.blender.org/w/x'), 'peertube');
  for (const other of ['https://mail.google.com/', 'https://www.bank.example/', 'http://www.youtube.com/watch?v=abcdefghijk', 'https://notyoutube.com/x', 'https://youtube.com.evil.example/x', 'https://user:pw@www.youtube.com/x', 'https://www.youtube.com:8443/x', 'https://peertube.example/w/x', 'javascript:alert(1)', 'nonsense']) {
    assert.equal(tabSite(other), null, other);
  }
});

// --- step 8: what the extension hands over -------------------------------------------------------------------------
check('a stranger’s lines are checked and dropped, never mended', () => {
  const lines = tabLinesFrom(
    [
      line('https://www.youtube.com/watch?v=abcdefghijk'),
      line('https://www.youtube.com/watch?v=short000000', { seconds: 29 }),
      line('https://mail.google.com/mail/u/0/'),
      line('https://www.youtube.com/watch?v=noseconds00', { seconds: '45' }),
      line('https://vimeo.com/2', { length: -5, title: '  two\n words  ' }),
      line('https://vimeo.com/3', { seconds: 999_999, first: NOW + 10 * DAY, last: NOW - 400 * DAY }),
      'not a line',
      null,
    ],
    NOW,
  );
  assert.deepEqual(
    lines.map((each) => each.address),
    ['https://www.youtube.com/watch?v=abcdefghijk', 'https://vimeo.com/2', 'https://vimeo.com/3'],
  );
  assert.equal(lines[1].length, null, 'a nonsense length is no length');
  assert.equal(lines[1].title, 'two words');
  assert.equal(lines[2].seconds, 86_400, 'a day at most in one hand-over');
  assert.ok(lines[2].first <= NOW && lines[2].last >= lines[2].first && lines[2].first >= NOW - 90 * DAY, 'times kept within the last 90 days, never ahead');
  assert.deepEqual(tabLinesFrom('nope', NOW), []);
  assert.equal(tabLinesFrom(Array.from({ length: 2500 }, (_, at) => line(`https://vimeo.com/${at}`)), NOW).length, TAB_MOST_LINES);
});

check('the same address adds up, keeps its first time, and the oldest go', () => {
  const first = mergeTabWatches([], tabLinesFrom([line('https://vimeo.com/1', { first: NOW - 3 * DAY, last: NOW - 3 * DAY })], NOW), NOW);
  const again = mergeTabWatches(first, tabLinesFrom([line('https://vimeo.com/1', { seconds: 60, title: '', first: NOW - DAY, last: NOW - DAY })], NOW), NOW);
  assert.equal(again.length, 1);
  assert.equal(again[0].seconds, 105);
  assert.equal(again[0].title, 'A Song - YouTube', 'an empty title keeps the one before');
  assert.equal(again[0].firstAt, new Date(NOW - 3 * DAY).toISOString());
  assert.equal(again[0].lastAt, new Date(NOW - DAY).toISOString());
  const old = [{ address: 'https://vimeo.com/old', title: 'Old', site: 'vimeo', seconds: 40, length: null, firstAt: new Date(NOW - 100 * DAY).toISOString(), lastAt: new Date(NOW - 91 * DAY).toISOString() }];
  assert.deepEqual(mergeTabWatches(old, [], NOW), [], 'past 90 days goes');
  assert.equal(playedWords({ seconds: 45, length: null }), '45 S');
  assert.equal(playedWords({ seconds: 720, length: 2700 }), '12 MIN OF 45 MIN');
});

// --- step 8: what it teaches ---------------------------------------------------------------------------------------
check('a tab’s plays teach their own format, an Archive page only counts as seen', () => {
  const at = NOW - DAY;
  const learned = learn({
    plays: [],
    tabbed: [
      { address: 'https://soundcloud.com/a/tide-song', title: 'Tide Song', seconds: 200, length: 200, at },
      { address: 'https://www.youtube.com/watch?v=abcdefghijk', title: 'Harbour Walk - YouTube', seconds: 40, length: 1000, at },
      { address: 'https://archive.org/details/lighthouse', title: 'Lighthouse Reel', seconds: 300, length: null, at },
      { address: 'https://mail.google.com/', title: 'Inbox Secrets', seconds: 300, length: null, at },
    ],
    now: NOW,
  });
  const music = formatTaste(learned.lessons, 'music');
  const video = formatTaste(learned.lessons, 'video');
  assert.ok((music.words.tide ?? 0) > 0, 'a song played in a tab teaches music');
  assert.equal(video.words.tide ?? 0, 0, 'and not video');
  assert.ok((video.words.harbour ?? 0) > 0, 'a video teaches video');
  assert.equal(video.words.youtube ?? 0, 0, 'the site’s name on a title teaches nothing');
  assert.ok((music.words.tide ?? 0) > (video.words.harbour ?? 0), 'finished counts more than played');
  const allWords = [...learned.lessons].map((lesson) => lesson.title.toLowerCase()).join(' ');
  assert.ok(!allWords.includes('lighthouse'), 'an Archive page teaches no format');
  assert.ok(!allWords.includes('inbox'), 'another site teaches nothing');
  assert.ok(learned.seen.size >= 3, 'each media line counts as seen');
});

// --- step 8: the table -----------------------------------------------------------------------------------------------
check('the table is the owner’s own, written only through its checked function', () => {
  const dir = path.join(__dirname, '..', 'supabase', 'migrations');
  const file = fs.readdirSync(dir).find((name) => name.endsWith('_tab_watches.sql'));
  assert.ok(file, 'the migration exists');
  const sql = fs.readFileSync(path.join(dir, file), 'utf8').toLowerCase();
  assert.match(sql, /enable row level security/);
  assert.match(sql, /references auth\.users[^,]*on delete cascade/);
  assert.match(sql, /for select[\s\S]{0,80}person = \(select auth\.uid\(\)\)|for select[\s\S]{0,80}person = auth\.uid\(\)/);
  assert.match(sql, /grant select, delete on public\.tab_watches to authenticated/);
  assert.doesNotMatch(sql, /grant[^;]*(insert|update)[^;]*on public\.tab_watches/, 'no one writes the table straight');
  assert.match(sql, /security definer/);
  assert.match(sql, /history_paused\(\)/, 'a paused history keeps nothing');
  assert.match(sql, /interval '90 days'/);
  assert.match(sql, /2000/);
  assert.match(sql, /seconds >= 30|seconds < 30/);
  assert.match(sql, /jsonb_typeof\(line -> 'first'\) = 'number' then to_timestamp/, 'the extension’s millisecond times are read as times, not dropped to now');
});

// --- step 9: Watch Later and history -------------------------------------------------------------------------------
check('only YouTube ids of the right shape and plain words are taken', () => {
  const rows = ownListFrom([
    { id: 'abcdefghijk', title: '  A  Talk ', channel: 'Ann', seconds: 600 },
    { id: 'abcdefghijk', title: 'Again', channel: 'Ann' },
    { id: 'bad id <x>!', title: 'Bad' },
    { id: 'zzzzzzzzzzz', title: '' },
    { id: 'yyyyyyyyyyy', title: 'No Length', seconds: -1 },
    { id: '"><script>x', title: 'Bad' },
  ]);
  assert.deepEqual(rows.map((row) => row.externalId), ['abcdefghijk', 'yyyyyyyyyyy']);
  assert.equal(rows[0].title, 'A Talk');
  assert.equal(rows[0].url, 'https://www.youtube.com/watch?v=abcdefghijk');
  assert.equal(rows[0].embedUrl, 'https://www.youtube-nocookie.com/embed/abcdefghijk');
  assert.equal(rows[0].durationSeconds, 600);
  assert.equal(rows[1].durationSeconds, undefined);
  assert.equal(ownListFrom(Array.from({ length: 300 }, (_, at) => ({ id: `v${String(at).padStart(10, '0')}`, title: 'T' }))).length, 200);
});

check('the extension’s answer: lists, or why not, never a guess', () => {
  assert.deepEqual(ownListsAnswer(null, NOW), { ok: false, why: 'no-extension' });
  assert.deepEqual(ownListsAnswer({ see: 'something-else' }, NOW), { ok: false, why: 'failed' });
  assert.deepEqual(ownListsAnswer({ see: 'youtube-lists', ok: false, why: 'signed-out' }, NOW), { ok: false, why: 'signed-out' });
  assert.deepEqual(ownListsAnswer({ see: 'youtube-lists', ok: false, why: 'made-up' }, NOW), { ok: false, why: 'failed' });
  const read = ownListsAnswer({ see: 'youtube-lists', ok: true, watchLater: [{ id: 'abcdefghijk', title: 'Later' }], history: [{ id: 'bbbbbbbbbbb', title: 'Seen' }] }, NOW);
  assert.equal(read.ok, true);
  assert.equal(read.lists.watchLater[0].title, 'Later');
  assert.equal(read.lists.watched[0].title, 'Seen');
  assert.equal(read.account, '', 'no account name handed over: none shown');
  assert.equal(ownListsAnswer({ see: 'youtube-lists', ok: true, watchLater: [], history: [], account: ' Ann  Smith ' }, NOW).account, 'Ann Smith');
  assert.deepEqual(ownListsAnswer({ see: 'youtube-lists', ok: true, watchLater: [] }, NOW), { ok: false, why: 'unread' }, 'a list missing is unread, not empty');
  assert.deepEqual(ownListsAnswer({ see: 'youtube-lists', ok: true, watchLater: 'x', history: [] }, NOW), { ok: false, why: 'unread' });
  assert.deepEqual(ownListsAnswer({ see: 'youtube-lists', ok: true, watchLater: [{ id: 'bad id!', title: 'X' }], history: [] }, NOW), { ok: false, why: 'unread' }, 'rows sent, none of them readable: unread');
  assert.equal(ownListsAnswer({ see: 'youtube-lists', ok: true, watchLater: [], history: [] }, NOW).ok, true, 'two truly empty lists are a real answer');
});

check('one address per video, and a hand-over seen again is never kept twice', () => {
  for (const given of ['https://www.youtube.com/watch?v=abcdefghijk&t=40s&list=PL1', 'https://youtu.be/abcdefghijk?si=x', 'https://www.youtube.com/shorts/abcdefghijk', 'https://music.youtube.com/watch?v=abcdefghijk', 'https://m.youtube.com/watch?v=abcdefghijk#comments', 'https://www.youtube.com/live/abcdefghijk']) {
    assert.equal(tabAddress(given), 'https://www.youtube.com/watch?v=abcdefghijk', given);
  }
  assert.equal(tabAddress('https://vimeo.com/123#t=5'), 'https://vimeo.com/123');
  assert.equal(tabAddress('https://mail.google.com/'), null);
  // Nothing typed is ever kept (the 0.9.5 review): a search's words never ride along, and a YouTube page that isn't a video gives no line.
  assert.equal(tabAddress('https://soundcloud.com/search?q=typed%20words'), 'https://soundcloud.com/search');
  assert.equal(tabAddress('https://www.youtube.com/results?search_query=typed+words'), null);
  assert.equal(tabAddress('https://www.youtube.com/@someone'), null);
  const two = tabLinesFrom([line('https://www.youtube.com/watch?v=abcdefghijk&t=1'), line('https://youtu.be/abcdefghijk', { seconds: 60, first: NOW - 2 * DAY })], NOW);
  assert.deepEqual(two.map((each) => [each.address, each.seconds, each.first]), [['https://www.youtube.com/watch?v=abcdefghijk', 105, NOW - 2 * DAY]], 'two lines of one video add up into one');

  const lines = Array.from({ length: 450 }, (_, at) => line(`https://vimeo.com/${at + 1}`));
  assert.equal(tabLinesLeft(lines, {}, 't1:1').lines.length, 450, 'a new hand-over: all of it');
  assert.deepEqual(tabLinesLeft(lines, { 't1:1': { at: NOW, batches: 'all' } }, 't1:1'), { lines: [], skipped: 450 }, 'kept before: none of it again');
  const left = tabLinesLeft(lines, { 't1:1': { at: NOW, batches: 1 } }, 't1:1');
  assert.deepEqual([left.skipped, left.lines.length, left.lines[0].address], [200, 250, 'https://vimeo.com/201'], 'failed after one batch: the rest only');
  const marks = tabMarksFrom({ 't1:1': { at: NOW - DAY, batches: 'all' }, old: { at: NOW - 15 * DAY, batches: 'all' }, 'bad mark!': { at: NOW, batches: 1 }, odd: { at: NOW, batches: -1 }, __proto__x: 5 }, NOW);
  assert.deepEqual(Object.keys(marks), ['t1:1'], 'only well-formed marks of the last 14 days are remembered');
  assert.equal(Object.keys(tabMarksFrom(Object.fromEntries(Array.from({ length: 80 }, (_, at) => [`m${at}`, { at: NOW - at, batches: 'all' }])), NOW)).length, 50, 'the newest 50');
  assert.equal(tabLinesLeft(lines, tabMarksFrom({}, NOW), 'toString').lines.length, 450, "a mark named like an object's own key is still new");
});

check('a kept copy is the account’s own, for a week', () => {
  const saved = { user: 'ann', at: NOW - DAY, watchLater: [{ id: 'abcdefghijk', title: 'Later' }], watched: [] };
  assert.equal(keptOwnLists(saved, 'ann', NOW)?.watchLater.length, 1);
  assert.equal(keptOwnLists(saved, 'bob', NOW), null, 'someone else signing in gets nothing');
  assert.equal(keptOwnLists({ ...saved, at: NOW - OWN_LISTS_KEEP_MS - 1 }, 'ann', NOW), null, 'past its week');
  assert.equal(keptOwnLists({ ...saved, at: NOW + DAY }, 'ann', NOW), null, 'from the future');
  assert.equal(keptOwnLists(saved, null, NOW)?.watchLater.length, 1, 'the mock site: whoever’s');
});

check('Watch Later and history join YOUR YOUTUBE’s rows and narrow like the rest', () => {
  const [later] = ownListFrom([{ id: 'abcdefghijk', title: 'Harbour Talk', channel: 'Ann' }]);
  const [seen] = ownListFrom([{ id: 'bbbbbbbbbbb', title: 'Tide Song', channel: 'Bob' }]);
  const lists = { liked: [], uploads: [], playlistVideos: [], watchLater: [later], watched: [seen] };
  assert.deepEqual(mineRows(lists, queueSearchPlan('')).map((row) => row.externalId), ['abcdefghijk', 'bbbbbbbbbbb']);
  assert.deepEqual(mineRows(lists, queueSearchPlan('tide')).map((row) => row.externalId), ['bbbbbbbbbbb']);
  assert.deepEqual(mineRows({ liked: [later], uploads: [], playlistVideos: [], watchLater: [later] }, queueSearchPlan('')).length, 1, 'each video once');
});

console.log(`\n${passed} checks passed`);
