/*
 * One flight on the clock, in a process of its own: `node one.cjs <tree> <flight>`. Says ms a picture (step and draw) at rest, setting off, in the middle,
 * coming in, and at rest there. The same flight is flown once before (COLD=1: not), so it is the flight that is timed and not the machine getting to know the code.
 * REPS=3: that often, each picture's least.
 * PROFILE=<file>: where the time of the flight alone goes, part by part, over its three thirds (and the whole profile in that file).
 */
const fs = require('node:fs');
const { performance } = require('node:perf_hooks');
const now = performance.now.bind(performance);
const { loader, home } = require('./fly.cjs');
const [root, name] = process.argv.slice(2);
const L = loader(root);
const run = (p, n, keep) => { for (let k = 0; k < n; k += 1) { const t = now(); p.step(); const m = now(); p.draw(); const e = now(); keep?.push([e - t, m - t]); } };
if (process.env.COLD !== '1') { const p = home(L, name); run(p, 60); p.leave(); run(p, p.frames); }
// The same flight, drawn the same, REPS times: each picture's time is the least of its own, so what else the machine did meanwhile counts for little.
let rest = [], way = [], there = [], p = null, prof = null;
const least = (a, b) => (a.length === 0 ? b : a.map((x, i) => (x[0] <= b[i][0] ? x : b[i])));
for (let rep = 0; rep < Number(process.env.REPS ?? 1); rep += 1) {
  const now3 = [[], [], []];
  p = home(L, name);
  run(p, 60); run(p, 40, now3[0]);
  let session = null;
  if (process.env.PROFILE && rep === 0) { session = new (require('node:inspector').Session)(); session.connect(); session.post('Profiler.enable'); session.post('Profiler.setSamplingInterval', { interval: 200 }); session.post('Profiler.start'); }
  p.leave(); run(p, p.frames, now3[1]);
  if (session) session.post('Profiler.stop', (_, got) => { prof = got.profile; fs.writeFileSync(process.env.PROFILE, JSON.stringify(prof)); });
  run(p, 30); run(p, 40, now3[2]);
  [rest, way, there] = [least(rest, now3[0]), least(way, now3[1]), least(there, now3[2])];
}
const at = (list, q, i = 0) => { const s = list.map((x) => x[i]).sort((a, b) => a - b); return Number(s[Math.min(s.length - 1, Math.floor(s.length * q))].toFixed(2)); };
const third = Math.floor(way.length / 3);
console.log(JSON.stringify({ name, far: Math.round(p.far), n: way.length, rest: at(rest, 0.5), off: at(way.slice(0, third), 0.5), mid: at(way.slice(third, 2 * third), 0.5), end: at(way.slice(2 * third), 0.5), all: at(way, 0.5), slow: at(way, 0.95), worst: at(way, 1), step: at(way, 0.5, 1), there: at(there, 0.5) }));
if (process.env.SERIES) console.log(way.map(([a], k) => (a > 2 * at(way, 0.5) ? `${k}:${a.toFixed(0)}` : null)).filter(Boolean).join(' '));
if (prof) {
  const PARTS = { stepSky: 'which far stars are lit', drawBody: "the galaxy's grains", drawGrand: 'the hole', setGrand: 'the hole', skyFrom: 'the hole', drawWhole: 'the hole', drawAround: 'what goes round the hole', drawJets: 'its jets', drawClouds: 'the clouds', stepWisps: 'the wisps', drawWisps: 'the wisps', bloomDraw: 'the bloom', bloomSun: 'the bloom', keepGlow: 'the afterglow', drawSystems: 'the suns', drawBehind: 'the far stars, and the rest behind', drawGas: 'other gas', drawBodies: 'the bodies', drawLast: 'the last things', drawSparkle: 'the sparkle', openSystems: 'which suns are quiet', drawField: 'the faint field', drawGlow: 'how dark the sky is', drawFarGalaxies: 'the far galaxies', drawSmall: 'the far galaxies', stepWeather: "the step: worlds' weather", crowdAfter: 'the step: the crowd', step: 'the step', draw: 'the rest of the picture' };
  const by = new Map(prof.nodes.map((n) => [n.id, n])), up = new Map(), part = new Map();
  for (const n of prof.nodes) for (const c of n.children ?? []) up.set(c, n.id);
  const of = (id) => { if (part.has(id)) return part.get(id); const n = by.get(id), f = n.callFrame.functionName; const a = f === '(garbage collector)' ? 'clearing up memory' : f === 'drawAround' && n.callFrame.url.includes('dive') ? 'the rest of the picture' : PARTS[f] ?? (up.has(id) ? of(up.get(id)) : 'nothing of ours'); part.set(id, a); return a; };
  const sum = {}, span = prof.endTime - prof.startTime; let t = 0;
  // (By the pictures' own thirds: how far into the time each began.)
  const total = way.reduce((s, x) => s + x[0], 0), marks = [0, 1, 2].map((q) => way.slice(0, q * third).reduce((s, x) => s + x[0], 0) / total);
  prof.samples.forEach((id, i) => { const d = prof.timeDeltas[i] ?? 0; t += d; const q = t / span < marks[1] ? 0 : t / span < marks[2] ? 1 : 2; (sum[of(id)] ??= [0, 0, 0])[q] += d / 1000 / third; });
  delete sum['nothing of ours'];
  for (const [k, v] of Object.entries(sum).sort((a, b) => b[1].reduce((x, y) => x + y) - a[1].reduce((x, y) => x + y))) console.log(`| ${k} | ${v.map((x) => x.toFixed(2)).join(' | ')} |`);
}
