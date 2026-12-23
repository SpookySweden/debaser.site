/** One real spiral of OMEGA's, gone into and looked at whole or from among its suns, at a minute of its hour: `enter(K, minute)` gives `{ frame() }`, one picture at a time. */
const { ROOT } = require('./kit.cjs');
const N = 2520;
function galaxy(K, nth = 0) {
  const cycle = K.R.makeCycle(0, N, { detail: 'high' }), places = K.P.placesOf(cycle), fit = [];
  for (let i = 0; i < cycle.matter.n; i += 1) if (places.kind[i] === 1 && places.home[i] === 0 && cycle.ignite[i] >= 0.285 && cycle.ignite[i] <= 0.315 && cycle.swallow[i] > 0.78 && cycle.tau[i] < 0.08) fit.push(i); // (One that uses its gas at the common pace, and is let live to a red old age. Since ONE LIFE a spiral's place and its life are read at one spot, and a spiral's burn time is 0.07 up: under 0.053 there is none.)
  if (fit.length === 0) throw new Error(`no such spiral in cycle ${N}`);
  const dot = fit[Math.min(fit.length - 1, nth)];
  return { dot, fit: fit.length, ignite: cycle.ignite[dot] * 60, tau: cycle.tau[dot] * 60, swallow: cycle.swallow[dot] * 60 };
}
/** `view`: 'whole' (from above, all of it) or 'within'. `at`: the minute (of 60) the first picture is of. `w`, `h`: cells. `zoom`: how far out the camera stands, 0 (by the sun followed) to 1 (the web's edge). `cycle`: how long the cycle is, in minutes. */
function enter(K, { dot, at, w, h, view = 'whole', zoom, pitch = -0.95, cycle = 10, set = {}, warm = 30, fps = 30 }) {
  const { S, C, D, palette, ground } = K;
  const { OMEGA_DEFAULT } = K.at('cyclical/looks');
  const St = K.at('starfieldplus/sim');
  const values = { ...OMEGA_DEFAULT, minutes: cycle, detail: 'high', cell: 4, pointer: 'ignore', moments: 0, spin: 0, drift: 0, ...set };
  const begin = C.CYCLE_EPOCH + (N + at / 60) * cycle * 60_000;
  let seed = 7;
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  let now = begin;
  S.CYCLICAL_CLOCK.now = () => now;
  const env = { w, h, pointer: null, solids: [], random, ground, still: false };
  const pixels = new Uint32Array(w * h);
  const state = D.omegaEngine.init(env, values);
  const go = (k, ms = 0) => { for (let j = 0; j < k; j += 1) { now += ms; D.omegaEngine.step(state, values, env); } };
  go(1);
  D.dive(state, dot, values, env);
  for (let k = 0; k < 400 && state.rung !== 'galaxy'; k += 1) go(1);
  const g = state.galaxy, R0 = g.portrait.radius, suns = g.systems.slice(0, 90);
  const clear = (s) => Math.min(...g.holesBorn.map((o) => Math.hypot(o.x - s.x, o.y - s.y, o.z - s.z) / Math.max(1, o.r)));
  const score = (s) => Math.abs(Math.hypot(s.x, s.y, s.z) / R0 - 0.55) + Math.max(0, 1 - clear(s) / 60);
  const mid = suns.reduce((b, s, k) => (score(s) < score(suns[b]) ? k : b), 0);
  // (The same sun followed at every age, so the pictures lie on each other.)
  St.goTo(g, mid, D.galaxyValues(state, values));
  go(view === 'within' ? 1200 : 700);
  const { starsOf, sunIn } = K.at('starfieldplus/whereabouts');
  const hold = () => {
    const s = g.systems[g.visit.system];
    const stars = starsOf(g) / sunIn(g); // (`framing.ts` `outOf`, turned round.)
    const near = St.ZOOM_SYSTEM * (St.zoomMost(g, g.visit, D.galaxyValues(state, values)) / stars / St.ZOOM_SYSTEM) ** zoom * stars;
    Object.assign(g.visit, { zoom: near, shown: near, yaw: Math.atan2(-s.x, -s.z), pitch });
  };
  for (let k = 0; k < 60; k += 1) { hold(); go(4); }
  if (g.visit.arrive < 1 || Math.abs(g.outer.p - zoom) > 0.02) throw new Error(`the camera is not there yet: arrived ${g.visit.arrive}, ${g.outer.p} of the way out, not ${zoom}`);
  const draw = () => { pixels.fill(0); D.omegaEngine.render(state, values, pixels, palette, env); };
  for (let k = 0; k < warm; k += 1) { hold(); go(1); draw(); }
  now = begin;
  // (The clock runs from the minute asked for: 60 steps a second, a picture each `60 / fps` of them. What it takes to come up is over before the first.)
  const per = 60 / fps;
  for (let k = 0; k < 100; k += 1) { now = begin - 1667 + (k * 1000) / 60; go(1); }
  now = begin;
  // Where the galaxy's middle is on the picture (the camera holds a sun of it), for `crop`.
  const heart = () => { const o = { sx: 0, sy: 0, depth: 0 }; K.at('starfieldplus/universe').project(St.galaxyCameraOf(g), 0, 0, 0, w, h, o); return [Math.round(o.sx), Math.round(o.sy)]; };
  return { state, g, env, values, heart, frame() { go(per, 1000 / 60); draw(); return pixels; } };
}
/** `pw` x `ph` cells of a `w` wide picture, from (x0, y0). */
const crop = (pixels, w, h, x0, y0, pw, ph) => { const out = new Uint32Array(pw * ph); for (let y = 0; y < ph; y += 1) for (let x = 0; x < pw; x += 1) if (x + x0 >= 0 && x + x0 < w && y + y0 >= 0 && y + y0 < h) out[y * pw + x] = pixels[(y + y0) * w + x + x0]; return out; };
const rgb = (pixels, ground, out, at, stride, w, h, px) => {
  for (let y = 0; y < h * px; y += 1) for (let x = 0; x < w * px; x += 1) {
    const p = pixels[((y / px) | 0) * w + ((x / px) | 0)] || ground, o = at + y * stride + x * 3;
    out[o] = p & 255; out[o + 1] = (p >>> 8) & 255; out[o + 2] = (p >>> 16) & 255;
  }
};
module.exports = { galaxy, enter, crop, rgb, ROOT, N };
