/**
 * LIVING SKY part 2, CLOUDS BY PLACE (`LIVING-SKY.md`, "Proof" of PART 2), with part 4's near wisps drawn: a galaxy's clouds
 * (`cyclical/clouds.ts`) dealt against its field (`cyclical/field.ts`), let go as it ages (`starfieldplus/nebulae.ts` `cloudsAt`),
 * and no knob in OMEGA.
 *
 *  1. Over 40 spirals, the fifth of each arm's length richest in gas holds at least 45% of the lit clouds on its arms, the
 *     poorest fifth at most 5%.
 *  2. No lit cloud's middle where the gas is under 0.2; 9 dark ones in 10 inward of their arm's line (where the dust is).
 *  3. Spent: lit count at most a third of the same galaxy young; its dust (dark ones) kept, all of them. Unlit and swallowed:
 *     none. A young galaxy: all of them, as dealt. Along the life, never more as it ages, and none pops.
 *  4. Strength never one number across a galaxy: from its weakest to its strongest at least 0.3, every spiral; 0.35 to 1.
 *  5. The old NEBULAE at 0 and at 100: OMEGA's picture dot for dot the same; NEBULAE is not in OMEGA's window. STARFIELDPLUS's own
 *     sky dot for dot as before LIVING SKY part 2 (its sources then from git; said when git cannot be asked).
 *  6. Counts: a spiral 6 to 26, a dwarf at most 7, a giant at most 4, and not all alike.
 *  7. The near wisps (part 4) are drawn: in a rich place, lit wisps put dots down in their inks, within the 14,000 samples; a wisp
 *     with no light draws nothing; the sim draws them in a galaxy (its picture differs without the field) and not in RUSH's sky.
 *
 * Planted bugs: node Temp/LIVING-SKY/mutate-clouds.cjs. Run: npm run checks -- --only check-omega-clouds
 */
const assert = require('node:assert');
const path = require('node:path');
const os = require('node:os');
const fs = require('node:fs');
const { spawnSync } = require('node:child_process');
setTimeout(() => process.exit(3), 4 * 60_000).unref();
const kit = require('./omega-crowd/portrait-kit.cjs');
const { armsOfClouds } = require('./LIVING-SKY/clouds-arms.cjs');
if (process.argv.includes('--never')) require('./LIVING-SKY/sfp-frames.cjs');

const C = kit.of('cyclical', 'clouds.ts');
const F = kit.of('cyclical', 'field.ts');
const N = kit.of('starfieldplus', 'nebulae.ts');
const WI = kit.of('starfieldplus', 'wisps.ts');
const { L, E } = kit;
kit.of('starfieldplus', 'bloom.ts').BLOOM.on = false;
const R = L.RADIUS.spiral;
const SEEDS = Array.from({ length: 40 }, (_, n) => 1000 + n * 37);
const facts = [];

/* ---- 1, 2, 4. on the arms, in the gas, inward, strengths */
{
  const sum = { lit: 0, onArms: 0, inRichest: 0, inPoorest: 0, darks: 0, inward: 0, poorGas: 0 };
  let narrowest = Infinity;
  for (const seed of SEEDS) {
    const got = armsOfClouds(C, F, L, seed);
    for (const k of Object.keys(sum)) sum[k] += got[k];
    const spread = Math.max(...got.strengths) - Math.min(...got.strengths);
    narrowest = Math.min(narrowest, spread);
    for (const s of got.strengths) assert.ok(s >= 0.349 && s <= 1.001, `a strength 0.35 to 1: ${s}`);
  }
  const richest = sum.inRichest / sum.onArms;
  const poorest = sum.inPoorest / sum.onArms;
  facts.push(`arms: ${sum.onArms} lit on arms, richest fifth ${richest.toFixed(2)}, poorest ${poorest.toFixed(2)}; dark inward ${sum.inward}/${sum.darks}; narrowest strength spread ${narrowest.toFixed(2)}`);
  assert.ok(sum.onArms > 200, `enough lit clouds on the arms to tell: ${sum.onArms}`);
  assert.ok(richest >= 0.45, `the richest fifth of an arm holds at least 45% of its lit clouds: ${richest.toFixed(2)}`);
  assert.ok(poorest <= 0.05, `the poorest fifth at most 5%: ${poorest.toFixed(2)}`);
  assert.equal(sum.poorGas, 0, 'no lit cloud where the gas is under 0.2');
  assert.ok(sum.inward >= sum.darks * 0.9, `9 dark ones in 10 inward of their arm: ${sum.inward} of ${sum.darks}`);
  assert.ok(narrowest >= 0.3, `a spiral's strengths spread at least 0.3: the narrowest ${narrowest.toFixed(2)}`);
}

/* ---- 3. as the galaxy ages */
{
  let [young, spentLit, darkYoung, darkSpent] = [0, 0, 0, 0];
  for (const seed of SEEDS) {
    const clouds = C.makeClouds('spiral', seed, R, 10);
    const at = (stage, age) => {
      const { gasShare, youngShare } = F.gasValues(stage, age);
      return N.cloudsAt(clouds, gasShare, youngShare);
    };
    const count = (list, kind) => list.filter((c) => c.kind === kind).length;
    const all = at('young', 0.1);
    assert.equal(all.length, clouds.length, 'young: all of them');
    const spent = at('spent', 1);
    const lit = count(clouds, 'lit');
    assert.ok(count(spent, 'lit') <= lit / 3, `spent: lit at most a third of young: ${count(spent, 'lit')} of ${lit}`);
    assert.equal(count(spent, 'dark'), count(clouds, 'dark'), 'spent: its dust kept');
    const darkThen = new Map(clouds.filter((c) => c.kind === 'dark').map((c) => [`${c.x},${c.z}`, c.strength]));
    for (const c of spent.filter((d) => d.kind === 'dark')) assert.ok(c.strength >= 0.5 * darkThen.get(`${c.x},${c.z}`) - 1e-9, `spent: its dust at least half as thick: ${c.strength.toFixed(2)}`);
    // The poorest go first: those a spent galaxy keeps are its strongest lit ones.
    const order = clouds.filter((c) => c.kind === 'lit').sort((p, q) => q.strength - p.strength);
    const kept = new Set(spent.filter((c) => c.kind === 'lit').map((c) => `${c.x},${c.z}`));
    order.forEach((c, n) => assert.ok(!kept.has(`${c.x},${c.z}`) || n < kept.size, `spent keeps its strongest lit clouds, not its ${n + 1}th`));
    assert.equal(at('unlit', 0).length, 0, 'unlit: none lit up yet');
    assert.equal(at('swallowed', 1).length, 0, 'swallowed: none');
    [young, spentLit, darkYoung, darkSpent] = [young + lit, spentLit + count(spent, 'lit'), darkYoung + count(clouds, 'dark'), darkSpent + count(spent, 'dark')];
    // Along the life: never more, never a jump in a cloud's strength (none pops).
    const was = new Map();
    let last = Infinity;
    for (let n = 0; n <= 200; n += 1) {
      const age = n / 200;
      const stage = age < 0.25 ? 'young' : age < 0.6 ? 'burning' : age < 1 ? 'fading' : 'spent';
      const list = at(stage, age);
      assert.ok(list.length <= last, `never more as it ages: ${list.length} after ${last} at ${age}`);
      last = list.length;
      const now = new Map(list.map((c) => [`${c.x},${c.z}`, c.strength ?? 1]));
      for (const [key, s] of was) {
        const then = now.get(key) ?? 0;
        assert.ok(s - then < 0.12, `none pops: ${s.toFixed(2)} to ${then.toFixed(2)} at ${age}`);
      }
      was.clear();
      for (const [key, s] of now) was.set(key, s);
    }
  }
  facts.push(`ageing: lit ${young} young, ${spentLit} spent; dark ${darkYoung} and ${darkSpent}`);
}

/* ---- 6. counts */
{
  for (const [kind, [least, most]] of Object.entries(C.CLOUD_COUNT)) {
    const counts = SEEDS.map((s) => C.makeClouds(kind, s, L.RADIUS[kind], kind === 'dwarf' ? 0 : 10).length);
    assert.ok(Math.max(...counts) <= most, `a ${kind} has at most ${most}: ${counts}`);
    if (kind === 'spiral') assert.ok(Math.min(...counts) >= least, `a spiral at least ${least}: ${counts}`);
    assert.ok(new Set(counts).size > 1, `${kind}s do not all have as many`);
    facts.push(`${kind}: ${Math.min(...counts)} to ${Math.max(...counts)}`);
  }
}

/* ---- 5. no knob in OMEGA; STARFIELDPLUS as it was */
{
  assert.ok(!kit.D.CYCLICAL_DEF.knobs.some((k) => k.key === 'nebulae'), "NEBULAE is not in OMEGA's window");
  const [w, h] = [320, 180];
  const { world } = kit.galaxy('spiral', 1998, { home: true });
  for (const p of [0, 0.35, 0.7]) {
    const seen = (nebulae) => {
      const values = { ...kit.VALUES({ orbits: 0 }), nebulae };
      const { state, e } = kit.stateAt(world, w, h, values, 40, p);
      return kit.picture(state, values, w, h, e);
    };
    const [none, all] = [seen(0), seen(100)];
    let apart = 0;
    for (let n = 0; n < none.length; n += 1) if (none[n] !== all[n]) apart += 1;
    assert.equal(apart, 0, `OMEGA: the old NEBULAE at 0 and at 100, dot for dot the same (p ${p}): ${apart} cells apart`);
  }
  // The pin is the last commit before part 2 was merged (6f3103d2: lander-2's own changes to the sky are in it). A change to
  // STARFIELDPLUS's own sky made on purpose moves the pin to the commit before it.
  const frames = path.join(__dirname, 'LIVING-SKY', 'sfp-frames.cjs');
  const run = (env) => spawnSync(process.execPath, [frames], { env: { ...process.env, ...env }, encoding: 'utf8', timeout: 120_000 }).stdout.trim();
  const before = {};
  for (const [name, file] of [['SIM_SRC', 'sim.ts'], ['NEBULAE_SRC', 'nebulae.ts']]) {
    const got = spawnSync('git', ['show', `6f3103d2:app/lib/backdrops/starfieldplus/${file}`], { cwd: path.join(__dirname, '..'), encoding: 'utf8', maxBuffer: 64 << 20 });
    if (got.status !== 0) break;
    const to = path.join(os.tmpdir(), `omega-clouds-before-${file}`);
    fs.writeFileSync(to, got.stdout);
    before[name] = to;
  }
  if (Object.keys(before).length === 2) {
    const [now, then] = [run({}), run(before)];
    assert.ok(/^[0-9a-f]{40}$/.test(now), `STARFIELDPLUS's pictures made: ${now}`);
    assert.equal(now, then, "STARFIELDPLUS's own sky dot for dot as before LIVING SKY part 2");
    facts.push(`STARFIELDPLUS: the same as at 6f3103d2 (${now.slice(0, 8)})`);
  } else facts.push('STARFIELDPLUS: NOT compared (git could not give the sources before part 2 here)');
}

/* ---- 7. the near wisps drawn */
{
  const [w, h] = [480, 270];
  const clouds = C.makeClouds('spiral', 1998, R, 10);
  const field = F.fieldFor('spiral', 1998, R, 'young');
  const fat = { stars: 0, gas: 0, dust: 0, young: 0, arm: 0 };
  // In the middle of its strongest lit cloud, looking along the disc.
  const rich = clouds.filter((c) => c.kind === 'lit').sort((a, b) => b.strength - a.strength)[0];
  const look = { palette: kit.palette, colours: 'dyes' };
  const wisps = WI.makeWisps(1998);
  const gasAt = WI.nearGas((x, y, z) => field.at(x, y, z, fat).gas + 0.5 * N.cloudLightAt(clouds, x, y, z));
  // Looking four ways round (the box of wisps is all round the camera, most of it off any one screen).
  let [cam, lit, drawn, dots, inks, seenAhead] = [null, 0, 0, 0, new Set(), 0];
  for (let turn = 0; turn < 4; turn += 1) {
    const [fx, fz] = [Math.sin((turn * Math.PI) / 2), Math.cos((turn * Math.PI) / 2)];
    cam = { x: rich.x, y: rich.y, z: rich.z, rx: fz, ry: 0, rz: -fx, ux: 0, uy: 1, uz: 0, fx, fy: 0, fz, focal: 300 };
    WI.stepWisps(wisps, { camera: cam, dt: turn === 0 ? 0 : 1 / 30, width: w, height: h, motion: true, gasAt, inkAt: (x, y, z) => N.wispInk(clouds, x, y, z, look) });
    const pixels = new Uint32Array(w * h);
    N.drawWisps(pixels, w, h, cam, wisps, { ground: kit.ground, clock: 0 });
    const here = wisps.list.filter((x) => x.light > 0.0005);
    lit = Math.max(lit, here.length);
    for (const x of here) inks.add(x.ink);
    // A lit wisp well ahead and on the screen is drawn.
    const ahead = here.filter((x) => {
      const [dx, dy, dz] = [x.x - cam.x, x.y - cam.y, x.z - cam.z];
      const a = dx * fx + dz * fz;
      const sx = w / 2 + ((dx * fz - dz * fx) / a) * 300;
      const sy = h / 2 - (dy / a) * 300;
      return a > x.size * 2 && sx > 0 && sx < w && sy > 0 && sy < h;
    }).length;
    seenAhead += ahead;
    assert.ok(N.WISPS_DREW.wisps >= ahead, `every lit wisp ahead on the screen is drawn: ${N.WISPS_DREW.wisps} of ${ahead}`);
    assert.ok(N.WISPS_DREW.samples <= WI.WISPS.mostSamples, `within the samples: ${N.WISPS_DREW.samples}`);
    const these = pixels.reduce((s, c) => s + (c !== 0 ? 1 : 0), 0);
    assert.ok(these < w * h * 0.3, `a hint of gas, not a wall: ${these} dots`);
    [drawn, dots] = [drawn + N.WISPS_DREW.wisps, dots + these];
  }
  facts.push(`wisps in a cloud, four ways round: ${lit} lit, ${drawn} drawn (${seenAhead} well ahead), ${dots} dots`);
  assert.ok(lit > 20, `a rich place has wisps lit: ${lit}`);
  assert.ok(drawn >= 4 && dots > 400, `and they are drawn: ${drawn} wisps, ${dots} dots`);
  assert.ok([...inks].every((c) => c !== 0) && inks.size >= 1, 'each in an ink');
  // In the ink of the cloud they are in (its edge ink), on the ground.
  const edge = E.dye(kit.palette, rich.inks[0]);
  assert.ok(N.wispInk(clouds, rich.x, rich.y, rich.z, look) === edge, "a wisp in a cloud takes that cloud's edge ink");
  // No light, nothing drawn.
  for (const x of wisps.list) x.light = 0;
  const empty = new Uint32Array(w * h);
  N.drawWisps(empty, w, h, cam, wisps, { ground: kit.ground, clock: 0 });
  assert.equal(empty.reduce((s, c) => s + (c !== 0 ? 1 : 0), 0), 0, 'a wisp with no light draws nothing');
  // The sim draws them: in HOME, at a sun where the field's gas is thick, the picture differs without the field.
  const { world } = kit.galaxy('spiral', 1998, { home: true });
  const k = world.systems.findIndex((s) => field.at(s.x, s.y, s.z, fat).gas > 0.3);
  assert.ok(k >= 0, 'a sun in thick gas');
  const values = kit.VALUES({ orbits: 0 });
  const seen = (portrait) => {
    const { state, e } = kit.stateAt({ ...world, portrait }, w, h, values, k, 0);
    return kit.picture(state, values, w, h, e);
  };
  // The heart veils (LIVING SKY part 8) hush every still wisp within three gulfs of a galaxy's heart, by design, and this sun
  // (503 units from HOME's heart) sits inside that hush. That claim lives in check-omega-heartveil; here only the wiring from the
  // field to the drawn wisps is on trial, so for these two pictures the hush centre is moved far away after the real stepVeils.
  const HV = kit.of('starfieldplus', 'heartveil.ts');
  const realStep = HV.stepVeils;
  HV.stepVeils = (v, input) => {
    const gas = realStep(v, input);
    v.hush.x = v.hush.y = v.hush.z = 1e12;
    return gas;
  };
  let withField;
  let without;
  try {
    [withField, without] = [seen(world.portrait), seen({ ...world.portrait, field: undefined })];
  } finally {
    HV.stepVeils = realStep;
  }
  let apart = 0;
  for (let n = 0; n < withField.length; n += 1) if (withField[n] !== without[n]) apart += 1;
  facts.push(`the sim at sun ${k}: ${apart} cells are the wisps'`);
  assert.ok(apart > 50, `the sim draws the wisps in a galaxy: ${apart} cells`);
}

for (const fact of facts) console.log('  ' + fact);
console.log('check-omega-clouds: ok');
