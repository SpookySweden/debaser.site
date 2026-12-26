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
const none = (s) => one(one(s, 'const kept = 4 * (ring * BEND.reach) * (ring * BEND.reach) > 3 * w * h ? null : waysOf(ring, thins);', `let size = 1 / 64; while (size * 128 <= ring) size *= 2; if (4 * (ring * BEND.reach) * (ring * BEND.reach) <= 3 * w * h) ring = Math.max(1, Math.round(ring / size) * size);
  const kept = null as Ways | null;`), 'else for (let i = y * w + a0, x = a0 - mx; i < end; i += 1, x += 1) sums[i] = (sums[i] + wayAt(x, y - my, ring, thins)) | 0;', 'else wayRow(sums, y * w + a0, end, a0 - mx, y - my, ring, thins);')
  + `
const CELLS = { half: 0, luck: new Uint32Array(0) };
const LATTICE = { half: 0, of: new Float64Array(0), at: new Int32Array(0), by: new Float64Array(0) };
function cellsFor(half: number): void {
  if (half <= CELLS.half) return;
  const h2 = Math.ceil(half / 64) * 64, wide = h2 * 2 + 1;
  CELLS.half = h2; CELLS.luck = new Uint32Array(wide * wide); const l = Math.ceil(h2 / 6) + 2, lw = l * 2 + 1; LATTICE.half = l; LATTICE.of = new Float64Array(lw * lw); LATTICE.at = new Int32Array(wide); LATTICE.by = new Float64Array(wide); for (let j = -l; j <= l; j += 1) for (let i = -l; i <= l; i += 1) LATTICE.of[(j + l) * lw + i + l] = luck(i, j, 81); for (let x = -h2; x <= h2; x += 1) { const v = (x + 0.5) / 6; LATTICE.at[x + h2] = Math.floor(v); LATTICE.by[x + h2] = soft(v - Math.floor(v)); }
  for (let y = -h2, i = 0; y <= h2; y += 1) for (let x = -h2; x <= h2; x += 1, i += 1) { CELLS.luck[i] = luck(x, y, 71) * 4294967296; }
}
function wayRow(sums: Int32Array, i0: number, end: number, x0: number, y: number, ring: number, thins: boolean): void {
  const reach = ring * BEND.reach, reach2 = reach * reach, from = ring * BEND.whole, from2 = from * from, r2 = ring * ring;
  const across = Math.sqrt(Math.max(0, reach2 - y * y));
  const first = Math.max(x0, Math.ceil(-across)), last = Math.min(x0 + end - i0 - 1, Math.floor(across));
  if (first > last) return;
  cellsFor(Math.max(Math.abs(first), Math.abs(last), Math.abs(y)));
  const wide = CELLS.half * 2 + 1, { luck: lucks } = CELLS; const { half: lh, of: lat, at, by } = LATTICE, lw = lh * 2 + 1, row = (at[y + CELLS.half] + lh) * lw + lh, v = by[y + CELLS.half];
  let j = (y + CELLS.half) * wide + first + CELLS.half;
  for (let x = first, i = i0 + first - x0; x <= last; x += 1, i += 1, j += 1) {
    const t2 = x * x + y * y;
    if (t2 >= reach2 || t2 === 0) continue;
    const far = t2 > from2 || thins ? Math.sqrt(t2) : 0;
    const q = t2 <= from2 ? r2 / t2 : (r2 / t2) * (1 - soft((far - from) / (reach - from)));
    const k = 1 - q, sx = Math.floor(0.5 + x * k), sy = Math.floor(0.5 + y * k);
    if (sx * sx + sy * sy > reach2 * 1.21) { sums[i] = (sums[i] + NOTHING) | 0; continue; }
    let part = Math.min(1, 1.25 * Math.max(0.02, Math.abs(1 - q * q)));
    if (thins) { const c = row + at[x + CELLS.half], u = by[x + CELLS.half], wispHere = (lat[c] * (1 - u) + lat[c + 1] * u) * (1 - v) + (lat[c + lw] * (1 - u) + lat[c + lw + 1] * u) * v; part *= soft((far / reach) * 1.25 - 0.62 + 0.85 * wispHere); }
    if (part < 1 && lucks[j] >= part * 4294967296) { sums[i] = (sums[i] + NOTHING) | 0; continue; }
    if (k < 1 / 3 && k > -1 / 3) {
      const slant = Math.abs(x) + Math.abs(y), round = y >= 0 ? 1 - x / slant : 3 + x / slant;
      if (luck(Math.floor((round / 4) * WHOLE.sectors), Math.floor(sx / 4), 72 + Math.floor((y * k) / 4)) >= WHOLE.share) { sums[i] = (sums[i] + NOTHING) | 0; continue; }
    }
    sums[i] = (sums[i] + sx - x + (sy - y) * 16384) | 0;
  }
}
`;
const KINDS = [['TODAY: the holes off', null], ['as it is on main (never lets go)', []], ['the one line, limit 4 million', [works]], ['NO STORE: a cell\'s luck and wisp once for all', [works, none]]];
const [from, to] = [Number(process.argv[2] ?? 0), Number(process.argv[3] ?? 4)]; let first = null;
for (const [name, mends] of KINDS.slice(from, to)) {
  const own = engine((file, s) => { const f = file.replace(/\\/g, '/'); if (f.endsWith('cyclical/one-hole.ts')) return mends === null ? s : mends.reduce((t, m) => m(t), count(s)); if (f.endsWith('cyclical/one-hole-map.ts')) return one(s, 'export function bendRound(', 'export function bendRound(...a: any[]): any { const t = performance.now(); try { return (bendRound0 as any)(...a); } finally { (globalThis as any).WAYS1.ms += performance.now() - t; } }\nfunction bendRound0('); return s; });
  const W1 = (globalThis.WAYS1 = { made: 0, again: 0, cells: 0, kept: 0, ms: 0, had: new Set() });
  own.lib('cyclical/drawing-in.ts').MASS.on = false; own.lib('cyclical/one-hole.ts').ONE_HOLE.on = mends !== null;
  const env = { w: W, h: H, pointer: null, solids: [], random: random(7), ground: own.lib('theme.ts').themeGround('signal', true) }, values = own.values({ minutes: 10 }), px = new Uint32Array(W * H);
  own.clock.now = own.moment(N, M / 60, 10); const state = own.V.surveyEngine.init(env, values), { root, rails } = state.cosmos; root.roamed = true;
  const order = [...rails.holeMass].map((m, i) => [m, i]).sort((a, b) => b[0] - a[0]).slice(0, 3).map(([, i]) => i); let t = 0, sum = 0; const each = [], bend = [], most1 = { cells: 0 }; let peak = 0; const { createHash } = require('node:crypto'), mark = createHash('md5');
  const go = (x, y, z) => { t += 1 / 60; root.cam = { x, y, z, lift: 0 }; root.camTo = { ...root.cam }; own.clock.now = own.moment(N, (M + t * 0.1) / 60, 10); own.V.surveyEngine.step(state, values, env); px.fill(0); const [c0, b0] = [W1.cells, W1.ms], t0 = performance.now(); own.V.surveyEngine.render(state, values, px, own.palette, env); each.push(performance.now() - t0); bend.push(W1.ms - b0); most1.cells = Math.max(most1.cells, W1.cells - c0); peak = Math.max(peak, W1.kept); if (each.length % 30 === 0) mark.update(Buffer.from(px.buffer)); void sum; };
  for (let k = 0; k < 60; k += 1) go(0.5, 0.25, 1 / 3); const warm = each.length; const mid = (a, p) => [...a].sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * p))];
  for (let round = 0; round < 2; round += 1) for (const i of order) for (const way of [0, 1]) for (let k = 0; k < 120; k += 1) { const u = (way === 0 ? k : 119 - k) / 119, z = (1 / 3) * 36 ** u, by = Math.min(1, u * 2.2); go(0.5 + (rails.holeX[i] - 0.5) * by, 0.25 + (rails.holeY[i] - 0.25) * by, z); }
  const b = bend.slice(warm), e = each.slice(warm), digest = mark.digest('hex').slice(0, 10); first ??= digest;
  console.log('RIDE', name.padEnd(44), '| tables made', String(W1.made).padStart(5), 'made again', String(W1.again).padStart(5), '| most kept', (peak * 4 / 1e6).toFixed(1).padStart(6), 'MB | the most made in one picture', (most1.cells / 1000).toFixed(0).padStart(5), 'thousand cells | the bend, ms: middle', mid(b, .5).toFixed(2), '95th', mid(b, .95).toFixed(2), 'worst', Math.max(...b).toFixed(1), '| whole picture: middle', mid(e, .5).toFixed(1), '95th', mid(e, .95).toFixed(1), 'worst', Math.max(...e).toFixed(1), 'over 35:', e.filter((v) => v > 35).length, 'of', e.length, '| pictures', digest);
}
