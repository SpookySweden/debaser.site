/**
 * THE LONG RED GLOW (Luke, 2026-12-22: "A long red glow", then "Yes, build it"; HOME: "It goes like any other"), on OMEGA's own code:
 *   1. NO GALAXY GOES DARK BY ITSELF: through the hour every galaxy that is lit and that no hole has taken has colour on the web, the
 *      old ones a warm one (before, most were grey by minute 36); and by POINT B a hole has taken every one;
 *   2. ONE AGE AT EVERY ZOOM, inside too: somebody who stays in a galaxy sees it grow old with its dot on the web, in steps too small to
 *      see, and is put out on the web when its hole takes it (how: check-omega-way-out);
 *   3. HOME GOES LIKE ANY OTHER, and is one: the same age and end by whichever of the web's dots you come in; the same inside; under the pointer it says its stage and when it is taken, and has its stream (where
 *      streams are drawn);
 *   4. THE LAST BLUE ONES: two galaxies that meet light blue suns from the gas they have left, the same for everyone; they are worked out
 *      with nobody pointing at anything (until 2026-12-22 they came only after a hover); two old ones light nothing; none at POINT B;
 *   5. a hole grows with its galaxy's age, the heart at every step and the others a few at a time (all at once dropped a picture).
 * STARFIELDPLUS has no age: `Temp/SPLIT-OMEGA/same-sky.cjs` holds it cell for cell. The curve itself: check-cyclical-fate.
 *   node Temp/check-omega-red-glow.cjs [--plants]
 */
process.env.NEXT_PUBLIC_OMEGA_HOME = 'on'; // HOME is switched off on the site (home-switch.ts): held here as it is with the switch on
const assert = require('node:assert/strict');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { load } = require('./red-glow/kit.cjs');

const PLANTS = {
  'one fall again, exp(-x)': ['cyclical/fate.ts', 'export const leftAt = (x: number): number => onCurve(LEFT, x);', 'export const leftAt = (x: number): number => Math.exp(-Math.max(0, x));'],
  'the age stands still inside': ['cyclical/dive.ts', '  const f = shareNow(cosmos, values);\n  stageIntoBuf(phase.place, life.fate, f);', '  const f = ((phase as unknown as { came?: number }).came ??= shareNow(cosmos, values));\n  stageIntoBuf(phase.place, life.fate, f);'],
  'it ages once a second at a stroke': ['cyclical/dive.ts', 'export const AGE_EVERY = 15;', 'export const AGE_EVERY = 60;'],
  'HOME is never taken': ['cyclical/dive.ts', 'fate: fateAt(cycle, own, newFate()), n,', 'fate: ((fate) => { if (galaxySeed(cosmos.u, cosmos.n, cosmos.cycle.matter, dot) === HOME_SEED) fate[2] = Infinity; return fate; })(fateAt(cycle, own, newFate())), n,'],
  'HOME says nothing of its stage': ['cyclical/sim.ts', 'const stage = ` · ${stageWord(', "const stage = home ? '' : ` · ${stageWord("],
  'HOME says nothing of its end': ['cyclical/sim.ts', 'const great = greatLine(', 'const great = home ? null : greatLine('],
  'HOME has no stream': ['cyclical/sim.ts', 'one: (i) => flags !== null && (', 'one: (i) => i === homeDotOf(cycle) || flags !== null && ('],
  'the blue waits for a hover': ['cyclical/sim.ts', '  setBlue(state.cycle);\n  greatAhead(state.cycle);', '  setBlue(state.cycle);'],
  'with motion off the blue is never worked out': ['cyclical/sim.ts', '  setBlue(state.cycle);\n  greatAhead(state.cycle);', '  setBlue(state.cycle);\n  if (env.still !== true) greatAhead(state.cycle);'],
  // (Since ONE LIFE all of HOME's patches live one life in `rails.ts`, whichever dot is asked: broken there.)
  'HOME as old as the dot you came in by': [['cyclical/sim.ts', '=== HOME_SEED ? homeDotOf(state.cycle) : dot;', '=== HOME_SEED ? dot : dot;'], ['cyclical/rails.ts', 'for (const i of HOME_LIFE) for', 'for (const i of [] as number[]) for']],
  'the hover goes by the dot pointed at': [['cyclical/sim.ts', 'fateAt(cycle, lifeDotOf(state, dot), newFate())', 'fateAt(cycle, dot, newFate())'], ['cyclical/rails.ts', 'for (const i of HOME_LIFE) for', 'for (const i of [] as number[]) for']],
  'only a last meeting has its burst': ['cyclical/last-blue.ts', '  found.sort(', '  for (let k = found.length - 1, seen = new Set<number>(); k >= 0; k -= 1) if (seen.has(found[k].dot)) found.splice(k, 1); else seen.add(found[k].dot);\n  found.sort('],
  'every universe flashes with the first': ['cyclical/sim.ts', 'if (SPARKLE.of !== state.cycle) setBlue(state.cycle);', ''],
  'the far stars never reach the red glow': ['cyclical/structure.ts', 'age / RED_AGE', 'age'],
  'a held galaxy outlives its cycle': ['cyclical/dive.ts', 'if (state.stand && !dotHeld(', 'if (state.stand && false && !dotHeld('],
  'the blue asks nothing of the gas': ['cyclical/last-blue.ts', 'Math.sqrt(Math.max(gasOf(m.i, m.start), gasOf(m.j, m.start)) / LAST_BLUE.full)', '1'],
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
// (ONE BLACK HOLE on, whichever way it ships: what is asked of a hole here is asked of the new one.)
at('cyclical/one-hole').ONE_HOLE.on = true;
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
for (const [detail, minutes, least] of [['high', [20, 24, 28, 32, 36, 40, 44], 2000], ['medium', [28, 36, 44], 500], ['low', [28, 36, 44], 100]]) {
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
      // (One the edge of the dark is coming for goes out before it, THE DRAWING IN: check-omega-drawn-fates; by minute 48 that is all of them.)
      if (cycle.by[i] === 1 && rails.t > cycle.swallow[i] - 0.075) continue;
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
      ok(/TAKEN( BY KNOT \d+'S HOLE)? AT MINUTE \d+$/.test(line) && (!line.startsWith('HOME') || !/MEETS|MEETING|MET /.test(line)), `and when it is taken (${line.split('\n').at(-1)})`);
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
    for (let f = (now - moment(N, 0)) / LENGTH; f < cycle.swallow[dot] - 0.002; f += 0.02) {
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
    ok(who === 'HOME' || seen.has('fading') || seen.has('spent'), `${who}: seen to its old age (${[...seen].join(', ')})`);
    ok(state.rung === 'galaxy', `${who}: it has been through ${[...seen].join(', ')} with somebody inside`);
    now = moment(N, cycle.swallow[dot]) + 50;
    go(30);
    const words = READ.galaxyLines(D.omegaEngine.meters(state, values, env)).galaxy;
    ok(state.rung === 'galaxy' && words === 'THIS GALAXY · SWALLOWED', `${who}: as its hole takes it, at minute ${(cycle.swallow[dot] * 60).toFixed(1)}, the corner says so ("${words}")`);
    go(120);
    ok(state.rung === 'cosmos' && state.cosmos.n === N, `${who}: and they are out on the web`);
  }
  // One HOME, by whichever dot: its own dot's life, inside and under the pointer, also once that dot is taken and others are not.
  {
    const doors = [];
    const at0 = at('cyclical/galaxies');
    for (let i = 0; i < cycle.matter.n; i += 1) if (at0.galaxySeed(0, N, cycle.matter, i) === at0.HOME_SEED) doors.push(i);
    const own = S.homeDotOf(cycle);
    now = moment(N, 0.3);
    const cosmos = S.cyclicalEngine.init(env, values);
    let [apart, gone, said] = [0, 0, 0];
    for (const f of [0.3, 0.36, 0.42, cycle.swallow[own] + 0.01]) {
      now = moment(N, f);
      S.cyclicalEngine.step(cosmos, values, env);
      const want = D.dotPlace(cosmos, own, values);
      const word = F.stageWord(want.stage);
      for (const i of doors) {
        const got = D.dotPlace(cosmos, i, values);
        if (got.stage !== want.stage || got.age !== want.age || got.years !== want.years) apart += 1;
        if (!S.galaxyLine(cosmos, i).split(' · ').includes(word)) said += 1;
        if (cosmos.rails.matterIn[own] === 1 && cosmos.rails.matterIn[i] !== 1) gone += 1;
      }
    }
    // (`gone`: its own taken and another not. None: one life, one end.)
    ok(doors.length > 1 && gone === 0 && apart === 0, `the web's ${doors.length} dots of HOME hold one HOME, of one age and one end (${apart} differ; ${gone} still there once its own was taken)`);
    ok(said === 0, `and the pointer says the same of each (${said} do not)`);
  }
  // HOME's stream: on its way into its hole, nine tenths of its fall behind it: before that its stars are still on their way from far off. (ONE BLACK HOLE, 1 January 2027: it falls star by star, drawn at its hole and not by the web; each star laid is asked whose it is.)
  const home = S.homeDotOf(cycle);
  now = moment(N, cycle.swallow[home] - at('cyclical/rails').FALL * 0.1);
  const cosmos = S.cyclicalEngine.init(env, values);
  // (In this cycle the edge of the dark would take it, with no stream, THE DRAWING IN: given to its hole, as every galaxy a hole takes.)
  // (A cycle of its own for it: what each hole takes is worked out once for a cycle, and kept.)
  cosmos.cycle = { ...cosmos.cycle, by: cosmos.cycle.by.slice().fill(0) };
  S.cyclicalEngine.step(cosmos, values, env);
  const cam = S.camForDot(cosmos, home, 6, w / 2, h / 2, env);
  Object.assign(cosmos.root.cam, cam);
  Object.assign(cosmos.root.camTo, cam);
  const look = () => { px.fill(0); S.cyclicalEngine.render(cosmos, values, px, palette, env); return px.slice(); };
  S.cyclicalEngine.step(cosmos, values, env);
  const ONE = at('cyclical/one-hole');
  const { layDots } = ONE;
  const stars = new Set();
  const calls = { n: 0, who: new Set() };
  ONE.layDots = (onto, W, H, ground, front, size = 1, mx = 0, my = 0, seen) => {
    const { DOTS } = ONE;
    calls.n += 1;
    for (let n = 0; n < DOTS.n; n += 1) {
      calls.who.add(DOTS.who[n]);
      const [x, y] = [Math.floor(DOTS.x[n] + mx), Math.floor(DOTS.y[n] + my)];
      if (DOTS.who[n] === home + 1 && DOTS.light[n] > 0.1 && x >= 0 && y >= 0 && x < W && y < H) stars.add(y * W + x);
    }
    return layDots(onto, W, H, ground, front, size, mx, my, seen);
  };
  const withIt = look();
  const why = () => {
    const M = at('cyclical/one-hole-map');
    const c = cosmos.cycle;
    const hole = c.owner[home];
    const meals = M.mealsOf(c);
    return { one: M.LAST.ask?.one(home), near: M.LAST.ask?.near, its: M.LAST.shown.filter(({ rings }) => rings.some(({ body }) => body.holes.includes(hole))).map(({ discs }) => discs.map((d) => [d.x, d.y, d.r].map(Math.round))), falls: M.fallingAt(c, cosmos.rails.f)[home], eaten: meals.who[hole]?.includes(home), asked: M.LAST.ask?.of === c, calls: calls.n, who: [...calls.who].slice(0, 8), home };
  };
  ONE.layDots = layDots;
  const lit = [...stars].filter((i) => withIt[i] !== 0 && (withIt[i] & 0xffffff) !== 0).length;
  ok(at('cyclical/one-hole-map').fallingAt(cosmos.cycle, cosmos.rails.f)[home] === 1 && lit >= 3, `HOME about to be taken has its stream (${stars.size} cells of its stars, ${lit} of them lit${stars.size > 0 ? '' : `; ${JSON.stringify(why())}`})`);
  if (process.env.SAY) console.log('stream', stars.size, lit);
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
  ok(own.start.length > 0 && own.start.length === other.start.length && own.start.every((x, i) => x === other.start[i]) && own.bright.every((x, i) => x === other.bright[i]) && own.from.every((x, i) => x === other.from[i]), 'the same ones for everyone');
  /** Dot `d`'s burst that began at `start`: its brightness, or null. */
  const burst = (d, start) => { for (let k = other.from[d]; k < other.from[d + 1]; k += 1) if (other.start[k] === Math.fround(start)) return other.bright[k]; return null; };
  const alight = (f) => { let k = 0; for (let i = 0; i < cycle.matter.n; i += 1) if (cycle.swallow[i] > f && BLUE.blueAt(own, i, f) > 0.25) k += 1; return k; };
  const hour = [20, 26, 32, 38, 44, 50].map((m) => alight(m / 60));
  ok(Math.max(...hour.slice(0, 4)) >= 20 && hour[5] <= 2 && alight(0.86) === 0, `some alight at once through the middle, next to none at the end, none at POINT B (${hour.join(', ')} at minutes 20 to 50)`);
  let [most, two, dim] = [0, 0, 0];
  let [lost, first] = [0, 0];
  const times = new Map();
  const dotOf = new Map();
  for (let i = 0; i < cycle.matter.n; i += 1) dotOf.set(P.patchIndexOf(cycle.matter.qx[i], cycle.matter.qy[i]), i);
  for (const m of meetings) {
    const pair = [dotOf.get(m.i), dotOf.get(m.j)].filter((d) => d !== undefined);
    const gas = Math.max(0, ...pair.map((d) => (m.start < cycle.ignite[d] ? 0 : F.gasAt((m.start - cycle.ignite[d]) / cycle.tau[d]))));
    const bright = Math.min(1, Math.sqrt(gas / BLUE.LAST_BLUE.full));
    for (const d of pair) {
      most = Math.max(most, (burst(d, m.start) ?? 0) - bright);
      if (bright < BLUE.LAST_BLUE.least) continue;
      times.set(d, (times.get(d) ?? 0) + 1);
      if (BLUE.blueAt(other, d, m.start + BLUE.LAST_BLUE.rise) < bright * 0.99) lost += 1;
    }
    if (gas < 0.004) { two += 1; if (pair.some((d) => burst(d, m.start) !== null)) dim += 1; }
  }
  for (const n of times.values()) if (n > 1) first += 1;
  ok(first > 0 && lost === 0, `every meeting with gas lights both, ${first} galaxies more than once in the hour (${lost} bursts lost)`);
  ok(most < 1e-6, `none brighter than the gas of the richer of the two lights (${most.toFixed(4)} over)`);
  ok(two > 0 && dim === 0, `two old red ones meet and nothing lights (${two} such meetings, ${dim} lit)`);
  // On the web: one alight is bluer than the same galaxy a moment before it met.
  let [bluest, began, high] = [-1, 0, 0];
  for (let i = 0; i < cycle.matter.n; i += 1) if (own.from[i + 1] - own.from[i] === 1) { const k = own.from[i]; if (own.start[k] > 0.5 && own.start[k] < 0.6 && cycle.swallow[i] > own.start[k] + 0.02 && P.placesOf(cycle).kind[i] !== 0 && own.bright[k] > high) [bluest, began, high] = [i, own.start[k], own.bright[k]]; }
  const inkAt = (f) => { now = moment(N, f); S.cyclicalEngine.step(cosmos, values, env); S.cyclicalEngine.render(cosmos, values, px, palette, env); return rgb(S.webInkOf(cosmos, bluest)); };
  const [before, after] = [inkAt(began - 0.002), inkAt(began + BLUE.LAST_BLUE.rise)];
  ok(after[2] - after[0] > before[2] - before[0] + 30, `a galaxy that has just met another is bluer on the web (${before.join(',')} then ${after.join(',')})`);
}

/* 4b. With PARALLEL on each universe has its own; with motion off they are worked out too. */
{
  const N = 2520;
  now = moment(N, 0.5);
  const two = { ...values, parallel: '2', detail: 'low' };
  const cosmos = S.cyclicalEngine.init(env, two);
  for (let k = 0; k < 3; k += 1) S.cyclicalEngine.step(cosmos, two, env);
  ok(cosmos.panes.length === 1, `PARALLEL 2: two universes on the screen (${cosmos.panes.length + 1})`);
  const pane = cosmos.panes[0];
  // (GALAXIES MEET, on since 2026-12-24: a universe's meetings are asked for as it is first drawn, and its bursts made then. So it is drawn once, and what was made is held to be
  // the very bursts of its own meetings, before each is made afresh to be listened to.)
  px.fill(0);
  S.cyclicalEngine.render(cosmos, two, px, palette, env);
  const drawnWith = [cosmos.cycle, pane.cycle].map((c) => BLUE.lastBlueOf(c));
  const lists = [cosmos.cycle, pane.cycle].map((c) => BLUE.makeLastBlue(c, G.meetingsOf(c)));
  const same = (a, b) => a !== null && ['from', 'start', 'bright'].every((key) => Buffer.compare(Buffer.from(a[key].buffer), Buffer.from(b[key].buffer)) === 0);
  ok(lists.every((list, k) => list.start.length > 100 && same(drawnWith[k], list)) && !same(lists[0], lists[1]), `as each is drawn its bursts are made, of its own meetings (${lists.map((list, k) => `${list.start.length} ${same(drawnWith[k], list) ? 'the same' : 'NOT the same'}`).join(', ')})`);
  // (What each galaxy drawn asks, heard at the door: whose bursts, and how many galaxies.)
  const real = BLUE.blueAt;
  const asked = new Map();
  BLUE.blueAt = (of, dot, f) => { asked.set(of, (asked.get(of) ?? 0) + 1); return real(of, dot, f); };
  try { px.fill(0); S.cyclicalEngine.render(cosmos, two, px, palette, env); } finally { BLUE.blueAt = real; }
  ok((asked.get(lists[0]) ?? 0) > 100 && (asked.get(lists[1]) ?? 0) > 100 && asked.size === 2, `each is drawn with its own meetings (${asked.get(lists[0]) ?? 0} galaxies asked the first's, ${asked.get(lists[1]) ?? 0} the second's)`);
  const waiting = [];
  globalThis.window = {};
  globalThis.requestIdleCallback = (go) => waiting.push(go);
  try {
    now = moment(N + 3, 0.5);
    const quiet = { ...env, still: true };
    const held = S.cyclicalEngine.init(quiet, { ...values, detail: 'low' });
    S.cyclicalEngine.render(held, { ...values, detail: 'low' }, px, palette, quiet);
    ok(waiting.length === 1, `motion off: the one still picture asks for them in idle time as well (${waiting.length})`);
    while (waiting.length > 0) waiting.shift()({ timeRemaining: () => 12 }); // (made to the end: only one is made at a time)
  } finally {
    delete globalThis.window;
    delete globalThis.requestIdleCallback;
  }
}

/* 4c. The far stars grow old with the galaxy, and a galaxy kept in view goes with its cycle. */
{
  const { fieldFor } = at('cyclical/field');
  const { RED_AGE } = at('cyclical/phase-layer');
  const portrait = at('cyclical/structure').portraitOf('spiral', 4711, 2200, 10);
  const got = [0.1, 0.4, 0.8, 1].map((lived) => ['young', 'burning', 'fading', 'spent'].find((stage) => portrait.skyField(lived * RED_AGE) === fieldFor('spiral', 4711, 2200, stage)));
  ok(got.join() === 'young,burning,fading,spent' && portrait.skyField(undefined) === fieldFor('spiral', 4711, 2200, 'young'), `the far stars are read at the stage the galaxy is at (${got.join(', ')})`);
  const N = 2520;
  now = moment(N, 0.35);
  const state = D.omegaEngine.init(env, values);
  D.omegaEngine.step(state, values, env);
  const { cosmos } = state;
  const { galaxySeed } = at('cyclical/galaxies');
  let dot = -1;
  for (let i = 0; i < cosmos.cycle.matter.n && dot < 0; i += 1) if (cosmos.cycle.ignite[i] < 0.3 && cosmos.cycle.swallow[i] > 0.7 && P.placesOf(cosmos.cycle).kind[i] === 1) dot = i;
  const cam = S.camForDot(cosmos, dot, 40, w / 2, h / 2, env);
  const look = () => { Object.assign(cosmos.root.cam, cam); Object.assign(cosmos.root.camTo, cam); cosmos.root.aim = { dot, px: w / 2, py: h / 2, at: now, dx: 0, dy: 0 }; };
  for (let k = 0; k < 400 && state.stand == null; k += 1) { look(); now += 16; D.omegaEngine.step(state, values, env); }
  ok(state.stand != null && state.stand.dot === dot, `a galaxy is kept in view from its own sky (dot ${dot})`);
  now = moment(N + 1, 0.35);
  let strange = 0;
  for (let k = 0; k < 130; k += 1) {
    look();
    now += 16;
    D.omegaEngine.step(state, values, env);
    if (state.stand != null && state.stand.seed !== galaxySeed(cosmos.u, cosmos.n, cosmos.cycle.matter, state.stand.dot)) strange += 1;
  }
  ok(cosmos.n === N + 1 && strange === 0, `the universe turned over: the last one's galaxy is not kept in the new one's place (${strange} of 130 steps)`);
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
