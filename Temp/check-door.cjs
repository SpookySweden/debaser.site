/*
 * Scratch check for THE DOOR's sketch (app/components/door, app/lib/door), run from the root:
 *   npx tsc app/components/door/DoorStage.tsx app/components/door/DoorHost.tsx app/lib/door/ways.ts app/lib/door/need-name.ts app/lib/audio/project-song.ts --rootDir app --outDir Temp/door-render --module commonjs --target es2020 --moduleResolution node --jsx react-jsx --skipLibCheck --esModuleInterop --strictNullChecks --noCheck
 *   node Temp/check-door.cjs
 *
 * Which ways into the site ask who one is first, how far a page somebody was sent reaches, that nobody meets the door without the
 * word in the address, and what it draws for a stranger and for somebody who is in. How it feels: scripts/drive-door.cjs.
 */
const assert = require('node:assert/strict');
const Module = require('node:module');
const path = require('node:path');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

const OUT = path.join(__dirname, 'door-render');
const el = React.createElement;
const noop = () => undefined;
let pathname = '/m/disc';
let guest = null;
let threads = [];

const load = Module._load;
Module._load = function (request, parent, isMain) {
  if (request.endsWith('.css')) return {};
  if (request === 'next/navigation') return { __esModule: true, usePathname: () => pathname, useRouter: () => ({ push: noop, back: noop }) };
  if (request === 'next/link') return { __esModule: true, default: ({ href, children, ...rest }) => el('a', { href, ...rest }, children) };
  if (request.endsWith('/ForumProvider')) return { __esModule: true, useForum: () => ({ threads }) };
  if (request.endsWith('/use-room-guest')) return { __esModule: true, useRoomGuest: () => guest };
  if (request.endsWith('/use-public-profile')) return { __esModule: true, usePublicProfile: () => ({ ready: true, read: true, profile: { displayName: 'DRIVE B', status: 'out walking', bio: 'A line.', avatar: { versions: [], currentVersionId: null }, song: { versions: [], currentVersionId: null } } }) };
  if (request === 'next/dynamic') return { __esModule: true, default: () => () => el('div', { 'data-stage': '' }) };
  return load.call(this, request, parent, isMain);
};

// A browser as far as the store asks for one: an address, and this tab's memory.
const memory = new Map();
global.window = { history: { state: null }, setTimeout, location: { pathname: '/m/disc', search: '' }, sessionStorage: { getItem: (key) => memory.get(key) ?? null, setItem: (key, value) => memory.set(key, value), removeItem: (key) => memory.delete(key) }, matchMedia: () => ({ matches: false }), localStorage: { getItem: () => null } };

const DoorStage = require('./door-render/components/door/DoorStage.js').default;
const DoorHost = require('./door-render/components/door/DoorHost.js').default;
const { wayOf, belongsTo, endOf } = require(path.join(OUT, 'lib', 'door', 'ways.js'));
const { tidyName, personCalled } = require(path.join(OUT, 'lib', 'door', 'try-people.js'));
const { mayAsk } = require(path.join(OUT, 'lib', 'door', 'lookup.js'));
const STORE = path.join(OUT, 'lib', 'door', 'try-store.js');

let failures = 0;
function test(name, run) {
  try {
    run();
    console.log(`ok   ${name}`);
  } catch (error) {
    failures += 1;
    console.log(`FAIL ${name}\n     ${String(error.stack ?? error.message).replace(/\s+/g, ' ').slice(0, 600)}`);
  }
}
// The server's answer of the store is "nobody"; here the browser's is wanted, so its hook is answered by what it holds.
const real = React.useSyncExternalStore;
const asBrowser = (run) => {
  React.useSyncExternalStore = (_, now) => now();
  try {
    return run();
  } finally {
    React.useSyncExternalStore = real;
  }
};
const draw = (at, component = DoorStage) => {
  pathname = at;
  return asBrowser(() => renderToStaticMarkup(el(component, { pathname: at, way: wayOf(at) })));
};

const { writtenLast } = require('./door-render/components/door/use-door.js');
test('the line at the door is what somebody wrote: never the record of a stream, a private one least of all', () => {
  const filed = (title, day, more) => ({ id: title, title, body: 'Four words of it.', author: { displayName: 'MARA' }, anchor: { kind: 'board', id: 'board' }, comments: [], tags: [], tracks: [], createdAt: `2027-01-${day}T12:00:00Z`, ...more });
  const stream = (title, day, comments) => filed(title, day, { body: '', anchor: { kind: 'board', id: `watch:${day}` }, comments });
  const planted = [stream('STREAM :: PRIVATE :: 2027-01-09', '09', []), stream('STREAM :: PRIVATE :: 2027-01-08', '08', [{ id: 'answer' }]), stream('STREAM :: MARA :: 2027-01-07', '07', [])];
  threads = [...planted, filed('What is this place ?', '01'), filed('A later one', '02')];
  assert.deepEqual(writtenLast(threads).map((each) => each.words), ['wrote: A later one', 'wrote: What is this place ?']);
  const drawn = draw('/m/disc', require('./door-render/components/door/DoorStage.js').default);
  assert.match(drawn, /wrote: A later one/);
  assert.doesNotMatch(drawn, /STREAM ::|PRIVATE ::/);
  threads = planted;
  assert.deepEqual(writtenLast(threads), []);
  assert.doesNotMatch(draw('/m/disc'), /wrote:|STREAM ::/);
  threads = [];
});
const keep = require(path.join(OUT, 'lib', 'door', 'keep.js'));
const { DYES } = require(STORE);
test('with accounts behind it: only an account made just now and still bare is filled from the walk', () => {
  const now = Date.parse('2027-01-02T12:00:00Z');
  const bare = { avatar: { versions: [] }, song: { versions: [] }, tags: [{ label: 'NEW HERE' }] };
  assert.equal(keep.isNew('2027-01-02T11:59:00Z', bare, now), true);
  assert.equal(keep.isNew('2026-12-01T11:59:00Z', bare, now), false, 'an old account');
  assert.equal(keep.isNew('2027-01-02T11:59:00Z', { ...bare, tags: [] }, now), false, 'one that came back after it was lost');
  assert.equal(keep.isNew('2027-01-02T11:59:00Z', { ...bare, avatar: { versions: [{}] } }, now), false, 'one with a picture');
  assert.equal(keep.isNew('2027-01-02T11:59:00Z', { ...bare, song: { versions: [{}] } }, now), false, 'one with a song');
});
test('a song from Apple carries the way to itself, and only Apple’s does', () => {
  const { withAppleSong, appleSongPage } = require(path.join(OUT, 'lib', 'audio', 'apple-song.js'));
  const sound = 'https://audio-ssl.itunes.apple.com/itunes-assets/x/y.m4a';
  assert.equal(appleSongPage(withAppleSong(sound, 1039800298)), 'https://music.apple.com/gb/song/1039800298');
  assert.equal(appleSongPage(sound), null);
  assert.equal(withAppleSong(sound, undefined), sound);
  for (const other of [null, 'https://x.example/a.mp3#apple=5', 'https://itunes.apple.com.x.example/a#apple=5', `${sound}#apple=javascript:1`]) assert.equal(appleSongPage(other), null, String(other));
});
test('half a minute from Apple goes into no room, queue, playlist or post', () => {
  const { isBarOnlySong, isProjectSong, refuseProjectSongInPost } = require(path.join(OUT, 'lib', 'audio', 'project-song.js'));
  const sound = 'https://audio-ssl.itunes.apple.com/itunes-assets/x/y.m4a#apple=5';
  assert.equal(isBarOnlySong(sound), true);
  assert.equal(isProjectSong(sound), false);
  for (const free of ['/assets/audio/theme.mp3', 'https://upload.wikimedia.org/a.mp3', null, undefined]) assert.equal(isBarOnlySong(free), false, String(free));
  assert.throws(() => refuseProjectSongInPost({ track: { src: sound } }), /APPLE/);
});
test('a tab that refuses a large picture holds everything else, and says that the picture is gone', () => {
  const put = global.window.sessionStorage.setItem;
  const load = () => { delete require.cache[require.resolve(STORE)]; return require(STORE); };
  const held = () => JSON.parse(memory.get('debaser.door.try.v2')).draft;
  const big = { src: 'x'.repeat(5000), small: '', moves: false, title: '', by: '' };
  global.window.location.search = '?try=real';
  global.window.sessionStorage.setItem = (key, value) => { if (value.length > 3000) throw new Error('full'); put(key, value); };
  try {
    const store = load();
    store.walk({ name: 'mara', picture: big, song: { title: 'A', credit: 'B', cover: null, hear: 'https://x' }, joining: { from: '/m/disc', what: '', back: false, at: 1 } });
    assert.equal(held().picture, null);
    assert.equal(held().dropped, true);
    assert.equal(held().joining.at, 1, 'that they went for the key is held');
    assert.equal(held().song.title, 'A');
    store.walk({ picture: { ...big, src: 'small' } });
    assert.equal(held().dropped, false, 'another picture is held again');
    store.walk({ picture: big });
    global.window.location.search = '';
    const again = load();
    again.walk({ joining: null });
    assert.equal(held().dropped, true, 'after loading it is still known');
  } finally {
    global.window.sessionStorage.setItem = put;
    global.window.location.search = '';
    memory.clear();
    load();
  }
});
test('every colour of the door has one for a name, and comes back as itself', () => {
  assert.equal(new Set(DYES.map(keep.colourOfDye)).size, DYES.length);
  for (const dye of DYES) assert.ok(/^#[0-9a-f]{6}$/.test(keep.colourOfDye(dye)) && keep.dyeOfColour(keep.colourOfDye(dye), 'X') === dye, dye);
});

test('MEDIA, a room by its link and signing in are open; the front is the door', () => {
  for (const at of ['/media', '/m/media', '/m/disc/media', '/m/disc/room/x1', '/stream', '/account', '/m/disc/account']) assert.equal(wayOf(at), 'open', at);
  for (const at of ['/', '/forum', '/m/disc', '/m', '/m/disc/forum', '/m/disc/room', '/files', '/m/disc/you', '/mediator']) assert.equal(wayOf(at), 'door', at);
  assert.equal(wayOf('/forum', '?watch=r1'), 'open');
  assert.equal(wayOf('/forum', '?join=s1'), 'open', "a room's own link");
  assert.equal(wayOf('/forum', '?arcade=1'), 'door');
  assert.equal(wayOf('/forum', '', '#thread-x'), 'peek');
});
test('a page somebody was sent can be looked at first', () => {
  for (const at of ['/comic/1/4', '/m/disc/comic/1', '/m/thread/x', '/profile/x', '/m/disc/profile/x', '/lore/x', '/read/x', '/media/book/x']) assert.equal(wayOf(at), 'peek', at);
});
test('turning the page stays in the chapter; anything else is that one page', () => {
  assert.ok(belongsTo('/comic/1/4', '/comic/1/5') && belongsTo('/m/disc/comic/2', '/m/disc/comic/2/9') && belongsTo('/thread/x', '/m/disc/thread/x'));
  assert.ok(!belongsTo('/comic/1/4', '/comic/2/1') && !belongsTo('/comic/1', '/comic/11') && !belongsTo('/comic', '/comic/1') && !belongsTo('/m/disc/thread/x', '/m/disc/thread/y') && !belongsTo('/profile/x', '/forum'));
  assert.match(endOf('/m/disc/comic/1/4'), /next chapter/i);
  assert.match(endOf('/m/thread/x'), /say something/i);
});
test('without the word in the address nothing is drawn and nothing kept', () => {
  assert.equal(draw('/m/disc', DoorHost), '');
  assert.equal(memory.size, 0);
});
test('a name is one name whatever its capitals and spaces; plain words for adults are not looked for', () => {
  assert.equal(tidyName('  oda   marie '), 'oda marie');
  assert.equal(personCalled('Oda-Marie')?.id, 'oda-marie');
  assert.equal(personCalled('mara'), null);
  assert.ok(mayAsk('a cat at night') && mayAsk('Essex') && !mayAsk('porn') && !mayAsk('some NSFW thing'));
});

test('the word belongs to MEDIA, the ROOM and FORUM on their own addresses: it opens no door there', () => {
  for (const [at, search, opens] of [['/m/disc/media', '?try=a', false], ['/m/media', '?try=b', false], ['/media', '?try=a', false], ['/m/disc/room', '?try=a', false], ['/room/x', '?try=a', false], ['/m/disc/forum', '?try=b', false], ['/forum', '?watch=r1&try=a', false], ['/forum', '?try=c', false], ['/forum', '?try=a', true], ['/m/disc', '?try=b', true], ['/mediator', '?try=a', true]]) {
    for (const key of Object.keys(require.cache)) if (key.startsWith(OUT)) delete require.cache[key];
    memory.clear();
    window.location = { pathname: at, search };
    assert.equal(require(STORE).sketchOn(), opens, at + search);
  }
  window.location = { pathname: '/m/disc', search: '' };
  memory.clear();
});

// From here on somebody has asked for the sketch, by its word or by the second one's, which leads to the same: each in a store of its own.
for (const which of ['a', 'b']) {
  test(`?try=${which}: a stranger meets four steps, one thing to write, and a way for who was here before`, () => {
    for (const key of Object.keys(require.cache)) if (key.startsWith(OUT)) delete require.cache[key];
    window.location.search = `?try=${which}`;
    memory.clear();
    const Stage = require('./door-render/components/door/DoorStage.js').default;
    const fresh = require(STORE);
    const one = draw('/m/disc', Stage);
    for (const step of ['NAME', 'FACE', 'SONG', 'KEY']) assert.ok(one.includes(`>${step}</button>`), step);
    assert.equal((one.match(/<input/g) ?? []).length, 1);
    assert.match(one, /I HAVE BEEN HERE BEFORE/);
    fresh.walk({ name: ' mara ', step: 'face' });
    assert.match(draw('/m/disc', Stage), /PICK YOUR FACE/);
    assert.equal(JSON.parse(memory.get('debaser.door.try.v2')).which, 'a');
    fresh.walk({ step: 'song' });
    assert.match(draw('/m/disc', Stage), /PICK YOUR SONG/);
    fresh.walk({ step: 'key' });
    const last = draw('/m/disc', Stage);
    assert.ok(/WITH GOOGLE/.test(last) && /WITH AN E-MAIL/.test(last) && !/password/i.test(last));
    assert.match(draw('/m/disc/thread/x', Stage), /data-door-folded/);
    assert.doesNotMatch(draw('/m/disc/media', Stage), /data-door-folded|role="dialog"/);
    fresh.comeIn();
    const inside = draw('/m/disc', Stage);
    assert.ok(/data-door-me/.test(inside) && />MARA</.test(inside) && !/role="dialog"/.test(inside));
    assert.match(draw('/profile/me', Stage), /data-door-person="me"/);
    assert.match(draw('/profile/sol', Stage), /WRITE A LETTER[\s\S]*REPORT OR BLOCK/);
    assert.match(draw('/profile/me', Stage), /SEE IT AS OTHERS DO/);
    const real = draw('/profile/somebody-here', Stage);
    assert.ok(/DRIVE B/.test(real) && /out walking/.test(real) && !/data-door-say/.test(real), 'somebody really here is shown as themselves');
  });
}

/** Somebody reading a page, asked for a name by what they did there. */
async function asked() {
  const told = await (async () => {
    const { pageOf } = require(path.join(OUT, 'lib', 'door', 'bring.js'));
    const none = () => 'new';
    const broken = async () => { throw new Error('no'); };
    assert.equal(await pageOf(broken, none, [0, 1, 1]), null);
    assert.equal(await pageOf(() => new Promise(() => undefined), none, [0, 1], 5), null);
    assert.equal(await pageOf(async () => null, none, [0, 1, 1]), 'new');
    assert.equal(await pageOf(async () => 'page', none, [0]), 'page');
    let asked = 0;
    assert.equal(await pageOf(async () => (++asked === 1 ? null : 'page'), none, [0, 1]), 'page');
  })().catch((error) => error);
  test('a page that does not answer is told apart from one that is not there yet', () => assert.equal(told, undefined));
  const { lookUpSongs, READY } = require(path.join(OUT, 'lib', 'door', 'lookup.js'));
  const { SHELF } = require(path.join(OUT, 'lib', 'door', 'shelf.js'));
  const answers = async (fetched, words) => {
    global.fetch = fetched;
    return lookUpSongs(words);
  };
  const never = () => { throw new Error('asked'); };
  const json = (value) => async () => ({ ok: true, json: async () => value });
  const [first, down, refused, none, some] = [await answers(never, READY), await answers(async () => { throw new Error('no net'); }, 'x y'), await answers(async () => ({ ok: false, status: 503 }), 'x y'), await answers(json({ results: [] }), 'x y'), await answers(json({ results: [{ trackName: 'T', artistName: 'A', previewUrl: 'p', artworkUrl100: 'c' }] }), 'x y')];
  test('songs lie ready with no search asked; a search that is down or finds nothing leaves the shelf, and says so', () => {
    assert.ok(SHELF.length >= 6 && SHELF.every((song) => song.hear.startsWith('https://upload.wikimedia.org/') && song.hear.endsWith('.mp3')));
    assert.equal(first.things.length, SHELF.length);
    assert.equal(first.note, undefined);
    for (const each of [down, refused, none]) assert.ok(each.things.length === SHELF.length && each.note.length > 0);
    assert.match(none.note, /Nothing found/);
    assert.ok(some.things.length === 1 && some.note === undefined);
  });
  for (const key of Object.keys(require.cache)) if (key.startsWith(OUT)) delete require.cache[key];
  window.location = { pathname: '/m/disc/thread/x', search: '?try=a' };
  memory.clear();
  const Stage = require('./door-render/components/door/DoorStage.js').default;
  const store = require(STORE);
  const { needName } = require(path.join(OUT, 'lib', 'door', 'need-name.js'));
  const went = [];
  const go = (href) => went.push(href);
  const said = [];
  const press = () => needName('ANSWER', { named: false, go }).then((yes) => said.push(yes));
  const pressed = press();
  const up = draw('/m/disc/thread/x', Stage);
  const back = /NOT NOW/.test(up) && /Then: (<!-- -->)?ANSWER/.test(up);
  store.answerWho(false);
  await pressed;
  const second = press();
  store.walk({ name: 'mara' });
  store.comeIn();
  await second;
  const after = draw('/m/disc/thread/x', Stage);
  test('doing something that is signed brings the walk up over the page, with a way back; nothing is let through from a sketch', () => {
    assert.ok(back, 'the walk says what waits, and NOT NOW');
    assert.deepEqual(said, [false, false]);
    assert.deepEqual(went, []);
    assert.match(after, /data-door-then/);
  });
  await needName('ANSWER', { named: true, go }).then((yes) => test('somebody with a name goes straight on', () => assert.equal(yes, true)));
  store.startAgain();
  test('a guest’s name lies ready, and is never written over one that is there', () => {
    store.offerName('PENNY');
    store.offerName('OTHER');
    assert.match(draw('/m/disc', Stage), /value="PENNY"/);
  });
  test('the door’s GIF search is GIPHY’s strictest, and words not asked for never leave', () => {
    const route = require('node:fs').readFileSync(path.join(__dirname, '..', 'app', 'api', 'door', 'gifs', 'route.ts'), 'utf8');
    assert.match(route, /\['rating', 'g'\]/);
    assert.match(route, /!mayAsk\(words\)/);
  });
}

asked().catch((error) => { failures += 1; console.log(`FAIL ${error.stack}`); }).then(() => {
console.log(failures === 0 ? 'check-door: passed' : `check-door: ${failures} FAILED`);
process.exit(failures === 0 ? 0 : 1);
});
