/*
 * MEDIA's CALM / DENSE key and the GRID's arrows, the rules alone, offline:
 *   - two settings; DENSE in every theme, EDITORIAL at CALM
 *   - the old five stops and `density=` links map: minimal and calm to CALM, the rest to DENSE, never an error
 *   - a narrow window steps DENSE down to CALM; the reader's own press wins
 *   - what storage holds is read per theme, old stops carried over, junk dropped
 *   - arrows go where the cards stand, and stay put at the edges
 */
const { spawnSync } = require('node:child_process');
const { join } = require('node:path');
const assert = require('node:assert/strict');

const ROOT = join(__dirname, '..');
const OUT = join(ROOT, 'Temp', 'out-media-density');
const tsc = spawnSync(process.execPath, [join(ROOT, 'node_modules/typescript/bin/tsc'), 'app/lib/web/media-density.ts', 'app/lib/web/grid-arrows.ts', '--outDir', OUT, '--rootDir', 'app', '--module', 'commonjs', '--target', 'es2022', '--lib', 'es2022,dom', '--skipLibCheck'], { cwd: ROOT, encoding: 'utf8' });
if (tsc.status !== 0) {
  console.error(tsc.stdout || tsc.stderr);
  process.exit(1);
}
const d = require(join(OUT, 'lib/web/media-density.js'));
const { moveByPlace } = require(join(OUT, 'lib/web/grid-arrows.js'));

assert.deepEqual(d.DENSITIES.map((stop) => stop.value), ['calm', 'dense'], 'two settings only');
assert.equal(d.openingDensity('dark'), 'dense');
assert.equal(d.openingDensity('constructor'), 'dense', 'a name every object has is not a theme');
assert.deepEqual(['default', 'fresh', 'dark', 'signal', 'archive'].map(d.openingDensity), ['dense', 'dense', 'dense', 'dense', 'dense']);
assert.equal(d.openingDensity('editorial'), 'calm', 'EDITORIAL opens at CALM when it comes');
assert.equal(d.densityOther('calm'), 'dense');
assert.equal(d.densityOther('dense'), 'calm');
// Old choices and links: minimal and calm are CALM, the rest DENSE, never an error.
for (const [old, now] of [['minimal', 'calm'], ['calm', 'calm'], ['standard', 'dense'], ['rich', 'dense'], ['maximal', 'dense'], ['dense', 'dense']]) assert.equal(d.densityFrom(old), now, old + ' -> ' + now);
for (const bad of ['RICH', '', null, undefined, 4, 'loud']) assert.equal(d.densityFrom(bad), null);

assert.equal(d.densityDrawn('dense', true, false), 'calm', 'a narrow window steps to CALM by itself');
assert.equal(d.densityDrawn('dense', true, true), 'dense', 'a press in the narrow window stays');
assert.equal(d.densityDrawn('dense', false, false), 'dense');
assert.equal(d.densityDrawn('calm', true, false), 'calm');

// What storage holds: old stops are carried over per theme, junk dropped.
assert.deepEqual(d.parseDensities('{"dark":"rich","default":"LOUD","x":3,"signal":"minimal"}'), { dark: 'dense', signal: 'calm' });
for (const bad of [null, '', 'no', '[]', '"rich"', 'null']) assert.deepEqual(d.parseDensities(bad), {});
assert.equal(d.pageStats, undefined, "MAXIMAL's counts went with it");

// Three across, then a full-width row, then two.
const at = (column, top) => ({ left: column * 100, top, width: 90 });
const spots = [at(0, 0), at(1, 0), at(2, 0), { left: 0, top: 200, width: 290 }, at(0, 300), at(1, 300)];
const go = (from, ...keys) => keys.reduce((here, key) => moveByPlace(spots, here, key), from);
assert.equal(go(0, 'ArrowRight', 'ArrowRight'), 2);
assert.equal(go(2, 'ArrowDown'), 3, 'down to the full-width row');
assert.equal(go(2, 'ArrowDown', 'ArrowDown'), 5, 'and on to the card under its middle');
assert.equal(go(5, 'ArrowDown'), 5, 'nothing below: it stays');
assert.equal(go(0, 'ArrowUp'), 0);
assert.equal(go(0, 'ArrowLeft'), 0);
assert.equal(go(5, 'ArrowRight'), 5);
assert.equal(go(1, 'End'), 2);
assert.equal(go(1, 'Home'), 0);
assert.equal(go(1, 'a'), 1);
assert.equal(moveByPlace([], 0, 'ArrowDown'), 0);

console.log('ok: CALM and DENSE, old choices mapped, the narrow step-down, what is kept and the arrows');
