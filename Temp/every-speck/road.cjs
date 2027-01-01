/** THE FILM'S OWN ROAD, for the tools that set two trees beside each other: 720 pictures from 6,000 light-years to the sun's system. `ride(which, root, each, { bare })`: `each(n, T, crowd)` after every picture; `bare`: the crowd once more, alone on black. */
const { stand, W, H } = require('./kit.cjs'), N = 720, EASE = 45, FROM = 6000;
function way(n, to) { const run = N - 1 - EASE, at = n < EASE ? (n * n) / (2 * EASE) : n < N - 1 - EASE ? n - EASE / 2 : run - (N - 1 - n) ** 2 / (2 * EASE); return FROM * (to / FROM) ** (at / run); }
function ride(which, root, each, { bare = false, times = false, on = true } = {}) {
  const T = stand(which, { on, root, times }), to = T.far(), alone = bare ? new Uint32Array(W * H) : null; let args = null;
  if (bare) { const draw = T.A.drawCrowd; T.crowd = draw; T.A.drawCrowd = (...a) => { args = a; draw(...a); }; }
  T.off(FROM, 150); T.first = Math.max(0, ...T.took); T.took.length = 0; globalThis.__crowd.length = 0;
  for (let n = 0; n < N; n += 1) { T.hold(way(n, to)); T.step(); args = null; const was = globalThis.__ms(); T.draw(); T.ms = globalThis.__ms() - was; if (bare) { alone.fill(0); if (args !== null) { const a = [...args]; a[1] = alone; T.crowd(...a); } } each(n, T, alone); }
}
module.exports = { ride, way, N, FROM, W, H };
