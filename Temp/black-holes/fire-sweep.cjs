/* Which step of the fire costs inks or colour: near rings and the whole map, at three moments of the pulse, for several climbs and lifts, with the light going out and without.   node Temp/black-holes/fire-sweep.cjs <part> <parts> */
'use strict';
const L = require('../THE-VIEW/load.cjs'), [part, parts] = process.argv.slice(2).map(Number), [w, h] = [600, 323];
const own = L.engine((file, text) => (file.replace(/\\/g, '/').endsWith('cyclical/one-hole-map.ts') ? text.replace('const OUTWARD = {', 'export const OUTWARD = {') : text));
const B = own.lib('cyclical/one-hole-map.ts'), O = own.lib('cyclical/one-hole.ts'), { FIRE } = own.lib('cyclical/own-fire.ts'), { roomAt, RING } = O;
O.ONE_HOLE.on = true; own.lib('cyclical/map-marks.ts').MAP_MARKS.on = false;
const luma = (p) => 3 * (p & 255) + 6 * ((p >>> 8) & 255) + ((p >>> 16) & 255), colour = (p) => { const v = [p & 255, (p >>> 8) & 255, (p >>> 16) & 255], t = Math.max(...v); return t === 0 ? 0 : (t - Math.min(...v)) / t; };
const WAYS = [['no light going out', 0.67, 0.8, 0], ['first', 0.67, 0.8, 0.75], ['climb less', 0.55, 0.8, 0.75], ['lift more', 0.67, 1, 0.75], ['lift less', 0.67, 0.6, 0.75], ['second', 0.8, 1, 0.75]];
for (const [q, [N, f, zoom]] of [[3950, 0.55, 6], [505, 0.6, 3], [3950, 0.5, 1]].entries()) {
  if (q % parts !== part) continue;
  const from = own.moment(N, f, 10), E = own.V.surveyEngine, epoch = own.C.CYCLE_EPOCH; let pulse = 0;
  for (let slot = Math.floor((from - epoch) / own.S.REALM.slot); pulse <= from + 500; slot += 1) pulse = epoch + own.S.realmStart(slot);
  const env = { w, h, pointer: null, solids: [], random: L.random(7), ground: 0 }, values = own.values({ minutes: 10 }), px = new Uint32Array(w * h);
  own.clock.now = pulse + 67;
  const state = E.init(env, values), { root, rails } = state.cosmos, rest = 1 / own.spreadAt(f); let big = 0; rails.holeMass.forEach((m, k) => { if (m > rails.holeMass[big]) big = k; });
  root.cam = zoom === 1 ? { x: 0.5, y: 0.25, z: rest, lift: 0 } : { x: rails.holeX[big], y: rails.holeY[big], z: rest * zoom, lift: 0 }; root.camTo = { ...root.cam }; root.roamed = true;
  for (const ms of [167, 600, 1500]) {
    for (const back of [66, 50, 33, 17]) { own.clock.now = pulse + ms - back; E.step(state, values, env); E.render(state, values, px.fill(0), own.palette, env); }
    own.clock.now = pulse + ms; E.step(state, values, env);
    const draw = () => { px.fill(0); E.render(state, values, px, own.palette, env); return px.slice(); };
    B.PULSED.on = false; draw(); const plain = draw(); B.PULSED.on = true;
    const where = new Uint8Array(w * h), { shown, ask } = B.LAST;
    for (const one of shown) for (const kx of ask.ws > 0 ? [-1, 0, 1] : [0]) for (const ky of ask.hs > 0 ? [-1, 0, 1] : [0]) for (const d0 of one.discs) { const d = { x: d0.x + kx * ask.ws, y: d0.y + ky * ask.hs }, far = d0.r * roomAt(d0.r) * (RING.ring + RING.uneven); for (let y = Math.max(0, Math.floor(d.y - far)); y <= Math.min(h - 1, d.y + far); y += 1) for (let x = Math.max(0, Math.floor(d.x - far)); x <= Math.min(w - 1, d.x + far); x += 1) if (Math.hypot(x + 0.5 - d.x, y + 0.5 - d.y) <= far) where[y * w + x] = 1; }
    for (const [name, climb, lift, out] of WAYS) {
      Object.assign(FIRE, { climb, lift }); B.OUTWARD.much = out;
      const lit = draw(), before = new Map(), is = new Map(); let [n, a, b, la, lb] = [0, 0, 0, 0, 0];
      for (let k = 0; k < lit.length; k += 1) if (where[k] && lit[k] !== plain[k] && luma(plain[k])) { n += 1; a += colour(plain[k]); b += colour(lit[k]); la += luma(plain[k]); lb += luma(lit[k]); before.set(plain[k], (before.get(plain[k]) ?? 0) + 1); is.set(lit[k], (is.get(lit[k]) ?? 0) + 1); }
      const many = [...is].sort((x, y) => y[1] - x[1]).slice(0, 4).map(([p, c]) => `${p & 255},${(p >>> 8) & 255},${(p >>> 16) & 255} x${c}`).join('  ');
      console.log(`${N} at ${f} x${zoom}, ${ms} ms, ${name.padEnd(18)}: ${n} cells, inks ${before.size} to ${is.size}, colour ${(a / n).toFixed(3)} to ${(b / n).toFixed(3)} (${(100 * (1 - b / a)).toFixed(0)} in 100), ${(lb / la).toFixed(2)} as bright; most: ${many}`);
    }
  }
}
