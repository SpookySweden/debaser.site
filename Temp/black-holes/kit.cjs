/*
 * BLACK HOLES: the live map drawn by the site's own engine, as a visitor has it (600 x 323, DETAIL HIGH, CYCLE 10, the site's own near-black ground), with the
 * holes as they are today or as ONE BLACK HOLE has them. `page(on, N, M)`: one of them; `go(M, cam)` takes every step and draws the picture at minute M of the hour.
 */
'use strict';
const L = require('../THE-VIEW/load.cjs');
const [w, h] = [600, 323];
const fold = (v, span) => v - Math.floor(v / span) * span;
function page(on, N, start, planted = null) {
  const own = L.engine(planted);
  own.lib('cyclical/one-hole.ts').ONE_HOLE.on = on;
  const ground = own.lib('theme.ts').themeGround('signal', true);
  const env = { w, h, pointer: null, solids: [], random: L.random(7), ground };
  const values = own.values({ minutes: 10 });
  const px = new Uint32Array(w * h);
  own.clock.now = own.moment(N, start / 60, 10);
  const state = own.V.surveyEngine.init(env, values);
  const map = own.lib('cyclical/one-hole-map.ts');
  const go = (M, cam) => {
    if (cam != null) {
      const { root } = state.cosmos;
      root.cam = { x: fold(cam.x, 1), y: fold(cam.y, 0.5), z: cam.z, lift: 0 };
      root.camTo = { ...root.cam };
      root.roamed = true;
    }
    own.clock.now = own.moment(N, M / 60, 10);
    own.V.surveyEngine.step(state, values, env);
    px.fill(0);
    own.V.surveyEngine.render(state, values, px, own.palette, env);
    return px;
  };
  return { own, map, state, px, ground, env, values, go };
}
/** Where a pair of holes stands at `f` (its common middle on the map, never folded), before they are one, and after. */
function pairAt(map, cycle, u, f) {
  const [a, b] = [map.bodyAt(cycle, u.a, f, false, null, true), map.bodyAt(cycle, u.b, f, false, null, true)];
  const m = a.mass + b.mass;
  return { x: (a.x * a.mass + b.x * b.mass) / m, y: (a.y * a.mass + b.y * b.mass) / m, a, b };
}
module.exports = { ...L, w, h, fold, page, pairAt };
