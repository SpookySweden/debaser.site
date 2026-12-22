/**
 * ONE LIFE's pictures: one spiral at three ages, at each age twice: somebody who came young at HIGH and stayed, and somebody who has just
 * come at LOW, looking from the same place at the same moment; and how many cells differ. `node Temp/red-glow/one-life.cjs [out dir] [cycle]`
 */
const fs = require('node:fs');
const path = require('node:path');
const sharp = require('sharp');
const { load } = require('./kit.cjs');
const [dir = 'Temp/shots', cycleN = '420'] = process.argv.slice(2);
const K = load(undefined, 'one-life-pictures');
const { S, C, D, R, P, palette, ground } = K;
const N = Number(cycleN);
const { OMEGA_DEFAULT } = require(path.join(K.OUT, 'cyclical', 'looks.js'));
const { goTo } = require(path.join(K.OUT, 'starfieldplus', 'sim.js'));
const valuesAt = (detail) => ({ ...OMEGA_DEFAULT, minutes: 60, detail, cell: 4, pointer: 'ignore', twinkle: 0, moments: 0, crowd: 0, time: 0 });
const [w, h] = [600, 323];
const env = { w, h, pointer: null, solids: [], random: () => 0.5, ground, still: false };
let now = 0;
S.CYCLICAL_CLOCK.now = () => now;
const moment = (m) => C.CYCLE_EPOCH + (N + m / 60) * 3_600_000;
const patchOf = (cycle, i) => P.patchIndexOf(cycle.matter.qx[i], cycle.matter.qy[i]);
const high = R.makeCycle(0, N, { detail: 'high' });
const low = R.makeCycle(0, N, { detail: 'low' });
const dots = new Map();
for (let i = 0; i < low.matter.n; i += 1) dots.set(patchOf(low, i), i);
const places = P.placesOf(high);
let p = 0;
while (!(dots.has(p) && places.kind[p] === 1 && places.home[p] === 0 && high.ignite[p] < 17.5 / 60 && high.swallow[p] > 43 / 60)) p += 1;
const [lit, tau, taken] = [high.ignite[p] * 60, high.tau[p] * 60, high.swallow[p] * 60];
console.log(`patch ${p}: lit at minute ${lit.toFixed(1)}, burn time ${tau.toFixed(1)}, taken at ${taken.toFixed(1)}`);
const comes = (detail, m) => {
  now = moment(m);
  const values = valuesAt(detail);
  const state = D.omegaEngine.init(env, values);
  D.omegaEngine.step(state, values, env);
  D.dive(state, detail === 'low' ? dots.get(p) : p, values, env);
  for (let k = 0; k < 400 && state.rung !== 'galaxy'; k += 1) D.omegaEngine.step(state, values, env);
  return { state, values };
};
/** The picture from one place for both: the same sun faced, the same turn, tilt and distance, the same clocks. */
const seen = ({ state, values }) => {
  const g = state.galaxy;
  goTo(g, 3, D.galaxyValues(state, values));
  Object.assign(g, { t: 5000, simT: 5000, clock: 5000 });
  for (let k = 0; k < 2 * D.PHASE_EVERY; k += 1) {
    Object.assign(g.visit, { arrive: 1, yaw: 0.6, pitch: -0.75, zoom: 60, shown: 60 });
    D.omegaEngine.step(state, values, env);
  }
  // (Pictures enough for all that eases a picture at a time, the far stars above all, to be where it goes.)
  const px = new Uint32Array(w * h);
  for (let k = 0; k < 150; k += 1) {
    px.fill(0);
    D.omegaEngine.render(state, values, px, palette, env);
  }
  return px;
};
(async () => {
  fs.mkdirSync(dir, { recursive: true });
  const stayer = comes('high', lit + 0.6);
  for (const [name, m] of [['1-young', lit + 1], ['2-gold', lit + tau * 1.6], ['3-red', Math.min(taken - 1, lit + tau * 5)]]) {
    now = moment(m);
    const [a, b] = [seen(stayer), seen(comes('low', m))];
    let differ = 0;
    const out = Buffer.alloc(w * (2 * h + 6) * 3, 90);
    for (let i = 0; i < a.length; i += 1) {
      if (a[i] !== b[i]) differ += 1;
      for (const [px, at] of [[a, i], [b, i + (h + 6) * w]]) { const c = px[i] === 0 ? ground : px[i]; out[at * 3] = c & 255; out[at * 3 + 1] = (c >>> 8) & 255; out[at * 3 + 2] = (c >>> 16) & 255; }
    }
    const place = stayer.state.phase.place;
    console.log(`${name}: minute ${m.toFixed(1)}, ${place.stage}, age ${stayer.state.galaxy.age.toFixed(3)}: ${differ} of ${a.length} cells differ between the one who stayed at HIGH and the one who just came at LOW`);
    await sharp(out, { raw: { width: w, height: 2 * h + 6, channels: 3 } }).resize(w * 2, (2 * h + 6) * 2, { kernel: 'nearest' }).png().toFile(path.join(dir, `${name}-stayed-HIGH-above-came-LOW-below.png`));
  }
})();
