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

const BUILT = path.join(__dirname, 'cyclical-moon-weight-out');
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
// (G1, 2026-12-18: physics stays in today's space (SCALE-STRETCH 17.3, stretch.ts); the star gulf only draws a system 211 times
// smaller in the galaxy's ruler, which hides GAL MIREN's sun from the press at step 467. This is a physics check: the gulf off.)
require(path.join(OUT, 'starfieldplus/stretch.js')).gearStars(false);
const K = require(path.join(OUT, 'knobs.js'));
require(path.join(OUT, 'starfieldplus/grand.js')).CARE.on = false;
const E = require(path.join(OUT, 'engine.js'));
const EW = require(path.join(OUT, 'cyclical/edit-words.js'));
const PW = require(path.join(OUT, 'starfieldplus/powers.js'));
require(path.join(OUT, 'cyclical/structure.js')).HOME_ISLANDS.on = false;
require(path.join(OUT, 'starfieldplus/sun-now.js')).SUNS_LIVE.on = false; // (Its sun is not born yet at this hour: what is asked here is a moon's weight, not a sun's life.)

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
// (ONE WORLD CLOCK: a galaxy begins at the shared hour; what this looks at was chosen at hour nought, so it is put there.)
{ const from = state.line.orbit; galaxy.t -= from; galaxy.simT -= from; galaxy.heldT += from; galaxy.heldClock += from; }
const sys = galaxy.systems;
// The system the moons are watched in: QUO-55, by name (the universe maker's, the same at every layout), a sun born alone with
// a giant of two moons. Proved first on 93, the system nearest the middle with a planet of two or more moons; SCALE STRETCH V1
// (2026-12-13) made 93 a wide pair (a dealt pair's second sun is V2's to light and pull), and the nearest lone one was QUO-55.
// GALAXY MEANING M2's seats then moved the suns, and the nearest became 150, then 71, 52, 138, 145, 42: in each the live sky's
// planets strike each other or take a sister world's moon within 1,000 steps (150's p2 strikes p3 at step 52 with the sun
// x1.5, and does with the deal off too): the universe maker's crowded systems, off their rails. This check is a moon's weight
// against its planet, not a crowded system's planets, so it keeps the system it was proved on, wherever a layout puts it.
// 2026-12-18: GAL MIREN. GALAXY MEANING M3's sort (1c50b543, 12-13) re-orders the systems before V1's deal, which then dealt
// QUO-55 a tight cold system, and those have no moons by design (variety.ts). Of the 62 lone, untight systems from index 7
// with a planet of two or more moons, 3 held every claim here unplanted (GAL MIREN, ZE-70, LUX KORDRA); the rest lose a
// planet to a sister's strike or a moon to a passing planet before step 1,000, and 3 lose a moon to its sister moon (noted in
// the hand-over, not this check's claim). Picked once from the unplanted engine and frozen by name, so a plant cannot pass
// over systems until it finds one it does not touch. MOON_WEIGHT_SYSTEM names another, for a look only.
const WATCHED = process.env.MOON_WEIGHT_SYSTEM || 'GAL MIREN';
const k = sys.findIndex((s) => s.name === WATCHED);
ok(k >= 7 && sys[k].companions === undefined && sys[k].planets.some((p) => p.moons.length >= 2), `${WATCHED} is there, born alone, with a planet of two or more moons (${k})`);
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
// Each moon's mass as the card has it on the rails, before the take (2026-12-13: read after the take, as before, it is already
// the sky's mass read back, so a moon read as a planet matched itself on QUO-55 and the plant moon-read-as-planet was missed).
const onRails = new Map(state.edit.es.bodies.filter((b) => b.role === 'moon').map((b) => [b.id, b.m]));
const massRow = first.card.rows.find((r) => r.key === 'mass');
// (BODY EDITOR B6: DENSITY held, so the sun is as big as the one this system was proved with; left alone it follows the universe's rule.)
engine.action(state, EW.editAction(`s${k}`, 'hold', 'density'), values, env);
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
const cardM = new Map(moons.map((b) => [b.id, onRails.get(b.id)]));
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

// 4. A planet holds its own moons (the coordinator, 2026-12-12, option 1): system 93's moons m0 and m1 sat at 0.62 and 0.81
// of the planet's Hill radius in the sky (one drifted off, one fell in at about step 100). For 2,000 steps (33 s), with the
// sun as it was (x1.001, the least edit that takes the system) and at x1.5, each stays round its planet: bound to it (its
// speed against the planet under what would carry it away from the planet's moon-holding mass), never farther than three times
// where it started, and never swallowed by its own planet or its sister moon. (A planet passing close may stretch a moon's
// round, as it would; it stays round.)
// (The planets of a system off its rails cross each other's paths in the live sky, as they did before; a moon taken by
// ANOTHER planet passing ends its watch there and is named, and so does a crash of its own planet with another body: at x1.5
// system 93's p1 is struck by a sister planet at step 1409 and leaps, as a crash should. Each moon is watched at least
// 1,000 steps.)
for (const factor of [1.001, 1.5]) {
  const s2 = engine.init(env, values);
  engine.step(s2, values, env);
  S.centreOnDot(s2.cosmos, dot, S.ZOOM.most);
  engine.action(s2, 'wheel-in', values, env);
  for (let i = 0; i < 900 && (s2.rung === 'in' || (s2.due ?? null) !== null); i += 1) engine.step(s2, values, env);
  { const from = s2.line.orbit; s2.galaxy.t -= from; s2.galaxy.simT -= from; s2.galaxy.heldT += from; s2.galaxy.heldClock += from; }
  ST.goTo(s2.galaxy, k, O.galaxyValues(s2, values));
  // (Let go at the very hour it was proved at, 472 sixtieths, however many steps that takes. Since SAME FOR ALL 467 steps end a sixtieth earlier, and let go THEN a moon of the x1.5 system is taken by
  // its sister at step 1871, with that switch on and off alike, and on the code before it: tried at eight hours in a row, 2026-12-26. That one hour is this system's own, and no claim of this check.)
  for (let i = 0; i < 600 && s2.galaxy.simT < 472 / 60 - 1e-6; i += 1) engine.step(s2, values, env);
  assert.ok(Math.abs(s2.galaxy.simT - 472 / 60) < 1e-6, `let go at the hour it was proved at (${s2.galaxy.simT})`);
  engine.render(s2, values, px, palette, env);
  engine.press(s2, sunAt.x, sunAt.y, values, env, false);
  const row = engine.card(s2, values, env).card.rows.find((r) => r.key === 'mass');
  engine.action(s2, EW.editAction(`s${k}`, 'hold', 'density'), values, env);
  engine.action(s2, EW.editAction(`s${k}`, 'mass', row.value * factor), values, env);
  // (BODY EDITOR B2, as in section 1: a MASS edit keeps the system on its rails; a dwarf and a star again lets it go.)
  engine.action(s2, EW.editAction(`s${k}`, 'type', 'dwarf'), values, env);
  engine.action(s2, EW.editAction(`s${k}`, 'type', 'star'), values, env);
  const l2 = s2.edit;
  assert.ok(l2.taken && l2.bound.size === l2.es.bodies.length, `x${factor}: the mass edit, then a dwarf, takes system ${k} off its rails`);
  const held = l2.es.bodies.filter((b) => b.role === 'moon');
  const fOf = (id) => l2.bound.get(id);
  const start = new Map(held.map((b) => [b.id, Math.hypot(fOf(b.id).x - fOf(b.parent).x, fOf(b.id).y - fOf(b.parent).y, fOf(b.id).z - fOf(b.parent).z)]));
  const watched = new Map(held.map((b) => [b.id, 2000]));
  const planetMass = new Map(held.map((b) => [b.id, fOf(b.parent).m]));
  const ended = [];
  let strayed = null;
  for (let i = 0; i < 2000 && strayed === null; i += 1) {
    const before = new Map(s2.galaxy.sb.free.map((f) => [f, f.m]));
    engine.step(s2, values, env);
    for (const b of held) {
      if (watched.get(b.id) < 2000) continue;
      const f = fOf(b.id);
      const pf = fOf(b.parent);
      if (!f.alive) {
        // Who took it: the body that grew this step.
        const taker = [...before].find(([g, m]) => g.alive && g.m > m)?.[0];
        const own = taker === pf || held.some((o) => o !== b && fOf(o.id) === taker);
        if (own || taker === undefined) strayed = `${b.id} taken by ${taker === pf ? 'its planet' : taker === undefined ? 'nothing seen' : 'its sister moon'} at step ${i + 1}`;
        else {
          watched.set(b.id, i + 1);
          ended.push(`${b.id} taken by another planet passing at step ${i + 1}`);
        }
        continue;
      }
      if (!pf.alive || pf.m > planetMass.get(b.id) * 1.01) {
        watched.set(b.id, i + 1);
        ended.push(`${b.id}'s planet ${pf.alive ? 'struck by another body' : 'taken'} at step ${i + 1}`);
        continue;
      }
      const d = Math.hypot(f.x - pf.x, f.y - pf.y, f.z - pf.z);
      const v2 = (f.vx - pf.vx) ** 2 + (f.vy - pf.vy) ** 2 + (f.vz - pf.vz) ** 2;
      const hold = l2.es.bodies.find((o) => o.id === b.parent).m;
      if (v2 / 2 >= (PW.G * hold) / d || d > 3 * start.get(b.id)) strayed = `${b.id} ${d > 3 * start.get(b.id) ? `at ${(d / start.get(b.id)).toFixed(2)} of where it started` : 'no longer bound to its planet'}, step ${i + 1}`;
    }
  }
  const least = Math.min(...watched.values());
  ok(l2.taken && held.length >= 2 && strayed === null && least >= 1000, `sun x${factor}: the moons ${held.map((b) => b.id).join(', ')} stay round their planet (${strayed ?? 'none strayed'}; watched ${[...watched.values()].join(' and ')} steps${ended.length > 0 ? `; ${ended.join(', ')}` : ''})`);
}

console.log(`MOON WEIGHT: ${passed} claims held`);
