/* eslint-disable */
/**
 * CYCLICAL OMEGA, ONE TIME, step 1 (`app/lib/backdrops/starfieldplus/world-pace.ts`, `?onetime=1`): one calm day for each world, the same from space and from the ground. On the site's own steps, its
 * clock held by hand, no browser; twinkle, drift, the crowd and MOMENTS (shooting stars: each reader's own) at 0. Every page has the site's modules to itself, as two browsers do.
 *   a  ground   one who has stood on a world's ground ten, fifteen and twenty minutes, and one just come, given one view: every cell of the picture the same, at three hours, in five galaxies.
 *   b  tossed   ...and after the first went down and up twice, slept two minutes, and lost every third frame for a minute.
 *   c  orbit    one in orbit and one on the ground: the same sun over the same place, the same step of the weather, the same clouds; and a world is drawn where the view that follows it has it.
 *   d  light    the lit side is the weather's warm side; the sun rises in the east wherever a world doesn't turn backwards; a middling day is ten minutes long.
 *   e  off      with the switch off each reading is today's clock, to the bit; a) is then RED (two people see two moments: what this is for).
 *   w  words    what the page says of a world's time is what one sees: the corner's pace (read off how far the sun really went), the EDIT card's DAY, YEAR and SPIN, and a fated mark's span; off: word for word today's.
 *   s  storm    THE SAME STORM (`storm-record.ts`): one who has been at a world ten minutes and one just come, in one storm, given one view: every cell the same, its rings and names too, on a ground world
 *                and on a gas world; and for half a minute the same wind and the same flashes, picture by picture. Over a hand-over of the weather's runs a storm keeps its name, and no cloud leaps, then or at a
 *                step; time run back finds the same storms again at once. Nobody has a storm before its past is known.
 *   f  ledger   `simTime` and `worldClock` are left only where LEDGER says, each a date. (A rail put back on either, or a date taken off, is red here; where a rail shows, c is red too.)
 *
 * The pictures with the switch off against main's: `node Temp/SPLIT-OMEGA/same-sky.cjs <main> . --jobs 3` (all the same against 1c7cb380a, 2027-01-01).
 *
 *   node Temp/check-omega-one-time.cjs [--plants] [--part ground-0,orbit]
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');

const LIB = path.join(__dirname, '..', 'app', 'lib');
const BUILT = path.join(__dirname, 'one-time-out');
const PARTS = ['ground-0', 'ground-1', 'ground-2', 'ground-3', 'ground-4', 'tossed', 'orbit', 'light', 'words', 'storm-ground', 'storm-gas', 'storm-seam', 'off', 'ledger'];
const P = 'backdrops/starfieldplus/';
/** [the part that must go red, whose code is spoiled (`both` pages, or only `come`, the one just arrived), then file, from, to...] */
const PLANTS = {
  'the slowing is back': ['ground-0', 'both', [P + 'step.ts', 'if (ONE_TIME.on && terrain !== null) return 1;', ''], [P + 'step-ground.ts', 'if (ONE_TIME.on && state.features.omega) return { slowing: 0, day: Infinity };', '']],
  'the line is not followed near the ground': ['tossed', 'both', ['backdrops/cyclical/dive.ts', 'if (!free && galaxy.ease < 1 && !(ONE_TIME.on && galaxy.visit?.terrain)) return;', 'if (!free && (galaxy.ease < 1 || galaxy.visit?.terrain)) return;']],
  "the weather's year at the day's time": ['light', 'both', [P + 'climate.ts', 'const year = time * yearShare();', 'const year = time;']],
  'one rail left on simTime (where a world is drawn)': ['orbit', 'both', [P + 'draw-worlds.ts', 'placeOnOrbit(planet, orbitTime(state, k), at);', 'placeOnOrbit(planet, state.simRate === undefined ? state.t : state.simT, at);']],
  'one rail left on simTime (by the ledger)': ['ledger', 'both', [P + 'draw-moons.ts', 'placeOnOrbit(rail, orbitTime(state, k), layerAt);', 'placeOnOrbit(rail, simTime(state), layerAt);']],
  "the corner's old pace": ['words', 'both', ['backdrops/cyclical/dive.ts', 'worldSecond(GALAXY_DAY_S)', 'GALAXY_DAY_S']],
  "the card's day by the year's clock": ['words', 'both', ['backdrops/cyclical/edit-model.ts', 'ONE_TIME.on ? DAY_SCALE / 86_400 : UNITS.yearsPerSecond * 365.25', 'UNITS.yearsPerSecond * 365.25']],
  'the spin as one watches today': ['words', 'both', ['backdrops/cyclical/edit-model.ts', "row.key === 'spin' && ONE_TIME.on ? SPIN_A_DAY : UNITS_OF[row.key]", 'UNITS_OF[row.key]']],
  'the mark counts days': ['words', 'both', ['backdrops/marks.ts', 'ONE_TIME.on ? spanWords(s * WORLD_PACE) : `${s} DAYS`', '`${s} DAYS`']],
  'storms watched from your own coming': ['storm-ground', 'both', [P + 'step.ts', '(ONE_TIME.on ? stepRecord : stepStorms)', '(stepStorms)']],
  'the wind added up by each page': ['storm-ground', 'both', [P + 'inside.ts', 'mine.law.blown[g + n]]', 'inside.blown[n] + 0.01]']],
  'lightning with a memory': ['storm-gas', 'both', [P + 'inside.ts', '0.1 + 0.4 * hash(storms.key, n,', '0.1 + 0.4 * hash(storms.key + inside.count, n,']],
  'a name not handed on': ['storm-seam', 'both', [P + 'storm-record.ts', '    mine.who = row.who;', '']],
  'the past not kept': ['storm-seam', 'both', [P + 'storm-record.ts', 'else if (k < n - 1 && ch.rows.size > RUN.mix)', 'else if (ch.rows.size > RUN.mix)']],
  'from step to step with a hop': ['storm-seam', 'both', [P + 'storm-record.ts', '/ CLIMATE_DT - tick));', '/ CLIMATE_DT - tick)) * 0 + 1;']],
  'another pace for the one who comes': ['ground-0', 'come', [P + 'world-pace.ts', 'WORLD_PACE = 144;', 'WORLD_PACE = 145;']],
};
/** What is left on the clocks themselves, with why (`git grep`'s count a file, imports and comments left out). */
const LEDGER = {
  'cyclical/dive.ts': [10, 'the two flights to a crash (its date), the line everybody follows (real seconds), the pace meter, the crash log, the start of the cycle, the crash that is coming, the marks'],
  'cyclical/fated-hookup.ts': [1, "a crash's date (its worlds' places are `time`, an orbitTime)"],
  'starfieldplus/state.ts': [6, 'the two readings themselves, in and out of OMEGA; the gas; what is round a hole'],
};

/* ------------------------------------------------------------------ the site's code, for Node */

const js = (src) => require('typescript').transpileModule(src, { compilerOptions: { module: 'commonjs', target: 'es2022', esModuleInterop: true } }).outputText.replaceAll('import.meta.url', '"file:///none.js"');
const text = (file) => fs.readFileSync(path.join(LIB, file), 'utf8').replace(/\r\n/g, '\n');
/** Everything OMEGA's engine asks for, compiled once. */
function build(out) {
  fs.rmSync(out, { recursive: true, force: true });
  const seen = new Set();
  const left = ['backdrops/cyclical/dive.ts', 'backdrops/cyclical/def.ts', 'backdrops/cyclical/readout.ts', 'backdrops/cyclical/edit-type.ts', 'backdrops/marks.ts'];
  while (left.length > 0) {
    const file = left.pop();
    if (seen.has(file)) continue;
    seen.add(file);
    const code = js(text(file));
    const to = path.join(out, file.replace(/\.tsx?$/, '.js'));
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.writeFileSync(to, code);
    for (const [, name] of code.matchAll(/require\("(\.[^"]+)"\)/g)) {
      const base = path.posix.join(path.posix.dirname(file), name);
      const found = [`${base}.ts`, `${base}.tsx`, `${base}/index.ts`].find((one) => fs.existsSync(path.join(LIB, one)));
      if (found !== undefined) left.push(found);
    }
  }
}

/* ------------------------------------------------------------------ a page */

const [W, H] = [240, 135];
const FRAME = 1000 / 60;
const clock = { real: 0, perf: 0 };
// (What is worked out a few milliseconds at a time goes by this clock, a fixed step on at each reading: so a busy machine makes the same pictures.)
if (process.env.ONE_TIME_PART) performance.now = () => (clock.perf += 0.01);
/** One reader's page, its modules its own. */
function open(dir, on) {
  for (const key of Object.keys(require.cache)) if (key.startsWith(dir + path.sep)) delete require.cache[key];
  const need = (name) => require(path.join(dir, 'backdrops', name));
  const PACE = need('starfieldplus/world-pace.js');
  PACE.ONE_TIME.on = on;
  const [O, S, C, K, E] = ['cyclical/dive.js', 'cyclical/sim.js', 'cyclical/cycle.js', 'knobs.js', 'engine.js'].map(need);
  const M = Object.fromEntries(['state', 'flights', 'climate', 'turns', 'universe', 'edits', 'step-ground', 'whereabouts', 'draw-lists', 'terrain/index', 'grand', 'sun-now', 'inside', 'storms', 'nightsky', 'galaxy', 'heartveil'].map((name) => [name, need(`starfieldplus/${name}.js`)]));
  M.grand.CARE.on = false;
  S.AUTO.on = false;
  S.CYCLICAL_CLOCK.now = () => clock.real;
  S.CYCLICAL_CLOCK.perf = () => (clock.perf += 0.02);
  let seed = 11;
  const env = { w: W, h: H, pointer: null, solids: [], random: () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296), ground: 0 };
  const values = K.parseValues(need('cyclical/def.js').CYCLICAL_DEF, { twinkle: 0, drift: 0, crowd: 0, moments: 0, cell: 2 });
  const palette = Object.fromEntries(E.DYES.map((name, n) => [name, E.pixel((n * 97 + 20) % 256, (n * 57 + 140) % 256, (n * 151 + 60) % 256)]));
  const engine = O.omegaEngine;
  const p = { O, M, PACE, knobs: values, env, state: engine.init(env, values), at: (t) => C.CYCLE_EPOCH + 24 * 3_600_000 + t * 1000, step: () => engine.step(p.state, values, env), act: (name) => engine.action(p.state, name, values, env) };
  p.values = () => O.galaxyValues(p.state, values);
  p.draw = () => { const px = new Uint32Array(W * H); engine.render(p.state, values, px, palette, env); return px; };
  Object.defineProperty(p, 'galaxy', { get: () => p.state.galaxy });
  p.step();
  return p;
}
/** So many real seconds at so many pictures a second, for these pages side by side. */
const pass = (pages, seconds, per = 60) => { for (let n = Math.round(seconds * per); n > 0; n -= 1) { clock.real += 1000 / per; for (const p of pages) p.step(); } };
/** The `n`th of the young galaxies that stay. */
function dotOf(p, n) {
  const { cosmos } = p.state;
  for (let i = 40; i < cosmos.cycle.matter.n; i += 97) if (cosmos.cycle.swallow[i] > 0.75 && cosmos.rails.matterIn[i] !== 1 && ['young', 'burning'].includes(p.O.dotPlace(cosmos, i, p.knobs).stage) && (n -= 1) < 0) return i;
  throw new Error('no such galaxy');
}
/** Into a galaxy and to a world of it with ground and air, whose sun shines from now till the cycle's last quarter (the first, or the one named), in orbit. */
function go(p, dot, where = null, gas = false) {
  p.O.dive(p.state, dot, p.knobs, p.env);
  for (let n = 0; n < 200 && p.state.rung !== 'galaxy'; n += 1) p.step();
  assert.equal(p.state.rung, 'galaxy', 'dived in');
  const g = p.galaxy;
  const { livedBy, sunNow } = p.M['sun-now'];
  // (Its suns' lives are worked out a little a step.)
  for (let n = 0; n < 600 && livedBy(g) === null; n += 1) pass([p], 1 / 60);
  const { book, f } = livedBy(g);
  const shines = (k) => [f, 0.75].every((at) => sunNow(book, k, at).state === 'shining');
  const good = (k, q) => shines(k) && g.sb.how[k] === 0 && (gas ? p.M.climate.conditionsOf(g.systems, k, q)?.gas === true : p.M.climate.conditionsOf(g.systems, k, q) !== null && !p.M.edits.isBanded(g.systems[k].planets[q]) && p.M.turns.turnBody(g.systems, k, q).locked !== true && p.M['terrain/index'].terrainWorld(g.terrain, g.systems, k, q) !== null);
  for (let k = 0; where === null && k < 120; k += 1) for (let q = 0; where === null && q < g.systems[k].planets.length; q += 1) if (good(k, q)) where = [k, q];
  assert.ok(where !== null, 'a world with ground and air under a sun that shines');
  p.M.flights.goTo(g, where[0], p.values(), where[1]);
  g.visit.arrive = 1;
  return where;
}
const high = (p) => (p.galaxy.visit?.terrain ? Math.exp(p.galaxy.visit.terrain.c.lh) : Infinity);
/** Rolled down to the ground (a hundredth of a radius over it), and back up into orbit. */
function down(p, pages = [p]) { for (let n = 0; n < 2400 && high(p) > 0.01; n += 1) { if (n % 6 === 0) p.act('wheel-in'); pass(pages, 1 / 60); } assert.ok(high(p) <= 0.01, 'down on the ground'); }
function up(p, pages = [p]) { for (let n = 0; n < 2400 && p.galaxy.visit.terrain; n += 1) { if (n % 6 === 0) p.act('wheel-out'); pass(pages, 1 / 60); } assert.ok(!p.galaxy.visit.terrain, 'up in orbit'); }

/* ------------------------------------------------------------------ what two of them see */

/** `b` given `a`'s view: where it stands, how it looks, and nothing else of `a`'s. */
function given(a, b) {
  const [from, to] = [a.galaxy, b.galaxy];
  to.visit = structuredClone(from.visit);
  if (to.visit.terrain) to.visit.terrain.sun = from.visit.terrain.sun = null;
  Object.assign(to.camera, structuredClone(from.camera));
  Object.assign(to.lastCamera, structuredClone(from.lastCamera));
  for (const key of ['aim', 'ruler', 'outer']) to[key] = structuredClone(from[key]);
  to.outer.visit = to.visit;
  // (A galaxy's age is read once a second, on a beat each page counts for itself (`PHASE_EVERY`): between two beats the glow of its far gas is up to a second older for one. Here they keep one beat.)
  a.state.phase.tick = b.state.phase.tick = 0;
}
/** Cells that differ, of all. */
const differ = (one, two) => one.reduce((sum, v, i) => sum + (v === two[i] ? 0 : 1), 0);
/** The visited world's own numbers: its turn and its sun in its own frame, its weather. */
function hour(p) {
  const g = p.galaxy;
  const { system: k, planet: q } = g.visit;
  const { dayTime, orbitTime } = p.M.state;
  const sun = sunIn(p, k, q, dayTime(g, k), orbitTime(g, k));
  const grid = g.weather.grids.get(k * 16 + q);
  return { sun, tick: grid?.tick, ready: p.M.climate.ready(grid, dayTime(g, k), q), cloud: grid?.cloud, behind: (clock.real - p.at(0)) / 1000 - p.M.state.simTime(g) };
}
const FACE = { rx: 1, ry: 0, rz: 0, ux: 0, uy: 1, uz: 0, fx: 0, fy: 0, fz: 1 };
/** Toward its sun, in the world's own frame, at these two times. */
function sunIn(p, k, q, day, orbit) {
  const m = new Float64Array(9);
  const { systems } = p.galaxy;
  p.M.turns.planetFrame(m, 0, systems, k, q, day, orbit, FACE);
  const at = p.M.universe.placeOnOrbit(systems[k].planets[q], orbit, { x: 0, y: 0, z: 0 });
  const l = Math.hypot(at.x, at.y, at.z);
  const s = [-at.x / l, at.y / l, -at.z / l];
  return [0, 3, 6].map((r) => m[r] * s[0] + m[r + 1] * s[1] + m[r + 2] * s[2]);
}
const between = (a, b) => (Math.atan2(Math.hypot(a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]), a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) * 180) / Math.PI;
/** The sun and the weather of `a` and `b`, in words; and whether they are one. */
function apart(a, b) {
  const [x, y] = [hour(a), hour(b)];
  const sun = between(x.sun, y.sun);
  return { one: sun < 1e-3 && x.ready && y.ready && x.tick === y.tick && x.cloud.every((v, i) => v === y.cloud[i]), words: `their suns ${sun.toFixed(sun < 0.01 ? 6 : 1)} degrees apart, steps ${x.tick} and ${y.tick} of the weather, the first ${x.behind.toFixed(1)} s behind` };
}

/** One just come to `where`, given `a`'s view; both go on for some seconds; the pictures. */
function beside(a, dir, on, dot, where, stormy = null) {
  const b = open(dir, on);
  go(b, dot, where);
  // (Its weather is worked out in some twenty seconds, as for anybody.)
  pass([a, b], 30);
  // (`stormy`: what the first does to get into a storm while the other is there already.)
  stormy?.(a, b);
  given(a, b);
  pass([a, b], 4);
  // (Each picture standing alone, all of it made and in its place before it is shown, as for who asks for less motion. Otherwise the land of one just come is worked out over its first
  // pictures, a piece at a time, and the faint stars ease to where they belong over some sixty.)
  // KNOWN, and not this piece's, so left out of the claim, and only of it (the last picture has them, and how many cells they change is said):
  //   - which storms are followed, their dotted rings and what one sees of them from inside, hang on when one came (2026-12-23, check-omega-world-clock);
  //   - the other galaxies in the night sky stand where the map had them as each came in (`OmegaState.sky`), in inks each page brings up to date on a beat of its own;
  //   - the gas falling round the galaxy's great hole is moved on picture by picture from when each page first drew it (`heartveil.ts`).
  const followed = [a, b].map((p) => p.M.inside.INSIDE);
  const others = [a, b].flatMap((p) => [[p.M.storms, 'stormRings', p.M.storms.stormRings], [p.M.nightsky, 'drawSmall', p.M.nightsky.drawSmall], [p.M.galaxy, 'drawGalaxy', p.M.galaxy.drawGalaxy], [p.M.heartveil, 'drawVeils', p.M.heartveil.drawVeils]]);
  // (Both make their ground afresh: one who drew it before keeps finer pieces of it along the skyline, a cell here and there.)
  for (const p of [a, b]) p.galaxy.terrain.seen.clear();
  let [cells, all, one, two] = [0, 0, null, null];
  for (let n = 0; n < 5; n += 1) {
    pass([a, b], 1 / 3);
    const whole = n === 4;
    for (const p of [a, b]) p.env.still = p.galaxy.terrain.whole = true;
    for (const each of followed) each.on = whole || stormy !== null;
    for (const [from, name, was] of others) from[name] = whole || (stormy !== null && name === 'stormRings') ? was : () => 0;
    [one, two] = [a.draw(), b.draw()];
    for (const each of followed) each.on = true;
    for (const [from, name, was] of others) from[name] = was;
    for (const p of [a, b]) p.env.still = false;
    // (The first is the first after a gap.)
    if (whole) all = differ(one, two);
    else if (n > 0) cells = Math.max(cells, differ(one, two));
  }
  return { b, cells, all, inks: new Set(one).size, ...apart(a, b) };
}

/* ------------------------------------------------------------------ the parts */

function part(name, mine, come) {
  const words = [];
  const ok = (good, said) => { assert.ok(good, said); words.push(`  ${name}: ${said}`); };
  const on = process.env.ONE_TIME_OFF !== '1';
  if (name === 'ledger') {
    const found = {};
    const walk = (dir) => { for (const e of fs.readdirSync(path.join(LIB, dir), { withFileTypes: true })) { const file = `${dir}/${e.name}`; if (e.isDirectory()) walk(file); else if (e.name.endsWith('.ts')) { const spoiled = (JSON.parse(process.env.ONE_TIME_SPOIL ?? '[]')).filter(([f]) => f === file); let src = text(file); for (const [, a, b] of spoiled) src = src.replace(a, () => b); src = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/^(import|export) \{[^}]*\} from .*$/gm, ''); const n = [...src.matchAll(/\b(simTime|worldClock)\(/g)].length; if (n > 0) found[file.slice('backdrops/'.length)] = n; } } };
    walk('backdrops');
    const want = Object.fromEntries(Object.entries(LEDGER).map(([file, [n]]) => [file, n]));
    assert.deepEqual(found, want, 'simTime and worldClock are asked only where the ledger says');
    ok(true, `simTime and worldClock are asked in ${Object.keys(want).length} files, ${Object.values(want).reduce((a, b) => a + b)} times, each a date`);
    return words;
  }
  const { CYCLE_EPOCH } = require(path.join(mine, 'backdrops/cyclical/cycle.js'));
  const first = (at, lit = on) => { clock.real = CYCLE_EPOCH + 24 * 3_600_000 + at * 1000; return open(mine, lit); };

  if (name.startsWith('ground-')) {
    const n = Number(name.slice(7));
    const a = first(1200);
    const dot = dotOf(a, n);
    const where = go(a, dot);
    down(a);
    let stood = 0;
    // (Galaxies light some twenty minutes into the hour, and these stay till its last quarter.)
    for (const minutes of [10, 5, 5]) {
      // (The first galaxy's ten minutes at sixty pictures a second, all else at ten.)
      pass([a], minutes * 60, n === 0 && stood === 0 ? 60 : 10);
      stood += minutes;
      const seen = beside(a, come, on, dot, where);
      ok(seen.cells === 0 && seen.one && seen.inks > 20, `galaxy ${n + 1}, world ${where}, ${stood} minutes on the ground and one just come: ${seen.cells} of ${W * H} cells differ (${seen.inks} inks), ${seen.words}; with each one's own storms, far galaxies and falling gas ${seen.all}`);
    }
  }
  if (name === 'tossed') {
    const a = first(1300);
    const dot = dotOf(a, 1);
    const where = go(a, dot);
    for (let n = 0; n < 2; n += 1) { down(a); pass([a], 20); up(a); pass([a], 5); }
    down(a);
    clock.real += 120_000;
    pass([a], 5);
    for (let n = 0; n < 3600; n += 1) { clock.real += FRAME; if (n % 3 !== 2) a.step(); }
    const seen = beside(a, come, on, dot, where);
    ok(seen.cells === 0 && seen.one, `down and up twice, two minutes asleep, every third frame lost: ${seen.cells} cells differ from one just come, ${seen.words}; with each one's own storms, far galaxies and falling gas ${seen.all}`);
  }
  if (name === 'orbit') {
    const a = first(1400);
    const dot = dotOf(a, 2);
    const where = go(a, dot);
    const b = open(come, on);
    go(b, dot, where);
    down(a, [a, b]);
    pass([a, b], 240, 10);
    pass([a, b], 2);
    const seen = apart(a, b);
    ok(a.galaxy.visit.terrain && !b.galaxy.visit.terrain && seen.one, `one on the ground, one in orbit, four minutes on: ${seen.words}`);
    ok(a.galaxy.ease === 1 && Math.abs(hour(a).behind) < 0.05, 'nothing is slowed down there');
    // A world is drawn where the view that follows it has it, and its moons, its sun's others: by the very list the picture is made from.
    b.draw();
    const s = b.M['draw-lists'].scratch;
    const want = b.M.whereabouts.planetPlace(b.galaxy, where[0], where[1], { x: 0, y: 0, z: 0 });
    let gap = Infinity;
    for (let n = 0; n < s.which.length; n += 1) if (s.which[n] === where[0] * 16 + where[1] + 1 && s.system[n] === where[0]) gap = Math.min(gap, Math.hypot(s.wx[n] - want.x, s.wy[n] - want.y, s.wz[n] - want.z));
    ok(gap < 1e-4, `the world followed is drawn where it is followed (${gap.toExponential(1)} off)`);
  }
  if (name === 'light') {
    const a = first(1534);
    go(a, dotOf(a, 0));
    const g = a.galaxy;
    const { climate: CL, turns: T } = a.M;
    const [day, orbit] = [a.M.state.dayTime(g, 0), a.M.state.orbitTime(g, 0)];
    let [worlds, worst, cold, risen, wrong, back] = [0, 0, 0, 0, 0, 0];
    for (let k = 0; k < 60; k += 1) g.systems[k].planets.forEach((planet, q) => {
      const c = CL.conditionsOf(g.systems, k, q);
      if (c === null) return;
      worlds += 1;
      const grid = CL.ruleGrid(c, day);
      const sun = sunIn(a, k, q, day, orbit);
      const off = Math.atan2(sun[2], sun[0]) - grid.sunAt;
      worst = Math.max(worst, (Math.abs(Math.atan2(Math.sin(off), Math.cos(off))) * 180) / Math.PI);
      // The warm side: the grid's heat, weighed round the world, against the sun's longitude.
      let [x, z] = [0, 0];
      for (let j = 0; j < CL.LAT; j += 1) for (let i = 0; i < CL.LON; i += 1) { const lon = ((i + 0.5) * 2 * Math.PI) / CL.LON, w = grid.heat[j * CL.LON + i] * Math.cos(-Math.PI / 2 + ((j + 0.5) * Math.PI) / CL.LAT); x += w * Math.cos(lon); z += w * Math.sin(lon); }
      if (x * sun[0] + z * sun[2] < 0.9 * Math.hypot(x, z) * Math.hypot(sun[0], sun[2])) cold += 1;
      // Sunrise, at the equator: the sun comes over the edge on the side the ground turns toward. (The world's frame: x longitude 0, y its north, z square to both; east at longitude 0 is the way it turns.)
      const body = T.turnBody(g.systems, k, q);
      if (body.locked === true) return;
      const turn = (2 * Math.PI) / Math.abs(body.spin);
      const m = [new Float64Array(9), new Float64Array(9)];
      T.planetFrame(m[0], 0, g.systems, k, q, day, orbit, FACE);
      T.planetFrame(m[1], 0, g.systems, k, q, day + turn / 1000, orbit, FACE);
      const north = [m[0][3], -m[0][4], m[0][5]];
      const here = (i) => [m[i][0], -m[i][1], m[i][2]];
      const [p0, p1] = [here(0), here(1)];
      const east = [north[1] * p0[2] - north[2] * p0[1], north[2] * p0[0] - north[0] * p0[2], north[0] * p0[1] - north[1] * p0[0]];
      const goesEast = east.reduce((sum, v, i) => sum + v * (p1[i] - p0[i]), 0) > 0;
      if (goesEast !== body.spin > 0) wrong += 1;
      if (body.spin < 0) back += 1; else risen += 1;
      // (And the weather's sun goes over its ground the same way: from the east, unless it turns backwards.)
      const later = CL.ruleGrid(c, day + turn / 50).sunAt - grid.sunAt;
      if (Math.sin(later) < 0 !== body.spin > 0 && Math.abs(Math.sin(later)) > 1e-3) wrong += 1;
    });
    ok(worlds > 50 && worst < 1e-3 && cold === 0, `${worlds} worlds: the weather's sun stands where the light comes from (${worst.toExponential(1)} degrees at most), and the lit side is the warm side`);
    ok(wrong === 0 && risen > 20 && back > 0, `the sun rises in the east on ${risen} worlds, and in the west on the ${back} that turn backwards`);
    const real = ((2 * Math.PI) / 0.09 / (a.PACE.dayAt(1000, 0) / 1000));
    ok(Math.abs(real - 600) < 1, `a middling world's day is ${real.toFixed(1)} real seconds`);
    const year = (2 * Math.PI) / g.systems[0].planets[0].n / (a.PACE.orbitAt(1000, 0) / 1000);
    ok(year > 3600, `the innermost world of the first sun goes round in ${(year / 3600).toFixed(1)} real hours`);
    ok([['?onetime=1', true], ['?onetime=0', false], ['', false]].every(([s, want]) => a.PACE.oneTimeAsked(s) === want), 'the address asks for it with ?onetime=1');
  }
  if (name === 'words') {
    const said = (lit) => {
      const a = first(1300, lit);
      const where = go(a, dotOf(a, 0));
      const g = a.galaxy, need = (file) => require(path.join(mine, 'backdrops', file));
      const [R, M, T, MK, { bodiesOf }] = ['cyclical/readout.js', 'cyclical/edit-model.js', 'cyclical/edit-type.js', 'marks.js', 'starfieldplus/layers.js'].map(need);
      const rate = a.O.omegaEngine.meters(a.state, a.knobs, a.env).find((m) => m.id === 'galaxy-rate').value;
      const pace = R.paceLine(0.33, true, rate, 28e6 * 31_557_600);
      const [k, q] = where, state = M.makeEditState(g.systems, bodiesOf(g.systems), k, a.M.state.orbitTime(g, k), { m: 1, r: 1 });
      const row = (key) => M.cardOf(state, `s${k}p${q}`).rows.find((r) => r.key === key);
      // What one sees: how far it turns, and goes round, in ten real seconds.
      const spin = Math.abs(a.M.turns.turnBody(g.systems, k, q).spin), turned = spin * (a.M.state.dayTime(g, k, 10) - a.M.state.dayTime(g, k)), gone = g.systems[k].planets[q].n * (a.M.state.orbitTime(g, k, 10) - a.M.state.orbitTime(g, k));
      return { rate, pace, dayS: (20 * Math.PI) / turned, yearS: (20 * Math.PI) / gone, day: row('day').value, year: row('year').value, spin: T.readRow(row('spin'), 0), tip: row('spin').tip, mark: MK.fatedWords({ left: 252, what: 'X', stopped: -1 }, 0)[0] };
    };
    if (on) {
      const s = said(true);
      ok(s.pace.startsWith('ITS WORLDS 1 S = 2.4 MIN · THE UNIVERSE'), `the corner says ${s.pace}`);
      ok(Math.abs(s.day * 86_400 / s.rate / s.dayS - 1) < 1e-3, `the card's DAY is ${s.day.toFixed(3)} days, at the corner's pace ${(s.day * 1440 / (s.rate / 60) / 60).toFixed(2)} real minutes: it turns once in ${(s.dayS / 60).toFixed(2)}`);
      ok(Math.abs(s.year * 31_557_600 / s.rate / s.yearS - 1) < 2e-3, `its YEAR is ${s.year.toFixed(3)} years: it goes round once in ${(s.yearS / 3600).toFixed(1)} real hours, ${(s.year * 31_557_600 / s.rate / 3600).toFixed(1)} by the card`);
      ok(s.spin.unit.word === 'TURNS/DAY' && Math.abs(Math.abs(Number(s.spin.text)) * s.day - 1) < 0.01 && !/WATCH/.test(s.tip), `its SPIN is ${s.spin.text} ${s.spin.unit.word}`);
      ok(s.mark === 'FATED · IN 4:12 (10 H 4 MIN)', s.mark);
    }
    const s = said(false);
    ok(s.pace.startsWith('ITS WORLDS 1 S = 1 DAY · ') && s.spin.unit.word === 'TURNS/MIN' && /AS YOU WATCH/.test(s.tip) && s.mark === 'FATED · IN 4:12 (252 DAYS)' && Math.abs(s.day / (s.dayS * 32.2634) - 1) < 1e-2, `switched off, today's words: ${s.pace.split(' · ')[0]}, ${s.spin.text} ${s.spin.unit.word}, ${s.mark}`);
  }
  if (name === 'storm-ground' || name === 'storm-gas') {
    const gas = name === 'storm-gas';
    const a = first(1300);
    const dot = dotOf(a, 0);
    const where = go(a, dot, null, gas);
    pass([a], 600, 10);
    // (The first has seen lightning there before the other comes.)
    if (gas) for (let n = 0; n < 900; n += 1) { pass([a], 1 / 30, 30); a.draw(); }
    const before = a.galaxy.storms.inside.count;
    let [felt, rode, blind] = [0, '', 0];
    const into = (p, q) => {
      // (Nobody is told of a storm whose past isn't known: the other, just come, was shown none of another name than the first has.)
      const names = new Set(p.galaxy.storms.list.map((one) => one.name));
      blind = q.galaxy.storms.list.filter((one) => !names.has(one.name)).length;
      for (let n = 0; n < 12 && felt < 0.35; n += 1) {
        // (FOLLOW rides the strongest storm named; with none there it would go on to the next world.)
        for (let t = 0; t < 300 && !p.galaxy.storms.list.some((one) => !one.over && one.seen >= 25 && one.light > 0.5); t += 1) pass([p, q], 0.5, 10);
        // (A gas world is looked at from orbit: down in its clouds time itself is still slowed for whoever is there, `giants.ts`, and the two would not be at one moment.)
        if (gas) break;
        if (p.galaxy.storms.ride === null) p.act('follow');
        for (let t = 0; t < 40 && felt < 0.35; t += 1) { pass([p, q], 1, 30); p.draw(); if (p.galaxy.storms.ride !== null) [felt, rode] = [p.M.inside.FELT.storm, p.galaxy.storms.ride.storm.name]; }
      }
      // (Let go of, where it stands: a ride moves the view on, and only one of them rides.)
      p.act('storm:');
    };
    const seen = beside(a, come, on, dot, where, into);
    if (!gas) ok(felt >= 0.35, `a ground world (${where}): down in the storm ${rode}, ${Math.round(felt * 100)} in 100 of it all round`);
    else ok(a.galaxy.storms.list.some((one) => one.light > 0.5), `a gas world (${where}), from orbit: ${a.galaxy.storms.list.length} storms`);
    ok(blind === 0, 'one just come is shown no storm the other has not');
    ok(seen.cells === 0 && seen.one && seen.inks > 20, `ten minutes there and one just come, in the one storm: ${seen.cells} of ${W * H} cells differ (${seen.inks} inks), ${seen.words}; with each one's own far galaxies and falling gas ${seen.all}`);
    // The wind and the flashes, picture by picture, as for anybody (no less motion asked for).
    const { b } = seen;
    // (To a millionth: each page's clock is its own sum, and they part in the twelfth place.)
    const now = (p) => { const { inside, list } = p.galaxy.storms; return JSON.stringify([inside.age > -0.07 && inside.age < 0.69 ? [inside.flash.slot, inside.age, inside.flash.x, inside.flash.bolt] : 0, inside.whose, inside.carried, inside.blown, inside.way, list.map((one) => [one.name, one.y, one.size, one.top, one.light])], (_, v) => (typeof v === 'number' ? Math.round(v * 1e6) / 1e6 + 0 : v)); };
    /** The same, but for the last digit of a rounding. */
    const alike = (x, y) => { const [p, q] = [x, y].map((v) => v.split(/(-?\d+\.?\d*)/)); return p.length === q.length && p.every((v, i) => v === q[i] || Math.abs(Number(v) - Number(q[i])) < 2e-6); };
    let [odd, lit, was, which] = [0, 0, NaN, ''];
    // (Down in one a picture is dear: a quarter of a minute there.)
    const many = gas ? 1800 : 900;
    for (let n = 0; n < many; n += 1) {
      pass([a, b], 1 / 60);
      if (n % (gas ? 2 : 3) !== 0) continue;
      a.draw();
      b.draw();
      if (!alike(now(a), now(b))) { odd += 1; which ||= [a, b].map(now).join(' | ').slice(0, 900); }
      const { inside } = a.galaxy.storms;
      if (inside.age >= 0 && inside.age < 0.7 && inside.flash.slot !== was) [lit, was] = [lit + 1, inside.flash.slot];
    }
    ok(odd === 0, `${many / 60} seconds on, ${odd} looks with another wind, another storm or another flash for one of the two${odd > 0 ? `; the first: ${which}` : ''}`);
    if (gas) ok(before > 0 && lit > 0, `${lit} flashes in it, each in the same second for both (the first had seen ${before} before the other came)`);
  }
  if (name === 'storm-seam') {
    const C = require(path.join(mine, 'backdrops/starfieldplus/climate.js')), R = require(path.join(mine, 'backdrops/starfieldplus/storm-record.js'));
    const seam = C.RUN.serves * R.STEP_S;
    let [stood, other, twice, leaps, most, none, steps, where, out, stuck, held] = [0, 0, 0, 0, 0, 0, 0, '', 0, 0, ''];
    for (const [n, gas] of [[0, false], [1, true], [2, true], [3, false]]) {
      const a = first(2 * seam - 200);
      go(a, dotOf(a, n), null, gas);
      pass([a], 60, 30);
      const passed = new Map();
      let last = new Map();
      const dim = new WeakMap();
      let [hourWas, hourNow] = [NaN, a.M.state.dayTime(a.galaxy, 0)];
      const look = (fresh) => {
        [hourWas, hourNow] = [hourNow, a.M.state.dayTime(a.galaxy, 0)];
        const list = a.galaxy.storms.list;
        steps += 1;
        if (fresh && list.length === 0) none += 1;
        // (Two at one place: one that the next run has too, and nobody knew it again.)
        if (list.some((one, i) => one.light > 0.3 && !one.over && list.some((also, j) => j > i && also.light > 0.3 && !also.over && one.x * also.x + one.y * also.y + one.z * also.z > Math.cos(0.1)))) twice += 1;
        // (One goes out in four seconds once it is over, and never before: none fades in a second because its past is being looked for.)
        for (const one of list) { if (!one.over && dim.has(one) && dim.get(one) - one.light > 0.05) out += 1; dim.set(one, one.light); }
        const now = new Map(list.map((one) => [one, [one.name, one.x, one.y, one.z, ...one.law.blown]]));
        for (const [one, [name, x, y, z, ...blown]] of now) {
          const was = last.get(one);
          if (was === undefined) {
            // (One that stands where another has just stood, grown already, is the same storm by another name.)
            if (one.light > 0.1) for (const [gone, [old, x0, y0, z0]] of last) if (!now.has(gone) && old !== name && x * x0 + y * y0 + z * z0 > Math.cos(0.1)) other += 1;
            continue;
          }
          const by = Math.max(...blown.map((v, i) => Math.abs(v - was[i + 4])));
          most = Math.max(most, by);
          // (One that is to be seen, while time goes on: as it turns round to run back it stands for a moment itself.)
          if (by === 0 && one.light > 0.05 && Math.abs(hourNow - hourWas) > 1e-4) { stuck += 1; held ||= `${gas ? 'gas' : 'ground'} world ${n}, step ${(hourNow / C.CLIMATE_DT).toFixed(2)}, time went ${(hourNow - hourWas).toFixed(5)}, ${name}, born ${one.law.who.born}, shows ${one.light.toFixed(2)}, over ${one.over}, blown ${blown.map((v) => v.toFixed(2)).join(' ')}`; }
          if (by > 0.3 || x * was[1] + y * was[2] + z * was[3] < Math.cos(0.05)) { leaps += 1; where ||= `${gas ? 'gas' : 'ground'} world ${n}, step ${(a.M.state.dayTime(a.galaxy, 0) / C.CLIMATE_DT).toFixed(1)}, ${name}, born ${one.law.who.born}, shows ${one.light.toFixed(2)}, over ${one.over}, wind blown by ${blown.map((v, i) => (v - was[i + 4]).toFixed(2)).join(' ')}, of ${blown.map((v) => v.toFixed(0)).join(' ')}, moved ${Math.acos(Math.min(1, x * was[1] + y * was[2] + z * was[3])).toFixed(3)}`; }
        }
        last = now;
      };
      // Over the seam, and a minute past it, ten looks a second.
      const before = new Set();
      for (let t = 0; t < 2600; t += 1) {
        pass([a], 0.1, 10);
        look(false);
        if (t === 400) for (const one of a.galaxy.storms.list) if (!one.over && one.seen >= 25) before.add(one.name);
        if (t >= 2200) passed.set(Math.round(a.M.state.dayTime(a.galaxy, 0) * 20), a.galaxy.storms.list.map((one) => one.name).sort().join());
      }
      stood += a.galaxy.storms.list.filter((one) => before.has(one.name)).length;
      // Back again over the same half minute: the same storms.
      a.knobs.backwards = true;
      let met = 0;
      for (let t = 0; t < 300; t += 1) { pass([a], 0.1, 10); const then = passed.get(Math.round(a.M.state.dayTime(a.galaxy, 0) * 20)); if (then === undefined) continue; if (then === a.galaxy.storms.list.map((one) => one.name).sort().join()) met += 1; else none += 1; }
      assert.ok(met > 20, `time run back: ${met} moments met again`);
      a.knobs.backwards = false;
    }
    ok(stood >= 4, `four worlds, each over a hand-over of the weather's runs: ${stood} storms stood before it and after it, by the same names`);
    ok(other === 0 && twice === 0, `none took another name where it stood (${other}), nor stood there twice (${twice} looks)`);
    ok(out === 0 && stuck === 0, `none went out before its time (${out} looks), and the wind never stood still in one (${stuck}${held && `; the first: ${held}`})`);
    ok(leaps === 0, `in ${steps} looks no storm and no cloud leapt: the wind blew it ${most.toFixed(3)} at the most in a tenth of a second${leaps > 0 ? `; ${leaps} did, the first: ${where}` : ''}`);
    ok(none < 12, `time run back half a minute: the same storms, at once (${none} moments otherwise, where one comes or goes)`);
  }
  if (name === 'off') {
    const a = first(1300, false);
    const dot = dotOf(a, 0);
    const where = go(a, dot);
    const same = () => { const g = a.galaxy, S = a.M.state; for (const k of [-1, 0, 7]) for (const more of [0, 1.5]) assert.ok(S.orbitTime(g, k, more) === S.simTime(g) + more && S.dayTime(g, k, more) === S.worldClock(g) + more, 'off: the readings are the clocks'); };
    same();
    down(a);
    same();
    ok(a.galaxy.ease < 0.5, `switched off: the readings are today's clocks to the bit, and the ground slows time as it did (${a.galaxy.ease.toFixed(3)})`);
    pass([a], 600, 10);
    const seen = beside(a, come, false, dot, where);
    ok(seen.cells > 0 && !seen.one, `switched off, a) is red, as today: ${seen.cells} of ${W * H} cells differ, ${seen.words}`);
  }
  return words;
}

/* ------------------------------------------------------------------ all of them */

const run = (name, mine, come, more = {}) => new Promise((done) => {
  const child = spawn(process.execPath, [__filename], { env: { ...process.env, ONE_TIME_PART: name, ONE_TIME_MINE: mine, ONE_TIME_COME: come, ...more } });
  let out = '';
  for (const s of [child.stdout, child.stderr]) s.on('data', (d) => (out += d));
  child.on('close', (status) => done({ status, out }));
});
async function several(jobs) {
  const left = [...jobs];
  await Promise.all(Array.from({ length: Math.max(2, Math.min(4, os.cpus().length)) }, async () => { while (left.length > 0) await left.shift()(); }));
}
async function main() {
  const arg = (n) => { const i = process.argv.indexOf(n); return i < 0 ? null : process.argv[i + 1]; };
  let red = 0;
  build(BUILT);
  if (!process.argv.includes('--plants')) await several(PARTS.filter((name) => arg('--part') === null || arg('--part').split(',').includes(name)).map((name) => async () => {
    const got = await run(name, BUILT, BUILT);
    if (got.status !== 0) red += 1;
    console.log(got.status === 0 ? got.out.trimEnd() : `RED ${name}: ${(got.out.match(/AssertionError[^\n]*(\n(?! {4}at)[^\n]+)*/) ?? [got.out.slice(-1500)])[0].slice(0, 1200)}`);
  }));
  else await several(Object.entries(PLANTS).filter(([name]) => !arg('--plants') || name.includes(arg('--plants'))).map(([name, [asked, whose, ...spoils]], n) => async () => {
    const dir = path.join(__dirname, `one-time-out-plant-${n}`);
    fs.rmSync(dir, { recursive: true, force: true });
    fs.cpSync(BUILT, dir, { recursive: true });
    let found = true;
    for (const [file, from, to] of spoils) { const src = text(file); found &&= src.split(from).length === 2; fs.writeFileSync(path.join(dir, file.replace(/\.ts$/, '.js')), js(src.replace(from, () => to))); }
    const got = found ? await run(asked, whose === 'both' ? dir : BUILT, dir, { ONE_TIME_SPOIL: JSON.stringify(spoils) }) : { status: 0, out: 'its text is not in the code' };
    const line = (got.out.match(/AssertionError[^\n]*/) ?? [''])[0];
    const caught = got.status !== 0 && line !== '';
    if (!caught) red += 1;
    console.log(`${caught ? 'caught' : 'MISSED'}: ${name}, by ${asked}: ${line.slice(0, 330) || got.out.slice(-800)}`);
    fs.rmSync(dir, { recursive: true, force: true });
  }));
  fs.rmSync(BUILT, { recursive: true, force: true });
  console.log(red === 0 ? 'check-omega-one-time: all held' : `check-omega-one-time: ${red} RED`);
  process.exit(red === 0 ? 0 : 1);
}
// (Its pages, for the check of the shared pace.)
if (require.main !== module) module.exports = { build, open, pass, dotOf, go, down, up, given, differ, hour, sunIn, clock, js, text, FRAME, W, H };
else if (process.env.ONE_TIME_PART) console.log(part(process.env.ONE_TIME_PART, process.env.ONE_TIME_MINE, process.env.ONE_TIME_COME).join('\n'));
else void main();
