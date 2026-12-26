// Does a tiny ring tick? What is laid of each, picture by picture at 60 a second, on the resting map: how much of its light is another, and how often it stands still. node Temp/holes-tick.cjs [minute ...]
'use strict';
const { engine, random } = require('./THE-VIEW/load.cjs'), N = 456, w = 600, h = 323;
for (const M of process.argv.length > 2 ? process.argv.slice(2).map(Number) : [28 + 40.4 / 60 - 0.05, 30, 33]) {
  const own = engine(), map = own.lib('cyclical/one-hole-map.ts'); own.lib('cyclical/drawing-in.ts').MASS.on = false; own.lib('cyclical/one-hole.ts').ONE_HOLE.on = true;
  const env = { w, h, pointer: null, solids: [], random: random(7), ground: own.lib('theme.ts').themeGround('signal', true) }, values = own.values({ minutes: 10 }), px = new Uint32Array(w * h); own.clock.now = own.moment(N, M / 60, 10); const state = own.V.surveyEngine.init(env, values);
  let was = new Map(), still = new Map(); const moved = [], runs = []; let worst = [0], stood = 0, asked = 0, worked = 0, most = 0; const twice = new Map();
  for (let k = 0; k < 122; k += 1) {
    const { root } = state.cosmos; root.cam = { x: 0.5, y: 0.25, z: 1 / 3, lift: 0 }; root.camTo = { ...root.cam }; root.roamed = true; own.clock.now = own.moment(N, (M + (k + 0.03) / 600) / 60, 10); own.V.surveyEngine.step(state, values, env); px.fill(0); own.V.surveyEngine.render(state, values, px, own.palette, env);
    if (k > 1) { const n = map.tiniesWorked(state.cosmos.cycle); worked += n; most = Math.max(most, n); }
    const now = new Map(); for (const s of map.LAST.shown) { if (s.then === undefined) continue; const d = map.tinyDots(state.cosmos.cycle, s.id), cells = new Map(); let sum = 0; for (let q = 0; q < d.n; q += 1) { const p = d.ink[q], v = (0.3 * (p & 255) + 0.59 * ((p >>> 8) & 255) + 0.11 * ((p >>> 16) & 255)) * d.light[q], c = Math.floor(d.x[q]) * 4096 + Math.floor(d.y[q]); if (v > (cells.get(c) ?? 0)) cells.set(c, v); } for (const v of cells.values()) sum += v; now.set(s.id, { cells, sum, r: s.discs[0].r, n: d.n }); }
    if (k > 1) for (const [id, a] of now) { const b = was.get(id); if (b === undefined || Math.max(a.sum, b.sum) < 300) continue; let d = 0; for (const [c, v] of a.cells) d += Math.abs(v - (b.cells.get(c) ?? 0)); for (const [c, v] of b.cells) if (!a.cells.has(c)) d += v; const part = d / 2 / Math.max(a.sum, b.sum); moved.push(part); asked += 1; if (part > worst[0]) worst = [part, k, id, a.r, a.n]; const run = part === 0 ? (still.get(id) ?? 0) + 1 : 0; still.set(id, run); if (run >= 2) { stood += 1; twice.set(id, [a.r.toFixed(2), a.n, (twice.get(id)?.[2] ?? 0) + 1]); } }
    was = now;
  }
  const s = [...moved].sort((a, b) => a - b); console.log(`TICK ${M.toFixed(2)}: ${was.size} rings; light that is another in a picture: middle ${(s[s.length >> 1] * 100).toFixed(1)}, one in twenty ${(s[Math.floor(s.length * 0.95)] * 100).toFixed(1)}, most ${(worst[0] * 100).toFixed(1)} of 100 (picture ${worst[1]}, ring ${worst[2]}, half width ${worst[3]?.toFixed(2)}, ${worst[4]} dots); still for two pictures ${stood} of ${asked} times ${JSON.stringify([...twice])}; worked out ${(worked / 120).toFixed(1)} a picture, at the most ${most}`);
}
