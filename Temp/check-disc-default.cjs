/*
 * THE DISC is what a phone gets by default (docs/disc.md, "The default"), run from the root:
 *   npx tsc proxy.ts app/m/switch/route.ts app/lib/phone/layout-options.ts --rootDir . --outDir Temp/disc-default --module commonjs --target es2020 --moduleResolution node --jsx react-jsx --skipLibCheck --esModuleInterop --strict
 *   node Temp/check-disc-default.cjs
 *
 * The whole table, asked of the real `proxy.ts` and the real LAYOUT switch: every desktop address that is forwarded and every
 * window opened from an address, asked as a phone, lands on the record's own screen for that very thing in ONE step, with its
 * parts and words, and comes back to the address it came from; a computer, a tablet, "Desktop site", DESKTOP VIEW and every
 * crawler get what they got before; OLDER PHONE VIEW gets /m; every screen of /m has its own on the record, drawn from the same
 * parts; what the record lacks opens at /m; and AUTOMATIC_OPENS = 'm' puts it all back.
 */
const assert = require('node:assert/strict');
const { existsSync, readdirSync, readFileSync } = require('node:fs');
const path = require('node:path');
const { NextRequest } = require('next/server');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(__dirname, 'disc-default');
const { proxy } = require(path.join(OUT, 'proxy.js'));
const { GET } = require(path.join(OUT, 'app/m/switch/route.js'));
const { PHONE_FORWARDS, PHONE_QUERY, layoutForward, phoneForward } = require(path.join(OUT, 'app/lib/phone/forward.js'));
const { desktopAddressFor } = require(path.join(OUT, 'app/lib/phone/destinations.js'));
const { AUTOMATIC_OPENS } = require(path.join(OUT, 'app/lib/phone/layout-choice.js'));
const { layoutOptions } = require(path.join(OUT, 'app/lib/phone/layout-options.js'));
const { DISC_SCREENS, discAddress, discHas, offDisc } = require(path.join(OUT, 'app/lib/disc/address.js'));

let passed = 0;
const failed = [];
function check(name, run) {
  try {
    run();
    passed += 1;
    console.log(`ok    ${name}`);
  } catch (error) {
    failed.push(name);
    console.log(`FAIL  ${name}\n      ${String(error.message).split('\n').slice(0, 12).join('\n      ')}`);
  }
}

const PHONE = { 'user-agent': 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36', 'sec-ch-ua-mobile': '?1' };
const IPHONE = { 'user-agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1' };
const APP = { 'user-agent': 'Mozilla/5.0 (Linux; Android 14; Pixel 8 Build/AP2A.240805.005; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.6778.135 Mobile Safari/537.36' };
const COMPUTER = { 'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36', 'sec-ch-ua-mobile': '?0' };
const TABLET = { 'user-agent': 'Mozilla/5.0 (Linux; Android 14; SM-X710) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36', 'sec-ch-ua-mobile': '?0' };
const DESKTOP_SITE = { 'user-agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36', 'sec-ch-ua-mobile': '?0' };
const BOTS = {
  'Google as a phone': 'Mozilla/5.0 (Linux; Android 6.0.1; Nexus 5X Build/MMB29P) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
  WhatsApp: 'WhatsApp/2.23.20.0 A',
  Discord: 'Mozilla/5.0 (compatible; Discordbot/2.0; +https://discordapp.com)',
};

/** Where the real proxy sends this request, as a path on this site, or null when it leaves it alone. */
function sent(address, headers, cookie) {
  const response = proxy(new NextRequest(`http://localhost:3000${address}`, { headers: cookie === undefined ? headers : { ...headers, cookie: `debaser-layout=${cookie}` } }));
  const location = response.headers.get('location');
  if (location === null) return null;
  assert.equal(response.status, 307, address);
  assert.match(response.headers.get('cache-control') ?? '', /no-store/, address);
  const to = new URL(location, 'http://localhost:3000');
  return to.pathname + to.search;
}

// ------------------------------------------------------------------------------------------------ the table
const PARTS = { ':userId': 'drive-b', ':id': 'doc-abcd1234', ':slug': 'hexham-grid', ':ref': 'books:OL1W-pg345', ':chapter': '2', ':page': '14' };
const WORDS = {
  '/': '?from=x', '/account': '?code=abc', '/media': '?q=moon&in=youtube&type=video', '/stream': '?tab=live', '/forum': '?view=gallery&tags=lore&sort=replies',
  '/recommendations': '?open=r1', '/docs': '?folder=lore', '/discover': '?tag=space&view=list', '/files': '?kind=video&cat=film&tag=moon', '/read': '?file=ab12&for=OL1W',
  '/read/:ref': '?at=p12&h=h1', '/comic': '?panel=p1', '/comic/:chapter': '?panel=p1', '/comic/:chapter/:page': '?panel=p1', '/media/book/:ref': '?show=readable', '/leaguebot': '?id=A%23EUW&server=EUW',
};
/** [desktop address, the older phone screen, its way back where that is not the address itself] */
const TABLE = Object.entries(PHONE_FORWARDS).flatMap(([rule, phone]) => {
  const fill = (text) => text.replace(/:[A-Za-z]+/g, (part) => PARTS[part]);
  const back = rule === '/' ? '/forum' : undefined;
  const rows = [[fill(rule), fill(phone), back]];
  if (WORDS[rule] !== undefined) rows.push([`${fill(rule)}${WORDS[rule]}`, `${fill(phone)}${WORDS[rule]}`, rule === '/' ? '/forum' : rule === '/account' ? '/account?' : undefined]);
  return rows;
});
/** A window over a page (the board here; check-phone-parity holds that any forwarded page does the same). */
const WINDOWS = [
  ['/forum?letter=l1', '/m/letters/l1', '/forum?letter=l1'],
  ['/forum?reports=1', '/m/reports', '/forum?reports=1'],
  ['/forum?desk=1', '/m/desk', '/forum?desk=1'],
  ['/forum?arcade=1', '/m/arcade', '/forum?arcade=1'],
  ['/forum?invite=i1', '/m/arcade?invite=i1', '/forum?arcade=1'],
  ['/forum?challenge=u1&game=paddle-duel', '/m/arcade?challenge=u1&game=paddle-duel', '/forum?arcade=1'],
  ['/forum?watch=r1', '/m/room/r1', '/forum?watch=r1'],
  ['/forum?watch=a%20b', '/m/room/a%20b', '/forum?watch=a%20b'],
  ['/forum?join=s1', '/m/room/join?join=s1', '/forum?join=s1'],
  ['/forum?watch=r1&join=s1', '/m/room/join?join=s1', '/forum?join=s1'],
  ['/stream?join=r1', '/m/room/join?join=r1', '/forum?join=r1'],
  ['/forum?music=1', '/m/music?tab=mine', '/forum?music=1'],
  ['/forum?queues=1', '/m/music?tab=queue', '/forum?music=1'],
  ['/forum?search=1', '/m/search', '/forum?search=1'],
  ['/forum?search=moon%20river', '/m/search?q=moon%20river', '/forum?search=1'],
  ['/profile/drive-b?letter=l1&utm_source=x', '/m/letters/l1', '/forum?letter=l1'],
];
/** What no phone screen honours: the desktop page, for a phone too, as before. */
const STAYS = ['/forum?music=vanity', '/forum?watch=new&media=m1', '/stream?join=', '/media?in=kino', '/media?list=recommended', '/comic/studio', '/account?layout=desktop', '/forum?letter=l1&layout=desktop', '/cardbot', '/beatbox', '/animate', '/browser', '/admin/ops'];
const ALL = [...TABLE, ...WINDOWS];
const record = (phone) => phone.replace(/^\/m(?=\/|\?|$)/, '/m/disc');

check('AUTOMATIC opens the record', () => assert.equal(AUTOMATIC_OPENS, 'disc'));

check(`a phone: all ${ALL.length} addresses (${Object.keys(PHONE_FORWARDS).length} forwards, each plain and with its words, and the windows) land on the record with their parts and words`, () => {
  for (const headers of [PHONE, IPHONE, APP]) for (const [address, phone] of ALL) assert.equal(sent(address, headers), record(phone), address);
  for (const rule of Object.keys(PHONE_QUERY)) assert.ok(PHONE_QUERY[rule].size === 0 || WORDS[rule] !== undefined, `${rule} takes words: give the table some`);
});

check('...on a screen the record has, never an empty one', () => {
  for (const [address, phone] of ALL) {
    const on = record(phone).split('?')[0].slice('/m/disc'.length);
    assert.ok(discHas(on), `${address} lands on ${on}`);
  }
});

check('no loop and no second step: what an address is sent to is never sent on, whoever asks (Chrome asks again with ?0)', () => {
  const phones = ALL.flatMap(([, phone]) => [phone, record(phone)]);
  for (const [headers, cookie] of [[PHONE], [IPHONE], [APP], [COMPUTER], [TABLET], [DESKTOP_SITE], [PHONE, 'phone-always'], [PHONE, 'desktop'], [COMPUTER, 'phone-always'], [{ 'user-agent': BOTS.Discord }]]) {
    for (const address of [...ALL.map(([from]) => from), ...STAYS, ...phones, '/m/queue', '/m/browser']) {
      const to = sent(address, headers, cookie);
      if (to === null) continue;
      assert.equal(sent(to, headers, cookie), null, `${address} -> ${to} -> ${sent(to, headers, cookie)}`);
      if (headers === PHONE) assert.equal(sent(to, { ...PHONE, 'sec-ch-ua-mobile': '?0' }, cookie), null, `${to}, asked again with ?0`);
    }
  }
});

check('every one comes back: the record\'s page goes to the desktop address it came from', () => {
  for (const [address, phone, back] of ALL) {
    const [at, words] = record(phone).split('?');
    const came = desktopAddressFor(at, words === undefined ? '' : `?${words}`);
    if (back === '/account?') assert.equal(came, '/account', 'a sign-in\'s answer is never carried back');
    else assert.equal(came, back ?? address, `${record(phone)} (from ${address})`);
  }
  assert.equal(desktopAddressFor('/m/disc/thread/t1', ''), '/forum#thread-t1');
  assert.equal(desktopAddressFor('/m/disc', ''), '/forum');
});

check('a computer, a tablet, "Desktop site", DESKTOP VIEW and a crawler keep every desktop page', () => {
  for (const [address] of [...ALL, ...STAYS.map((each) => [each])]) {
    for (const headers of [COMPUTER, TABLET, DESKTOP_SITE, ...Object.values(BOTS).map((each) => ({ 'user-agent': each }))]) assert.equal(sent(address, headers), null, `${address} ${headers['user-agent'].slice(0, 40)}`);
    assert.equal(sent(address, PHONE, 'desktop'), null, `${address}, DESKTOP VIEW on a phone`);
  }
});

check('on /m a computer and a crawler go to the desktop page as before; DESKTOP VIEW on a phone stays', () => {
  for (const [address, phone, back] of ALL) {
    const want = back === '/account?' ? '/account' : (back ?? address);
    for (const headers of [COMPUTER, TABLET, { 'user-agent': BOTS.Discord }]) assert.equal(sent(phone, headers), want, phone);
    assert.equal(sent(phone, PHONE, 'desktop'), null, phone);
  }
});

check('OLDER PHONE VIEW gets /m from everywhere, and stays there', () => {
  for (const [address, phone] of ALL) {
    for (const headers of [PHONE, COMPUTER, TABLET]) {
      assert.equal(sent(address, headers, 'phone-always'), phone, address);
      assert.equal(sent(phone, headers, 'phone-always'), null, phone);
    }
  }
});

check('what no phone screen honours stays the desktop page on a phone (VANITY, a room not on yet, KINO, CARDBOT...)', () => {
  for (const address of STAYS) assert.equal(sent(address, PHONE), null, address);
});

// ------------------------------------------------------------------------------------------------ the screens of /m
/** Every screen under app/m, as its address with `*` for a part; `[...rest]` is the card for a place with no screen yet. */
function screensOfM(dir = path.join(ROOT, 'app', 'm'), at = '') {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    if (entry.isFile()) return entry.name === 'page.tsx' ? [{ at: at === '' ? '/' : at, file: path.join(dir, entry.name) }] : [];
    if (entry.name === 'disc' || entry.name.startsWith('[...')) return [];
    return screensOfM(path.join(dir, entry.name), `${at}/${entry.name.startsWith('[') ? '*' : entry.name}`);
  });
}
const SCREENS = screensOfM();
check(`a phone opening an older address (a ping, a shared link, a bookmark, the app's start) gets the record's own: all ${SCREENS.length} screens of /m`, () => {
  assert.ok(SCREENS.length >= 35, String(SCREENS.length));
  for (const { at } of SCREENS) {
    const address = at === '/' ? '/m' : `/m${at.replace(/\*/g, '7')}`;
    for (const words of ['', '?a=1&b=x%20y']) assert.equal(sent(`${address}${words}`, PHONE), `${record(address)}${words}`, address);
  }
  assert.equal(sent('/m/queue', PHONE), '/m/disc/music?tab=queue');
});

const drawn = readFileSync(path.join(ROOT, 'app/components/disc/DiscScreen.tsx'), 'utf8');
/** What DiscScreen writes for each first word. */
const CASES = new Map([...drawn.matchAll(/\n {4}case '([a-z]+)':([^]*?)(?=\n {4}(?:case '|default:))/g)].map((found) => [found[1], found[2]]));
/** Drawn anew for the record round the same working parts: the screen of /m, and the file that stands for it. */
const ANEW = { PhoneHome: null, PhoneMusic: 'DiscMusic', PhoneStream: 'DiscRooms', PhoneSettings: 'DiscSettings', PhoneProfile: 'DiscPerson', PhoneForum: 'ForumPlace', PhoneThread: 'ForumPlace' };
/** The new one's file, where it is not among the record's own. (FORUM's hands GALLERY, STREAMS, ACTIVITY and a stream's record on to the two of /m.) */
const ELSEWHERE = { ForumPlace: 'app/components/phone/forum/page/ForumPlace.tsx' };
/** /m's own frame round a screen, and a row of links the record's dial stands for. */
const FRAME = new Set(['PhoneScreen', 'PhoneLinks', 'Suspense', 'ProjectSectionNav']);
check('the record lists exactly the screens it draws, and draws each from what /m draws it from', () => {
  assert.deepEqual([...CASES.keys()].sort(), [...new Set(DISC_SCREENS.map((each) => each.split('/')[1]))].sort(), 'DISC_SCREENS and the cases of DiscScreen.tsx');
  for (const { at, file } of SCREENS) {
    assert.ok(discHas(at.replace(/\*/g, '7')), `${at} is not on the record`);
    for (const [, name] of readFileSync(file, 'utf8').matchAll(/(?<![A-Za-z])<([A-Z][A-Za-z]+)/g)) {
      if (FRAME.has(name) || ANEW[name] === null) continue;
      assert.ok(CASES.get(at.split('/')[1])?.includes(`<${ANEW[name] ?? name}`), `${at}: ${name}`);
    }
  }
  for (const [older, anew] of Object.entries(ANEW)) if (anew !== null) assert.ok(existsSync(path.join(ROOT, ELSEWHERE[anew] ?? `app/components/disc/${anew}.tsx`)), older);
});

check('what the record has no screen for opens at /m, never on an empty record', () => {
  for (const address of ['/m/browser', '/m/beatbox', '/m/nowhere', '/m/thread', '/m/letters', '/m/profile', '/m/comic/1/2/3', '/m/projects/else', '/m/forum/x', '/m/switch?to=auto']) {
    assert.equal(discAddress(address), null, address);
    assert.equal(sent(address, PHONE), null, address);
  }
  assert.equal(offDisc('/m/disc/thread/x'), '/m/thread/x');
  assert.equal(offDisc('/m/disc'), '/m');
  for (const each of ['/m/discover', '/m/thread/x', '/forum']) assert.equal(offDisc(each), each);
});

// ------------------------------------------------------------------------------------------------ the choice
const pressed = (words, headers) => GET(new NextRequest(`http://localhost:3000/m/switch${words}`, { headers })).headers.get('location');
check('the LAYOUT switch lands in one step where the choice opens', () => {
  for (const [words, headers, to] of [
    ['?to=auto&next=%2Fm%2Fsettings', PHONE, '/m/disc/settings'],
    ['?to=phone-view&next=%2Fm', PHONE, '/m/disc'],
    ['?to=auto&next=%2Fforum%23thread-x', PHONE, '/m/disc/forum#thread-x'],
    ['?to=phone&next=%2Fm%2Fsettings', PHONE, '/m/settings'],
    ['?to=desktop&next=%2Fforum', PHONE, '/forum'],
    ['?to=auto&next=%2Fforum', COMPUTER, '/forum'],
    ['?to=phone&next=%2Fm', COMPUTER, '/m'],
    ['?to=phone-view&next=%2Fm', TABLET, '/m'],
  ]) assert.equal(pressed(words, headers), to, words);
});

check('THE WAY BACK: with AUTOMATIC_OPENS = \'m\' everything is as it was, the words of the choice too', () => {
  const device = { mobile: true, bot: false, choice: 'auto' };
  for (const [address, phone] of ALL) {
    for (const each of [address, phone]) {
      const [pathname, words] = each.split('?');
      const ask = { ...device, pathname, search: words === undefined ? '' : `?${words}` };
      assert.equal(layoutForward(ask, 'm'), phoneForward(ask), each);
    }
  }
  assert.deepEqual(layoutOptions('m').map((each) => each.label), ['AUTOMATIC', 'PHONE VIEW', 'DESKTOP VIEW']);
  assert.ok(layoutOptions('m').every((each) => !/DISC|older/i.test(each.words)));
  assert.deepEqual(layoutOptions('disc').map((each) => each.label), ['AUTOMATIC', 'OLDER PHONE VIEW', 'DESKTOP VIEW']);
  // One line to change: the value is written in one file only.
  const uses = ['app', 'proxy.ts'].flatMap(function files(each) {
    const at = path.join(ROOT, each);
    return /\.tsx?$/.test(each) ? [each] : readdirSync(at, { withFileTypes: true }).flatMap((entry) => (entry.isDirectory() || /\.tsx?$/.test(entry.name) ? files(path.join(each, entry.name)) : []));
  }).filter((each) => /AUTOMATIC_OPENS: PhoneDoor = '/.test(readFileSync(path.join(ROOT, each), 'utf8')));
  assert.equal(uses.length, 1, `written once: ${uses.join(', ')}`);
});

console.log(failed.length === 0 ? `check-disc-default: ${passed} passed` : `check-disc-default: ${failed.length} FAILED, ${passed} passed`);
process.exit(failed.length === 0 ? 0 : 1);
