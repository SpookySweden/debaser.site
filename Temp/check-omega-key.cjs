/**
 * A KEY TO THE MARKS (app/lib/backdrops/cyclical/map-key.ts, MapKey.tsx, the `[ KEY ]` key on SandboxStrip.tsx; Luke 12-12,
 * map idea 4). map-key.ts is pure, so it is transpiled in memory. KEY_SRC names another source (the mutate script's plants).
 * Held:
 *   1. the colour rows ARE the map's own ramp (`RAMP` in sim.ts, read from its text): same stops in the same order, same dyes,
 *      FRESH first and RED GLOW last (the ash is reached by none), the middle ones a percent that falls;
 *   2. the three kinds and the marks the map draws today (HOME, BEEN THERE, BLACK HOLE) are on the card, each with a word and
 *      what it says; no row for an anchor ring or the uncharted hatch until the map draws them (M9: this check then takes the
 *      rows in);
 *   3. every word is unique and every colour a dye the site has (engine.ts DYES);
 *   4. the card is on the strip: SandboxStrip.tsx has a `[ KEY ]` key that opens `<MapKey />`, and MapKey reads `RAMP`.
 * Run: node Temp/check-omega-key.cjs
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const ROOT = path.join(__dirname, '..');
const read = (...p) => fs.readFileSync(path.join(ROOT, ...p), 'utf8');
const SRC = process.env.KEY_SRC || path.join(ROOT, 'app', 'lib', 'backdrops', 'cyclical', 'map-key.ts');
const js = ts.transpileModule(fs.readFileSync(SRC, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
const mod = { exports: {} };
new Function('module', 'exports', 'require', js)(mod, mod.exports, require);
const K = mod.exports;

const sim = read('app', 'lib', 'backdrops', 'cyclical', 'sim.ts');
const block = sim.match(/export const RAMP[^=]*= \[([\s\S]*?)\n\];/);
assert.ok(block, 'RAMP is exported from sim.ts');
const RAMP = [...block[1].matchAll(/p: ([\d.]+), name: '([a-z-]+)'/g)].map((m) => ({ p: Number(m[1]), name: m[2] }));
assert.ok(RAMP.length === 7, `the ramp has 7 stops (${RAMP.length})`);
const DYES = [...read('app', 'lib', 'backdrops', 'engine.ts').match(/export const DYES = \[([\s\S]*?)\] as const/)[1].matchAll(/'([a-z-]+)'/g)].map((m) => m[1]);

const groups = K.keyRows(RAMP);
const all = groups.flatMap((g) => g.rows);
// 1.
// (The stops a galaxy reaches: since THE LONG RED GLOW none is spent; check-omega-one-story counts the least any has left.)
const colours = groups.find((g) => g.title.startsWith('COLOUR')).rows;
const reached = RAMP.filter((stop) => stop.p >= K.LEAST_LEFT);
assert.ok(reached.length === RAMP.length - 1 && colours.length === reached.length, 'one row for every stop of the ramp but the ash, which no galaxy comes to');
colours.forEach((row, i) => assert.equal(row.ink, RAMP[i].name, `colour ${i} is the ramp's ${RAMP[i].name}`));
assert.equal(colours[0].word, 'FRESH');
assert.equal(colours[colours.length - 1].word, 'RED GLOW');
const mids = colours.slice(1, -1).map((row) => Number(row.word.match(/^(\d+)% LEFT$/)?.[1]));
assert.ok(mids.every((n, i) => Number.isFinite(n) && (i === 0 || n < mids[i - 1])), `the middle rows fall: ${mids.join(', ')}`);
// 2.
for (const id of ['dwarf', 'spiral', 'giant', 'home', 'visited', 'hole']) assert.ok(all.some((row) => row.id === id && row.word && row.says), `the card has ${id}`);
const visited = all.find((row) => row.id === 'visited');
assert.ok(visited.sample === 'ticks' && visited.word === 'BEEN THERE' && /FOUR FAINT CORNER TICKS/.test(visited.says), 'BEEN THERE is four faint corner ticks (map-home), not a ring');
assert.ok(all.find((row) => row.id === 'home').says.includes('AND ITS NAME'), "HOME's row says its name");
assert.ok(!all.some((row) => row.id === 'anchor' || row.id === 'uncharted'), 'no row for a mark the map does not draw yet');
// 3.
assert.equal(new Set(all.map((row) => row.word)).size, all.length, 'every word once');
for (const row of all) if (row.ink !== undefined) assert.ok(DYES.includes(row.ink), `${row.ink} is a dye`);
// 4.
const strip = read('app', 'components', 'backdrops', 'SandboxStrip.tsx');
assert.ok(/\[ KEY \]/.test(strip) && strip.includes('{key && <MapKey />}'), 'the strip has a KEY key that opens the card');
const card = read('app', 'components', 'backdrops', 'MapKey.tsx');
// (The colours are NATURAL's: seen in GASES or HEAT the sky has others, and the card says whose these are.)
const titled = (natural) => K.keyRows(RAMP, natural).find((g) => g.title.startsWith('COLOUR')).title;
assert.ok(!/NATURAL/.test(titled(true)) && /SEEN IN NATURAL/.test(titled(false)), `seen another way, the card says the colours are NATURAL's (${titled(false)})`);
assert.ok(/keyRows\(RAMP, seenIn === 'natural'\)/.test(card) && card.includes('useSyncExternalStore(subscribeToSeenIn, seenInNow'), 'the card hears which way of seeing is on');
assert.ok(card.includes('keyRows(RAMP, ') && card.includes("import { RAMP } from '../../lib/backdrops/cyclical/sim'"), "the card is drawn from the map's own RAMP");

console.log(`check-omega-key: OK (${all.length} rows, ${colours.length} colours from the map's ramp)`);
