/**
 * AUTO EVERYWHERE (app/lib/backdrops/cyclical/auto-near.ts, wired in dive.ts): DETAIL AUTO inside a galaxy, with a clock made up here.
 *  1. Slow near a star: the dots one size bigger first, and nothing else while that is enough; still slow: one step at a time, to the last, then it stays; quick again: the steps come back one at a time, all the way, the dots stay.
 *  2. By beats of the screen missed: one slow frame, a stumble now and then, a picture that only just fits: nothing. A hidden tab, a long pause, the first moments of a place: nothing.
 *  3. A frame right at the line, or one a step makes just quick enough: no going to and fro.
 *  4. Each place keeps its own: a slow star costs neither a world, the galaxy nor the web; and back at the star it is as it was.
 *  5. The bigger dots: once, and never back: not at a world, in the galaxy or on the web; not where they are bigger already; and only with DOT SIZE as it comes, on DETAIL AUTO, and on HIGH where that may (`ON_HIGH`): there nothing but the dots goes.
 *  6. The night sky's share moves softly, never by a jump, while in a galaxy.
 *  7. The real sky (dive.ts, its clock ours): slow at a star it steps down and says so, on the web the web's own DETAIL is untouched; the
 *     same slowness with DETAIL HIGH moves none of AUTO's steps; and a quick machine's pictures are AUTO switched off's, cell for cell.
 * 7b. A DETAIL picked keeps the older watch (Luke's D17; the coordinator, 2026-12-22): on the real ground at HIGH, drawn slowly, the ground steps down to its last
 *     step and the sky sheds, as before AUTO EVERYWHERE; and HIGH picked while AUTO's steps are on brings back what they had let go.
 *  8. STARFIELDPLUS keeps its own watch.
 *  9. SANDBOX paused, or at REAL TIME: nothing is judged, nothing steps down or back, nothing fades, the ground's own step neither; a minute a
 *     second and the calm background are watched as ever; and once it goes on the place settles first, as after a hidden tab.
 * Each claim is seen red: node Temp/AUTO-EVERYWHERE/mutate.cjs. Run: npm run checks -- --names check-omega-auto-near.cjs
 */
const assert = require('node:assert/strict');
const path = require('node:path');
const { loader, pick } = require('./SPLIT-OMEGA/same-sky.cjs');
const TREE = process.env.AUTO_NEAR_TREE ?? path.join(__dirname, '..');
const L = loader(TREE);
const A = L.of('cyclical/auto-near.ts');
const FRAME = 1000 / 60;
const LAST = A.STEPS.length - 1;

/** `seconds` at a place, each frame costing `ms(step)`; the steps it went through, as [second, step]. */
function stay(w, place, seconds, ms, held = false) {
  const from = w.now; const went = [];
  while (w.now - from < seconds * 1000) {
    const cost = typeof ms === 'function' ? ms(A.stepOf(w.n), w.frame) : ms;
    w.now += Math.max(1, Math.ceil(cost / FRAME)) * FRAME; w.frame += 1;
    const was = A.stepOf(w.n); const night = w.n.night; const placed = w.n.place;
    A.watchNear(w.n, place, cost, w.now, true, held);
    if (A.stepOf(w.n) !== was) went.push([(w.now - from) / 1000, A.stepOf(w.n)]);
    if (placed !== null) w.jump = Math.max(w.jump, Math.abs(w.n.night - night));
  }
  return went;
}
const world = () => ({ n: A.newNear(), now: 50_000, frame: 0, jump: 0 });
const steps = (went) => went.map(([, s]) => s);

{ // 1
  const w = world();
  { const e = world(); let at = -1; const went = stay(e, 'star', 120, () => { if (e.n.dot && at < 0) at = e.now; return e.n.dot ? 13 : 25; }); assert.ok(at > 0 && at - 50_000 < 9_000, `slow near a star: the dots grow within nine seconds (${((at - 50_000) / 1000).toFixed(1)})`); assert.deepEqual([went, e.n.night], [[], 1], 'and where that is enough nothing else goes'); }
  const down = stay(w, 'star', 40, 25);
  assert.equal(w.n.dot, true, 'the dots first');
  assert.deepEqual(steps(down), [1, 2], 'slow even so: one step at a time, to the last');
  assert.ok(down[0][0] > 7 && down[1][0] < 17, `after the dots, and all within 17 s (${down.map(([t]) => t.toFixed(1))})`);
  assert.deepEqual(stay(w, 'star', 300, 13), [], 'and it stays while the frame only just fits');
  assert.equal(w.n.dot, true);
  const up = stay(w, 'star', 200, 5);
  assert.deepEqual(steps(up), [1, 0], 'quick again: back a step at a time');
  assert.ok(up[0][0] >= A.NEAR.quiet / 1000 - 3, `slower back than down (${up[0][0].toFixed(1)} s)`);
  assert.equal(w.n.dot, true, 'the dots stay: another change of them would lay the whole sky anew');
  assert.equal(w.n.night, 1, 'the whole night sky');
  assert.ok(w.jump > 0 && w.jump <= 0.1 / A.NEAR.fades + 1e-9, `6: the night sky's share goes softly (${w.jump.toFixed(4)} a frame at the most)`);
}
{ // 2
  const w = world();
  assert.deepEqual(stay(w, 'star', 60, (s, n) => (n === 600 ? 400 : n % 30 === 0 ? 40 : 8)), [], 'one slow frame, or one in thirty, moves nothing'); assert.equal(w.n.dot, false, 'nor the dots');
  { const e = world(); stay(e, 'star', 60, 15.5); assert.deepEqual([e.n.dot, A.stepOf(e.n)], [false, 0], 'a picture that only just keeps up loses nothing'); stay(e, 'star', 30, (s, n) => (n % 5 === 0 ? 20 : 8)); assert.equal(e.n.dot, true, 'one beat in six missed, and the dots grow, though the middle picture is quick'); }
  // Never a whole window of slow frames between the pauses: hidden, a sleep.
  for (let k = 0; k < 6; k += 1) { assert.deepEqual(stay(w, 'star', 1.5, 30), [], 'the first moments back from a hidden tab'); w.now += 30_000; A.watchNear(w.n, 'star', 30_000, w.now); }
  w.now += 30_000;
  assert.deepEqual([stay(w, 'star', 6.4, 30), w.n.dot], [[], false], 'after a pause the place settles first (its frames then are what waking costs), and only then are five seconds of it judged');
  const v = world(); stay(v, 'galaxy', 10, 5);
  assert.deepEqual(stay(v, 'ground', 4, 40), [], 'what coming to the ground costs is not what the ground does');
  assert.deepEqual(stay(v, 'ground', 30, 9), []);
  assert.deepEqual(stay(v, null, 20, 40), [], 'a flight is not judged');
}
{ // 9: the watch
  const w = world();
  assert.deepEqual(stay(w, 'star', 60, 40, true), [], 'held: slow, and nothing steps');
  assert.deepEqual([stay(w, 'star', 6.4, 40), w.n.dot], [[], false], 'let go: the place settles first, and then a whole window');
  { const end = w.now + 5_000; while (!w.n.dot && w.now < end) stay(w, 'star', 0.03, 25); assert.equal(w.n.dot, true, 'and only then the dots grow'); const then = w.now + 9_000; while (A.stepOf(w.n) === 0 && w.now < then) stay(w, 'star', 0.03, 25); assert.equal(A.stepOf(w.n), 1, 'and then it steps'); stay(w, 'star', 0.5, 25); }
  const night = w.n.night; assert.ok(night > A.STEPS[1].night && night < 1, `caught as it fades (${night.toFixed(2)})`);
  assert.deepEqual([stay(w, 'star', 20, 40, true), w.n.night], [[], night], 'held in the middle of a fade: the picture stands');
  stay(w, 'star', 40, 25); assert.equal(A.stepOf(w.n), LAST);
  assert.equal(A.shedNear(w.n, 1).ground, 1, 'the ground had given one step');
  assert.deepEqual([stay(w, 'star', 300, 3, true), w.n.dot, A.stepOf(w.n)], [[], true, LAST], 'held and quick: nothing comes back either');
  assert.deepEqual([A.shedNear(w.n, 2).ground, A.shedNear(w.n, 0).ground], [1, 1], 'held: the ground keeps the step it had');
  { const v = world(); stay(v, 'star', 40, 25); stay(v, 'world', 3, 25, true); assert.deepEqual([v.n.place, A.stepOf(v.n), v.n.night, v.n.dot], ['world', 0, 1, true], 'held, and gone to a world: its own night sky, whole'); }
  assert.ok(stay(w, 'star', 60, 3)[0][0] >= A.NEAR.quiet / 1000, 'the time it was held is no quiet time');
}
{ // 3
  for (const [label, cost, most] of [
    ['at the line', () => 16, 2],
    ['as his laptop near a star', (s) => [18.5, 16.5, 15][s], 2],
    ['a step just enough', (s) => [16.5, 14, 13][s], 1],
    ['every step far more than enough', (s) => (s === 0 ? 17 : 5), 9],
    ['wavering', (s, n) => 15 + 1.5 * Math.sin(n / 400), 6],
  ]) {
    const went = stay(world(), 'star', 900, cost);
    assert.ok(went.length <= most, `${label}: ${went.length} changes in fifteen minutes (${JSON.stringify(steps(went))})`);
  }
}
{ // A DOT SIZE picked: the dots are no step, so it comes back from the second as readily as it should.
  const v = world(); const go = (seconds, ms) => { const end = v.now + seconds * 1000; while (v.now < end) { v.now += FRAME; A.watchNear(v.n, 'star', ms, v.now, false); } };
  go(40, 25); assert.deepEqual([A.stepOf(v.n), v.n.dot], [LAST, false], 'the dots are kept, and the steps go');
  assert.equal(A.shedNear(v.n, 1).ground, 1); go(100, 11); assert.equal(A.stepOf(v.n), 0, 'not stuck');
}
{ // 4, 5
  const w = world();
  stay(w, 'galaxy', 10, 5); stay(w, 'star', 40, 25);
  assert.equal(A.stepOf(w.n), LAST);
  stay(w, 'world', 10, 7);
  assert.equal(A.stepOf(w.n), 0, 'a world is not charged for the star');
  assert.equal(w.n.dot, true, 'its dots stay');
  stay(w, null, 3, 7); stay(w, 'star', 3, 13);
  assert.deepEqual([A.stepOf(w.n), w.n.dot], [LAST, true], 'the star again: as it was left');
  stay(w, 'world', 400, 3);
  assert.equal(w.n.dot, true, 'however quick, for good');
  stay(w, 'galaxy', 3, 5);
  assert.deepEqual([A.stepOf(w.n), w.n.dot], [0, true], 'the galaxy whole, in the same dots');
  // On HIGH only the dots: nothing that is there goes.
  { const v = world(), end = v.now + 60_000; while (v.now < end) { v.now += 2 * FRAME; A.watchNear(v.n, 'star', 30, v.now, true, false, false); } assert.deepEqual([v.n.dot, A.stepOf(v.n), v.n.night], [true, 0, 1], 'HIGH: the dots grow, and nothing else goes');
    for (let k = 0; k < 2000; k += 1) A.watchNear(v.n, 'star', 30, v.now += 2 * FRAME); assert.equal(A.stepOf(v.n), LAST); A.watchNear(v.n, 'star', 30, v.now += 16, true, false, false); assert.equal(A.stepOf(v.n), 0, 'HIGH picked: what AUTO let go is back'); }
  stay(w, 'star', 3, 13);
  A.watchNear(w.n, 'web', 5, w.now += 16);
  assert.deepEqual([A.stepOf(w.n), w.n.dot], [0, true], 'the web whole, at once, in the same dots');
  // Between two places to and fro: neither is taken up.
  const v = world(); stay(v, 'star', 5, 5);
  const been = new Set(); for (let k = 0; k < 20; k += 1) { stay(v, 'world', 0.3, 5); been.add(v.n.place); stay(v, 'star', 0.3, 5); been.add(v.n.place); }
  assert.deepEqual([...been], ['star'], 'the edge between two places is not a place');
  const auto = { detail: 'auto', cell: 4 }; const asks = [{ id: A.AUTO_DOTS }];
  assert.deepEqual([A.autoDots(asks, auto), A.autoDots([], auto), A.autoDots(asks, { ...auto, cell: 3 }), A.autoDots(asks, { ...auto, cell: 5 }), A.autoDots(asks, { ...auto, detail: 'medium' }), A.autoDots(asks, { ...auto, detail: 'low' }), A.autoDots(asks, { ...auto, detail: 'high', cell: 3 }), A.autoDots(asks, null)], [1, 0, 0, 0, 0, 0, 0, 0], 'a DOT SIZE or a DETAIL picked is kept');
  assert.equal(A.autoDots(asks, { ...auto, detail: 'high' }), 1, 'but for HIGH: its dots may go one size larger too (Luke, 2 January 2027)');
  assert.equal(L.of('cyclical/def.ts').CYCLICAL_DEF.defaults.cell, A.COMES, 'DOT SIZE as it comes');
}

/* ---- 7: the real sky, small, its frames as long as we say. */
const C = L.of('cyclical/cycle.ts'), S = L.of('cyclical/sim.ts'), O = L.of('cyclical/dive.ts'), P = L.of('starfieldplus/sim.ts'), E = L.of('engine.ts');
L.of('starfieldplus/grand.ts').CARE.on = false;
const palette = Object.fromEntries(E.DYES.map((name, n) => [name, E.pixel((n * 97 + 20) % 256, (n * 57 + 140) % 256, (n * 151 + 60) % 256)]));
const [W, H] = [160, 90];
function sky(detail, on = true, clock9) {
  let seed = 7;
  Math.random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  S.resetAuto(); A.resetNear(O.NEAR_WATCH); S.AUTO.on = on;
  let clock = 10_000; let cost = 4;
  S.CYCLICAL_CLOCK.now = () => C.CYCLE_EPOCH + 24 * 3_600_000 + 0.4 * 3_600_000;
  S.CYCLICAL_CLOCK.perf = () => clock;
  const v = L.of('knobs.ts').parseValues(L.of('cyclical/def.ts').CYCLICAL_DEF, { detail });
  const env = { w: W, h: H, pointer: null, solids: [], random: Math.random, ground: 0 };
  const st = O.omegaEngine.init(env, v); const px = new Uint32Array(W * H);
  const p = { st, px, v, env, cost: (ms) => { cost = ms; },
    // (The clock goes on between a frame's first step and its picture's end, by reading it as the picture is asked for.)
    frame: () => { O.omegaEngine.step(st, v, env); clock += cost; O.omegaEngine.render(st, v, px, palette, env); clock += Math.max(0.1, 17 - cost); } };
  p.frame();
  const m = st.cosmos.cycle.matter;
  let dot = -1; for (let i = Math.floor(m.n / 5); i < m.n && dot < 0; i += 1) if (st.cosmos.rails.matterIn[i] !== 1) dot = i;
  S.centreOnDot(st.cosmos, dot, S.ZOOM.most);
  O.omegaEngine.action(st, 'wheel-in', v, env);
  for (let k = 0; k < 300 && st.rung !== 'galaxy'; k += 1) p.frame();
  assert.equal(st.rung, 'galaxy');
  P.goTo(st.galaxy, pick(st.galaxy), O.galaxyValues(st, v));
  for (let k = 0; k < 900 && O.nearPlace(st) !== 'star'; k += 1) p.frame();
  assert.equal(O.nearPlace(st), 'star', 'at a star');
  if (clock9 !== undefined) { st.cosmos.root.sandbox = { ...st.cosmos.root.sandbox, on: true, clock: { ...L.of('cyclical/sandbox.ts').SHARED, own: true, anchorReal: S.CYCLICAL_CLOCK.now(), anchorSim: S.CYCLICAL_CLOCK.now(), ...clock9 } }; }
  return p;
}
// (What a picture is drawn at: read as it is drawn, since the ground's own watch writes there after it.)
const SK = L.of('starfieldplus/skydial.ts'); const drawnAt = new Set(); { const was = SK.shedOf; SK.shedOf = (level) => { drawnAt.add(level); return was(level); }; }
const said = (p) => O.omegaEngine.meters(p.st, p.v, p.env).some((r) => r.id === A.AUTO_DOTS);
{
  const p = sky('auto'); p.cost(30);
  drawnAt.clear();
  for (let n = 0; n < 700; n += 1) p.frame();
  assert.deepEqual([...drawnAt], A.STEPS.map((s) => s.level).filter((l, n, all) => all.indexOf(l) === n), 'the sky itself is told each step');
  assert.equal(p.st.galaxy.gov.night, A.STEPS[LAST].night, 'and the night sky');
  assert.equal(said(p), true, 'and the page the dots');
  // WHOLE (W) from here: on the chart the dots are the web's own, and back at the star its own again.
  { const V = L.of('cyclical/survey.ts').surveyEngine; const asks = () => V.meters(p.st, p.v, p.env).some((r) => r.id === A.AUTO_DOTS); const go = (n) => { for (let k = 0; k < n; k += 1) { V.step(p.st, p.v, p.env); V.render(p.st, p.v, p.px, palette, p.env); } };
    assert.equal(asks(), true); V.action(p.st, 'survey', p.v, p.env); go(1); assert.equal(asks(), true, 'on the way out: as it was'); go(400); assert.equal(asks(), true, 'the whole universe in the same dots');
    V.action(p.st, 'survey', p.v, p.env); go(2); assert.equal(asks(), true, 'on the way back too'); go(400); assert.equal(p.st.rung, 'galaxy'); assert.equal(asks(), true, 'and back at the star'); }
  // The ground's own step (D17) comes after all of these, and only then.
  assert.deepEqual([A.shedNear(O.NEAR_WATCH, 2).ground, A.shedNear(A.newNear(), 2).ground], [2, 0], 'the ground gives way last');
  // The dots bigger: what is followed stays where it is on the screen.
  const c = { ...p.st.galaxy.camera }; Object.assign(p.env, { w: 128, h: 72 }); p.px = new Uint32Array(128 * 72);
  O.omegaEngine.step(p.st, p.v, p.env); const d = p.st.galaxy.camera;
  assert.ok(Math.acos(Math.min(1, c.fx * d.fx + c.fy * d.fy + c.fz * d.fz)) * 57.3 < 0.5, 'the view does not swing as the dots change');
  assert.equal(S.AUTO.level, 0, "the web's own DETAIL knows nothing of it");
}
const mayHigh = A.ON_HIGH.on;
{
  A.ON_HIGH.on = true; const p = sky('high'); p.cost(30); drawnAt.clear();
  for (let n = 0; n < 700; n += 1) p.frame();
  assert.deepEqual([[...drawnAt], p.st.galaxy.gov.night ?? 1, said(p), A.stepOf(O.NEAR_WATCH)], [[0], 1, true, 0], 'DETAIL HIGH, where the dots may grow: they do, and nothing else goes');
  A.ON_HIGH.on = false;
}
{
  const p = sky('high'); p.cost(30); drawnAt.clear();
  for (let n = 0; n < 700; n += 1) p.frame();
  assert.deepEqual([[...drawnAt], p.st.galaxy.gov.night ?? 1, said(p)], [[0], 1, false], "DETAIL HIGH picked: none of AUTO's steps");
}
A.ON_HIGH.on = mayHigh;
{ // 7b
  const p = sky('auto'); p.cost(30); for (let n = 0; n < 700; n += 1) p.frame();
  assert.ok(p.st.galaxy.gov.level > 0 && p.st.galaxy.gov.night < 1, "AUTO's steps are on");
  // (The page's dots: what it asks each time, `CanvasBackdrop.tsx` cellNow, of the readings it last had and of the settings. Its readings come twice a second, so both must say 4.)
  const asks = () => O.omegaEngine.meters(p.st, p.v, p.env); const old = asks();
  assert.equal(A.autoDots(old, p.v), 1, 'AUTO has the dots at 5');
  Object.assign(p.v, { detail: 'high' }); p.frame();
  assert.deepEqual([p.st.galaxy.gov.level, p.st.galaxy.gov.ground, p.st.galaxy.gov.night ?? 1], [0, 0, 1], 'HIGH picked: what AUTO let go is back');
  assert.deepEqual([A.autoDots(old, p.v), said(p), A.autoDots(asks(), p.v)], [1, true, 1], 'and the dots, once grown, stay: HIGH may have them too');
  Object.assign(p.v, { detail: 'medium' }); p.frame(); assert.deepEqual([A.autoDots(old, p.v), said(p), O.NEAR_WATCH.dot, A.stepOf(O.NEAR_WATCH)], [0, false, false, 0], 'MEDIUM picked: the dots are 4 again at once, before the readings say so and after');
  p.frame(); Object.assign(p.v, { detail: 'auto' }); p.frame(); assert.deepEqual([said(p), O.NEAR_WATCH.dot, A.stepOf(O.NEAR_WATCH)], [false, false, 0], 'AUTO picked again: nothing it had learnt is left');
  process.env.NIGHT_SKY_TREE = TREE;
  const N = require('./NIGHT-SKY/pictures.cjs'); const g = N.into(); const M = (f) => N.L.of(f);
  // (SUNS LIVE AND DIE, 2026-12-23: a world whose sun is not born yet, or is out, has no ground to stand on; so the nearest whose sun shines.)
  const sun = (k) => M('starfieldplus/sun-now.ts').sunHere(g.sky, k)?.state ?? 'shining';
  const flat = (s) => Math.abs(N.flat(s) / g.sky.portrait.radius - 0.45) + Math.abs(s.y) / 2000;
  const at = N.best(g.sky, (s, k) => (N.worldOf(s) < 0 || sun(k) !== 'shining' ? -Infinity : -flat(s)));
  assert.equal(sun(at), 'shining', 'a world whose sun shines');
  N.ground(g, at, 0.5);
  const CARE = M('starfieldplus/grand.ts').CARE, globe = M('starfieldplus/terrain/globe.ts');
  let t = 0; let drawMs = 4; let wide = false; CARE.now = () => t; { const was = globe.terrainDraw; globe.terrainDraw = (...a) => { t += drawMs; const out = was(...a); wide = out.near; return out; }; }
  M('cyclical/sim.ts').AUTO.on = true; g.v.detail = 'high';
  const run = (n) => { for (let k = 0; k < n; k += 1) { g.skip(1); g.draw(); } return [g.sky.gov.level, g.sky.gov.ground]; };
  assert.deepEqual([run(30), wide], [[0, 0], true], 'low over the real ground, a quick machine: whole');
  drawMs = 40; const down = run(170);
  assert.deepEqual(down, [M('starfieldplus/skydial.ts').GOVERN.most, 2], 'DETAIL HIGH, a slow machine: the ground steps down to its last step and the sky sheds, as ever');
  drawMs = 4; assert.deepEqual(run(1400), [0, 0], 'and all of it comes back when it is quick again');
}
{
  const run = (on) => { const p = sky('auto', on); const out = []; for (let n = 0; n < 400; n += 1) { p.frame(); if (n % 40 === 0) out.push(p.px.slice()); } return out; };
  const [a, b] = [run(true), run(false)];
  a.forEach((px, n) => assert.deepEqual(px, b[n], `a quick machine's picture ${n} is AUTO switched off's`));
  assert.ok(a[0].some((c) => c !== 0) && a[1].some((c, i) => c !== a[0][i]), 'pictures, and moving');
}
{ // 9: the real sky, slow
  const B = L.of('cyclical/sandbox.ts');
  for (const [name, clock9, moves] of [['paused', { paused: true }, false], ['paused, a day a second', { paused: true, pace: B.DAY_S }, false], ['at REAL TIME', { pace: B.REAL_PACE }, false], ['at a minute a second', { pace: B.MINUTE_S }, true]]) {
    const p = sky('auto', true, clock9); p.cost(30); drawnAt.clear();
    for (let n = 0; n < 500; n += 1) p.frame();
    assert.equal(A.stepOf(O.NEAR_WATCH) > 0, moves, `SANDBOX ${name}: ${moves ? 'watched as ever' : 'nothing steps'}`);
    if (!moves) assert.deepEqual([[...drawnAt], p.st.galaxy.gov.night, said(p)], [[0], 1, false], `SANDBOX ${name}: the picture is whole`);
  }
}
{ // 8
  const g = P.newStars(W, H); const v = L.of('knobs.ts').parseValues(L.of('starfieldplus/def.ts').STARFIELD_PLUS_DEF, {});
  const K = L.of('starfieldplus/skydial.ts'); const env = { w: W, h: H, pointer: null, solids: [], random: Math.random };
  P.renderStars(g, v, new Uint32Array(W * H), palette, env);
  assert.ok(g.gov.took > 0, 'STARFIELDPLUS is watched as it was');
  assert.equal(K.newGovernor().night, undefined);
}
console.log('check-omega-auto-near: OK');
