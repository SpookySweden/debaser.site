/**
 * OUT BEFORE THE END (Luke, 2026-12-22: "in, a few seconds of dark, then out above the web"), on OMEGA's own code: nobody is inside a
 * galaxy that the map says is gone, and one picture is one moment.
 *   1. its hole takes it: the picture goes dark over about two seconds, a few seconds of dark, then the web over that hole, whose hover says what it holds;
 *   2. it is POINT B, or the cycle has turned (a tab left alone): no picture of the galaxy at all, and the numbers are the web's own;
 *   3. no picture is given an hour past the end; 4. motion off: one still, then the next;
 *   5. a saved scene opens in its galaxy while it is there and over its hole once it is gone, and the web is kept up with inside one of an old cycle;
 *   6. HOME come in at by another of its dots goes by its own dot's life; 7. after it a roll out is a roll and no more.
 *   8. (coordinator, 2026-12-22) at the cycle's end you look at everything: a stay nobody touches, from minute 48 to minute 3 of the next, is on the whole web by the shrink
 *      and (since 2026-12-23, OPENING FROM INSIDE, Luke's yes) inside the next universe's first galaxy at its opening; a view that was touched stays; from POINT B no picture of the galaxy is drawn by anything; the light comes back with no flash.
 *   node Temp/check-omega-way-out.cjs [--plants]
 */
const assert = require('node:assert/strict');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { load } = require('./red-glow/kit.cjs');
const DIVE = 'cyclical/dive.ts';
const PLANTS = {
  'the web not stepped after the turn': [DIVE, '  if (whole && !gone) cyclicalEngine.step(cosmos, values, {', '  if (whole && cycleAt(momentOf(cosmos), minutesOf(values), cosmos.offset).n === cosmos.n) cyclicalEngine.step(cosmos, values, {'],
  'the camera left where it was': [DIVE, '    overHole(state, life, gone);\n', ''],
  'over the hole at minute 52 too': [DIVE, "const h = why !== 'hole' || life === null ? -1 :", "const h = why === 'turned' || life === null ? -1 :"],
  'a stand left from POINT B': [DIVE, '    state.stand = null;\n    state.dark', "    state.stand = gone === 'end' && galaxy !== null && state.phase ? { galaxy, dot: state.dot, seed: state.seed, place: state.phase.place, age: state.phase.age, own: values, laid: values, steps: 9, ready: 10 } : null;\n    state.dark"],
  'the view never drawn out': [DIVE, '  drawOut(state);\n', ''],
  'a touched view drawn out too': [DIVE, 'readSandboxAction(action) === null) state.parked = state.stay = null;', 'readSandboxAction(action) === null) state.due = null;'],
  'SURVEY puts you back in a dead galaxy': [DIVE, 'phase.of !== now.n ?', 'false ?'],
  'a place gone to from SURVEY taken away': [DIVE, 'root.camTo.z !== parked.at.z || root.camTo.x !== parked.at.x || root.camTo.y !== parked.at.y', 'false'],
  'the light comes back in a flash': ['cyclical/way-out.ts', 'back: 60,', 'back: 1,'],
  'Infinity handed on': [DIVE, 'n > cosmos.n ? 1 : 0;', 'n > cosmos.n ? Infinity : 0;'],
  'nobody put out': [DIVE, "(out !== null || pastFarEnd(state, values))", '(pastFarEnd(state, values))'],
  'out at a stroke, no dark': ['cyclical/way-out.ts', 'fade: 120,', 'fade: 1,'],
  'no dark held': ['cyclical/way-out.ts', 'hold: 120,', 'hold: 0,'],
  'the old galaxy fades out in the new cycle': [DIVE, "state.dark = why === 'end' || why === 'turned' ? 1 :", 'state.dark ='],
  'its suns go out at a stroke as it is taken': [DIVE, '  if (gone) return;\n', ''],
  'what falls in with it goes at a stroke': [DIVE, 'if (whole && !gone) cyclicalEngine', 'if (whole) cyclicalEngine'],
  'a saved scene opens in a galaxy that is gone': [DIVE, 'const gone = dot >= 0 || saved.place !== null ? whyGone(', 'const gone = false ? whyGone('],
  'the hole says nothing': ['cyclical/way-out.ts', "return kind === undefined ? ''", "return true ? ''"],
  'motion off nobody is put out': [DIVE, "if (env.still === true && state.rung === 'galaxy' && goneNow(state, values) !== null) {", "if (false) {"],
  'a way into a galaxy that is gone': [DIVE, '  if (goneAt(lifeOf(cosmos, dot), cycleAt(momentOf(cosmos), minutesOf(values), cosmos.offset))) return;\n', ''],
  'a knob moved lays the end over the picture': [DIVE, 'if (!state.dark && (phase.own', 'if ((phase.own'],
  'the new web seen off to one side': [DIVE, 'root.camTo = at === null ? openCam(spreadAt(rails.f)) :', 'root.camTo = at === null ? { ...root.camTo, z: 1 } :'],
};
const names = Object.keys(PLANTS);
const planted = process.env.WAY_OUT_PLANT;
if (process.argv.includes('--plants')) {
  let caught = 0;
  const todo = [...names];
  const one = async () => {
    for (let name = todo.shift(); name !== undefined; name = todo.shift()) {
      const said = await new Promise((done) => {
        const run = spawn(process.execPath, [__filename], { env: { ...process.env, WAY_OUT_PLANT: name } });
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
    console.log(`the way out: ${caught} of ${names.length} plants caught`);
    process.exit(caught === names.length ? 0 : 1);
  });
  return;
}

const K = load(undefined, planted === undefined ? 'way-out' : `way-out-${names.indexOf(planted)}`, planted === undefined ? null : PLANTS[planted]);
const at = (f) => require(path.join(K.OUT, `${f}.js`));
const { S, C, D, R, P, palette, ground } = K;
const { farSky } = at('starfieldplus/galaxy');
const GAL = at('cyclical/galaxies');
const rimLook = at('cyclical/rim-look');
const values = { ...at('cyclical/looks').OMEGA_DEFAULT, minutes: 10, detail: 'high', cell: 4, pointer: 'ignore' };
const LENGTH = 600_000, N = 2520, [w, h] = [240, 136];
const env = { w, h, pointer: null, solids: [], random: () => 0.5, ground, still: false };
const px = new Uint32Array(w * h);
let now = 0;
S.CYCLICAL_CLOCK.now = () => now;
const moment = (n, f) => C.CYCLE_EPOCH + (n + f) * LENGTH;
let claims = 0;
const ok = (yes, what) => { assert.ok(yes, what); claims += 1; };
const E = D.omegaEngine;
const step = (state, k = 1, e = env) => { for (let j = 0; j < k; j += 1) { now += 1000 / 60; E.step(state, values, e); } };
const draw = (state, e = env) => { px.fill(0); E.render(state, values, px, palette, e); let lit = 0; for (const p of px) if (p !== 0) lit += p & 255 | (p >>> 8) & 255 | (p >>> 16) & 255 ? ((p & 255) + ((p >>> 8) & 255) + ((p >>> 16) & 255)) / 765 : 0; return lit; };
const cycle = R.makeCycle(0, N, { detail: 'high' });
const places = P.placesOf(cycle);
const holeOf = (state, id) => { const k = state.cosmos.cycle.holes.findIndex((x) => x.id === id); return k < 0 ? null : { k, x: state.cosmos.rails.holeX[k], y: state.cosmos.rails.holeY[k] }; };
const idOf = (dot) => cycle.holes[cycle.owner[dot]].id;
// (Within three cells: the hole moves on a little while it is dark.)
/** Into a galaxy at `f`, and to one of its worlds. */
const inside = (dot, f, e = env) => {
  now = moment(N, f);
  const state = E.init(e, values);
  E.step(state, values, e);
  D.dive(state, dot, values, e);
  for (let k = 0; k < 300 && state.rung !== 'galaxy'; k += 1) step(state, 1, e);
  assert.equal(state.rung, 'galaxy', 'got in');
  const g = state.galaxy;
  const k = g.systems.findIndex((s) => s.planets.length > 0);
  at('starfieldplus/sim').goTo(g, k, D.galaxyValues(state, values), 0);
  g.visit.arrive = 1;
  step(state, 20, e);
  return state;
};
const spirals = [];
// (By a hole that is still there when the web comes back: one the dark has reached by then has nothing to hover.)
// (That a hole takes: one the edge of the dark takes is put out over where it stood, check-omega-drawn-fates.)
for (let i = 0; i < cycle.matter.n && spirals.length < 2; i += 1) if (places.kind[i] === 1 && cycle.by[i] === 0 && places.home[i] === 0 && cycle.ignite[i] < 0.35 && cycle.swallow[i] > 0.6 && cycle.swallow[i] < 0.8 && cycle.joins[cycle.owner[i]] > cycle.swallow[i] + 0.03) spirals.push(i);
const dot = spirals[0];
const taken = cycle.swallow[dot];
const overHole = (state, id) => { const at0 = holeOf(state, id); const c = state.cosmos.root.cam; return at0 !== null && Math.hypot(c.x - at0.x, c.y - at0.y) * w * c.z < 3; };

/** The whole web in view, however far its galaxies are spread now, as OMEGA opens (`openCam`). */
const whole = (state) => { const c = state.cosmos.root.cam; const z = 1 / at('cyclical/cosmology').spreadAt(state.cosmos.rails.f); return Math.abs(c.z / z - 1) < 0.01 && c.x === S.HOME_CAM.x && c.y === S.HOME_CAM.y && state.cosmos.root.roamed === false; };
/* 1. Its hole takes it. */
{
  const state = inside(dot, taken - 0.004);
  now = moment(N, taken) - 100;
  step(state);
  const saved = JSON.parse(JSON.stringify(D.sceneOut(state)));
  const before = draw(state);
  ok(before > 20 && !state.dark, `a world to look at just before (${before.toFixed(0)})`);
  const lights = [];
  let out = -1;
  for (let k = 0; k < 480; k += 1) {
    step(state);
    lights.push(draw(state));
    if (state.rung === 'cosmos' && out < 0) out = k;
    ok(state.rung === 'cosmos' || lights[k] > 0 || lights[k - 1] < 2, 'the galaxy is seen until it is dark');
  }
  ok(out > 100 && out < 150, `out ${(out / 60).toFixed(1)} s after its hole has it: about two seconds`);
  const falls = lights.slice(0, out).map((l, k) => (k === 0 ? before : lights[k - 1]) - l);
  // (Of the most light it had on the way: the clock was thrown on to this moment, and the world is still turning into its sun, ONE WORLD CLOCK.)
  const most = Math.max(before, ...lights.slice(0, out));
  ok(Math.max(...falls) < most * 0.12, `it goes dark by degrees (at most ${(100 * Math.max(...falls) / most).toFixed(0)}% of its light in one picture)`);
  const dark = lights.filter((l) => l === 0).length / 60;
  ok(dark > 1.4 && dark < 4, `a few seconds of the page's own dark (${dark.toFixed(1)} s)`);
  ok(lights.at(-1) > 5, `then the web (${lights.at(-1).toFixed(0)})`);
  ok(overHole(state, idOf(dot)), 'over the hole that has it');
  const said = S.probeCyclical(state.cosmos, w / 2, h / 2, env);
  ok(/^BLACK HOLE · .* · HOLDS YOUR SPIRAL$/.test(said ?? ''), `whose hover says what it holds (${said})`);
  // 7. A roll out is a roll.
  const was = { ...state.cosmos.root.cam };
  E.action(state, 'wheel-out', values, env);
  step(state, 90);
  const is = state.cosmos.root.cam;
  ok(was.z / is.z < 1.26 && was.z / is.z > 1.2 && Math.hypot(is.x - was.x, is.y - was.y) < 0.02, `a roll out after it is one roll (${(was.z / is.z).toFixed(2)} times)`);
  // 5. The scene saved in it.
  const put = (f, n = N) => { now = moment(n, f); const s = E.init(env, values); D.sceneIn(s, saved, values, env); return s; };
  ok(put(taken - 0.05).rung === 'galaxy', 'a scene saved in it opens in it while it is there');
  const late = put(taken + 0.02);
  ok(late.rung === 'cosmos' && overHole(late, idOf(dot)), 'and over its hole once it is gone');
  ok(put(0.9).rung === 'cosmos' && put(0.9, N + 1).rung === 'cosmos', 'and on the web from POINT B, of this cycle or another');
  const old = put(0.5, N + 1);
  ok(old.rung === 'galaxy', 'in another cycle it opens as it was saved');
  now = moment(N + 2, 0.4);
  step(old, 61);
  ok(old.rung === 'galaxy' && old.cosmos.n === N + 2 && Math.abs(old.cosmos.rails.f - 0.4) < 0.01, `with the web brought to now round it (${old.cosmos.n - N}, ${old.cosmos.rails.f.toFixed(2)})`);
}
/* The picture you had goes dark as it was: from outside it, its suns are all there still. */
{
  now = moment(N, taken - 0.01);
  const state = E.init(env, values);
  step(state);
  D.dive(state, dot, values, env);
  for (let k = 0; k < 300 && state.rung !== 'galaxy'; k += 1) step(state);
  step(state, 100);
  // (Two seconds of it: the web round it is brought to now once a second.)
  now = moment(N, taken) - 2050;
  step(state, 122);
  const was = draw(state);
  step(state, 40);
  ok(state.rung === 'galaxy' && state.dark > 0.2, 'going dark');
  const { dark } = state;
  state.dark = 0;
  let is = draw(state);
  // (A knob moved meanwhile.)
  state.dark = dark;
  D.galaxyValues(state, { ...values });
  step(state, 5);
  state.dark = 0;
  const own = state.phase.own;
  is = Math.abs(is / was - 1) < 0.15 && own === values ? draw(state) : -is;
  state.dark = dark;
  ok(Math.abs(is / was - 1) < 0.15, `under the dark it is as it was (${was.toFixed(0)}, then ${is.toFixed(0)})`);
}
/* One a hole has taken is not gone into. */
{
  now = moment(N, taken + 0.01);
  const state = E.init(env, values);
  step(state);
  D.dive(state, dot, values, env);
  step(state, 30);
  ok(state.rung === 'cosmos' && !state.dark, 'no way into a galaxy that is gone, not in and out again');
}
/* 2 and 3. POINT B, and the turn, come upon at a stroke. */
for (const [who, n, f] of [['at minute 54', N, 0.9], ['four minutes into the next cycle', N + 1, 0.066], ['in the next cycle at half past', N + 1, 0.5]]) {
  const state = inside(dot, 0.5);
  now = moment(n, f);
  let hour = null;
  const real = Object.getOwnPropertyDescriptor(farSky, 'hour');
  Object.defineProperty(farSky, 'hour', { configurable: true, get: () => real?.value, set: (v) => { if (v !== undefined) hour = v; } });
  draw(state);
  Object.defineProperty(farSky, 'hour', real ?? { value: undefined, writable: true, configurable: true });
  ok(Number.isFinite(hour) && hour >= 0 && hour <= 1, `${who}: the hour a picture is given is one (${hour})`);
  let seen = 0;
  for (let k = 0; k < 300; k += 1) {
    step(state);
    const lit = draw(state);
    if (state.rung !== 'cosmos' && lit > 0) seen += 1;
    const said = E.meters(state, values, env);
    if (k > 2) ok(!said.some((m) => m.id === 'galaxy-stage') && state.cosmos.n === n, `${who}: the numbers are the web's alone, of now`);
  }
  ok(seen === 0, `${who}: no picture of a galaxy that is gone (${seen})`);
  // (THE BLACK ENDING, 2026-12-23: at minute 54 of a cycle that is drawn in nothing is left to see there.)
  const black = rimLook.blackAt(state.cosmos.cycle, f);
  ok(black === (f === 0.9), `${who}: black only where it should be`);
  ok(state.rung === 'cosmos' && (black ? draw(state) === 0 : draw(state) > 0), `${who}: out on the web`);
  ok(whole(state), `${who}: with the whole web in view`);
}
/* 8. The end is seen whole. */
{
  const engine = at('starfieldplus/sim').starfieldplusEngine;
  const real = engine.render;
  let drawn = 0;
  engine.render = (...a) => { drawn += 1; return real(...a); };
  let late = -1;
  for (let i = 0; i < cycle.matter.n && late < 0; i += 1) if (places.home[i] === 0 && places.kind[i] === 1 && cycle.ignite[i] < 0.5 && cycle.swallow[i] > 0.82 && cycle.swallow[i] < 0.835) late = i;
  for (const touched of [false, true]) {
    const state = inside(late, 0.8);
    drawn = 0;
    let [after, worst, last, hands] = [0, 0, null, false];
    const zooms = {};
    const share = () => (now - moment(N, 0)) / LENGTH;
    while (share() < 1.05) {
      const was = share();
      // (Two steps' time a step once out: the dark is counted in steps, the rest is not.)
      if (state.rung === 'cosmos' && !state.dark) now += 1000 / 30;
      step(state);
      if (touched && !hands && state.rung === 'cosmos' && !state.dark) { E.action(state, 'wheel-out', values, env); hands = true; }
      const f = share();
      const before = drawn;
      if (Math.floor(f * 400) !== Math.floor(was * 400)) {
        draw(state);
        if (f >= 0.85 && f < 1 && drawn > before) after += 1;
        const said = E.meters(state, values, env);
        ok(!said.some((m) => m.id === 'galaxy-stage') || (state.rung === 'galaxy' && (f < 0.85 || state.phase.life.n === N + 1)), 'the corner has one cycle in it');
      }
      if (f >= 0.85 && f < 1 && state.stand) after += 1;
      for (const m of [0.849, 0.93, 0.99, 1.002]) if (was < m && f >= m) zooms[m] = { ...state.cosmos.root.cam, whole: whole(state), rung: state.rung, n: state.phase?.life?.n ?? state.cosmos.n };
      // (Drawn out by small steps.)
      const c = state.cosmos.root.cam;
      if (last !== null && last.z > 1 && state.rung === 'cosmos' && c.z !== last.z && !hands) worst = Math.max(worst, last.z / c.z);
      last = state.rung === 'cosmos' ? { ...c } : null;
    }
    ok(after === 0, `from POINT B on nothing draws a picture of the galaxy (${after})`);
    if (touched) ok(zooms[1.002].rung === 'cosmos', 'touched: the opening from the map');
    if (touched) ok(!zooms[0.93].whole && Math.abs(zooms[0.93].z - zooms[0.849].z) < 1e-6, `a view you have touched is left where it is (${zooms[0.93].z.toFixed(2)})`);
    else {
      ok(zooms[0.849].z === 6, 'over its hole until POINT B');
      ok([0.93, 0.99].every((m) => zooms[m].whole && zooms[m].rung === 'cosmos'), `then the whole web by the shrink, through the end (${[0.93, 0.99].map((m) => zooms[m].z.toFixed(2)).join(', ')})`);
      ok(zooms[1.002].rung === 'galaxy' && zooms[1.002].n === N + 1, 'and in the next opening you are inside: never in the old galaxy, which is gone');
      ok(worst > 1 && worst < 1.02, `drawn out gently (${worst.toFixed(4)} times a step at most)`);
    }
  }
  // SURVEY (`survey.ts` `putBack`): the cycle turned while the chart was open, its dot forgotten, its cycle known.
  {
    const state = inside(late, 0.8);
    Object.assign(state.phase, { of: N, life: null });
    state.dot = -1;
    now = moment(N + 1, 0.3);
    step(state, 2);
    ok(whole(state) && state.rung === 'cosmos', 'back from SURVEY into a galaxy whose cycle is over: out, on the whole web');
  }
  // A place gone to from SURVEY's chart: the camera is put there, by no key of the web's.
  {
    const state = inside(late, cycle.swallow[late] - 0.002);
    now = moment(N, cycle.swallow[late] + 0.0005);
    step(state, 200);
    ok(Boolean(state.parked), 'over its hole, untouched');
    const { parked } = state;
    E.action(state, 'nothing-at-all', values, env);
    ok(!state.parked, 'any key is a touch, one that moves nothing too');
    state.parked = parked;
    const { root } = state.cosmos;
    root.cam = root.camTo = { x: 0.2, y: 0.2, z: 9, lift: 0 };
    step(state, 2);
    now = moment(N, 0.9);
    step(state, 2);
    ok(root.cam.z === 9, `a place gone to since is left (${root.cam.z})`);
  }
  // Upon it at minute 51.6: everything at once, and the light back with no flash.
  const state = inside(late, 0.8);
  now = moment(N, 0.86);
  drawn = 0;
  // (Light over the page's own: an empty cell shows the page.)
  const of = (c) => (c & 255) + ((c >>> 8) & 255) + ((c >>> 16) & 255);
  const over = () => px.reduce((n, c) => n + (c === 0 ? 0 : Math.max(0, of(c) - of(ground)) / 765), 0);
  const lights = [];
  for (let k = 0; k < 330; k += 1) { step(state); draw(state); lights.push(over()); ok(!state.stand, 'nor is it kept to be drawn'); }
  engine.render = real;
  ok(whole(state) && drawn === 0, `at minute 51.6 it is everything you look at (${state.cosmos.root.cam.z}, ${drawn})`);
  if (rimLook.blackAt(state.cosmos.cycle, 0.86)) {
    // (THE BLACK ENDING, 2026-12-23: in a cycle that is drawn in there is no light to come back to at that minute, so not one cell may be lit on the way. The light is
    // asked for where there is some: the same minute of the same cycle as it is before that law's first one, its holes standing.)
    ok(lights.every((l) => l === 0), `and all of it is black (${Math.max(...lights)})`);
    const { DRAWN } = at('cyclical/drawing-in');
    const { from } = DRAWN;
    DRAWN.from = N + 1;
    // (Nor has ONE BLACK HOLE a light of its own at that minute, 1 January 2027: what is asked is of the way out, so here the holes are the older ones, whose glow is the light there is.)
    at('cyclical/one-hole').ONE_HOLE.on = false;
    const before = R.makeCycle(0, N, { detail: 'high' });
    const then = before.swallow.findIndex((v, i) => places.home[i] === 0 && places.kind[i] === 1 && before.ignite[i] < 0.5 && v > 0.82 && v < 0.835);
    const state = inside(then, 0.8);
    ok(!rimLook.blackAt(state.cosmos.cycle, 0.86), 'a cycle before the law keeps its holes');
    now = moment(N, 0.86);
    lights.length = 0;
    for (let k = 0; k < 330; k += 1) { step(state); draw(state); lights.push(over()); }
    ok(whole(state), 'it too is everything you look at');
    DRAWN.from = from;
    at('cyclical/one-hole').ONE_HOLE.on = true;
  }
  const end = lights.at(-1);
  const rises = lights.map((l, k) => (k === 0 ? 0 : l - lights[k - 1]));
  ok(end > 0 && Math.max(...lights) < end * 1.1 && Math.max(...rises) < end * 0.08, `and its light comes back with no flash (${end.toFixed(1)}, at most ${Math.max(...lights).toFixed(1)}, ${Math.max(...rises).toFixed(2)} in one picture)`);
}
/* 4. Motion off. */
{
  const still = { ...env, still: true };
  const state = inside(dot, taken - 0.004, still);
  now = moment(N, taken + 0.001);
  // (The page takes no steps of its own then: a key is what brings the next picture.)
  E.action(state, 'left', values, still);
  ok(state.rung === 'cosmos' && !state.dark && draw(state, still) > 0 && overHole(state, idOf(dot)), 'motion off: the next still is the web over its hole');
}
/* 6. HOME, by whichever dot (switched off on the site, `home-switch.ts`: held here with it on). */
{
  at('cyclical/home-switch').HOME.on = true;
  const cycle = R.makeCycle(0, N, { detail: 'high' });
  const idOf = (dot) => cycle.holes[cycle.owner[dot]].id;
  const own = S.homeDotOf(cycle);
  const doors = [];
  for (let i = 0; i < cycle.matter.n; i += 1) if (i !== own && GAL.galaxySeed(0, N, cycle.matter, i) === GAL.HOME_SEED) doors.push(i);
  const [soon, late] = [doors.find((i) => cycle.swallow[i] < cycle.swallow[own] - 0.004), doors.find((i) => cycle.swallow[i] > cycle.swallow[own] + 0.004)];
  if (late !== undefined) {
    const state = inside(late, cycle.swallow[own] - 0.003);
    now = moment(N, cycle.swallow[own]) + 50;
    step(state, 130);
    ok(state.rung === 'cosmos' && overHole(state, idOf(own)), 'HOME goes with its own dot, whichever you came in by');
  }
  if (soon !== undefined) {
    const state = inside(soon, cycle.swallow[soon] - 0.002);
    now = moment(N, cycle.swallow[soon] + 0.001);
    step(state, 130);
    ok(state.rung === 'galaxy' && !state.dark, 'and not with a dot you came in by');
    D.climb(state, values, env);
    ok(state.dot === own && !state.dark, 'and is left at its own');
  }
}
console.log(`OUT BEFORE THE END: ${claims} claims`);
