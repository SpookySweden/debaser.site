/*
 * THE DOCK (SPEC-dock.md, R1202-12; Luke, 2026-12-02): the centred dock's buttons, their fixed order, hiding and ticking on,
 * how the ticks are saved with the modules, and the dock standing where the corner shelf and the folded player tile were.
 *   npx tsc app/lib/ui/dock.ts app/lib/ui/dock-live.ts app/lib/ui/modules.ts --rootDir app --outDir Temp/dock-out --module commonjs --target es2020 --moduleResolution node --jsx react-jsx --skipLibCheck --esModuleInterop --strictNullChecks
 *   npx tsc app/components/dock/DockMount.tsx app/components/MusicPlayerProvider.tsx --rootDir app --outDir Temp/dock-render --module commonjs --target es2020 --moduleResolution node --jsx react-jsx --skipLibCheck --esModuleInterop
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
const reserved = new Map();
const fakeDock = { getBoundingClientRect: () => ({ top: 581, height: 80 }) };
const fakeBar = { getBoundingClientRect: () => ({ top: 674, height: 94 }) };
new Function('document', 'window', mount.match(/DOCK_RESERVE_SCRIPT = `([^`]+)`/)[1])(
  { documentElement: { style: { setProperty: (name, value) => void reserved.set(name, value) } }, querySelector: (selector) => (selector === '[data-dock]' ? fakeDock : fakeBar) },
  { innerHeight: 768 },
);
assert.equal(reserved.get('--music-top'), '94px', 'it writes how far up the bar reaches, as use-edge-reserve does');
assert.equal(reserved.get('--stream-box'), '187px', 'and how far up the dock reaches');
assert.doesNotMatch(layout, /CornerShelf/, 'the corner shelf is gone');
assert.equal(fs.existsSync(path.join(ROOT, 'app/components/CornerShelf.tsx')), false, 'and its file');
const component = read('app/components/dock/Dock.tsx');
assert.match(component, /useEdgeReserve\(dock, '--stream-box', true\)/, 'the page window\'s foot keeps clear of it');
assert.match(component, /useEdgeReserve\(dock, '--music-top', player\.folded\)/, 'folded, it says how far up the player\'s place reaches');
assert.match(component, /bottom: player\.folded \? '0\.5rem' : 'calc\(var\(--music-top, 0px\) \+ 0\.5rem\)', left: '50%'/, 'centred: on the edge, or just above the bar');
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
  assert.deepEqual([...html.matchAll(/aria-pressed="true"[^>]*data-dock-key="([a-z]+)"/g)].map((match) => match[1]), ['os', 'player', 'forum'], 'on the board: the site window (OS), the open bar (PLAYER) and FORUM are lit, nothing else');
}

console.log('dock: fixed order, hideable, MODULES always, extras after it, saved with the modules, where the shelf was: OK');
