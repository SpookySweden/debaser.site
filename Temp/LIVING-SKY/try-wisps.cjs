// A try, not a check: how many places HOLD a wisp in a gap (gas-poor all across the box), an arm and a cloud, for floor/gain.
const { WISPS, FIELD, LAYOUT } = require('./wisps-load.cjs');
const R = LAYOUT.RADIUS.spiral;
const scenes = [];
for (const seed of [1998, 7, 21, 5, 33, 48]) {
  const arms = LAYOUT.armsOf('spiral', seed);
  const field = FIELD.fieldOf('spiral', seed, R, arms, 'young');
  const o = { stars: 0, gas: 0, dust: 0, young: 0, arm: 0 };
  const near = WISPS.nearGas((x, y, z) => field.at(x, y, z, o).gas);
  for (const rr of [0.35, 0.5, 0.65, 0.8, 0.95]) {
    let best = 9, worst = 9, bp = null, wp = null;
    for (let q = 0; q < 360; q += 1) {
      const a = (q / 360) * Math.PI * 2;
      const x = Math.cos(a) * rr * R, z = Math.sin(a) * rr * R;
      const g = field.at(x, 0, z, o).gas;
      if (Math.abs(g - 0.45) < best) { best = Math.abs(g - 0.45); bp = [x, z]; }
      let wide = 0;
      for (let ox = -600; ox <= 600; ox += 300) for (let oz = -600; oz <= 600; oz += 300) wide = Math.max(wide, near(x + ox, 0, z + oz));
      if (wide < worst) { worst = wide; wp = [x, z]; }
    }
    scenes.push({ seed, rr, field, o, arm: bp, gap: wp, wide: worst });
  }
}
const gather = (s, at, plus) => {
  const w = WISPS.makeWisps(s.seed);
  const camera = { x: at[0], y: 0, z: at[1], yaw: 0, pitch: 0, focal: 300, fx: 0, fy: 0, fz: 1, rx: 1, ry: 0, rz: 0, ux: 0, uy: 1, uz: 0 };
  const gas = WISPS.nearGas((x, y, z) => s.field.at(x, y, z, s.o).gas + plus);
  for (let k = 0; k < 5; k += 1) WISPS.stepWisps(w, { camera, dt: 0.1, width: 400, height: 240, motion: true, gasAt: gas });
  return w.list.map((p, i) => ({ g: gas(p.x, p.y, p.z), rank: w.rank[i] }));
};
const sets = scenes.map((s) => ({ s, gap: gather(s, s.gap, 0), arm: gather(s, s.arm, 0), cloud: gather(s, s.arm, 0.5) }));
const count = (list, floor, gain) => list.filter((p) => Math.min(1, Math.max(0, (p.g - floor) * gain)) > p.rank).length;
console.log('gap scenes wide gas:', scenes.map((s) => s.wide.toFixed(2)).join(' '));
for (const floor of [0.03, 0.06, 0.1, 0.15]) for (const gain of [2, 2.5, 3, 4]) {
  const row = (k, keep) => { const c = sets.filter(keep).map((e) => count(e[k], floor, gain)); c.sort((a, b) => a - b); return `${k} n${c.length} ${c[0]}..${c[c.length - 1]} med ${c[c.length >> 1]}`; };
  console.log(`floor ${floor} gain ${gain}: ${row('gap', (e) => e.s.wide <= 0.15)} | ${row('arm', () => true)} | ${row('cloud', () => true)}`);
}
