/**
 * FATED CRASHES, F1 (app/lib/backdrops/cyclical/fated.ts; OMEGA-STRUCTURE FATED-CRASHES.md): the seeded list of a galaxy's own
 * crashes, held on galaxies this check makes from seeds:
 *   1. the same seed and cycle give the same list to the bit; another cycle gives another list;
 *   2. 300 seeded galaxies a stage keep the counts (dwarf 7, spiral 16, giant 22 a cycle; twice as many while young) within 3
 *      points, and the kinds' shares (young 90/10, burning 75/25, fading 55 comets) within 3 points; at most 2 falls a galaxy;
 *   3. none outside the lit life (ignite to the sooner of swallow and the cycle's end); none unlit or swallowed; and, since ONE LIFE
 *      (2026-12-22), they go on past the first burn time, as the galaxy glows on (until then a galaxy was spent by it, and had none);
 *   4. HOME has all three kinds over 30 cycles, and no fall outside its dot's fading stretch; with no fading stretch, no fall;
 *   5. the targets are right: a ring's planet had a moon and no ring, its moon the innermost; a fall's system had two or more
 *      planets, the innermost not yet taken; no two events on one body within a tenth of a cycle, none on a fallen world;
 *   6. `fatedState` just before and just after each moment differs only in that event's bodies; the sinking starts with no
 *      step and reaches the floor at the moment; a stopped id is skipped; the clock dragged back undoes it.
 * Plants (FATED_PLANT=name, or --plants): each must fail.
 * Run: node Temp/check-omega-fated.cjs [--plants]
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const ts = require('typescript');

const OUT = path.join(__dirname, '..', 'app', 'lib', 'backdrops');
const FATED_TS = path.join(OUT, 'cyclical/fated.ts');
const PLANTS = {
  'young-not-thicker': ['export const YOUNG_THICK = 2;', 'export const YOUNG_THICK = 1;'],
  'cycle-not-in-seed': ['^ Math.imul(n + 1, 40503) ^', '^ Math.imul(0 * n + 1, 40503) ^'],
  'swallow-ignored': ['const end = Math.min(1, Number.isNaN(fate.swallow) ? Infinity : fate.swallow);', 'const end = 1;'],
  'first-burn-only': ['const end = Math.min(1, Number.isNaN(', 'const end = Math.min(1, ignite + fate.tau, Number.isNaN('],
  'home-falls-anywhere': ['(fading !== null && at >= fading[0] && at < fading[1] ? MIX.fading : MIX.burning)', 'MIX.fading'],
  'stopped-not-read': ["if (e.kind === 'comet' || stopped.has(e.id)) continue;", "if (e.kind === 'comet') continue;"],
  'not-apart': ['Math.abs(at - (last.get(key) ?? -Infinity)) >= APART', 'true'],
  'sink-with-a-step': ['1 - Math.min(1, Math.max(0, u)) ** 2 * (1 - floor)', '1 - (0.05 + 0.95 * Math.min(1, Math.max(0, u)) ** 2) * (1 - floor)'],
  'any-moon': ['const moon = planet.moons[0];', 'const moon = planet.moons[planet.moons.length - 1];'],
};
const plant = process.env.FATED_PLANT;

if (process.argv.includes('--plants')) {
  let bad = 0;
  for (const name of Object.keys(PLANTS)) {
    const run = spawnSync(process.execPath, [__filename], { env: { ...process.env, FATED_PLANT: name }, encoding: 'utf8' });
    const caught = run.status !== 0;
    console.log(`${caught ? 'caught' : 'MISSED'}: ${name}${caught ? ` (${(run.stderr.match(/AssertionError[^\n]*\n?[^\n]*/) || [''])[0].replace(/\s+/g, ' ').slice(0, 160)})` : ''}`);
    if (!caught) bad += 1;
  }
  process.exit(bad === 0 ? 0 : 1);
}

const cache = new Map();
function resolveTs(from, spec) {
  const base = path.resolve(path.dirname(from), spec);
  for (const f of [base + '.ts', path.join(base, 'index.ts'), base]) if (fs.existsSync(f) && fs.statSync(f).isFile()) return f;
  throw new Error(`cannot resolve ${spec} from ${from}`);
}
function loadTs(file) {
  if (cache.has(file)) return cache.get(file).exports;
  let code = fs.readFileSync(file, 'utf8');
  if (plant !== undefined && file === FATED_TS) {
    const edit = PLANTS[plant];
    assert.ok(edit && code.includes(edit[0]), `plant text found: ${plant}`);
    code = code.replace(edit[0], edit[1]);
  }
  const js = ts.transpileModule(code, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  const mod = { exports: {} };
  cache.set(file, mod);
  const req = (spec) => (spec.startsWith('.') ? loadTs(resolveTs(file, spec)) : require(spec));
  new Function('module', 'exports', 'require', js)(mod, mod.exports, req);
  return mod.exports;
}
const F = loadTs(FATED_TS);
const U = loadTs(path.join(OUT, 'starfieldplus/universe.ts'));
const SYSTEMS = { dwarf: 96, spiral: 224, giant: 320 };

let claims = 0;
const ok = (cond, what) => {
  assert.ok(cond, what);
  claims += 1;
};

// A few universes to deal into (the systems are what matter: planets, moons, rings), each cut to its kind's count.
const universes = [11, 12, 13, 14, 15].map((s) => U.makeUniverse(s));
const systemsOf = (i, kind) => universes[i % universes.length].slice(0, SYSTEMS[kind]);
// Fates where the whole cycle is one stage (age runs 0.0 .. 0.1, 0.3 .. 0.4, 0.7 .. 0.8 of a burn of 10 cycles).
const STAGE_FATE = { young: { ignite: 0, tau: 10, swallow: Infinity }, burning: { ignite: -3, tau: 10, swallow: Infinity }, fading: { ignite: -7, tau: 10, swallow: Infinity } };

// ---- 1. the same seed and cycle, the same list ----
{
  const sys = systemsOf(0, 'spiral');
  const a = F.fatedOf(777, 5, 'spiral', sys, STAGE_FATE.burning);
  const b = F.fatedOf(777, 5, 'spiral', U.makeUniverse(11).slice(0, 224), { ...STAGE_FATE.burning });
  ok(a.length > 0 && JSON.stringify(a) === JSON.stringify(b), '1: the same seed and cycle give the same list to the bit');
  ok(a.every((e, i) => i === 0 || a[i - 1].at <= e.at), '1: sorted by its moment');
  ok(new Set(a.map((e) => e.id)).size === a.length, '1: every id its own');
  const c = F.fatedOf(777, 6, 'spiral', sys, STAGE_FATE.burning);
  const bare = (list) => JSON.stringify(list.map(({ id, ...rest }) => rest));
  ok(bare(a) !== bare(c), '1: another cycle, another list');
  const home = [0, 1, 2].map((n) => F.fatedOf(1998, n, 'giant', sys, STAGE_FATE.burning, true));
  ok(bare(home[0]) !== bare(home[1]) && bare(home[1]) !== bare(home[2]), '1: HOME (one seed every cycle) has another list each cycle');
}

// ---- 2. counts and shares over 300 galaxies a stage ----
const tally = {};
for (const stage of ['young', 'burning', 'fading']) {
  for (const kind of ['dwarf', 'spiral', 'giant']) {
    let count = 0;
    const kinds = { comet: 0, ring: 0, fall: 0, pass: 0, caught: 0, spike: 0 };
    let mostFalls = 0;
    for (let g = 0; g < 300; g += 1) {
      const list = F.fatedOf(1000 + g * 7919, g % 9, kind, systemsOf(g, kind), STAGE_FATE[stage]);
      count += list.length;
      let falls = 0;
      for (const e of list) {
        kinds[e.kind] += 1;
        if (e.kind === 'fall') falls += 1;
      }
      mostFalls = Math.max(mostFalls, falls);
    }
    const mean = count / 300;
    const want = F.PER_CYCLE[kind] * (stage === 'young' ? 2 : 1);
    tally[`${stage} ${kind}`] = { mean: +mean.toFixed(2), want, comet: +(kinds.comet / count).toFixed(3), ring: +(kinds.ring / count).toFixed(3), fall: +(kinds.fall / count).toFixed(3), mostFalls };
    ok(Math.abs(mean / want - 1) <= 0.03, `2: ${stage} ${kind}: ${mean.toFixed(2)} a cycle, wanted ${want} within 3 points`);
    ok(mostFalls <= F.FALLS_MOST, `2: ${stage} ${kind}: at most ${F.FALLS_MOST} falls a galaxy (${mostFalls})`);
    const [comet, ring] = F.MIX[stage];
    // (V4a/V4c: the brief ones that are on take old slots; the mix is the old kinds' among the rest.)
    const brief = kinds.pass + kinds.caught + kinds.spike;
    count -= brief;
    ok(Math.abs(kinds.comet / count - comet / 100) <= 0.03, `2: ${stage} ${kind}: comets ${(100 * kinds.comet / count).toFixed(1)}%, wanted ${comet}`);
    if (stage !== 'fading') ok(Math.abs(kinds.ring / count - ring / 100) <= 0.03, `2: ${stage} ${kind}: rings ${(100 * kinds.ring / count).toFixed(1)}%, wanted ${ring}`);
    else ok(kinds.fall > 0 && kinds.fall / count <= 0.2 + 0.03, `2: fading ${kind}: falls happen, rarely (${(100 * kinds.fall / count).toFixed(1)}%)`);
    if (stage !== 'fading') ok(kinds.fall === 0, `2: ${stage} ${kind}: no fall before it fades`);
  }
}

// ---- 3. none outside the lit life ----
{
  const random = U.seeded(42);
  let checked = 0;
  for (let g = 0; g < 400; g += 1) {
    const fate = { ignite: random() * 1.2 - 0.3, tau: 0.05 + random() * 1.5, swallow: random() < 0.4 ? random() * 1.2 : Infinity };
    const list = F.fatedOf(5000 + g, 3, 'spiral', systemsOf(g, 'spiral'), fate);
    const from = Math.max(0, fate.ignite);
    const to = Math.min(1, fate.swallow);
    for (const e of list) {
      ok(e.at >= from && e.at <= to, `3: an event at ${e.at.toFixed(3)} inside the lit life ${from.toFixed(3)} .. ${to.toFixed(3)}`);
      checked += 1;
    }
  }
  ok(checked > 1000, `3: enough events looked at (${checked})`);
  const sys = systemsOf(1, 'giant');
  ok(F.fatedOf(9, 1, 'giant', sys, { ignite: Infinity, tau: 1, swallow: Infinity }).length === 0, '3: an unlit galaxy has none');
  ok(F.fatedOf(9, 1, 'giant', sys, { ignite: -3, tau: 1, swallow: Infinity }).length > 5, '3: one past its first burn time still has them');
  ok(F.fatedOf(9, 1, 'giant', sys, { ignite: -3, tau: 1, swallow: 0 }).length === 0, '3: a taken galaxy has none');
  ok(F.fatedOf(9, 1, 'giant', sys, { ignite: 0.5, tau: 1, swallow: 0.2 }).length === 0, '3: a galaxy swallowed before it lit has none');
}

// ---- 4. HOME ----
{
  const sys = universes[0];
  const fate = { ignite: -0.9, tau: 1.6, swallow: Infinity };
  const fading = F.fadingOf(fate);
  ok(fading !== null && Math.abs(fading[0] - 0.06) < 1e-9 && Math.abs(fading[1] - 0.7) < 1e-9, `4: HOME's fading stretch read from its dot (${fading})`);
  const kinds = new Set();
  let count = 0;
  for (let n = 0; n < 30; n += 1) {
    const list = F.fatedOf(1998, n, 'giant', sys, fate, true);
    count += list.length;
    for (const e of list) {
      kinds.add(e.kind);
      if (e.kind === 'fall') ok(e.at >= fading[0] && e.at < fading[1], `4: HOME's fall at ${e.at.toFixed(3)} inside its fading stretch`);
    }
  }
  ok(kinds.has('comet') && kinds.has('ring') && kinds.has('fall'), `4: HOME has every kind over 30 cycles (${[...kinds]})`);
  ok(Math.abs(count / 30 / F.PER_CYCLE.home - 1) < 0.05, `4: HOME has about ${F.PER_CYCLE.home} a cycle (${(count / 30).toFixed(2)})`);
  for (let n = 0; n < 30; n += 1) {
    const never = F.fatedOf(1998, n, 'giant', sys, { ignite: -0.1, tau: 50, swallow: Infinity }, true);
    ok(never.length > 0 && never.every((e) => e.kind !== 'fall'), '4: a HOME whose dot never fades this cycle has no fall');
  }
}

// ---- 5. the targets ----
{
  let rings = 0;
  let falls = 0;
  for (let g = 0; g < 300; g += 1) {
    const sys = systemsOf(g, 'giant');
    const list = F.fatedOf(31 + g, 2, 'giant', sys, STAGE_FATE.fading);
    const taken = new Map();
    const last = new Map();
    for (const e of list) {
      // (A second sun strikes nothing: no body is touched twice by one going by.)
      if (e.kind === 'pass' || e.kind === 'caught') continue;
      const s = sys[e.system];
      ok(s !== undefined, '5: the system is the galaxy\'s');
      const key = e.planet < 0 ? `${e.system}:s` : `${e.system}:${e.planet}`;
      if (last.has(key)) ok(e.at - last.get(key) >= F.APART - 1e-12, `5: two events on ${key} ${(e.at - last.get(key)).toFixed(3)} apart`);
      last.set(key, e.at);
      ok(!taken.has(key), `5: nothing happens to a world that has fallen (${key})`);
      if (e.kind === 'ring') {
        rings += 1;
        const planet = s.planets[e.planet];
        ok(planet.moons.length > 0 && !planet.ring && e.moon === 0, '5: a ring\'s planet had a moon and no ring, and its innermost moon breaks');
        ok(Math.abs(e.floor - Math.min(0.95, (F.MOON_FLOOR * planet.radius) / planet.moons[0].a)) < 1e-12, '5: a moon sinks to 1.6 planet radii');
      }
      if (e.kind === 'fall') {
        falls += 1;
        taken.set(key, true);
        ok(s.planets.length >= 2 && [...Array(e.planet).keys()].every((p) => taken.has(`${e.system}:${p}`)), '5: a fall takes the innermost world left, of a system with two or more');
        ok(Math.abs(e.floor - Math.min(0.95, s.radius / s.planets[e.planet].a)) < 1e-12, '5: a world falls to its sun\'s radius');
      }
      if (e.kind === 'comet') ok(Math.abs(Math.hypot(...e.from) - 1) < 1e-9 && (e.planet < 0 || e.planet < s.planets.length), '5: a comet comes from a direction, into a sun or one of its planets');
    }
  }
  ok(rings > 100 && falls > 50, `5: enough rings (${rings}) and falls (${falls}) looked at`);
}

// ---- 6. fatedState ----
{
  const minutes = 60;
  let shown = 0;
  for (let g = 0; g < 40; g += 1) {
    const sys = systemsOf(g, 'giant');
    const list = F.fatedOf(77 + g, 4, 'giant', sys, STAGE_FATE.fading);
    for (const e of list) {
      // (The brief ones sink no body: a SPIKE is played by spike-play.ts, check-cyclical-spike-play.)
      if (e.kind === 'comet' || e.kind === 'spike' || e.kind === 'pass' || e.kind === 'caught') continue;
      const eps = 1e-7;
      const [before, after] = [F.fatedState(list, e.at - eps, minutes), F.fatedState(list, e.at + eps, minutes)];
      const changed = [];
      for (const key of new Set([...before.bodies.keys(), ...after.bodies.keys()])) {
        const [p, q] = [before.bodies.get(key), after.bodies.get(key)];
        if (p === undefined || q === undefined || p.gone !== q.gone || Math.abs(p.size - q.size) > 1e-4) changed.push(key);
      }
      const own = e.kind === 'ring' ? `${e.system}:${e.planet}:${e.moon}` : `${e.system}:${e.planet}`;
      ok(changed.length === 1 && changed[0] === own, `6: across ${e.id}'s moment only its body changes (${changed})`);
      ok(after.bodies.get(own).gone && !before.bodies.get(own).gone, '6: gone from the moment on, not before');
      ok(e.kind !== 'ring' || (after.rings.has(`${e.system}:${e.planet}`) && !before.rings.has(`${e.system}:${e.planet}`)), '6: its planet has a ring from the moment on');
      // The sinking: starts with no step, never a jump over 2 percent a 60th of a second, at the floor at the moment.
      const length = F.sinkShare(e, minutes);
      const startOf = F.fatedState(list, e.at - length + eps, minutes).bodies.get(own);
      ok(startOf !== undefined && startOf.size > 0.999, `6: the sinking starts on its rail (${startOf && startOf.size.toFixed(4)})`);
      ok(!F.fatedState(list, e.at - length - 1e-4, minutes).bodies.has(own), '6: nothing touched before the sinking starts');
      let prev = 1;
      let worst = 0;
      const frame = 1 / 60 / (minutes * 60);
      for (let s = e.at - length; s < e.at; s += frame * 30) {
        const b = F.fatedState(list, s, minutes).bodies.get(own);
        const size = b === undefined ? 1 : b.size;
        worst = Math.max(worst, (prev - size) / 30);
        prev = size;
      }
      ok(worst < 0.02, `6: no picture-to-picture jump over 2 percent (${(worst * 100).toFixed(3)}%)`);
      ok(Math.abs(F.fatedState(list, e.at - eps, minutes).bodies.get(own).size - e.floor) < 1e-3, '6: at the floor at the moment');
      // Stopped: on its own rail, at every moment.
      const stopped = new Set([e.id]);
      ok(!F.fatedState(list, e.at + 0.01, minutes, stopped).bodies.has(own), '6: a stopped one is skipped (on its rail after the moment)');
      ok(!F.fatedState(list, e.at - length / 2, minutes, stopped).bodies.has(own), '6: a stopped one does not sink');
      // Dragged back: the moment before, as it was.
      ok(JSON.stringify([...F.fatedState(list, e.at - eps, minutes).bodies.keys()]) === JSON.stringify([...before.bodies.keys()]), '6: the clock dragged back undoes it');
      shown += 1;
    }
  }
  ok(shown > 50, `6: enough lasting events held (${shown})`);
}

console.log(JSON.stringify(tally));
console.log(`FATED F1: ${claims} claims held`);
