/*
 * HIDE WINDOW and the key that brings it back (Luke, 2026-11-16): the site window put away and brought back, remembered in
 * this browser, written on <html> before the first paint. Since THE DOCK (SPEC-dock.md, 2026-12-02: "rename window to "os"")
 * the dock's OS button does both, wearing the globe slot; the corner shelf that held the WINDOW key is gone.
 *   npx tsc app/lib/ui/site-hidden.ts app/lib/ui/corner-shelf.ts --rootDir app --outDir Temp/hide-window-out --module commonjs --target es2020 --moduleResolution node --jsx react-jsx --skipLibCheck --esModuleInterop --strictNullChecks
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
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
global.document = { documentElement: { setAttribute: (name, value) => void marks.set(name, value), removeAttribute: (name) => void marks.delete(name) } };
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

// The wiring.
const layout = read('app/layout.tsx');
assert.ok(layout.includes('siteHiddenBootScript()'), 'the boot script runs in <head>');
assert.ok(layout.indexOf('<MusicPlayer />') < layout.indexOf('<DockMount />'), 'the dock is drawn once, beside the player');
const css = read('app/globals.css');
assert.match(css, /html\[data-site-hidden='on'\] \[data-site-window='frame'\] \{\s*display: none;/, 'the stylesheet puts the window away from the mark');
assert.match(css, /html\[data-site-hidden='on'\] \[data-site-window='desk'\] \{\s*pointer-events: none;/, 'and the empty desk lets the pointer through');
const key = read('app/components/FullWindowKey.tsx');
assert.match(key, /onClick=\{\(\) => setSiteHidden\(true\)\}/, 'HIDE WINDOW puts it away');
// Changed on purpose 2026-12-17 (Luke: "make them symbols too"): the fold mark, its words in its name.
assert.match(key, /mark="fold"\s+data-hide-window-key=""\s+aria-label="Hide window"/, 'its mark, and its words for a screen reader');
assert.equal(fs.existsSync(path.join(ROOT, 'app/components/CornerShelf.tsx')), false, 'the corner shelf is gone');
const dock = read('app/components/dock/Dock.tsx');
assert.match(dock, /os: \(\) => setSiteHidden\(!hidden\)/, 'OS puts the window away and brings it back');
assert.match(dock, /hook=\{hidden \? \{ 'data-restore-window': '' \} : \{\}\}/, 'wearing the old WINDOW key\'s hook only while it is away');
assert.match(dock, /name=\{hidden \? 'OS: BRING BACK THE SITE WINDOW' : 'OS: PUT THE SITE WINDOW AWAY'\}/, 'its name says which');
// The globe is Luke's drawing (art.md): a slot, the OS pixel-block mark standing in until the file exists (R1202-12 step 2, art.md's dock exception).
assert.match(dock, /<ArtMark src=\{GLOBE_SRC\} size=\{SHELF_MARK\} fallback=\{pixel\('os'\)\} \/>/,'OS wears the globe slot');
assert.equal((dock.match(/<ArtMark src=\{TV_SRC\}/g) ?? []).length, 2, 'ROOM, and PLAYER while a stream is on, wear the TV slot');
assert.match(dock, /folded\.live \? folded\.state : 'ENDED'/, 'a folded room\'s button still says how the room is');
const watch = read('app/components/WatchWindow.tsx');
assert.doesNotMatch(watch, /function UpBox/, 'the old fixed tile is not back');
assert.doesNotMatch(watch, /useEdgeReserve/, 'the dock, not each key, keeps the window clear');
assert.doesNotMatch(watch, /\[ ▲ ROOM \]|ROOM :: /, 'the old words are gone');
assert.equal(shelf.TV_SRC, '/assets/icons/tv.png', 'the TV is the mark-tv slot\'s file');
assert.equal(shelf.GLOBE_SRC, '/assets/icons/globe.png', 'the globe its own file');
const slots = read('app/lib/ui/art/slots.ts');
assert.match(slots, /id: 'mark-globe'[\s\S]{0,200}path: 'assets\/icons\/globe\.png'[\s\S]{0,60}shown: \[\[24, 24\]\]/, 'the globe has its slot, 48 x 48 shown at 24');
assert.match(read('next.config.ts'), /"globe"/, 'and the build watches for it, so a guest\'s page never asks for a missing file');

console.log('hide window: put away, remembered, marked before paint, brought back by the dock\'s OS button: OK');
