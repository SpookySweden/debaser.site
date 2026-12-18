// M4d scratch: how many times roughAt is read by stage one and by stage two, and what a read costs (after time-run.cjs's compile).
const path = require('node:path');
const OUT = path.join(__dirname, '..', 'chart-hookup-out');
const ST = require(path.join(OUT, 'cyclical', 'structure.js'));
const SK = require(path.join(OUT, 'cyclical', 'skeleton.js'));
const LY = require(path.join(OUT, 'cyclical', 'layout.js'));
const SE = require(path.join(OUT, 'cyclical', 'seats.js'));
const C = require(path.join(OUT, 'cyclical', 'chart.js'));
for (const seed of [1000, 8919, 16838]) {
  const built = ST.finishBuild(ST.buildSteps(seed, { kind: 'spiral', heart: null }));
  const skeleton = SK.skeletonOf('spiral', seed, LY.RADIUS.spiral, LY.heartRadius('spiral', seed));
  const sys = built.systems;
  const places = SE.seatPlaces(skeleton, Math.min(sys.length, LY.COUNTS.spiral));
  let calls = 0;
  const skIn = { seats: skeleton.seats, trunks: skeleton.edges.map(([a, b]) => [a, b]), roughAt: (x, y, z) => ((calls += 1), skeleton.roughAt(x, y, z)) };
  const core = built.structure.chart.core;
  const charted = (list) => Uint8Array.from(list, (s) => (skeleton.roughAt(s.x, s.y, s.z) < 0.5 ? 1 : 0));
  const ownIn = { kind: 'spiral', systems: sys.slice(0, core), holes: built.holes, seats: places, charted: charted(sys.slice(0, core)) };
  const fullIn = { ...ownIn, systems: sys, charted: charted(sys), core };
  C.chartOf(ownIn, skIn); calls = 0; C.chartOf(ownIn, skIn); const own = calls;
  calls = 0; C.chartOf(fullIn, skIn); const full = calls;
  const t0 = performance.now(); for (let i = 0; i < 20000; i += 1) skeleton.roughAt(100 + i, 0, 300 + i); const per = (performance.now() - t0) / 20000;
  console.log(`spiral ${seed}: roughAt reads stage one ${own}, stage two ${full - own}; one read ${(per * 1000).toFixed(2)} us => stage one ${(own * per).toFixed(2)} ms, stage two ${((full - own) * per).toFixed(2)} ms of reading`);
}
