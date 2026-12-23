/**
 * UNLIT AND TAKEN, FROM INSIDE (2026-12-22), on OMEGA's own code: a galaxy with no suns yet shows no stars.
 *   1. in an unlit galaxy at minute 9, seen from its far end, from the gulf between its systems-to-be and close to one: not a cell of the picture is a far star's
 *      (the picture with FAR STARS as set is the picture with none), and none is a jet's;
 *   2. no shooting star, comet or flare there, nor in one a hole has taken; in a lit one they are drawn as ever;
 *   3. in a lit galaxy a far star that is out where you stand never flares; one that is lit does;
 *   4. a galaxy held on the web in its own sky is as old as its own dot, also while another's takes its place.
 *   node Temp/check-omega-unlit-dark.cjs [--plants]
 */
const assert = require('node:assert/strict');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { load } = require('./red-glow/kit.cjs');
const BEHIND = 'starfieldplus/draw-behind.ts';
const PLANTS = {
  'its stars seen from the gulf': [BEHIND, 'const unlit = starless ? 0 : 1;', 'const unlit = starless ? 1 - along : 1;'],
  'its stars always seen': [BEHIND, 'const unlit = starless ? 0 : 1;', 'const unlit = 1;'],
  'moments with no stars': [BEHIND, "num(values, 'moments') > 0 && !starless", "num(values, 'moments') > 0"],
  'moments once it is taken': ['cyclical/dive.ts', "if (place.stage === 'swallowed') out.values.moments = 0;", ''],
  'a star that is out flares': ['starfieldplus/moments.ts', 'if (!colours.lit(s)) continue;', ''],
  'no flares at all': ['starfieldplus/moments.ts', 'if (!colours.lit(s)) continue;', 'continue;'],
  "the other galaxy's age": ['cyclical/dive.ts', 'const place = dotPlace(cosmos, stand.dot, values);', 'const place = dotPlace(cosmos, dot, values);'],
  'jets with no suns': [BEHIND, 'const jetsOf = gasBody ? undefined :', 'const jetsOf ='],
};
const names = Object.keys(PLANTS);
const planted = process.env.UNLIT_PLANT;
if (process.argv.includes('--plants')) {
  let caught = 0;
  const todo = [...names];
  const one = async () => {
    for (let name = todo.shift(); name !== undefined; name = todo.shift()) {
      const said = await new Promise((done) => {
        const run = spawn(process.execPath, [__filename], { env: { ...process.env, UNLIT_PLANT: name } });
        let text = '';
        for (const s of [run.stdout, run.stderr]) s.on('data', (d) => (text += d));
        run.on('exit', (code) => done(code === 0 ? null : (text.split('\n').find((l) => l.includes('AssertionError')) ?? `BROKE: ${text.slice(0, 300)}`)));
      });
      const ok = said !== null && !said.startsWith('BROKE');
      if (ok) caught += 1;
      console.log(`${ok ? 'caught' : 'NOT CAUGHT'}: ${name}${said === null ? '' : ` (${said.slice(0, 200)})`}`);
    }
  };
  Promise.all([one(), one(), one()]).then(() => {
    console.log(`unlit and taken: ${caught} of ${names.length} plants caught`);
    process.exit(caught === names.length ? 0 : 1);
  });
  return;
}

const K = load(undefined, planted === undefined ? 'unlit-dark' : `unlit-dark-${names.indexOf(planted)}`, planted === undefined ? null : PLANTS[planted]);
const at = (f) => require(path.join(K.OUT, `${f}.js`));
const { S, C, D, R, P, palette, ground } = K;
const SIM = at('starfieldplus/sim');
const JETS = at('starfieldplus/jets');
const SKY = at('starfieldplus/starsky');
const FAR = at('starfieldplus/faraway');
const values = { ...at('cyclical/looks').OMEGA_DEFAULT, minutes: 10, detail: 'high', cell: 4, pointer: 'ignore', moments: 0 };
const LENGTH = 600_000, N = 2520, [w, h] = [240, 136];
const env = { w, h, pointer: null, solids: [], random: () => 0.5, ground, still: false };
const px = new Uint32Array(w * h);
let now = 0;
S.CYCLICAL_CLOCK.now = () => now;
const moment = (n, f) => C.CYCLE_EPOCH + (n + f) * LENGTH;
let claims = 0;
const ok = (yes, what) => { assert.ok(yes, what); claims += 1; };
const E = D.omegaEngine;
const step = (state, k = 1, v = values) => { for (let j = 0; j < k; j += 1) { now += 1000 / 60; E.step(state, v, env); } };
let jets = 0;
const realJets = JETS.drawJets;
JETS.drawJets = (...a) => { const was = a[0].slice(); realJets(...a); for (let i = 0; i < was.length; i += 1) if (was[i] !== a[0][i]) jets += 1; };
/** The picture with these knobs, nothing moving, once what eases by the picture has settled. */
const settled = (state, v) => { for (let k = 0; k < 150; k += 1) { px.fill(0); E.render(state, v, px, palette, env); } return px.slice(); };
const differ = (a, b) => a.reduce((n, p, i) => n + (p === b[i] ? 0 : 1), 0);
const cycle = R.makeCycle(0, N, { detail: 'high' });
const places = P.placesOf(cycle);
const find = (is) => { for (let i = 0; i < cycle.matter.n; i += 1) if (places.home[i] === 0 && is(i)) return i; throw new Error('no such galaxy'); };
const into = (dot, f) => {
  now = moment(N, f);
  const state = E.init(env, values);
  step(state);
  D.dive(state, dot, values, env);
  for (let k = 0; k < 300 && state.rung !== 'galaxy'; k += 1) step(state);
  step(state, 120);
  assert.equal(state.rung, 'galaxy');
  return state;
};
const near = (state) => { SIM.goTo(state.galaxy, state.galaxy.visit?.system ?? 0, D.galaxyValues(state, values), -1); Object.assign(state.galaxy.visit, { arrive: 1, zoom: 1, shown: 1 }); step(state, 60); };
const gulf = (state) => { const z = state.galaxy.visit; z.zoom = z.shown = 8; step(state, 5); };

const lone = find((i) => places.kind[i] === 1 && cycle.ignite[i] < 0.35 && cycle.swallow[i] > 0.6);
const GAL = at('cyclical/galaxies');
const seedOf = (i) => GAL.galaxySeed(0, N, cycle.matter, i);
now = moment(N, 0.2);
const cosmosOf = S.cyclicalEngine.init(env, values);
/* 1. No star of its own. */
const unlit = into(lone, 0.15);
ok(unlit.phase.place.stage === 'unlit', 'an unlit galaxy');
const stops = [['from its far end', () => {}], ['from the gulf', gulf], ['close to a system-to-be', near]];
for (const [where, go] of stops) {
  go(unlit);
  jets = 0;
  const [as, again, none] = [settled(unlit, values), settled(unlit, values), settled(unlit, { ...values, stars: 0 })];
  ok(differ(as, again) === 0, `${where}: the picture stands still to be compared (${differ(as, again)})`);
  ok(differ(as, none) === 0, `${where}: no cell of it is a far star's (${differ(as, none)} are)`);
  ok(jets === 0, `${where}: nor a jet's (${jets})`);
}
ok(FAR.farNow.along > 0.99, 'the last of them was close by');
// (Its heart grows before its first suns do: one whose hole will have jets, with that hole there already.)
{
  const jetted = find((i) => places.kind[i] !== 0 && cycle.ignite[i] > 0.29 && cycle.ignite[i] < 0.6 && cycle.swallow[i] > 0.6 && JETS.hasJets(S.heartSeedOf(cosmosOf, i) === null ? 0 : GAL.enterGalaxy((GAL.rememberGalaxy(seedOf(i), GAL.specOfDot(cycle, cycle.matter, i, seedOf(i))), seedOf(i))).holes.find((q) => q.giant)?.r ?? 0));
  const state = into(jetted, 0.285);
  ok(state.phase.place.stage === 'unlit' && D.galaxyValues(state, values).heart > 0.1, `an unlit one with its hole (${D.galaxyValues(state, values).heart})`);
  jets = 0;
  settled(state, values);
  ok(jets === 0, `has no jets (${jets} cells)`);
}
/* 2 and 3. The moments. */
const camOf = (state) => state.galaxy.camera;
const ahead = (state, want) => {
  const g = state.galaxy, c = camOf(state);
  for (let n = 0; n < SKY.FARSKY.stars; n += 1) {
    const [x, y, z] = [g.stars[n * 3], g.stars[n * 3 + 1], g.stars[n * 3 + 2]];
    const d = x * c.fx + y * c.fy + z * c.fz;
    if (d < 0.05) continue;
    const [sx, sy] = [w / 2 + ((x * c.rx + y * c.ry + z * c.rz) / d) * c.focal, h / 2 - ((x * c.ux + y * c.uy + z * c.uz) / d) * c.focal];
    if (sx < 10 || sx > w - 10 || sy < 10 || sy > h - 10 || (Math.abs(sx - w / 2) < 40 && Math.abs(sy - h / 2) < 40)) continue;
    if ((SKY.lightOf(g.sky, n) > 0) === want) return n;
  }
  return -1;
};
const FULL = { ...values, moments: 100 };
/** Cells a flare on star `n` puts down. */
const flare = (state, n) => {
  const m = state.galaxy.moments;
  Object.assign(m, { meteors: [], comets: [], flares: [] });
  const without = settled(state, FULL);
  m.flares.push({ star: n, age: 0.4, life: 4, bright: 1 });
  const cells = differ(without, settled(state, FULL));
  m.flares = [];
  return cells;
};
const any = (state) => Math.max(ahead(state, true), ahead(state, false));
/** Cells a shooting star straight ahead puts down. */
const streak = (state) => {
  const m = state.galaxy.moments, c = camOf(state);
  Object.assign(m, { meteors: [], comets: [], flares: [] });
  const without = settled(state, FULL);
  const [x, y, z] = [c.fx + 0.25 * c.ux, c.fy + 0.25 * c.uy, c.fz + 0.25 * c.uz].map((n) => n / Math.hypot(1, 0.25));
  m.meteors.push({ x, y, z, tx: c.rx, ty: c.ry, tz: c.rz, age: 0.3, life: 0.6, speed: 0.5, tail: 0.3, bright: 1, tone: 0.5 });
  const cells = differ(without, settled(state, FULL));
  m.meteors = [];
  return cells;
};
ok(flare(unlit, any(unlit)) === 0 && streak(unlit) === 0, 'no flare and no shooting star in an unlit galaxy');
const lit = into(lone, cycle.ignite[lone] + 0.03);
near(lit);
settled(lit, FULL);
const on = ahead(lit, true);
// (A second one ranked past the last that is lit, as those that are out are.)
const rank = lit.galaxy.sky.rank[on];
lit.galaxy.sky.rank[on] = 2;
lit.galaxy.sky.share = -1;
settled(lit, FULL);
const out = ahead(lit, false);
ok(on >= 0 && out >= 0, `a far star that is lit and one that is out, both on the screen (${on}, ${out})`);
const dark = flare(lit, out);
lit.galaxy.sky.rank[on] = rank;
lit.galaxy.sky.share = -1;
settled(lit, FULL);
const flares = flare(lit, on);
ok(streak(lit) > 4, 'in a lit one a shooting star is drawn');
ok(flares > 4, `in a lit one a lit star flares (${flares} cells)`);
ok(dark === 0, `and one that is out does not (${dark})`);
// (Taken: one put back from an old save, the only way to be in one.)
lit.phase.place.stage = 'swallowed';
lit.phase.own = null;
settled(lit, FULL);
ok(flare(lit, any(lit)) === 0 && streak(lit) === 0, 'none in a taken one');
/* 4. Held on the web. */
{
  const f = 0.4;
  now = moment(N, f);
  const state = E.init(env, values);
  step(state);
  const { cosmos } = state;
  // (By the ages the web itself gives them: a galaxy's dots share one life.)
  const ageOf = (i) => D.dotPlace(cosmos, i, values).age;
  const other = find((i) => places.kind[i] === 1 && cosmos.rails.matterIn[i] !== 1 && Math.abs(ageOf(i) - ageOf(lone)) > 0.05);
  cosmos.root.cam = S.camForDot(cosmos, lone, 40, w / 2, h / 2, env);
  cosmos.root.camTo = { ...cosmos.root.cam };
  const aim = (dot) => { cosmos.root.aim = { dot, px: w / 2, py: h / 2, at: now, dx: 0, dy: 0 }; };
  for (let k = 0; k < 400 && !(state.stand?.ready >= 10); k += 1) { aim(lone); step(state); }
  ok(state.stand?.dot === lone, 'a galaxy held on the web in its own sky');
  state.stand.steps = 59;
  aim(other);
  step(state);
  const want = D.dotPlace(cosmos, lone, values);
  ok(state.stand?.dot === lone && state.stand.steps === 60 && Math.abs(state.stand.place.age - want.age) < 1e-3, `it is as old as its own dot while another is aimed at (${state.stand?.place.age.toFixed(3)}, ${want.age.toFixed(3)})`);
}
console.log(`UNLIT AND TAKEN: ${claims} claims`);
