// THE DRIED AND CRACKED SEA AS A LAW OF THE PLACE: what lies at any point of a SALT world's pan, asked for that point alone (no piece, no margin, no joint).
//   node Temp/living-ground/pan.cjs [--out folder] [--plant]     proofs, a stopwatch and a plan picture
// One field, HOW DEEP the old sea was at a place. From it alone: where the last pool stands, how salt it is, where salt lies, how thick the mud is, and so
// how large its plates are. Pans and shores are those of `terrain/salt.ts` on claude/new-worlds (`outward`, taken over here for the bench).
const G = require('./grid.cjs');
const { hash, smooth, clamp } = G;

const PANS = 6, JOIN = 0.07;
/** The first plates: so far apart (radians). The salt's own ridges: all of one size, whatever lies under them. */
const PLATE = 0.034, RIDGE = 0.0062;
/** A plate is this large on no mud and on the deepest (radians). */
const LEAST = 0.0032, MOST = 0.021;

/** `place`: another way of saying what lies at a place (seas.cjs), in the same words. */
function makePan(T, w, { plant = false, place = null } = {}) {
  const V = new Float64Array(3);
  const point = (f, a, b) => { T.facePoint(f, a, b, V); return [V[0], V[1], V[2]]; };
  const at = (n, k) => hash(w.seed | 0, n + 77, k);
  const pans = [];
  { const turn = at(PANS, 0) * 6.283185307179586; for (let n = 0; n < PANS; n += 1) { const y = 1 - (2 * (n + 0.15 + 0.7 * at(n, 1))) / PANS, q = Math.sqrt(1 - y * y), a = turn + n * 2.399963229728653 + 0.9 * (at(n, 2) - 0.5), x = q * Math.cos(a); pans.push([x * 0.6 + y * 0.8, y * 0.6 - x * 0.8, q * Math.sin(a), 0.4 + 0.26 * at(n, 3)]); } }
  /** How far a place lies out from the pans' edge (under 0: in one). */
  const outward = (q) => { let s = 0; for (const p of pans) s += Math.exp((p[3] - Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2])) / JOIN); let out = -JOIN * Math.log(s), amp = 0.1, f = 1.9; for (let o = 0; o < 6; o += 1) { out += amp * T.snoise(w.warpNoise, q[0] * f - 14.2 + 5.1 * o, q[1] * f + 3.8, q[2] * f + 27.5); amp *= 0.3; f *= 2.1; } return out; };
  const panOf = (q) => { let best = 0, top = -9; for (let n = 0; n < PANS; n += 1) { const p = pans[n]; const v = p[3] - Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]); if (v > top) { top = v; best = n; } } return best; };
  /** How deep the old sea was here, 0 at the pan's edge to about 1: a bowl, and the hollows and swells of its floor. */
  const deepAt = (q, out = outward(q)) => { if (out >= 0) return 0; const inn = -out; const bowl = 1 - Math.exp(-inn / 0.17); let n = 0, amp = 0.3, f = 4.3; for (let o = 0; o < 5; o += 1) { n += amp * T.snoise(w.contNoise, q[0] * f + 9.1 * o, q[1] * f - 3.3, q[2] * f + 6.6); amp *= 0.45; f *= 2.2; } return clamp(bowl * (0.72 + 0.6 * n), 0, 1.4); };
  /** What the sea left, for each pan, once: it had `V0` of water; when nine tenths were gone the brine was full and salt began to fall. `now` is how far it has shrunk. */
  const left = place !== null ? [] : (() => {
    const pts = T.fibonacci(9000), of = Array.from({ length: PANS }, () => []);
    for (let k = 0; k < 9000; k += 1) { const q = [pts[k * 3], pts[k * 3 + 1], pts[k * 3 + 2]]; const d = deepAt(q); if (d > 0) of[panOf(q)].push(d); }
    return of.map((list, n) => {
      list.sort((a, b) => b - a);
      const water = (level) => { let s = 0; for (const d of list) { if (d <= level) break; s += d - level; } return s; };
      const all = water(0);
      const levelFor = (share) => { let lo = 0, hi = list[0] ?? 1; for (let k = 0; k < 40; k += 1) { const m = (lo + hi) / 2; if (water(m) > all * share) lo = m; else hi = m; } return hi; };
      const shrunk = 24 + 80 * at(n, 5); // so many times less water than the old sea; from eighty on nothing is left of it
      const salt = levelFor(1 / 10), pool = shrunk > 80 ? 9 : levelFor(1 / shrunk);
      return { n, shrunk, salt, pool, deepest: list[0] ?? 1, plaster: levelFor(1 / 3.5) };
    });
  })();
  /** A place: its zone, the mud under it (0 to 1), the water over it. */
  const placeAt = place ?? ((q) => {
    const out = outward(q); if (out >= 0) return { out, zone: 'SHORE', mud: 0, deep: 0, water: 0 };
    const d = deepAt(q, out), L = left[panOf(q)];
    // (The edges of what the water left wander a little, as the brine crept in the mud.)
    const e = d + 0.02 * T.snoise(w.hillNoise, q[0] * 31, q[1] * 31, q[2] * 31) + 0.0035 * T.snoise(w.hillNoise, q[0] * 120, q[1] * 120, q[2] * 120);
    const span = Math.max(0.02, (Math.min(L.pool, L.deepest) - L.salt));
    const zone = e > L.pool ? 'POOL' : e > L.pool - span * 0.22 ? 'RED' : e > L.pool - span * 0.5 ? 'PINK' : e > L.salt ? 'SALT' : 'MUD';
    return { out, zone, mud: clamp(d / Math.max(0.05, L.salt), 0, 1) ** 1.4, deep: d, water: Math.max(0, e - L.pool), toSalt: L.salt - e, L };
  });

  /* ---- plates: seeds on the cube's faces, their plates split and split again, each by its own dice */
  const net = (step) => {
    const M = Math.round(2 / step), all = new Map();
    const cell = (f, a, b) => ((f * M + clamp(Math.floor(((b + 1) / 2) * M), 0, M - 1)) * M) + clamp(Math.floor(((a + 1) / 2) * M), 0, M - 1);
    const seed = (k) => { let s = all.get(k); if (s === undefined) { const i = k % M, j = Math.floor(k / M) % M, f = Math.floor(k / (M * M)); s = { k, q: point(f, ((i + 0.15 + 0.7 * hash(k, 1, M)) / M) * 2 - 1, ((j + 0.15 + 0.7 * hash(k, 2, M)) / M) * 2 - 1), near: null, tree: null }; all.set(k, s); } return s; };
    const near = (q, rings) => { T.faceOf(q[0], q[1], q[2]); const [f, a, b] = [T.FA[0], T.FA[1], T.FA[2]]; const found = new Set(); const s = 2 / M; const inside = Math.abs(a) < 1 - (rings + 1) * s && Math.abs(b) < 1 - (rings + 1) * s; const by = inside ? 1 : 0.5;
      for (let v = -rings; v <= rings; v += by) for (let u = -rings; u <= rings; u += by) { const x = a + u * s, y = b + v * s; if (Math.abs(x) <= 1 && Math.abs(y) <= 1) found.add(cell(f, x, y)); else if (!plant) { const p = point(f, x, y); T.faceOf(p[0], p[1], p[2]); found.add(cell(T.FA[0], T.FA[1], T.FA[2])); } }
      return [...found].map(seed); };
    const nearest = (q) => { let best = null, top = -2; for (const s of near(q, 1.5)) { const d = s.q[0] * q[0] + s.q[1] * q[1] + s.q[2] * q[2]; if (d > top) { top = d; best = s; } } return best; };
    /** A seed's plate, in the plane that touches the ball at it (there the lines half way between two seeds are straight). */
    const plate = (s) => {
      if (s.tree !== null) return s;
      const l = Math.hypot(s.q[0], s.q[2]) || 1; s.e = [s.q[2] / l, 0, -s.q[0] / l]; s.n = [s.q[1] * s.e[2], s.q[2] * s.e[0] - s.q[0] * s.e[2], -s.q[1] * s.e[0]];
      let poly = [[-3, -3], [3, -3], [3, 3], [-3, 3]].map(([x, y]) => [x * step, y * step]); s.sides = [];
      for (const o of near(s.q, 2.5)) { if (o === s) continue; const c = 1 - (s.q[0] * o.q[0] + s.q[1] * o.q[1] + s.q[2] * o.q[2]), x = -(s.e[0] * o.q[0] + s.e[1] * o.q[1] + s.e[2] * o.q[2]), y = -(s.n[0] * o.q[0] + s.n[1] * o.q[1] + s.n[2] * o.q[2]); const m = Math.hypot(x, y); const line = [x / m, y / m, c / m]; const cut = split(poly, line)[0]; if (cut.length !== poly.length || cut.some((p, i) => p !== poly[i])) { poly = cut; s.sides.push(line); } }
      s.sides = s.sides.filter((l) => poly.filter((v) => Math.abs(side(v, l)) < 1e-9).length >= 2);
      s.tree = { poly, gen: 1, dice: s.k, cut: undefined };
      return s;
    };
    return { nearest, plate, all, step };
  };
  const side = (p, l) => p[0] * l[0] + p[1] * l[1] + l[2];
  const split = (poly, l) => { const a = [], b = []; for (let i = 0; i < poly.length; i += 1) { const p = poly[i], q = poly[(i + 1) % poly.length], u = side(p, l), v = side(q, l); (u >= 0 ? a : b).push(p); if (u >= 0 !== v >= 0) { const t = u / (u - v); const c = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; a.push(c); b.push(c); } } return [a, b]; };
  /** The next crack through a plate: across its longest way, a little off its middle; none if it is small enough for its mud. */
  const cutOf = (s, t) => {
    if (t.cut !== undefined) return t.cut;
    const { poly } = t; let A = 0, cx = 0, cy = 0; for (let i = 0; i < poly.length; i += 1) { const [x0, y0] = poly[i], [x1, y1] = poly[(i + 1) % poly.length]; const c = x0 * y1 - x1 * y0; A += c; cx += (x0 + x1) * c; cy += (y0 + y1) * c; } A /= 2; cx /= 6 * A; cy /= 6 * A; A = Math.abs(A);
    t.size = Math.sqrt(A);
    const q = [0, 1, 2].map((m) => s.q[m] + s.e[m] * cx + s.n[m] * cy), l = Math.hypot(...q); const mud = placeAt(q.map((v) => v / l)).mud;
    const want = LEAST + (MOST - LEAST) * mud;
    if (t.gen > 9 || A < want * want * (0.75 + 0.8 * hash(t.dice, 3, 1))) return (t.cut = null);
    let xx = 0, yy = 0, xy = 0; for (const [x, y] of poly) { xx += (x - cx) ** 2; yy += (y - cy) ** 2; xy += (x - cx) * (y - cy); }
    const way = 0.5 * Math.atan2(2 * xy, xx - yy) + (hash(t.dice, 4, 1) - 0.5) * 0.7, nx = Math.cos(way), ny = Math.sin(way), off = (hash(t.dice, 5, 1) - 0.5) * 0.36 * t.size;
    const line = [nx, ny, -(cx * nx + cy * ny) - off]; const [a, b] = split(poly, line);
    if (a.length < 3 || b.length < 3) return (t.cut = null);
    t.kids = [{ poly: a, gen: t.gen + 1, dice: Math.imul(t.dice, 1664525) + 1013904223 | 0, cut: undefined }, { poly: b, gen: t.gen + 1, dice: Math.imul(t.dice, 22695477) + 12345 | 0, cut: undefined }];
    return (t.cut = line);
  };
  const mudNet = net(PLATE), saltNet = net(RIDGE);
  /** The ground's own grain bends every crack: the whole pattern is read a little aside, so what met still meets. */
  const bent = (q, much, f, k) => { const p = [0, 1, 2].map((m) => q[m] + much * (T.snoise(w.ridgeNoise, q[0] * f + 13.7 * m + k, q[1] * f - 5.5 * m, q[2] * f + 3.1) + 0.45 * T.snoise(w.ridgeNoise, q[0] * f * 2.7 + 7.7 * m + k, q[1] * f * 2.7, q[2] * f * 2.7 - 4.4 * m))); const l = Math.hypot(...p); return p.map((v) => v / l); };
  const OUTSIDE = { v: -1, gen: 9 };
  /** How far inside a crack a place is (radians; under 0: beside one), and which: 0 the first and widest. `fp` the sample: what is too small to be a plate there isn't asked for. */
  function crackAt(q, here = placeAt(q), fp = 0) {
    if (here.zone !== 'MUD') return OUTSIDE;
    // (They close toward the wet salt and toward the pan's edge, where there is no mud to split.)
    const open = smooth(0, 0.05, here.toSalt) * smooth(0, 0.02, -here.out) * (0.45 + 0.75 * here.mud);
    if (open <= 0) return OUTSIDE;
    const b = bent(q, 0.0019, 60, 0); const s = mudNet.plate(mudNet.nearest(b));
    const d = b[0] * s.q[0] + b[1] * s.q[1] + b[2] * s.q[2]; const p = [(b[0] * s.e[0] + b[1] * s.e[1] + b[2] * s.e[2]) / d, (b[0] * s.n[0] + b[1] * s.n[1] + b[2] * s.n[2]) / d];
    let v = -1, gen = 9;
    if (PLATE < 14 * fp) return OUTSIDE;
    for (const l of s.sides) { const u = 0.00075 * open - Math.abs(side(p, l)); if (u > v) { v = u; gen = 0; } }
    for (let t = s.tree; ;) { const l = cutOf(s, t); if (l === null || t.size < 14 * fp) break; const x = side(p, l); const u = Math.max(0.00016, 0.00068 * 0.82 ** t.gen) * open - Math.abs(x); if (u > v) { v = u; gen = t.gen; } t = t.kids[x >= 0 ? 0 : 1]; }
    return { v, gen };
  }
  /** The same for the salt's ridges, which stand up and are all of one size (brine turning over in the ground under the crust makes them, not its thickness). */
  function ridgeAt(q, here = placeAt(q)) {
    if (here.zone !== 'SALT' && here.zone !== 'PINK') return -1;
    const b = bent(q, 0.0006, 190, 40); const s = saltNet.plate(saltNet.nearest(b)); const d = b[0] * s.q[0] + b[1] * s.q[1] + b[2] * s.q[2]; const p = [(b[0] * s.e[0] + b[1] * s.e[1] + b[2] * s.e[2]) / d, (b[0] * s.n[0] + b[1] * s.n[1] + b[2] * s.n[2]) / d];
    let v = -1; for (const l of s.sides) v = Math.max(v, 0.00013 - Math.abs(side(p, l))); return v;
  }
  return { w, pans, left, outward, deepAt, placeAt, crackAt, ridgeAt, point, mudNet };
}

/** Of a square of ground `half` wide about `c`: each sample's place. */
function square(c, half, n, turn = 0) { const l = Math.hypot(c[0], c[2]) || 1; const e0 = [c[2] / l, 0, -c[0] / l], n0 = [c[1] * e0[2], c[2] * e0[0] - c[0] * e0[2], -c[1] * e0[0]]; const e = e0.map((v, m) => v * Math.cos(turn) + n0[m] * Math.sin(turn)), u = n0.map((v, m) => v * Math.cos(turn) - e0[m] * Math.sin(turn)); return { c, e, n: u, q: (x, y) => { const a = ((x + 0.5) / n * 2 - 1) * half, b = ((y + 0.5) / n * 2 - 1) * half; const p = c.map((v, m) => v + e[m] * a + u[m] * b); const k = Math.hypot(...p); return p.map((v) => v / k); } }; }
/** Where to look: a place on mud with the salt and the pool not far off. */
function lookAt(T, P) { const pts = T.fibonacci(6000); let best = null, top = -9; for (let k = 0; k < 6000; k += 1) { const c = [pts[k * 3], pts[k * 3 + 1], pts[k * 3 + 2]]; if (Math.abs(c[1]) > 0.6 || P.placeAt(c).zone === 'SHORE') continue; const S = square(c, 0.1, 9); const n = { MUD: 0, SALT: 0, PINK: 0, RED: 0, POOL: 0, SHORE: 0 }; for (let y = 0; y < 9; y += 1) for (let x = 0; x < 9; x += 1) n[P.placeAt(S.q(x, y)).zone] += 1; const m = Math.min(n.MUD, 36) + Math.min(n.POOL, 16) * 1.5 + Math.min(n.SALT, 14) + Math.min(n.PINK + n.RED, 12) - n.SHORE; if (m > top) { top = m; best = c; } } return best; }
module.exports = { makePan, square, lookAt };

if (require.main === module) (async () => {
  const fs = require('node:fs'), path = require('node:path'); const args = process.argv.slice(2); const opt = (n, d) => { const i = args.indexOf('--' + n); return i < 0 ? d : args[i + 1]; }; const OUT = path.resolve(opt('out', 'Temp/living-ground/out/pan')); fs.mkdirSync(OUT, { recursive: true }); const plant = args.includes('--plant');
  const { terrain } = require('./round-world.cjs'); const T = terrain(); const lines = []; const say = (t) => { console.log(t); lines.push(t); fs.writeFileSync(path.join(OUT, `pan${plant ? '-plant' : ''}.txt`), lines.join('\n')); };
  const { makeLoader, ROOT } = require('../terrain-bake2/loader.cjs'); const get = makeLoader(); const SF = path.join(ROOT, 'app/lib/backdrops/starfieldplus'); const worlds = []; for (const s of get(path.join(SF, 'bodies.ts')).makeBodies(get(path.join(SF, 'universe.ts')).makeUniverse())) for (const b of s.bodies) { if (b.kind === 'gas' || b.kind === 'anomaly' || b.moon !== -1 || b.planet < 0 || worlds.length > 5) continue; const w = T.makeWorld(b, s.suns[0]); if (w.kind === 'desert') worlds.push(w); }
  let bad = 0; const claim = (ok, t) => { if (!ok) bad += 1; say(`${ok ? 'ok  ' : 'RED '} ${t}`); };
  const all = { lone: 0, mask: 0, jump: 0, jumps: 0, thin: [], thick: [] };
  for (const [k, w] of worlds.entries()) {
    const P = makePan(T, w, { plant }); say(`world ${k}: ${P.left.map((l) => `pan ${l.n} ${l.shrunk.toFixed(0)} times less water, ${l.pool > 5 ? 'dry' : 'pool under ' + l.pool.toFixed(2)}, salt under ${l.salt.toFixed(2)}`).join('; ')}`);
    // Over the cube's edges: a hair to either side the same crack.
    // (Walked across, a hair at a time: the pattern is read a little aside, so its own edge lies up to 0.006 from the cube's.)
    for (let f = 0; f < 6; f += 1) for (let b = -0.98; b < 0.98; b += 0.02) { let was = null; const step = 1e-5; for (let a = 1 - 0.007; a < 1.007; a += step) { const c = P.crackAt(P.point(f, a, b)); if (was !== null && c.v > -1 && was.v > -1) { all.jumps += 1; if (c.v > 0 !== was.v > 0 && Math.abs(c.v - was.v) > 6 * step) all.jump += 1; } was = c; } }
    // A square of mud: does every crack hang together, and are plates large where the mud is deep?
    const pts = T.fibonacci(3000); let done = 0;
    for (let i = 0; i < 3000 && done < 6; i += 1) { const c = [pts[i * 3], pts[i * 3 + 1], pts[i * 3 + 2]]; const here = P.placeAt(c); if (here.zone !== 'MUD' || here.toSalt < 0.12 || here.out > -0.05 || (done % 2 === 0 ? here.mud < 0.6 : here.mud > 0.25)) continue; done += 1;
      const n = 420, half = 0.045, S = square(c, half, n); const m = new Uint8Array(n * n); for (let y = 0; y < n; y += 1) for (let x = 0; x < n; x += 1) m[y * n + x] = P.crackAt(S.q(x, y)).v > -half / n ? 1 : 0;
      const seen = new Uint8Array(n * n); const fill = (s, kind, eight) => { const list = [s]; seen[s] = 1; let rim = false; for (let a = 0; a < list.length; a += 1) { const x = list[a] % n, y = (list[a] / n) | 0; if (x === 0 || y === 0 || x === n - 1 || y === n - 1) rim = true; for (let dy = -1; dy <= 1; dy += 1) for (let dx = -1; dx <= 1; dx += 1) { if ((!eight && dx && dy) || x + dx < 0 || y + dy < 0 || x + dx >= n || y + dy >= n) continue; const j = (y + dy) * n + x + dx; if (!seen[j] && m[j] === kind) { seen[j] = 1; list.push(j); } } } return { size: list.length, rim }; };
      const plates = []; for (let j = 0; j < n * n; j += 1) { if (seen[j]) continue; const g = fill(j, m[j], m[j] === 1); if (m[j] === 1) { all.mask += g.size; if (!g.rim) all.lone += g.size; } else if (!g.rim && g.size > 30) plates.push(g.size); }
      if (plates.length > 3) (here.mud >= 0.6 ? all.thick : all.thin).push(Math.sqrt(plates.reduce((s, v) => s + v, 0) / plates.length) * (2 * half / n)); }
  }
  const mean = (l) => l.reduce((s, v) => s + v, 0) / Math.max(1, l.length);
  claim(all.jump === 0, `walked over a cube's edge no crack begins or ends at once: ${all.jump} in ${all.jumps} steps`);
  claim(all.lone / all.mask < 0.004, `cracks that hang in the open, joined to nothing: ${((100 * all.lone) / all.mask).toFixed(2)}% of ${all.mask} samples`);
  claim(mean(all.thick) > 2 * mean(all.thin), `plates on thin mud ${mean(all.thin).toFixed(4)} radians, on deep mud ${mean(all.thick).toFixed(4)} (${all.thin.length} and ${all.thick.length} squares)`);
  { const w = worlds[1], A = makePan(T, w, { plant }), B = makePan(T, w, { plant }); const S = square(lookAt(T, A), 0.1, 120); const a = [], b = []; for (let i = 0; i < 14400; i += 1) a[i] = A.crackAt(S.q(i % 120, (i / 120) | 0)).v; for (let i = 14399; i >= 0; i -= 1) b[i] = B.crackAt(S.q(i % 120, (i / 120) | 0)).v; claim(a.every((v, i) => v === b[i]), 'asked in another order the same, to the bit'); }
  { const w = worlds[1], P = makePan(T, w); const c = lookAt(T, P); const S = square(c, 0.02, 289); for (let turn = 0; turn < 3; turn += 1) { let t = process.hrtime.bigint(); for (let i = 0; i < 83521; i += 1) P.placeAt(S.q(i % 289, (i / 289) | 0)); const place = Number(process.hrtime.bigint() - t) / 83521e3; t = process.hrtime.bigint(); for (let i = 0; i < 83521; i += 1) { const q = S.q(i % 289, (i / 289) | 0); const h = P.placeAt(q); P.crackAt(q, h); P.ridgeAt(q, h); } const both = Number(process.hrtime.bigint() - t) / 83521e3; if (turn === 2) say(`time, this machine only: the place ${place.toFixed(2)} microseconds a sample, with its cracks ${both.toFixed(2)}; a tile of 289 samples ${(both * 0.289).toFixed(2)} ms`); } }
  if (!plant) {
    const sharp = require('sharp'); const M = 760; const C = { MUD: [214, 184, 152], SALT: [240, 230, 218], PINK: [222, 172, 176], RED: [200, 116, 120], SHORE: [170, 128, 86], NONE: [8, 8, 12] };
    const rows = []; for (const k of [1, 3]) { const P = makePan(T, worlds[k]); const c = lookAt(T, P); for (const [v, half] of [1.02, 0.3, 0.07].entries()) { const px = Buffer.alloc(M * M * 3); const S = square(c, half, M); for (let y = 0; y < M; y += 1) for (let x = 0; x < M; x += 1) { let q; if (v === 0) { const a = ((x + 0.5) / M * 2 - 1) * half, b = ((y + 0.5) / M * 2 - 1) * half, z = 1 - a * a - b * b; if (z <= 0) { px.set(C.NONE, (y * M + x) * 3); continue; } q = c.map((o, m) => o * Math.sqrt(z) + S.e[m] * a + S.n[m] * b); } else q = S.q(x, y);
      const h = P.placeAt(q); const fp = 2 * half / M; let col = h.zone === 'POOL' ? (h.water > 0.09 ? [52, 98, 104] : h.water > 0.04 ? [84, 122, 124] : [128, 142, 140]) : C[h.zone]; if (h.zone === 'SHORE') { const s = h.out / 0.05; const t = s - Math.floor(s); col = h.out > 0.3 ? [112, 78, 62] : t > 0.82 ? [112, 78, 62] : t < 0.1 ? [226, 200, 160] : col; }
      if (h.zone === 'MUD' && P.crackAt(q, h, fp).v > -0.6 * fp) col = [112, 82, 66]; else if (fp < 0.0004 && P.ridgeAt(q, h) > -0.3 * fp) col = h.zone === 'PINK' ? [240, 206, 206] : [255, 252, 246]; px.set(col, (y * M + x) * 3); } rows.push({ input: await sharp(px, { raw: { width: M, height: M, channels: 3 } }).png().toBuffer(), left: v * (M + 8), top: (rows.length / 3 | 0) * (M + 8) }); } }
    await sharp({ create: { width: 3 * M + 16, height: 2 * M + 8, channels: 3, background: '#000' } }).composite(rows).png().toFile(path.join(OUT, 'pan.png'));
  }
  say(bad === 0 ? 'ALL HOLD' : `${bad} RED`); process.exit(plant ? (bad > 0 ? 0 : 1) : bad > 0 ? 1 : 0);
})();
