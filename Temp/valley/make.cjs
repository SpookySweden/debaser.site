// ONE VALLEY, made from a number, in the order of causes: rock, then water cutting it, then a river wandering and laying down what it carries, then what falls from the faces, then soil, then
// where it is wet and how much sun it gets. Everything in metres. What decides a place uses only num.cjs' sums.
//   node Temp/valley/make.cjs [number, or a place of worlds.cjs]      makes it and keeps it (Temp/valley/kept/, never committed); prints how long each cause took.
const fs = require('node:fs'), path = require('node:path');
const { sq, rnd, clamp, smooth, lerp, noise, many, line, curve } = require('./num.cjs'), { HOME, PLACES, world } = require('./worlds.cjs'), other = require('./other.cjs');

/** The wide land: 1024 x 1024 columns, 12 m each. The valley: 2560 x 2560, 1 m each (its middle 2 km are the valley, the rest its hem). */
const WIDE = 1024, WD = 12, FINE = 2560, HEM = 160, HALF = 512, HD = 24, MID = 1280, MD = 2;
const DI = [1, 1, 0, -1, -1, -1, 0, 1], DJ = [0, 1, 1, 1, 0, -1, -1, -1], ROOT2 = Math.sqrt(2);

// ---- ROCK: beds of hard and soft stone, one over the other, tilted together and a little bent.
function bedsOf(seed) {
  const beds = [];
  let at = -900;
  for (let n = 0; at < 1500; n += 1) { const hard = n % 2 === 0, thick = hard ? 16 + 24 * rnd(n, seed, 1) : 55 + 90 * rnd(n, seed, 2); beds.push({ from: at, to: at + thick, hard: hard ? 0.7 + 0.3 * rnd(n, seed, 3) : 0.12 * rnd(n, seed, 4) }); at += thick; }
  const tx = (rnd(1, seed, 5) - 0.5) * 0.1, ty = (rnd(2, seed, 5) - 0.5) * 0.1;
  /** How far up the pile of beds the place (x, y, z) is. */
  const pile = (x, y, z) => z - tx * x - ty * y - 22 * noise(x / 1900, y / 1900, seed + 71);
  /** How hard the stone is there, 0 to 1; it goes over within two metres. */
  const hard = (x, y, z) => {
    const p = pile(x, y, z);
    let [a, b] = [0, beds.length - 1];
    while (a < b) { const m = (a + b + 1) >> 1; if (beds[m].from <= p) a = m; else b = m - 1; }
    const here = beds[a], edge = Math.min(p - here.from, here.to - p), next = beds[p - here.from < here.to - p ? Math.max(0, a - 1) : Math.min(beds.length - 1, a + 1)].hard;
    // (A hard bed is not hard all along: here it is sound, there it is crumbled.)
    return lerp((here.hard + next) / 2, here.hard, clamp(edge)) * smooth(noise(x / 610, y / 610, seed + 73) * 2.2 + 0.42);
  };
  return { beds, pile, hard, tx, ty };
}

// ---- WATER, finding its way: every column hands its water to one lower than itself (hollows fill until they spill), in an order in which the lower always comes first.
function makeFlow(n) {
  const N = n * n, order = new Int32Array(N), to = new Int32Array(N), full = new Float64Array(N), seen = new Uint8Array(N), heap = new Int32Array(N + 1);
  return { order, to, full, run(h, open) {
    let [size, got] = [0, 0];
    seen.fill(0);
    const push = (k) => { let i = ++size; const v = full[k]; while (i > 1) { const p = i >> 1; if (full[heap[p]] <= v) break; heap[i] = heap[p]; i = p; } heap[i] = k; };
    const pop = () => { const top = heap[1], last = heap[size--], v = full[last]; let i = 1; for (;;) { let c = i * 2; if (c > size) break; if (c < size && full[heap[c + 1]] < full[heap[c]]) c += 1; if (full[heap[c]] >= v) break; heap[i] = heap[c]; i = c; } heap[i] = last; return top; };
    for (let k = 0; k < N; k += 1) if (open(k)) { full[k] = h[k]; to[k] = k; seen[k] = 1; push(k); }
    while (size > 0) {
      const k = pop(), i = k % n, j = (k / n) | 0;
      order[got++] = k;
      if (to[k] !== k) { // (Down a steep way among those that came before it. Not always the very steepest: no ground is so even, and on a net of eight ways water would run in ruled lines.)
        let best = 0;
        for (let d = 0; d < 8; d += 1) { const a = i + DI[d], b = j + DJ[d]; if (a < 0 || b < 0 || a >= n || b >= n) continue; const q = b * n + a; if (seen[q] !== 2) continue; const s = ((full[k] - full[q]) / (d & 1 ? ROOT2 : 1)) * (0.45 + 1.1 * rnd(a, b, 77)); if (s > best) { best = s; to[k] = q; } }
      }
      seen[k] = 2;
      for (let d = 0; d < 8; d += 1) { const a = i + DI[d], b = j + DJ[d]; if (a < 0 || b < 0 || a >= n || b >= n) continue; const q = b * n + a; if (seen[q]) continue; seen[q] = 1; to[q] = k; full[q] = Math.max(h[q], full[k] + 1e-4); push(q); }
    }
    return got;
  } };
}
function gather(F, n, cell, area, into) {
  area.fill(cell * cell);
  if (into) into(area);
  for (let o = n * n - 1; o >= 0; o -= 1) { const k = F.order[o], t = F.to[k]; if (t !== k) area[t] += area[k]; }
}
/** One stretch of time: the rock rises, water cuts it by its amount and its fall, and nothing stands steeper than its stone allows. */
function wear(F, n, cell, h, area, dt, rise, soft, steep, fixed) {
  for (let o = 0; o < n * n; o += 1) {
    const k = F.order[o], t = F.to[k];
    if (t === k || (fixed && fixed(k))) continue;
    const far = (k - t) % n === 0 || Math.abs(k - t) === 1 ? cell : cell * ROOT2;
    const f = (dt * soft(k) * Math.sqrt(area[k])) / far;
    let v = (h[k] + rise(k) * dt + f * h[t]) / (1 + f);
    if (F.full[k] > h[k] + 0.01 && v < h[k]) v = h[k];
    const most = h[t] + steep(k) * far;
    h[k] = v > most ? most : v;
  }
}
/** Ground creeps: every slope hands a little of itself down, soft ground readily, hard stone hardly. */
function creep(h, stone, n, times, rate, cell = 0, stands = 1) { // (`cell`: ...and what is steeper than its stone can stand comes down, evenly to all sides.)
  const ea = new Float32Array(n * n), so = new Float32Array(n * n);
  for (let k = 0; k < n * n - n; k += 1) { ea[k] = rate * (1 - 0.96 * Math.max(stone[k], stone[k + 1])); so[k] = rate * (1 - 0.96 * Math.max(stone[k], stone[k + n])); }
  const up = new Float32Array(n), stand = (a, b) => { const s = Math.max(a, b); return (s > 0.45 ? 0.62 + (s - 0.45) * 5 * stands : 0.5 + 0.27 * s * stands) * cell; }, la = new Float32Array(n * n), lo = new Float32Array(n * n);
  if (cell > 0) for (let k = 0; k < n * n - n; k += 1) { la[k] = stand(stone[k], stone[k + 1]); lo[k] = stand(stone[k], stone[k + n]); }
  const over = (d, l) => (d > l ? (d - l) * 0.17 : d < -l ? (d + l) * 0.17 : 0);
  for (let t = 0; t < times; t += 1) {
    up.fill(0);
    for (let j = 0; j < n - 1; j += 1) {
      let left = 0;
      for (let i = 0, k = j * n; i < n; i += 1, k += 1) {
        const v = h[k], dx = i < n - 1 ? v - h[k + 1] : 0, dy = v - h[k + n];
        let a = dx * ea[k], b = dy * so[k];
        if (cell > 0) { a += over(dx, la[k]); b += over(dy, lo[k]); }
        h[k] = v + left + up[i] - a - b; left = a; up[i] = b;
      }
    }
    for (let i = 0; i < n; i += 1) h[(n - 1) * n + i] += up[i];
  }
}
const told = (H, hard, n) => { const s = new Float32Array(n * n); for (let k = 0; k < n * n; k += 1) s[k] = hard(k); return s; };
function spread(A, n, m) { // (A grid read at twice the fineness.)
  const B = new Float32Array(m * m), k = (n - 1) / (m - 1);
  for (let j = 0; j < m; j += 1) for (let i = 0; i < m; i += 1) B[j * m + i] = curve(A, n, i * k, j * k);
  return B;
}
/** A line of places a step apart, softened. */
function soften(P, times) {
  for (let t = 0; t < times; t += 1) { const Q = P.map((p) => p.slice()); for (let n = 1; n < P.length - 1; n += 1) for (let c = 0; c < 2; c += 1) P[n][c] = Q[n][c] * 0.5 + (Q[n - 1][c] + Q[n + 1][c]) * 0.25; }
  return P;
}
/** ...and set out again, `step` apart. */
function pace(P, step) {
  const out = [P[0].slice()];
  let left = step;
  for (let n = 1; n < P.length; n += 1) {
    let [a, b] = [P[n - 1], P[n]], L = Math.sqrt(sq(b[0] - a[0]) + sq(b[1] - a[1])), at = 0;
    while (L - at >= left) { at += left; const t = at / L; out.push(a.map((v, c) => lerp(v, b[c], t))); left = step; }
    left -= L - at;
  }
  return out;
}

/** Water cuts only once enough of it has come together to run: about three hectares' worth. */
const runs = (a, least = 3e4) => (a < least ? (a / least) * (a / least) : 1);
/** ...on the valley's own slopes, looked at closer: a hollow of half a hectare gathers rain enough to cut a gully. */
const gully = (a, least = 5e3) => (a < least ? (a / least) * (a / least) : 1);
function wideLand(seed, rock, span, W) {
  let n = HALF, cell = HD, h = new Float32Array(n * n);
  const hardOf = (H, m, c) => (k) => rock.hard((k % m) * c - span / 2, ((k / m) | 0) * c - span / 2, H[k]);
  for (let k = 0; k < n * n; k += 1) { const x = (k % n) * cell, y = ((k / n) | 0) * cell; h[k] = 12 + y * 0.004 + 14 * many(x / 2600, y / 2600, seed + 5, 5); }
  const lift = new Float32Array(n * n);
  for (let k = 0; k < n * n; k += 1) { const x = (k % n) * cell, y = ((k / n) | 0) * cell; lift[k] = 38 * (1 + 0.75 * many(x / 3400, y / 3400, seed + 9, 3)) * smooth((y / span) * 6 + 0.15); }
  let F = makeFlow(n), area = new Float64Array(n * n);
  for (let t = 0; t < 90; t += 1) {
    F.run(h, (k) => k < n); gather(F, n, cell, area);
    const st = told(h, hardOf(h, n, cell), n);
    creep(h, st, n, 5, 0.16);
    wear(F, n, cell, h, area, 0.12, (k) => lift[k], (k) => (runs(area[k], 3e4 * W.sheds) / (0.75 + 1.6 * st[k])) * W.cuts, (k) => 0.6 + 0.5 * W.stands * st[k]);
  }
  h = spread(h, n, WIDE); const liftW = spread(lift, n, WIDE); n = WIDE; cell = WD; F = makeFlow(n); area = new Float64Array(n * n);
  for (let k = 0; k < n * n; k += 1) h[k] += 3 * many((k % n) / 9, ((k / n) | 0) / 9, seed + 13, 3);
  for (let t = 0; t < 9; t += 1) {
    F.run(h, (k) => k < n); gather(F, n, cell, area);
    const st = told(h, hardOf(h, n, cell), n);
    creep(h, st, n, 14, 0.16);
    wear(F, n, cell, h, area, 0.1, (k) => liftW[k], (k) => (runs(area[k], 3e4 * W.sheds) / (0.75 + 1.6 * st[k])) * W.cuts, (k) => 0.62 + 0.9 * W.stands * st[k]);
  }
  return h;
}
const KEPT = path.join ? path.join(__dirname, 'kept') : '', /* (in the browser nothing is kept on a disk) */ stampOf = (...parts) => require('node:crypto').createHash('sha1').update(parts.map(String).join()).digest('hex').slice(0, 8);
function make(seed = 1, say = () => {}, W = HOME) {
  if (W.struck) return ended(other.struck(seed, W, say), W);
  let was = performance.now();
  const took = {}, tick = (name) => { const now = performance.now(); took[name] = Math.round(now - was); say(`${name}: ${took[name]} ms`); was = now; };
  const rock = bedsOf(seed);

  // 1. THE WIDE LAND. Rock rises, unevenly; water cuts it, more where there is more of it and where the stone is soft. All of it runs off over the south edge.
  const span = WIDE * WD, stamp = path.join(KEPT, `wide-${seed}-${stampOf(noise, rnd, bedsOf, makeFlow, creep, gather, wear, spread, runs, wideLand, W.cuts, W.stands, W.sheds)}.bin`);
  let h; // (Kept by itself, for it is the longest piece and the last to change.)
  if (fs.existsSync(stamp)) { const b = fs.readFileSync(stamp); h = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); } else { h = wideLand(seed, rock, span, W); fs.mkdirSync(KEPT, { recursive: true }); fs.writeFileSync(stamp, Buffer.from(h.buffer)); }
  const n = WIDE, cell = WD, F = makeFlow(n), area = new Float64Array(n * n), hardOf = (H, m, c) => (k) => rock.hard((k % m) * c - span / 2, ((k / m) | 0) * c - span / 2, H[k]);
  F.run(h, (k) => k < n); gather(F, n, cell, area);
  tick('rock and its wearing down, 12 km');

  // 2. WHERE THE VALLEY IS. A river a few metres wide (the rain of 14 to 40 square km), sides that rise on both hands, a hard bed standing out of one of them, a stream coming in, slopes to the sun and from it.
  let best = null;
  for (let j = 170; j < n - 170; j += 1) for (let i = 170; i < n - 170; i += 1) {
    const k = j * n + i, a = area[k];
    if (a < 1.4e7 || a > 4e7) continue;
    let [up, dn] = [k, k];
    for (let s = 0; s < 60; s += 1) dn = F.to[dn];
    const way = [(dn % n) - i, ((dn / n) | 0) - j], long = Math.sqrt(way[0] * way[0] + way[1] * way[1]) || 1, side = [-way[1] / long, way[0] / long];
    const rise = [-1, 1].map((s) => { let top = 0; for (let d = 10; d < 70; d += 6) { const z = h[Math.round(j + side[1] * d * s) * n + Math.round(i + side[0] * d * s)] - h[k]; if (z > top) top = z; } return top; });
    let stream = 0;
    for (let b = -50; b <= 50; b += 5) for (let c = -50; c <= 50; c += 5) { const q = area[(j + b) * n + i + c]; if (q > 5e5 && q < 4e6) stream += 1; }
    const mark = Math.min(rise[0], 170) + Math.min(rise[1], 170) - Math.abs(rise[0] + rise[1] - 300) * 0.3 + (Math.abs(way[0]) / long) * 90 + Math.min(stream, 5) * 9 + (rnd(i, j, seed) * 4);
    if (best === null || mark > best.mark) best = { mark, i, j, k, up, a };
  }
  const [ox, oy] = [best.i * WD, best.j * WD]; // (The valley's middle; from here on every place is told from it.)
  tick('finding it');

  // 3. THE RIVERS' LINES, and the floors they have worn wide by wandering: every river of more than 6 square km, wider where its stone is soft.
  const inflow = new Int32Array(n * n).fill(-1);
  for (let o = 0; o < n * n; o += 1) { const k = F.order[o], t = F.to[k]; if (t !== k && (inflow[t] < 0 || area[k] > area[inflow[t]])) inflow[t] = k; }
  const riverOf = (mouth, least) => { const P = []; for (let k = mouth; k >= 0 && area[k] > least; k = inflow[k]) P.push([(k % n) * WD - ox, ((k / n) | 0) * WD - oy, area[k], h[k]]); return P.reverse(); };
  let foot = best.k; while (F.to[foot] !== foot) foot = F.to[foot];
  const main = pace(soften(riverOf(foot, 2.5e6), 14), 8);
  const others = [];
  for (let k = 0; k < n * n; k += 1) if (area[k] > 3e6 && inflow[F.to[k]] !== k && F.to[k] !== k) { const P = riverOf(k, 2.5e6); if (P.length > 12) others.push(pace(soften(P, 14), 8)); }
  for (const P of [main, ...others]) for (let m = P.length - 2; m >= 0; m -= 1) P[m][3] = Math.max(P[m][3], P[m + 1][3] + 0.002 * 8);
  for (let t = 0; t < 40; t += 1) for (let m = 1; m < main.length - 1; m += 1) main[m][3] = (main[m - 1][3] + main[m + 1][3]) / 2; // (A river evens out its fall.)
  const wideAt = (p) => { const s = clamp(rock.hard(p[0] + ox - span / 2, p[1] + oy - span / 2, p[3])); return Math.sqrt(p[2]) * 0.0165 * (1.25 - 0.45 * s) * (1 + 0.55 * noise(p[0] / 420, p[1] / 420, seed + 23)); };
  /** The floor: no higher than the river there and a little rise away from it. */
  const plane = (H, m, c, x0, y0, P, down) => {
    const low = new Float32Array(m * m).fill(1e9);
    for (const p of P) {
      const w = wideAt(p), r = w + 40, [ci, cj] = [(p[0] - x0) / c, (p[1] - y0) / c], R = Math.ceil(r / c);
      for (let j = Math.max(0, Math.floor(cj) - R); j <= Math.min(m - 1, cj + R); j += 1) for (let i = Math.max(0, Math.floor(ci) - R); i <= Math.min(m - 1, ci + R); i += 1) {
        const dx = (i - ci) * c, dy = (j - cj) * c, d = Math.sqrt(dx * dx + dy * dy);
        if (d > r) continue;
        const z = p[3] - down + d * 0.012 + (d > w ? (d - w) * 0.55 : 0), k = j * m + i;
        if (z < low[k]) low[k] = z;
      }
    }
    for (let k = 0; k < m * m; k += 1) if (low[k] < H[k]) { H[k] = low[k]; }
  };
  for (const P of [main, ...others]) plane(h, n, WD, -ox, -oy, P, 0);
  if (W.frozen) other.trough(h, n, WD, -ox, -oy, [main, ...others], W);
  for (let t = 0; t < 2; t += 1) { F.run(h, (k) => k < n); const hard = hardOf(h, n, cell); wear(F, n, cell, h, area, 0.0, () => 0, () => 0, (k) => 0.62 + 0.8 * W.stands * hard(k)); }
  tick('the rivers and their floors');

  // 4. THE VALLEY'S ROCK, 2 m a column: the same land, rougher, worn again where the small waters run; a hard bed stands as a face, soft stone lies back.
  const m = MID, x0 = -FINE / 2, mid = new Float32Array(m * m), toW = (x) => (x + ox) / WD, toWy = (y) => (y + oy) / WD;
  for (let j = 0; j < m; j += 1) for (let i = 0; i < m; i += 1) {
    const x = x0 + i * MD, y = x0 + j * MD, rim = smooth(Math.min(i, j, m - 1 - i, m - 1 - j) / 60);
    mid[j * m + i] = curve(h, n, toW(x), toWy(y)) + rim * (3.4 * many(x / 46, y / 46, seed + 31, 4));
  }
  const base = mid.slice(), FM = makeFlow(m), am = new Float64Array(m * m), edge = (k) => { const i = k % m, j = (k / m) | 0; return i === 0 || j === 0 || i === m - 1 || j === m - 1; };
  const inWindow = (p) => Math.abs(p[0]) < FINE / 2 && Math.abs(p[1]) < FINE / 2;
  const reach = main.filter(inWindow);
  // (What the wide land's waters bring in over the hem.)
  const bring = new Map();
  for (let k = 0; k < n * n; k += 1) { const t = F.to[k]; const px = (k % n) * WD - ox, py = ((k / n) | 0) * WD - oy, qx = (t % n) * WD - ox, qy = ((t / n) | 0) * WD - oy; const H2 = FINE / 2 - 4; if (Math.max(Math.abs(px), Math.abs(py)) > H2 && Math.max(Math.abs(qx), Math.abs(qy)) <= H2) { const q = Math.round((qy - x0) / MD) * m + Math.round((qx - x0) / MD); bring.set(q, (bring.get(q) ?? 0) + area[k]); } }
  const stoneAt = (H) => (k) => rock.hard(x0 + (k % m) * MD + ox - span / 2, x0 + ((k / m) | 0) * MD + oy - span / 2, H[k]);
  for (let t = 0; t < 7; t += 1) {
    FM.run(mid, edge); gather(FM, m, MD, am, (a) => { for (const [q, v] of bring) a[q] += v; });
    const st = told(mid, stoneAt(mid), m);
    wear(FM, m, MD, mid, am, 0.06, () => 0, (k) => (gully(am[k], 5e3 * W.sheds) / (0.75 + 2.2 * st[k])) * W.cuts, () => 1e9, edge);
    plane(mid, m, MD, x0, x0, reach, 3.2); // (The rock floor lies some metres under the river: what it has laid down fills that.)
    creep(mid, st, m, 26, 0.045, MD, W.stands);
  }
  for (let j = 0; j < m; j += 1) for (let i = 0; i < m; i += 1) { const k = j * m + i, rim = smooth((Math.min(i, j, m - 1 - i, m - 1 - j) - 4) / 60); mid[k] = lerp(base[k], mid[k], rim); }
  tick('the valley\'s own rock, 2 m');

  // 5. WHAT FALLS: a face steeper than its debris can lie sheds stones; they slide until they lie at their own angle (0.7: 35 degrees), a cone under the face.
  const loose = new Float32Array(m * m), steepOf = (H, k) => { const dx = (H[k + 1] - H[k - 1]) / (2 * MD), dy = (H[k + m] - H[k - m]) / (2 * MD); return Math.sqrt(dx * dx + dy * dy); };
  const face = new Uint8Array(m * m);
  for (let j = 2; j < m - 2; j += 1) for (let i = 2; i < m - 2; i += 1) { const k = j * m + i; if (steepOf(mid, k) > 1.05) face[k] = 1; }
  {
    for (let k = 0; k < m * m; k += 1) if (face[k]) loose[k] = 1.5 + 2.2 * rnd(k, seed, 41);
    // (From the highest place to the lowest, so in one going over a stone comes all its way down.)
    for (let t = 0; t < 130; t += 1) for (let o = m * m - 1; o >= 0; o -= 1) {
      const k = FM.order[o];
      if (loose[k] < 0.02) continue;
      const i = k % m, j = (k / m) | 0;
      if (i < 2 || j < 2 || i > m - 3 || j > m - 3) continue;
      const z = mid[k] + loose[k];
      let [to, top] = [-1, 0.7];
      for (let d = 0; d < 8; d += 1) { const q = k + DI[d] + DJ[d] * m, s = (z - mid[q] - loose[q]) / (d & 1 ? MD * ROOT2 : MD); if (s > top) { top = s; to = q; } }
      if (to < 0) continue;
      const far = Math.abs(to - k) === 1 || Math.abs(to - k) === m ? MD : MD * ROOT2, move = Math.min(loose[k], ((top - 0.7) * far) / 2);
      loose[k] -= move; loose[to] += move;
    }
  }
  tick('what falls from the faces');

  // 6. THE VALLEY, 1 m a column. R: the top of the rock; G: of the gravel on it; S: of the sand; Z: of the soil, the ground itself.
  const f = FINE, share = (type) => new type(new SharedArrayBuffer(f * f * type.BYTES_PER_ELEMENT));
  const [R, G, S, Z] = [0, 0, 0, 0].map(() => share(Float32Array)), worn = share(Uint8Array), wet = share(Uint8Array), sun = share(Uint8Array), snow = share(Uint8Array);
  for (let j = 0; j < f; j += 1) for (let i = 0; i < f; i += 1) { const k = j * f + i; R[k] = curve(mid, m, i / 2, j / 2); G[k] = S[k] = Z[k] = R[k] + line(loose, m, i / 2, j / 2); }
  // THE RIVER WANDERS on the floor it has worn: it eats its outer bank and leaves gravel at the inner one; in flood it lays sand by its side and mud farther off.
  const level = new Float32Array(f * f).fill(-1e9), WIDEH = Math.max(3.6, Math.sqrt(best.a) * 0.00088); // (Half its width, bank to bank: by the root of its water.)
  let line0 = pace(reach.map((p) => p.slice()), 6);
  {
    const near = new Float32Array(f * f).fill(1e9); // (How high the river runs beside each place of the floor.)
    for (const p of line0) { const w = wideAt(p) + 26; const [ci, cj, r] = [p[0] - x0, p[1] - x0, Math.ceil(w)]; for (let j = Math.max(0, Math.floor(cj - r)); j < Math.min(f, cj + r); j += 1) for (let i = Math.max(0, Math.floor(ci - r)); i < Math.min(f, ci + r); i += 1) { const d = sq(i - ci) + sq(j - cj), k = j * f + i; if (d < w * w && d < near[k]) { near[k] = d; level[k] = p[3]; } } }
  }
  evenLevel(level, f);
  const HB = 1.35; // (How deep its bed is cut into the floor: from low water to the brim.)
  const inside = (i, j) => i > 1 && j > 1 && i < f - 2 && j < f - 2;
  // (First what older rivers left: gravel over the rock floor, then sand and mud, uneven.)
  for (let j = 2; j < f - 2; j += 1) for (let i = 2; i < f - 2; i += 1) { const k = j * f + i; if (level[k] < -1e8) continue; const x = x0 + i, y = x0 + j, top = level[k] + 0.9 + 0.35 * many(x / 38, y / 38, seed + 51, 3); if (Z[k] < top - 0.3) { G[k] = Math.max(G[k], top - 0.75 + 0.3 * noise(x / 21, y / 21, seed + 53)); S[k] = Math.max(G[k], top - 0.42 + 0.2 * noise(x / 15, y / 15, seed + 54)); Z[k] = Math.max(S[k], top); worn[k] = 255; } }
  let P = line0.map((p) => ({ x: p[0], y: p[1] })), bends = [];
  const STEPS = 460;
  const measure = () => { // (How sharply it bends, felt some way downstream of where it does.)
    let felt = 0; bends = P.map((p, q) => { if (q === 0 || q === P.length - 1) return 0; const a = P[q - 1], b = P[q + 1], ux = p.x - a.x, uy = p.y - a.y, vx = b.x - p.x, vy = b.y - p.y, L = Math.sqrt((ux * ux + uy * uy) * (vx * vx + vy * vy)) || 1, c = (ux * vy - uy * vx) / L / 6; felt = felt * 0.82 + c * 0.18; return felt * 2.4 - c; });
  };
  const levelAt = (x, y) => level[clamp(Math.round(y - x0), 0, f - 1) * f + clamp(Math.round(x - x0), 0, f - 1)];
  let old = P.map((p) => ({ ...p })); // (where a cut-off arm was left)
  const arms = [];
  for (let t = 0; t < STEPS; t += 1) {
    measure();
    const Q = P.map((p, q) => {
      if (q < 6 || q > P.length - 7) return p;
      const a = P[q - 1], b = P[q + 1], L = Math.sqrt(sq(b.x - a.x) + sq(b.y - a.y)) || 1, nx = -(b.y - a.y) / L, ny = (b.x - a.x) / L;
      // (Turning left it moves right, and the other way about; a high or a rocky bank hardly gives.)
      const way = bends[q] > 0 ? -1 : 1, ex = p.x + nx * way * (WIDEH + 2), ey = p.y + ny * way * (WIDEH + 2), k = clamp(Math.round(ey - x0), 1, f - 2) * f + clamp(Math.round(ex - x0), 1, f - 2), lv = levelAt(p.x, p.y);
      const high = Z[k] - lv, stone = R[k] - lv, give = level[k] < -1e8 ? 0 : 1 / (1 + Math.max(0, high - 1.4) * 2.5 + Math.max(0, stone + 0.5) * 9), ends = smooth((Math.min(q, P.length - 1 - q) - 6) / 14);
      const go = clamp(-bends[q] * 17 * give * ends, -0.55, 0.55) + 0.04 * ends * noise(q / 9 + t * 0.02, t / 60, seed + 61);
      return { x: p.x + nx * go, y: p.y + ny * go };
    });
    P = pace(soften(Q.map((p) => [p.x, p.y]), t % 3 === 0 ? 1 : 0), 6).map((p) => ({ x: p[0], y: p[1] }));
    { const e = Q[Q.length - 1], l = P[P.length - 1]; if (sq(e.x - l.x) + sq(e.y - l.y) > 9) P.push({ ...e }); else P[P.length - 1] = { ...e }; }
    // (Where two bends meet the river takes the short way.)
    for (let a = 0; a < P.length; a += 1) for (let b = P.length - 1; b > a + 6; b -= 1) if (sq(P[a].x - P[b].x) + sq(P[a].y - P[b].y) < sq(WIDEH * 1.5)) { arms.push({ t, P: P.slice(a, b + 1) }); P.splice(a + 1, b - a - 1); break; }
    measure();
    // It cuts and lays down.
    const done = t === STEPS - 1;
    for (let q = 1; q < P.length - 1; q += 1) {
      const p = P[q], a = P[q - 1], b = P[q + 1], L = Math.sqrt(sq(b.x - a.x) + sq(b.y - a.y)) || 1, tx = (b.x - a.x) / L, ty = (b.y - a.y) / L, turn = clamp(-bends[q] * 34, -1, 1), lv = levelAt(p.x, p.y);
      if (lv < -1e8) continue;
      const r = Math.ceil(WIDEH + 3), ci = Math.round(p.x - x0), cj = Math.round(p.y - x0);
      for (let j = cj - r; j <= cj + r; j += 1) for (let i = ci - r; i <= ci + r; i += 1) {
        if (!inside(i, j)) continue;
        const dx = x0 + i - p.x, dy = x0 + j - p.y, along = dx * tx + dy * ty;
        if (along > 3.2 || along < -3.2) continue;
        const e = ((-dx * ty + dy * tx) / WIDEH) * (turn < 0 ? -1 : 1), z = lv - bedOf(e, Math.abs(turn)), k = j * f + i;
        if (e < -1.5 || e > 1) continue;
        if (Z[k] > z) { Z[k] = z; if (S[k] > z) S[k] = z; if (G[k] > z) G[k] = z; if (R[k] > z) R[k] = z; } else if (e < 1 && !done && Z[k] < z) { G[k] = S[k] = Z[k] = z; worn[k] = 255; }
      }
    }
    if (t % 6 === 5 && !done) { // Floods, and what they leave.
      const far = new Float32Array(f * f).fill(1e9), list = [];
      for (const p of P) { const ci = Math.round(p.x - x0), cj = Math.round(p.y - x0); for (let j = Math.max(2, cj - 44); j < Math.min(f - 2, cj + 44); j += 1) for (let i = Math.max(2, ci - 44); i < Math.min(f - 2, ci + 44); i += 1) { const k = j * f + i, d = sq(i - ci) + sq(j - cj); if (far[k] > 1e8) list.push(k); if (d < far[k]) far[k] = d; } }
      for (const k of list) {
        const d = Math.sqrt(far[k]);
        if (d < WIDEH + 0.5 || level[k] < -1e8) continue;
        const x = k % f, y = (k / f) | 0, room = level[k] + HB + 0.25 * noise(x / 13, y / 13, seed + 63) - Z[k];
        if (room <= 0) continue;
        const sand = clamp(1.25 - d / 16) * 0.05 * room, mud = 0.045 * room * clamp((d - WIDEH - 3.5) / 9, 0, 1);
        // (Sand falls first and near; it lies under the mud of the same flood, and both are told by their sum.)
        S[k] += Z[k] - S[k] < 0.12 ? sand : 0; Z[k] = Math.max(Z[k], S[k]) + mud; worn[k] = 255;
      }
    }
  }
  // (Its banks as they stand now are cut to the hand's breadth when they are asked for (land.cjs): the columns under them get back the layers that lie just behind, or they would be missing where the edge runs through a column.)
  measure();
  {
    const old = [R, G, S, Z].map((A) => A.slice()), done = new Map();
    for (let q = 2; q < P.length - 2; q += 1) {
      const p = P[q], a = P[q - 1], b = P[q + 1], L = Math.sqrt(sq(b.x - a.x) + sq(b.y - a.y)) || 1, nx = -(b.y - a.y) / L, ny = (b.x - a.x) / L, turn = clamp(-bends[q] * 34, -1, 1), r = Math.ceil(WIDEH + 3), ci = Math.round(p.x - x0), cj = Math.round(p.y - x0);
      for (let j = cj - r; j <= cj + r; j += 1) for (let i = ci - r; i <= ci + r; i += 1) {
        if (!inside(i, j)) continue;
        const dx = x0 + i - p.x, dy = x0 + j - p.y, n = dx * nx + dy * ny, along = dy * nx - dx * ny, side = n > 0 ? 1 : -1, outer = turn < 0 ? -1 : 1, k = j * f + i, d = Math.abs(n);
        if (Math.abs(along) > 3.4 || d < WIDEH * 0.45 || d > WIDEH + 1.6 || (side !== outer && Math.abs(turn) > 0.25)) continue;
        if (done.has(k) && done.get(k) <= Math.abs(along)) continue;
        done.set(k, Math.abs(along)); const go = (WIDEH + 2.3 - d) * side, X = i + nx * go, Y = j + ny * go; [R, G, S, Z].forEach((A, m) => { A[k] = line(old[m], f, X, Y); }); worn[k] = 255;
      }
    }
  }
  tick('the river wandering, cutting and laying down');

  // 7. The river as it runs now: its line a metre a step, its bends, how deep, and how high its water stands. A shallow holds the pool above it up.
  measure();
  const reaches = [];
  {
    const bent = P.map((p, q) => [p.x, p.y, clamp(-bends[q] * 34, -1, 1), Math.max(levelAt(p.x, p.y), -1e8)]);
    for (let t = 0; t < 3; t += 1) for (let q = 1; q < bent.length - 1; q += 1) bent[q][2] = (bent[q - 1][2] + 2 * bent[q][2] + bent[q + 1][2]) / 4;
    for (let t = 0; t < 30; t += 1) for (let q = 1; q < bent.length - 1; q += 1) bent[q][3] = (bent[q - 1][3] + bent[q + 1][3]) / 2;
    const C = pace(bent, 1), bed = C.map((c, q) => { const pool = smooth((Math.abs(c[2]) - 0.12) / 0.6); return { ...{ x: c[0], y: c[1], turn: c[2] }, bed: c[3] - 0.26 - 1.35 * pool + 0.1 * noise(q / 17, 0.5, seed + 65) }; });
    let ws = bed[bed.length - 1].bed + 0.4;
    for (let q = bed.length - 1; q >= 0; q -= 1) { ws = Math.max(ws + 0.0004, bed[q].bed + 0.24); bed[q].ws = ws; }
    for (let t = 0; t < 4; t += 1) for (let q = 1; q < bed.length - 1; q += 1) bed[q].ws = (bed[q - 1].ws + 2 * bed[q].ws + bed[q + 1].ws) / 4;
    reaches.push({ name: 'river', half: WIDEH, P: bed.map((c, q) => ({ x: c.x, y: c.y, turn: c.turn, ws: c.ws, deep: Math.max(0.2, c.ws - c.bed), fall: q > 2 && q < bed.length - 3 ? clamp((bed[q - 3].ws - bed[q + 3].ws) / 6, 0, 0.2) : 0 })) });
  }
  // THE SIDE STREAMS: from where a gully of the valley's own holds water enough, down over the ground as it lies now, to the river.
  {
    const g = new Float32Array(m * m);
    for (let j = 0; j < m; j += 1) for (let i = 0; i < m; i += 1) g[j * m + i] = Z[Math.min(f - 1, j * 2) * f + Math.min(f - 1, i * 2)];
    const isRiver = new Uint8Array(m * m);
    for (const c of reaches[0].P) { const q = clamp(Math.round((c.y - x0) / 2), 0, m - 1) * m + clamp(Math.round((c.x - x0) / 2), 0, m - 1); g[q] = Math.min(g[q], c.ws - 0.6); isRiver[q] = 1; }
    FM.run(g, (k) => edge(k) || isRiver[k] === 1); gather(FM, m, MD, am, (a) => { for (const [q, v] of bring) if (v < 8e6) a[q] += v; });
    const tops = [], big = new Int32Array(m * m).fill(-1);
    for (let o = 0; o < m * m; o += 1) { const k = FM.order[o], t = FM.to[k]; if (t !== k && am[k] > 1.6e5 && (big[t] < 0 || am[k] > am[big[t]])) big[t] = k; }
    for (let k = 0; k < m * m; k += 1) if (isRiver[k] && big[k] >= 0 && !isRiver[big[k]]) tops.push(big[k]);
    tops.sort((a, b) => am[b] - am[a]);
    for (const top of tops.slice(0, 6)) {
      const Q = []; for (let k = top; k >= 0; k = big[k]) Q.push([x0 + (k % m) * 2, x0 + ((k / m) | 0) * 2, FM.full[k], am[k]]);
      if (Q.length < 40) continue;
      Q.reverse(); Q.push([x0 + (FM.to[top] % m) * 2, x0 + ((FM.to[top] / m) | 0) * 2, g[FM.to[top]] + 0.6, am[top]]);
      for (let t = 0; t < 12; t += 1) for (let q = 1; q < Q.length - 1; q += 1) for (let c = 0; c < 3; c += 1) Q[q][c] = (Q[q - 1][c] + 2 * Q[q][c] + Q[q + 1][c]) / 4;
      const half = clamp(Math.sqrt(Q[Q.length - 1][3]) * 0.0009, 0.35, 1.6), C = pace(Q, 1);
      let ws = C[C.length - 1][2];
      const W = C.map(() => 0); for (let q = C.length - 1; q >= 0; q -= 1) { ws = Math.max(ws + 0.0005, C[q][2] - 0.28 - half * 0.12); W[q] = q > C.length - 6 ? C[C.length - 1][2] : ws; }
      reaches.push({ name: 'stream', half, P: C.map((c, q) => ({ x: c[0], y: c[1], turn: 0.25 * noise(q / 11, half, seed + 67), ws: W[q], deep: 0.1 + half * 0.13 + 0.08 * noise(q / 5, half, seed + 68), fall: q > 2 && q < C.length - 3 ? clamp((W[q - 3] - W[q + 3]) / 6, 0, 0.6) : 0 })) });
    }
    // The other rivers of the wide land, and this one beyond its valley: their lines alone.
    const outer = (P, name) => { const C = pace(soften(P.map((p) => p.slice()), 6), 4); if (C.length > 20) reaches.push({ name, half: clamp(Math.sqrt(C[C.length >> 1][2]) * 0.00088, 1.5, 9), P: C.map((c, q) => ({ x: c[0] + (q > 8 && q < C.length - 9 ? 26 * noise(q / 22, 3.5, seed + 69) : 0), y: c[1] + (q > 8 && q < C.length - 9 ? 26 * noise(q / 22, 9.5, seed + 69) : 0), turn: 0, ws: c[3], deep: 0.7, fall: 0.01 })) }); };
    const first = main.findIndex(inWindow), last = main.length - 1 - main.slice().reverse().findIndex(inWindow);
    outer(main.slice(0, first + 1), 'above'); outer(main.slice(last), 'below');
    for (const P of others) if (!P.some(inWindow)) outer(P, 'other');
  }
  tick('the river as it is, and the streams');

  // 8. SOIL, where it can lie: thick in hollows and on gentle ground, none on faces; the older the ground the more. WET: by how much ground drains through a place and how flat it is, and how near the water it lies.
  {
    const g = new Float32Array(m * m);
    for (let j = 0; j < m; j += 1) for (let i = 0; i < m; i += 1) g[j * m + i] = Z[Math.min(f - 1, j * 2) * f + Math.min(f - 1, i * 2)];
    other.rills(am, g, m, R, G, S, Z, W); for (let j = 0; j < m; j += 1) for (let i = 0; i < m; i += 1) g[j * m + i] = Z[Math.min(f - 1, j * 2) * f + Math.min(f - 1, i * 2)];
    const wetM = new Float32Array(m * m), soil = new Float32Array(m * m), sunM = new Float32Array(m * m), blur = g.slice();
    for (let t = 0; t < 8; t += 1) { const b = blur.slice(); for (let k = m + 1; k < m * m - m - 1; k += 1) blur[k] = (b[k] * 4 + b[k - 1] + b[k + 1] + b[k - m] + b[k + m]) / 8; }
    for (let j = 1; j < m - 1; j += 1) for (let i = 1; i < m - 1; i += 1) {
      const k = j * m + i, dx = (blur[k + 1] - blur[k - 1]) / 4, dy = (blur[k + m] - blur[k - m]) / 4, s = Math.sqrt(dx * dx + dy * dy), hollow = blur[k] - g[k];
      soil[k] = clamp(1.3 - s / 0.8) * (0.55 + 0.5 * clamp(hollow * 1.6 + 0.2, -0.6, 1.2)) * clamp(0.85 - loose[k] * 1.4, 0, 1);
      // (The sun over a year, from the south, half way up: how much of it a slope that lies so gets, 1 for level ground.)
      const L = Math.sqrt(1 + s * s); sunM[k] = clamp(((1 + dy * 1.15) / L) * 0.5, 0, 1);
      const a = Math.sqrt(am[k]) / (4 + 160 * s); wetM[k] = clamp(a * 1.1) * 0.75;
    }
    // (Water in the ground spreads to both sides of where it runs.)
    for (let t = 0; t < 7; t += 1) { const b = wetM.slice(); for (let k = m + 1; k < m * m - m - 1; k += 1) wetM[k] = (b[k] * 2 + b[k - 1] + b[k + 1] + b[k - m] + b[k + m]) / 6; }
    for (let j = 1; j < f - 1; j += 1) for (let i = 1; i < f - 1; i += 1) {
      const k = j * f + i, x = x0 + i, y = x0 + j, floor = level[k] > -1e8 && Z[k] - level[k] < 2.4 && worn[k] > 0;
      const o = line(soil, m, i / 2, j / 2) * (0.8 + 0.5 * many(x / 9, y / 9, seed + 81, 3));
      if (!floor && o > 0.02) Z[k] += o * 0.9; // (On the floor the river's own mud is the soil.)
      const over = level[k] > -1e8 ? clamp(1.15 - (Z[k] - level[k]) / 1.25) : 0, s = line(sunM, m, i / 2, j / 2);
      sun[k] = Math.round(255 * s);
      wet[k] = Math.round(255 * clamp(Math.max(line(wetM, m, i / 2, j / 2), over * 0.95) + 0.34 - (s - 0.42) * 1.15 + 0.12 * many(x / 24, y / 24, seed + 83, 3)));
      // (Snow, last winter's: high up, in hollows turned from the sun.)
      snow[k] = Math.round(100 * clamp((Z[k] - (best.a > 0 ? line0[0][3] : 0) - 215) / 90 + (0.42 - s) * 2.2 + line(blur, m, i / 2, j / 2) - line(g, m, i / 2, j / 2) - 1.1, 0, 1.5));
    }
    // (A cut-off arm lies low and wet.)
    for (const a of arms) for (const p of a.P) for (let dj = -6; dj <= 6; dj += 1) for (let di = -6; di <= 6; di += 1) { const i = Math.round(p.x - x0) + di, j = Math.round(p.y - x0) + dj; if (inside(i, j) && di * di + dj * dj < 34) wet[j * f + i] = Math.max(wet[j * f + i], 215); }
  }
  tick('soil, wetness, sun');

  // 9. STONES THAT ROLLED: single great ones broken from the faces, down the steepest way until the ground is too flat to keep them going; the bigger the farther.
  const rolled = [];
  {
    const from = []; for (let k = 0; k < m * m; k += 1) if (face[k] && rnd(k, seed, 91) < 0.35) from.push(k);
    for (let q = 0; q < Math.min(5200, from.length); q += 1) {
      const k = from[Math.floor(rnd(q, seed, 92) * from.length)], a = rnd(q, seed, 93), size = (0.45 + 2.3 * a * a * a * a) * W.blocks;
      let x = x0 + (k % m) * 2 + rnd(q, seed, 94) * 2, y = x0 + ((k / m) | 0) * 2 + rnd(q, seed, 95) * 2, vx = 0, vy = 0;
      for (let t = 0; t < 600; t += 1) {
        const u = clamp((x - x0), 3, f - 4), v = clamp((y - x0), 3, f - 4), gx = (line(Z, f, u + 1.5, v) - line(Z, f, u - 1.5, v)) / 3, gy = (line(Z, f, u, v + 1.5) - line(Z, f, u, v - 1.5)) / 3;
        const drag = 0.5 / (0.6 + 0.4 * size) + 0.12 * rnd(q, t, 96);
        vx += -gx * 1.2 + (rnd(q, t, 97) - 0.5) * 0.35; vy += -gy * 1.2 + (rnd(q, t, 98) - 0.5) * 0.35;
        const V = Math.sqrt(vx * vx + vy * vy) || 1, W = clamp(V - drag, 0, 5); vx *= W / V; vy *= W / V; x += vx * 0.5; y += vy * 0.5;
        if (W === 0 && t > 3) break;
      }
      if (Math.abs(x) < FINE / 2 - 4 && Math.abs(y) < FINE / 2 - 4) rolled.push(x, y, size, q);
    }
  }
  tick('stones that rolled');

  // 10. THE WIDE LAND'S SKIN, by the same causes, coarser: how much soil, how wet, how much sun.
  const wide = { Z: new Float32Array(new SharedArrayBuffer(n * n * 4)), soil: new Uint8Array(new SharedArrayBuffer(n * n)), wet: new Uint8Array(new SharedArrayBuffer(n * n)), sun: new Uint8Array(new SharedArrayBuffer(n * n)), snow: new Uint8Array(new SharedArrayBuffer(n * n)) };
  wide.Z.set(h);
  for (let j = 1; j < n - 1; j += 1) for (let i = 1; i < n - 1; i += 1) {
    const k = j * n + i, dx = (h[k + 1] - h[k - 1]) / (2 * WD), dy = (h[k + n] - h[k - n]) / (2 * WD), s = Math.sqrt(dx * dx + dy * dy), L = Math.sqrt(1 + s * s), su = clamp(((1 + dy * 1.15) / L) * 0.5);
    wide.soil[k] = Math.round(255 * clamp(1.3 - s / 0.8) * 0.6); wide.sun[k] = Math.round(255 * su); wide.wet[k] = Math.round(255 * clamp(clamp((Math.sqrt(area[k]) / (12 + 500 * s)) * 1.1) * 0.6 + 0.34 - (su - 0.42) * 1.15));
    wide.snow[k] = Math.round(100 * clamp((h[k] - line0[0][3] - 215) / 90 + (0.42 - su) * 2.2 - 1.1, 0, 1.5));
  }
  tick('the wide land\'s skin');
  // (Its greatest face, for the checks: where the most rock stands steep.)
  let front = [0, 0, 0]; for (let j = 200; j < m - 200; j += 10) for (let i = 200; i < m - 200; i += 10) { let s = 0; for (let b = -12; b <= 12; b += 3) for (let a = -12; a <= 12; a += 3) s += face[(j + b) * m + i + a]; if (s > front[0]) front = [s, x0 + i * 2, x0 + j * 2]; }
  const L = other.after({ face: [front[1], front[2]], seed, ox, oy, span, R, G, S, Z, worn, wet, sun, snow, wide, reaches, rolled: Float64Array.from(rolled), arms: arms.length, took, water: best.a, floorZ: line0[line0.length >> 1][3], main }, W); tick('what came over it');
  return ended(L, W);
}
/** (A valley knows which world it is of.) */
const ended = (L, W) => { delete L.main; L.knobs = Object.fromEntries(Object.keys(PLACES.wet).concat('planet').filter((k) => W[k] !== undefined).map((k) => [k, W[k]])); L.knobs.key = W.key; if (L.path === L.reaches[0]?.P) delete L.path; return L; };
/** Where two stretches of the river are as near as each other, each would have the floor at its own height, and a step would cross the meadow: the height goes over from one to the other, over some sixty metres. */
function evenLevel(level, f) {
  const c = 8, n = f / c, A = new Float32Array(n * n).fill(-1e9); for (let j = 0; j < n; j += 1) for (let i = 0; i < n; i += 1) { let [s, m] = [0, 0]; for (let b = 1; b < c; b += 3) for (let a = 1; a < c; a += 3) { const v = level[(j * c + b) * f + i * c + a]; if (v > -1e8) { s += v; m += 1; } } if (m) A[j * n + i] = s / m; }
  // (First a rim of it round about, so the edge has something to be even with.)
  for (let t = 0; t < 34; t += 1) { const B = A.slice(); for (let j = 1; j < n - 1; j += 1) for (let i = 1; i < n - 1; i += 1) { const k = j * n + i, own = B[k] > -1e8; if (!own && t > 1) continue; let [s, m] = own ? [B[k], 1] : [0, 0]; for (const o of [1, -1, n, -n]) if (B[k + o] > -1e8) { s += B[k + o]; m += 1; } if (m) A[k] = s / m; } }
  for (let j = 0; j < f; j += 1) for (let i = 0; i < f; i += 1) { const k = j * f + i; if (level[k] < -1e8) continue; const x = clamp((i - 3.5) / c, 0, n - 1.01), y = clamp((j - 3.5) / c, 0, n - 1.01), a = x | 0, b = y | 0, q = b * n + a; if (Math.min(A[q], A[q + 1], A[q + n], A[q + n + 1]) > -1e8) level[k] = line(A, n, x, y); }
}
/** How far under the low water the bed lies, `e` across it (-1 its inner edge, 1 its outer) where it bends by `b` (0 to 1), before its depth: a bend is deep outside and rises to a bank of gravel inside. In metres, for a bed of its middle size. */
function bedOf(e, b) {
  const straight = 0.26 * (1 - 1.25 * e * e), bend = e < 0.62 ? (e + 0.3) * 1.2 : 1.1 * (1 - (e - 0.62) * 0.9);
  return straight + (bend - straight) * smooth(b * 1.4);
}

// ---- Kept on disk between runs (made from the number alone, so it may always be thrown away).
/** Where a valley made by these very causes is kept; made first if it is not there. */
const nameOf = (seed, W) => path.join(KEPT, `${seed}-${W.key || 'own'}-${require('node:crypto').createHash('sha1').update(fs.readFileSync(__filename)).update(fs.readFileSync(path.join(__dirname, 'num.cjs'))).update(fs.readFileSync(path.join(__dirname, 'quick', 'make.cjs'))).update(fs.readFileSync(path.join(__dirname, 'quick', 'sums.wasm.cjs'))).update(fs.readFileSync(path.join(__dirname, 'other.cjs'))).update(JSON.stringify(W)).digest('hex').slice(0, 10)}.bin`);
const keptFile = (seed, W = HOME) => { const f = nameOf(seed, W); if (!fs.existsSync(f)) kept(seed, undefined, W); return f; };
/** A valley written down as one row of bytes. */
function save(L, file) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const big = [L.R, L.G, L.S, L.Z, L.worn, L.wet, L.sun, L.snow, L.stuff, L.wide.Z, L.wide.soil, L.wide.wet, L.wide.sun, L.wide.snow], head = Buffer.from(JSON.stringify({ ...L, R: 0, G: 0, S: 0, Z: 0, worn: 0, wet: 0, sun: 0, snow: 0, stuff: 0, wide: 0, rolled: [...L.rolled] }));
    const fd = fs.openSync(`${file}.part`, 'w'), len = Buffer.alloc(4); len.writeUInt32LE(head.length); fs.writeSync(fd, len); fs.writeSync(fd, head);
    for (const a of big) { const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength); for (let at = 0; at < b.length;) at += fs.writeSync(fd, b, at, Math.min(1 << 26, b.length - at)); }
    fs.closeSync(fd); fs.renameSync(`${file}.part`, file);
}
function kept(seed = 1, say = () => {}, W = HOME) {
  const file = nameOf(seed, W);
  if (!fs.existsSync(file)) {
    const L = require('./quick/make.cjs').make(seed, say, W); save(L, file);
    return L;
  }
  const fd = fs.openSync(file, 'r'), len = Buffer.alloc(4); fs.readSync(fd, len); const head = Buffer.alloc(len.readUInt32LE()); fs.readSync(fd, head);
  const L = JSON.parse(head), take = (type, count) => { const s = new SharedArrayBuffer(count * type.BYTES_PER_ELEMENT), b = Buffer.from(s); for (let at = 0; at < b.length;) at += fs.readSync(fd, b, at, Math.min(1 << 26, b.length - at)); return new type(s); };
  const f = FINE * FINE, n = WIDE * WIDE;
  for (const k of ['R', 'G', 'S', 'Z']) L[k] = take(Float32Array, f);
  for (const k of ['worn', 'wet', 'sun', 'snow', 'stuff']) L[k] = take(Uint8Array, f);
  L.wide = { Z: take(Float32Array, n) }; for (const k of ['soil', 'wet', 'sun', 'snow']) L.wide[k] = take(Uint8Array, n);
  L.rolled = Float64Array.from(L.rolled); fs.closeSync(fd);
  return L;
}
module.exports = { make, ended, evenLevel, kept, keptFile, save, soften, pace, bedsOf, bedOf, makeFlow, WIDE, WD, FINE, HEM };
if (typeof process !== 'undefined' && require.main === module) { const t = performance.now(), W = world(PLACES[process.argv[2]] ?? PLACES.wet), L = kept(PLACES[process.argv[2]] ? W.number : Number(process.argv[2] ?? 1), console.log, W); console.log({ ox: L.ox, oy: L.oy, km2: (L.water / 1e6).toFixed(1), arms: L.arms, reaches: L.reaches.map((r) => `${r.name} ${r.half.toFixed(2)} ${r.P.length}`), rolled: L.rolled.length / 4, ms: Math.round(performance.now() - t) }); }
