/* eslint-disable */
// The store of bent ways while one zooms: how many tables are made, made again, and what the dearest picture costs; four ways of keeping them.
'use strict';
const { engine, random } = require('./THE-VIEW/load.cjs'), { performance } = require('node:perf_hooks');
const N = 456, M = 32, W = 600, H = 323;
const one = (s, a, b) => { if (s.split(a).length !== 2) throw new Error('moved: ' + a.slice(0, 60)); return s.replace(a, () => b); };
const count = (s) => one(one(s, 'const way = new Int32Array((half * 2 + 1) * (half * 2 + 1));', 'const way = new Int32Array((half * 2 + 1) * (half * 2 + 1)); { const W1 = (globalThis as any).WAYS1; W1.made += 1; W1.cells += way.length; if (W1.had.has(key)) W1.again += 1; W1.had.add(key); }'), '  kept.used = WAYS_KEPT.turn;', '  (globalThis as any).WAYS1.kept = WAYS_KEPT.cells; kept.used = WAYS_KEPT.turn;');
const works = (s) => one(s, 'kept = { half, way, used: 0 };', 'kept = { half, way, used: WAYS_KEPT.turn };');
const most = (n) => (s) => one(s, 'most: 4_000_000', 'most: ' + n);
// A size asked for the first time is worked out only where it is seen; its table is made when it is asked for again within a few pictures.
const twice = (s) => one(one(s, 'const kept = 4 * (ring * BEND.reach) * (ring * BEND.reach) > 3 * w * h ? null : waysOf(ring, thins);', `let size = 1 / 64; while (size * 128 <= ring) size *= 2; ring = Math.max(1, Math.round(ring / size) * size);
  const near = 4 * (ring * BEND.reach) * (ring * BEND.reach) > 3 * w * h; const name = thins ? -ring : ring; ASKED.turn += 1; const last = ASKED.at.get(name); ASKED.at.set(name, ASKED.turn); if (ASKED.at.size > 4000) ASKED.at.clear();
  const kept = near || (!WAYS_KEPT.all.has(name) && (last === undefined || ASKED.turn - last > 400)) ? null : waysOf(ring, thins);`), 'const WAYS_KEPT = {', 'const ASKED = { turn: 0, at: new Map<number, number>() };\nconst WAYS_KEPT = {');
const KINDS = [['as it is on main (never lets go)', []], ['the one line, limit 4 million', [works]], ['the one line, limit 2 million', [works, most('2_000_000')]], ['only for a size asked for again, 2 million', [works, most('2_000_000'), twice]]];
const [from, to] = [Number(process.argv[2] ?? 0), Number(process.argv[3] ?? 4)]; let first = null;
for (const [name, mends] of KINDS.slice(from, to)) {
  const own = engine((file, s) => { const f = file.replace(/\\/g, '/'); if (f.endsWith('cyclical/one-hole.ts')) return mends.reduce((t, m) => m(t), count(s)); if (f.endsWith('cyclical/one-hole-map.ts')) return one(s, 'export function bendRound(', 'export function bendRound(...a: any[]): any { const t = performance.now(); try { return (bendRound0 as any)(...a); } finally { (globalThis as any).WAYS1.ms += performance.now() - t; } }\nfunction bendRound0('); return s; });
  const W1 = (globalThis.WAYS1 = { made: 0, again: 0, cells: 0, kept: 0, ms: 0, had: new Set() });
  own.lib('cyclical/drawing-in.ts').MASS.on = false; own.lib('cyclical/one-hole.ts').ONE_HOLE.on = true;
  const env = { w: W, h: H, pointer: null, solids: [], random: random(7), ground: own.lib('theme.ts').themeGround('signal', true) }, values = own.values({ minutes: 10 }), px = new Uint32Array(W * H);
  own.clock.now = own.moment(N, M / 60, 10); const state = own.V.surveyEngine.init(env, values), { root, rails } = state.cosmos; root.roamed = true;
  const order = [...rails.holeMass].map((m, i) => [m, i]).sort((a, b) => b[0] - a[0]).slice(0, 3).map(([, i]) => i); let t = 0, sum = 0; const each = [], bend = [], most1 = { cells: 0 }; let peak = 0; const { createHash } = require('node:crypto'), mark = createHash('md5');
  const go = (x, y, z) => { t += 1 / 60; root.cam = { x, y, z, lift: 0 }; root.camTo = { ...root.cam }; own.clock.now = own.moment(N, (M + t * 0.1) / 60, 10); own.V.surveyEngine.step(state, values, env); px.fill(0); const [c0, b0] = [W1.cells, W1.ms], t0 = performance.now(); own.V.surveyEngine.render(state, values, px, own.palette, env); each.push(performance.now() - t0); bend.push(W1.ms - b0); most1.cells = Math.max(most1.cells, W1.cells - c0); peak = Math.max(peak, W1.kept); if (each.length % 30 === 0) mark.update(Buffer.from(px.buffer)); void sum; };
  for (let k = 0; k < 60; k += 1) go(0.5, 0.25, 1 / 3); const warm = each.length; const mid = (a, p) => [...a].sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * p))];
  for (let round = 0; round < 2; round += 1) for (const i of order) for (const way of [0, 1]) for (let k = 0; k < 120; k += 1) { const u = (way === 0 ? k : 119 - k) / 119, z = (1 / 3) * 36 ** u, by = Math.min(1, u * 2.2); go(0.5 + (rails.holeX[i] - 0.5) * by, 0.25 + (rails.holeY[i] - 0.25) * by, z); }
  const b = bend.slice(warm), e = each.slice(warm), digest = mark.digest('hex').slice(0, 10); first ??= digest;
  console.log('RIDE', name.padEnd(44), '| tables made', String(W1.made).padStart(5), 'made again', String(W1.again).padStart(5), '| most kept', (peak * 4 / 1e6).toFixed(1).padStart(6), 'MB | the most made in one picture', (most1.cells / 1000).toFixed(0).padStart(5), 'thousand cells | the bend, ms: middle', mid(b, .5).toFixed(2), '95th', mid(b, .95).toFixed(2), 'worst', Math.max(...b).toFixed(1), '| whole picture: middle', mid(e, .5).toFixed(1), '95th', mid(e, .95).toFixed(1), 'worst', Math.max(...e).toFixed(1), 'over 35:', e.filter((v) => v > 35).length, 'of', e.length, '| pictures', digest);
}
