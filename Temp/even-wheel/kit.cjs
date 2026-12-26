/*
 * EVEN WHEEL (docs/lanes/even-wheel/BRIEF.md): OMEGA in pure Node, rolled as a hand rolls, the eye's depth read at every picture. Shared by the scripts beside it.
 *   HANDS                      when a hand rolls, in seconds from its first roll
 *   place(root, stage, how)    an engine brought to a stage and at rest there
 *   ride(me, times, act, o)    the rolls made at their own moments, a picture every 1/60 s: [{ t, u, pace, end, stage }]
 * How deep one is, `u`: the logarithm of how near one is to what one goes to, in steps of 1.25 (one of today's rolls on the web), so that all stages compare. It is read before and after each STEP of the engine:
 * what a roll itself does to the numbers (another star followed, the zoom read from another height) moves no picture and is not counted.
 */
const path = require('node:path');
const { side } = require('../no-hitch/kit.cjs');
const ROOT = path.join(__dirname, '..', '..');
const ONE = Math.log(1.25);

const even = (n, a) => Array.from({ length: n }, (_, k) => k / a);
const UNEVEN = [0, 0.31, 0.92, 1.16, 1.81, 2.24, 2.44, 3.12, 3.49, 4.02]; // (0.2 to 0.68 s apart)
/** A touchpad: strokes of two fingers, each some twenty small pushes that swell and run out, through the page's own roller (`wheel.ts`). */
function pad(me) {
  const roll = me.L('wheel.ts').makeRoller(), out = [];
  for (let s = 0; s < 4; s += 1) for (let k = 0; k < 24; k += 1) {
    const t = s * 0.9 + k / 60, by = 34 * Math.sin((Math.PI * (k + 1)) / 25) ** 1.5;
    for (let n = Math.abs(roll(by, 0, t * 1000)); n > 0; n -= 1) out.push(t);
  }
  return out.map((t) => t - out[0]);
}
const HANDS = { one: () => [0], two: () => even(10, 2), four: () => even(10, 4), uneven: () => UNEVEN, pad };

/** What it is that comes nearer now, and how near: one number a stage. */
function read(me) {
  const s = me.state, g = s.galaxy, v = g?.visit ?? null;
  if (s.rung === 'galaxy' && v?.terrain) return { stage: 'ground', u: -v.terrain.c.lh / ONE, end: -v.terrain.c.lhAim / ONE };
  if (s.rung === 'galaxy' && v !== null) return { stage: v.planet >= 0 ? 'world' : 'suns', u: -Math.log(v.shown) / ONE, end: -Math.log(v.zoom) / ONE, flies: v.arrive < 1 };
  const { cam, camTo } = me.cosmos.root;
  return { stage: 'web', u: Math.log(cam.z) / ONE, end: Math.log(camTo.z) / ONE };
}

function ride(me, times, act, { rest = 1.2, each = () => {} } = {}) {
  const out = [], n = Math.ceil((times[times.length - 1] + rest) * 60);
  let done = 0;
  for (let k = 0; k < n; k += 1) {
    while (done < times.length && times[done] <= k / 60 + 1e-6) { me.act(act); done += 1; }
    const a = read(me);
    me.picture();
    const b = read(me);
    // (Handed from one stage to the next in this picture: the two numbers are not of one kind.)
    out.push({ t: (k + 1) / 60, u: b.u, end: b.end, stage: b.stage, flies: b.flies === true, pace: a.stage === b.stage ? (b.u - a.u) * 60 : null });
    each(k, b);
  }
  return out;
}

/** THE WALK: over the ground by the arrow, as many of one's own heights a second. */
function walk(me, times, act) {
  const out = [], n = Math.ceil((times[times.length - 1] + 1.2) * 60);
  let done = 0, was = null;
  for (let k = 0; k < n; k += 1) {
    while (done < times.length && times[done] <= k / 60 + 1e-6) { me.act(act); done += 1; }
    const c = me.state.galaxy.visit.terrain.c; was ??= [...c.g]; const a = [...c.g];
    me.picture();
    const far = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) / Math.exp(c.lh);
    out.push({ t: (k + 1) / 60, u: far(c.g, was), end: far(c.gAim, was), stage: 'walk', pace: far(c.g, a) * 60 });
  }
  return out;
}

/**
 * As the page has it (`CanvasBackdrop.tsx` `tick`): `fps` pictures a second, the steps it owes in each, the rolls between them at their own moments, the page's time told. `slow`: { k, by }: picture k comes so many seconds late.
 * What is drawn: [{ t, u, end, stage }]. `t` goes on from one call to the next, as a page's clock does.
 */
function page(me, fps, rolls, { rest = 1.2, slow = null, from = null } = {}) {
  const W = me.L('even-wheel.ts'), { surveyEngine: engine } = me.L('cyclical/survey.ts'), out = [], step = 1 / 60;
  const start = from ?? me.at ?? 1, most = rolls[rolls.length - 1][0] + rest;
  let owed = me.owed ?? 0, last = me.last ?? start - 1 / fps, done = 0, shift = 0;
  for (let k = 0; ; k += 1) {
    if (slow !== null && k === slow.k) shift = slow.by;
    const time = start + k / fps + shift;
    while (done < rolls.length && start + rolls[done][0] <= time) { W.rollMoment((start + rolls[done][0]) * 1000); me.act(rolls[done][1]); done += 1; }
    owed += Math.min(0.25, time - last); last = time;
    if (owed + 1e-9 >= step) {
      const steps = Math.min(3, Math.floor(owed / step + 1e-9)); owed = Math.max(0, Math.min(step, owed - steps * step));
      W.wheelTime(time * 1000);
      for (let n = 0; n < steps; n += 1) { me.now += 1000 / 60; engine.step(me.state, me.v, me.env); }
      engine.render(me.state, me.v, me.px, me.palette, me.env);
      out.push({ t: time - start, ...read(me) });
    }
    if (time - start > most && done === rolls.length) { Object.assign(me, { at: time + 1 / fps, last, owed }); return out; }
  }
}
const rest = (me, n = 90) => { for (let k = 0; k < n; k += 1) me.picture(); };
/** Rolled in at a hand's pace till `until`. */
function go(me, until, most = 3000, every = 12) {
  for (let k = 0; k < most; k += 1) { if (until()) return; if (k % every === 0) me.act('wheel-in'); me.picture(); }
  throw new Error('never came there');
}
/** `web`: from the whole map, in. `door`: three rolls before the web is as near as it goes. `suns`: within a galaxy. `world`: a world of the sun one is at, flown to by a click. `low`: some rolls over its ground. `ground`: under the terrain's camera. */
function place(root, stage, { ways = false, journey = false, plants = [], w: wide = 256, h: high = 144, before = () => {} } = {}) {
  let tick = 0; performance.now = () => (tick += 0.01);
  const me = side(root, { before: (L) => { L('starfieldplus/near-ways.ts').NEAR_WAYS.on = ways; if (journey) L('journey-key.ts').openAll(); before(L); }, plants, w: wide, h: high });
  for (let k = 0; k < 5; k += 1) me.picture();
  const c = me.cosmos, { w, h } = me.env;
  // (The galaxy nearest the middle, so that every ride goes to the same one.)
  let dot = -1, best = Infinity;
  for (let i = 0; i < c.cycle.matter.n; i += 1) { if (c.rails.matterIn[i] === 1) continue; const at = me.S.dotAt(c, i, me.env), off = Math.hypot(at.x - w / 2, at.y - h / 2); if (off < best) [dot, best] = [i, off]; }
  const at = (z) => { const cam = me.S.camForDot(c, dot, z, w / 2, h / 2, me.env); c.root.cam = { ...cam }; c.root.camTo = { ...cam }; };
  me.point(w / 2, h / 2);
  if (stage === 'web') { at(1.3); rest(me, 60); return me; }
  at(48 * 0.8 ** 3); rest(me, 60);
  if (stage === 'door') return me;
  go(me, () => me.state.rung === 'galaxy');
  go(me, () => me.state.galaxy.visit.shown < me.state.galaxy.visit.zoom * 1.3 && me.state.galaxy.visit.shown < 3000);
  rest(me);
  if (stage === 'suns') return me;
  // THE NEAR WAYS' own way: on by the wheel till a world of the sun ahead stands clear of it, and the pointer put on that. No flight.
  if (stage === 'way') {
    const g = me.state.galaxy, clear = () => { const k = g.visit.system; let far = -1, gap = 16; for (let q = 0; q < g.pickX.length; q += 1) { const d = Math.hypot(g.pickX[q] - g.lastX[k], g.pickY[q] - g.lastY[k]); if (d > gap && g.pickX[q] > 8 && g.pickX[q] < w - 8 && g.pickY[q] > 8 && g.pickY[q] < h - 8) [far, gap] = [q, d]; } return far; };
    go(me, () => g.visit.planet < 0 && clear() >= 0, 3000, 14);
    rest(me);
    const q = clear();
    if (q < 0) throw new Error('no world clear of its sun');
    me.point(g.pickX[q], g.pickY[q]);
    return me;
  }
  const F = me.L('starfieldplus/flights.ts'), T = me.L('starfieldplus/step-ground.ts'), g = me.state.galaxy, gv = me.O.galaxyValues(me.state, me.v);
  // (A world the terrain draws, or the way ends at clouds.)
  let k = -1, p = -1;
  for (let n = 0; n < g.systems.length && k < 0; n += 1) g.systems[n].planets.forEach((_, q) => { if (k >= 0) return; F.goTo(g, n, gv, q); g.visit.arrive = 1; if (T.terrainCanFollow(g, g.visit)) [k, p] = [n, q]; });
  if (k < 0) throw new Error('no world with ground');
  // Close over a gas world's clouds.
  if (stage === 'clouds') {
    me.L('starfieldplus/gas/way.ts').GAS_WAY.on = true;
    const { goesIn } = me.L('starfieldplus/gas/live.ts'); k = -1;
    for (let n = 0; n < g.systems.length && k < 0; n += 1) g.systems[n].planets.forEach((_, q) => { if (k < 0 && goesIn(g, n, q)) [k, p] = [n, q]; });
    if (k < 0) throw new Error('no gas world');
    F.goTo(g, k, gv, p); me.point(null);
    for (let n = 0; n < 400 && g.visit.arrive < 1; n += 1) me.picture();
    go(me, () => g.visit.under !== undefined && g.visit.under < 0.03 && g.visit.under > 0, 3000, 30); rest(me);
    return me;
  }
  F.goTo(g, k, gv, p);
  for (let n = 0; n < 400 && g.visit.arrive < 1; n += 1) me.picture();
  rest(me);
  if (stage === 'world') return me;
  // (Some four rolls over where the ground's camera takes over.)
  if (stage === 'low') { me.point(null); rest(me); const R = me.L('starfieldplus/framing.ts'); go(me, () => R.visitDistance(g, g.visit, gv, g.aim.r, g.visit.zoom) < 2.4 * 1.25 ** 4 * R.radiusOf(g, g.visit, gv), 3000, 30); rest(me); return me; }
  go(me, () => (g.visit.terrain ?? null) !== null);
  rest(me);
  if (stage === 'floor' || stage === 'walk') { go(me, () => false || g.visit.terrain.c.lhAim <= Math.log(g.visit.terrain.c.floor) + 1e-9, 3000, 6); rest(me, 120); }
  return me;
}

/** Greatest and least pace while the hand is rolling: from its second roll to its last (before that it only sets off). Pictures in which a stage was handed on are left out and counted. */
function pulse(list, times) {
  const from = times[Math.min(1, times.length - 1)], to = times[times.length - 1];
  const on = list.filter((q) => q.t > from + 1e-6 && q.t <= to + 1e-6), P = on.filter((q) => q.pace !== null).map((q) => Math.abs(q.pace));
  if (P.length === 0) return null;
  const mean = P.reduce((a, b) => a + b, 0) / P.length, most = Math.max(...P), least = Math.min(...P);
  return { most, least, mean, handed: on.length - P.length, times: least > 1e-3 ? most / least : Infinity };
}
/** After the last roll: how long until all but a hundredth of a roll is gone. */
function settles(list, times) {
  const last = times[times.length - 1], end = list[list.length - 1].u;
  for (let k = list.length - 1; k >= 0; k -= 1) if (Math.abs(list[k].u - end) > 0.01 || list[k].pace === null) return list[k].t - last;
  return 0;
}
module.exports = { HANDS, ONE, ROOT, go, page, place, pulse, read, rest, ride, settles, walk };
