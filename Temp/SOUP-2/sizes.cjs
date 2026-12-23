/* The soup at odd sizes, near and far, resized between pictures, at each DETAIL: it draws, and leaves nothing half made.   node Temp/SOUP-2/sizes.cjs */
'use strict';
const { start } = require('./sky.cjs');
const run = start(true);
for (let k = 0; k < 150; k += 1) run.frame(0.045);
const { e, state, values, env } = run;
let [n, bad] = [0, 0];
for (const [w, h] of [[600, 323], [1, 1], [3, 7], [301, 170], [170, 301], [960, 200], [600, 323]]) for (const z of [1, 3.7, 12]) for (const f of [0.0505, 0.0601, 0.0677, 0.06771, 0.0701, 0.0776, 0.0795, 0.081, 0.0826]) {
  Object.assign(env, { w, h });
  const cam = state.cosmos.root.cam ?? {};
  Object.assign(cam, { z });
  if (state.cosmos.root.camTo) Object.assign(state.cosmos.root.camTo, { z });
  e.clock.now = e.moment(40, f);
  const pixels = new Uint32Array(w * h);
  e.O.omegaEngine.step(state, values, env);
  e.O.omegaEngine.render(state, values, pixels, e.palette, env);
  n += 1;
  // (Before the clearing every cell of it is lit.)
  const dark = pixels.filter((p) => (p & 0xffffff) === 0).length;
  if (f < 0.0775 && dark > 0) { bad += 1; console.log(`FAIL ${w} by ${h}, zoom ${z}, ${f}: ${dark} cells with nothing in them`); }
}
console.log(`${n} pictures drawn, ${bad} with holes in the soup`);
process.exitCode = bad > 0 ? 1 : 0;
