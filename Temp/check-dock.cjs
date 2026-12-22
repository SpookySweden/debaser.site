/*
 * THE DOCK (SPEC-dock.md, R1202-12; Luke, 2026-12-02): the centred dock's buttons, their fixed order, hiding and ticking on,
 * how the ticks are saved with the modules, and the dock standing where the corner shelf and the folded player tile were.
 *   npx tsc app/lib/ui/dock.ts app/lib/ui/dock-live.ts app/lib/ui/modules.ts --rootDir app --outDir Temp/dock-out --module commonjs --target es2020 --moduleResolution node --jsx react-jsx --skipLibCheck --esModuleInterop --strictNullChecks
 *   npx tsc app/lib/ui/themes.ts app/lib/ui/colour.ts --outDir Temp/themes-out --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop
 *   npx tsc app/components/dock/DockMount.tsx app/components/MusicPlayerProvider.tsx app/components/WindowKey.tsx --rootDir app --outDir Temp/dock-render --module commonjs --target es2020 --moduleResolution node --jsx react-jsx --skipLibCheck --esModuleInterop
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
// Git may hand any file back with Windows line ends; the asserts read plain ones.
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8').replace(/\r\n/g, '\n');
const dock = require('./dock-out/lib/ui/dock.js');
const live = require('./dock-out/lib/ui/dock-live.js');
const modules = require('./dock-out/lib/ui/modules.js');

const keys = (choices) => dock.dockShown(choices).map((def) => def.key);
const def = (key) => dock.DOCK.find((candidate) => candidate.key === key);

// 1. The order (Luke: "Fixed + hideable"): the core six, then MODULES, on a first visit.
assert.deepEqual(keys(undefined), ['os', 'room', 'player', 'media', 'forum', 'account', 'modules'], 'a first visit: the core six and MODULES, in order');
assert.equal(def('os').label, 'OS', 'WINDOW is called OS now ("rename window to "os"")');

// 2. Any core button hides, and the rest keep their places.
let choices = dock.withDockTick(undefined, def('room'), false);
assert.deepEqual(choices, { room: false }, 'only the change is kept');
assert.deepEqual(keys(choices), ['os', 'player', 'media', 'forum', 'account', 'modules'], 'ROOM hidden, the others in order');
choices = dock.withDockTick(choices, def('room'), true);
assert.deepEqual(choices, {}, 'back on: nothing left to remember');

// 3. MODULES never goes: it is the way back to the ticks.
assert.deepEqual(dock.withDockTick(undefined, def('modules'), false), {}, 'MODULES can\'t be unticked');
assert.ok(keys({ modules: false }).includes('modules'), 'even a stored "off" leaves it on');
assert.deepEqual(dock.parseDockChoices({ modules: false }), {}, 'and is never read back');

// 4. Extras ("modulos, to select more") start off and stand after MODULES in the list's order, not the order ticked.
choices = dock.withDockTick(undefined, def('search'), true);
choices = dock.withDockTick(choices, def('comms'), true);
assert.deepEqual(keys(choices).slice(-3), ['modules', 'comms', 'search'], 'extras after MODULES, in the list\'s order');
for (const extra of ['comms', 'users', 'arcade', 'files', 'leaguebot', 'search']) assert.ok(def(extra) && !def(extra).core, `${extra} is an extra the ROW part offers`);

// 5. Read back through one door: unknown keys, non-booleans and no-change values are dropped.
assert.deepEqual(dock.parseDockChoices({ room: false, search: true, bogus: true, os: 'x', media: true }), { room: false, search: true }, 'only real changes survive');
assert.deepEqual(dock.parseDockChoices(null), {});
assert.deepEqual(dock.parseDockChoices(['room']), {});

// 6. Saved with the modules (SPEC-dock.md: no database change): the dock rides in `user_modules.choices`.
assert.deepEqual(modules.parseModuleChoices({ on: {}, colours: {} }), { on: {}, colours: {} }, 'nobody\'s dock changed: no dock field at all');
assert.deepEqual(modules.parseModuleChoices({ on: {}, colours: {}, dock: { room: false, search: true, nope: 1 } }).dock, { room: false, search: true }, 'the dock\'s ticks read back');
assert.deepEqual(modules.withTick({ on: {}, colours: {}, dock: { room: false } }, modules.MODULES[0], true).dock, { room: false }, 'ticking a module keeps the dock\'s ticks');
// The table's constraint: a jsonb object under 2048 bytes (20261106115110_user_modules.sql). Everything changed at once still fits.
const everything = { on: {}, colours: {}, dock: {} };
for (const module of modules.MODULES) {
  everything.on[module.key] = !module.startsOn;
  everything.colours[module.key] = 'emerald';
}
for (const button of dock.DOCK) if (!button.always) everything.dock[button.key] = !button.core;
assert.ok(Buffer.byteLength(JSON.stringify(everything)) < 1500, `every tick and colour changed still fits the row (${Buffer.byteLength(JSON.stringify(everything))} bytes)`);

// 7. What the room keys hand the dock: the folded room's word, told once.
let heard = 0;
const off = live.subscribeToDockRoom(() => {
  heard += 1;
});
live.setDockRoomFolded({ live: true, state: 'PRIVATE', label: 'MY ROOM' });
live.setDockRoomFolded({ live: true, state: 'PRIVATE', label: 'MY ROOM' });
assert.equal(heard, 1, 'the same word again is no news');
assert.equal(live.dockRoomState().folded.state, 'PRIVATE');
live.setDockRoomDoor('shut');
assert.equal(live.dockRoomState().door, 'shut');
assert.equal(live.dockRoomState().folded.label, 'MY ROOM', 'the door and the folded word are kept apart');
live.setDockRoomFolded(null);
live.setDockRoomDoor(null);
off();
// Where BARR's question stands while the bar is folded: each move of the dock's PLAYER is told, so the player draws the
// question afresh over it (the player is drawn before the dock; a question waiting on load measured nothing otherwise).
let moved = 0;
const unhear = live.subscribeToDockPlayerAnchor(() => {
  moved += 1;
});
const tileElement = {};
const before = live.dockPlayerAnchorVersion();
live.setDockPlayerAnchor(tileElement);
live.setDockPlayerAnchor(tileElement);
assert.equal(live.dockPlayerAnchor.current, tileElement);
assert.equal(moved, 1, 'the same button again is no news');
assert.equal(live.dockPlayerAnchorVersion(), before + 1, 'a new place, a new version');
live.setDockPlayerAnchor(null);
assert.equal(moved, 2);
unhear();

// 8. The wiring: one dock, where the shelf and the folded tile were.
const layout = read('app/layout.tsx');
assert.ok(layout.includes("import DockMount from './components/dock/DockMount';"), 'the dock is drawn in the layout');
assert.ok(layout.indexOf('<MusicPlayer />') < layout.indexOf('<DockMount />'), 'once, after the player (its script measures the bar)');
// No jump on load (SPEC-dock.md, Fixed): the reserves written before the first paint, the dock unseen until it has woken.
const mount = read('app/components/dock/DockMount.tsx');
assert.doesNotMatch(mount, /'use client'/, 'the mount is drawn on the server, so its script runs as the page arrives');
assert.match(mount, /<Dock \/>\s*<script dangerouslySetInnerHTML=\{\{ __html: DOCK_RESERVE_SCRIPT \}\} \/>/, 'the script straight after the dock');
const fakeDock = { getBoundingClientRect: () => ({ top: 581, height: 80 }) };
const fakeBar = { getBoundingClientRect: () => ({ top: 674, height: 94 }) };
const runScript = (short, hides = false) => {
  const reserved = new Map();
  const asked = [];
  const source = mount.match(/DOCK_RESERVE_SCRIPT = `([^`]+)`/)[1].replace('${DOCK_SHORT_SCREEN}', dock.DOCK_SHORT_SCREEN);
  new Function('document', 'window', source)(
    { documentElement: { hasAttribute: (name) => hides && name === 'data-foot-hide', style: { setProperty: (name, value) => void reserved.set(name, value) } }, querySelector: (selector) => (selector === '[data-dock]' ? fakeDock : fakeBar) },
    { innerHeight: 768, matchMedia: (query) => (asked.push(query), { matches: short }) },
  );
  return { reserved, asked };
};
const tall = runScript(false);
assert.equal(tall.reserved.get('--music-top'), '94px', 'it writes how far up the bar reaches, as use-edge-reserve does');
assert.equal(tall.reserved.get('--stream-box'), '187px', 'and, on a tall screen, how far up the dock reaches');
const shortRun = runScript(true);
assert.deepEqual(shortRun.asked, ['(max-height: 800px)'], 'it asks whether the screen is short');
assert.equal(shortRun.reserved.get('--music-top'), '94px', 'a short screen still gets the bar\'s reach');
assert.equal(shortRun.reserved.has('--stream-box'), false, 'but no room kept for the tucked dock');
// THE FOOT HIDES (Luke, 2026-12-22; app/lib/ui/foot-hide.ts): hiding, both reserves are 0 from the first paint.
const hiding = runScript(false, true);
assert.equal(hiding.reserved.get('--music-top'), '0px', 'the foot hiding: no room kept for the bar');
assert.equal(hiding.reserved.get('--stream-box'), '0px', 'nor for the dock');
assert.match(layout, /footHideBootScript\(\)/, 'its mark is on <html> before the first paint');
assert.doesNotMatch(layout, /CornerShelf/, 'the corner shelf is gone');
assert.equal(fs.existsSync(path.join(ROOT, 'app/components/CornerShelf.tsx')), false, 'and its file');
const component = read('app/components/dock/Dock.tsx');
// Updated on purpose 2026-12-04 (Luke: "Tuck away (A)"): on a tall screen; a short one tucks the dock away (8b).
assert.match(component, /useEdgeReserve\(dock, '--stream-box', !short\)/, 'the page window\'s foot keeps clear of it');
assert.match(component, /useEdgeReserve\(dock, '--music-top', player\.folded\)/, 'folded, it says how far up the player\'s place reaches');
assert.match(component, /bottom: player\.folded \? '0\.5rem' : 'calc\(var\(--held-music-top, var\(--music-top, 0px\)\) \+ 0\.5rem\)', left: '50%'/, 'centred: on the edge, or just above the bar');
for (const hook of ['data-room-shelf-key', 'data-own-room-door', 'data-restore-window', 'data-corner-shelf']) {
  assert.ok(component.includes(hook), `the old ${hook} hook rides on the dock, so the drives still find it`);
}
assert.match(component, /os: \(\) => setSiteHidden\(!hidden\)/, 'OS is the old WINDOW key: shows or puts away the site window');
assert.match(component, /player: \(\) => setBarOpen\(player\.folded\)/, 'PLAYER opens the folded bar, and folds an open one');
assert.match(component, /if \(roomOpen && !watch\.collapsed\) collapseWatch\(\);\s*else if \(roomOpen\) expandWatch\(\);\s*else if \(ownRoomId !== null\) openWatch/, 'ROOM folds an open room, brings back a folded one, opens yours');
assert.match(component, /aria-pressed=\{on\}/, 'a tile says whether its window is open');
assert.match(component, /type="button"/);
assert.match(component, /data-surface="window"/, 'a constitution\'s material reaches the plate');
assert.match(component, /requestAnimationFrame\(\(\) => setSettled\(true\)\)/, 'it shows once the page has woken');
assert.match(component, /data-dock-settled=\{settled \? '' : undefined\}/);
const player = read('app/components/MusicPlayer.tsx');
assert.doesNotMatch(player, /ref=\{tile\}|fixed bottom-2 left-2 z-50 frame bg-sun-pale p-0\.5/, 'the player\'s folded tile in the corner is gone');
assert.match(player, /<BarrNotice key=\{dockAnchor\} anchor=\{dockPlayerAnchor\} \/>/, 'BARR\'s question stands over the dock\'s PLAYER while folded, drawn afresh when it moves');
assert.match(player, /const dockAnchor = useSyncExternalStore\(subscribeToDockPlayerAnchor, dockPlayerAnchorVersion, dockPlayerAnchorServerVersion\)/);
assert.match(component, /setDockPlayerAnchor\(showsPlayer \? playerTile\.current : dock\.current\)/, 'the dock says where PLAYER is');
const watch = read('app/components/WatchWindow.tsx');
assert.doesNotMatch(watch, /createPortal\([\s\S]{0,80}data-own-room-door/, 'the room keys draw nothing of their own');
assert.match(watch, /setDockRoomDoor\(on \? 'shut' : null\)/, 'your room\'s door is handed to the dock');
assert.match(watch, /setDockRoomFolded\(\{ live, state, label \}\)/, 'and a folded room\'s word');
const window = read('app/components/ModulesWindow.tsx');
assert.match(window, /<DockRow \/>/, 'MODULES has its ROW part');
assert.match(window, /dock: withDockTick\(choices\.dock, def, !on\)/, 'each tick saved with the modules');
assert.match(window, /disabled=\{def\.always === true\}/, 'MODULES\' own tick can\'t be pressed off');
const css = read('app/globals.css');
const motion = css.slice(css.indexOf('@media (prefers-reduced-motion: no-preference) {\n  .dock-slot'));
assert.match(motion, /animation: dock-rise 160ms steps\(2, jump-none\)/, 'the rise is in whole frames, and only for those who allow motion');
assert.match(css, /\.dock-slot:hover \.dock-tile/, 'the pointer is read on the slot, which never moves');

// 8b. Short screens (Luke, 2026-12-04: "Tuck away (A)"): under 800 px tall the dock is a lip that takes no room. One height in
// three places: the tuck in globals.css, the dock's reserve (Dock.tsx) and its pre-paint script (DockMount.tsx).
{
  assert.equal(dock.DOCK_SHORT_SCREEN, '(max-height: 800px)', 'a short screen is under 800 px tall');
  const tuck = css.slice(css.indexOf('/* THE DOCK, short screens'));
  assert.match(tuck, /@media \(max-height: 800px\) \{\n  \.dock \{[\s\S]*?transform: translateY\(calc\(\(100% - var\(--dock-lip\) \+ var\(--dock-gap\)\) \* var\(--dock-fold\)\)\);[\s\S]*?clip-path: inset\(var\(--dock-shadow-room\) var\(--dock-shadow-room\) calc\(\(100% - var\(--dock-lip\) \+ var\(--dock-gap\)\) \* var\(--dock-fold\) - var\(--dock-gap\)\) var\(--dock-shadow-room\)\);/, 'tucked: it slides down to its lip, the rest cut away');
  assert.match(tuck, /--dock-shadow-room: calc\(var\(--spacing\) \* -9\);/, 'and the cut stands off the other three sides, so a constitution\'s shadow shows (code review, 2026-12-04)');
  assert.match(tuck, /\.dock:hover,\n  \.dock:has\(:focus-visible\) \{\n    --dock-fold: 0;\n  \}/, 'pointed at or tabbed into, it unfolds');
  assert.match(tuck, /@media \(max-height: 800px\) and \(prefers-reduced-motion: no-preference\) \{[\s\S]*?animation: dock-unfold 160ms steps\(3, jump-none\)/, 'in whole frames, only for those who allow motion');
  assert.match(component, /window\.matchMedia\(DOCK_SHORT_SCREEN\)/, 'the dock reads the same height');
  assert.match(component, /useEdgeReserve\(dock, '--stream-box', !short\)/, 'and on a short screen keeps no room from the windows');
  const mount = read('app/components/dock/DockMount.tsx');
  assert.match(mount, /if\(window\.matchMedia\('\$\{DOCK_SHORT_SCREEN\}'\)\.matches\)return;var k=d\.getBoundingClientRect\(\)/, 'nor does its pre-paint script');
}

// 9. The dock as the server draws it (the first paint): the real DockMount, with the player's provider stubbed (a real one
// mounts an audio element) and a stub router, as check-audio does.
{
  const React = require('react');
  const { renderToStaticMarkup } = require('react-dom/server');
  const providerPath = require.resolve('./dock-render/components/MusicPlayerProvider.js');
  require.cache[providerPath] = { id: providerPath, filename: providerPath, loaded: true, exports: { __esModule: true, default: ({ children }) => children, useMusicPlayer: () => ({ playing: false, barrAsk: null }) } };
  const DockMount = require('./dock-render/components/dock/DockMount.js').default;
  const { AppRouterContext } = require('next/dist/shared/lib/app-router-context.shared-runtime.js');
  const router = { push: () => undefined, replace: () => undefined, refresh: () => undefined, back: () => undefined, forward: () => undefined, prefetch: () => undefined };
  const { PathnameContext } = require('next/dist/shared/lib/hooks-client-context.shared-runtime.js');
  const html = renderToStaticMarkup(
    React.createElement(AppRouterContext.Provider, { value: router }, React.createElement(PathnameContext.Provider, { value: '/forum' }, React.createElement(DockMount))),
  );
  const drawn = [...html.matchAll(/data-dock-key="([a-z]+)"/g)].map((match) => match[1]);
  assert.deepEqual(drawn, ['os', 'room', 'player', 'media', 'forum', 'account', 'modules'], 'the first paint draws the first-visit set, in order');
  assert.match(html, /<nav aria-label="DOCK"/, 'one named dock');
  assert.doesNotMatch(html, /data-dock-settled/, 'drawn unseen: it shows only once the page has woken and read your set');
  assert.ok(html.indexOf('data-dock=') < html.indexOf('<script>') && html.includes('--stream-box'), 'its reserve script follows it');
  assert.deepEqual([...html.matchAll(/aria-pressed="true"[^>]*data-dock-key="([a-z]+)"/g)].map((match) => match[1]), ['os', 'player'], 'on the board: the site window (OS) and the open bar (PLAYER) are lit, nothing else (FORUM lights only while its own window is open, step 4)');
  // THE MARKS on the dock (step 2, "Yes, the row too"): every tile carries a pixel-block mark, 24 px square, and no glyph.
  const tiles = html.split('data-dock-key="').slice(1);
  for (const tile of tiles) {
    const key = tile.slice(0, tile.indexOf('"'));
    const body = tile.slice(0, tile.indexOf('</button>'));
    assert.match(body, /<svg aria-hidden="true" class="pixel-mark" width="24" height="24"[^>]*data-pixel-mark=""/, `the ${key} tile carries its pixel mark, 24 px square`);
    for (const glyph of dock.DOCK.map((entry) => entry.glyph)) assert.ok(!body.includes(`>${glyph}<`), `and not its old glyph ${glyph}`);
  }
}

// 10. THE MARKS (SPEC-dock.md step 2; art.md, "The window keys' and the dock's pixel-block marks"): plain blocks on a pixel grid.
{
  const marks = require('./dock-render/lib/ui/art/pixel-marks.js');
  // The builder, on a mark small enough to check by hand: an L of three blocks in a 3 x 3 square.
  const l = marks.buildMark(['#.', '##'], 3);
  const cells = (list) => list.map(([x, y]) => `${x},${y}`).sort();
  assert.equal(l.size, 4, 'the box is the square and one block for the shadow');
  assert.deepEqual(cells(l.ink), ['0,0', '0,1', '1,1'], 'the ink is the grid, centred (a 2 x 2 grid in a 3 x 3 square starts at 0,0)');
  assert.deepEqual(cells(l.glintTop), ['0,0', '1,1'], 'the glint runs along each top edge with nothing above it');
  assert.deepEqual(cells(l.glintLeft), ['0,0', '0,1'], 'and each left edge with nothing to its left');
  assert.deepEqual(cells(l.shade), ['1,2', '2,2'], 'the shadow is the mark one block down and right, where it misses its own ink');
  assert.deepEqual(cells(marks.buildMark(['#'], 3).ink), ['1,1'], 'a smaller mark sits in the middle of its square');
  assert.throws(() => marks.buildMark(['####'], 3), /bigger than its 3x3 grid/, 'a mark too big for its square is refused');
  // Every key and dock mark fits its square, draws something, and no two are the same drawing.
  const families = [
    ['key', marks.KEY_MARKS, marks.KEY_GRID, ['close', 'fold', 'fill', 'restore', 'detach', 'screen', 'unscreen']],
    ['dock', marks.DOCK_MARKS, marks.DOCK_GRID, dock.DOCK.map((entry) => entry.key)],
  ];
  for (const [family, grids, grid, ids] of families) {
    assert.deepEqual(Object.keys(grids).sort(), [...ids].sort(), `a ${family} mark for each ${family === 'key' ? 'window key' : 'dock button'}`);
    const seen = new Set();
    for (const id of ids) {
      const built = marks.buildMark(grids[id], grid);
      assert.ok(built.ink.length >= 6, `${family} ${id} draws something`);
      assert.ok(grids[id].every((row) => /^[#.]+$/.test(row)), `${family} ${id} is only blocks and gaps`);
      const shape = cells(built.ink).join(' ');
      assert.ok(!seen.has(shape), `${family} ${id} is its own drawing`);
      seen.add(shape);
    }
  }
  // Each mark is a slot Luke's drawing replaces: one in slots.ts at its file, the build looks for that file.
  const slots = read('app/lib/ui/art/slots.ts');
  const config = read('next.config.ts');
  for (const file of marks.MARK_FILES) {
    const slot = slots.slice(slots.indexOf(`path: '${file.slice(1)}'`) - 200, slots.indexOf(`path: '${file.slice(1)}'`) + 120);
    assert.ok(slots.includes(`path: '${file.slice(1)}'`), `${file} has its art slot`);
    assert.match(slot, file.includes('/key-') ? /shown: \[\[16, 16\]\],\s*k: 2,/ : /shown: \[\[24, 24\]\],\s*k: 2,/, `${file}'s slot is the size the mark is shown at`);
    const name = file.match(/\/(key|dock)-([a-z]+)\.png$/);
    assert.ok(name !== null && new RegExp(`\\[[^\\]]*"${name[2]}"[^\\]]*\\]\\.map\\(\\(name\\) => \`/assets/marks/${name[1]}-\\$\\{name\\}\\.png\`\\)`).test(config), `${file} is in the build's list of drawings to look for (next.config.ts)`);
  }
  assert.equal(marks.dockMarkFile('os'), '/assets/icons/globe.png', 'OS keeps its globe slot (R1201-33)');
  assert.equal(marks.dockMarkFile('room'), '/assets/icons/tv.png', 'ROOM keeps its TV slot');
  // The exception is Luke's, word for word, and only for these marks.
  const art = read('.claude/rules/art.md');
  for (const words of ['"Pixel-block marks, swappable (Recommended)"', '"Yes, the row too (Recommended)"', 'This widens your exception from the window keys to the row buttons, and only those.', 'Only those marks; nothing else is made that way; never a character, never a scene.']) {
    assert.ok(art.includes(words), `art.md holds ${words.slice(0, 50)}`);
  }
}

// 11. THE WINDOW KEYS (step 2; Luke: "have them pop out somewhat sometimes of the window", "Only when pointed at").
{
  const React = require('react');
  const { renderToStaticMarkup } = require('react-dom/server');
  const { WindowKey, WindowKeys } = require('./dock-render/components/WindowKey.js');
  // (A check has no build, so it can't know the drawings are missing and React adds their preloads first; the site's build
  // does know, `artNotDrawn`, and asks for none.)
  const html = renderToStaticMarkup(
    React.createElement(WindowKeys, null, React.createElement(WindowKey, { mark: 'fold', 'aria-label': 'Fold T away' }), React.createElement(WindowKey, { mark: 'close', 'aria-label': 'Close T' })),
  ).replace(/^(<link rel="preload"[^>]*\/>)+/, '');
  assert.match(html, /^<span class="window-keys relative z-10" data-window-keys=""><span class="window-keys-tab"><button/, 'the keys ride on a tab inside a box of their own');
  assert.match(html, /<button type="button" aria-label="Close T" data-window-key="close" class="window-key key hit [^"]*"><span aria-hidden="true"[^>]*>.*<svg aria-hidden="true" class="pixel-mark" width="16" height="16"/, 'a key is a real button named by its full word, carrying its 16 px pixel mark');
  assert.equal((html.match(/<button/g) ?? []).length, 2, 'one button per key');
  assert.doesNotMatch(html, /\[ (×|_|□|❐) \]/, 'no bracket words left');
  const dockWindow = read('app/components/DockWindow.tsx');
  const popout = read('app/components/PopoutWindow.tsx');
  const windowKey = read('app/components/WindowKey.tsx');
  for (const [name, source, wanted] of [['DockWindow', dockWindow, ['detach', 'fold', "live.restore === null ? 'fill' : 'restore'", 'close']], ['PopoutWindow', popout, ['close']]]) {
    assert.match(source, /<WindowKeys>[\s\S]*<\/WindowKeys>/, `${name}'s keys sit in WindowKeys`);
    for (const mark of wanted) assert.ok(source.includes(mark.includes("'") ? `mark={${mark}}` : `mark="${mark}"`), `${name} has its ${mark} key`);
    // The old keys were their own JSX text line or a string ('[ □ ]'); doc comments may still name them.
    assert.doesNotMatch(source, /^\s*(\[ (×|_) \]|⇲)\s*$|'\[ (□|❐) \]'/m, `${name} has no bracket keys left`);
  }
  assert.match(dockWindow, /aria-label=\{`Close \$\{title\}`\}/, 'the close key keeps its full name, so the drives and screen readers still find it');
  const css = read('app/globals.css');
  const block = css.slice(css.indexOf('/* THE MARKS and THE WINDOW KEYS'));
  assert.match(block, /\.window-keys:hover \.window-keys-tab,\n\.window-keys:has\(:focus-visible\) \.window-keys-tab \{/, 'the tab pops out when pointed at or tabbed into, read on the box that never moves');
  const still = block.slice(0, block.indexOf('@media (prefers-reduced-motion: no-preference)'));
  assert.doesNotMatch(still, /transform|animation/, 'outside the motion query nothing moves');
  const moving = block.slice(block.indexOf('@media (prefers-reduced-motion: no-preference)'));
  assert.match(moving, /animation: window-keys-rise 180ms steps\(3, jump-none\) 1 forwards/, 'it rises in whole frames, only for those who allow motion');
  assert.match(moving, /@keyframes window-keys-rise \{[\s\S]*?50% \{\s*transform: translateY\(calc\(var\(--spacing\) \* -5\)\);[\s\S]*?100% \{\s*transform: translateY\(calc\(var\(--spacing\) \* -4\)\);/, 'up past the top edge, overshooting then settling');
  assert.match(moving, /\.window-keys-tab \.window-key:is\(:hover, :focus-visible\):not\(:active\) \{\s*animation: window-key-lift/, 'the pointed key lifts further');
  // "Somewhat sometimes": no rise for a window pushed up under the top bar (drive-dock proves where the keys then stand).
  assert.match(moving, /\.window-keys:not\(\[data-keys-stay\]\):hover \.window-keys-tab,\s*\.window-keys:not\(\[data-keys-stay\]\):has\(:focus-visible\) \.window-keys-tab \{\s*animation: window-keys-rise/, 'the rise is only for keys with room above them');
  assert.match(windowKey, /onPointerEnter=\{roomToRise\} onFocus=\{roomToRise\}/, 'the room is measured as the pointer or the keyboard arrives');
  assert.match(windowKey, /toggleAttribute\('data-keys-stay', box\.getBoundingClientRect\(\)\.top - ceiling < KEYS_RISE_ROOM\)/, 'from the keys\' box to the top bar\'s foot');
  assert.match(windowKey, /className="window-keys relative z-10"/, 'the keys stand above the window\'s resize grips');
  const tab = block.match(/\.window-keys-tab \{([^}]*)\}/)[1];
  assert.match(tab, /margin: calc\(var\(--spacing\) \* -1\) calc\(var\(--spacing\) \* -1\.5\);\s*padding: calc\(var\(--spacing\) \* 1\) calc\(var\(--spacing\) \* 1\.5\);/, 'the tab\'s padding is cancelled by its margin: it takes no room');
  const key = block.match(/\.window-key \{([^}]*)\}/)[1];
  assert.match(key, /margin-block: calc\(var\(--spacing\) \* -0\.5\);\s*padding: calc\(var\(--spacing\) \* 0\.5\);/, 'a key overhangs the title line\'s padding: the line keeps its height');
  // Contrast, check-focus-ring's way (SPEC-dock.md, Fixed: "contrast 3:1 in all 19 themes"): the mark at rest (the key's ink on
  // the window's colour), pointed at (the window's colour on the ink) and pressed (the plate ink on bubble).
  const { contrastRatio } = require('./themes-out/colour.js');
  const { THEMES } = require('./themes-out/themes.js');
  assert.equal(THEMES.length, 21, 'all 21 themes');
  const short = [];
  for (const theme of THEMES) {
    for (const [ink, ground, when] of [['accent-ink', 'sun-pale', 'at rest'], ['paper', 'accent-ink', 'pointed at'], ['ink-plate', 'bubble', 'pressed'], ['ink', 'sun-pale', 'the raised tab\'s edge']]) {
      const ratio = contrastRatio(theme.tokens[ink], theme.tokens[ground]);
      if (!(ratio >= 3)) short.push(`${theme.id} ${when}: ${ink} on ${ground} ${ratio.toFixed(2)}:1`);
    }
  }
  assert.deepEqual(short, [], 'every key mark reads at 3:1 or better in every theme');
  assert.doesNotMatch(block, /\.window-key:focus-visible \{[^}]*outline/, 'its keyboard ring is the house ring every key wears, not one of its own');
  const materials = read('app/theme/constitution.css');
  for (const material of ['glass', 'bevel', 'plastic', 'phosphor', 'blueprint', 'riso', 'dithered']) {
    assert.match(materials, new RegExp(`html\\[data-constitution='${material}'\\] \\.pixel-mark`), `${material} gives the marks its own material`);
  }
}

console.log('dock: fixed order, hideable, MODULES always, extras after it, saved with the modules, where the shelf was: OK');
