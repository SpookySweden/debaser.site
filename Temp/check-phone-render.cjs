/*
 * Scratch check for the phone's own screens (SPEC-android-app.md, card R1130-71), run from the root:
 *   npx tsc app/components/phone/PhoneShell.tsx app/components/phone/PhoneHome.tsx app/components/phone/PhoneAccount.tsx app/components/phone/PhoneSettings.tsx app/components/phone/PhoneScreen.tsx app/components/phone/DesktopOnlyCard.tsx app/components/phone/DesktopOnly.tsx app/components/phone/PhoneViewKey.tsx --rootDir app --outDir Temp/phone-render --module commonjs --target es2020 --moduleResolution node --jsx react-jsx --skipLibCheck --esModuleInterop
 *   node Temp/check-phone-render.cjs
 *
 * A server render of each phone component with a fake sign-in, a fake music bar and a fake router: no network, no
 * database. It tests what they draw: the thumb bar's default keys, the top line naming the account, the mini-player only
 * while a song is loaded, the PRIVACY first look only for a signed-in account that has not seen it, the way back to the
 * desktop, the furniture switch (DesktopOnly draws nothing under /m and everything elsewhere), and that every key drawn
 * carries its words for EXPLAIN.
 */
const assert = require('node:assert/strict');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

const el = React.createElement;

function stub(path, exports) {
  const resolved = require.resolve(path);
  require.cache[resolved] = { id: resolved, filename: resolved, loaded: true, exports: { __esModule: true, ...exports } };
}

/* --- the fakes, changed per test ------------------------------------------------------------------- */
let pathname = '/m';
let auth = { status: 'signed-out', user: null, googleSignInAvailable: true };
let player = { track: undefined, playing: false, queue: [], index: 0, upNext: [] };
let profile = { read: true, profile: { privacySeen: false, visibility: { bio: true, music: false } } };
let unread = 0;
const PRIVACY_SWITCHES = [
  { key: 'bio', label: 'BIO' },
  { key: 'music', label: 'MUSIC' },
];

stub('./phone-render/components/AuthProvider.js', {
  default: ({ children }) => children,
  useAuth: () => auth,
  useOptionalAuth: () => auth,
});
stub('./phone-render/components/MusicPlayerProvider.js', {
  default: ({ children }) => children,
  useMusicPlayer: () => ({ ...player, toggle: () => undefined, next: () => undefined }),
});
stub('./phone-render/components/NotificationsProvider.js', { useNotifications: () => ({ unread }) });
// The comms line (step 8c) draws nothing until a message arrives, which a server render never sees.
stub('./phone-render/components/CommsProvider.js', { useComms: () => ({ ready: false, userId: null, threads: [], nameById: new Map(), setActiveThreadId: () => undefined }) });
stub('./phone-render/lib/comms/repository.js', { getCommsRepository: () => ({ subscribe: () => () => undefined }) });
stub('./phone-render/components/PrivacySwitches.js', {
  default: () => el('div', { 'data-switches': 'yes' }),
  PRIVACY_SWITCHES,
});
// Step 9b: SETTINGS draws the desktop's own NOTIFICATIONS switches (their reads and saves are the desktop's, tested there).
stub('./phone-render/components/NotificationSwitches.js', { default: () => el('section', { 'data-notification-switches': 'yes' }, 'NOTIFICATIONS') });
stub('./phone-render/lib/profile/use-public-profile.js', {
  usePublicProfile: () => ({ ...profile, repository: { saveProfile: async () => undefined }, refresh: () => undefined }),
});
stub('./phone-render/lib/auth/auth-repository.js', { USING_MOCK_AUTH: false });
stub('next/navigation', {
  usePathname: () => pathname,
  useRouter: () => ({ back: () => undefined, push: () => undefined }),
});
stub('next/link', { default: ({ href, children, ...rest }) => el('a', { href, ...rest }, children) });

const load = (name) => require(`./phone-render/components/phone/${name}.js`).default;
const PhoneShell = require('./phone-render/components/phone/PhoneShell.js').default;
const PhoneHome = require('./phone-render/components/phone/PhoneHome.js').default;
const PhoneAccount = require('./phone-render/components/phone/PhoneAccount.js').default;
const PhoneSettings = require('./phone-render/components/phone/PhoneSettings.js').default;
const PhoneScreen = require('./phone-render/components/phone/PhoneScreen.js').default;
const DesktopOnlyCard = require('./phone-render/components/phone/DesktopOnlyCard.js').default;
const DesktopOnly = require('./phone-render/components/phone/DesktopOnly.js').default;
const PhoneViewKey = load('PhoneViewKey');
const MiniPlayer = load('MiniPlayer');
const PhonePrivacyFirstLook = load('PhonePrivacyFirstLook');

const draw = (element) => renderToStaticMarkup(element);
const texts = (html, cls) => [...html.matchAll(new RegExp(`class="${cls}"[^>]*>([^<]*)<`, 'g'))].map((m) => m[1].trim());
/** Every key in the markup carries data-explain (Luke's EXPLAIN, 2026-11-27). */
function allExplained(html, where) {
  const keys = [...html.matchAll(/<(button|a)\b[^>]*>/g)].map((m) => m[0]).filter((tag) => tag.startsWith('<button') || /phone-key|phone-thumb-key|phone-choice/.test(tag));
  const bare = keys.filter((tag) => !/data-explain="[^"]{12,}"/.test(tag));
  assert.deepEqual(bare, [], `${where}: keys without words`);
  return keys.length;
}

let passed = 0;
const test = (name, fn) => {
  fn();
  passed++;
  console.log(`ok   ${name}`);
};

/* --- the shell ---------------------------------------------------------------------------------------- */
test('shell: thumb bar is HOME + MEDIA, STREAM, MY MUSIC, FORUM by default, HOME marked here on /m', () => {
  pathname = '/m';
  const html = draw(el(PhoneShell, null, el('p', { id: 'inside' }, 'INSIDE')));
  // Step 6: STREAM is built (its ROOMS), so its key opens the phone screen.
  assert.match(html, /href="\/m\/stream"[^>]*>STREAM</, 'STREAM goes to its phone screen');
  // Step 8a: FORUM is built (its FEED), so its key opens the phone screen.
  assert.match(html, /href="\/m\/forum"[^>]*>FORUM</, 'FORUM goes to its phone screen');
  // Step 5: MY MUSIC is built, so its key opens the phone screen.
  assert.match(html, /href="\/m\/music"[^>]*>MY MUSIC</, 'MY MUSIC goes to its phone screen');
  assert.deepEqual(texts(html, 'phone-thumb-key'), ['HOME', 'MEDIA', 'STREAM', 'MY MUSIC', 'FORUM']);
  assert.match(html, /aria-current="page"[^>]*>HOME</);
  assert.match(html, /id="inside"/, 'the screen is drawn inside the shell');
  // Step 4: MEDIA is built, so its key opens the phone screen.
  assert.match(html, /href="\/m\/media"[^>]*>MEDIA</, 'MEDIA goes to its phone screen');
  allExplained(html, 'shell');
});

test('shell: the video tile sits in the foot above the music bar, hidden until a video needs it', () => {
  pathname = '/m';
  const html = draw(el(PhoneShell, null, null));
  const foot = /<footer[^>]*class="phone-foot"[^>]*>([\s\S]*)<\/footer>/.exec(html);
  assert.ok(foot !== null, 'the foot');
  const dock = /<div class="phone-video-dock" style="display:none" data-dock-window="phone-video" data-phone-video-dock="away"/.exec(foot[1]);
  assert.ok(dock !== null, 'the video tile is in the foot, hidden, marked as a dock window (the layer goes above the foot)');
  assert.ok(foot[1].indexOf('phone-video-dock') < foot[1].indexOf('phone-thumb-bar'), 'above the thumb bar');
  assert.match(foot[1], /class="phone-video-dock-box"/);
  assert.match(foot[1], />■ CLOSE</, 'CLOSE is there');
  allExplained(foot[1], 'video tile');
});

test('shell: signed out, the top line says SIGN IN; signed in, it names the account; unread shows', () => {
  auth = { status: 'signed-out', user: null, googleSignInAvailable: true };
  assert.match(draw(el(PhoneShell, null, null)), /class="phone-top-who"[^>]*>SIGN IN</);
  auth = { status: 'signed-in', user: { id: 'u1', displayName: 'TEST ACCOUNT A', email: 'a@test' }, googleSignInAvailable: true };
  profile = { read: true, profile: { privacySeen: true, visibility: { bio: true, music: false } } };
  unread = 3;
  const html = draw(el(PhoneShell, null, null));
  assert.match(html, /class="phone-top-who"[^>]*>TEST ACCOUNT A</);
  assert.match(html, /3 NEW/);
  // Step 8b: the bell opens the phone's list; the search key opens phone SEARCH; quiet when nothing is new.
  assert.match(html, /<a href="\/m\/notifications" class="phone-top-bell"[^>]*>3(<!-- -->)? NEW<\/a>/);
  assert.match(html, /<a href="\/m\/search" class="phone-top-search"/);
  unread = 0;
  assert.match(draw(el(PhoneShell, null, null)), /<a href="\/m\/notifications" class="phone-top-bell phone-top-bell-quiet"/);
  auth = { status: 'signed-out', user: null, googleSignInAvailable: true };
  const out = draw(el(PhoneShell, null, null));
  assert.doesNotMatch(out, /\/m\/notifications/);
  assert.match(out, /href="\/m\/search"/);
});

test('mini-player: nothing with no song; with one, its title and PLAY, and the keys carry words', () => {
  player = { track: undefined, playing: false, queue: [], index: 0, upNext: [] };
  assert.equal(draw(el(MiniPlayer)), '');
  const track = { title: 'A SONG', credit: 'SOMEONE', src: 'x' };
  player = { track, playing: false, queue: [track], index: 0, upNext: [] };
  const html = draw(el(MiniPlayer));
  assert.match(html, /A SONG/);
  assert.match(html, />PLAY</);
  assert.equal(allExplained(html, 'mini-player'), 2);
  // NEXT: still with nothing after this song; free while the queue (UP NEXT) holds one, not only the shelf.
  assert.match(html, /aria-label="Next"[^>]*disabled/);
  player = { track, playing: false, queue: [track], index: 0, upNext: [{ key: 'q1' }] };
  assert.doesNotMatch(draw(el(MiniPlayer)), /aria-label="Next"[^>]*disabled/);
  player = { track: undefined, playing: false, queue: [], index: 0, upNext: [] };
});

/* --- PRIVACY ------------------------------------------------------------------------------------------ */
test('PRIVACY first look: shown to a signed-in account that has not seen it, with the switches', () => {
  auth = { status: 'signed-in', user: { id: 'u1', displayName: 'TEST ACCOUNT A', email: 'a@test' }, googleSignInAvailable: true };
  profile = { read: true, profile: { privacySeen: false, visibility: { bio: true, music: false } } };
  const html = draw(el(PhonePrivacyFirstLook));
  assert.match(html, /role="dialog"/);
  assert.match(html, /data-switches="yes"/);
  assert.match(html, /THIS IS WHAT YOU SHARE NOW/, 'one switch is on, so it says what is shared');
  allExplained(html, 'privacy');
});

test('PRIVACY first look: nothing when seen, signed out, or the profile not read yet', () => {
  profile = { read: true, profile: { privacySeen: true, visibility: {} } };
  assert.equal(draw(el(PhonePrivacyFirstLook)), '');
  profile = { read: false, profile: { privacySeen: false, visibility: {} } };
  assert.equal(draw(el(PhonePrivacyFirstLook)), '');
  auth = { status: 'signed-out', user: null, googleSignInAvailable: true };
  profile = { read: true, profile: { privacySeen: false, visibility: {} } };
  assert.equal(draw(el(PhonePrivacyFirstLook)), '');
});

/* --- the screens -------------------------------------------------------------------------------------- */
test('HOME: tiles for the places, and a plain link out to the desktop site', () => {
  const html = draw(el(PhoneHome));
  const tiles = [...html.matchAll(/class="phone-tile"/g)].length;
  assert.ok(tiles >= 10, `${tiles} tiles`);
  assert.match(html, /href="\/m\/switch\?to=desktop&amp;next=%2Fforum"[^>]*>OPEN THE DESKTOP SITE</);
  // Step 3 (the coordinator, 2026-12-01): a place not built yet goes straight to its desktop page and says so; a built
  // one opens its phone screen.
  const tileLinks = [...html.matchAll(/<a href="([^"]*)" class="phone-tile"[\s\S]*?<\/a>/g)];
  const tile = (label) => {
    const found = tileLinks.find((m) => m[0].includes(`class="phone-tile-label">${label}<`));
    assert.ok(found, `no ${label} tile`);
    return found;
  };
  // The ARCADE is built since step 11b, YOUR DESK since 11a, FILES since step 10c.
  assert.equal(tile('ARCADE')[1], '/m/arcade');
  assert.doesNotMatch(tile('ARCADE')[0], />DESKTOP</);
  assert.equal(tile('YOUR DESK')[1], '/m/desk');
  assert.doesNotMatch(tile('YOUR DESK')[0], />DESKTOP</);
  assert.equal(tile('FILES')[1], '/m/files');
  assert.doesNotMatch(tile('FILES')[0], />DESKTOP</);
  // READ and COMIC are built since step 10d. They start unticked in MODULOS, so their tiles wait folded under MORE: the
  // place each tile opens is checked instead.
  const { destination, placeHref } = require('./phone-render/lib/phone/destinations.js');
  assert.equal(placeHref(destination('read')), '/m/read');
  assert.equal(placeHref(destination('comic')), '/m/comic');
  // LEAGUEBOT is built since step 11c (it starts unticked too, so its tile waits under MORE).
  assert.equal(placeHref(destination('leaguebot')), '/m/leaguebot');
  // A place not built goes to its desktop page (BEATBOX: desktop only for now, Luke's Q12 default). Every tile HOME shows
  // a first visit is built since 11b, so the unbuilt example is one folded under MORE.
  assert.equal(placeHref(destination('beatbox')), '/beatbox');
  // YOUR DESK (11a): its own screen now, not the board's DESK window.
  assert.equal(placeHref(destination('desk')), '/m/desk');
  // Step 9a: USERS is built, so its tile opens the phone screen.
  assert.equal(tile('USERS')[1], '/m/users');
  assert.doesNotMatch(tile('USERS')[0], />DESKTOP</);
  assert.equal(tile('ACCOUNT')[1], '/m/account');
  assert.doesNotMatch(tile('ACCOUNT')[0], />DESKTOP</);
  allExplained(html, 'home');
});

test('ACCOUNT: signed out, Google and the email form; signed in, SIGN OUT and the desktop account page', () => {
  auth = { status: 'signed-out', user: null, googleSignInAvailable: true };
  let html = draw(el(PhoneAccount));
  assert.match(html, /SIGN IN WITH GOOGLE/);
  assert.match(html, /<form class="phone-form"/);
  // R1201-18: an errand on the desktop page is one visit (`?layout=desktop`), nothing saved: no switch.
  assert.match(html, /href="\/account\?layout=desktop"/, 'the lost-account way back opens the desktop /account for one visit');
  assert.doesNotMatch(html, /switch\?to=desktop/);
  allExplained(html, 'account signed out');
  auth = { status: 'signed-in', user: { id: 'u1', displayName: 'TEST ACCOUNT A', email: 'a@test' }, googleSignInAvailable: true };
  html = draw(el(PhoneAccount));
  assert.match(html, />SIGN OUT</);
  assert.match(html, /href="\/account\?layout=desktop"[^>]*>PROFILE AND SECURITY \(DESKTOP PAGE\)</,'profile and security: one visit');
  // Step 9b: YOUR PROFILE opens the phone profile (EDIT PROFILE is there); PRIVACY holds the desktop's own switches, as the
  // PRIVACY first look promises ("later in ACCOUNT, under PRIVACY").
  assert.match(html, /href="\/m\/profile\/u1"[^>]*>YOUR PROFILE</);
  const privacy = /<section[^>]*data-phone-account-privacy="true"[^>]*>([\s\S]*?)<\/section>/.exec(html);
  assert.ok(privacy !== null, 'a PRIVACY card');
  assert.match(privacy[1], />PRIVACY</);
  assert.match(privacy[1], /data-switches="yes"/, 'the desktop switches inside it');
  allExplained(html, 'account signed in');
  auth = { status: 'loading', user: null, googleSignInAvailable: true };
  assert.match(draw(el(PhoneAccount)), /CHECKING WHO YOU ARE/);
});

test('SETTINGS: one choice per theme, and LAYOUT: AUTOMATIC, PHONE VIEW, DESKTOP VIEW with their sentences', () => {
  const { THEMES } = require('./phone-render/lib/ui/theme-slot.js');
  const { LAYOUT_OPTIONS, LAYOUT_KEPT } = require('./phone-render/lib/phone/layout-options.js');
  const html = draw(el(PhoneSettings));
  const themeCard = /<section[^>]*aria-labelledby="phone-theme-title"[^>]*>([\s\S]*?)<\/section>/.exec(html);
  assert.ok(themeCard !== null, 'the THEME card');
  const themes = [...themeCard[1].matchAll(/<button[^>]*class="phone-choice"[^>]*aria-pressed=/g)].length;
  assert.equal(themes, Object.keys(THEMES).length);
  const row = /<section[^>]*data-layout-row="true"[^>]*>([\s\S]*?)<\/section>/.exec(html);
  assert.ok(row !== null, 'the LAYOUT row');
  assert.match(row[1], />LAYOUT</);
  assert.ok(row[1].includes(LAYOUT_KEPT), 'kept in this browser only');
  const keys = [...row[1].matchAll(/<a href="([^"]*)" class="phone-choice"[^>]*data-layout-choice="([a-z]+)"[^>]*>/g)].map((m) => `${m[2]} ${m[1]}`);
  assert.deepEqual(keys, [
    'auto /m/switch?to=auto&amp;next=%2Fm%2Fsettings',
    'phone /m/switch?to=phone&amp;next=%2Fm%2Fsettings',
    'desktop /m/switch?to=desktop&amp;next=%2Fforum',
  ]);
  for (const option of LAYOUT_OPTIONS) assert.ok(row[1].includes(`>${option.label}<`) && row[1].includes(option.words.replace(/"/g, '&quot;').replace(/'/g, '&#x27;')), option.label);
  // The server cannot see this browser's cookie: nothing is marked ON until the page is in the browser (the drive sees it).
  assert.doesNotMatch(row[1], /aria-current|- ON</);
  allExplained(html, 'settings');
});

test('SETTINGS (step 9b): NOTIFICATIONS, OUTSIDE PICTURES with its three choices, and the desktop-only settings named with the way there', () => {
  const { OUTSIDE_MODES } = require('./phone-render/lib/watch/outside-pictures.js');
  auth = { status: 'signed-out', user: null, googleSignInAvailable: true };
  assert.doesNotMatch(draw(el(PhoneSettings)), /data-phone-settings-notify|data-phone-notify-words/, 'signed out: no switches, so no card and no line about them');
  auth = { status: 'signed-in', user: { id: 'u1', displayName: 'TEST ACCOUNT A', email: 'a@test' }, googleSignInAvailable: true };
  const html = draw(el(PhoneSettings));
  assert.match(html, /data-phone-settings-notify="true"[^>]*>\s*<section data-notification-switches="yes">/, 'the desktop NOTIFICATIONS inside the phone card');
  // Q9, "Site's own web pings": the line says the switches decide both what reaches NOTIFICATIONS and what PING THIS PHONE
  // pops up (the switch itself waits for the browser, so a server render draws none of it).
  assert.match(html, /data-phone-notify-words="true"[^>]*>[^<]*reaches NOTIFICATIONS, and what PING THIS PHONE pops up/);
  assert.doesNotMatch(html, /nothing pings the phone itself/);
  const outside = /<section[^>]*data-phone-outside-pictures="([a-z]+)"[^>]*>([\s\S]*?)<\/section>/.exec(html);
  assert.ok(outside !== null, 'an OUTSIDE PICTURES card');
  assert.equal(outside[1], 'ask', 'covered until SHOW, as a browser that kept nothing');
  assert.match(outside[2], />OUTSIDE PICTURES</);
  const modes = [...outside[2].matchAll(/<button[^>]*aria-pressed="(true|false)"[^>]*data-outside-mode="([a-z]+)"/g)].map((m) => `${m[2]}:${m[1]}`);
  assert.deepEqual(modes, OUTSIDE_MODES.map((mode) => `${mode.value}:${mode.value === 'ask'}`));
  const desk = /<section[^>]*data-phone-desktop-settings="true"[^>]*>([\s\S]*?)<\/section>/.exec(html);
  assert.ok(desk !== null, 'an ON THE DESKTOP card');
  for (const word of ['CONSTITUTION', 'BACKGROUND', 'COMPANION', 'CURSOR', 'WINDOWS', 'EXPLAIN']) assert.match(desk[1], new RegExp(word));
  assert.match(desk[1], /href="\/forum\?layout=desktop"[^>]*>OPEN THE DESKTOP SITE</, 'the desktop for one visit, nothing saved');
  allExplained(html, 'settings 9b');
});

test('DESKTOP on the top line: saves DESKTOP VIEW, goes to the desktop page of this screen, says the way back', () => {
  const { desktopAddressFor } = require('./phone-render/lib/phone/destinations.js');
  for (const [where, next] of [['/m', '%2Fforum'], ['/m/account', '%2Faccount'], ['/m/media', '%2Fmedia'], ['/m/users', '%2Fusers'], ['/m/nowhere', '%2Fforum']]) {
    pathname = where;
    const html = draw(el(PhoneShell, null, null));
    const key = /<a href="([^"]*)" class="phone-top-desktop" data-desktop-key="true"[^>]*data-explain="([^"]*)"[^>]*>DESKTOP<\/a>/.exec(html);
    assert.ok(key !== null, `DESKTOP on ${where}`);
    assert.equal(key[1], `/m/switch?to=desktop&amp;next=${next}`, where);
    assert.match(key[2], /PHONE VIEW in the title bar, or LAYOUT in PREFERENCES/);
  }
  pathname = '/m';
  // At the press the address bar's search goes along where the desktop page reads the same words (MEDIA), and only those.
  assert.equal(desktopAddressFor('/m/media', '?q=moon&in=web&zzz=1'), '/media?q=moon&in=web');
  assert.equal(desktopAddressFor('/m/media', ''), '/media');
  // Step 8a: the phone's board carries its tags and sort to the desktop board; a post's screen goes to the board.
  assert.equal(desktopAddressFor('/m/forum', '?tags=lore&sort=new&zzz=1'), '/forum?tags=lore&sort=new');
  assert.equal(desktopAddressFor('/m/forum', ''), '/forum');
  assert.equal(desktopAddressFor('/m/settings', '?q=moon'), '/account');
  assert.equal(desktopAddressFor('/m/', ''), '/forum');
  // R1205-04: the same thing, not only its area. Every screen a forward lands on goes back with its part and the words its
  // desktop page reads; the phone's own screens go to the desktop window that shows the same thing.
  const same = [
    ['/m/read/books:OL1W-pg345', '?at=s1&h=h1&zzz=1', '/read/books:OL1W-pg345?at=s1&h=h1'],
    ['/m/read', '?file=ab12&for=books%3AOL1W', '/read?file=ab12&for=books%3AOL1W'],
    ['/m/media/book/books:OL1W', '?show=readable', '/media/book/books:OL1W?show=readable'],
    ['/m/profile/drive-b', '?zzz=1', '/profile/drive-b'],
    ['/m/docs/doc-abcd1234', '', '/docs/doc-abcd1234'],
    ['/m/docs', '?folder=shared', '/docs?folder=shared'],
    ['/m/lore/hexham-grid', '', '/lore/hexham-grid'],
    ['/m/lore', '', '/lore'],
    ['/m/comic/1/2', '?panel=p1', '/comic/1/2?panel=p1'],
    ['/m/comic/3', '', '/comic/3'],
    ['/m/comic', '?panel=p1', '/comic?panel=p1'],
    ['/m/projects', '', '/projects'],
    ['/m/projects/debaser', '', '/projects/debaser'],
    ['/m/concepts', '', '/concepts'],
    ['/m/notes', '', '/notes'],
    ['/m/links', '', '/links'],
    ['/m/recommendations', '?open=x', '/recommendations?open=x'],
    ['/m/discover', '?tag=space&music=1', '/discover?tag=space'],
    ['/m/files', '?kind=audio', '/files?kind=audio'],
    ['/m/stream', '?tab=live', '/stream?tab=live'],
    ['/m/comms', '?zzz=1', '/comms'],
    ['/m/users', '', '/users'],
    ['/m/account', '', '/account'],
    ['/m/thread/t-1', '', '/forum#thread-t-1'],
    ['/m/letters/mock-1', '', '/forum?letter=mock-1'],
    ['/m/room/r1', '', '/forum?watch=r1'],
    ['/m/room/abc&reports=1', '', '/forum?watch=abc%26reports%3D1'],
    ['/m/room/a%20b', '', '/forum?watch=a%20b'],
    ['/m/reports', '', '/forum?reports=1'],
    ['/m/music', '', '/forum?music=1'],
    ['/m/search', '', '/forum?search=1'],
    ['/m/media/x', '', '/media'],
    ['/m/comic/studio', '', '/comic'],
    ['/m/read/a/b', '', '/read'],
  ];
  for (const [where, search, desktop] of same) assert.equal(desktopAddressFor(where, search), desktop, `${where}${search}`);
  // And the key's own link (drawn before any press) carries the part.
  pathname = '/m/read/books:OL1W';
  const bookKey = /<a href="([^"]*)" class="phone-top-desktop"/.exec(draw(el(PhoneShell, null, null)));
  assert.equal(bookKey?.[1], '/m/switch?to=desktop&amp;next=%2Fread%2Fbooks%3AOL1W');
  pathname = '/m';
});

test('a screen has its title and the back key; the desktop-only card links to the desktop page', () => {
  const html = draw(el(PhoneScreen, { title: 'USERS' }, el(DesktopOnlyCard, { label: 'USERS', desktop: '/users' })));
  assert.match(html, /<h1 class="phone-title"[^>]*>USERS</);
  assert.match(html, /class="phone-back-key"/);
  assert.match(html, /href="\/users"[^>]*>OPEN THE DESKTOP USERS</, 'a plain link: the phone layout stays the saved choice');
  assert.doesNotMatch(html, /switch\?to=desktop/);
  allExplained(html, 'screen');
});

test('step 12, said honestly: the desktop-only card promises nothing; an address no place owns says NOTHING HERE and offers HOME', () => {
  const kept = draw(el(DesktopOnlyCard, { label: 'BROWSER', desktop: '/browser' }));
  assert.match(kept, />DESKTOP ONLY FOR NOW</);
  assert.match(kept, /BROWSER is made for a computer/);
  // The card's own words (the art slot's placeholder says "not drawn yet" about the picture, not the place).
  // (React puts a comment between {label} and the words after it, so the whole paragraph is read with its tags taken out.)
  const keptWords = (/class="phone-card-words"[^>]*>([\s\S]*?)<\/p>/.exec(kept)?.[1] ?? '').replace(/<[^>]*>/g, '');
  assert.match(keptWords, /made for a computer/);
  assert.doesNotMatch(keptWords, /being made|\byet\b/i, 'Luke kept these on the desktop (Q12, Q13): no promise');
  assert.match(kept, /href="\/browser"[^>]*>OPEN THE DESKTOP BROWSER</);
  allExplained(kept, 'kept card');
  const none = draw(el(DesktopOnlyCard, {}));
  assert.match(none, />NOTHING HERE</);
  assert.match(none, /no phone page at this address/);
  assert.doesNotMatch(none, /DESKTOP ONLY|THIS PAGE|being made/);
  assert.match(none, /href="\/m"[^>]*>GO HOME</);
  allExplained(none, 'nothing-here card');
  // Every place still without a phone screen is one Luke kept on the desktop: if a new one appears, its card's words
  // (a computer's place, no promise) must be true of it too.
  const { DESTINATIONS } = require('./phone-render/lib/phone/destinations.js');
  const unbuilt = DESTINATIONS.filter((place) => !place.built).map((place) => place.key).sort();
  // CARDBOT (SPEC-cardbot.md, "The phone gets /m/cardbot later"; 2026-12-06): until then its tile shows this card, which
  // holds for it (LIVE tracking needs Chrome or Edge on the computer the game runs on). It leaves this list with /m/cardbot.
  assert.deepEqual(unbuilt, ['animate', 'beatbox', 'browser', 'cardbot'], `unbuilt: ${unbuilt.join(', ')}`);
});

test('PHONE VIEW: hidden unless the screen is touch, words only, goes to the switch and on to HOME', () => {
  const html = draw(el(PhoneViewKey));
  // R1201-18: `phone-view` (AUTOMATIC on a browser that reports a phone, PHONE VIEW anywhere else; the switch decides).
  assert.match(html, /^<a href="\/m\/switch\?to=phone-view&amp;next=%2Fm"/);
  assert.match(html, /class="hidden [^"]*pointer-coarse:inline-flex/);
  assert.match(html, />\[ PHONE VIEW \]<\/a>$/);
  assert.doesNotMatch(html, /<svg|<img/);
  assert.match(html, /data-explain="[^"]{12,}"/);
});

/* --- the furniture switch ----------------------------------------------------------------------------- */
test('DesktopOnly: draws its children on desktop addresses, nothing under /m', () => {
  const inside = el('i', null, 'FURNITURE');
  for (const where of ['/forum', '/', '/media', '/mail', '/music']) {
    pathname = where;
    assert.equal(draw(el(DesktopOnly, null, inside)), '<i>FURNITURE</i>', where);
  }
  for (const where of ['/m', '/m/account', '/m/media/x']) {
    pathname = where;
    assert.equal(draw(el(DesktopOnly, null, inside)), '', where);
  }
  pathname = '/m';
});

console.log(`\ncheck-phone-render: all passed (${passed} tests)`);
