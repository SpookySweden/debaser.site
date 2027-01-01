/*
 * THE FORUM window (SPEC-dock.md step 4, R1202-12; Luke, 2026-12-02: "add a few more like media, forum, account, etc and have
 * them each open uniquely curated windows suiting to their purpose and contents"): what it shows at each size, the board's
 * own filter read through it, your unread replies, its address, and its copies of posts wearing their own page ids.
 *   npx tsc app/lib/forum/forum-window.ts --rootDir app --outDir Temp/forum-window-out --module commonjs --target es2020 --moduleResolution node --jsx react-jsx --skipLibCheck --esModuleInterop --strictNullChecks
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8').replace(/\r\n/g, '\n');
const W = require('./forum-window-out/lib/forum/forum-window.js');

// 1. Three sizes, read off the body's width.
assert.equal(W.forumTier(0), 'small', 'not measured yet: small');
assert.equal(W.forumTier(W.FORUM_WINDOW.size.w), 'small', 'its first box is the small window');
assert.equal(W.forumTier(W.FORUM_TIER_WIDER - 1), 'small');
assert.equal(W.forumTier(W.FORUM_TIER_WIDER), 'wider', 'pulled out past the first step: wider');
assert.equal(W.forumTier(W.FORUM_TIER_BIG - 1), 'wider');
assert.equal(W.forumTier(W.FORUM_TIER_BIG), 'big', 'filled on a laptop (1366): big');
assert.ok(W.FORUM_WINDOW.min.w < W.FORUM_TIER_WIDER, 'it can be made small again by hand');

// 2. The board's own filter, read through the window's boards.
const at = (minutes) => new Date(Date.UTC(2026, 11, 4, 12, minutes)).toISOString();
const author = { id: 'a', displayName: 'ANNA', isGuest: false };
const thread = (id, minutes, extra = {}) => ({
  id,
  title: `POST ${id}`,
  body: 'Some words about the comic.',
  author,
  createdAt: at(minutes),
  updatedAt: at(minutes),
  tags: [],
  comments: [],
  anchor: { kind: 'board', id: 'board', label: 'THE BOARD' },
  origin: 'user',
  ...extra,
});
const threads = [
  thread('old', 1),
  thread('new', 30),
  thread('mid', 10),
  // An unanswered stream record waits under STREAMS (the board's 4A), and a COMMENTS ON row is ACTIVITY.
  thread('stream', 40, { title: 'STREAM :: ANNA :: 2026-12-04', anchor: { kind: 'board', id: 'watch:room-1', label: 'ANNA' } }),
];
let feed;
try {
  feed = W.forumWindowThreads(threads, 'feed', 'new').map((t) => t.id);
} catch (error) {
  throw new Error(`the board's filter could not read the test posts: ${error.message}`);
}
assert.deepEqual(feed, ['new', 'mid', 'old'], 'FEED by NEW: newest first, and an unanswered stream record is not on it');
assert.deepEqual(W.forumWindowThreads(threads, 'streams', 'new').map((t) => t.id), ['stream'], 'STREAMS holds the stream record');
assert.ok(W.forumWindowThreads(threads, 'feed', 'new', 'zzz-no-such').length === 0, 'the search line filters');
assert.deepEqual(W.FORUM_WINDOW_BOARDS.map((b) => b.key), ['feed', 'streams', 'activity'], 'the board page\'s tabs, less the gallery');
assert.ok(W.FORUM_WINDOW_SORTS.every((s) => ['new', 'hot', 'top', 'replies'].includes(s.value)), 'the board\'s own sorts');

// 3. Your unread replies: replies and tags on a post, not read, newest first, four at most.
const note = (id, kind, minutes, readAt = null, threadId = 't') => ({ id, kind, createdAt: at(minutes), readAt, threadId, actorName: 'BO', threadTitle: 'POST', body: 'hi' });
const items = [note('1', 'reply', 1), note('2', 'tag', 5), note('3', 'reply', 9, at(10)), note('4', 'letter', 12), note('5', 'reply', 3, null, null), note('6', 'reply', 7), note('7', 'reply', 8), note('8', 'tag', 2)];
assert.deepEqual(W.unreadRepliesToYou(items).map((n) => n.id), ['7', '6', '2', '8'], 'unread replies and tags on a post, newest first, four at most');

// 4. The address opens it; shutting spends only its own part.
assert.equal(W.forumWindowRequested('forum=1'), true);
assert.equal(W.forumWindowRequested('sort=new&forum=1'), true);
assert.equal(W.forumWindowRequested('sort=new'), false);
assert.equal(W.FORUM_WINDOW_HREF, '/forum?forum=1');
assert.equal(W.forumWindowState().open, false, 'shut on a first visit');
W.toggleForumWindow();
assert.equal(W.forumWindowState().open, true, 'the dock\'s key opens it');
W.toggleForumWindow();
assert.equal(W.forumWindowState().open, false, 'and shuts it');

// 5. Wired: the dock opens the window (not the page), the shell draws it, and its copies of posts wear their own ids.
const dock = read('app/components/dock/Dock.tsx');
// Updated on purpose 2026-12-25 (WINDOW FOLD): the press goes through `pressWindow`, which brings a folded window back before it shuts one.
assert.match(dock, /forum: \(\) => pressWindow\('forum', forumWindowState\(\)\.open, no, toggleForumWindow\)/, 'the dock\'s FORUM key opens the FORUM window');
assert.doesNotMatch(dock, /forum: '\/forum'/, 'FORUM is not a page key any more (it lights only while its window is open)');
assert.match(dock, /forum: useOpen\(subscribeToForumWindow, forumOpen\)/, 'its tile lights while the window is open');
assert.match(read('app/layout.tsx'), /<ForumWindow \/>/, 'the shell draws it, with the other windows');
const win = read('app/components/ForumWindow.tsx');
assert.match(win, /<ForumIdScope value=\{FORUM_WINDOW_ID_PREFIX\}>/, 'its posts wear the window\'s prefix');
assert.doesNotMatch(win, /<ForumBoard/, 'the board page is not drawn in it: the board owns the address');
for (const [file, stamps] of [
  ['app/components/ForumThreadCard.tsx', [/<article id=\{`\$\{ids\}\$\{threadDomId\(thread\.id\)\}`\}/, /id=\{`\$\{ids\}reply-\$\{thread\.id\}`\}/, /getElementById\(`\$\{ids\}\$\{commentDomId\(commentId\)\}`\)/]],
  ['app/components/CommentNodeCard.tsx', [/<li id=\{`\$\{ids\}\$\{commentDomId\(comment\.id\)\}`\}/, /id=\{`\$\{ids\}reply-\$\{comment\.id\}`\}/]],
  ['app/components/PrivateRecordRow.tsx', [/<article id=\{`\$\{ids\}\$\{threadDomId\(thread\.id\)\}`\}/]],
]) {
  const source = read(file);
  assert.match(source, /const ids = useForumIdPrefix\(\);/, `${file} reads the prefix`);
  for (const stamp of stamps) assert.match(source, stamp, `${file}: ${stamp}`);
}
// No other page id a post wears is left without it.
for (const file of ['app/components/ForumThreadCard.tsx', 'app/components/CommentNodeCard.tsx', 'app/components/PrivateRecordRow.tsx']) {
  assert.doesNotMatch(read(file), /id=\{(threadDomId|commentDomId)\(|id=\{`reply-/, `${file}: every post id wears the prefix`);
}

console.log('forum window: all checks passed');
