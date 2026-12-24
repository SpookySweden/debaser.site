/**
 * THE STREAM ON THE LIVE MAP: a galaxy in its last minutes winds into its hole as dots, in the look the page really has. The older proofs (`check-stream-look`,
 * the strips of OMEGA-ISLANDS) call the drawing by hand or set the old grey look first, and so passed for six days while nobody could see a stream. This check
 * runs the sky's own engine as it ships, SETS NO LOOK, and compares its pictures with `STREAMS` on and off.
 *   node Temp/check-omega-stream-live.cjs            node Temp/check-omega-stream-live.cjs --plant   (each fault must be seen)
 *   node Temp/check-omega-stream-live.cjs --cost     what a picture takes with and without the streams, by turns on one computer (no verdict: only the difference means something)
 * Held: 1. the look is the page's own, `unseen`, before and after; 2. near a feeding hole, in three cycles, the engine draws streams, and they are seen (cells of
 * the finished picture change); 3. at the resting size too, a few; 4. they gather at the hole they belong to (that none lies on its disc is
 * `check-stream-look`'s: here the hole is drawn over them); 5. none before the first suns and
 * none from POINT B on; 6. THE WORDS: a hole's hover says how many galaxies wind in, and it is what the picture has there, at ten holes and more; from too far off to
 * tell them apart it says ROLL IN TO SEE, and the number is the one the picture has once one is there; one is A GALAXY; none, no line; the line is short
 * (a blazing hole's own first line has over 60 letters, so the hover needs no more room than it had).
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const ts = require('typescript');
const LIB = path.join(__dirname, '..', 'app', 'lib');
const PLANTS = {
  'the lock is back: only in the grey look': ['sim.ts', '  drawStreams(pixels,', "  if (DARK.look === 'goo') drawStreams(pixels,"],
  'the call is gone': ['sim.ts', '  drawStreams(pixels,', '  if (false) drawStreams(pixels,'],
  'the switch is off': ['stream-look.ts', 'export const STREAMS = { on: true };', 'export const STREAMS = { on: false };'],
  'drawn under everything, then wiped': ['stream-look.ts', 'pixels[y * w + x] = HEAT[', 'pixels[0] = HEAT['],
  'the words count all that are due': ['stream-look.ts', '  return { many, near };', '  many = 0;\n  for (let i = 0; i < frame.cycle.matter.n; i += 1) if (frame.cycle.owner[i] === k && frame.cycle.swallow[i] > rails.t && frame.cycle.swallow[i] - rails.t < LEAD) many += 1;\n  return { many, near };'],
  'it never says to roll in': ['stream-look.ts', 'const near = wide >= SEEN_FROM;', 'const near = true;'],
  'one galaxies': ['sim.ts', "many === 1 ? 'GALAXY' : 'GALAXIES'", "many === 0 ? 'GALAXY' : 'GALAXIES'"],
  'winding round nothing, beside the hole': ['stream-look.ts', 'hx: cx, hy: cy, r, showing', 'hx: cx + 150, hy: cy, r, showing'],
};
if (process.argv.includes('--plant')) {
  const runs = Object.keys(PLANTS).map((name) => [name, spawnSync(process.execPath, [__filename], { env: { ...process.env, STREAM_LIVE_PLANT: name }, encoding: 'utf8' })]);
  for (const [name, run] of runs) console.log(run.status === 0 ? 'MISSED ' : 'caught ', name, (run.stderr.match(/AssertionError \[[^\n]*/) ?? [''])[0].slice(0, 140));
  process.exit(runs.some(([, run]) => run.status === 0 || !/AssertionError/.test(run.stderr)) ? 1 : 0);
}
const plant = PLANTS[process.env.STREAM_LIVE_PLANT];
const made = new Map();
function load(file) {
  if (made.has(file)) return made.get(file).exports;
  const mod = { exports: {} };
  made.set(file, mod);
  let text = fs.readFileSync(file, 'utf8');
  if (plant !== undefined && path.basename(file) === plant[0] && path.basename(path.dirname(file)) === 'cyclical') {
    assert.equal(text.split(plant[1]).length, 2, 'the plant no longer applies');
    text = text.replace(plant[1], () => plant[2]);
  }
  const js = ts.transpileModule(text, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true } }).outputText;
  const ask = (name) => {
    if (!name.startsWith('.') && !name.startsWith('@/')) return require(name);
    const at = name.startsWith('@/') ? path.join(__dirname, '..', name.slice(2)) : path.resolve(path.dirname(file), name);
    const found = [`${at}.ts`, `${at}.tsx`, path.join(at, 'index.ts')].find((one) => fs.existsSync(one));
    return found === undefined ? require(at) : load(found);
  };
  new Function('module', 'exports', 'require', js)(mod, mod.exports, ask);
  return mod.exports;
}
const own = (name) => load(path.join(LIB, 'backdrops', 'cyclical', `${name}.ts`));
const [S, C, R, D, SL, HL] = ['sim', 'cycle', 'rails', 'darkmatter', 'stream-look', 'hole-look'].map(own);
const E = load(path.join(LIB, 'backdrops', 'engine.ts'));
const palette = {};
for (const [, name, hex] of fs.readFileSync(path.join(__dirname, '..', 'app', 'theme', 'tokens.css'), 'utf8').matchAll(/--dye-([a-z0-9-]+):\s*(#[0-9a-fA-F]{6})/g)) palette[name] = E.pixelFromHex(hex);

// 1
assert.equal(D.DARK.look, 'unseen', '1: this check is for the look the page has');
const [w, h] = [480, 270];
const env = { w, h, pointer: null, solids: [], random: () => 0.5, ground: 0 };
const values = { minutes: 60, detail: 'high', cell: 4, parallel: 'off', spread: 'spread' };
if (S.AUTO !== undefined) S.AUTO.on = false;
let grains = 0;
/** What the picture's own call drew: how many streams at each hole, and the frame it was given. */
let drew = new Map();
let frame;
const draw = SL.drawStreams;
SL.drawStreams = (...all) => {
  drew = new Map();
  frame = all[3];
  all[8] = (hole) => drew.set(hole, (drew.get(hole) ?? 0) + 1);
  const set = draw(...all);
  grains += set;
  return set;
};
let state;
/** The engine's picture at share `f` of cycle `n`, the view on hole `k` at zoom `z`; and the grains it says it drew. */
function picture(n, f, k, z) {
  const at = C.CYCLE_EPOCH + Math.round((n + f) * 3_600_000);
  S.CYCLICAL_CLOCK.now = () => at;
  const steps = state === undefined ? 3 : 1; // (a state that is there already needs no run-up)
  state ??= S.cyclicalEngine.init(env, values);
  const pixels = new Uint32Array(w * h);
  for (let step = 0; step < steps; step += 1) {
    S.CYCLICAL_CLOCK.now = () => at + step * 33;
    S.cyclicalEngine.step(state, values, env);
    const cam = { x: state.rails.holeX[k], y: state.rails.holeY[k], z, lift: 0 };
    Object.assign(state.root, { cam, camTo: { ...cam } });
    grains = 0;
    S.cyclicalEngine.render(state, values, pixels, palette, env);
  }
  return { pixels, grains };
}
/** With the streams, without them (a state of its own each, so neither knows of the other), and the cells that differ. */
function both(n, f, k, z) {
  state = undefined;
  const on = picture(n, f, k, z);
  const was = SL.STREAMS.on;
  SL.STREAMS.on = false;
  state = undefined;
  const off = picture(n, f, k, z);
  SL.STREAMS.on = was;
  const cells = [];
  for (let i = 0; i < on.pixels.length; i += 1) if (on.pixels[i] !== off.pixels[i]) cells.push(i);
  return { grains: on.grains, cells };
}
/** The hole of cycle `n` that most galaxies are winding into at `f`. */
function busiest(n, f) {
  const cycle = R.makeCycle(0, n, { detail: 'high' });
  const t = C.universeTime(f);
  const due = new Map();
  for (let i = 0; i < cycle.matter.n; i += 1) {
    const left = cycle.swallow[i] - t;
    if (cycle.by[i] === 0 && left > SL.LEAD * 0.15 && left < SL.LEAD * 0.6) due.set(cycle.owner[i], (due.get(cycle.owner[i]) ?? 0) + 1);
  }
  const [k, many] = [...due].sort((a, b) => b[1] - a[1])[0];
  return { k, many };
}
const facts = [];
if (process.argv.includes('--cost')) {
  for (const [n, f, z, what] of [[456, 0.56, 3.2, 'near two feeding holes'], [458, 0.7, 3.2, 'at the busiest hole'], [458, 0.7, 1, 'at the resting size'], [508, 0.56, 3.2, 'near a feeding hole, cycle 508']]) {
    const { k } = busiest(n, f);
    state = undefined;
    picture(n, f, k, z);
    const pixels = new Uint32Array(w * h);
    const took = { with: [], without: [] };
    for (let turn = 0; turn < 260; turn += 1) {
      const on = turn % 2 === 0;
      SL.STREAMS.on = on;
      const from = process.hrtime.bigint();
      S.cyclicalEngine.render(state, values, pixels, palette, env);
      if (turn >= 60) took[on ? 'with' : 'without'].push(Number(process.hrtime.bigint() - from) / 1e6);
    }
    SL.STREAMS.on = true;
    grains = 0;
    S.cyclicalEngine.render(state, values, pixels, palette, env);
    const at = (list, share) => list.sort((a, b) => a - b)[Math.floor((list.length - 1) * share)].toFixed(2);
    console.log(`${what}: ${grains} grains; a picture takes ${at(took.without, 0.5)} ms without, ${at(took.with, 0.5)} ms with (slowest twentieth ${at(took.without, 0.95)} and ${at(took.with, 0.95)})`);
  }
  process.exit(0);
}
// (Cycle 508 is past the one the gentler map begins at, so the check goes on holding when that is switched on.)
for (const [n, f] of [[456, 0.56], [458, 0.65], [508, 0.56]]) {
  const { k, many } = busiest(n, f);
  const near = both(n, f, k, 3.2);
  // 2
  assert.ok(near.grains > 500, `2: cycle ${n}, ${many} galaxies going into hole ${k}: the live engine drew ${near.grains} grains`);
  assert.ok(near.cells.length > near.grains * 0.4, `2: cycle ${n}: ${near.grains} grains drawn and only ${near.cells.length} cells of the picture differ`);
  // 4
  const gathered = near.cells.filter((i) => Math.hypot((i % w) - w / 2, Math.floor(i / w) - h / 2) < 60).length;
  assert.ok(gathered > 400, `4: cycle ${n}: only ${gathered} of ${near.cells.length} cells lie about hole ${k}`);
  facts.push(`cycle ${n}: ${many} galaxies, ${near.grains} grains, ${near.cells.length} cells seen`);
}
// 3
{
  const { k } = busiest(458, 0.65);
  const rest = both(458, 0.65, k, 1);
  assert.ok(rest.cells.length > 40, `3: at the resting size ${rest.cells.length} cells differ`);
  facts.push(`at the resting size ${rest.cells.length} cells`);
}
// 5
for (const [f, when] of [[HL.LIT_FROM - 0.01, 'before the first suns'], [C.STILL_FROM + 0.005, 'from POINT B on']]) {
  const none = both(457, f, 0, 3.2);
  assert.equal(none.grains + none.cells.length, 0, `5: a stream ${when}`);
}
// 6
{
  let [holes, far, ones, none] = [0, 0, 0, 0];
  /** The hover's line about the streams at hole `k`, in the middle of the picture at zoom `z`: its number (0: no line), and whether it says to roll in. */
  const said = (n, f, k, z) => {
    picture(n, f, k, z);
    const lines = S.cyclicalEngine.probe(state, w / 2, h / 2, values, env).split('\n');
    assert.match(lines[0], /^BLACK HOLE · /, `6: cycle ${n}: hole ${k} is not what is pointed at`);
    const words = /^(\d+) (GALAXY|GALAXIES) WINDING IN( · ROLL IN TO SEE)?$/.exec(lines[1] ?? '');
    assert.equal(lines.length, words === null ? 1 : 2, `6: ${lines.join(' / ')}`);
    if (words === null) return { many: 0, roll: false };
    assert.equal(words[2], words[1] === '1' ? 'GALAXY' : 'GALAXIES', `6: ${lines[1]}`);
    assert.ok(lines[1].length <= 44, `6: the line is too long: ${lines[1]}`);
    if (words[1] === '1') ones += 1;
    return { many: Number(words[1]), roll: words[3] !== undefined };
  };
  for (const [n, f] of [[456, 0.34], [456, 0.56], [458, 0.65], [508, 0.56]]) {
    state = undefined;
    let [zoom, found] = [1, false];
    const cycle = R.makeCycle(0, n, { detail: 'high' });
    const mass = R.stateAt(cycle, f).holeMass;
    const standing = cycle.holes.map((_, k) => k).filter((k) => mass[k] > 0);
    for (const k of standing.filter((_, at) => at % 5 === 0)) {
      const there = said(n, f, k, 3.2);
      const wide = Math.min(frame.ws / w, frame.hs / h);
      if (wide >= SL.SEEN_FROM) assert.equal(there.many, drew.get(k) ?? 0, `6: cycle ${n}, hole ${k}: the words say ${there.many}, the picture has ${drew.get(k) ?? 0}`);
      assert.equal(there.roll, there.many > 0 && wide < SL.SEEN_FROM, `6: cycle ${n}, hole ${k}, the map ${wide.toFixed(1)} screens wide: ROLL IN ${there.roll}`);
      holes += 1;
      if (there.many === 0) none += 1;
      // From far off: the number is what the picture has once the map is SEEN_FROM screens wide, and there it no longer says to roll in.
      const off = said(n, f, k, 1);
      const narrow = Math.min(frame.ws / w, frame.hs / h);
      assert.ok(narrow < SL.SEEN_FROM / 1.5, `6: the resting view is ${narrow.toFixed(1)} screens of the map: not far off`);
      // (The holes lie lowest, so they come nearer a little slower than the zoom goes: the way there is found by steps, once for the moment.)
      for (let step = 0, wide = narrow; !found && step < 30; step += 1) {
        zoom *= (SL.SEEN_FROM / wide) * (1 + 1e-6);
        picture(n, f, k, zoom);
        wide = Math.min(frame.ws / w, frame.hs / h);
        found = wide >= SL.SEEN_FROM;
      }
      const near = said(n, f, k, zoom);
      assert.equal(off.many, drew.get(k) ?? 0, `6: cycle ${n}, hole ${k}: from far off the words say ${off.many}, and once there the picture has ${drew.get(k) ?? 0}`);
      assert.deepEqual([off.roll, near.roll], [off.many > 0, false], `6: cycle ${n}, hole ${k}: ROLL IN far off ${off.roll}, once there ${near.roll}`);
      far += 1;
    }
  }
  assert.ok(holes >= 10 && far >= 10 && ones > 0 && none > 0, `6: ${holes} holes, ${far} from far off, ${ones} with one, ${none} with none`);
  facts.push(`the hover's number is the picture's at ${holes} holes, and from far off at ${far}`);
}
assert.equal(D.DARK.look, 'unseen', '1: something set another look on the way');
console.log(`the stream is on the live map: ${facts.join('; ')}; none before the first suns nor from POINT B on`);
