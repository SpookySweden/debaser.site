/**
 * A moon is always lighter than its planet in the live sky (the coordinator's fix (b), 2026-12-12: "Moons can be heavier than
 * their planet. Find the cause, then make a moon always lighter than its planet").
 *
 * The cause: EDIT takes a system off its rails into the live sandbox (`app/lib/backdrops/cyclical/edit-live.ts`, `take`), and
 * every world there pulled with R4's planet weight, 0.04 + 0.1 r. Its 0.04 floor made a small moon nearly as heavy as its
 * planet (system 93 of the galaxy dived into below: moons of 0.094 and 0.087 weighed 0.049 each against their planet's 0.078);
 * the two moons met, the pair (0.098) outweighed the planet and swallowed it in three seconds. The generation itself is
 * sound: a moon is 0.05 to 0.12 across, only planets over 0.32 have moons, and the card's masses (4 a unit of radius) agree.
 * Now a moon pulls with `0.1 r` at its card mass (no floor), so it is lighter than its planet whenever its card says it is.
 *
 * Held here, on the engine the page runs (`omegaEngine`), dived into the same galaxy as Temp/check-cyclical-dive.cjs section 13:
 *   1. the system nearest the middle with a planet of two or more moons, taken off its rails by a mass edit on its sun: every
 *      moon lighter than its planet in the sky, and its moons together lighter too;
 *   2. 240 steps (4 s) on: no moon ever heavier than its planet while both are there, and every planet with moons still there;
 *   3. the card reads each moon's mass back as it was set (a moon is not read as a planet).
 * Plants (--plants): each must fail.
 *
 * Compiled fresh on every run:
 *   npx tsc app/lib/backdrops/cyclical/dive.ts app/lib/backdrops/cyclical/def.ts app/lib/backdrops/starfieldplus/def.ts app/lib/backdrops/backdrop.worker.ts app/lib/backdrops/knobs.ts app/lib/backdrops/engine.ts --outDir Temp/cyclical-moon-weight-out --rootDir app/lib --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop --strict
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const BUILT = path.join(__dirname, 'cyclical-moon-weight-out');
// Plants on the compiled edit-live.js (the forms tsc writes): each run in its own copy of the compiled tree.
const PLANTS = {
  'moon-weighs-as-planet': ["b.role === 'moon' ? b.m * MOON_PULL : planetPull(b)", 'planetPull(b)'],
  'moon-read-as-planet': ["cardMassOf(f, b.role === 'moon')", 'cardMassOf(f)'],
};
if (process.argv.includes('--plants')) {
  let bad = 0;
  for (const [name, [from, to]] of Object.entries(PLANTS)) {
    const dir = path.join(__dirname, `cyclical-moon-weight-plant-${name}`);
    fs.rmSync(dir, { recursive: true, force: true });
    fs.cpSync(BUILT, dir, { recursive: true });
    const file = path.join(dir, 'backdrops/cyclical/edit-live.js');
    const code = fs.readFileSync(file, 'utf8');
    if (!code.includes(from)) {
      console.log(`NO PLANT TEXT: ${name}`);
      bad += 1;
      continue;
    }
    fs.writeFileSync(file, code.replace(from, to));
    const run = spawnSync(process.execPath, [__filename], { env: { ...process.env, MOON_WEIGHT_OUT: dir }, encoding: 'utf8' });
    fs.rmSync(dir, { recursive: true, force: true });
    const caught = run.status !== 0 && /AssertionError/.test(run.stderr);
    console.log(`${caught ? 'caught' : 'MISSED'}: ${name}${caught ? ` (${(run.stderr.match(/AssertionError[^\n]*/) || [''])[0].slice(0, 200)})` : ''}`);
    if (!caught) bad += 1;
  }
  process.exit(bad === 0 ? 0 : 1);
}

const OUT = path.join(process.env.MOON_WEIGHT_OUT || BUILT, 'backdrops');
const O = require(path.join(OUT, 'cyclical/dive.js'));
const S = require(path.join(OUT, 'cyclical/sim.js'));
const C = require(path.join(OUT, 'cyclical/cycle.js'));
const { CYCLICAL_DEF } = require(path.join(OUT, 'cyclical/def.js'));
const ST = require(path.join(OUT, 'starfieldplus/sim.js'));
const K = require(path.join(OUT, 'knobs.js'));
require(path.join(OUT, 'starfieldplus/grand.js')).CARE.on = false;
const E = require(path.join(OUT, 'engine.js'));
const EW = require(path.join(OUT, 'cyclical/edit-words.js'));
require(path.join(OUT, 'cyclical/structure.js')).HOME_ISLANDS.on = false;

let passed = 0;
const ok = (condition, message) => {
  assert.ok(condition, message);
  passed += 1;
};
const palette = Object.fromEntries(E.DYES.map((name, n) => [name, E.pixel((n * 97 + 20) % 256, (n * 57 + 140) % 256, (n * 151 + 60) % 256)]));
const engine = O.omegaEngine;
S.AUTO.on = false;
// The cosmos at the dive check's moment (Temp/check-cyclical-dive.cjs), so the galaxy is the one its section 13 dives into.
const LENGTH = 60 * 60_000;
const REAL = C.CYCLE_EPOCH + 24 * LENGTH + Math.round(0.3 * LENGTH);
S.CYCLICAL_CLOCK.now = () => REAL;
const values = K.parseValues(CYCLICAL_DEF, { twinkle: 0, crowd: 0 });
const w = 228;
const h = 128;
const centre = { x: Math.floor(w / 2), y: Math.floor(h / 2), down: false };
const env = { w, h, pointer: centre, solids: [], random: Math.random, ground: 0 };

const state = engine.init(env, values);
engine.step(state, values, env);
const n = state.cosmos.cycle.matter.n;
let dot = -1;
for (let i = Math.floor(n / 5); i < n && dot < 0; i += 1) if (state.cosmos.rails.matterIn[i] !== 1) dot = i;
S.centreOnDot(state.cosmos, dot, S.ZOOM.most);
engine.action(state, 'wheel-in', values, env);
for (let i = 0; i < 900 && (state.rung === 'in' || (state.due ?? null) !== null); i += 1) engine.step(state, values, env);
ok(state.rung === 'galaxy', 'dived into a galaxy');
const galaxy = state.galaxy;
const sys = galaxy.systems;
// The system nearest the middle (out of the heart's court, as the dive check picks) with a planet of two or more moons.
let k = -1;
for (let j = 7; j < Math.min(sys.length, 200); j += 1) {
  if (sys[j].planets.length < 2 || !sys[j].planets.some((p) => p.moons.length >= 2)) continue;
  if (k < 0 || Math.hypot(sys[j].x, sys[j].y, sys[j].z) < Math.hypot(sys[k].x, sys[k].y, sys[k].z)) k = j;
}
ok(k >= 0, `a system with a planet of two or more moons (${k})`);
ST.goTo(galaxy, k, O.galaxyValues(state, values));
for (let i = 0; i < 467; i += 1) engine.step(state, values, env);
const px = new Uint32Array(w * h);
engine.render(state, values, px, palette, env);
let sunAt = null;
for (let y = 0; y < h && sunAt === null; y += 1) {
  for (let x = 0; x < w; x += 1) {
    const hit = ST.bodyUnder(galaxy, x, y);
    if (hit !== null && hit[0] === k && hit[1] < 0) {
      sunAt = { x, y };
      break;
    }
  }
}
ok(sunAt !== null, `system ${k}'s sun is drawn in the visit`);
engine.press(state, sunAt.x, sunAt.y, values, env, false);
const first = engine.card(state, values, env);
const massRow = first.card.rows.find((r) => r.key === 'mass');
engine.action(state, EW.editAction(`s${k}`, 'mass', massRow.value * 1.5), values, env);
// (BODY EDITOR B2: a sun's MASS re-fits its planets' rails, the system kept on them; made a dwarf and a star again, the same
// moment, it lets them go, as heavy as the MASS edit made it.)
engine.action(state, EW.editAction(`s${k}`, 'type', 'dwarf'), values, env);
engine.action(state, EW.editAction(`s${k}`, 'type', 'star'), values, env);
const live = state.edit;
ok(live.taken && live.bound.size === live.es.bodies.length, `the mass edit, then a dwarf, takes system ${k} off its rails (${live.bound.size} bodies)`);

// 1. At the take.
const moons = live.es.bodies.filter((b) => b.role === 'moon');
const parents = [...new Set(moons.map((b) => b.parent))];
const words = moons.map((b) => `${b.id} ${live.bound.get(b.id).m.toFixed(4)} < ${live.bound.get(b.parent).m.toFixed(4)}`).join(', ');
ok(moons.length >= 2 && moons.every((b) => live.bound.get(b.id).m < live.bound.get(b.parent).m), `every moon lighter than its planet in the sky (${words})`);
const together = parents.map((p) => [p, moons.filter((b) => b.parent === p).reduce((sum, b) => sum + live.bound.get(b.id).m, 0), live.bound.get(p).m]);
ok(together.every(([, sum, m]) => sum < m), `its moons together lighter than the planet too (${together.map(([p, sum, m]) => `${p} ${sum.toFixed(4)} < ${m.toFixed(4)}`).join(', ')})`);
const cardM = new Map(moons.map((b) => [b.id, b.m]));
const pullAt = new Map(moons.map((b) => [b.id, live.bound.get(b.id).m]));

// 2. Four seconds on.
let heavier = null;
for (let i = 0; i < 240 && heavier === null; i += 1) {
  engine.step(state, values, env);
  engine.card(state, values, env);
  for (const b of moons) {
    const f = live.bound.get(b.id);
    const pf = live.bound.get(b.parent);
    if (f !== undefined && pf !== undefined && f.alive && pf.alive && f.m >= pf.m) heavier = `${b.id} ${f.m.toFixed(4)} >= ${pf.m.toFixed(4)} at step ${i + 1}`;
  }
}
ok(heavier === null, `4 s on, no moon ever as heavy as its planet (${heavier ?? 'none'})`);
const lost = parents.filter((p) => !live.bound.get(p)?.alive);
ok(lost.length === 0, `4 s on, every planet with moons is still there (${lost.length === 0 ? parents.join(', ') : `lost ${lost.join(', ')}`})`);

// 3. The card reads a moon's mass back as set (every moon still there that has swallowed nothing).
const read = live.es.bodies.filter((b) => b.role === 'moon' && live.bound.get(b.id)?.alive && live.bound.get(b.id).m === pullAt.get(b.id));
ok(read.length >= 1 && read.every((b) => Math.abs(b.m - cardM.get(b.id)) < 1e-9 * cardM.get(b.id)), `the card reads each moon's mass back as set (${read.map((b) => `${b.id} ${b.m.toFixed(4)} was ${cardM.get(b.id).toFixed(4)}`).join(', ')})`);

console.log(`MOON WEIGHT: ${passed} claims held`);
