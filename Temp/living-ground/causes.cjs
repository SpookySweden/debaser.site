// LIVING GROUND: the causes. Each takes the land as it is and gives it back as it leaves it: rock lifted, rain, ice, wind, salt, coral, and what grows.
const { rng, hash, fbm, smooth, clamp, blur, read, resize, flow, stepOf, DX, DY, DD, layLine } = require('./grid.cjs');

/**
 * RAIN (Braun and Willett's way with the stream power law: a river cuts by how much water it has and how steep it runs). `lift` heights the rock rises a
 * round, `cut` how fast water cuts, `least` the land a trickle needs before it cuts a bed, `lean` the steepest a side can stand (heights a sample),
 * `creep` how soil rounds the tops. `hard(h, i)`: how hard the rock at that height is (1 plain, less = harder). Run coarse to fine.
 */
function rain(h, N, { rounds, lift = 0, cut = 0.5, least = 60, lean = 0.02, creep = 0.1, dx = 1, sea = -Infinity, hard = null, lean2 = null, outlet = null, inflow = null, hold = null, salt = 3, each = null, rain: wets = null, id = null, every = 1 }) {
  // (`every`: the water's way is looked for only so often; between, it runs as it ran.)
  let f = null;
  for (let r = 0; r < rounds; r += 1) {
    if (f === null || r % every === 0) f = flow(h, N, { sea, outlet, inflow, salt: id === null ? salt + r : salt, rain: wets, id });
    const { rec, order, area, filled } = f;
    for (let k = 0; k < order.length; k += 1) {
      const i = order[k];
      const j = rec[i];
      if (j < 0) continue;
      const wet = Math.max(0, area[i] * dx * dx - least);
      const K = cut * (hard === null ? 1 : hard(h[i], i));
      const F = (K * Math.sqrt(wet)) / (stepOf(i, j, N) * dx);
      const rise = lift === 0 ? 0 : typeof lift === 'number' ? lift : lift[i];
      let to = (Math.max(h[i], Math.min(filled[i], h[i] + 0.01)) + rise + F * h[j]) / (1 + F);
      // (No side steeper than its rock can stand: over every lower neighbour, lowest first, so once is enough.)
      const s = (lean2 === null ? lean : lean2(to, i)) * dx;
      const x = i % N, y = (i - x) / N;
      for (let d = 0; d < 8; d += 1) {
        const a = x + DX[d], b = y + DY[d];
        if (a < 0 || b < 0 || a >= N || b >= N) continue;
        const o = h[b * N + a] + s * DD[d];
        if (filled[b * N + a] < filled[i] && to > o) to = o;
      }
      h[i] = hold === null ? to : h[i] + (to - h[i]) * hold[i];
    }
    if (creep > 0) {
      const was = Float32Array.from(h);
      for (let y = 1; y < N - 1; y += 1) for (let x = 1; x < N - 1; x += 1) { const i = y * N + x; if (h[i] <= sea) continue; h[i] += creep * ((was[i - 1] + was[i + 1] + was[i - N] + was[i + N]) / 4 - was[i]); }
    }
    if (each !== null) each(h, f, r);
  }
  return h;
}

/** How high over the water it drains to each place stands: what decides how far roots must reach. */
function overWater(f, h, N, least) {
  const up = new Float32Array(N * N);
  const to = new Float32Array(N * N);
  for (const i of f.order) { if (f.rec[i] < 0 || f.area[i] >= least) to[i] = h[i]; else to[i] = to[f.rec[i]]; up[i] = Math.max(0, h[i] - to[i]); }
  return up;
}

/**
 * ICE: snow over `line` feeds it, below that it melts; it runs down the rivers' own valleys and grinds them wide and round, deepest where two streams of
 * it meet, and leaves a wall of rubble where it ended. Returns how thick it once lay (in flow).
 */
function ice(h, N, { line, feed = 1, melt = 1.6, wide = 0.5, deep = 0.02, round = 0.00011, salt = 5 }) {
  const f = flow(h, N, { salt });
  const { rec, order, filled } = f;
  const q = new Float32Array(N * N);
  for (let k = order.length - 1; k >= 0; k -= 1) {
    const i = order[k];
    q[i] = Math.max(0, q[i] + (h[i] > line ? feed * (h[i] - line) : melt * (h[i] - line)));
    if (rec[i] >= 0) q[rec[i]] += q[i];
  }
  const out = Float32Array.from(h);
  const bed = new Float32Array(N * N);
  // Its bed: under the river's, by how much ice there is, in basins and bars.
  for (const i of order) {
    if (q[i] < 6) continue;
    const j = rec[i];
    const x = i % N, y = (i / N) | 0;
    const basin = 0.55 + 0.75 * fbm(x / 70, y / 70, salt + 40, 2);
    const own = filled[i] - deep * q[i] ** 0.36 * clamp(basin, 0.12, 1.3);
    bed[i] = j >= 0 && q[j] >= 6 ? Math.max(own, bed[j] - 0.05) : own;
  }
  const calm = new Float32Array(N * N);
  for (const i of order) if (q[i] >= 6) { let s = 0, c = 0, a = i; for (let m = 0; m < 14 && a >= 0 && q[a] >= 6; m += 1) { s += bed[a]; c += 1; a = rec[a]; } calm[i] = s / c; }
  for (const i of order) {
    if (q[i] < 6) continue;
    const w = wide * q[i] ** 0.42;
    const R = Math.ceil(w * 2.1);
    const x = i % N, y = (i / N) | 0;
    for (let b = Math.max(0, y - R); b <= Math.min(N - 1, y + R); b += 1) for (let a = Math.max(0, x - R); a <= Math.min(N - 1, x + R); a += 1) {
      const d = Math.hypot(a - x, b - y);
      if (d > R) continue;
      // (A floor nearly flat, sides that steepen: a trough.)
      const side = calm[i] + (d < w ? round * 6 * d * d * (18 / Math.max(6, w)) : round * 6 * w * w * (18 / Math.max(6, w)) + (d - w) * 0.026);
      const j = b * N + a;
      if (side < out[j]) out[j] = side;
    }
  }
  h.set(blur(out, N, 1, 1));
  return q;
}

/** Still water: how deep it stands in the hollows of the land (0 where none). */
function lakes(h, N, { least = 0.006, outlet = null, sea = -Infinity } = {}) {
  const f = flow(h, N, { outlet, sea });
  const deep = new Float32Array(N * N);
  for (let i = 0; i < N * N; i += 1) { const d = f.filled[i] - h[i]; if (d > least) deep[i] = d; }
  return { f, deep };
}

/**
 * WIND (Werner's sand slabs, 1995): a grain is lifted, hops down the wind, and comes to rest more easily on sand than on rock and always in the lee of a
 * dune; no slope stands steeper than sand can. Wind blows toward +x. `sand` slabs a cell to begin with, `rock` in slabs too. All the dunes come by themselves.
 */
function wind(sand, rock, N, { rounds, hop = 5, seed = 9, each = null, turn = null }) {
  const r = rng(seed);
  const top = new Float32Array(N * N);
  for (let i = 0; i < N * N; i += 1) top[i] = sand[i] + rock[i];
  const LEE = 0.8;
  const shaded = (x, y, t) => { for (let k = 1; k < 34; k += 1) { if (top[y * N + ((x - k + N) % N)] - t > k * LEE) return true; } return false; };
  const slide = (i, by) => {
    // Falls to (by 1) or is filled from (by -1) the steepest side.
    for (let go = 0; go < 60; go += 1) {
      const x = i % N, y = (i / N) | 0;
      let best = -1, most = 2.01;
      for (let d = 0; d < 8; d += 1) { const j = ((y + DY[d] + N) % N) * N + ((x + DX[d] + N) % N); const s = (by * (top[i] - top[j])) / DD[d]; if (s > most && (by > 0 || sand[j] > 0)) { most = s; best = j; } }
      if (best < 0) return i;
      i = best;
    }
    return i;
  };
  for (let n = 0; n < rounds; n += 1) {
    const side = turn === null ? 0 : turn(n);
    for (let p = 0; p < N * N; p += 1) {
      const i = Math.floor(r() * N * N);
      if (sand[i] < 1) continue;
      let x = i % N, y = (i / N) | 0;
      if (shaded(x, y, top[i])) continue;
      const from = slide(i, -1);
      if (sand[from] < 1) continue;
      sand[from] -= 1; top[from] -= 1;
      for (let go = 0; go < 40; go += 1) {
        x = (x + hop) % N;
        { const v = r() + side; if (v < 0.22) y = (y + N - 1) % N; else if (v > 0.78) y = (y + 1) % N; }
        const j = y * N + x;
        if (rock[j] > top[i] + 9) { x = (x - hop + N) % N; y = (y + (hash(x, y, n) > 0.5 ? 1 : N - 1)) % N; if (go < 39) continue; }
        if (shaded(x, y, top[y * N + x]) || r() < (sand[y * N + x] > 0 ? 0.6 : 0.35) || go === 39) { const to = slide(y * N + x, 1); sand[to] += 1; top[to] += 1; break; }
      }
    }
    if (each !== null) each(sand, n);
  }
  return sand;
}

/**
 * THIRST (the law behind tiger bush; Lefever and Lejeune, Klausmeier, Rietkerk): a plant shades and softens the ground close to it, so others can start
 * there, and drinks from farther off, uphill first, so none can start there. `wet` 0 to 1 how much rain; `sx, sy` which way is uphill and how much (0 to 1).
 * Comes out as spots, mazes, holes or bands along the slope, by the rain and the slope alone.
 */
function thirst(N, { wet, sx, sy, near = 3, far = 9, rounds = 70, seed = 4, start = null, each = null }) {
  let b = start ?? Float32Array.from({ length: N * N }, (_, i) => clamp(0.5 + 1.3 * fbm((i % N) / (far * 0.9), ((i / N) | 0) / (far * 0.9), seed, 2), 0, 1));
  for (let n = 0; n < rounds; n += 1) {
    const close = blur(b, N, near, 2), wide = blur(b, N, far, 2);
    const next = new Float32Array(N * N);
    for (let y = 0; y < N; y += 1) for (let x = 0; x < N; x += 1) {
      const i = y * N + x;
      const s = Math.hypot(sx[i], sy[i]);
      const push = far * 0.95;
      const w = s < 0.02 ? wide[i] : read(wide, N, x + sx[i] * push, y + sy[i] * push);
      const v = 3.4 * close[i] - 3.4 * w + (wet[i] - 0.5) * 0.9;
      next[i] = b[i] + 0.4 * (smooth(-0.55, 0.55, v) - b[i]);
    }
    b = next;
    if (each !== null) each(b, n);
  }
  return b;
}

/**
 * A DELTA grows: a river's mouth drops its load, the bar in front of it splits it in two (72 degrees apart: Coffey and Shaw 2017), each narrower, each
 * building land on both sides, until it is too small to carry any. Tips keep to open water and die where another has built. `h` gets the new land.
 */
function delta(h, N, { x, y, dir, wide, least, land = 0.014, seed = 6, old = false, spread = 4.2, long = 1 }) {
  const r = rng(seed);
  const built = new Int16Array(N * N).fill(-1);
  const lines = [];
  const tips = [{ x, y, dir, w: wide, left: wide * 16 * long, id: 0, pts: [[x, y, wide]], kin: [0], up: [0], home: dir }];
  let ids = 1;
  const at = (a, b) => (a < 2 || b < 2 || a >= N - 2 || b >= N - 2 ? -1 : (b | 0) * N + (a | 0));
  const open = (t, a) => { let s = 0; for (let k = 3; k < 34; k += 4) { const px = t.x + Math.cos(a) * (k + t.w * 2), py = t.y + Math.sin(a) * (k + t.w * 2); const i = at(px, py); if (i < 0) break; if (built[i] >= 0 && !t.kin.includes(built[i])) break; if (h[i] > 0.03 && built[i] < 0) break; s += 1; } return s; };
  for (let go = 0; go < 4000 && tips.length > 0; go += 1) {
    for (const t of [...tips]) {
      let best = t.dir, most = -1e9;
      for (const off of [-0.34, -0.17, 0, 0.17, 0.34]) { const a = t.dir + off; const v = open(t, a) - Math.abs(off) * 1.4 - Math.abs(Math.atan2(Math.sin(a - t.home), Math.cos(a - t.home))) * 2.4 + r() * 1.6; if (v > most) { most = v; best = a; } }
      t.dir = best;
      t.x += Math.cos(t.dir) * 2; t.y += Math.sin(t.dir) * 2; t.left -= 2;
      const here = at(t.x, t.y);
      const R = t.w * spread + 4;
      t.pts.push([t.x, t.y, t.w]);
      if (here < 0 || (open(t, t.dir) < 1 && t.pts.length > 6)) { tips.splice(tips.indexOf(t), 1); lines.push(t); continue; }
      for (let b = Math.max(0, Math.floor(t.y - R)); b <= Math.min(N - 1, t.y + R); b += 1) for (let a = Math.max(0, Math.floor(t.x - R)); a <= Math.min(N - 1, t.x + R); a += 1) {
        const d = Math.hypot(a - t.x, b - t.y) / (R * (0.86 + 0.3 * fbm(a / 15, b / 15, seed + 3, 2)));
        if (d > 1) continue;
        const i = b * N + a;
        // (High beside the channel where floods drop most, low between.)
        const up = land * (1.25 - d) + 0.0015;
        if (h[i] < up && h[i] < 0.03) { h[i] = up; built[i] = t.id; }
      }
      if (t.left <= 0) {
        tips.splice(tips.indexOf(t), 1); lines.push(t);
        const w = t.w * 0.74;
        if (w < least) continue;
        for (const s of [-1, 1]) { const id = ids++; tips.push({ x: t.x, y: t.y, dir: t.dir + s * (0.56 + 0.16 * r()), home: t.dir + s * 0.5, w: w * (0.88 + 0.24 * r()), left: w * (15 + 12 * r()) * long, id, kin: [...t.kin, id], up: [...t.up, id], pts: [[t.x, t.y, w]] }); }
        // (Two that parted here must not take each other for strangers.)
        const [p, q] = tips.slice(-2); if (p && q) { p.kin.push(q.id); q.kin.push(p.id); }
      }
    }
  }
  return { lines, built, old };
}

/**
 * CRACKS: ground that dries and shrinks splits across its longest way, and every new crack meets an old one square (Bohn 2005: mud, salt, lava all do).
 * Cut again and again until a plate is as small as `size(x, y)`; the first cracks are the widest.
 */
function cracks(fields, N, { size, seed = 2, wide = 2.2, box = null, keep = null }) {
  const r = rng(seed);
  const plates = [];
  const todo = [{ poly: box ?? [[0, 0], [N - 1, 0], [N - 1, N - 1], [0, N - 1]], gen: 0 }];
  while (todo.length > 0) {
    const { poly, gen } = todo.pop();
    let A = 0, cx = 0, cy = 0;
    for (let i = 0; i < poly.length; i += 1) { const [x0, y0] = poly[i], [x1, y1] = poly[(i + 1) % poly.length]; const c = x0 * y1 - x1 * y0; A += c; cx += (x0 + x1) * c; cy += (y0 + y1) * c; }
    A /= 2; cx /= 6 * A; cy /= 6 * A; A = Math.abs(A);
    if (A < 40 || A < size(cx, cy) ** 2 * (0.75 + 0.8 * r())) { plates.push({ poly, x: cx, y: cy, A }); continue; }
    // Across the longest way, a little off the middle. (Where the plate is so bent that a crack would cross it twice, another way is tried.)
    let done = false;
    for (let go = 0; go < 8 && !done; go += 1) {
    let xx = 0, yy = 0, xy = 0;
    for (const [x, y] of poly) { xx += (x - cx) ** 2; yy += (y - cy) ** 2; xy += (x - cx) * (y - cy); }
    const long = 0.5 * Math.atan2(2 * xy, xx - yy) + (r() - 0.5) * 0.7;
    const nx = Math.cos(long), ny = Math.sin(long);
    const off = (r() - 0.5) * 0.36 * Math.sqrt(A);
    const side = (p) => (p[0] - cx) * nx + (p[1] - cy) * ny - off;
    const one = [], two = [], cut = [];
    for (let i = 0; i < poly.length; i += 1) {
      const p = poly[i], q = poly[(i + 1) % poly.length], a = side(p), b = side(q);
      (a >= 0 ? one : two).push(p);
      if (a >= 0 !== b >= 0) { const t = a / (a - b); const c = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; one.push(c); two.push(c); cut.push(c); }
    }
    if (cut.length !== 2) continue;
    done = true;
    const L = Math.hypot(cut[1][0] - cut[0][0], cut[1][1] - cut[0][1]);
    const pts = [];
    const w = Math.max(0.55, wide * 0.8 ** gen);
    const m = Math.max(2, Math.round(L / 4));
    // (Bent as real ones are: by the ground's own grain, nothing at either end, so it always meets the crack it stops at.)
    for (let n = 0; n <= m; n += 1) { const t = n / m; const x = cut[0][0] + (cut[1][0] - cut[0][0]) * t, y = cut[0][1] + (cut[1][1] - cut[0][1]) * t; const bend = Math.sin(Math.PI * t) * Math.min(6, L * 0.08) * fbm(x / 40, y / 40, seed + 31, 2) * 1.6; pts.push([x + nx * bend, y + ny * bend, w]); }
    if (keep === null || keep(cx, cy)) layLine(fields, N, pts, clamp(fields.length - 1 - Math.floor(gen / 3), 0, fields.length - 1));
    // (Both plates take the crack as it bent, so that the next one stops right on it.)
    const bentIn = (side) => { const k = side.findIndex((p, i) => (p === cut[0] && side[(i + 1) % side.length] === cut[1]) || (p === cut[1] && side[(i + 1) % side.length] === cut[0])); if (k < 0) return side; const way = pts.slice(1, -1).map(([x, y]) => [x, y]); if (side[k] === cut[1]) way.reverse(); return [...side.slice(0, k + 1), ...way, ...side.slice(k + 1)]; };
    todo.push({ poly: bentIn(one), gen: gen + 1 }, { poly: bentIn(two), gen: gen + 1 });
    }
    if (!done) plates.push({ poly, x: cx, y: cy, A });
  }
  return plates;
}

/**
 * CORAL: grows only in warm light water, fastest where the open sea feeds it, never where a river's fresh mud runs in; the island under it sinks. The rim
 * keeps up, the middle starves and drowns: Darwin's fringe, then barrier, then ring (1842). One round.
 */
function coral(h, reef, N, { sink, grow, lit = 0.09, top = -0.003, fresh = null, floor = -0.05 }) {
  const deep = new Float32Array(N * N);
  for (let i = 0; i < N * N; i += 1) deep[i] = h[i] < -0.1 ? 1 : 0;
  const open = blur(deep, N, 15, 2);
  for (let i = 0; i < N * N; i += 1) {
    h[i] -= sink;
    if (h[i] >= 0) { reef[i] = 0; continue; }
    if (h[i] < -lit) { if (h[i] < -lit * 1.4) reef[i] = 0; continue; }
    if (fresh !== null && fresh[i] > 0.5) { reef[i] = 0; continue; }
    const light = 1 - smooth(lit * 0.55, lit, -h[i]);
    const g = grow * light * (0.1 + 1.5 * smooth(0.02, 0.2, open[i]));
    if (g > sink) reef[i] = 1;
    h[i] = Math.min(top, h[i] + g);
    // (What the waves break off the rim is washed in and lies on the lagoon's floor.)
    if (h[i] < floor && open[i] < 0.12) h[i] += Math.min(sink * 0.92, floor - h[i]);
  }
}

/** FIRE: lit by lightning, runs with the wind and up slopes through what is old and dry enough, stops at water and at last year's scar. `age` rounds since it burned. */
function fires(N, { rounds, burns, block, wx, wy, up = null, seed = 12, fuel = 26, start = 60 }) {
  const r = rng(seed);
  const age = new Float32Array(N * N).fill(start);
  for (let n = 0; n < rounds; n += 1) {
    for (let i = 0; i < N * N; i += 1) age[i] += 1;
    for (let k = 0; k < burns; k += 1) {
      const s = Math.floor(r() * N * N);
      if (block[s] || age[s] < fuel) continue;
      const most = 900 * (1 / Math.max(0.012, r())) ** 0.92;
      let front = [s], size = 0;
      const lit = new Uint8Array(N * N);
      lit[s] = 1;
      while (front.length > 0 && size < most) {
        const next = [];
        for (const i of front) {
          age[i] = 0; size += 1;
          const x = i % N, y = (i / N) | 0;
          for (let d = 0; d < 8; d += 1) {
            const a = x + DX[d], b = y + DY[d];
            if (a < 0 || b < 0 || a >= N || b >= N) continue;
            const j = b * N + a;
            if (lit[j] || block[j]) continue;
            const w = (DX[d] * wx + DY[d] * wy) / DD[d];
            const rise = up === null ? 0 : clamp((up[j] - up[i]) * 40, -0.3, 0.3);
            if (r() < (0.28 + 0.27 * w + rise) * smooth(fuel * 0.4, fuel * 1.6, age[j]) * 1.15) { lit[j] = 1; next.push(j); }
            else if (r() < 0.45) next.push(i);
          }
        }
        front = [...new Set(next)].filter((i) => { const x = i % N, y = (i / N) | 0; for (let d = 0; d < 8; d += 1) { const a = x + DX[d], b = y + DY[d]; if (a >= 0 && b >= 0 && a < N && b < N && !lit[b * N + a] && !block[b * N + a] && age[b * N + a] > fuel * 0.4) return true; } return false; });
      }
    }
  }
  return age;
}
module.exports = { rain, overWater, ice, lakes, wind, thirst, delta, cracks, coral, fires, resize };
