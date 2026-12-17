/*
 * MEDIA's DENSITY and the GRID's arrows, the rules alone (MEDIA redesign piece 1), offline:
 *   - five stops in order; STANDARD for a theme that says nothing, each planned theme its own
 *   - a narrow window steps RICH, MAXIMAL and STANDARD down to CALM, never MINIMAL or CALM; the reader's own press wins
 *   - what storage holds is read per theme, and anything unknown in it is dropped
 *   - MAXIMAL's counts come from the rows alone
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

assert.deepEqual(d.DENSITIES.map((stop) => stop.value), ['minimal', 'calm', 'standard', 'rich', 'maximal']);
assert.equal(d.openingDensity('dark'), 'standard');
assert.equal(d.openingDensity('constructor'), 'standard', 'a name every object has is not a theme');
assert.deepEqual(['signal', 'editorial', 'archive'].map(d.openingDensity), ['rich', 'calm', 'rich']);
assert.equal(d.densityBeside('minimal', -1), 'minimal');
assert.equal(d.densityBeside('calm', 1), 'standard');
assert.equal(d.densityBeside('maximal', 1), 'maximal');
for (const bad of ['RICH', '', null, undefined, 4]) assert.equal(d.densityFrom(bad), null);

for (const stop of ['standard', 'rich', 'maximal']) {
  assert.equal(d.densityDrawn(stop, true, false), 'calm', `${stop} steps down`);
  assert.equal(d.densityDrawn(stop, true, true), stop, `${stop} pressed in the narrow window stays`);
  assert.equal(d.densityDrawn(stop, false, false), stop);
}
for (const stop of ['minimal', 'calm']) assert.equal(d.densityDrawn(stop, true, false), stop, `${stop} is calm enough already`);

assert.deepEqual(d.parseDensities('{"dark":"rich","default":"LOUD","x":3}'), { dark: 'rich' });
for (const bad of [null, '', 'no', '[]', '"rich"', 'null']) assert.deepEqual(d.parseDensities(bad), {});

const row = (kind, platform, publishedAt, live) => ({ kind, platform, publishedAt, live });
assert.deepEqual(d.pageStats([row('video', 'youtube', '2026-01-02T00:00:00Z'), row('audio', 'podcast', '2026-03-04T00:00:00Z'), row('video', 'twitch', '2026-12-16T00:00:00Z', true)]), ['3 SHOWN', '2 VIDEO', '1 AUDIO', '1 LIVE', '3 PLACES', 'NEWEST 2026-03-04']);
assert.deepEqual(d.pageStats([]), []);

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

console.log('ok: five stops, the narrow step-down, what is kept, the counts and the arrows');
