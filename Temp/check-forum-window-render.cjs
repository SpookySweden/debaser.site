/*
 * Scratch check for THE FORUM window (R1202-12 THE DOCK step 4), run from the root:
 *   npx tsc app/components/ForumWindow.tsx --rootDir app --outDir Temp/forum-window-render --module commonjs --target es2020 --moduleResolution node --jsx react-jsx --skipLibCheck --esModuleInterop --strictNullChecks
 *   node Temp/check-forum-window-render.cjs
 *
 * A server render of app/components/ForumWindow.tsx with FORUM's and the bell's state faked: shut, it draws nothing; inside,
 * small lists your unread replies and the newest posts as links onto the board, with no reader and no NEW POST; wider reads
 * the newest post beside the list as presses, with NEW POST; big adds the boards and the sorts and a search line; the post
 * read in it wears the window's own page ids. Pressing, resizing and OPEN IN OS in a browser: scripts/drive-dock.cjs step 12.
 */
const assert = require('node:assert/strict');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

const OUT = './forum-window-render';

function stub(path, exports) {
  const resolved = require.resolve(path);
  require.cache[resolved] = { id: resolved, filename: resolved, loaded: true, exports: { __esModule: true, ...exports } };
}

const at = (minutes) => new Date(Date.UTC(2026, 11, 4, 12, minutes)).toISOString();
const author = { id: 'a', displayName: 'ANNA', isGuest: false };
const thread = (id, minutes) => ({ id, title: `POST ${id}`, body: 'Words about the comic.', author, createdAt: at(minutes), tags: [], comments: [], anchor: { kind: 'board', id: 'board', label: 'THE BOARD' }, origin: 'user' });
const threads = Array.from({ length: 16 }, (_, i) => thread(`p${i}`, i));
const forum = { threads, ready: true, loadError: null, seenByThread: {}, markThreadRead: () => undefined };
const items = [{ id: 'n1', kind: 'reply', createdAt: at(20), readAt: null, threadId: 'p3', actorName: 'BO', threadTitle: 'POST p3', body: 'nice page' }];

stub(`${OUT}/components/ForumProvider.js`, { useForum: () => forum });
stub(`${OUT}/components/NotificationsProvider.js`, { useNotifications: () => ({ items }) });
stub(`${OUT}/components/DockWindow.js`, { default: ({ children }) => React.createElement('aside', { 'data-dock-window': 'forum' }, children) });
stub(`${OUT}/components/NewPostForm.js`, { default: () => null });
stub(`${OUT}/components/ModerationStanding.js`, { BannedNotice: () => null });
stub(`${OUT}/components/PrivateRecordRow.js`, { default: () => null });
stub(`${OUT}/components/RelativeShort.js`, { default: () => React.createElement('span', null, 'NOW') });
// The board's card, as a stand-in that wears the id the real one does, read through the same prefix.
const { useForumIdPrefix } = require(`${OUT}/components/ForumIdScope.js`);
stub(`${OUT}/components/ForumThreadCard.js`, { default: ({ thread: shown }) => React.createElement('article', { id: `${useForumIdPrefix()}thread-${shown.id}` }) });
stub('next/link', { default: ({ href, children, ...rest }) => React.createElement('a', { href, ...rest }, children) });
stub('next/navigation', { usePathname: () => '/media', useRouter: () => ({ push: () => undefined, replace: () => undefined }), useSearchParams: () => new URLSearchParams('') });

const ForumWindowModule = require('./forum-window-render/components/ForumWindow.js');
const ForumWindow = ForumWindowModule.default;
const { ForumWindowBody } = ForumWindowModule;
const { FORUM_TIER_WIDER, FORUM_TIER_BIG } = require(`${OUT}/lib/forum/forum-window.js`);

let failures = 0;
function test(name, run) {
  try {
    run();
    console.log(`  ok  ${name}`);
  } catch (error) {
    failures += 1;
    console.log(`  FAIL ${name}\n       ${error.message.split('\n')[0]}`);
  }
}

const draw = (width) => renderToStaticMarkup(React.createElement(ForumWindowBody, { width }));
const count = (html, pattern) => (html.match(pattern) ?? []).length;

test('shut on the server: draws nothing', () => {
  assert.equal(renderToStaticMarkup(React.createElement(ForumWindow)), '');
});

test('small: your unread replies and the newest twelve posts, links onto the board; no reader, no NEW POST, no boards', () => {
  const html = draw(0);
  assert.match(html, /data-forum-window-tier="small"/);
  assert.match(html, /data-forum-window-part="REPLIES TO YOU"/);
  assert.match(html, /<a href="\/forum#thread-p3"[^>]*data-forum-window-reply="n1"/, 'a reply links onto its post on the board');
  assert.match(html, /data-forum-window-part="NEWEST"/);
  assert.equal(count(html, /<a [^>]*data-forum-window-post=/g), 12, 'twelve newest, each a link');
  assert.match(html, /data-forum-window-post="p15"[\s\S]*data-forum-window-post="p14"/, 'newest first');
  assert.doesNotMatch(html, /data-forum-window-preview|data-forum-window-new-post|data-forum-window-boards|data-forum-window-search/);
  assert.match(html, /data-forum-window-open-in-os/, 'OPEN IN OS at every size');
});

test('wider: NEW POST, every post a press, the newest read beside the list in the window\'s own ids', () => {
  const html = draw(FORUM_TIER_WIDER);
  assert.match(html, /data-forum-window-tier="wider"/);
  assert.match(html, /data-forum-window-new-post/);
  assert.equal(count(html, /<a [^>]*data-forum-window-post=/g), 0, 'no links: presses');
  assert.equal(count(html, /<button [^>]*data-forum-window-post=/g), 16, 'the whole feed');
  assert.match(html, /data-forum-window-preview[^>]*><article id="forum-window-thread-p15"/, 'the newest, read in place, wearing the window\'s prefix');
  assert.doesNotMatch(html, /data-forum-window-boards|data-forum-window-search/);
});

test('big: the boards, the sorts and a search line too', () => {
  const html = draw(FORUM_TIER_BIG);
  assert.match(html, /data-forum-window-tier="big"/);
  assert.match(html, /data-forum-window-boards/);
  for (const word of ['FEED', 'STREAMS', 'ACTIVITY', 'NEW', 'HOT', 'TOP', 'MOST REPLIES']) assert.match(html, new RegExp(`>${word}</button>`), word);
  assert.match(html, /aria-pressed="true"[^>]*>FEED</, 'on FEED');
  assert.match(html, /data-forum-window-search/);
  assert.match(html, /data-forum-window-part="FEED"/);
});

console.log(failures === 0 ? 'check-forum-window-render: all passed' : `check-forum-window-render: ${failures} failed`);
process.exit(failures === 0 ? 0 : 1);
