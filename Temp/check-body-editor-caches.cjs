// BODY EDITOR, caches (coordinator-1211, 2026-12-12: "the climate, terrain and true-colour caches aren't remade after an
// edit"): an EDIT on the rails (edits.ts's setLook: a world's TYPE, AIR, SIZE, its DISTANCE out, its sun's SURFACE) now
// reaches the three things that were made once and kept:
// - the weather's conditions (climate.ts conditionsOf): made again from the body as edited; a world left with no air has none;
// - the colour a world is from afar (true-colour.ts trueInk): its kind worked out again, so a rock made a gas giant wears a
//   gas giant's ink;
// - a visited world's ground (terrain/globe.ts terrainWorld): half a second (RETURN_REST) after the last change, the world and
//   its tiles are let go and made again from the body as it is (a gas giant made rock gets ground, a rock made gas loses it).
// [ RESET ] (resetLook) brings all three back to the world as made. A turning alone (SPIN, AXIS) is TURNS T5's: untouched here.
//   node Temp/check-body-editor-caches.cjs [--plant=<name>]
// Its plants (each must turn it red; a command-line flag, so a run on the gaming PC plants too): climate (the conditions kept
// whatever the edit), colour (the far ink's kind kept), ground (the world kept), rest (the ground made again on every change,
// with no rest), grid (a world left with no air keeps its weather grid).
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const assert = require('node:assert');
const ts = require(require.resolve('typescript', { paths: [process.cwd(), __dirname] }));

const LIB = path.join(__dirname, '..', 'app', 'lib');
const APP = path.join(LIB, 'backdrops', 'starfieldplus');
const PLANT = (process.argv.find((a) => a.startsWith('--plant=')) ?? '').slice('--plant='.length);
const PLANTS = {
  climate: ['climate.ts', '  if (kept !== undefined && (body === undefined || (', '  if (kept !== undefined && (true || ('],
  colour: ['true-colour.ts', '  if (known.look !== LOOK.version) {', '  if (false) {'],
  ground: ['terrain/globe.ts', '  if (was === undefined || body === undefined) return false;', '  return false;'],
  rest: ['terrain/globe.ts', '  if (at - waiting.at < RETURN_REST) return false;\n  ts.relook?.delete(key);', '  ts.relook?.delete(key);'],
  grid: ['climate.ts', '      weather.grids.delete(key);\n', ''],
};
if (PLANT !== '' && PLANTS[PLANT] === undefined) throw new Error(`no plant ${PLANT}`);
const cache = new Map();
let planted = false;
function load(file) {
  if (cache.has(file)) return cache.get(file).exports;
  let source = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  const plant = PLANTS[PLANT];
  if (plant !== undefined && path.resolve(file) === path.join(APP, plant[0])) {
    assert.ok(source.includes(plant[1]), `the plant ${PLANT} finds its place`);
    source = source.replace(plant[1], plant[2]);
    planted = true;
  }
  const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true } }).outputText;
  const mod = { exports: {} };
  cache.set(file, mod);
  const near = Module.createRequire(file);
  const req = (spec) => {
    if (!spec.startsWith('.')) return near(spec);
    const base = path.resolve(path.dirname(file), spec);
    for (const f of [`${base}.ts`, `${base}.tsx`, path.join(base, 'index.ts'), base]) if (fs.existsSync(f) && fs.statSync(f).isFile()) return f.endsWith('.json') ? near(f) : load(f);
    throw new Error(`cannot resolve ${spec} from ${file}`);
  };
  new Function('module', 'exports', 'require', js)(mod, mod.exports, req);
  return mod.exports;
}
const of = (name) => load(path.join(APP, name));
const U = of('universe.ts');
const L = of('layers.ts');
const ED = of('edits.ts');
const CL = of('climate.ts');
const TC = of('true-colour.ts');
const G = of('terrain/globe.ts');
const E = load(path.join(LIB, 'backdrops', 'engine.ts'));
const themes = load(path.join(LIB, 'ui', 'themes.ts'));
if (PLANT !== '') assert.ok(planted, `the plant ${PLANT} was loaded`);

let held = 0;
const failed = [];
const ok = (condition, message) => {
  if (condition) held += 1;
  else failed.push(message);
};
const lines = [];

const systems = U.makeUniverse();
const bodies = L.bodiesOf(systems);
const palette = {};
for (const [name, hex] of Object.entries(themes.DYES)) palette[name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)] = E.pixelFromHex(hex);
const own = palette['light-blue'];
const sunInk = palette.flavine;

// The world: the first rocky planet with air whose ground the terrain draws and whose far ink is not its own (it has a face).
const probe = Object.assign(G.makeTerrainState(), { sliced: false, riversOff: true });
let k = -1;
let p = -1;
for (let s = 0; s < systems.length && k < 0; s += 1) {
  for (const b of bodies[s].bodies) {
    if (b.moon !== -1 || b.kind !== 'rocky' || !(b.air > 0)) continue;
    if (G.terrainWorld(probe, systems, s, b.planet) === null) continue;
    if (TC.trueInk(probe, systems, s, b.planet, palette, own, sunInk) === own) continue;
    [k, p] = [s, b.planet];
    break;
  }
}
assert.ok(k >= 0, 'a rocky world with air, ground and a far ink of its own');
const id = `s${k}p${p}`;
const body = bodies[k].bodies.find((b) => b.planet === p && b.moon === -1);
const made = { air: body.air, kind: body.kind, heat: systems[k].heat };

// 1. The weather's conditions.
const c0 = CL.conditionsOf(systems, k, p);
ok(c0 !== null, `1. ${id} has weather as made`);
ED.setLook(systems, k, id, { air: made.air / 4 });
const thin = CL.conditionsOf(systems, k, p);
ok(thin !== null && thin.thick < c0.thick - 1e-6, `1. AIR a quarter: thinner air (thick ${c0.thick.toFixed(3)} -> ${thin?.thick.toFixed(3)})`);
ED.setLook(systems, k, `s${k}`, { heat: Math.min(1, made.heat + 0.4) });
const hot = CL.conditionsOf(systems, k, p);
ok(hot !== null && hot.light > thin.light + 1e-6, `1. its sun's SURFACE hotter: more light (${thin?.light.toFixed(3)} -> ${hot?.light.toFixed(3)})`);
ED.setLook(systems, k, id, { kind: 'gas' });
const gas = CL.conditionsOf(systems, k, p);
ok(gas !== null && gas.gas === true, '1. TYPE gas: the weather of a gas giant');
ED.setLook(systems, k, id, { air: 0, kind: made.kind });
ok(CL.conditionsOf(systems, k, p) === null, '1. AIR none: no weather');
// (The visited system's grids: a world left with no air keeps none.)
const weather = CL.makeWeather();
ED.resetLook(systems, k);
CL.stepWeather(weather, systems, k, p, 100, 4);
ok(weather.grids.has(k * 16 + p), '1. as made, its grid is kept');
ED.setLook(systems, k, id, { air: 0 });
CL.stepWeather(weather, systems, k, p, 100.5, 4);
ok(!weather.grids.has(k * 16 + p), '1. AIR none: its grid goes');
ED.resetLook(systems, k);
const back = CL.conditionsOf(systems, k, p);
ok(back !== null && back.thick === c0.thick && back.light === c0.light && back.gas === c0.gas, '1. RESET: the conditions as made, number for number');

// 2. The colour from afar.
const ts2 = G.makeTerrainState();
const ink0 = TC.trueInk(ts2, systems, k, p, palette, own, sunInk);
ED.setLook(systems, k, id, { kind: 'gas' });
const inkGas = TC.trueInk(ts2, systems, k, p, palette, own, sunInk);
ok(TC.worldKindOf(ts2, systems, k, p) === 'gas' && inkGas === own, `2. TYPE gas: a gas giant's ink, its own (${inkGas.toString(16)}; was ${ink0.toString(16)})`);
ED.resetLook(systems, k);
ok(TC.trueInk(ts2, systems, k, p, palette, own, sunInk) === ink0, '2. RESET: the ink as made');

// 3. The ground of a visited world.
let clock = 0;
const st = Object.assign(G.makeTerrainState(), { sliced: false, riversOff: true, timeNow: () => clock });
const w0 = G.terrainWorld(st, systems, k, p);
ok(w0 !== null && st.seen !== undefined, `3. ${id} has ground as made (${w0?.kind})`);
st.seen.set(w0.key, { stand: 'in' });
ED.setLook(systems, k, id, { air: made.air * 3 });
clock = 100;
ok(G.terrainWorld(st, systems, k, p) === w0, '3. AIR x3: the world it had while the edit rests');
clock = 400;
ok(G.terrainWorld(st, systems, k, p) === w0, '3. ...still, under RETURN_REST');
clock = 700;
const w1 = G.terrainWorld(st, systems, k, p);
ok(w1 !== null && w1 !== w0 && Math.abs(w1.air - made.air * 3) < 1e-12 && w1.thick > w0.thick, `3. rested: made again with the new air (thick ${w0?.thick.toFixed(3)} -> ${w1?.thick.toFixed(3)})`);
ok(!st.seen.has(w0.key), '3. and its old tiles let go');
ED.setLook(systems, k, id, { kind: 'gas' });
clock = 800;
G.terrainWorld(st, systems, k, p);
clock = 1400;
ok(G.terrainWorld(st, systems, k, p) === null, '3. TYPE gas, rested: no ground (a gas giant keeps the sky\'s look)');
ED.resetLook(systems, k);
clock = 1500;
ok(G.terrainWorld(st, systems, k, p) === null, '3. RESET: resting first');
clock = 2100;
const w2 = G.terrainWorld(st, systems, k, p);
ok(w2 !== null && w2.kind === w0.kind && w2.air === w0.air && w2.thick === w0.thick && w2.water === w0.water && w2.light === w0.light, `3. RESET, rested: the ground as made (${w2?.kind}, water ${w2?.water.toFixed(3)})`);
ok(G.terrainWorld(st, systems, k, p) === w2, '3. and kept (nothing changed since)');

lines.push(`${id} (${made.kind}, air ${made.air.toPrecision(3)}, ${w0.kind})`);
if (failed.length > 0) throw new assert.AssertionError({ message: `${failed.length} of ${held + failed.length} failed${PLANT ? ` (plant ${PLANT})` : ''}:\n${failed.join('\n')}\n${lines.join('\n')}` });
console.log(`check-body-editor-caches: ok (${held} held; ${lines.join('; ')})`);
