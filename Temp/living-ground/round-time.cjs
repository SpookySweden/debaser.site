// How long till a landing is whole: node Temp/living-ground/round-time.cjs (a verdict only on the laptop, alone). Every piece a landing needs is grown and timed;
// then two helpers are played through with those times, coarse first and nearest first, a child after its parents: from cold, and while the camera comes down.
const { terrain, follow, makeRound } = require('./round-world.cjs');
const T = terrain(); const w = T.worldOf();
const warm = makeRound(T, w); const spot = follow(warm)[3].q; // (The engine warm, as it is after a first world.)
let t0 = process.hrtime.bigint(); const R = makeRound(T, w); const worldMs = Number(process.hrtime.bigint() - t0) / 1e6;
const e = (() => { const l = Math.sqrt(spot[0] ** 2 + spot[2] ** 2); return [spot[2] / l, 0, -spot[0] / l]; })(), m = [spot[1] * e[2], spot[2] * e[0] - spot[0] * e[2], -spot[1] * e[0]];
// (From 1.014 radii: the horizon is 0.17 off. PAPER LAND reads the ground some nine cells apart: so COUNTRY is wanted to 0.1, VALLEY to 0.03, REGION beyond.)
const need = [[1, 0.2], [2, 0.1], [3, 0.03]]; const jobs = []; const seen = new Set();
for (const [l, r] of need) for (let ring = 0; ring <= 4; ring += 1) for (let k = 0; k < Math.max(1, ring * 6); k += 1) { const a = (k / Math.max(1, ring * 6)) * 6.2831853, d = (r * ring) / 4; const q = spot.map((v, i) => v + d * (Math.cos(a) * e[i] + Math.sin(a) * m[i])); for (const [p] of R.sayAt(l, q)) if (!seen.has(p)) { seen.add(p); jobs.push({ l, far: d, ms: p.ms, p }); } }
for (const p of R.kept.values()) if (!seen.has(p)) jobs.push({ l: p.l, far: 9, ms: p.ms, p });
const count = [0, 0, 0, 0], sum = [0, 0, 0, 0]; for (const j of jobs) { count[j.l] += 1; sum[j.l] += j.ms; }
console.log(`WORLD ${worldMs.toFixed(0)} ms; ${[1, 2, 3].map((l) => `${count[l]} ${R.NAMES[l]} at ${(sum[l] / count[l]).toFixed(0)} ms`).join(', ')}; in all ${sum.reduce((a, b) => a + b).toFixed(0)} ms of work`);
const n = R.count(); console.log('a piece, part by part (ms): ' + Object.entries(R.parts).map(([k, v]) => `${k} ${(v / n).toFixed(1)}`).join(', '));
/** Plays \`helpers\` through the jobs. \`open(j)\` when a piece is first asked for (ms). */
function play(helpers, open) {
  const left = jobs.map((j) => ({ ...j, at: open(j) })).sort((a, b) => a.l - b.l || a.far - b.far); const free = Array(helpers).fill(0); const done = new Map(); const lastOf = [0, 0, 0, 0]; const firstOf = [0, 0, 0, 0];
  const ready = (j) => { if (j.l === 1) return 0; let t = 0; for (const o of jobs) if (o.l === j.l - 1) { const s = o.p.side * 0.55 + j.p.side * 0.8; if (o.p.f !== j.p.f || (Math.abs(o.p.a0 + o.p.side / 2 - j.p.a0 - j.p.side / 2) < s && Math.abs(o.p.b0 + o.p.side / 2 - j.p.b0 - j.p.side / 2) < s)) { if (!done.has(o.p)) return Infinity; t = Math.max(t, done.get(o.p)); } } return t; };
  while (left.length > 0) {
    free.sort((a, b) => a - b); let now = free[0]; let pick = left.findIndex((j) => j.at <= now && ready(j) <= now);
    if (pick < 0) { let next = Infinity; for (const j of left) { const r = Math.max(j.at, ready(j)); if (r < next) next = r; } if (next === Infinity) next = free[1] ?? now + 1; free[0] = Math.max(next, now + 0.01); continue; }
    const j = left.splice(pick, 1)[0]; const end = now + j.ms; free[0] = end; done.set(j.p, end); lastOf[j.l] = Math.max(lastOf[j.l], end); if (firstOf[j.l] === 0) firstOf[j.l] = end;
  }
  return { lastOf, firstOf };
}
const told = (name, r, zero = 0) => console.log(`${name}: ${[1, 2, 3].map((l) => `${R.NAMES[l]} whole ${((r.lastOf[l] - zero) / 1000).toFixed(2)} s`).join(', ')}`);
told('FROM COLD, two helpers (the coarse world is there)', play(2, () => 0));
// Coming down: a way of so many seconds; a fineness is asked for as soon as the camera has begun to fall (coarse), or is within reach of needing it.
for (const way of [2, 3, 4]) { const begin = [0, 0, 0.12, 0.3]; const r = play(2, (j) => way * 1000 * begin[j.l]); told(`COMING DOWN in ${way} s, two helpers, counted from touching the ground`, r, way * 1000); }
