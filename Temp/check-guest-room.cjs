/*
 * The room kept for the guest strip before the first picture (app/lib/ui/guest-room.ts), offline:
 *   npx tsc app/lib/ui/guest-room.ts --rootDir app/lib --outDir Temp/guest-room-out --module commonjs --target es2022 --lib es2022,dom --moduleResolution node --skipLibCheck
 *   node Temp/check-guest-room.cjs
 * The script itself is run against a made-up browser. (In a real one, with presses: scripts/drive-first-press.cjs.)
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { guestRoomBootScript, keepGuestRoom, settleGuestRoom } = require('./guest-room-out/ui/guest-room.js');

/** A browser with this much in its storage, at this address: what the script left on <html>. */
function browser({ stored = {}, pathname = '/forum', search = '', hash = '', blocked = false } = {}) {
  const style = new Map();
  const marks = new Set();
  const root = {
    style: { setProperty: (name, value) => style.set(name, value), removeProperty: (name) => style.delete(name) },
    setAttribute: (name) => marks.add(name),
    hasAttribute: (name) => marks.has(name),
    removeAttribute: (name) => marks.delete(name),
  };
  const localStorage = {
    getItem: (key) => { if (blocked) throw new Error('blocked'); return stored[key] ?? null; },
    setItem: (key, value) => { if (blocked) throw new Error('blocked'); stored[key] = value; },
  };
  return { stored, marks, room: () => style.get('--top-bar'), window: { localStorage }, localStorage, document: { documentElement: root }, location: { pathname, search, hash } };
}
const SITE = { key: 'sb-x-auth-token', mock: false };
const PRACTICE = { key: 'practice', mock: true };
const room = (place, given) => { const here = browser(given); vm.runInNewContext(guestRoomBootScript(place), here); return here.room(); };

assert.equal(room(SITE), '73px', 'nobody signed in, first time here: the usual height');
assert.equal(room(SITE, { stored: { 'debaser.shell.guest-strip.v1': '96' } }), '96px', 'the height it had last time');
for (const odd of ['0', '-4', '9000', 'x', '']) assert.equal(room(SITE, { stored: { 'debaser.shell.guest-strip.v1': odd } }), '73px', `a height that cannot be (${odd})`);
assert.equal(room(SITE, { stored: { 'sb-x-auth-token': '{}' } }), undefined, 'somebody signed in: no room, or their window would jump up');
assert.equal(room(PRACTICE, { stored: { practice: '{"sessionUserId":"me"}' } }), undefined, 'the practice sign-in the same');
assert.equal(room(PRACTICE, { stored: { practice: '{"sessionUserId":null}' } }), '73px', 'and signed out of it');
for (const back of [{ search: '?code=1' }, { hash: '#access_token=1' }]) assert.equal(room(SITE, back), undefined, 'coming back from a sign-in');
for (const phone of ['/m', '/m/disc/forum']) assert.equal(room(SITE, { pathname: phone }), undefined, 'the phone pages say their own');
assert.equal(room(SITE, { pathname: '/media' }), '73px', '/media is no phone page');
assert.equal(room(SITE, { blocked: true }), undefined, 'a browser that refuses storage: nothing breaks');

// Settled once the sign-in has been read.
for (const [there, left] of [[true, '73px'], [false, undefined]]) {
  const here = browser();
  vm.runInNewContext(guestRoomBootScript(SITE), here);
  global.document = here.document;
  settleGuestRoom(there);
  assert.equal(here.room(), left, there ? 'the strip is there: it says its own height next' : 'no strip after all: the room is given back');
  here.document.documentElement.style.setProperty('--top-bar', '48px');
  settleGuestRoom(false);
  assert.equal(here.room(), '48px', "and never again after that: another line's height is not this one's to take away");
}
const kept = browser();
global.window = kept.window;
keepGuestRoom(72.4);
keepGuestRoom(0);
assert.equal(kept.stored['debaser.shell.guest-strip.v1'], '73', 'kept for the next page, never a height of nothing');
assert.match(fs.readFileSync(path.join(__dirname, '..', 'app/layout.tsx'), 'utf8'), /guestRoomBootScript\(sessionPlace\(\)\)/, 'the page carries the script in its head');
console.log('check-guest-room: the room for the strip is there from the first picture, and only for a guest');
