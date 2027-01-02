/*
 * The phone layout keeps up with the desktop (SPEC-android-app.md, "How a desktop lane's change reaches the phone").
 * Run from the project root:
 *   npx tsc app/lib/phone/destinations.ts app/lib/phone/pins.ts app/lib/phone/layout-choice.ts app/lib/phone/paths.ts app/lib/phone/forward.ts app/lib/phone/window-words.ts app/lib/phone/device-server.ts --outDir Temp/phone-out --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop --strict
 *   node Temp/check-phone-parity.cjs
 *
 * What it holds:
 *   1. every module on the desktop's top bar (MODULES, MODULOS itself excepted) has a phone address under /m, so a new
 *      desktop module turns up on the phone's HOME as a "desktop only for now" tile instead of going missing;
 *   2. every desktop window opened from an address (app/lib/<area>/<name>-window.ts) is listed below with where it lives
 *      on the phone. A NEW window file prints a WARN line and the check still passes: it tells the android lane, and it
 *      never stops a desktop lane's build;
 *   3. the thumb bar's pins: four at most, the starting four are MEDIA, STREAM, MY MUSIC, FORUM (default D6), a fifth
 *      lets the first go, a stored list that is not a list of places is thrown away;
 *   4. the DESKTOP VIEW / PHONE VIEW switch only ever sends a person to an address on this site;
 *   5. the proxy's forward (step 3; R1201-18, Luke 2026-12-01: "make the phone view on mobile devices default, they can
 *      still acess desktop view through browser settings"): the browser's own report decides (the Sec-CH-UA-Mobile hint
 *      first, then the user agent); AUTO (no cookie) sends a phone from a front door to its phone screen and leaves
 *      computers, tablets, bots and a phone with "Desktop site" ticked alone; PHONE and DESKTOP win both ways; an old
 *      saved `phone` is read as AUTO; PHONE VIEW saves AUTO on a phone and PHONE elsewhere; no place's desktop address is
 *      forwarded unless its phone screen is built (the coordinator, 2026-12-01: forwarding /forum would lock a phone out
 *      of the board and all that opens over it; since step 8a /forum goes on only as the plain board); /account goes on for every phone, with both of Google's return shapes;
 *      /media goes on only when every word of its query is one the phone's MEDIA honours (PHONE_QUERY); `layout=desktop`
 *      keeps one visit on the desktop; proxy.ts's matcher lists exactly the forwarded addresses and /m; and a computer on /m goes to
 *      the desktop page that shows the same thing (R1205-28 push 1, desktopForward);
 *   6. a desktop window opened from an address (R1201-18's last piece: a letter, REPORTS, YOUR DESK, the ARCADE and its
 *      invitations and challenges, a room, MY MUSIC, the QUEUES, SEARCH) goes to its own phone screen on a phone, from any
 *      forwarded address, carrying the window's own values only (any other word is dropped); a room not on yet, a private
 *      room's link and VANITY keep the desktop page; and a link preview's fetcher (WhatsApp's, Discord's, Slack's,
 *      Telegram's, Facebook's), read through the proxy's own deviceOf, is never forwarded, so it gets the desktop page
 *      with its title and picture (the coordinator, 2026-12-06).
 *
 * Every check runs, and every failing one is listed, before the check fails.
 */
const assert = require('node:assert/strict');
const { readdirSync, existsSync } = require('node:fs');
const path = require('node:path');

const OUT = path.join(__dirname, 'phone-out');
const { DESTINATIONS, destinationForPhonePath } = require(path.join(OUT, 'phone', 'destinations.js'));
const { MODULES } = require(path.join(OUT, 'ui', 'modules.js'));
const { MAX_PINS, DEFAULT_PINS, parsePins, withPin, withoutPin, withPinMoved } = require(path.join(OUT, 'phone', 'pins.js'));
const { safeNext, switchHref, parseLayoutChoice, layoutCookieValue, layoutChoiceFromCookies, parseLayoutSwitch, phoneViewChoice } = require(path.join(OUT, 'phone', 'layout-choice.js'));
const { phoneForward, PHONE_FORWARDS, PHONE_QUERY, browserSaysPhone, desktopOnce } = require(path.join(OUT, 'phone', 'forward.js'));
const { readFileSync } = require('node:fs');

let passed = 0;
const failed = [];
const check = (name, fn) => {
  try {
    fn();
  } catch (error) {
    failed.push(name);
    console.log(`FAIL  ${name}\n      ${String(error.message).split('\n')[0]}`);
    return;
  }
  passed += 1;
  console.log(`ok  ${name}`);
};
const needs = (name, value) => assert.equal(typeof value, 'function', `${name} is missing`);

// 1. Modules.
check('every top-bar module has a phone address under /m', () => {
  const missing = MODULES.filter((def) => def.href !== null && def.key !== 'modules' && !DESTINATIONS.some((place) => place.module === def.key));
  assert.deepEqual(missing.map((def) => def.key), [], 'modules with no phone destination');
  for (const place of DESTINATIONS) {
    assert.match(place.phone, /^\/m\/[a-z0-9-]+$/, `${place.key}: phone address`);
    assert.match(place.desktop, /^\//, `${place.key}: desktop address`);
    assert.equal(destinationForPhonePath(place.phone)?.key, place.key, `${place.key}: its address finds it`);
  }
  const addresses = DESTINATIONS.map((place) => place.phone);
  assert.equal(new Set(addresses).size, addresses.length, 'two places share a phone address');
});

// 2. Windows opened from an address. Each: the phone destination that carries it, or why none does yet.
const WINDOWS = {
  music: 'mymusic',
  queue: 'queue',
  desk: 'desk',
  arcade: 'arcade',
  history: 'mymusic',
  watch: 'screen: /m/room/[id]',
  letter: 'screen: /m/letters/[id]',
  // Step 9a: the profile draws its own NEW LETTER pop-up.
  'new-letter': 'screen: /m/profile/[userId]',
  preferences: 'settings',
  extension: 'desktop only (the BROWSER extension, step 12)',
  browser: 'later: PEOPLE (step 9, the character browser)',
  // R1201-41 (SPEC-downloads-playlists.md part 4): a download the site makes; not among SPEC-android-app.md's 43 features yet.
  downloads: 'later: not in the phone SPEC yet (DOWNLOADS, SPEC-downloads-playlists.md part 4)',
  // R1202-12 THE DOCK (SPEC-dock.md): the dock's FORUM window is the forum over any page; on the phone the forum is its
  // own screen, /m/forum (step 8a), and `?forum=1` stays a desktop word (not in PHONE_QUERY).
  forum: 'forum',
  // R1201-43 (SPEC-downloads-playlists.md part 3): IMPORT A PLAYLIST, from MY MUSIC's PLAYLISTS shelf; not among the 43.
  import: 'later: not in the phone SPEC yet (IMPORT, SPEC-downloads-playlists.md part 3)',
  // R1202-12 THE DOCK steps 5 and 6: the dock's MEDIA and ACCOUNT windows are, on the phone, the MEDIA screen (/m/media)
  // and the ACCOUNT screen (/m/account); `?mediawin=1` and `?accountwin=1` stay desktop words (not in PHONE_QUERY).
  media: 'web',
  account: 'account',
};
check('every desktop window opened from an address is accounted for on the phone', () => {
  const lib = path.resolve(__dirname, '..', 'app', 'lib');
  const found = [];
  for (const area of readdirSync(lib, { withFileTypes: true })) {
    if (!area.isDirectory()) continue;
    for (const file of readdirSync(path.join(lib, area.name))) {
      const match = /^(.+)-window\.ts$/.exec(file);
      if (match) found.push(match[1]);
    }
  }
  assert.ok(found.length >= 5, `found only ${found.length} window files: the folder moved?`);
  for (const name of found) {
    if (!(name in WINDOWS)) {
      console.log(`WARN  a new desktop window, "${name}" (app/lib/*/${name}-window.ts), has no phone place yet: android lane, add it to docs/phone.md and this list`);
      continue;
    }
    const where = WINDOWS[name];
    if (where.startsWith('screen: ')) {
      // A window that is its own phone screen rather than a place on HOME (a letter): the screen's page must exist.
      const page = path.resolve(__dirname, '..', 'app', ...where.slice('screen: '.length).split('/').filter(Boolean), 'page.tsx');
      assert.ok(existsSync(page), `${name}: its phone screen is missing (${where})`);
    } else if (!where.startsWith('later') && !where.startsWith('desktop only')) {
      assert.ok(DESTINATIONS.some((place) => place.key === where), `${name}: names a phone place that does not exist (${where})`);
    }
  }
  for (const name of Object.keys(WINDOWS)) {
    if (!found.includes(name)) console.log(`WARN  the window "${name}" is listed here but its file is gone: tidy this list`);
  }
});

// 3. Pins.
check('the thumb bar starts with MEDIA, STREAM, MY MUSIC, FORUM and holds four at most', () => {
  const labels = DEFAULT_PINS.map((key) => DESTINATIONS.find((place) => place.key === key)?.label);
  assert.deepEqual(labels, ['MEDIA', 'STREAM', 'MY MUSIC', 'FORUM']);
  assert.equal(MAX_PINS, 4);
  const five = withPin(DEFAULT_PINS, 'users');
  assert.deepEqual(five, ['cytube', 'mymusic', 'forum', 'users'], 'a fifth lets the first go');
  assert.deepEqual(withPin(DEFAULT_PINS, 'forum'), [...DEFAULT_PINS], 'pinning a pinned place changes nothing');
  assert.deepEqual(withoutPin(DEFAULT_PINS, 'web'), ['cytube', 'mymusic', 'forum']);
  assert.deepEqual(withPinMoved(DEFAULT_PINS, 'web', 1), ['cytube', 'web', 'mymusic', 'forum']);
  assert.deepEqual(withPinMoved(DEFAULT_PINS, 'web', -1), [...DEFAULT_PINS], 'the first cannot move further left');
  assert.equal(parsePins('nonsense'), null);
  assert.equal(parsePins(['web', 'not-a-place']) === null || !parsePins(['web', 'not-a-place']).includes('not-a-place'), true);
});

// 4. The switch.
check('the LAYOUT switch only ever sends a person to this site', () => {
  assert.equal(safeNext('/forum?music=1', 'desktop'), '/forum?music=1');
  // The tab / newline / backslash ones: the URL parser drops the first two and reads `\` as `/` (code review, 2026-12-01).
  for (const away of ['//evil.example', '/\\evil.example', '/\t/evil.example', '/\n/evil.example', '/\r/evil.example', '/x\\..\\\\evil.example', 'https://evil.example', 'evil', '', null, undefined]) {
    if (typeof away === 'string' && away.startsWith('/')) {
      const landed = new URL(safeNext(away, 'phone'), 'https://debaser.site/m/switch');
      assert.equal(landed.origin, 'https://debaser.site', `left the site for ${JSON.stringify(away)}`);
    }
    for (const choice of ['phone', 'desktop', 'auto']) assert.ok(['/m', '/forum', '/'].includes(safeNext(away, choice)), `stayed home for ${JSON.stringify(away)} (${choice})`);
  }
  assert.match(switchHref('desktop', '/files'), /^\/m\/switch\?to=desktop&next=%2Ffiles$/);
});

// 5. The proxy's forward (R1201-18 rows: the coordinator's table, 2026-12-01).
const ask = (pathname, over = {}) => phoneForward({ pathname, search: '', choice: 'auto', mobile: true, bot: false, ...over });
// What the proxy works out from a request (device-server.ts): the hint, else the user agent. Old code had no hint.
const said = (hint, userAgentSaysPhone) => (typeof browserSaysPhone === 'function' ? browserSaysPhone(hint, userAgentSaysPhone) : userAgentSaysPhone);
const DESKTOP_SITE = () => said('?0', false); // Chrome on a phone with "Desktop site" ticked: a desktop user agent and ?0
check('the browser reports what it is: the Sec-CH-UA-Mobile hint first, then the user agent, never the width', () => {
  needs('browserSaysPhone', browserSaysPhone);
  assert.equal(said('?1', false), true, 'Chrome on a phone says ?1 whatever its user agent');
  assert.equal(said('?0', true), false, '"Desktop site" ticked: ?0 wins over a phone user agent');
  assert.equal(said(' ?1 ', false), true);
  assert.equal(said(null, true), true, 'Firefox and Safari send no hint: their user agent decides');
  assert.equal(said(null, false), false);
  assert.equal(said('nonsense', true), true, 'an unreadable hint falls back to the user agent');
});
check('AUTO (no cookie): a phone goes from the front door to HOME, query kept; Desktop site, computers, tablets and bots keep the desktop', () => {
  assert.equal(ask('/'), '/m');
  assert.equal(ask('/', { search: '?from=x' }), '/m?from=x');
  assert.equal(ask('/', { mobile: said('?1', false) }), '/m', 'a phone sending ?1');
  assert.equal(ask('/', { mobile: DESKTOP_SITE() }), null, 'a phone with "Desktop site" ticked');
  assert.equal(ask('/account', { mobile: DESKTOP_SITE() }), null, 'a phone with "Desktop site" ticked, /account');
  assert.equal(ask('/', { mobile: false }), null, 'a computer or a tablet');
  assert.equal(ask('/', { bot: true }), null, 'a search bot');
});
check('the cookie: none = AUTO, phone-always = PHONE, desktop = DESKTOP, an old "phone" = AUTO', () => {
  assert.equal(parseLayoutChoice(null), 'auto');
  assert.equal(parseLayoutChoice(undefined), 'auto');
  assert.equal(parseLayoutChoice('phone-always'), 'phone');
  assert.equal(parseLayoutChoice('desktop'), 'desktop');
  assert.equal(parseLayoutChoice('phone'), 'auto', 'an old PHONE VIEW press is AUTO now');
  assert.equal(parseLayoutChoice('tablet'), 'auto');
  needs('layoutCookieValue', layoutCookieValue);
  assert.equal(layoutCookieValue('auto'), null);
  assert.equal(layoutCookieValue('phone'), 'phone-always');
  assert.equal(layoutCookieValue('desktop'), 'desktop');
  needs('layoutChoiceFromCookies', layoutChoiceFromCookies);
  assert.equal(layoutChoiceFromCookies('a=1; debaser-layout=phone-always; b=2'), 'phone');
  assert.equal(layoutChoiceFromCookies('debaser-layout=desktop'), 'desktop');
  assert.equal(layoutChoiceFromCookies('debaser-layout=phone'), 'auto');
  assert.equal(layoutChoiceFromCookies('xdebaser-layout=desktop'), 'auto');
  assert.equal(layoutChoiceFromCookies(''), 'auto');
});
check('nobody is stuck: an old saved "phone" with "Desktop site" ticked gets the desktop', () => {
  assert.equal(ask('/', { choice: parseLayoutChoice('phone'), mobile: DESKTOP_SITE() }), null);
  assert.equal(ask('/', { choice: parseLayoutChoice('phone') }), '/m', 'and a phone without the box still gets HOME');
});
check('a saved choice wins: DESKTOP stays desktop on a phone; PHONE goes on from a computer and with "Desktop site"', () => {
  for (const pathname of ['/', '/account', '/media']) assert.equal(ask(pathname, { choice: 'desktop' }), null, pathname);
  assert.equal(ask('/', { choice: 'phone', mobile: false }), '/m');
  assert.equal(ask('/', { choice: 'phone', mobile: DESKTOP_SITE() }), '/m');
  assert.equal(ask('/account', { choice: 'phone', mobile: false, search: '?code=abc' }), '/m/account?code=abc');
});
check('PHONE VIEW (desktop title bar) saves AUTO on a phone and PHONE elsewhere; the switch takes only its four words', () => {
  needs('phoneViewChoice', phoneViewChoice);
  assert.equal(phoneViewChoice(true), 'auto');
  assert.equal(phoneViewChoice(false), 'phone');
  needs('parseLayoutSwitch', parseLayoutSwitch);
  for (const word of ['auto', 'phone', 'desktop', 'phone-view']) assert.equal(parseLayoutSwitch(word), word);
  for (const word of ['phone-always', 'tablet', '', null, 'AUTO']) assert.equal(parseLayoutSwitch(word), null, String(word));
  assert.match(switchHref('auto', '/account?x=1'), /^\/m\/switch\?to=auto&next=%2Faccount%3Fx%3D1$/);
});
check('/account (where Google sends a sign-in back) goes on for every phone, both return shapes', () => {
  assert.equal(ask('/account'), '/m/account', 'a plain visit, and #access_token=... (the # never reaches the server; the browser keeps it on the 307)');
  assert.equal(ask('/account', { search: '?code=abc' }), '/m/account?code=abc', 'the ?code= shape, query kept');
  assert.equal(ask('/account', { search: '?error=access_denied&error_description=Nope' }), '/m/account?error=access_denied&error_description=Nope', 'a failed return, words kept for the screen');
  assert.equal(ask('/account', { mobile: false }), null, 'a computer');
});
check('/comms (step 8c) goes to /m/comms on a phone; a computer and DESKTOP keep the desktop console', () => {
  assert.equal(ask('/comms'), '/m/comms');
  assert.equal(ask('/comms', { mobile: false }), null);
  assert.equal(ask('/comms', { choice: 'desktop' }), null);
  assert.equal(ask('/comms', { search: '?layout=desktop' }), null);
  assert.equal(ask('/comms', { search: '?x=1' }), null, 'COMMS reads no words: any word but a window\'s stays on the desktop page');
});
check('/users and a profile (step 9a) go to /m/users and /m/profile/<id> on a phone, plain only; a computer, DESKTOP, a word and a deeper address stay', () => {
  assert.equal(ask('/users'), '/m/users');
  assert.equal(ask('/profile/drive-b'), '/m/profile/drive-b');
  assert.equal(ask('/profile/a%20b'), '/m/profile/a%20b', 'the id exactly as written');
  assert.equal(ask('/profile/$&'), '/m/profile/$&', 'an id that looks like a replacement pattern is carried as written');
  for (const [pathname, extra] of [['/users', { mobile: false }], ['/users', { choice: 'desktop' }], ['/users', { search: '?x=1' }], ['/users', { search: '?layout=desktop' }], ['/profile/drive-b', { mobile: false }], ['/profile/drive-b', { choice: 'desktop' }], ['/profile/drive-b', { search: '?x=1' }], ['/profile/drive-b', { search: '?tab=posts' }], ['/profile/drive-b', { search: '?layout=desktop' }]]) {
    assert.equal(ask(pathname, extra), null, `${pathname} ${JSON.stringify(extra)}`);
  }
  for (const pathname of ['/profile', '/profile/', '/profile/a/b', '/profile/.', '/profile/..', '/profile/:userId', '/users/x', '/users/']) {
    assert.equal(ask(pathname, { choice: 'phone' }), null, pathname);
  }
  assert.deepEqual([...PHONE_QUERY['/users']], []);
  assert.deepEqual([...PHONE_QUERY['/profile/:userId']], []);
});
check('DOCS, a document, the lore shelf and a lore page (step 10b) go to /m on a phone: DOCS with its folder only, the rest plain; deeper addresses stay', () => {
  assert.equal(ask('/docs'), '/m/docs');
  assert.equal(ask('/docs', { search: '?folder=lore' }), '/m/docs?folder=lore');
  assert.equal(ask('/docs/doc-1'), '/m/docs/doc-1');
  assert.equal(ask('/docs/a%20b'), '/m/docs/a%20b', 'the id exactly as written');
  assert.equal(ask('/lore'), '/m/lore');
  assert.equal(ask('/lore/the-moon'), '/m/lore/the-moon');
  assert.equal(ask('/lore/$&'), '/m/lore/$&', 'a slug that looks like a replacement pattern is carried as written');
  for (const [pathname, extra] of [['/docs', { search: '?x=1' }], ['/docs', { search: '?folder=x&x=1' }], ['/docs/doc-1', { search: '?x=1' }], ['/lore', { search: '?x=1' }], ['/lore/the-moon', { search: '?x=1' }], ['/lore/the-moon', { mobile: false }], ['/docs', { choice: 'desktop' }], ['/lore/the-moon', { search: '?layout=desktop' }]]) {
    assert.equal(ask(pathname, extra), null, `${pathname} ${JSON.stringify(extra)}`);
  }
  for (const pathname of ['/docs/', '/docs/a/b', '/docs/.', '/docs/..', '/docs/:id', '/lore/', '/lore/a/b', '/lore/..', '/lore/:slug']) {
    assert.equal(ask(pathname, { choice: 'phone' }), null, pathname);
  }
  assert.deepEqual([...PHONE_QUERY['/docs']], ['folder']);
  for (const rule of ['/docs/:id', '/lore', '/lore/:slug']) assert.deepEqual([...PHONE_QUERY[rule]], [], rule);
});
check('READ, a book, COMIC, a chapter and a chapter at a page (step 10d) go to /m on a phone with their own words; the studio, other shapes and deeper addresses stay', () => {
  assert.equal(ask('/read'), '/m/read');
  assert.equal(ask('/read', { search: '?file=ab12&for=OL1W' }), '/m/read?file=ab12&for=OL1W');
  assert.equal(ask('/read/books:OL85892W-pg345'), '/m/read/books:OL85892W-pg345', 'the ref exactly as written');
  assert.equal(ask('/read/books:OL1W', { search: '?at=epubcfi(/6/4!/4/2)&h=h1' }), '/m/read/books:OL1W?at=epubcfi(/6/4!/4/2)&h=h1');
  assert.equal(ask('/read/$&'), '/m/read/$&', 'a ref that looks like a replacement pattern is carried as written');
  assert.equal(ask('/comic'), '/m/comic');
  assert.equal(ask('/comic', { search: '?panel=p1' }), '/m/comic?panel=p1');
  assert.equal(ask('/comic/3'), '/m/comic/3');
  assert.equal(ask('/comic/3/12', { search: '?panel=p1' }), '/m/comic/3/12?panel=p1', 'both parts carried, in their places');
  for (const [pathname, extra] of [['/read', { search: '?x=1' }], ['/read/books:OL1W', { search: '?file=ab12' }], ['/read/books:OL1W', { mobile: false }], ['/comic', { search: '?x=1' }], ['/comic/3', { search: '?x=1' }], ['/comic/3/12', { mobile: false }], ['/comic/3/12', { search: '?layout=desktop' }], ['/read', { choice: 'desktop' }]]) {
    assert.equal(ask(pathname, extra), null, `${pathname} ${JSON.stringify(extra)}`);
  }
  for (const pathname of ['/comic/studio', '/comic/studio/x', '/comic/x', '/comic/3/x', '/comic/12345', '/comic/3/12/1', '/comic/', '/comic/3/', '/comic/:chapter', '/comic/3/:page', '/read/', '/read/a/b', '/read/..', '/read/:ref']) {
    assert.equal(ask(pathname, { choice: 'phone' }), null, pathname);
  }
  assert.deepEqual([...PHONE_QUERY['/read']], ['file', 'for']);
  assert.deepEqual([...PHONE_QUERY['/read/:ref']], ['at', 'h']);
  for (const rule of ['/comic', '/comic/:chapter', '/comic/:chapter/:page']) assert.deepEqual([...PHONE_QUERY[rule]], ['panel'], rule);
});
check('LEAGUEBOT (step 11c) goes to /m on a phone with the player looked at (id, server); another word, a computer and deeper addresses stay', () => {
  assert.equal(ask('/leaguebot'), '/m/leaguebot');
  assert.equal(ask('/leaguebot', { search: '?id=MOCK%20PLAYER%23EUW&server=EUW' }), '/m/leaguebot?id=MOCK%20PLAYER%23EUW&server=EUW', 'the player carried as written');
  for (const [pathname, extra] of [['/leaguebot', { search: '?x=1' }], ['/leaguebot', { search: '?id=A%23B&x=1' }], ['/leaguebot', { mobile: false }]]) {
    assert.equal(ask(pathname, extra), null, `${pathname} ${JSON.stringify(extra)}`);
  }
  for (const pathname of ['/leaguebot/', '/leaguebot/x']) assert.equal(ask(pathname, { choice: 'phone' }), null, pathname);
  assert.deepEqual([...PHONE_QUERY['/leaguebot']], ['id', 'server']);
});
check("a book's page (step 10d2) goes to /m/media/book/<ref> on a phone with ?at= and ?show=; MEDIA's other words, other shapes and deeper addresses stay", () => {
  assert.equal(ask('/media/book/books:OL85892W-pg345'), '/m/media/book/books:OL85892W-pg345', 'the ref exactly as written');
  assert.equal(ask('/media/book/edition:OL7247530M', { search: '?show=readable' }), '/m/media/book/edition:OL7247530M?show=readable');
  assert.equal(ask('/media/book/books:OL1W', { search: '?at=p12' }), '/m/media/book/books:OL1W?at=p12');
  assert.equal(ask('/media/book/audiobooks%3A271'), '/m/media/book/audiobooks%3A271', 'an encoded ref carried encoded');
  for (const [pathname, extra] of [['/media/book/books:OL1W', { search: '?x=1' }], ['/media/book/books:OL1W', { search: '?q=moon' }], ['/media/book/books:OL1W', { mobile: false }], ['/media/book/books:OL1W', { search: '?layout=desktop' }], ['/media/book/books:OL1W', { choice: 'desktop' }]]) {
    assert.equal(ask(pathname, extra), null, `${pathname} ${JSON.stringify(extra)}`);
  }
  for (const pathname of ['/media/book', '/media/book/', '/media/book/a/b', '/media/book/..', '/media/book/:ref', '/media/x', '/media/x/y']) {
    assert.equal(ask(pathname, { choice: 'phone' }), null, pathname);
  }
  assert.deepEqual([...PHONE_QUERY['/media/book/:ref']], ['at', 'show']);
});
check('layout=desktop keeps one visit on the desktop, saving nothing', () => {
  needs('desktopOnce', desktopOnce);
  assert.equal(desktopOnce('/account'), '/account?layout=desktop');
  assert.equal(desktopOnce('/media?q=cats'), '/media?q=cats&layout=desktop');
  for (const address of [desktopOnce('/account'), desktopOnce('/'), desktopOnce('/media?q=cats')]) {
    const at = address.indexOf('?');
    assert.equal(ask(address.slice(0, at), { search: address.slice(at) }), null, address);
  }
});
check('only built places are forwarded: the board and everything over it stays reachable on a phone', () => {
  for (const pathname of ['/forum/', '/forum/x', '/users/', '/media/', '/media/book/x/y', '/media/x', '/files/', '/files/x', '/comms/', '/comms/x', '/lore/a/b', '/account/x', '/m', '/api/x', '/constructor', '/__proto__']) {
    assert.equal(ask(pathname, { choice: 'phone' }), null, pathname);
  }
  for (const place of DESTINATIONS) {
    const pathname = place.desktop.split('?')[0];
    const search = place.desktop.includes('?') ? place.desktop.slice(place.desktop.indexOf('?')) : '';
    const sent = phoneForward({ pathname, search, choice: 'phone', mobile: true, bot: false });
    if (place.built) continue;
    // An unbuilt place's desktop address is never forwarded, unless another BUILT place lives at the same address.
    const sharedWithBuilt = DESTINATIONS.some((other) => other.built && other.desktop.split('?')[0] === pathname);
    if (!sharedWithBuilt) assert.equal(sent, null, `${place.key}: ${place.desktop} is forwarded but its phone screen is not built`);
  }
  for (const [from, to] of Object.entries(PHONE_FORWARDS)) {
    // The front door is HOME; a profile is a screen per person (/m/profile/<id>, its own check above), not a HOME tile.
    if (from === '/') continue;
    const home = DESTINATIONS.find((place) => place.phone === to);
    // (step 10a) A shelf reached from a built screen (PROJECTS' /m/projects/debaser, /m/concepts, /m/notes, /m/links) is
    // no HOME tile of its own: it counts when its own phone page is on disk, so the catch-all's card is never the landing.
    // (step 10b) A pattern's screen (a profile, a document, a lore page) is one folder `[<name>]` for every part.
    const ownPage = path.join(__dirname, '..', 'app', ...to.split('/').filter(Boolean).map((part) => (part.startsWith(':') ? `[${part.slice(1)}]` : part)), 'page.tsx');
    assert.ok((home !== undefined && home.built) || (home === undefined && existsSync(ownPage)), `${from} goes to ${to}, which is not a built phone screen`);
  }
});
check('/media goes on only when the phone screen honours every word of its address (a shared link never loses what it pointed at)', () => {
  // The search's own words, which the phone's MEDIA reads as the desktop does.
  assert.equal(ask('/media'), '/m/media');
  assert.equal(ask('/media', { search: '?q=cats' }), '/m/media?q=cats');
  assert.equal(ask('/media', { search: '?q=x&in=youtube&type=video&from=a&from=b&vibe=calm&lang=en&live=1&sort=new&dir=asc' }), '/m/media?q=x&in=youtube&type=video&from=a&from=b&vibe=calm&lang=en&live=1&sort=new&dir=asc');
  // YOUR YOUTUBE's own view (step 4b): the phone draws it, so it goes on; any other `home` stays on the desktop.
  assert.equal(ask('/media', { search: '?home=youtube' }), '/m/media?home=youtube');
  assert.equal(ask('/media', { search: '?home=YouTube' }), '/m/media?home=YouTube');
  // Words that open something the phone does not draw yet: the desktop page, whoever asks.
  for (const search of ['?watch=new&media=m1', '?art=1', '?home=other', '?home=', '?list=recommended', '?list=discover', '?music=vanity', '?room=r1', '?join=', '?history=1', '?media=m1', '?new=1', '?prelive=1', '?in=kino', '?q=x&in=KINO', '?layout=desktop', '?q=x&layout=desktop', '?letter=l1&layout=desktop']) {
    assert.equal(ask('/media', { search }), null, search);
    assert.equal(ask('/media', { search, choice: 'phone' }), null, search + ' (saved phone choice)');
  }
  assert.deepEqual([...PHONE_QUERY['/media']].sort(), ['dir', 'from', 'home', 'in', 'lang', 'live', 'q', 'sort', 'type', 'vibe']);
});
check('/stream goes on only plain or on its ROOMS tab (step 6); every other tab and a window the phone lacks stays on the desktop', () => {
  assert.equal(ask('/stream'), '/m/stream');
  assert.equal(ask('/stream', { search: '?tab=live' }), '/m/stream?tab=live');
  for (const search of ['?tab=canvases', '?tab=about', '?tab=', '?join=', '?room=r1', '?music=vanity', '?layout=desktop']) {
    assert.equal(ask('/stream', { search }), null, search);
    assert.equal(ask('/stream', { search, choice: 'phone' }), null, search + ' (saved phone choice)');
  }
  assert.equal(ask('/stream', { choice: 'desktop' }), null, 'a saved desktop choice keeps the desktop STREAM page');
  assert.deepEqual([...PHONE_QUERY['/stream']], ['tab']);
});
check('/forum goes on as the board (its four tabs, tags, all six sorts; steps 8a and 14b); a window the phone lacks, an unknown tab or sort and ?layout=desktop stay on the desktop', () => {
  assert.equal(ask('/forum'), '/m/forum', 'a shared /forum#thread-x too: the # never reaches the server and the browser keeps it on the 307');
  assert.equal(ask('/forum', { search: '?tags=lore,art&match=all' }), '/m/forum?tags=lore,art&match=all');
  assert.equal(ask('/forum', { search: '?sort=top&t=month' }), '/m/forum?sort=top&t=month');
  assert.equal(ask('/forum', { search: '?view=feed&sort=new' }), '/m/forum?view=feed&sort=new');
  // Step 14b: GALLERY, STREAMS and ACTIVITY, and MOST REPLIES, TITLE and BY TAG, are on the phone's board.
  for (const search of ['?view=gallery', '?view=streams', '?view=activity', '?sort=replies', '?sort=title', '?sort=tags', '?view=gallery&tags=lore&sort=replies', '?view=activity&sort=top&t=week']) {
    assert.equal(ask('/forum', { search }), `/m/forum${search}`, search);
  }
  for (const search of ['?music=vanity', '?history=1', '?watch=new&media=m1', '?join=', '?view=wall', '?view=', '?sort=random', '?view=gallery&x=1', '?tags=lore&x=1', '?layout=desktop', '?invite=i&layout=desktop']) {
    assert.equal(ask('/forum', { search }), null, search);
    assert.equal(ask('/forum', { search, choice: 'phone' }), null, search + ' (saved phone choice)');
  }
  assert.equal(ask('/forum', { choice: 'desktop' }), null, 'a saved desktop choice keeps the desktop board');
  assert.equal(ask('/forum', { mobile: false }), null, 'a computer keeps the desktop board');
  assert.deepEqual([...PHONE_QUERY['/forum']].sort(), ['match', 'sort', 't', 'tags', 'view']);
});
// 6. A window opened from an address goes to its own phone screen (R1201-18's last piece; the coordinator, 2026-12-06).
check('a window opened from an address goes to its own phone screen, from any forwarded address (letter, REPORTS, YOUR DESK, the ARCADE, a room, MY MUSIC, the QUEUES, SEARCH)', () => {
  const windows = [
    ['?letter=l1', '/m/letters/l1'],
    ['?letter=abc-123', '/m/letters/abc-123'],
    ['?reports=1', '/m/reports'],
    ['?desk=1', '/m/desk'],
    ['?arcade=1', '/m/arcade'],
    ['?invite=i1', '/m/arcade?invite=i1'],
    ['?challenge=u1&game=paddle-duel', '/m/arcade?challenge=u1&game=paddle-duel'],
    ['?challenge=u1', '/m/arcade?challenge=u1&game=tic-tac-toe'],
    ['?watch=r1', '/m/room/r1'],
    ['?watch=a%20b', '/m/room/a%20b'],
    // A room's own link (2027-01-02), whatever other window word stands beside it: the room is never lost to the other.
    ['?join=s1', '/m/room/join?join=s1'],
    ['?watch=r1&join=s1', '/m/room/join?join=s1'],
    ['?join=s1&letter=l1', '/m/room/join?join=s1'],
    ['?invite=i1&join=s1&utm_source=x', '/m/room/join?join=s1'],
    ['?join=a%26b', '/m/room/join?join=a%26b'],
    ['?music=1', '/m/music?tab=mine'],
    ['?music=mine', '/m/music?tab=mine'],
    ['?queues=1', '/m/music?tab=queue'],
    ['?queues=radio', '/m/music?tab=radio'],
    ['?queues=playlists', '/m/music?tab=lists'],
    ['?search=1', '/m/search'],
    ['?search=moon%20river', '/m/search?q=moon%20river'],
    ['?search=%20', '/m/search'],
  ];
  for (const pathname of ['/', '/forum', '/media', '/stream', '/comms', '/profile/drive-b', '/lore/the-moon', '/leaguebot']) {
    for (const [search, phone] of windows) {
      assert.equal(ask(pathname, { search }), phone, `${pathname}${search}`);
      assert.equal(ask(pathname, { search, choice: 'phone', mobile: false }), phone, `${pathname}${search} (saved phone choice, a computer)`);
      assert.equal(ask(pathname, { search, mobile: false }), null, `${pathname}${search}: a computer keeps the window over the page`);
      assert.equal(ask(pathname, { search, choice: 'desktop' }), null, `${pathname}${search}: a saved desktop choice`);
      assert.equal(ask(pathname, { search, bot: true }), null, `${pathname}${search}: a crawler`);
      assert.equal(ask(pathname, { search: `${search}&layout=desktop` }), null, `${pathname}${search}: one visit on the desktop`);
    }
  }
  // A room not on yet and VANITY are not on the phone: the page's own rule decides (/forum keeps
  // the desktop board, as before).
  for (const search of ['?watch=new&media=m1', '?music=vanity']) assert.equal(ask('/forum', { search }), null, search);
  // ...and with another window word beside them (code review, 2026-12-06): the room is never lost to the other window.
  for (const search of ['?watch=new&media=m1&music=1']) assert.equal(ask('/forum', { search }), null, search);
  // Already on the phone, or not a page: left alone.
  assert.equal(ask('/m/forum', { search: '?letter=l1', choice: 'phone' }), null, '/m/forum?letter=l1');
  assert.equal(ask('/api/x', { search: '?letter=l1', choice: 'phone' }), null, '/api/x?letter=l1');
});
check('a forwarded window keeps only its own values: every other word is dropped', () => {
  assert.equal(ask('/forum', { search: '?letter=abc&utm_source=whatsapp' }), '/m/letters/abc', 'a junk word after a letter');
  assert.equal(ask('/forum', { search: '?utm_source=x&invite=i1&fbclid=y' }), '/m/arcade?invite=i1', 'junk around an invitation');
  assert.equal(ask('/profile/drive-b', { search: '?challenge=u1&game=paddle-duel&ref=z' }), '/m/arcade?challenge=u1&game=paddle-duel', 'a challenge keeps its two words');
  assert.equal(ask('/forum', { search: '?watch=r1&tab=x&view=gallery' }), '/m/room/r1', "the board's own words go too: the room screen reads none");
  assert.equal(ask('/media', { search: '?q=cats&search=moon' }), '/m/search?q=moon', "SEARCH's words, not MEDIA's");
  assert.equal(ask('/forum', { search: '?queues=radio&music=vanity' }), '/m/music?tab=radio', 'VANITY is not on the phone; the QUEUES are');
});
check("a link preview's fetcher (WhatsApp, Discord, Slack, Telegram, Facebook) is never forwarded: it gets the desktop page with its title and picture", () => {
  const { deviceOf } = require(path.join(OUT, 'phone', 'device-server.js'));
  needs('deviceOf', deviceOf);
  const request = (userAgent, hint) => ({ headers: new Headers(hint === undefined ? { 'user-agent': userAgent } : { 'user-agent': userAgent, 'sec-ch-ua-mobile': hint }) });
  const asks = (userAgent, pathname, search, hint) => phoneForward({ pathname, search, choice: 'auto', ...deviceOf(request(userAgent, hint)) });
  // The proof the path is real: a phone's own browser, read the same way, is forwarded.
  const PHONE = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36';
  assert.equal(asks(PHONE, '/forum', '?invite=i1'), '/m/arcade?invite=i1', "a phone's browser opening a shared invitation");
  assert.equal(asks(PHONE, '/', ''), '/m');
  const fetchers = [
    'WhatsApp/2.23.20.0 A',
    'WhatsApp/2.23.20.0 i',
    'Mozilla/5.0 (compatible; Discordbot/2.0; +https://discordapp.com)',
    'Slackbot-LinkExpanding 1.0 (+https://api.slack.com/robots)',
    'Slack-ImgProxy (+https://api.slack.com/robots)',
    'TelegramBot (like TwitterBot)',
    'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)',
    'facebookcatalog/1.0',
  ];
  const shared = [['/forum', '?invite=i1'], ['/forum', '?letter=l1'], ['/forum', '?watch=r1'], ['/profile/drive-b', '?challenge=u1&game=paddle-duel'], ['/forum', ''], ['/', ''], ['/profile/drive-b', ''], ['/lore/the-moon', '']];
  for (const userAgent of fetchers) {
    for (const [pathname, search] of shared) {
      assert.equal(asks(userAgent, pathname, search), null, `${userAgent.split(' ')[0]} on ${pathname}${search}`);
      // A fetcher that sent the phone hint too (none does today): still a crawler first.
      if (deviceOf(request(userAgent)).bot) assert.equal(asks(userAgent, pathname, search, '?1'), null, `${userAgent.split(' ')[0]} on ${pathname}${search} with ?1`);
    }
  }
});
check("proxy.ts's matcher lists exactly the forwarded addresses, and the phone's own (/m, for a computer: R1205-28)", () => {
  const source = readFileSync(path.join(__dirname, '..', 'proxy.ts'), 'utf8');
  const listed = /matcher:\s*\[([^\]]*)\]/.exec(source);
  assert.ok(listed !== null, 'proxy.ts has a matcher list');
  const addresses = [...listed[1].matchAll(/'([^']+)'/g)].map((m) => m[1]).sort();
  assert.deepEqual(addresses, [...Object.keys(PHONE_FORWARDS), '/m', '/m/:path*'].sort());
});

// R1205-04: the way back. Every forwarded address, once on its phone screen, has a DESKTOP key that opens that same
// address again (desktopRuleFor reverses PHONE_FORWARDS and PHONE_PATTERNS with the same parts).
check('every forward comes back: the phone screen it lands on goes to the same desktop address', () => {
  const { desktopRuleFor } = require(path.join(OUT, 'phone', 'forward.js'));
  needs('desktopRuleFor', desktopRuleFor);
  const sample = { ':userId': 'drive-b', ':id': 'doc-abcd1234', ':slug': 'hexham-grid', ':ref': 'books:OL1W-pg345', ':chapter': '2', ':page': '14' };
  for (const rule of Object.keys(PHONE_FORWARDS)) {
    if (rule === '/') continue;
    const address = rule.replace(/:[A-Za-z]+/g, (part) => sample[part]);
    const phone = phoneForward({ pathname: address, search: '', choice: 'phone', mobile: true, bot: false });
    assert.ok(phone !== null && phone.startsWith('/m/'), `${address} is forwarded`);
    const back = desktopRuleFor(phone);
    assert.ok(back !== null, `${phone} has a way back`);
    assert.equal(back.address, address, `${phone} goes back to ${address}`);
    assert.equal(back.rule, rule, `${phone}: by its own rule`);
  }
  // Not a forward's screen: no rule back (the area or PHONE_OWN answers instead).
  for (const phone of ['/m/comic/studio', '/m/read/a/b', '/m/media/x', '/m/thread/t1', '/m/settings', '/m', '/m/profile/a/b']) {
    assert.equal(desktopRuleFor(phone), null, phone);
  }
});

check('a computer asking for a phone address goes to the desktop page that shows the same thing (R1205-28 push 1); a phone, a saved PHONE and anything off /m stay', () => {
  const { desktopForward } = require(path.join(OUT, 'phone', 'destinations.js'));
  const computer = (pathname, search = '', over = {}) => desktopForward({ pathname, search, choice: 'auto', mobile: false, bot: false, ...over });
  assert.equal(computer('/m'), '/forum');
  assert.equal(computer('/m/'), '/forum');
  assert.equal(computer('/m/forum', '?view=gallery&sort=replies'), '/forum?view=gallery&sort=replies');
  assert.equal(computer('/m/thread/t1'), '/forum#thread-t1');
  assert.equal(computer('/m/read/books:OL1W'), '/read/books:OL1W');
  assert.equal(computer('/m/nowhere-at-all'), '/forum');
  // A crawler keeps the desktop pages, phone or not; a saved DESKTOP on a computer goes too.
  assert.equal(computer('/m/forum', '', { mobile: true, bot: true }), '/forum');
  assert.equal(computer('/m/forum', '', { choice: 'desktop' }), '/forum');
  // Stays: a phone (with AUTO, or having saved DESKTOP and opened /m itself), a saved PHONE on a computer.
  assert.equal(computer('/m/forum', '', { mobile: true }), null);
  assert.equal(computer('/m/forum', '', { mobile: true, choice: 'desktop' }), null);
  assert.equal(computer('/m/forum', '', { choice: 'phone' }), null);
  // A phone whose hint and user agent disagree (Chrome re-asks a forwarded request with ?0; mobile false, phoneSign true)
  // stays: only a request with no sign of a phone at all is moved.
  assert.equal(computer('/m/forum', '', { phoneSign: true }), null);
  assert.equal(computer('/m/forum', '', { phoneSign: false }), '/forum');
  assert.equal(computer('/m/forum', '', { phoneSign: true, bot: true }), '/forum');
  // Every handler under /m that is not a screen (app/m/<name>/route.ts) is reached as is: the LAYOUT switch must save a
  // computer's PHONE / DESKTOP / AUTOMATIC before it sends it on.
  const { PHONE_ROUTES } = require(path.join(OUT, 'phone', 'destinations.js'));
  const routeDirs = readdirSync(path.join(__dirname, '..', 'app', 'm'), { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && existsSync(path.join(__dirname, '..', 'app', 'm', entry.name, 'route.ts')))
    .map((entry) => `/m/${entry.name}`)
    .sort();
  assert.deepEqual([...PHONE_ROUTES].sort(), routeDirs);
  for (const route of routeDirs) assert.equal(computer(route, '?to=phone-view&next=%2Fm'), null, route);
  // Off /m: never (and never a loop: no desktop address it sends to starts with /m).
  for (const off of ['/forum', '/media', '/mx', '/music', '/']) assert.equal(computer(off), null, off);
  for (const phone of ['/m', '/m/forum', '/m/thread/t1', '/m/settings', '/m/read/books:OL1W', '/m/profile/a']) {
    const to = computer(phone);
    assert.ok(to !== null && to !== '/m' && !to.startsWith('/m/'), `${phone} -> ${to}`);
    assert.equal(phoneForward({ pathname: new URL(to, 'https://x.test').pathname, search: '', choice: 'auto', mobile: false, bot: false }), null, `${phone}: no forward back for a computer`);
  }
  // The proxy asks about /m at all.
  const proxySource = readFileSync(path.join(__dirname, '..', 'proxy.ts'), 'utf8');
  assert.match(proxySource, /'\/m', '\/m\/:path\*'/);
  assert.match(proxySource, /layoutForward\(ask\) \?\? desktopForward\(ask\)/);
});

assert.ok(existsSync(path.join(OUT, 'phone', 'paths.js')));
if (failed.length > 0) {
  console.log(`\ncheck-phone-parity: ${failed.length} FAILED, ${passed} passed`);
  process.exit(1);
}
console.log(`\ncheck-phone-parity: ${passed} passed`);
