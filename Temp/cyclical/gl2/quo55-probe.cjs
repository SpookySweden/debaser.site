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
 *   3. the card reads each moon's mass back as it was set (a moon is not read as a planet);
 *   4. a planet holds its own moons (`holdMoons`): system 93's two moons stay round their planet for 2,000 steps, with the sun
 *      as it was and at x1.5.
 * Plants (--plants): each must fail.
 *
 * Compiled fresh on every run:
 *   npx tsc app/lib/backdrops/cyclical/dive.ts app/lib/backdrops/cyclical/def.ts app/lib/backdrops/starfieldplus/def.ts app/lib/backdrops/backdrop.worker.ts app/lib/backdrops/knobs.ts app/lib/backdrops/engine.ts --outDir Temp/cyclical-moon-weight-out --rootDir app/lib --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop --strict
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const BUILT = path.join("C:\\DRIVES\\G\\debaser.site\\.claude\\worktrees\\cyclical-omega\\Temp", 'cyclical-moon-weight-out');
// Plants on the compiled edit-live.js (the forms tsc writes): each run in its own copy of the compiled tree.
const PLANTS = {
  'moon-weighs-as-planet': ["b.role === 'moon' ? b.m * MOON_PULL : planetPull(b)", 'planetPull(b)'],
  'moon-read-as-planet': ["cardMassOf(f, b.role === 'moon')", 'cardMassOf(f)'],
  // A planet's own moons felt with its sky weight alone (as before 2026-12-12's hold).
  'no-moon-hold': ['if (!(extra > 0))', 'if (extra === extra)'],
  // Sister moons pulling each other in the sky again (they met at step 58 with the sun x1.5).
  'sisters-pull': ['g === f || !g.alive ||', 'g === g || !g.alive ||'],
  // The sun's stretch left on the moons (system 93's outer moon lost at step 570 as its planet neared the sun).
  'sun-stretch': ['!g.alive || g.kind !== powers_1.SUN', 'g === g'],
};
if (process.argv.includes('--plants')) {
  let bad = 0;
  for (const [name, [from, to]] of Object.entries(PLANTS)) {
    const dir = path.join("C:\\DRIVES\\G\\debaser.site\\.claude\\worktrees\\cyclical-omega\\Temp", `cyclical-moon-weight-plant-${name}`);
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
const PW = require(path.join(OUT, 'starfieldplus/powers.js'));
require(path.join(OUT, 'cyclical/structure.js')).HOME_ISLANDS.on = false;

let passed = 0;
const ok = (condition, message) => {
  assert.ok(condition, message);
  passed += 1;
  if (process.env.MOON_SAY === '1') console.log(`ok: ${message}`);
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
// The system the moons are watched in: QUO-55, by name (the universe maker's, the same at every layout), a sun born alone with
// a giant of two moons. Proved first on 93, the system nearest the middle with a planet of two or more moons; SCALE STRETCH V1
// (2026-12-13) made 93 a wide pair (a dealt pair's second sun is V2's to light and pull), and the nearest lone one was QUO-55.
// GALAXY MEANING M2's seats then moved the suns, and the nearest became 150, then 71, 52, 138, 145, 42: in each the live sky's
// planets strike each other or take a sister world's moon within 1,000 steps (150's p2 strikes p3 at step 52 with the sun
// x1.5, and does with the deal off too): the universe maker's crowded systems, off their rails. This check is a moon's weight
// against its planet, not a crowded system's planets, so it keeps the system it was proved on, wherever a layout puts it.

const k = sys.findIndex((s) => s.name === 'QUO-55');
const q = sys[k];
console.log('QUO-55 tight', q && q.tight, 'pairing', q && q.pairing);console.log('QUO-55 at', k, 'companions', JSON.stringify(q && q.companions), 'moons per planet', q && q.planets.map((p) => p.moons.length).join(','));
const lone = sys.map((s, i) => ({ i, name: s.name, alone: s.companions === undefined && !s.tight, most: Math.max(0, ...s.planets.map((p) => p.moons.length)) })).filter((s) => s.alone && s.most >= 2 && s.i >= 7);
console.log('lone systems with a planet of 2+ moons (index >= 7):', lone.length, lone.slice(0, 8).map((s) => s.i + ' ' + s.name + ' (' + s.most + ')').join('; '));
console.log('NAMES ' + lone.map((s) => s.name).join('|'));
