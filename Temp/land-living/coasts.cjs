/* eslint-disable */
// DO THE NEW LAND'S COASTS STAY WHERE TODAY'S GROUND HAS THEM? The squares are made by the helper's own code (grown/record-helper.ts, told `{ made: w }`), today's ground is planet.ts sampleBare of that same World.
//   node Temp/land-living/coasts.cjs --part 1/6        (--list: only the worlds)
const path = require('node:path');
const A = require('../record-alive/lib.cjs'), L = A.open();
const T = (n) => L.get(path.join(L.bench.TERRAIN, n));
const P = T('planet.ts'), K = T('kept.ts'), SQ = T(path.join('round', 'squares.ts')), H = T(path.join('grown', 'record-helper.ts'));
const SF = path.join(L.bench.TERRAIN, '..'), U = L.get(path.join(SF, 'universe.ts')), bodies = L.get(path.join(SF, 'bodies.ts')).makeBodies(U.makeUniverse());
L.SEAS.GROWN.seas = false; // as the helper has it for a made world
const KM = SQ.RADIUS / 1000, { facePoint, FACES } = SQ;

function worlds() {
  const all = [];
  bodies.forEach((s) => s.bodies.forEach((b) => { if (b.kind === 'gas' || b.kind === 'anomaly' || b.moon !== -1 || b.planet < 0) return; const f = P.worldBasics(b, s.suns[0]); if (['temperate', 'ocean', 'desert'].includes(f.kind) && f.water > 0) all.push({ id: b.id, b, sun: s.suns[0], kind: f.kind, water: f.water, kept: K.isKept(`${U.UNIVERSE_SEED}:${b.id}`) }); }));
  const pick = (kept, first) => { const pool = all.filter((w) => w.kept === kept), got = first.map((id) => pool.find((w) => w.id === id)).filter(Boolean); const quota = { temperate: 4, ocean: 2, desert: 2 };
    for (const w of got) quota[w.kind] -= 1; for (const w of pool) if (got.length < 8 && quota[w.kind] > 0 && !got.includes(w)) { got.push(w); quota[w.kind] -= 1; } for (const w of pool) if (got.length < 8 && !got.includes(w)) got.push(w); return got; };
  const a = pick(true, ['s11p0', 's11p2', 's16p0']), b = pick(false, []), out = []; for (let i = 0; i < 8; i += 1) { if (a[i]) out.push(a[i]); if (b[i]) out.push(b[i]); } return out;
}

const Q = [0, 0, 0];
const today = (w, f, a, b, fp) => { facePoint(f, a, b, Q); return P.sampleBare(w, Q[0], Q[1], Q[2], fp, false) < 0 ? 1 : 0; };
const wide = (a, b) => (1 + a * a + b * b) ** -1.5;
const fpOf = (n, a, b) => (2 / n) * Math.sqrt(wide(a, b)); // the sample's own width, radians
/** Points of a coast, found by cells of a hash in space. */
class Coast {
  constructor(cell) { this.cell = cell; this.m = new Map(); this.n = 0; }
  add(p) { const c = this.cell, k = `${Math.floor(p[0] / c)},${Math.floor(p[1] / c)},${Math.floor(p[2] / c)}`; let l = this.m.get(k); if (!l) this.m.set(k, (l = [])); l.push(p[0], p[1], p[2]); this.n += 1; }
  near(p, most) { const c = this.cell, x = Math.floor(p[0] / c), y = Math.floor(p[1] / c), z = Math.floor(p[2] / c); let best = Infinity;
    for (let r = 0; r <= most && !(best <= (r - 1) * c); r += 1) for (let i = -r; i <= r; i += 1) for (let j = -r; j <= r; j += 1) for (let k = -r; k <= r; k += 1) { if (Math.max(Math.abs(i), Math.abs(j), Math.abs(k)) !== r) continue; const l = this.m.get(`${x + i},${y + j},${z + k}`); if (l) for (let q = 0; q < l.length; q += 3) best = Math.min(best, Math.hypot(l[q] - p[0], l[q + 1] - p[1], l[q + 2] - p[2])); }
    return best; }
}
/** The coast of a grid of n by n samples of a face from (a0, b0), `step` apart. */
function coastOf(coast, w, f, a0, b0, step, n, fp) {
  let prev = null; for (let y = 0; y < n; y += 1) { const row = new Uint8Array(n); for (let x = 0; x < n; x += 1) { const a = a0 + x * step, b = b0 + y * step; row[x] = today(w, f, a, b, fp ?? step * Math.sqrt(wide(a, b)));
        if (x > 0 && row[x] !== row[x - 1]) { facePoint(f, a - step / 2, b, Q); coast.add([...Q]); } if (y > 0 && row[x] !== prev[x]) { facePoint(f, a, b - step / 2, Q); coast.add([...Q]); } } prev = row; }
}
const quant = (list, q) => { if (!list.length) return null; const t = list.reduce((s, v) => s + v[1], 0); let s = 0; for (const [d, w] of list) { s += w; if (s >= q * t) return d; } return list[list.length - 1][0]; };
const stats = (list) => { list.sort((a, b) => a[0] - b[0]); return list.length ? [quant(list, 0.5), quant(list, 0.95), list[list.length - 1][0]].map((v) => Math.round(v)) : [0, 0, 0]; };

/** The neighbour of a level 0 cell, over a face's edge too. */
function neighbour(f, x, y) {
  if (x >= 0 && y >= 0 && x < 128 && y < 128) return f * 16384 + y * 128 + x;
  facePoint(f, -1 + x / 64, -1 + y / 64, Q); const dot = (o, F) => o[0] * F[0] + o[1] * F[1] + o[2] * F[2]; let g = 0; for (let k = 1; k < 6; k += 1) if (dot(Q, FACES[k]) > dot(Q, FACES[g])) g = k;
  const F = FACES[g], n = dot(Q, F), a = dot(Q, F.slice(3, 6)) / n, b = dot(Q, F.slice(6, 9)) / n, c = (v) => Math.min(127, Math.max(0, Math.round((v + 1) * 64)));
  return g * 16384 + c(b) * 128 + c(a);
}
/** Every body of sea (1) or of land (0) in a level 0 grid, how wide it is. */
function parts(grid) {
  const seen = new Uint8Array(grid.length), out = [], at = (k) => { const f = k >> 14, y = (k >> 7) & 127, x = k & 127, p = [0, 0, 0]; facePoint(f, -1 + x / 64, -1 + y / 64, p); return p; };
  const far = (cells, from) => { let best = 0, who = cells[0]; for (const k of cells) { const p = at(k), d = Math.hypot(p[0] - from[0], p[1] - from[1], p[2] - from[2]); if (d > best) { best = d; who = k; } } return [best, who]; };
  for (let s = 0; s < grid.length; s += 1) { if (seen[s]) continue; seen[s] = 1; const cells = [s];
    for (let i = 0; i < cells.length; i += 1) { const k = cells[i], f = k >> 14, y = (k >> 7) & 127, x = k & 127; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const m = neighbour(f, x + dx, y + dy); if (!seen[m] && grid[m] === grid[s]) { seen[m] = 1; cells.push(m); } } }
    if (cells.length < 3) continue; const [, e] = far(cells, at(cells[0])), [d] = far(cells, at(e)), across = d * KM; if (across > 200) out.push({ sea: grid[s], cells, across }); }
  return out;
}

function helper(w) {
  let pending = null; const got = new Map(), failed = [];
  const hear = H.makeRecordHand((m) => { if (m.type === 'record-square') got.set(m.name, m.square); if (m.type === 'record-failed') failed.push(m.why); }, (run) => { pending = run; }, () => performance.now());
  const run = (until) => { while (pending && !until()) { const f = pending; pending = null; f(); } if (failed.length) throw new Error(failed[0]); };
  hear({ type: 'record-init', world: { made: w }, shares: null, mate: null, hand: 0 });
  return (names) => { hear({ type: 'record-want', names, got: [0, 0] }); run(() => names.every((n) => got.has(n))); const missing = names.filter((n) => !got.has(n)); if (missing.length) throw new Error(`no square: ${missing.join(' ')}`); return names.map((n) => got.get(n)); };
}
const seaOf = (S, x, y) => { const k = (y + SQ.EDGE) * SQ.SIDE + x + SQ.EDGE; return S.h[k] < 0 || S.kind[k] === 15 ? 1 : 0; };

function measure(o) {
  const t0 = Date.now(), w = P.makeWorld(o.b, o.sun, undefined, undefined); if (w.seas !== undefined) throw new Error('seas switch on');
  const ask = helper(w), faces = ask([0, 1, 2, 3, 4, 5].map((f) => `0/${f}/0/0`));
  const coast = new Coast(0.02); for (let f = 0; f < 6; f += 1) coastOf(coast, w, f, -1 + 1 / 512, -1 + 1 / 512, 2 / 512, 512, 2 / 128); // today's coast at the level 0 footprint, drawn about 20 km fine
  const mine = new Uint8Array(6 * 16384), now = new Uint8Array(6 * 16384), r = { ball: 0, lost: 0, won: 0, floor: 0, sea: 0, mine: 0, d: [] };
  for (let f = 0; f < 6; f += 1) for (let y = 0; y < 128; y += 1) for (let x = 0; x < 128; x += 1) {
    const a = -1 + x / 64, b = -1 + y / 64, wd = wide(a, b), k = f * 16384 + y * 128 + x, t = today(w, f, a, b, fpOf(128, a, b)), m = seaOf(faces[f], x, y); now[k] = t; mine[k] = m; r.ball += wd; r.sea += t * wd; r.mine += m * wd;
    let n = 0; for (let v = 0; v < 4; v += 1) for (let u = 0; u < 4; u += 1) n += today(w, f, a + (u - 1.5) / 256, b + (v - 1.5) / 256, fpOf(512, a, b)); if ((n > 8 ? 1 : n < 8 ? 0 : t) !== t) r.floor += wd;
    if (t === m) continue; if (t) r.lost += wd; else r.won += wd; facePoint(f, a, b, Q); r.d.push([coast.near([...Q], 120) * KM, wd]);
  }
  const A0 = parts(now), B0 = parts(mine), gone = (list, other) => list.filter((c) => c.cells.reduce((s, k) => s + (other[k] === c.sea ? 1 : 0), 0) < 0.1 * c.cells.length);
  const lost = gone(A0, mine), won = gone(B0, now), tell = (l, sea) => { const m = l.filter((c) => c.sea === sea); return { n: m.length, widest: m.length ? Math.round(Math.max(...m.map((c) => c.across))) : 0 }; };
  // Level 2: four squares today's coast runs through, on four faces.
  const names = []; for (const f of [0, 2, 4, 1, 5, 3]) { if (names.length >= 4) break; const mixed = []; for (let j = 0; j < 16; j += 1) for (let i = 0; i < 16; i += 1) { let n = 0; for (let v = 0; v < 8; v += 1) for (let u = 0; u < 8; u += 1) n += now[f * 16384 + (j * 8 + v) * 128 + i * 8 + u]; if (n >= 16 && n <= 48) mixed.push([i, j]); } if (mixed.length) { const [i, j] = mixed[Math.floor(mixed.length / 2)]; names.push(`2/${f}/${i}/${j}`); } }
  const two = { ball: 0, lost: 0, won: 0, floor: 0, d: [], squares: names.length };
  const squares = names.length ? ask(names) : [];
  names.forEach((name, q) => { const [, f, i, j] = name.split('/').map(Number), S = squares[q], n = 2048, step = 2 / n, near = new Coast(0.002);
    coastOf(near, w, f, -1 + (i - 1) * 128 * step, -1 + (j - 1) * 128 * step, step, 384, step);
    for (let y = 0; y < 128; y += 1) for (let x = 0; x < 128; x += 1) { const a = -1 + (i * 128 + x) * step, b = -1 + (j * 128 + y) * step, wd = wide(a, b), t = today(w, f, a, b, fpOf(n, a, b)), m = seaOf(S, x, y); two.ball += wd;
      let c = 0; for (let v = 0; v < 2; v += 1) for (let u = 0; u < 2; u += 1) c += today(w, f, a + (u - 0.5) * step / 2, b + (v - 0.5) * step / 2, fpOf(n * 2, a, b)); if (c !== 2 && (c > 2 ? 1 : 0) !== t) two.floor += wd;
      if (t === m) continue; if (t) two.lost += wd; else two.won += wd; facePoint(f, a, b, Q); const p = [...Q]; let d = near.near(p, 60); if (!(d < 0.12)) d = Math.min(d, coast.near(p, 120)); two.d.push([d * KM, wd]); } });
  const pc = (v, b) => +((100 * v) / b).toFixed(2);
  console.log('ROW ' + JSON.stringify({ id: o.id, kept: o.kept, kind: o.kind, water: +o.water.toFixed(2), seaToday: pc(r.sea, r.ball), seaNew: pc(r.mine, r.ball),
    L0: { seaToLand: pc(r.lost, r.ball), landToSea: pc(r.won, r.ball), floor: pc(r.floor, r.ball), km: stats(r.d) },
    L2: { squares: names, seaToLand: pc(two.lost, two.ball || 1), landToSea: pc(two.won, two.ball || 1), floor: pc(two.floor, two.ball || 1), km: stats(two.d) },
    over200: { seasToday: tell(A0, 1).n, seasNew: tell(B0, 1).n, landsToday: tell(A0, 0).n, landsNew: tell(B0, 0).n, seasLost: tell(lost, 1), seasGained: tell(won, 1), islandsLost: tell(lost, 0), islandsGained: tell(won, 0) }, s: Math.round((Date.now() - t0) / 1000) }));
}

const all = worlds(), args = process.argv.slice(2), at = args.indexOf('--part'), [k, n] = at < 0 ? [1, 1] : args[at + 1].split('/').map(Number);
console.log('WORLDS', all.map((w) => `${w.id}${w.kept ? '*' : ''}:${w.kind}`).join(' '));
if (!args.includes('--list')) for (const o of all.filter((_, i) => i % n === k - 1)) { try { measure(o); } catch (e) { console.log('FAILED', o.id, String(e.stack ?? e).slice(0, 600)); process.exitCode = 1; } }
