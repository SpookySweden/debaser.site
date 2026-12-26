/** THE NEAR WAYS' kit: the real engine, in the galaxy, beside the sun and at the hour of one of the three casts (`Temp/NEAR-WAYS/cast/`: young, middle, old). `stand(which, { near, plant, w, h })`. */
const fs = require('node:fs'), path = require('node:path');
const { load } = require('../SPARKLE/kit.cjs');
const MINUTE = { young: 21, middle: 28, old: 42 }, CYCLE = 420, MINUTES = 60;
/**
 * THE TOLD CLOCK: the page's `performance.now` goes on by 16.7 ms a step, and a thousandth of one a glance (so whoever works "until so late" ends). By the real one a cloud came up in 1.9 s however many pictures were made in them, so on a
 * quick machine the claims looked at half a cloud, and on a busy one at another half (claim 9: red once in fifteen runs). What TIMES pictures says `told: false`. One clock for every engine of a process.
 */
const TOLD = { t: 1e6, now: () => (TOLD.t += 0.001) }, REAL = performance.now.bind(performance), STEP = 1000 / 60;
function stand(which, { told = true, near = true, worlds = process.env.WORLDS === '1', plant = null, w = 384, h = 216, detail = 'high', root, fixed = false, same = true } = {}) {
  // (Some of the engine's work goes by how long a picture took, so no two runs are the same: `fixed`, that clock from its start, and every other and every chance goes by how often it is asked.)
  performance.now = told ? TOLD.now : REAL;
  if (fixed) { let t = 1e6, r = 1; TOLD.t = 1e6; performance.now = TOLD.now; process.hrtime.bigint = () => BigInt(Math.round((t += 0.001) * 1e6)); Date.now = () => Math.round(t); Math.random = () => ((r = (Math.imul(r, 1664525) + 1013904223) >>> 0) / 4294967296); }
  const K = load(root, 'now', plant), { S, C, D, E } = K;
  // (A tree of before the near ways has no switch.)
  let N = null; try { N = K.at('starfieldplus/near-ways').NEAR_WAYS; N.on = near; } catch (e) { if (near) throw e; }
  // (`same` false: without SAME FOR ALL, as every picture was before it.)
  if (!same) { try { K.at('starfieldplus/same-for-all').SAME_FOR_ALL.on = false; } catch { /* (a tree of before it has none) */ } if (S.RESTS !== undefined) S.RESTS.on = false; }
  // (And TRUE WORLDS over them: `worlds`.)
  let W = null; try { W = K.at('starfieldplus/true-worlds').TRUE_WORLDS; W.on = worlds; } catch (e) { if (worlds) throw e; }
  const St = K.at('starfieldplus/sim'), Wh = K.at('starfieldplus/whereabouts'), Fr = K.at('starfieldplus/framing'), L = K.at('starfieldplus/draw-lists');
  const who = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'NEAR-WAYS', 'cast', `${which}.json`), 'utf8'));
  globalThis.__debaserDriveSeen = {};
  let now = C.CYCLE_EPOCH + (CYCLE + MINUTE[which] / 60) * MINUTES * 60_000, seed = 7;
  S.CYCLICAL_CLOCK.now = () => now;
  const values = { ...K.at('cyclical/looks').OMEGA_DEFAULT, minutes: MINUTES, detail, cell: 4 };
  const env = { w, h, pointer: null, solids: [], random: () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296), ground: E.pixel(0, 0, 0), still: false };
  // The clouds' helper in this same thread, answering between two pictures.
  const HL = K.at('starfieldplus/nebula/helper'), said = [], heard = []; let it = null, hand = null;
  HL.nebulaThread.start = () => { hand = HL.makeHelper((m) => heard.push(m), told ? TOLD.now : () => Number(process.hrtime.bigint()) / 1e6); return (it = { onmessage: null, onerror: null, onmessageerror: null, postMessage: (m) => said.push(structuredClone(m)), terminate: () => { said.length = 0; it = null; } }); };
  const pump = () => { while (said.length > 0) hand.take(said.shift()); while (hand !== null && hand.more()) hand.goOn(); while (heard.length > 0 && it !== null) it.onmessage?.({ data: heard.shift() }); };
  // The band's helper, the same way; its answer comes when a real one would have it done: after `late` pictures (45: a second and a half).
  const late = [];
  if (near) { const BH = K.at('starfieldplus/band-helper'), make = K.at('starfieldplus/band-make').skySteps, field = K.at('cyclical/field').fieldFor; BH.bandThread.start = () => { const it2 = { onmessage: null, onerror: null, terminate: () => { late.length = 0; }, postMessage: (m) => { late.length = 0; late.push({ left: 45, done: () => { const { of } = m, work = make(field(of.kind, of.seed, of.radius, of.stage), of.radius, of.x, of.y, of.z, of.age); let step = work.next(); while (step.done !== true) step = work.next(); it2.onmessage?.({ data: { id: m.id, sky: step.value } }); } }); } }; return it2; }; }
  const answer = () => { for (const one of late.slice()) if ((one.left -= 1) <= 0) { late.splice(late.indexOf(one), 1); one.done(); } };
  // (`first`, one more of what it is told: the engine as it is loaded, before there is a galaxy in it.)
  arguments[1]?.first?.(K);
  const pixels = new Uint32Array(w * h);
  const state = D.omegaEngine.init(env, values);
  D.omegaEngine.step(state, values, env);
  D.dive(state, who.dot, values, env);
  for (let k = 0; k < 2000 && state.rung !== 'galaxy'; k += 1) { TOLD.t += STEP; D.omegaEngine.step(state, values, env); }
  if (state.rung !== 'galaxy') throw new Error('never in the galaxy');
  const g = state.galaxy, gv = () => D.galaxyValues(state, values);
  const T = {
    K, N, W, St, Wh, Fr, D, g, gv, who, env, pixels, state, values, w, h,
    draw() { pixels.fill(0); D.omegaEngine.render(state, values, pixels, K.palette, env); pump(); answer(); },
    /** `n` steps of a sixtieth, a picture at every `each`th; `see` after each step. */
    go(n, each = 2, see = null) { for (let k = 0; k < n; k += 1) { now += STEP; TOLD.t += STEP; D.omegaEngine.step(state, values, env); if (k % each === each - 1 || k === n - 1) T.draw(); if (see !== null) see(k); } },
    act: (name) => D.omegaEngine.action(state, name, values, env),
    /** Where a body of a sun's is on the last picture. */
    spot(sun, planet) { const s = L.scratch; for (let k = 0; k < L.drawnLast.is; k += 1) if (s.system[k] === sun && ((planet < 0 && s.kind[k] === 0) || (planet >= 0 && s.kind[k] === 1 && (s.which[k] - 1) % 16 === planet))) return { x: s.sx[k], y: s.sy[k], r: s.rad[k], depth: s.depth[k] }; return null; },
    point(p) { env.pointer = p === null ? null : { x: Math.max(2, Math.min(w - 3, p.x)), y: Math.max(2, Math.min(h - 3, p.y)), down: false }; },
    /** The camera from a world, and from its sun: how far. */
    away(sun, planet) { const v = { ...g.visit, system: sun, planet, ox: 0, oy: 0, oz: 0, way: {} }; delete v.spot; delete v.heart; const p = Wh.visitTarget(g, v, { x: 0, y: 0, z: 0 }), c = g.camera; return { d: Math.hypot(c.x - p.x, c.y - p.y, c.z - p.z), v: [c.x - p.x, c.y - p.y, c.z - p.z], f: [c.fx, c.fy, c.fz] }; },
    /** At a sun, its whole system before one, at rest. */
    atSun(sun, zoom = 1) { St.goTo(g, sun, gv()); for (let q = 0; q < 700 && g.visit.arrive < 1; q += 60) T.go(60, 60); Object.assign(g.visit, { zoom, shown: zoom }); T.go(20, 4); },
  };
  return T;
}
module.exports = { stand };
