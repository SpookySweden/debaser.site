/* eslint-disable */
/**
 * ONE LIGHT, what it costs: one picture of a ball from space in Luke's own window (600 x 323), the view going slowly over it, by the ground code of main (a commit), by this one switched off and
 * by this one switched on, in turns on one machine. Middle and the slowest twentieth, in ms; and each against main's in the same round. node Temp/world-light/cost.cjs <kind, or kind:nth, or kind:nth:two for two suns> [away 1.9] [main's commit] [swap | same]
 * swap: this one loaded first, main second (whichever is loaded second runs a little slower); same: main beside itself, the bench's own error.
 */
const { load, fly } = require('../terrain-readable/lib.cjs'); const [kind = 'temperate', away = '1.9', rev = '4405f5715', how = ''] = process.argv.slice(2); const ROUNDS = 7;
const [sort, nth = '0', suns2 = ''] = kind.split(':'); const unit = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); }; let times = [];
const timed = (L) => { L.FIN.READ.on = false; const draw = L.T.terrainDraw; L.T = new Proxy(L.T, { get: (o, k) => (k === 'terrainDraw' ? (...a) => { const t = performance.now(); const r = draw(...a); times.push(performance.now() - t); return r; } : o[k]) }); return L; };
const mine = () => timed(load(how === 'same' ? { rev } : {})); let was, now; if (how === 'swap') { now = mine(); was = timed(load({ rev })); } else { was = timed(load({ rev })); now = mine(); } const ONE = how === 'same' ? { on: false } : now.get('one-light.ts').ONE_LIGHT;
const run = (L) => { times = []; let from = 0; fly(L, { kind: sort, nth: Number(nth), path: 'drag', pace: 1, away: Number(away), frames: 50, W: 600, H: 323, suns: (n, { g, t, right }) => { const f = unit(right.map((v, i) => -0.9 * v - 0.35 * t[i])); const first = unit(g.map((v, i) => v * 0.3 + f[i] * 0.954)); if (suns2 !== 'two') return { first }; const b = unit(right.map((v, i) => 0.8 * v + 0.6 * t[i])); const [x, y, z] = unit(g.map((v, i) => v * 0.12 + b[i] * 0.993)); return { first, second: { x, y, z, lit1: 0.9, lit2: 0.4, ink: 0xff4060ff } }; } }, ({ n }) => { if (n === 9) from = times.length; }); return times.slice(from).sort((a, b) => a - b); };
const mid = (l, p = 0.5) => l[Math.floor(l.length * p)]; const got = { main: [], off: [], on: [] }; const ratio = { off: [], on: [] };
for (let k = 0; k <= ROUNDS; k += 1) {
  const order = k % 2 ? ['on', 'off', 'main'] : ['main', 'off', 'on']; const here = {};
  for (const who of order) { ONE.on = who === 'on'; here[who] = run(who === 'main' ? was : now); }
  if (k === 0) continue; // (The first round warms the code up.)
  for (const who of order) got[who].push(...here[who]); for (const who of ['off', 'on']) ratio[who].push(mid(here[who]) / mid(here.main));
}
for (const who of ['main', 'off', 'on']) { const l = got[who].sort((a, b) => a - b); console.log(`COST ${kind} ${away} ${how || 'plain'} ${who.padEnd(4)} middle ${mid(l).toFixed(2)} slowest twentieth ${mid(l, 0.95).toFixed(2)} ms${who === 'main' ? '' : `  against main ${mid(ratio[who].sort((a, b) => a - b)).toFixed(3)} (rounds ${ratio[who][0].toFixed(2)} to ${ratio[who].at(-1).toFixed(2)})`}`); }
