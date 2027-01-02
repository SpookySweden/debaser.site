/*
 * Scratch check for the phone's STREAM, ROOM, FORUM, post, SEARCH, NOTIFICATIONS, COMMS, LETTER, REPORTS, USERS and PROFILE screens and
 * the phone's link catcher (SPEC-android-app.md steps 6, 8a, 8b, 8c, 8d and 9a, card R1130-71), run from the root:
 *   npx tsc app/components/phone/rooms/PhoneStream.tsx app/components/phone/rooms/PhoneRoom.tsx app/components/phone/forum/PhoneForum.tsx app/components/phone/forum/PhoneThread.tsx app/components/phone/PhoneLinks.tsx app/components/phone/PhoneScreen.tsx app/components/phone/PhoneSearch.tsx app/components/phone/PhoneNotifications.tsx app/components/phone/PhoneComms.tsx app/components/phone/PhoneCommsBanner.tsx app/components/phone/PhoneLetter.tsx app/components/phone/PhoneReports.tsx app/components/phone/PhoneUsers.tsx app/components/phone/PhoneProfile.tsx app/components/phone/PhoneWelcome.tsx app/components/phone/PhoneDesk.tsx app/components/phone/PhoneArcade.tsx --rootDir app --outDir Temp/phone-screens-render --module commonjs --target es2020 --moduleResolution node --jsx react-jsx --skipLibCheck --esModuleInterop --strictNullChecks
 *   node Temp/check-phone-screens-render.cjs
 *
 * A server render of the real screens with the stores, the desktop's own insides (the thread card, the room, the door,
 * the composer) and the router faked: no network, no database. It tests what each screen draws from what it is given:
 * STREAM's cards and JOIN at the room's phone address, its visitor and empty notes; a ROOM reading, at its door, and with
 * the desktop's room inside under ROOM or STREAM :: NAME; the FORUM's first twenty rows closed with MORE, the sort and
 * tag words read from the address in the desktop's own words (a sort the phone does not offer reads as HOT), its empty
 * notes; a post open in the link catcher, or the note when it is not on the board. (Taps, the back gesture, the keyboard
 * and filing: scripts/drive-phone-rooms.cjs and scripts/drive-phone-forum.cjs. The link table: check-phone-href.cjs.)
 */
const assert = require('node:assert/strict');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

const el = React.createElement;
const OUT = './phone-screens-render';

function stub(path, exports) {
  const resolved = require.resolve(path);
  require.cache[resolved] = { id: resolved, filename: resolved, loaded: true, exports: { __esModule: true, ...exports } };
}

/* --- the fakes ------------------------------------------------------------------------------------- */
const noop = () => undefined;
let address = '';
let auth = { status: 'signed-in', user: { id: 'user-a', displayName: 'TEST ACCOUNT A' } };
let live = { rooms: null, privateRooms: [] };
let watch = { read: undefined, error: null };
let own = { session: null, roomId: null, hostId: null, visitor: false, waiting: false };
let forum = { threads: [], pins: [], ready: true, loadError: null, markThreadRead: noop };
let asked = [];

stub('next/navigation', {
  useSearchParams: () => new URLSearchParams(address),
  usePathname: () => '/m/forum',
  useRouter: () => ({ back: noop, push: noop, replace: noop }),
});
stub('next/link', { default: ({ href, children, ...rest }) => el('a', { href, ...rest }, children) });

// STREAM and ROOM.
stub(`${OUT}/components/AuthProvider.js`, { default: ({ children }) => children, useAuth: () => auth, useOptionalAuth: () => auth });
stub(`${OUT}/components/CytubeLiveStreams.js`, { useLiveStreams: () => live.rooms, usePrivateRoomLines: () => live.privateRooms });
stub(`${OUT}/lib/phone/go-live.js`, { goLiveOnPhone: () => noop });
stub(`${OUT}/lib/watch/stream-bar.js`, { showMusicOnBar: noop });
stub(`${OUT}/lib/ui/floating-player.js`, { closeFloating: noop });
stub(`${OUT}/lib/ui/use-now.js`, { useNow: () => Date.parse('2026-12-02T00:00:00.000Z') });
stub(`${OUT}/lib/watch/own-room-client.js`, { ownRoomState: () => own, subscribeToOwnRoom: () => noop });
stub(`${OUT}/lib/watch/repository.js`, { getWatchRepository: () => ({ enterRoom: async () => 'entered', subscribeRoomMembers: () => noop }) });
stub(`${OUT}/lib/watch/rules.js`, { roomIsLive: () => true, roomShownName: (room, label) => room.name ?? label });
stub(`${OUT}/lib/watch/use-room-canvas.js`, { askToSaveCanvas: async () => undefined });
stub(`${OUT}/lib/watch/use-watch-room.js`, { useWatchRoom: () => watch, applyLocalChange: noop });
stub(`${OUT}/components/use-room-identity.js`, { useRoomIdentity: () => auth.user });
stub(`${OUT}/components/RoomDoor.js`, { default: ({ roomId }) => el('div', { 'data-desktop-inside': 'door', 'data-room': roomId }) });
stub(`${OUT}/components/WatchRoom.js`, { default: ({ read }) => el('div', { 'data-desktop-inside': 'room', 'data-room': read.room.id }) });

// The phone's own layout of a room (only on the record, which is not drawn here): driven by scripts/drive-phone-seat.cjs.
stub(`${OUT}/components/phone/rooms/seat/RoomSeat.js`, { default: () => el('div', { 'data-room-seat': '' }) });

// FORUM: the board's own sorting has its own checks; here, what the screen asks of it and draws from its answer.
stub(`${OUT}/components/ForumProvider.js`, { default: ({ children }) => children, useForum: () => forum });
stub(`${OUT}/lib/forum/board-query.js`, {
  selectBoardThreads: (threads, options) => {
    asked.push(options);
    return threads.filter((thread) => options.tagKeys.length === 0 || options.tagKeys.some((tag) => (thread.tags ?? []).includes(tag)));
  },
});
stub(`${OUT}/lib/forum/pins.js`, { sortThreadsPinnedFirst: (threads) => threads });
stub(`${OUT}/components/ForumThreadCard.js`, { default: ({ thread, isOpen }) => el('article', { id: `thread-${thread.id}`, 'data-desktop-inside': 'card', 'data-open': String(isOpen) }, thread.title) });
stub(`${OUT}/components/PrivateRecordRow.js`, { default: ({ thread, isOpen }) => el('article', { id: `thread-${thread.id}`, 'data-desktop-inside': 'record', 'data-open': String(isOpen) }) });
// SEARCH and NOTIFICATIONS: the desktop's own bodies, recording what the phone hands them.
let given = [];
stub(`${OUT}/components/SearchWindow.js`, { SearchBody: (props) => (given.push(['search', props]), el('div', { 'data-desktop-inside': 'search', 'data-initial': props.initial }, el('a', { href: '/forum#thread-x' }, 'A POST'))) });
stub(`${OUT}/components/NotificationMenu.js`, { default: (props) => (given.push(['bell', props]), el('div', { 'data-desktop-inside': 'bell', 'data-chrome': String(props.chrome) })) });
stub(`${OUT}/components/CommsConsole.js`, { default: () => el('div', { 'data-desktop-inside': 'comms' }) });
stub(`${OUT}/components/CommsProvider.js`, { useComms: () => ({ ready: false, userId: null, threads: [], nameById: new Map(), setActiveThreadId: noop }) });
stub(`${OUT}/lib/comms/repository.js`, { getCommsRepository: () => ({ subscribe: () => noop }) });
stub(`${OUT}/components/NewPostForm.js`, { default: () => el('form', { 'data-desktop-inside': 'composer' }) });
// LETTER and REPORTS (step 8d): the desktop windows' own insides, recording what the phone hands them.
let role = { moderator: false, owner: false };
let roleKnown = true;
stub(`${OUT}/components/LetterWindow.js`, { LetterBody: (props) => (given.push(['letter', props]), el('div', { 'data-desktop-inside': 'letter', 'data-letter': props.letterId })) });
stub(`${OUT}/components/ReportsWindow.js`, { ReportsBody: (props) => (given.push(['reports', props]), el('div', { 'data-desktop-inside': 'reports' })) });
stub(`${OUT}/components/ModerationProvider.js`, { default: ({ children }) => children, useModeration: () => ({ role, roleKnown }) });
// USERS and PROFILE (step 9a): the desktop's own directory and profile, recording what the phone hands them.
stub(`${OUT}/components/UserDirectory.js`, { default: (props) => (given.push(['users', props]), el('div', { 'data-desktop-inside': 'users' }, el('a', { href: '/profile/drive-b' }, 'DRIVE B'))) });
// YOUR DESK (step 11a): the desktop window's own body, recording what the phone hands it.
stub(`${OUT}/components/DeskWindow.js`, { DeskBody: (props) => (given.push(['desk', props]), el('div', { 'data-desktop-inside': 'desk', 'data-me': props.me })) });
// ARCADE (step 11b): the desktop window's own screen, recording the focus the phone hands it (the reader is the real one).
stub(`${OUT}/components/GamesHub.js`, { default: (props) => (given.push(['arcade', props]), el('div', { 'data-desktop-inside': 'arcade', 'data-focus': props.focus.kind })) });
stub(`${OUT}/components/PublicProfileWindow.js`, { default: (props) => (given.push(['profile', props]), el('div', { 'data-desktop-inside': 'profile', 'data-user': props.userId })) });

const PhoneScreen = require('./phone-screens-render/components/phone/PhoneScreen.js').default;
const PhoneStream = require('./phone-screens-render/components/phone/rooms/PhoneStream.js').default;
const PhoneRoom = require('./phone-screens-render/components/phone/rooms/PhoneRoom.js').default;
const PhoneForum = require('./phone-screens-render/components/phone/forum/PhoneForum.js').default;
const PhoneThread = require('./phone-screens-render/components/phone/forum/PhoneThread.js').default;
const PhoneLinks = require('./phone-screens-render/components/phone/PhoneLinks.js').default;
const PhoneSearch = require('./phone-screens-render/components/phone/PhoneSearch.js').default;
const PhoneNotifications = require('./phone-screens-render/components/phone/PhoneNotifications.js').default;
const PhoneComms = require('./phone-screens-render/components/phone/PhoneComms.js').default;
const PhoneLetter = require('./phone-screens-render/components/phone/PhoneLetter.js').default;
const PhoneReports = require('./phone-screens-render/components/phone/PhoneReports.js').default;
const PhoneUsers = require('./phone-screens-render/components/phone/PhoneUsers.js').default;
const PhoneProfile = require('./phone-screens-render/components/phone/PhoneProfile.js').default;
// Step 9c: the welcome's store faked (whether this browser owes it; its own check is check-phone-welcome.cjs). A server
// render asks the server's answer, so the fake gives the same to both.
let welcomeOwedNow = false;
stub(`${OUT}/lib/phone/welcome.js`, { welcomeState: () => welcomeOwedNow, welcomeServerState: () => welcomeOwedNow, subscribeToWelcome: () => noop, finishWelcome: noop });
const PhoneWelcome = require('./phone-screens-render/components/phone/PhoneWelcome.js').default;
const PhoneDesk = require('./phone-screens-render/components/phone/PhoneDesk.js').default;
const PhoneArcade = require('./phone-screens-render/components/phone/PhoneArcade.js').default;
const { default: PhoneCommsBanner, CommsBannerBody } = require('./phone-screens-render/components/phone/PhoneCommsBanner.js');

/* --- helpers --------------------------------------------------------------------------------------- */
let failures = 0;
function test(name, fn) {
  try {
    fn();
    console.log(`ok   ${name}`);
  } catch (error) {
    failures += 1;
    console.log(`FAIL ${name}\n     ${String(error.message).replace(/\s+/g, ' ').slice(0, 900)}`);
  }
}
const count = (html, needle) => html.split(needle).length - 1;
const render = (node) => renderToStaticMarkup(node);
const at = '2026-12-02T00:00:00.000Z';
const roomRead = (more = {}) => ({ room: { id: 'room-1', origin: 'music', originalHostLabel: 'A', hostId: 'user-b', endedAt: null, startedAt: at, ...more }, queue: [], messages: [], crowns: [] });
const post = (n, more = {}) => ({ id: `p${n}`, title: `POST ${n}`, tags: [], comments: [], ...more });
const reset = () => {
  address = '';
  auth = { status: 'signed-in', user: { id: 'user-a', displayName: 'TEST ACCOUNT A' } };
  live = { rooms: null, privateRooms: [] };
  watch = { read: undefined, error: null };
  own = { session: null, roomId: null, hostId: null, visitor: false, waiting: false };
  forum = { threads: [], pins: [], ready: true, loadError: null, markThreadRead: noop };
  asked = [];
  given = [];
  role = { moderator: false, owner: false };
  roleKnown = true;
};

/* --- STREAM ---------------------------------------------------------------------------------------- */
test('STREAM: reading, then nobody live; GO LIVE for a signed-in reader, no visitor note', () => {
  reset();
  let html = render(el(PhoneScreen, { title: 'STREAM' }, el(PhoneStream)));
  assert.match(html, /<h1 class="phone-title">STREAM<\/h1>/);
  assert.match(html, /READING THE ROOMS\.\.\./);
  assert.match(html, /data-phone-go-live/);
  assert.doesNotMatch(html, /data-phone-stream-visitor/);
  live = { rooms: [], privateRooms: [] };
  html = render(el(PhoneStream));
  assert.match(html, /data-phone-stream-empty/);
});

test("STREAM: a visitor gets LOG IN (to /m/account) and no GO LIVE; each room is a card whose JOIN is its phone address", () => {
  reset();
  auth = { status: 'anonymous', user: null };
  live = {
    rooms: [
      { roomId: 'room 1', kind: 'music', hostName: 'Bee', name: null, title: 'A SONG' },
      { roomId: 'room-2', kind: 'stream', hostName: 'Cee', name: 'NIGHT', title: '' },
    ],
    privateRooms: [{ joined: 3, messages: 4, strokes: 5 }],
  };
  const html = render(el(PhoneStream));
  assert.match(html, /data-phone-stream-visitor/);
  assert.match(html, /href="\/m\/account"/);
  assert.doesNotMatch(html, /data-phone-go-live/);
  assert.equal(count(html, 'data-phone-stream-room='), 2);
  assert.match(html, /LIVE<\/strong> · MUSIC · BEE/);
  assert.match(html, /NOTHING ON YET/);
  const joins = [...html.matchAll(/<a href="([^"]+)"[^>]*data-phone-stream-join/g)].map((m) => m[1]);
  assert.deepEqual(joins, ['/m/room/room%201', '/m/room/room-2']);
  assert.match(html, /PRIVATE ROOM · 3 JOINED/);
});

/* --- ROOM ------------------------------------------------------------------------------------------ */
test('ROOM: reading, an error, and the door for a room it may not read; LEAVE always there', () => {
  reset();
  let html = render(el(PhoneRoom, { roomId: 'room-1' }));
  assert.match(html, /data-phone-room="room-1"/);
  assert.equal(count(html, 'class="phone-title-line"'), 1);
  assert.match(html, /READING THE STREAM\.\.\./);
  assert.match(html, /data-phone-room-leave/);
  watch = { read: undefined, error: 'THE ROOM IS NOT THERE.' };
  html = render(el(PhoneRoom, { roomId: 'room-1' }));
  assert.match(html, /role="alert">THE ROOM IS NOT THERE\./);
  watch = { read: null, error: null };
  html = render(el(PhoneRoom, { roomId: 'room-1' }));
  assert.match(html, /data-desktop-inside="door" data-room="room-1"/);
  assert.doesNotMatch(html, /data-desktop-inside="room"/);
});

test("ROOM: a readable room draws the desktop's own room inside, titled ROOM (music) or STREAM :: NAME", () => {
  reset();
  watch = { read: roomRead(), error: null };
  let html = render(el(PhoneRoom, { roomId: 'room-1' }));
  assert.match(html, /<h1 class="phone-title">ROOM<\/h1>/);
  assert.match(html, /class="phone-room-body"><div data-desktop-inside="room" data-room="room-1">/);
  watch = { read: roomRead({ origin: 'stream', name: 'Night' }), error: null };
  html = render(el(PhoneRoom, { roomId: 'room-1' }));
  assert.match(html, /<h1 class="phone-title">STREAM :: NIGHT<\/h1>/);
});

/* --- FORUM ----------------------------------------------------------------------------------------- */
test('FORUM: twenty closed rows, MORE with the rest; posts only, HOT by default, inside the link catcher', () => {
  reset();
  forum.threads = Array.from({ length: 25 }, (_, n) => post(n));
  const html = render(el(PhoneScreen, { title: 'FORUM' }, el(PhoneForum)));
  assert.equal(count(html, 'data-desktop-inside="card"'), 20);
  assert.equal(count(html, 'data-open="true"'), 0);
  assert.match(html, /data-phone-forum-more="true">MORE \((<!-- -->)?5(<!-- -->)? LEFT\)/);
  assert.match(html, /<div class="phone-forum-list" data-phone-links="true"><div id="forum-thread-list"/);
  assert.match(html, /id="forum-thread-list"/);
  assert.match(html, /data-phone-new-post/);
  assert.equal(asked.at(-1).postsOnly, true);
  assert.equal(asked.at(-1).sortMode, 'hot');
  assert.deepEqual(asked.at(-1).tagKeys, []);
  const pressed = [...html.matchAll(/aria-pressed="true"[^>]*>([^<]+)</g)].map((m) => m[1]);
  // Step 14b: one tab (FEED) and one sort (HOT) pressed.
  assert.deepEqual(pressed, ['FEED', 'HOT']);
});

test('FORUM: ?sort=top&t=week asks TOP of the week and shows the six frames; TITLE is asked as TITLE (14b); an unknown sort reads as HOT', () => {
  reset();
  forum.threads = [post(1)];
  address = 'sort=top&t=week';
  let html = render(el(PhoneForum));
  assert.equal(asked.at(-1).sortMode, 'top');
  assert.equal(asked.at(-1).topFrame, 'week');
  assert.match(html, /aria-label="Top of"/);
  assert.equal(count(html.split('aria-label="Top of"')[1].split('</div>')[0], '<button'), 6);
  address = 'sort=title';
  html = render(el(PhoneForum));
  assert.equal(asked.at(-1).sortMode, 'title');
  assert.doesNotMatch(html, /aria-label="Top of"/);
  address = 'sort=random';
  html = render(el(PhoneForum));
  assert.equal(asked.at(-1).sortMode, 'hot');
});

test('FORUM: the four tabs (14b): ?view=streams asks the stream records with the tags set aside and says so; an empty tab says the desktop\'s line', () => {
  reset();
  forum.threads = [post(1)];
  let html = render(el(PhoneForum));
  assert.equal(count(html.split('data-phone-forum-views')[1].split('</div>')[0], '<button'), 4);
  address = 'view=streams&tags=lore';
  html = render(el(PhoneForum));
  assert.equal(asked.at(-1).sourceFilter, 'stream');
  assert.deepEqual(asked.at(-1).tagKeys, []);
  assert.match(html, /TAGS DON&#x27;T APPLY TO STREAMS\./);
  assert.doesNotMatch(html, /data-phone-forum-tags/);
  // GALLERY asks for the posts with a picture; with none (the stub does not filter pictures, so none are given) it says
  // the desktop's own line with FEED.
  address = 'view=gallery';
  forum.threads = [];
  html = render(el(PhoneForum));
  assert.equal(asked.at(-1).imageOnly, true);
  assert.match(html, /THE BOARD IS EMPTY\./);
  forum.threads = [post(1)];
  address = 'view=activity';
  render(el(PhoneForum));
  assert.equal(asked.at(-1).sourceFilter, 'activity');
});

test('FORUM: ?tags=lore narrows to it with a chip that takes it off; no post with it says so; an empty board says so', () => {
  reset();
  forum.threads = [post(1, { tags: ['lore'] }), post(2)];
  address = 'tags=lore';
  let html = render(el(PhoneForum));
  assert.deepEqual(asked.at(-1).tagKeys, ['lore']);
  assert.match(html, /data-phone-forum-tags/);
  assert.match(html, /aria-label="Stop narrowing to lore"/);
  assert.equal(count(html, 'data-desktop-inside="card"'), 1);
  forum.threads = [post(2)];
  html = render(el(PhoneForum));
  // Step 14b: the desktop's own lines (emptyBoardLine), with its CLEAR TAGS key.
  assert.match(html, /NOTHING TAGGED LORE\./);
  assert.match(html, /data-phone-forum-empty[\s\S]*CLEAR TAGS/);
  address = '';
  forum.threads = [];
  html = render(el(PhoneForum));
  assert.match(html, /THE BOARD IS EMPTY\./);
  assert.doesNotMatch(html, /data-phone-forum-more/);
});

/* --- a post ---------------------------------------------------------------------------------------- */
test('POST: the card open, inside the link catcher; not on the board says so with the way back; reading says reading', () => {
  reset();
  forum.threads = [post(7)];
  let html = render(el(PhoneThread, { threadId: 'p7' }));
  assert.match(html, /<div class="phone-thread" data-phone-links="true"><div class="text-ink" data-phone-thread="p7"><article id="thread-p7" data-desktop-inside="card" data-open="true">/);
  html = render(el(PhoneThread, { threadId: 'gone' }));
  assert.match(html, /data-phone-thread-missing/);
  assert.match(html, /NOT ON THE BOARD/);
  assert.match(html, /href="\/m\/forum"/);
  forum.ready = false;
  html = render(el(PhoneThread, { threadId: 'gone' }));
  assert.match(html, /READING THE BOARD\.\.\./);
  assert.doesNotMatch(html, /href="\/m\/forum"/);
});

test('LINKS: the catcher wraps what it is given, unchanged, in one marked box', () => {
  reset();
  const html = render(el(PhoneLinks, { className: 'phone-forum-list' }, el('a', { href: '/forum#thread-x' }, 'A POST')));
  assert.equal(html, '<div class="phone-forum-list" data-phone-links="true"><a href="/forum#thread-x">A POST</a></div>');
});

/* --- SEARCH and NOTIFICATIONS (step 8b) ------------------------------------------------------------- */
test("SEARCH: the desktop's search body inside the link catcher, given the address's words (none: empty), and a way to stay", () => {
  reset();
  address = 'q=lore%20night';
  let html = render(el(PhoneScreen, { title: 'SEARCH' }, el(PhoneSearch)));
  assert.match(html, /<h1 class="phone-title">SEARCH<\/h1>/);
  assert.match(html, /<div class="phone-search" data-phone-links="true"><div data-desktop-inside="search" data-initial="lore night">/);
  assert.equal(given.at(-1)[1].initial, 'lore night');
  assert.equal(typeof given.at(-1)[1].onLeave, 'function');
  address = '';
  html = render(el(PhoneSearch));
  assert.equal(given.at(-1)[1].initial, '');
});

test("NOTIFICATIONS: the desktop's bell list without its title bar, inside the link catcher", () => {
  reset();
  const html = render(el(PhoneScreen, { title: 'NOTIFICATIONS' }, el(PhoneNotifications)));
  assert.match(html, /<h1 class="phone-title">NOTIFICATIONS<\/h1>/);
  assert.match(html, /<div class="phone-notifications" data-phone-links="true"><div data-desktop-inside="bell" data-chrome="false">/);
  assert.equal(given.at(-1)[0], 'bell');
  assert.equal(given.at(-1)[1].chrome, false);
  assert.equal(typeof given.at(-1)[1].onClose, 'function');
});

/* --- COMMS (step 8c) --------------------------------------------------------------------------------- */
test("COMMS: the desktop's console inside the link catcher, under the screen's title", () => {
  reset();
  const html = render(el(PhoneScreen, { title: 'COMMS' }, el(PhoneComms)));
  assert.match(html, /<h1 class="phone-title">COMMS<\/h1>/);
  assert.match(html, /<div class="phone-comms" data-phone-links="true"><div data-desktop-inside="comms"><\/div><\/div>/);
});

test('COMMS line: nothing before a message arrives; the line names who and the words as text, with OPEN and a close key, both explained', () => {
  reset();
  assert.equal(render(el(PhoneCommsBanner)), '');
  const html = render(el(CommsBannerBody, { who: 'OTHER ACCOUNT', words: '<b>hi</b> there', onOpen: noop, onClose: noop }));
  assert.match(html, /role="status"/);
  assert.match(html, /<strong>OTHER ACCOUNT<\/strong> <span>&lt;b&gt;hi&lt;\/b&gt; there<\/span>/);
  assert.equal(count(html, '<button'), 2);
  assert.equal(count(html, 'data-explain='), 2);
  assert.match(html, /aria-label="Close"/);
});

test('COMMS line rule (commsNews): history and own words are not news; a new message from somebody else is, except on COMMS', () => {
  const { commsNews } = require(`${OUT}/lib/phone/comms-line.js`);
  const msg = (id, authorId, at) => ({ id, threadId: 't', authorId, authorName: authorId, body: id, createdAt: at });
  const thread = (messages, participants = ['me', 'you']) => ({ id: 'dm:me|you', participants, kind: 'dm', name: '', ownerId: null, createdAt: '2026-12-01T00:00:00Z', updatedAt: '2026-12-01T00:00:00Z', messages, readAt: {} });
  const old = [thread([msg('a', 'you', '2026-12-01T00:01:00Z')])];
  const unseeded = commsNews(old, 'me', null, false);
  assert.equal(unseeded.show, null, 'before the seed nothing is news');
  assert.deepEqual([...unseeded.known], ['a']);
  assert.equal(commsNews(old, 'me', new Set(['a']), false).show, null, 'history');
  const mine = [thread([msg('a', 'you', '2026-12-01T00:01:00Z'), msg('b', 'me', '2026-12-01T00:02:00Z')])];
  assert.equal(commsNews(mine, 'me', new Set(['a']), false).show, null, 'own words');
  const theirs = [thread([msg('a', 'you', '2026-12-01T00:01:00Z'), msg('c', 'you', '2026-12-01T00:03:00Z')])];
  const news = commsNews(theirs, 'me', new Set(['a']), false);
  assert.equal(news.show, 'dm:me|you');
  assert.deepEqual([...news.known].sort(), ['a', 'c']);
  const onComms = commsNews(theirs, 'me', new Set(['a']), true);
  assert.equal(onComms.show, null, 'on COMMS no line');
  assert.ok(onComms.known.has('c'), 'but it counts as seen');
  assert.equal(commsNews([thread([msg('c', 'you', '2026-12-01T00:03:00Z')], ['you', 'them'])], 'me', new Set(), false).show, null, 'not my conversation');
});

/* --- LETTER and REPORTS (steps 8c and 8d) ------------------------------------------------------------ */
test("LETTER: the desktop letter window's insides for that letter, inside the link catcher", () => {
  reset();
  const html = render(el(PhoneScreen, { title: 'LETTER' }, el(PhoneLetter, { letterId: 'abc-1' })));
  assert.match(html, /<h1 class="phone-title">LETTER<\/h1>/);
  assert.match(html, /<div class="phone-letter" data-phone-links="true"><div data-desktop-inside="letter" data-letter="abc-1"><\/div><\/div>/);
  assert.equal(given.at(-1)[1].letterId, 'abc-1');
});

/* --- USERS and PROFILE (step 9a) ------------------------------------------------------------------ */
test("USERS: the desktop's own directory, the full listing (not the side panel's few), inside the link catcher", () => {
  reset();
  const html = render(el(PhoneScreen, { title: 'USERS' }, el(PhoneUsers)));
  assert.match(html, /<h1 class="phone-title">USERS<\/h1>/);
  assert.match(html, /<div class="phone-users" data-phone-links="true"><div data-desktop-inside="users"><a href="\/profile\/drive-b">DRIVE B<\/a><\/div><\/div>/);
  assert.equal(given.at(-1)[0], 'users');
  assert.notEqual(given.at(-1)[1].compact, true, 'the whole list, with CHALLENGE, not the panel\'s compact one');
});

test("PROFILE: the desktop's own public profile for that person, inside the link catcher", () => {
  reset();
  const html = render(el(PhoneScreen, { title: 'PROFILE' }, el(PhoneProfile, { userId: 'drive b' })));
  assert.match(html, /<h1 class="phone-title">PROFILE<\/h1>/);
  assert.match(html, /<div class="phone-profile" data-phone-links="true"><div data-desktop-inside="profile" data-user="drive b"><\/div><\/div>/);
  assert.equal(given.at(-1)[1].userId, 'drive b');
});

test("REPORTS: a moderator gets the moderators' window insides with who they are and whether they own the site; nobody else does", () => {
  reset();
  role = { moderator: true, owner: true };
  let html = render(el(PhoneScreen, { title: 'REPORTS' }, el(PhoneReports)));
  assert.match(html, /<div class="phone-reports" data-phone-links="true"><div data-desktop-inside="reports"><\/div><\/div>/);
  assert.equal(given.at(-1)[0], 'reports');
  assert.equal(given.at(-1)[1].me, 'user-a');
  assert.equal(given.at(-1)[1].owner, true);
  reset();
  html = render(el(PhoneReports));
  assert.match(html, /REPORTS IS FOR MODERATORS\./, 'a reader who is not a moderator');
  assert.equal(given.length, 0);
  auth = { status: 'anonymous', user: null };
  role = { moderator: true, owner: false };
  assert.match(render(el(PhoneReports)), /REPORTS IS FOR MODERATORS\./, 'signed out');
  assert.equal(given.length, 0);
});

test('REPORTS while the reader or their role is still being read: READING..., never the moderators-only words (ASK 5)', () => {
  reset();
  // Signed in, role not read yet: a moderator must not be told the screen is not for them.
  roleKnown = false;
  let html = render(el(PhoneReports));
  assert.match(html, /READING\.\.\./);
  assert.doesNotMatch(html, /FOR MODERATORS/);
  assert.equal(given.length, 0);
  // The sign-in itself still being read.
  reset();
  auth = { status: 'loading', user: null };
  html = render(el(PhoneReports));
  assert.match(html, /READING\.\.\./);
  assert.doesNotMatch(html, /FOR MODERATORS/);
});

test('the first-visit welcome (step 9c): nothing once had; owed, its first screen as a sheet, NEXT and SKIP explained, no BACK', () => {
  reset();
  welcomeOwedNow = false;
  assert.equal(render(el(PhoneWelcome)), '', 'had, or toured the desktop: nothing');
  welcomeOwedNow = true;
  for (const who of [{ status: 'signed-out', user: null }, { status: 'signed-in', user: { id: 'user-a', displayName: 'TEST ACCOUNT A' } }]) {
    auth = who;
    const html = render(el(PhoneWelcome));
    assert.match(html, /role="dialog"[^>]*aria-modal="true"[^>]*aria-labelledby="phone-welcome-title"[^>]*data-phone-welcome="1"/);
    assert.match(html, /1 OF 3/);
    assert.match(html, /id="phone-welcome-title"[^>]*>WELCOME TO DEBASER_OS</);
    const keys = [...html.matchAll(/<(button|a)\b([^>]*)>([^<]*)</g)].map((m) => ({ attrs: m[2], word: m[3] }));
    assert.deepEqual(keys.map((k) => k.word), ['NEXT', 'SKIP'], 'the first screen: NEXT and SKIP, no BACK');
    for (const key of keys) assert.match(key.attrs, /data-explain="[^"]+"/, `${key.word} carries its words`);
  }
  welcomeOwedNow = false;
});

test("YOUR DESK (step 11a): the desktop's desk body for the reader signed in; a wait line; signed out, the way in", () => {
  reset();
  let html = render(el(PhoneDesk));
  assert.match(html, /<div data-desktop-inside="desk" data-me="user-a"><\/div>/);
  assert.equal(given.at(-1)[0], 'desk');
  assert.equal(typeof given.at(-1)[1].onLeave, 'function');
  auth = { status: 'loading', user: null };
  html = render(el(PhoneDesk));
  assert.match(html, /READING YOUR DESK/);
  assert.doesNotMatch(html, /data-desktop-inside/);
  auth = { status: 'signed-out', user: null };
  given = [];
  html = render(el(PhoneDesk));
  assert.match(html, /data-desk-signed-out/);
  assert.match(html, /<a href="\/m\/account"[^>]*data-explain="[^"]+"[^>]*>\s*LOG IN\s*<\/a>/);
  assert.equal(given.length, 0, 'signed out: no desk body asked for');
});

test("ARCADE (step 11b): the desktop's arcade screen inside .phone-arcade, told what the address asks: the floor, an invitation, a challenge", () => {
  reset();
  address = '';
  let html = render(el(PhoneArcade));
  assert.match(html, /<div class="phone-arcade"><div data-desktop-inside="arcade" data-focus="floor"><\/div><\/div>/);
  assert.deepEqual(given.at(-1), ['arcade', { focus: { kind: 'floor' } }]);
  address = 'invite=inv-1';
  render(el(PhoneArcade));
  assert.deepEqual(given.at(-1)[1].focus, { kind: 'invite', inviteId: 'inv-1' });
  address = 'challenge=user-b&game=paddle-duel';
  render(el(PhoneArcade));
  assert.deepEqual(given.at(-1)[1].focus, { kind: 'challenge', opponentId: 'user-b', game: 'paddle-duel' });
  address = 'unrelated=1';
  render(el(PhoneArcade));
  assert.deepEqual(given.at(-1)[1].focus, { kind: 'floor' }, 'an address that asks nothing is the floor');
  address = '';
});

if (failures > 0) {
  console.log(`\n${failures} failed`);
  process.exit(1);
}
console.log('\nall phone screen renders passed');
