/**
 * THE LONG RED GLOW (Luke, 2026-12-22: "A long red glow", then "Yes, build it"; HOME: "It goes like any other"), on OMEGA's own code:
 *   1. NO GALAXY GOES DARK BY ITSELF: through the hour every galaxy that is lit and that no hole has taken has colour on the web, the
 *      old ones a warm one (before, most were grey by minute 36); and by POINT B a hole has taken every one;
 *   2. ONE AGE AT EVERY ZOOM, inside too: somebody who stays in a galaxy sees it grow old with its dot on the web, in steps too small to
 *      see, and is told when its hole has taken it; the universe can turn over with them inside, and they can leave;
 *   3. HOME GOES LIKE ANY OTHER: the same inside; under the pointer it says its stage and when it is taken, and has its stream (where
 *      streams are drawn);
 *   4. THE LAST BLUE ONES: two galaxies that meet light blue suns from the gas they have left, the same for everyone; they are worked out
 *      with nobody pointing at anything (until 2026-12-22 they came only after a hover); two old ones light nothing; none at POINT B;
 *   5. a hole grows with its galaxy's age, the heart at every step and the others a few at a time (all at once dropped a picture).
 * STARFIELDPLUS has no age: `Temp/SPLIT-OMEGA/same-sky.cjs` holds it cell for cell. The curve itself: check-cyclical-fate.
 *   node Temp/check-omega-red-glow.cjs [--plants]
 */
const assert = require('node:assert/strict');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { load } = require('./red-glow/kit.cjs');

const PLANTS = {
  'one fall again, exp(-x)': ['cyclical/fate.ts', 'export const leftAt = (x: number): number => onCurve(LEFT, x);', 'export const leftAt = (x: number): number => Math.exp(-Math.max(0, x));'],
  'the age stands still inside': ['cyclical/dive.ts', '  const f = shareNow(cosmos, values);\n  stageIntoBuf(phase.place, life.fate, f);', '  const f = ((phase as unknown as { came?: number }).came ??= shareNow(cosmos, values));\n  stageIntoBuf(phase.place, life.fate, f);'],
  'it ages once a second at a stroke': ['cyclical/dive.ts', 'export const AGE_EVERY = 15;', 'export const AGE_EVERY = 60;'],
  'HOME is never taken': ['cyclical/dive.ts', '=> ({ fate: fateAt(cosmos.cycle, dot, newFate()) });', "=> { const fate = fateAt(cosmos.cycle, dot, newFate()); if (galaxySeed(cosmos.u, cosmos.n, cosmos.cycle.matter, dot) === HOME_SEED) fate[2] = Infinity; return { fate }; };"],
  'HOME says nothing of its stage': ['cyclical/sim.ts', 'const stage = ` · ${stageWord(', "const stage = home ? '' : ` · ${stageWord("],
  'HOME says nothing of its end': ['cyclical/sim.ts', 'const great = greatLine(state, patch, home);', 'const great = home ? null : greatLine(state, patch, home);'],
  'HOME has no stream': ['cyclical/sim.ts', 'pixel(255, 250, 235));', 'pixel(255, 250, 235), (i) => i === homeDotOf(cycle));'],
  'the blue waits for a hover': ['cyclical/sim.ts', 'if (SPARKLE.blue === null && env.still !== true) greatAhead(state.cycle);', ''],
  'the blue asks nothing of the gas': ['cyclical/last-blue.ts', 'Math.sqrt(Math.max(gasOf(pair[0], m.start), gasOf(pair[1], m.start)) / LAST_BLUE.full)', '1'],
  'every hole grows at every step': ['starfieldplus/new-stars.ts', '(giant || a <= 0 || a >= 1 ? a :', '(true ? a :'],
};
const names = Object.keys(PLANTS);
const planted = process.env.RED_GLOW_PLANT;
if (process.argv.includes('--plants')) {
  let caught = 0;
  for (const name of names) {
    const run = spawnSync(process.execPath, [__filename], { env: { ...process.env, RED_GLOW_PLANT: name }, encoding: 'utf8' });
    const said = `${run.stdout}${run.stderr}`.split('\n').find((l) => l.includes('AssertionError')) ?? '';
    if (run.status !== 0 && said !== '') { caught += 1; console.log(`caught: ${name} (${said.slice(0, 200)})`); } else console.log(`NOT CAUGHT: ${name} (exit ${run.status}) ${run.stderr.slice(0, 300)}`);
  }
  console.log(`the long red glow: ${caught} of ${names.length} plants caught`);
  process.exit(caught === names.length ? 0 : 1);
}

const K = load(undefined, planted === undefined ? 'check' : `plant-${names.indexOf(planted)}`, planted === undefined ? null : PLANTS[planted]);
const at = (f) => require(path.join(K.OUT, `${f}.js`));
const { S, C, D, R, F, G, P, palette, ground } = K;
const { OMEGA_DEFAULT } = at('cyclical/looks');
const BLUE = at('cyclical/last-blue');
const READ = at('cyclical/readout');
const SKY = at('starfieldplus/sim');
const values = { ...OMEGA_DEFAULT, minutes: 10, detail: 'high', cell: 4, pointer: 'ignore', twinkle: 0, moments: 0, crowd: 0 };
const HIGH = values;
const LENGTH = 600_000;
const [w, h] = [240, 136];
const env = { w, h, pointer: null, solids: [], random: () => 0.5, ground, still: false };
const px = new Uint32Array(w * h);
let now = 0;
S.CYCLICAL_CLOCK.now = () => now;
const moment = (n, f) => C.CYCLE_EPOCH + (n + f) * LENGTH;
let claims = 0;
const ok = (yes, what) => { assert.ok(yes, what); claims += 1; };
const rgb = (p) => [p & 255, (p >>> 8) & 255, (p >>> 16) & 255];

/* 1. No galaxy goes dark by itself, at any DETAIL. */
for (const [detail, minutes, least] of [['high', [20, 24, 28, 32, 36, 40, 44, 48], 2000], ['medium', [28, 36, 44], 500], ['low', [28, 36, 44], 100]]) {
  const N = 2520;
  const values = { ...HIGH, detail };
  now = moment(N, 0.3);
  const cosmos = S.cyclicalEngine.init(env, values);
  let old = 0;
  for (const minute of minutes) {
    now = moment(N, minute / 60);
    S.cyclicalEngine.step(cosmos, values, env);
    S.cyclicalEngine.render(cosmos, values, px, palette, env);
    const { cycle, rails } = cosmos;
    let [lit, grey, cold, first] = [0, 0, 0, ''];
    for (let i = 0; i < cycle.matter.n; i += 1) {
      if (rails.matterIn[i] === 1 || !(cycle.ignite[i] <= rails.t)) continue;
      lit += 1;
      const [r, g, b] = rgb(S.webInkOf(cosmos, i));
      const most = Math.max(r, g, b);
      // (Grey: dark, or as much of each colour. Fresh ones are white or blue and bright: that is no grey.)
      if (most < 90 || (most < 170 && most - Math.min(r, g, b) < 40)) { grey += 1; first ||= `dot ${i}, ${(100 * rails.potential[i]).toFixed(0)}% left, ink ${r},${g},${b}`; }
      // (Warm: more red than blue once little is left; a last blue one is blue for its minute.)
      if (rails.potential[i] < 0.3) { old += 1; const lit2 = BLUE.lastBlueOf(cycle); if (r <= b + 30 && (lit2 === null || BLUE.blueAt(lit2, i, rails.f) < 0.05) && P.placesOf(cycle).kind[i] !== 0) cold += 1; }
    }
    ok(lit > 50 && grey === 0, `${detail.toUpperCase()}, minute ${minute}: every one of the ${lit} lit galaxies no hole has taken has colour (${grey} have not${first === '' ? '' : `: ${first}`})`);
    ok(cold === 0, `minute ${minute}: and the old ones a warm one (${cold} are not)`);
  }
  ok(old > least, `${detail.toUpperCase()}: old galaxies were looked at (${old})`);
  now = moment(N, 0.86);
  S.cyclicalEngine.step(cosmos, values, env);
  ok(cosmos.rails.matterIn.every((x) => x === 1), 'by POINT B a hole has taken every one');
}

/* 2 and 3. Staying inside, in a spiral and in HOME. */
{
  const N = 2520;
  const cycle = R.makeCycle(0, N, { detail: 'high' });
  const places = P.placesOf(cycle);
  let spiral = -1;
  for (let i = 0; i < cycle.matter.n && spiral < 0; i += 1) if (places.kind[i] === 1 && places.home[i] === 0 && cycle.ignite[i] > 0.28 && cycle.ignite[i] < 0.32 && cycle.swallow[i] > 0.7) spiral = i;
  for (const [who, dot] of [['a spiral', spiral], ['HOME', S.homeDotOf(cycle)]]) {
    now = moment(N, cycle.ignite[dot] + 0.004);
    const state = D.omegaEngine.init(env, values);
    D.omegaEngine.step(state, values, env);
    if (who === 'HOME') {
      const line = S.galaxyLine(state.cosmos, dot);
      // (HOME by name only while the site has one; without it, it is a galaxy like the rest.)
      ok(/^(HOME · )?GALAXY · SPIRAL · .+ · YOUNG · /.test(line), `under the pointer HOME says its stage (${line.split('\n')[0]})`);
      ok(/TAKEN BY KNOT \d+'S HOLE AT MINUTE \d+$/.test(line) && (!line.startsWith('HOME') || !/MEETS|MEETING|MET /.test(line)), `and when it is taken (${line.split('\n').at(-1)})`);
    }
    D.dive(state, dot, values, env);
    const go = (k) => { for (let j = 0; j < k; j += 1) { now += 1000 / 60; D.omegaEngine.step(state, values, env); } };
    for (let k = 0; k < 300 && state.rung !== 'galaxy'; k += 1) go(1);
    const g = state.galaxy;
    let [worst, last, jump, seen] = [0, g.age, 0, new Set()];
    // (Its youth at the real pace, a quarter of a second at a time: the quickest it ever ages.)
    for (let k = 0; k < 160; k += 1) {
      go(15);
      jump = Math.max(jump, Math.abs((g.age ?? 0) - (last ?? 0)));
      last = g.age;
    }
    if (process.env.SAY) console.log(who, 'jump', jump);
    ok(last > 0.1 && jump > 0 && jump < 0.008, `${who}: 40 seconds in it at CYCLE 10, it aged to ${last?.toFixed(2)}, never more than ${jump.toFixed(4)} at a stroke`);
    for (let f = (now - moment(N, 0)) / LENGTH; f < cycle.swallow[dot] + 0.03; f += 0.02) {
      now = moment(N, f);
      go(60);
      const web = D.dotPlace(state.cosmos, dot, values);
      worst = Math.max(worst, Math.abs(web.age - state.phase.place.age));
      ok(web.stage === state.phase.place.stage, `${who} at ${(f * 60).toFixed(1)}: ${web.stage} on the web and ${state.phase.place.stage} inside`);
      seen.add(web.stage);
      px.fill(0);
      D.omegaEngine.render(state, values, px, palette, env);
    }
    ok(worst < 0.03, `${who}: inside it is as old as its dot on the web (${worst.toFixed(3)} apart at most)`);
    ok(seen.has('swallowed') && state.rung === 'galaxy', `${who}: its hole takes it at minute ${(cycle.swallow[dot] * 60).toFixed(1)} with somebody inside (${[...seen].join(', ')})`);
    const words = READ.galaxyLines(D.omegaEngine.meters(state, values, env)).galaxy;
    ok(words === 'THIS GALAXY · SWALLOWED', `${who}: and the corner says so ("${words}")`);
    now = moment(N + 1, 0.2);
    go(120);
    px.fill(0);
    D.omegaEngine.render(state, values, px, palette, env);
    ok(state.rung === 'galaxy' && state.phase.place.stage === 'swallowed', `${who}: the universe turns over with them inside, and it is still taken (${state.phase.place.stage})`);
    D.climb(state, values, env);
    go(30);
    px.fill(0);
    D.omegaEngine.render(state, values, px, palette, env);
    ok(state.rung === 'cosmos' && state.cosmos.n === N + 1 && px.some((p) => p !== 0), `${who}: and they can leave, to the new one`);
  }
  // HOME's stream: the last minute and a half before its hole has it. (Drawn in the older look, where galaxies are taken in streams.)
  const { DARK } = at('cyclical/darkmatter');
  const wasLook = DARK.look;
  DARK.look = 'goo';
  const home = S.homeDotOf(cycle);
  now = moment(N, cycle.swallow[home] - 0.02);
  const cosmos = S.cyclicalEngine.init(env, values);
  S.cyclicalEngine.step(cosmos, values, env);
  const cam = S.camForDot(cosmos, home, 6, w / 2, h / 2, env);
  Object.assign(cosmos.root.cam, cam);
  Object.assign(cosmos.root.camTo, cam);
  const look = () => { px.fill(0); S.cyclicalEngine.render(cosmos, values, px, palette, env); return px.slice(); };
  S.cyclicalEngine.step(cosmos, values, env);
  // (Every other galaxy's hole put off, for the picture's eyes only: HOME's is the one stream there is.)
  const { STREAMS } = at('cyclical/stream-look');
  const kept = cosmos.cycle.swallow.slice();
  cosmos.cycle.swallow.fill(0.84);
  cosmos.cycle.swallow[home] = kept[home];
  look();
  const withIt = look();
  const still = look().filter((p, i) => p !== withIt[i]).length;
  STREAMS.on = false;
  const without = look();
  STREAMS.on = true;
  cosmos.cycle.swallow.set(kept);
  let cells = 0;
  for (let i = 0; i < px.length; i += 1) if (withIt[i] !== without[i]) cells += 1;
  DARK.look = wasLook;
  ok(cells >= still + 3, `HOME about to be taken has its stream (${cells} cells; ${still} change by themselves)`);
  if (process.env.SAY) console.log('stream', cells, still);
}

/* 4. The last blue ones. */
{
  const N = 2520;
  now = moment(N, 0.5);
  const cosmos = S.cyclicalEngine.init(env, values);
  S.cyclicalEngine.step(cosmos, values, env);
  // A page: idle time is offered, nobody points at anything.
  const waiting = [];
  globalThis.window = {};
  globalThis.requestIdleCallback = (go) => { waiting.push(go); return waiting.length; };
  try {
    S.cyclicalEngine.render(cosmos, values, px, palette, env);
    let bites = 0;
    while (waiting.length > 0 && bites < 20_000) { waiting.shift()({ timeRemaining: () => 12 }); bites += 1; }
    ok(bites > 3, `the meetings are worked out in idle time from the first picture of the web, with no hover (${bites} bites)`);
  } finally {
    delete globalThis.window;
    delete globalThis.requestIdleCallback;
  }
  const { cycle } = cosmos;
  const own = BLUE.lastBlueOf(cycle);
  ok(own !== null, 'and the blue ones with them');
  const again = R.makeCycle(0, N, { detail: 'high' });
  const meetings = G.meetingsOf(again);
  const other = BLUE.makeLastBlue(again, meetings);
  ok(own.start.every((x, i) => Object.is(x, other.start[i])) && own.bright.every((x, i) => x === other.bright[i]), 'the same ones for everyone');
  const alight = (f) => { let k = 0; for (let i = 0; i < cycle.matter.n; i += 1) if (cycle.swallow[i] > f && BLUE.blueAt(own, i, f) > 0.25) k += 1; return k; };
  const hour = [20, 26, 32, 38, 44, 50].map((m) => alight(m / 60));
  ok(Math.max(...hour.slice(0, 4)) >= 20 && hour[5] <= 2 && alight(0.86) === 0, `some alight at once through the middle, next to none at the end, none at POINT B (${hour.join(', ')} at minutes 20 to 50)`);
  let [most, two, dim] = [0, 0, 0];
  const dotOf = new Map();
  for (let i = 0; i < cycle.matter.n; i += 1) dotOf.set(P.patchIndexOf(cycle.matter.qx[i], cycle.matter.qy[i]), i);
  for (const m of meetings) {
    const pair = [dotOf.get(m.i), dotOf.get(m.j)].filter((d) => d !== undefined);
    const gas = Math.max(0, ...pair.map((d) => (m.start < cycle.ignite[d] ? 0 : F.gasAt((m.start - cycle.ignite[d]) / cycle.tau[d]))));
    for (const d of pair) if (other.start[d] === Math.fround(m.start)) most = Math.max(most, other.bright[d] - Math.min(1, Math.sqrt(gas / BLUE.LAST_BLUE.full)));
    if (gas < 0.004) { two += 1; if (pair.some((d) => other.start[d] === Math.fround(m.start))) dim += 1; }
  }
  ok(most < 1e-6, `none brighter than the gas of the richer of the two lights (${most.toFixed(4)} over)`);
  ok(two > 0 && dim === 0, `two old red ones meet and nothing lights (${two} such meetings, ${dim} lit)`);
  // On the web: one alight is bluer than the same galaxy a moment before it met.
  let bluest = -1;
  for (let i = 0; i < cycle.matter.n; i += 1) if (own.start[i] > 0.5 && own.start[i] < 0.6 && cycle.swallow[i] > own.start[i] + 0.02 && P.placesOf(cycle).kind[i] !== 0 && (bluest < 0 || own.bright[i] > own.bright[bluest])) bluest = i;
  const inkAt = (f) => { now = moment(N, f); S.cyclicalEngine.step(cosmos, values, env); S.cyclicalEngine.render(cosmos, values, px, palette, env); return rgb(S.webInkOf(cosmos, bluest)); };
  const [before, after] = [inkAt(own.start[bluest] - 0.002), inkAt(own.start[bluest] + BLUE.LAST_BLUE.rise)];
  ok(after[2] - after[0] > before[2] - before[0] + 30, `a galaxy that has just met another is bluer on the web (${before.join(',')} then ${after.join(',')})`);
}

/* 5. The holes grow a few at a time. */
{
  const sky = SKY.newStars(w, h, { age: 0 });
  const born = sky.holesBorn;
  const heart = born.findIndex((o) => o.giant === true);
  const steps = 200;
  let [most, total] = [0, 0];
  for (let k = 1; k < steps; k += 1) {
    const was = sky.holes;
    SKY.ageStars(sky, k / steps);
    const moved = sky.holes.filter((o, i) => i !== heart && o !== was[i]).length;
    most = Math.max(most, moved);
    total += moved;
    ok(sky.holes.every((o, i) => o.r <= born[i].r * (1 + SKY.AGE_HOLES * (k / steps)) + 1e-9 && o.r >= born[i].r * (1 + SKY.AGE_HOLES * Math.max(0, k / steps - 0.04)) - 1e-9), `at age ${k / steps} every hole is as big as its age says, within a twenty-fifth of it`);
  }
  ok(born.length > 10 && most <= born.length * 0.45 && total > born.length * 10, `of ${born.length} holes at most ${most} change size at one step of age`);
  SKY.ageStars(sky, 1);
  ok(sky.holes.every((o, i) => Math.abs(o.r - born[i].r * (1 + SKY.AGE_HOLES)) < 1e-9), 'and at the end each is its whole size');
}
console.log(`check-omega-red-glow: OK (${claims} claims)`);
