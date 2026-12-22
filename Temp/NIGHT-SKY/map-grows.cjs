/*
 * CYCLICAL OMEGA's map, one hole's or one galaxy's coming: the same patch of the web at several minutes, side by side.
 *   node Temp/NIGHT-SKY/map-grows.cjs <out.png> hole|galaxies <zoom> <minutes from its birth, by commas> [nth]
 * (`NIGHT_SKY_TREE`: another tree's app/lib, for the times.)
 */
const P = require('./pictures.cjs');
const { L, E } = P;
/** OMEGA on its map: `go(minute)` sets the hour, `at(x, y, z)` the view, `draw()` gives the cells. */
function map({ w = 600, h = 322 } = {}) {
  const C = L.of('cyclical/cycle.ts'), S = L.of('cyclical/sim.ts'), O = L.of('cyclical/dive.ts');
  const { CYCLICAL_DEF } = L.of('cyclical/def.ts');
  S.AUTO.on = false;
  const v = L.of('knobs.ts').parseValues(CYCLICAL_DEF, { minutes: 10, detail: 'high', cell: 4 });
  let minute = 20;
  S.CYCLICAL_CLOCK.now = () => C.CYCLE_EPOCH + 24 * 3_600_000 + (minute / 60) * 600_000;
  const env = { w, h, pointer: null, solids: [], random: () => 0.5, ground: P.GROUND, still: true };
  const st = O.omegaEngine.init(env, v);
  const px = new Uint32Array(w * h);
  const step = () => { L.tick(16); O.omegaEngine.step(st, v, env); };
  step();
  return {
    st, w, h, S,
    go(m) { minute = m; step(); step(); },
    at(x, y, z) { for (const cam of [st.cosmos.root.cam, st.cosmos.root.camTo]) Object.assign(cam, { x, y, z }); },
    draw() { O.omegaEngine.render(st, v, px, P.palette, env); return px.slice(); },
  };
}
module.exports = { map };
if (require.main === module) {
  const [out, what, zoom, list, nth = '0'] = process.argv.slice(2);
  const m = map();
  const { cycle, rails } = m.st.cosmos;
  m.go(33);
  const order = cycle.holes.map((q, k) => k).sort((a, b) => rails.holeMass[b] - rails.holeMass[a]);
  const k = order[Number(nth)];
  const born = cycle.holes[k].born * 60;
  console.log('hole', k, 'born at minute', born.toFixed(2), 'mass at 33', rails.holeMass[k].toFixed(2), 'cam', JSON.stringify(m.st.cosmos.root.cam));
  const shots = list.split(',').map((d) => {
    m.go(born + Number(d));
    m.at(rails.holeX[k], rails.holeY[k], Number(zoom));
    m.go(born + Number(d));
    const px = m.draw();
    let black = 0;
    // (An empty cell is 0; a hole's own black is a colour.)
    for (const c of px) if (c === E.pixel(0, 0, 0)) black += 1;
    console.log(d, 'f', rails.f.toFixed(4), 'mass', rails.holeMass[k].toFixed(2), 'black cells', black, 'zoom', m.st.cosmos.root.cam.z);
    return px.map((c) => (c === 0 ? P.GROUND : c));
  });
  P.png(out, shots, 3, 1);
}
