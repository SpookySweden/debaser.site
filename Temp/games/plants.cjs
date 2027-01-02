/**
 * A FAULT FOR EACH CLAIM of scripts/drive-games.cjs: plants one in the code, runs the part that should see it, and wants that very claim
 * red. The code is put back afterwards. Each needs a server of its own, so at GitHub, side by side:
 *
 *   node Temp/games/plants.cjs --list
 *   node scripts/fleet.cjs GAMES-PLANTS --single -- "node Temp/games/plants.cjs tab-focus esc-shuts" "node Temp/games/plants.cjs ..." ...
 */
const { spawnSync } = require('node:child_process');
const { readFileSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');

const ROOT = join(__dirname, '..', '..');
const GAME = 'app/lib/games/background-game.ts';
const KEYS = 'app/lib/games/game-keys.ts';
const FRAME = 'app/components/games/GameFrame.tsx';
const EDGE = 'app/components/dock/FootHideEdge.tsx';
const SLOT = 'app/lib/ui/backdrop-slot.ts';

/** name: [the part, words of the claim that must be red, [file, what stands there, what is planted]...] */
const PLANTS = {
  'sky-anew': ['whole', 'the very same sky goes on', [GAME, `playBackdrop(id === 'cyclical' ? 'cyclical' : null);`, `playBackdrop('sand');`]],
  'site-in-sight': ['whole', 'the whole site is out of sight', ['app/globals.css', `html[data-game-away] [data-bars-foot] > .bars-slot[data-bar-floating] * {\n  visibility: hidden !important;`, `html[data-game-away] [data-bars-foot] > .bars-slot[data-bar-floating] * {\n  visibility: inherit;`]],
  'tab-focus': ['whole', 'exactly as it was', [KEYS, `if (had?.isConnected === true && document.activeElement !== had) had.focus({ preventScroll: true });`, ``]],
  'line-stays': ['whole', 'the line goes by itself', ['app/components/games/GameBackground.tsx', `const LINE_MS = 7000;`, `const LINE_MS = 70000;`]],
  'screen-stays': ['whole', 'no game, no full screen', [GAME, `if (!before.full) leaveSiteFullscreen();`, ``]],
  'f11-closes': ['whole', 'the game stays', [KEYS, `if (means === 'screen') toggleGameScreen();`, `if (means === 'screen') { toggleGameScreen(); if (!siteLifted()) return true; liftSite(false); }`]],
  'writes-over': ['other', 'is not written over', [SLOT, `  if (backdropState() !== was) for (const listener of wornListeners) listener();`, `  if (id !== null) window.localStorage.setItem(STORAGE_KEY, id);\n  if (backdropState() !== was) for (const listener of wornListeners) listener();`]],
  'screen-forgets': ['other', 'it is full after it', [GAME, `if (!before.full) leaveSiteFullscreen();`, `leaveSiteFullscreen();`]],
  'window-forgets': ['other', 'and is back after it', [GAME, `if (before.window) openBackdropWindow();\n    else closeBackdropWindow();`, `closeBackdropWindow();`]],
  'esc-shuts': ['small', 'shut none of the windows', [GAME, `    return facts.settings ? 'shut settings' : 'settings';`, `    return null;`], ['app/components/DockWindow.tsx', `  if (gameRunning()) return;`, ``]],
  'small-last': ['small', 'nothing else: the settings stay shut', [GAME, `    if (facts.small) return 'pass';`, ``]],
  'esc-held': ['small', 'ESC held down is one press', [GAME, `    if (facts.repeat) return 'hold';\n    return facts.settings`, `    return facts.settings`]],
  'edge-button': ['foot', 'with a button held it does not rise', [EDGE, ` || (siteLifted() && event.buttons !== 0)`, ``]],
  'edge-passing': ['foot', 'only passes along it', [EDGE, `if (siteLifted() && Math.abs(event.movementX) + Math.abs(event.movementY) > 2) rest(event);`, ``]],
  'folds-unseen': ['foot', 'not folded away unseen', ['app/components/dock/Dock.tsx', `    if (!there) press[key]();`, `    press[key]();`]],
  'opens-unseen': ['foot', 'the site comes back with MEDIA open', ['app/components/dock/Dock.tsx', `    if (!siteLifted() || key === 'player') {`, `    if (key !== undefined) {`], ['app/components/DockWindow.tsx', `    if (!ofGame) siteOpened();`, ``], [KEYS, `getComputedStyle(each).visibility === 'hidden')) showSite();`, `false)) showSite();`]],
  'tab-writing': ['states-writing', 'each where it should lead', [GAME, `if (facts.key !== 'Tab' || facts.picture || facts.writing) return null;`, `if (facts.key !== 'Tab' || facts.picture) return null;`]],
  'never-waits': ['rounds', 'it waits and says PAUSED', [FRAME, `if (ready.current) frame.current?.contentWindow?.postMessage({ game: covered ? 'cover' : 'play' }, window.location.origin);`, ``]],
  'never-asks': ['rounds', 'closing asks once', [GAME, `  if (!now.online || now.asks) {`, `  if (now.id !== null) {`]],
  'frame-keys': ['rounds', 'ESC from inside the frame', [FRAME, `if (said.rounds === 'key' && typeof said.key === 'string') {`, `if (said.rounds === 'never') {`]],
  'says-nothing': ['rounds-not', 'the site is back by itself', [FRAME, `if (said.rounds === 'cannot')`, `if (said.rounds === 'never')`]],
  'queue-unseen': ['foot', 'its window open: the site comes back', [KEYS, `if (event.target.closest('[aria-expanded="true"]:not([aria-haspopup])') !== null && event.target.closest('[data-dock]') === null) {`, `if (footAt < 0) {`]],
  'list-stays': ['bar-list', 'ESC shuts that list', [KEYS, ` || shutOpenList()`, ``]],
  'under-the-line': ['whole', 'stand under the browser\'s own line', ['app/components/games/GameKeys.tsx', `return running && full ? BROWSERS_LINE : undefined;`, `return running && full ? undefined : undefined;`]],
  'words-in-rounds': ['rounds', 'none of its words stand in ROUNDS', ['app/globals.css', `html[data-game='rounds'] [data-sandbox-keep],\nhtml[data-game='rounds'] [data-sandbox-keep] * {`, `html[data-game='never'] [data-sandbox-keep] * {`]],
  'bar-list-unseen': ['bar-list', 'the bar\'s own small list is in sight', ['app/components/AboveAnchor.tsx', `data-game-keep={place.ofFoot ? '' : undefined}`, `data-planted=""`], [KEYS, `getComputedStyle(each).visibility === 'hidden')) showSite();`, `false)) showSite();`]],
  'swap-keeps': ['swap', 'the frame is gone', [GAME, `    if (now.frame === frame && now.id !== 'rounds') set({ frame: null });`, ``]],
  'site-hears': ['deaf', 'opens no DOWNLOADS unseen', [KEYS, `      if (siteLifted() && fullscreenBox() === null) keepFromSite(event);`, ``]],
  'no-lock-stuck': ['no-lock', 'opens the settings, in one press', [KEYS, `    if (left && !kept && siteLifted() && !gameSettingsOpen() && !leavingOurselves) {`, `    if (left && kept && siteLifted() && !gameSettingsOpen() && !leavingOurselves) {`]],
  'refusal-unheard': ['no-lock', 'the lock refused: the same by itself', [KEYS, `if (mine === asking) escapeIs('refused');`, `if (mine === asking) escapeIs('ours');`]],
  'f11-opens': ['no-lock', 'the settings do not stay open', [KEYS, `if (event.key === 'F11' && performance.now() - openedAt < LEFT_BY_F11_MS) closeGameSettings();`, ``]],
  'for-all': ['nobody', 'no key in the side panel', ['app/lib/games/games-on.ts', `const FOR_ALL = false;`, `const FOR_ALL: boolean = true;`]],
};

const names = process.argv.slice(2);
if (names[0] === '--list' || names.length === 0) {
  for (const [each, [part, claim]] of Object.entries(PLANTS)) console.log(`${each.padEnd(16)} ${part.padEnd(16)} ${claim}`);
  process.exit(0);
}
const unknown = names.filter((name) => PLANTS[name] === undefined);
if (unknown.length > 0) {
  console.error(`plants: none is called ${unknown}`);
  process.exit(2);
}
/** One after the other, each on code put back. */
for (const name of names) {
const [part, claim, ...edits] = PLANTS[name];
const was = new Map();
try {
  for (const [file, there, planted] of edits) {
    const path = join(ROOT, file);
    const text = readFileSync(path, 'utf8');
    if (!was.has(path)) was.set(path, text);
    const plain = text.replace(/\r\n/g, '\n');
    if (plain.split(there).length !== 2) throw new Error(`${file} does not hold once: ${there.slice(0, 80)}`);
    writeFileSync(path, plain.replace(there, () => planted));
  }
  const run = spawnSync(process.execPath, ['Temp/run-mock-drive.cjs', 'scripts/drive-games.cjs', '--part', part], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26 });
  const red = run.stdout.split('\n').filter((line) => line.startsWith('  BAD '));
  const caught = red.some((line) => line.includes(claim));
  console.log(`${caught ? 'CAUGHT' : 'NOT CAUGHT'} ${name} (${part}): ${claim}`);
  for (const line of red) console.log(line.slice(0, 400));
  if (!caught) console.log(run.stdout.slice(-3000), run.stderr.slice(-1500));
  if (!caught) process.exitCode = 1;
} catch (error) {
  console.error(`plants: ${error.message}`);
  process.exitCode = 2;
} finally {
  for (const [path, text] of was) writeFileSync(path, text);
}
}
