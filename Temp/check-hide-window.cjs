/*
 * HIDE WINDOW and the corner keys above the player (Luke, 2026-11-16): the site window put away and brought back, remembered in
 * this browser, written on <html> before the first paint; since R1201-33 (2026-12-01) the globe key beside the room's TV key on
 * one shelf, centred just above the player bar, or on the bottom edge over the folded player.
 *   npx tsc app/lib/ui/site-hidden.ts app/lib/ui/corner-shelf.ts app/components/CornerShelf.tsx --rootDir app --outDir Temp/hide-window-out --module commonjs --target es2020 --moduleResolution node --jsx react-jsx --skipLibCheck --esModuleInterop --strictNullChecks
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
// As the build says while the globe is not drawn (next.config.ts ART_WATCHED): the key draws its stand-in and never asks for
// the file. (It also keeps next/image, which takes this check's fake window for a browser, out of the render.)
process.env.ART_NOT_ON_DISK = '/assets/icons/tv.png,/assets/icons/globe.png';
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');
const held = new Map();
const marks = new Map();
global.window = {
  localStorage: {
    getItem: (key) => held.get(key) ?? null,
    setItem: (key, value) => void held.set(key, value),
    removeItem: (key) => void held.delete(key),
  },
  addEventListener: () => undefined,
  removeEventListener: () => undefined,
};
// `dataset`: next/image (the globe's ArtMark) reads the deployment id off <html> when it loads beside a window.
global.document = { documentElement: { dataset: {}, setAttribute: (name, value) => void marks.set(name, value), removeAttribute: (name) => void marks.delete(name) } };
const hide = require('./hide-window-out/lib/ui/site-hidden.js');
const shelf = require('./hide-window-out/lib/ui/corner-shelf.js');

// The choice: shown to begin with, put away, remembered, marked, brought back.
assert.equal(hide.siteHidden(), false, 'the window is there to begin with');
let told = 0;
const stop = hide.subscribeToSiteHidden(() => {
  told += 1;
});
hide.setSiteHidden(true);
assert.equal(hide.siteHidden(), true);
assert.equal(held.get('debaser.shell.hidden.v1'), 'on', 'remembered in this browser');
assert.equal(marks.get('data-site-hidden'), 'on', 'and written on <html>');
hide.setSiteHidden(false);
assert.equal(held.has('debaser.shell.hidden.v1'), false, 'brought back, forgotten');
assert.equal(marks.has('data-site-hidden'), false, 'and the mark goes');
assert.equal(told, 2);
stop();
const ran = new Map();
new Function('localStorage', 'document', hide.siteHiddenBootScript())({ getItem: (key) => (key === 'debaser.shell.hidden.v1' ? 'on' : null) }, { documentElement: { setAttribute: (name, value) => void ran.set(name, value) } });
assert.equal(ran.get('data-site-hidden'), 'on', 'the boot script marks <html> before the first paint');
new Function('localStorage', 'document', hide.siteHiddenBootScript())({ getItem: () => { throw new Error('blocked'); } }, { documentElement: { setAttribute: () => undefined } });

// The shelf's slot: handed over once, told to whoever waits.
let heard = 0;
const off = shelf.subscribeToCornerSlot(() => {
  heard += 1;
});
const element = {};
shelf.setCornerSlot(element);
shelf.setCornerSlot(element);
assert.equal(shelf.cornerSlot(), element);
assert.equal(heard, 1, 'the same slot again is no news');
shelf.setCornerSlot(null);
off();

// The shelf itself, rendered (the player's own module stood in for: only whether it is folded matters here).
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
let folded = false;
const playerPath = require.resolve('./hide-window-out/components/MusicPlayer.js');
require.cache[playerPath] = { id: playerPath, filename: playerPath, loaded: true, exports: { __esModule: true, usePlayerFolded: () => folded, default: () => null } };
const CornerShelf = require('./hide-window-out/components/CornerShelf.js').default;
const quiet = console.error;
console.error = () => undefined; // useLayoutEffect on a server render
// R1201-33 (Luke, 2026-12-01: "room and window here should be made into two buttons more centered, room being a tv icon,
// window being a globe icon. matching the theme."): the pair stands centred over the player bar, just above it; with the
// player folded to its tile (no bar), centred on the bottom edge. Two icon keys side by side, each its own framed tile.
let html = renderToStaticMarkup(React.createElement(CornerShelf));
assert.match(html, /data-corner-shelf="bar"/, 'over the bar');
assert.match(html, /left:50%/, 'centred: its middle at the middle of the screen');
assert.match(html, /-translate-x-1\/2/, 'pulled back by half its own width');
assert.match(html, /bottom:calc\(var\(--music-top, 0px\) \+ 0\.5rem\)/, 'just above the bar');
assert.doesNotMatch(html, /--music-key-left/, 'no longer at the bar\'s left key');
assert.doesNotMatch(html, /data-restore-window/, 'no window key while the window is there');
hide.siteHiddenOnServer = () => true;
folded = true;
html = renderToStaticMarkup(React.createElement(CornerShelf));
console.error = quiet;
assert.match(html, /data-corner-shelf="edge"/, 'over the folded player: on the bottom edge');
assert.match(html, /left:50%/, 'still centred');
assert.match(html, /bottom:0\.5rem/, 'on the bottom edge (no bar to stand on)');
assert.doesNotMatch(html, /flex-col/, 'side by side, not a column');
assert.match(html, /data-restore-window/, 'the window key while it is away');
// The globe is Luke's drawing (art.md): a slot, its word stand-in WINDOW until the file exists, never drawn by code.
const restore = html.slice(html.indexOf('data-restore-window'));
assert.match(restore, />WINDOW</, 'it reads WINDOW until the globe is drawn');
assert.doesNotMatch(restore, /▲/, 'the old arrow is gone');
assert.doesNotMatch(restore, /<svg/, 'no drawing by code');
assert.doesNotMatch(restore, /<img/, 'and no request for a file that is not drawn yet');
assert.ok(html.indexOf('class="contents"') < html.indexOf('data-restore-window'), 'the room key slot first, the window key after');

// The wiring.
const layout = read('app/layout.tsx');
assert.ok(layout.includes('siteHiddenBootScript()'), 'the boot script runs in <head>');
assert.ok(layout.indexOf('<MusicPlayer />') < layout.indexOf('<CornerShelf />'), 'the shelf is drawn once, beside the player');
const css = read('app/globals.css');
assert.match(css, /html\[data-site-hidden='on'\] \[data-site-window='frame'\] \{\s*display: none;/, 'the stylesheet puts the window away from the mark');
assert.match(css, /html\[data-site-hidden='on'\] \[data-site-window='desk'\] \{\s*pointer-events: none;/, 'and the empty desk lets the pointer through');
const key = read('app/components/FullWindowKey.tsx');
assert.match(key, /onClick=\{\(\) => setSiteHidden\(true\)\}/, 'HIDE WINDOW puts it away');
assert.ok(key.includes('[ HIDE WINDOW ]'));
const corner = read('app/components/CornerShelf.tsx');
assert.match(corner, /\{hidden \? \(/, '[ ▲ WINDOW ] only while it is away');
assert.match(corner, /onClick=\{\(\) => setSiteHidden\(false\)\}/, 'and it brings it back');
assert.match(corner, /<ArtMark src=\{GLOBE_SRC\} size=\{SHELF_MARK\} fallback="WINDOW" \/>/, 'the window key is the globe slot, WINDOW until drawn');
assert.ok(corner.indexOf('<span ref={slot} className="contents" />') < corner.indexOf('data-restore-window'), 'the room key first, the window key after');
assert.match(corner, /useEdgeReserve\(shelf, '--stream-box', true\)/, 'the page window keeps clear of the whole shelf');
const watch = read('app/components/WatchWindow.tsx');
// Updated on purpose 2026-11-16 (Luke's ROOMFIX list, item 7: "collapsing the room goes to a small button above the player
// like before, not PIP"): two room keys go on the shelf again, `[ ▲ ROOM ]` (your room, shut or folded) and a folded live
// room's ROOM :: LIVE (`FoldedRoomKey`). Both are drawn onto the shelf; neither sits on the spot by itself.
assert.equal((watch.match(/useSyncExternalStore\(subscribeToCornerSlot, cornerSlot, noCornerSlot\)/g) ?? []).length, 2, '[ ▲ ROOM ] and ROOM :: LIVE go on the shelf');
assert.doesNotMatch(watch, /function UpBox/, 'the old fixed tile is not back');
assert.doesNotMatch(watch, /className="fixed z-50 frame bg-sun-pale p-0\.5"/, 'neither sits on the spot by itself any more');
assert.doesNotMatch(watch, /useEdgeReserve/, 'and the shelf, not each key, keeps the window clear');
// R1201-33: both room keys are the TV slot (`mark-tv`, the same drawing as the bar's stream key), ROOM until drawn; the
// folded room's key keeps its state word (LIVE, PRIVATE, ENDED) beside the TV.
assert.equal((watch.match(/<ArtMark src=\{TV_SRC\} size=\{SHELF_MARK\} fallback="ROOM" \/>/g) ?? []).length, 2, 'both room keys are the TV, ROOM until drawn');
assert.match(watch, /\{live \? state : 'ENDED'\}/, 'the folded key still says how the room is');
assert.doesNotMatch(watch, /\[ ▲ ROOM \]|ROOM :: /, 'the old words are gone');
const shelfLib = read('app/lib/ui/corner-shelf.ts');
assert.match(shelfLib, /TV_SRC = '\/assets\/icons\/tv\.png'/, 'the TV is the mark-tv slot\'s file');
assert.match(shelfLib, /GLOBE_SRC = '\/assets\/icons\/globe\.png'/, 'the globe its own file');
const slots = read('app/lib/ui/art/slots.ts');
assert.match(slots, /id: 'mark-globe'[\s\S]{0,200}path: 'assets\/icons\/globe\.png'[\s\S]{0,60}shown: \[\[24, 24\]\]/, 'the globe has its slot, 48 x 48 shown at 24');
assert.match(read('next.config.ts'), /"globe"/, 'and the build watches for it, so a guest\'s page never asks for a missing file');

console.log('hide window: put away, remembered, marked before paint, brought back from the corner shelf: OK');
