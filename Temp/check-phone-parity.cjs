/*
 * The phone layout keeps up with the desktop (SPEC-android-app.md, "How a desktop lane's change reaches the phone").
 * Run from the project root:
 *   npx tsc app/lib/phone/destinations.ts app/lib/phone/pins.ts app/lib/phone/layout-choice.ts app/lib/phone/paths.ts app/lib/phone/forward.ts --outDir Temp/phone-out --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop --strict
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
 *   5. the proxy's forward (step 3): a phone with no saved choice goes from a front door to HOME; computers, tablets and
 *      search bots do not; a saved choice wins both ways; no place's desktop address is forwarded unless its phone
 *      screen is built (the coordinator, 2026-12-01: forwarding /forum would lock a phone out of the board and all
 *      that opens over it); /account goes on only for a saved phone choice until Luke has tried Google sign-in on his
 *      phone; /media goes on only when every word of its query is one the phone's MEDIA honours (PHONE_QUERY); and
 *      proxy.ts's matcher lists exactly the forwarded addresses.
 */
const assert = require('node:assert/strict');
const { readdirSync, existsSync } = require('node:fs');
const path = require('node:path');

const OUT = path.join(__dirname, 'phone-out');
const { DESTINATIONS, destinationForPhonePath } = require(path.join(OUT, 'phone', 'destinations.js'));
const { MODULES } = require(path.join(OUT, 'ui', 'modules.js'));
const { MAX_PINS, DEFAULT_PINS, parsePins, withPin, withoutPin, withPinMoved } = require(path.join(OUT, 'phone', 'pins.js'));
const { safeNext, switchHref, parseLayoutChoice } = require(path.join(OUT, 'phone', 'layout-choice.js'));
const { phoneForward, PHONE_FORWARDS, NEEDS_SAVED_PHONE_CHOICE, PHONE_QUERY } = require(path.join(OUT, 'phone', 'forward.js'));
const { readFileSync } = require('node:fs');

let passed = 0;
const check = (name, fn) => {
  fn();
  passed += 1;
  console.log(`ok  ${name}`);
};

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
  history: 'later: MUSIC (step 5, HISTORY tab)',
  watch: 'later: ROOMS (step 6)',
  letter: 'later: SOCIAL (step 8, LETTERS)',
  'new-letter': 'later: SOCIAL (step 8, LETTERS)',
  preferences: 'settings',
  extension: 'desktop only (the BROWSER extension, step 12)',
  browser: 'later: PEOPLE (step 9, the character browser)',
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
    if (!where.startsWith('later') && !where.startsWith('desktop only')) {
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
check('DESKTOP VIEW and PHONE VIEW only send a person to this site', () => {
  assert.equal(parseLayoutChoice('phone'), 'phone');
  assert.equal(parseLayoutChoice('desktop'), 'desktop');
  assert.equal(parseLayoutChoice('tablet'), null);
  assert.equal(safeNext('/forum?music=1', 'desktop'), '/forum?music=1');
  // The tab / newline / backslash ones: the URL parser drops the first two and reads `\` as `/` (code review, 2026-12-01).
  for (const away of ['//evil.example', '/\\evil.example', '/\t/evil.example', '/\n/evil.example', '/\r/evil.example', '/x\\..\\\\evil.example', 'https://evil.example', 'evil', '', null, undefined]) {
    if (typeof away === 'string' && away.startsWith('/')) {
      const landed = new URL(safeNext(away, 'phone'), 'https://debaser.site/m/switch');
      assert.equal(landed.origin, 'https://debaser.site', `left the site for ${JSON.stringify(away)}`);
    }
    assert.ok(['/m', '/forum'].includes(safeNext(away, 'phone')), `stayed home for ${JSON.stringify(away)}`);
    assert.ok(['/m', '/forum'].includes(safeNext(away, 'desktop')), `stayed home for ${JSON.stringify(away)}`);
  }
  assert.match(switchHref('desktop', '/files'), /^\/m\/switch\?to=desktop&next=%2Ffiles$/);
});

// 5. The proxy's forward.
const ask = (pathname, over = {}) => phoneForward({ pathname, search: '', choice: null, mobile: true, bot: false, ...over });
check('a phone with no saved choice goes from the front door to HOME, query kept', () => {
  assert.equal(ask('/'), '/m');
  assert.equal(ask('/', { search: '?from=x' }), '/m?from=x');
});
check('computers, tablets and search bots keep the desktop', () => {
  assert.equal(ask('/', { mobile: false }), null);
  assert.equal(ask('/', { bot: true }), null);
});
check('a saved choice wins: DESKTOP VIEW stays desktop on a phone, PHONE VIEW goes on even from a computer', () => {
  assert.equal(ask('/', { choice: 'desktop' }), null);
  assert.equal(ask('/account', { choice: 'desktop' }), null);
  assert.equal(ask('/', { choice: 'phone', mobile: false }), '/m');
  assert.equal(ask('/account', { choice: 'phone', mobile: false, search: '?code=abc' }), '/m/account?code=abc');
});
check('only built places are forwarded: the board and everything over it stays reachable on a phone', () => {
  for (const pathname of ['/forum', '/forum/', '/users', '/media/', '/media/book/x', '/files', '/comms', '/lore', '/account/x', '/m', '/api/x', '/constructor', '/__proto__']) {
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
    if (from === '/') continue;
    const home = DESTINATIONS.find((place) => place.phone === to);
    assert.ok(home !== undefined && home.built, `${from} goes to ${to}, which is not a built phone screen`);
  }
});
check('/account (where Google sends a sign-in back) goes on only for a saved phone choice, for now', () => {
  assert.ok(NEEDS_SAVED_PHONE_CHOICE.has('/account'));
  assert.equal(ask('/account'), null);
  assert.equal(ask('/account', { search: '?code=abc' }), null);
  assert.equal(ask('/account', { choice: 'phone' }), '/m/account');
});
check('/media goes on only when the phone screen honours every word of its address (a shared link never loses what it pointed at)', () => {
  // The search's own words, which the phone's MEDIA reads as the desktop does.
  assert.equal(ask('/media'), '/m/media');
  assert.equal(ask('/media', { search: '?q=cats' }), '/m/media?q=cats');
  assert.equal(ask('/media', { search: '?q=x&in=youtube&type=video&from=a&from=b&vibe=calm&lang=en&live=1&sort=new&dir=asc' }), '/m/media?q=x&in=youtube&type=video&from=a&from=b&vibe=calm&lang=en&live=1&sort=new&dir=asc');
  // Words that open something the phone does not draw yet: the desktop page, whoever asks.
  for (const search of ['?watch=abc', '?q=x&watch=abc', '?art=1', '?home=youtube', '?list=recommended', '?list=discover', '?music=1', '?room=r1', '?join=r1', '?queues=1', '?desk=1', '?arcade=1', '?invite=i', '?challenge=u&game=g', '?history=1', '?letter=1', '?search=1', '?media=m1', '?new=1', '?prelive=1', '?reports=1', '?in=kino', '?q=x&in=KINO', '?layout=desktop', '?q=x&layout=desktop']) {
    assert.equal(ask('/media', { search }), null, search);
    assert.equal(ask('/media', { search, choice: 'phone' }), null, search + ' (saved phone choice)');
  }
  assert.deepEqual([...PHONE_QUERY['/media']].sort(), ['dir', 'from', 'in', 'lang', 'live', 'q', 'sort', 'type', 'vibe']);
});
check("proxy.ts's matcher lists exactly the forwarded addresses", () => {
  const source = readFileSync(path.join(__dirname, '..', 'proxy.ts'), 'utf8');
  const listed = /matcher:\s*\[([^\]]*)\]/.exec(source);
  assert.ok(listed !== null, 'proxy.ts has a matcher list');
  const addresses = [...listed[1].matchAll(/'([^']+)'/g)].map((m) => m[1]).sort();
  assert.deepEqual(addresses, Object.keys(PHONE_FORWARDS).sort());
});

assert.ok(existsSync(path.join(OUT, 'phone', 'paths.js')));
console.log(`\ncheck-phone-parity: ${passed} passed`);
