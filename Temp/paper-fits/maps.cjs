// PAPER FITS, STEADY and GROUND joined: ONE SETTLED MAP OF THE LAND AT EACH SCALE. A map is a raster fixed to the ground, a sample about one cell wide at its scale: what lies there,
// how high its top stands, its light, what its wall is made of. Each is worked out once (grown land, THINK GROUND's great steps, what lies there, three lights, small pieces cleaned on the
// ground). Nothing in a map asks where the camera is.
const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path');
const { makeLoader, TERRAIN } = require('../terrain-bake2/loader.cjs'); const { smooth, clamp } = require('../living-ground/grid.cjs');
const CORE = 64, M = 14, G = CORE + 2 * M;
const K = { SOIL: 0, CRUST: 1, MOSS: 2, GRASS: 3, NEEDLE: 4, BROADLEAF: 5, MARSH: 6, SNOW: 7, ROCK: 8, WATER: 9, SEA: 10, DEEP: 11, SHALLOW: 12 };
const isWet = (k) => k >= 9; const LAW = require('./rivers.cjs');
const THICK = [0, 0.003, 0.004, 0.008, 0.038, 0.044, 0.01, 0.016, 0, 0, 0, 0, 0];
const TALL = 0.0012 * 5 * 1.6;
/** A map's samples stand 2^-n apart on a cube's face (its side is 2); `cellOf` how wide that is on the ground, near enough. */
const cellOf = (n) => 0.8 * 2 ** -n;

/** THINK GROUND's own shaping, as it stands at 4d3e31c3 (ground-paper2.ts), its reads of the land answered by ours. */
function shaper(own, land, kindAt, way) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fits-'));
  let t = fs.readFileSync(path.join(__dirname, 'ground-paper2.ts.txt'), 'utf8').replace(/\r\n/g, '\n');
  // (Its shores wander by a noise; the grown land's own shores are where its water is, so here nothing wanders.)
  const put = (a, b) => { if (!t.includes(a)) throw new Error('ground-paper2: ' + a); t = t.replace(a, () => b); };
  put('  wander(BENT);\n  faceOf(BENT', '  faceOf(BENT');
  // (The grown land falls some three to four times as steeply as the land these were tuned on: what counts as steep goes with it, or every meadow breaks in blocks.)
  put('GREEN.has(kind) ? smooth(3.6, 6, slope) : smooth(3, 6.5, slope)', 'GREEN.has(kind) ? smooth(17, 27, slope) : smooth(13, 24, slope)');
  put('smooth(0.42, 0.72, h) * smooth(3.5, 8, slope)', 'smooth(0.5, 0.85, h) * smooth(14, 30, slope)');
  put('slope < 7 ? SAND : slope > 4.6 ||', 'slope < 22 ? SAND : slope > 17 ||');
  t += '\nexport { shaped, AT };\n';
  const style = `
export const BRIDGE: any = { heightOn: null, readOn: null };
export const S: any = { frame: 1, tall: ${0.0012 * 5 * 1.5}, out: 0.01, w: { age: 0.5 }, sun: new Float64Array(3), pal: new Uint32Array(4096) };
export const R: any = { h: 0, sx: 0, sy: 0, sz: 0, biome: 0, wet: 0 };
export const P: any = {};
export type Cell = any; export type Look = any;
export const smooth = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const heightOn = (f: number, a: number, b: number, e: number): number => BRIDGE.heightOn(f, a, b, e);
export const readOn = (f: number, a: number, b: number, e: number): void => BRIDGE.readOn(f, a, b, e);
export const setPre = (_v: number): void => {};
export const tone = (_k: number, _v: number): number => 0;
export const hash = (a: number, b: number, c: number): number => { let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 1440670441); h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
export function noise(x: number, y: number, z: number): number { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let u = x - i, v = y - j, w = z - k; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w); const at = (a: number, b: number, c: number) => hash(i + a, (j + b) * 57 + (k + c) * 131, 7); const l = (p: number, q: number, r: number) => p + (q - p) * r; return l(l(l(at(0, 0, 0), at(1, 0, 0), u), l(at(0, 1, 0), at(1, 1, 0), u), v), l(l(at(0, 0, 1), at(1, 0, 1), u), l(at(0, 1, 1), at(1, 1, 1), u), v), w); }
export const noiseAt = (q: any, f: number, o = 0): number => noise(q[0] * f + o, q[1] * f - o, q[2] * f + o * 0.7);
export const noise2 = (q: any, f: number, o = 0): number => noiseAt(q, f, o) * 0.68 + noiseAt(q, f * 2.1, o + 9.1) * 0.32;
`;
  const a = path.join(dir, 'p.ts'), b = path.join(dir, 's.ts'); fs.writeFileSync(a, t); fs.writeFileSync(b, style);
  const get = makeLoader({ [path.join(TERRAIN, 'ground-paper2.ts')]: a, [path.join(TERRAIN, 'ground-style.ts')]: b });
  const paper = get(path.join(TERRAIN, 'ground-paper2.ts')), st = get(path.join(TERRAIN, 'ground-style.ts')), B = get(path.join(TERRAIN, 'biome.ts')).BIOME;
  const as = [B.COLD_DESERT, B.SAVANNA, B.TUNDRA, B.GRASS, B.BOREAL, B.FOREST, B.WETLAND, B.SNOW, B.ROCK, B.SHELF, B.SEA, B.DEEP, B.SHELF];
  const V = new Float64Array(3); const pt = (f, x, y) => { own.facePoint(f, x, y, V); return [V[0], V[1], V[2]]; };
  st.BRIDGE.heightOn = (f, x, y, e) => land.h(pt(f, x, y), e * 1.8); // (Read calmer than on its own bench: the edge of a step is drawn with a steady hand.)
  st.BRIDGE.readOn = (f, x, y, e) => {
    const q = pt(f, x, y), k = kindAt(q, e); st.R.biome = as[k]; st.R.wet = isWet(k) ? 1 : 0;
    if (e < 1.3e-3) return; // (Only the broad read asks for the slope.)
    const l = Math.hypot(q[0], q[2]) || 1, X = [q[2] / l, 0, -q[0] / l], Y = [q[1] * X[2], q[2] * X[0] - q[0] * X[2], -q[1] * X[0]]; const at = (u, v) => { const p = [q[0] + X[0] * u + Y[0] * v, q[1] + X[1] * u + Y[1] * v, q[2] + X[2] * u + Y[2] * v]; const n = Math.hypot(...p); return land.h([p[0] / n, p[1] / n, p[2] / n], e); };
    const gx = (at(e, 0) - at(-e, 0)) / 2 / e, gy = (at(0, e) - at(0, -e)) / 2 / e; st.R.sx = X[0] * gx + Y[0] * gy; st.R.sy = X[1] * gx + Y[1] * gy; st.R.sz = X[2] * gx + Y[2] * gy;
  };
  fs.rmSync(dir, { recursive: true, force: true });
  return { at: (q, fp) => { st.S.out = Math.min(0.1, fp * 200); return paper.shaped(Float64Array.from(q), fp, way); }, AT: paper.AT };
}

const CARVED = { great: 0.42, wall: 0.74, carve: 0.5, stacks: 0, air: false };
/** How much of THINK GROUND's steps stands in the map of a scale: whole near the ground, sunk into the slope's own shade from about 1.05 radii up. */
const standsAt = (cell, dial) => (dial === 0 || cell > 9e-4 ? 0 : 1); // (Every map fine enough knows its walls whole; how much of them STANDS is the picture's to say, by how tall they are in it: film.cjs, `stands`.)

/** How much a scale's map is FORM BEFORE KIND (whole where a cell is under a ten-thousandth, none from three times that), and whether it is the open MAP with its lines of height. */
const nearAt = (cell) => 1 - smooth(Math.log2(1e-4), Math.log2(3e-4), Math.log2(cell));
const chartAt = (cell) => cell > 5e-4 && cell < 2e-3;
/** The step between two lines of height, the same on every world and at every scale; every fifth is the heavy one. */
const LINE = 0.18;

function makeMaps(own, land, sun, { walls = 1, form: formOn = true, chart: chartOn = true } = {}) {
  const V = new Float64Array(3);
  const kindAt = (q, fp) => {
    const wide = fp * 1.2, y = land.h(q, wide);
    if (y <= 0) return y > -0.014 ? K.SHALLOW : y > -0.24 ? K.SEA : K.DEEP;
    if (land.rain) { const r = land.river(q, fp), wet = r.off < r.half && LAW.isBroad(r.half, fp); const m = land.kind(q, wide * 1.2); return wet && m !== K.SNOW ? K.WATER : m !== K.ROCK && m !== K.SNOW && land.slope(q, Math.max(wide * 2, 8e-4)) > 30 ? K.ROCK : m; }
    // (From high up a river is a line of the picture and not of its own width: the coarse pieces lay it down far too broad.)
    const river = fp > 0.0012 ? land.flow(q, fp) : fp > 0.0004 ? land.great(q, wide) - 2.6e-4 : land.line(q, wide);
    if (river > -(fp > 0.0024 ? 0.48 : fp > 0.0012 ? 0.38 : 1.05) * fp) return land.kind(q, wide * 1.2) === K.SNOW ? K.SNOW : K.WATER; // (Where snow lies all year a river is ice under it, at every height; and from high up it is a line, never wider than it is lower down.)
    const m = land.kind(q, wide * 1.2); return m !== K.ROCK && m !== K.SNOW && land.slope(q, Math.max(wide * 2, 8e-4)) > 30 ? K.ROCK : m;
  };
  const shape = walls > 0 ? shaper(own, land, kindAt, CARVED) : null;
  const RAW = new Map(), DONE = new Map(); const count = { raw: 0, done: 0, ms: 0 };
  const key = (n, f, i, j) => ((n * 6 + f) * 1048576 + i) * 1048576 + j;
  /** First pass: what lies at each sample and how high; its margin is worked out with it. */
  function raw(n, f, i, j) {
    const id = key(n, f, i, j); let t = RAW.get(id); if (t !== undefined) return t;
    const s = 2 ** -n, cell = cellOf(n), stand = shape === null ? 0 : standsAt(cell, walls); const top = new Float32Array(G * G), h = new Float32Array(G * G), kind = new Uint8Array(G * G), made = new Uint8Array(G * G), base = new Float32Array(G * G), roof = new Float32Array(G * G), bare = new Float32Array(G * G), plain = new Float32Array(G * G);
    // (What lies there first, for the whole map, and its small pieces gone: a rock face the size of a barn, alone on a slope, looks like a barn. Only then how high it stands.)
    for (let y = 0; y < G; y += 1) for (let x = 0; x < G; x += 1) { own.facePoint(f, (i * CORE + x - M + 0.5) * s - 1, (j * CORE + y - M + 0.5) * s - 1, V); kind[y * G + x] = kindAt([V[0], V[1], V[2]], cell); }
    clean(kind, null, 16, (k) => k === K.WATER); if (cell < 9e-4) clean(kind, null, 160, (k) => k !== K.ROCK, 4, (k) => isWet(k));
    for (let y = 0; y < G; y += 1) for (let x = 0; x < G; x += 1) {
      const c = y * G + x; own.facePoint(f, (i * CORE + x - M + 0.5) * s - 1, (j * CORE + y - M + 0.5) * s - 1, V); const q = [V[0], V[1], V[2]];
      const k = kind[c], v = (h[c] = land.h(q, cell * 1.3));
      // (SOIL LIES SMOOTH: near the ground a hill of earth and grass is one body, read broad; its small lumps, lit one by one, were camouflage. Bare rock keeps its own.)
      let z = Math.max(0, v), body = z; if (cell < 5e-4 && v > 0) { const m = land.h(q, 1e-3); body = Math.max(1e-4, m); z = body; } made[c] = 4;
      if (stand > 0 && k !== K.SEA && k !== K.DEEP && k !== K.SHALLOW) {
        // THINK GROUND's rule (after film 3, whose long pale walls on a meadow looked built): a sheer wall stands only in bare rock and in ice. In soil a step is a grassed bank, worn round, and
        // as high as the land falls there: it grows and dies along the hill, and light alone shows it.
        const w = shape.at(q, cell), falls = shape.AT.slope, cold = k === K.SNOW; const rock = k === K.ROCK ? 0.8 * smooth(26, 38, falls) : 0; // (Snow lies round as earth does; and a hill one has followed from orbit stays that hill: only bare rock at its steepest is cut.)
        const g = z / 0.42, n0 = Math.floor(g), bank = (n0 + smooth(0.3, 0.7, g - n0)) * 0.42; const soft = z + (bank - z) * 0.9 * smooth(5, 17, falls) * (cold ? 0.35 : 1);
        z += (soft + (w - soft) * rock - z) * stand; made[c] = rock > 0.5 ? (cold ? 3 : 0) : 1; base[c] = v + (shape.AT.base - v) * stand; roof[c] = v + (shape.AT.top - v) * stand;
        // (A river lies in its bed, a bank over it.)
        if (k === K.WATER) z = Math.max(0, z - (land.rain ? LAW.bed(land.river(q, cell).half, TALL) : 0.03) * stand);
      }
      const th = THICK[k]; bare[c] = z; plain[c] = body; top[c] = z + th; h[c] = v > 0 ? body : v;
    }
    // THE WAY TO THE NEAREST RIVER, kept as a step over the ground (it goes evenly through nothing at the river's middle, so it can be read between samples), with how far that is and how wide the river truly is.
    let way = null; if (land.rain) { const off = new Float32Array(G * G), half = new Float32Array(G * G), at = new Float32Array(G * G * 3); way = { off, half, v: new Float32Array(G * G * 3) }; for (let y = 0; y < G; y += 1) for (let x = 0; x < G; x += 1) { const c = y * G + x; own.facePoint(f, (i * CORE + x - M + 0.5) * s - 1, (j * CORE + y - M + 0.5) * s - 1, V); const r = land.river([V[0], V[1], V[2]], cell); off[c] = Math.min(1, r.off); half[c] = r.half; at.set(V, c * 3); }
      // (A river only grows on its way: small wavers in its size are smoothed along its own course, or near its spring it would be drawn in scraps.)
      for (let k = 0; k < 7; k += 1) { const was = half.slice(); for (let y = 1; y < G - 1; y += 1) for (let x = 1; x < G - 1; x += 1) { const c = y * G + x; if (off[c] > cell * 1.1 || was[c] <= 0) continue; for (const e of [c - 1, c + 1, c - G, c + G, c - G - 1, c - G + 1, c + G - 1, c + G + 1]) if (off[e] <= cell * 1.1 && was[e] > half[c] && was[e] < was[c] * 1.15) half[c] = was[e]; } }
      for (let y = 0; y < G; y += 1) for (let x = 0; x < G; x += 1) { const c = y * G + x; const xa = Math.max(0, x - 1), xb = Math.min(G - 1, x + 1), ya = Math.max(0, y - 1), yb = Math.min(G - 1, y + 1); const a1 = y * G + xa, a2 = y * G + xb, b1 = ya * G + x, b2 = yb * G + x; if (off[c] >= 0.9 || off[a1] >= 0.9 || off[a2] >= 0.9 || off[b1] >= 0.9 || off[b2] >= 0.9) { way.v[c * 3] = off[c]; continue; } const du = off[a2] - off[a1], dv = off[b2] - off[b1]; const g = [0, 1, 2].map((e) => { const uu = at[a2 * 3 + e] - at[a1 * 3 + e], vv = at[b2 * 3 + e] - at[b1 * 3 + e]; return [uu, vv]; }); const U2 = g[0][0] ** 2 + g[1][0] ** 2 + g[2][0] ** 2, V2 = g[0][1] ** 2 + g[1][1] ** 2 + g[2][1] ** 2, UV = g[0][0] * g[0][1] + g[1][0] * g[1][1] + g[2][0] * g[2][1], det = U2 * V2 - UV * UV || 1e-18; const p = (du * V2 - dv * UV) / det, w = (dv * U2 - du * UV) / det; const G3 = g.map(([uu, vv]) => uu * p + vv * w), l = Math.hypot(...G3); if (l > 1e-9) for (let e = 0; e < 3; e += 1) way.v[c * 3 + e] = (-off[c] * G3[e]) / l; } }
    t = { way, n, f, i, j, top, bare, plain, h, kind, made, base, roof }; count.raw += 1;
    if (stand > 0) clean(made, null, 60, () => false);
    RAW.set(id, t); return t;
  }
  /** The top of the land at a place of a face, as map n has it. */
  function topAt(n, f, a, b) { const s = 2 ** n, x = (a + 1) * s - 0.5, y = (b + 1) * s - 0.5, N = 2 * s; const X = clamp(Math.round(x), 0, N - 1), Y = clamp(Math.round(y), 0, N - 1); const i = (X / CORE) | 0, j = (Y / CORE) | 0; const t = raw(n, f, i, j); return t.top[(Y - j * CORE + M) * G + X - i * CORE + M]; }
  function clean(A, B, least, keep, per = 4, never = keep) {
    const seen = new Uint8Array(G * G), st = []; const code = B === null ? (c) => A[c] : (c) => A[c] * per + B[c];
    for (let s = 0; s < G * G; s += 1) {
      if (seen[s]) continue; const v = code(s), mine = [], round = new Map(); let rim = false; st.length = 0; st.push(s); seen[s] = 1;
      while (st.length) { const c = st.pop(); mine.push(c); const x = c % G, y = (c / G) | 0; if (x === 0 || y === 0 || x === G - 1 || y === G - 1) rim = true; if (x > 0) go(c - 1); if (x < G - 1) go(c + 1); if (y > 0) go(c - G); if (y < G - 1) go(c + G); }
      if (rim || mine.length >= least || keep(A[s])) continue;
      // (With its light: it takes the light of its own kind beside it, or stays.)
      let to = -1, m = 0; for (const [c, k] of round) { if (B !== null && Math.floor(c / per) !== Math.floor(v / per)) continue; if (B === null && never(c)) continue; if (k > m) { m = k; to = c; } } if (to < 0) continue;
      for (const c of mine) if (B === null) A[c] = to; else B[c] = to % per;
      function go(o) { const w = code(o); if (w === v) { if (!seen[o]) { seen[o] = 1; st.push(o); } } else round.set(w, (round.get(w) ?? 0) + 1); }
    }
  }
  /** The lie of the land about a place, eight times broader than the map asked for (heights a sample of that map). */
  function lieAt(n, f, a, b) { const m = n - 3, s = 2 ** m, x = (a + 1) * s - 0.5, y = (b + 1) * s - 0.5; const X = Math.floor(x), Y = Math.floor(y), i = Math.floor(X / CORE), j = Math.floor(Y / CORE), t = raw(m, f, clamp(i, 0, 2 * s / CORE - 1), clamp(j, 0, 2 * s / CORE - 1)); const c = (Y - t.j * CORE + M) * G + X - t.i * CORE + M, H = t.h, w = 3; const dx = (o) => (H[c + o + w] - H[c + o - w]) / (2 * w), dy = (o) => (H[c + o + w * G] - H[c + o - w * G]) / (2 * w); const u = x - X, v = y - Y; const l4 = (g) => (g(0) * (1 - u) + g(1) * u) * (1 - v) + (g(G) * (1 - u) + g(G + 1) * u) * v; return [l4(dx) / 8, l4(dy) / 8]; }
  /** Second pass: the light. By the lie of the land read broad, and the shade that is thrown; then the patches too small to be anything. */
  function done(n, f, i, j) {
    const id = key(n, f, i, j); let t = DONE.get(id); if (t !== undefined) return t;
    const r = raw(n, f, i, j), s = 2 ** -n, cell = cellOf(n); const light = new Uint8Array(G * G).fill(1), face = new Uint8Array(G * G).fill(1), inWall = new Uint8Array(G * G);
    const w = clamp(Math.round(3.6e-4 / cell), 4, M - 2), T = TALL * (1 + 5 * smooth(4e-4, 4e-3, cell));
    // (Read broad: the mean over a square as wide as the reach, by running sums.)
    const sum = new Float64Array((G + 1) * (G + 1)); for (let y = 0; y < G; y += 1) for (let x = 0; x < G; x += 1) sum[(y + 1) * (G + 1) + x + 1] = r.h[y * G + x] + sum[y * (G + 1) + x + 1] + sum[(y + 1) * (G + 1) + x] - sum[y * (G + 1) + x];
    const mean = (x0, y0, x1, y1) => { x0 = clamp(x0, 0, G - 1); x1 = clamp(x1, 0, G - 1); y0 = clamp(y0, 0, G - 1); y1 = clamp(y1, 0, G - 1); return (sum[(y1 + 1) * (G + 1) + x1 + 1] - sum[y0 * (G + 1) + x1 + 1] - sum[(y1 + 1) * (G + 1) + x0] + sum[y0 * (G + 1) + x0]) / ((x1 - x0 + 1) * (y1 - y0 + 1)); };
    const A = new Float64Array(3), B = new Float64Array(3);
    for (let y = 2; y < G - 2; y += 1) for (let x = 2; x < G - 2; x += 1) {
      const c = y * G + x; const a = (i * CORE + x - M + 0.5) * s - 1, b = (j * CORE + y - M + 0.5) * s - 1; own.facePoint(f, a, b, V); const q = [V[0], V[1], V[2]]; const mu = q[0] * sun[0] + q[1] * sun[1] + q[2] * sun[2]; if (mu < 0.01) { face[c] = 1; continue; }
      own.facePoint(f, a + s, b, A); own.facePoint(f, a, b + s, B); const ux = A[0] - q[0], uy = A[1] - q[1], uz = A[2] - q[2], vx = B[0] - q[0], vy = B[1] - q[1], vz = B[2] - q[2];
      const su = ux * sun[0] + uy * sun[1] + uz * sun[2], sv = vx * sun[0] + vy * sun[1] + vz * sun[2], uu = ux * ux + uy * uy + uz * uz, vv = vx * vx + vy * vy + vz * vz, uv = ux * vx + uy * vy + uz * vz, det = uu * vv - uv * uv; const du = (su * vv - sv * uv) / det, dv = (sv * uu - su * uv) / det; // (the sun's way over the face, in samples)
      const gx = (mean(x, y - w, x + w, y + w) - mean(x - w, y - w, x, y + w)) / w, gy = (mean(x - w, y, x + w, y + w) - mean(x - w, y - w, x + w, y)) / w; // heights a sample
      const flat = Math.sqrt(Math.max(1e-6, 1 - mu * mu)); const toward = ((gx * du + gy * dv) / flat) * T; const g2 = ((gx * gx * vv - 2 * gx * gy * uv + gy * gy * uu) / det) * T * T;
      const m = Math.min(mu, 0.64), fl = Math.sqrt(1 - m * m), l = (m - toward * fl) / Math.sqrt(1 + g2) / m; // (A wall's light goes by the land's own face, read broader still: one tone from end to end.)
      const [hx, hy] = cell < 3e-4 ? lieAt(n, f, a, b) : [gx, gy], hg = Math.sqrt(Math.max(1e-12, (hx * hx * vv - 2 * hx * hy * uv + hy * hy * uu) / det)); const turned = -((hx * du + hy * dv) / flat) / hg; face[c] = turned > 0.62 ? 3 : turned > 0.18 ? 2 : turned > -0.3 ? 1 : 0;
      if (r.made[c] !== 4 && r.made[c] !== 2 && r.roof[c] - r.base[c] > 0.05 && !isWet(r.kind[c])) { const T0 = r.top, sx = Math.max(Math.abs(T0[c + 1] - T0[c]), Math.abs(T0[c] - T0[c - 1])), sy = Math.max(Math.abs(T0[c + G] - T0[c]), Math.abs(T0[c] - T0[c - G])); if (Math.hypot(sx, sy) * TALL > 0.75 * cell) inWall[c] = 1; }
      let on = isWet(r.kind[c]) ? 1 : l < 0.68 ? 0 : l > 1.17 ? 2 : 1;
      if (on > 0 && cell < 5e-4) {
        const climb = mu / flat / TALL, high = r.top[c]; const len = Math.hypot(du * 1, dv * 1) || 1; const ka = (du / len) * s, kb = (dv / len) * s, step = Math.sqrt(uu) ; let d = 2.2;
        for (let g = 0; g < 26; g += 1) { const want = high + 0.4 * cell / TALL + d * step * climb; if (want > 1.6) break; const X = a + ka * d, Y = b + kb * d; let z; const gx1 = Math.round(x + (du / len) * d), gy1 = Math.round(y + (dv / len) * d); if (gx1 >= 0 && gy1 >= 0 && gx1 < G && gy1 < G) z = r.top[gy1 * G + gx1]; else { if (Math.abs(X) >= 1 || Math.abs(Y) >= 1) break; z = topAt(Math.max(6, n - (d > 160 ? 3 : d > 60 ? 2 : 1)), f, X, Y); } if (z > want) { on = 0; break; } d *= 1.2; }
      }
      light[c] = on;
    }
    // (Spikes: a sample with two or fewer of its eight like it takes the light most of them have.)
    for (let k = 0; k < 2; k += 1) { const was = light.slice(); for (let y = 1; y < G - 1; y += 1) for (let x = 1; x < G - 1; x += 1) { const c = y * G + x; let own1 = -1; const n3 = [0, 0, 0]; for (let b = -1; b < 2; b += 1) for (let a = -1; a < 2; a += 1) { const v = was[c + b * G + a]; n3[v] += 1; if (v === was[c]) own1 += 1; } if (own1 <= 3) light[c] = n3[0] >= n3[1] && n3[0] >= n3[2] ? 0 : n3[1] >= n3[2] ? 1 : 2; } }
    clean(r.kind, light, 60, () => false); { const none = new Uint8Array(G * G); clean(none, face, 90, () => false);
      // (A wall is whole: a gap with walls on most sides is wall too; and its foot and its lip are the lowest and the highest ground within three samples of it.)
      for (let k = 0; k < 2; k += 1) { const was = inWall.slice(); for (let y = 1; y < G - 1; y += 1) for (let x = 1; x < G - 1; x += 1) { const c = y * G + x; if (was[c] || isWet(r.kind[c])) continue; let m = 0; for (let b = -1; b < 2; b += 1) for (let a = -1; a < 2; a += 1) m += was[c + b * G + a]; if (m >= 5) inWall[c] = 1; } }
      clean(none, inWall, 14, () => false); }
    const base = r.base.slice(), roof = r.roof.slice(); for (let y = 3; y < G - 3; y += 1) for (let x = 3; x < G - 3; x += 1) { const c = y * G + x; if (inWall[c] === 0 && r.made[c] === 4) continue; let lo = Infinity, hi = -Infinity; for (let b = -3; b <= 3; b += 1) for (let a = -3; a <= 3; a += 1) { const z = r.top[c + b * G + a]; if (z < lo) lo = z; if (z > hi) hi = z; } base[c] = lo; roof[c] = hi; }
    // (A WALL IS ONE STEP: whatever stands half way up it belongs to its foot or to its lip. So its edge is a line on the land, and its beds lie level from end to end.)
    const top = r.top.slice(), beside = new Uint8Array(G * G); for (let c = 0; c < G * G; c += 1) if (inWall[c] === 1 && r.made[c] !== 2) top[c] = r.top[c] > (base[c] + roof[c]) / 2 ? roof[c] : base[c];
    for (let y = 2; y < G - 2; y += 1) for (let x = 2; x < G - 2; x += 1) { const c = y * G + x; if (isWet(r.kind[c])) continue; let under = false, over = false; for (let b = -2; b <= 2; b += 1) for (let a = -2; a <= 2; a += 1) { const o = c + b * G + a; if (inWall[o] !== 1) continue; if (top[o] > top[c] + 0.03) under = true; else if (top[o] < top[c] - 0.03) over = true; } beside[c] = under ? 1 : over ? 2 : 0; }
    const form = new Uint8Array(G * G).fill(2), hollow = new Uint8Array(G * G), fall = new Uint8Array(G * G), patch = new Uint8Array(G * G), line = new Uint8Array(G * G);
    if (formOn && nearAt(cell) > 0) shapeOf(r, { form, hollow, fall, patch }, light, n, f, i, j, s, cell);
    if (chartOn && chartAt(cell)) linesOf(r, line, n, f, i, j, s);
    for (let c = 0; c < G * G; c += 1) if (beside[c] === 1) { form[c] = 1; hollow[c] = 0; fall[c] = 0; } else if (beside[c] === 2) { form[c] = Math.max(2, form[c]); hollow[c] = 0; fall[c] = 0; }
    // (WHAT A WALL IS, said once for all of it: its foot, its lip, its matter and its light, from all the wall within four samples; and the ground beside it knows them too, whichever side a picture meets it from.)
    const wBase = new Float32Array(G * G), wRoof = new Float32Array(G * G), wMade = new Uint8Array(G * G).fill(1), wFace = Uint8Array.from(face);
    for (let y = 4; y < G - 4; y += 1) for (let x = 4; x < G - 4; x += 1) { const c = y * G + x; if (inWall[c] !== 1 && beside[c] === 0) continue; let n1 = 0, lo = 0, hi = 0, up = -9, dn = 9; const m4 = [0, 0, 0, 0, 0], f4 = [0, 0, 0, 0]; for (let b = -4; b <= 4; b += 1) for (let a = -4; a <= 4; a += 1) { const o = c + b * G + a; if (inWall[o] !== 1) continue; n1 += 1; if (r.bare[o] > up) up = r.bare[o]; if (r.bare[o] < dn) dn = r.bare[o]; lo += base[o]; hi += roof[o]; m4[r.made[o]] += 1; f4[face[o]] += 1; } if (n1 === 0) continue; wBase[c] = lo / n1; wRoof[c] = hi / n1; m4[4] = 0; m4[2] = 0; // (Where the land itself doesn't step there, it is only the edge of a wood lying on it.)
      // (Bare earth only where water cuts at the bank's foot: on the outer side of a bend, where the river curves away and less of the round about is water.)
      let near = false, wetN = 0, all = 0; for (let b = -9; b <= 9; b += 1) for (let a = -9; a <= 9; a += 1) { if (a * a + b * b > 81) continue; const X = x + a, Y = y + b; if (X < 0 || Y < 0 || X >= G || Y >= G) continue; all += 1; if (r.kind[Y * G + X] === K.WATER) { wetN += 1; if (a * a + b * b < 17) near = true; } }
      const cuts = near && wetN / all < 0.33; const cover = up - dn < 0.022 || (m4[1] >= m4[0] && m4[1] >= m4[3] && !cuts); wMade[c] = cover ? 4 : m4[3] > 0 && m4[3] >= m4[0] && m4[3] >= m4[1] ? 3 : m4[0] > m4[1] ? 0 : 1; let q = 0; for (let k = 1; k < 4; k += 1) if (f4[k] > f4[q]) q = k; wFace[c] = q; }
    { const none = new Uint8Array(G * G); clean(none, wMade, 90, () => false); clean(none, wFace, 60, () => false); }
    t = { ...r, wBase, wRoof, wMade, wFace, top, base, roof, light, face, inWall, form, hollow, fall, patch, line, near: formOn ? nearAt(cell) : 0, chart: chartOn && chartAt(cell) ? 1 : 0 }; count.done += 1; DONE.set(id, t); return t;
  }
  /**
   * NEAR THE GROUND, FORM BEFORE KIND. Five tones by how the ground itself lies to the light, read as fine as three samples; a hollow or a wall's foot is darker, a crest paler; and on a slope strokes that run the way water would.
   */
  function shapeOf(r, o, light, n, f, i, j, s, cell) {
    const T = r.top; const box = (src, w) => { const S = new Float64Array((G + 1) * (G + 1)); for (let y = 0; y < G; y += 1) for (let x = 0; x < G; x += 1) S[(y + 1) * (G + 1) + x + 1] = src[y * G + x] + S[y * (G + 1) + x + 1] + S[(y + 1) * (G + 1) + x] - S[y * (G + 1) + x]; const out = new Float32Array(G * G); for (let y = 0; y < G; y += 1) for (let x = 0; x < G; x += 1) { const x0 = Math.max(0, x - w), x1 = Math.min(G - 1, x + w), y0 = Math.max(0, y - w), y1 = Math.min(G - 1, y + w); out[y * G + x] = (S[(y1 + 1) * (G + 1) + x1 + 1] - S[y0 * (G + 1) + x1 + 1] - S[(y1 + 1) * (G + 1) + x0] + S[y0 * (G + 1) + x0]) / ((x1 - x0 + 1) * (y1 - y0 + 1)); } return out; };
    const rough = cell > 5e-5, soft = box(box(T, rough ? 3 : 2), rough ? 2 : 1), about = box(T, 6); const A = new Float64Array(3), B = new Float64Array(3); own.facePoint(f, (i * CORE + 32) * s - 1, (j * CORE + 32) * s - 1, V); const q = [V[0], V[1], V[2]]; own.facePoint(f, (i * CORE + 33) * s - 1, (j * CORE + 32) * s - 1, A); own.facePoint(f, (i * CORE + 32) * s - 1, (j * CORE + 33) * s - 1, B);
    const u = [A[0] - q[0], A[1] - q[1], A[2] - q[2]], v = [B[0] - q[0], B[1] - q[1], B[2] - q[2]], ul = Math.hypot(...u), vl = Math.hypot(...v), mu = q[0] * sun[0] + q[1] * sun[1] + q[2] * sun[2]; const su = (u[0] * sun[0] + u[1] * sun[1] + u[2] * sun[2]) / ul, sv = (v[0] * sun[0] + v[1] * sun[1] + v[2] * sun[2]) / vl; const m = clamp(mu, 0.12, 0.6), fl = Math.sqrt(1 - m * m), sl = Math.hypot(su, sv) || 1, EX = 2.3;
    const gu = new Float32Array(G * G), gv = new Float32Array(G * G);
    for (let y = 1; y < G - 1; y += 1) for (let x = 1; x < G - 1; x += 1) { const c = y * G + x; gu[c] = ((soft[c + 1] - soft[c - 1]) / 2 / ul) * TALL * EX; gv[c] = ((soft[c + G] - soft[c - G]) / 2 / vl) * TALL * EX; }
    const noise = (X, Y) => { let h = Math.imul(X | 0, 374761393) ^ Math.imul(Y | 0, 668265263) ^ Math.imul(f * 31 + n, 1440670441); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
    const grain = new Float32Array(G * G); for (let y = 0; y < G; y += 1) for (let x = 0; x < G; x += 1) grain[y * G + x] = noise(Math.floor((i * CORE + x - M) / 3), Math.floor((j * CORE + y - M) / 3));
    for (let y = 2; y < G - 2; y += 1) for (let x = 2; x < G - 2; x += 1) {
      const c = y * G + x; if (isWet(r.kind[c])) { o.form[c] = light[c] === 0 ? 1 : 2; const deep = about[c] - T[c]; o.hollow[c] = 0; void deep; continue; }
      /* (Past a slope of one, steeper is no darker: straight light falls off again on the steepest sunny ground, and broke it into crumbs of three tones.) */ const g0 = Math.hypot(gu[c], gv[c]), hold = g0 > 1 ? 1 / g0 : 1, g = g0 * hold, toward = ((gu[c] * su + gv[c] * sv) / sl) * hold, l = (m - toward * fl) / Math.sqrt(1 + g * g) / m; let tone = l < 0.42 ? 0 : l < 0.78 ? 1 : l < 1.14 ? 2 : l < 1.4 ? 3 : 4; if (light[c] === 0 && tone > 1) tone = 1; o.form[c] = tone;
      const low = ((about[c] - T[c]) * TALL) / cell; o.hollow[c] = low > 2.4 ? 2 : low > 1.1 ? 1 : low < -1.6 ? 3 : 0;
      // (The strokes: the ground's grain drawn out along the way it falls, so that each runs down the slope; the steeper the more.)
      if (g > 0.3 && cell < 6e-5) { let sum = 0, k = 0; for (const way of [1, -1]) { let X = x, Y = y; for (let st = 0; st < 9; st += 1) { const cc = Math.round(Y) * G + Math.round(X); if (X < 1 || Y < 1 || X > G - 2 || Y > G - 2) break; sum += grain[cc]; k += 1; const gg = Math.hypot(gu[cc], gv[cc]) || 1; X -= (way * gu[cc]) / gg; Y -= (way * gv[cc]) / gg; } } void sum; void k; /* (No strokes: three lights and the bank's own shape are enough.) */ }
      // (Two quiet patches of a set size on the land, so that the ground grows smaller with distance.)
      const X = i * CORE + x - M, Y = j * CORE + y - M; let p = 0; for (const size of [2 ** -10.5, 2 ** -13]) { if (size / s < 9 || size / s > 90) continue; const a = (X * s) / size, b = (Y * s) / size, x0 = Math.floor(a), y0 = Math.floor(b), fx = a - x0, fy = b - y0, w = (t) => t * t * (3 - 2 * t); const z = (noise(x0, y0 * 7 + 1) * (1 - w(fx)) + noise(x0 + 1, y0 * 7 + 1) * w(fx)) * (1 - w(fy)) + (noise(x0, (y0 + 1) * 7 + 1) * (1 - w(fx)) + noise(x0 + 1, (y0 + 1) * 7 + 1) * w(fx)) * w(fy); if (z > 0.68) p = 1; else if (z < 0.3) p = 2; } o.patch[c] = p;
    }
    clean(r.kind, o.form, rough ? 70 : 30, () => false, 8); const none = new Uint8Array(G * G); clean(none, o.fall, 26, () => false, 8); clean(none, o.hollow, 45, () => false, 8);
  }
  /** THE OPEN MAP: lines of height on the land, one step for all worlds; every fifth heavy; where lines would stand closer than four samples only the fifths, and none where those would. Round the coast a line in the water. */
  const calm = (h0) => { let H = h0; for (let k = 0; k < 2; k += 1) { const S = new Float64Array((G + 1) * (G + 1)); for (let y = 0; y < G; y += 1) for (let x = 0; x < G; x += 1) S[(y + 1) * (G + 1) + x + 1] = H[y * G + x] + S[y * (G + 1) + x + 1] + S[(y + 1) * (G + 1) + x] - S[y * (G + 1) + x]; const o = new Float32Array(G * G), w = k === 0 ? 5 : 3; for (let y = 0; y < G; y += 1) for (let x = 0; x < G; x += 1) { const x0 = Math.max(0, x - w), x1 = Math.min(G - 1, x + w), y0 = Math.max(0, y - w), y1 = Math.min(G - 1, y + w); o[y * G + x] = (S[(y1 + 1) * (G + 1) + x1 + 1] - S[y0 * (G + 1) + x1 + 1] - S[(y1 + 1) * (G + 1) + x0] + S[y0 * (G + 1) + x0]) / ((x1 - x0 + 1) * (y1 - y0 + 1)); } H = o; } return H; };
  /** ALL THE BAND'S LINES COME FROM ONE MAP (the ninth), whichever scale draws them: so a line is one curve for good, and never moves as one map gives way to the next. */
  const BAND = 9, BROAD = new Map();
  function linesOf(r, line, n, f, i, j, s) {
    const broad = (I, J) => { const id = key(BAND, f, I, J); let o = BROAD.get(id); if (o === undefined) { o = calm(raw(BAND, f, I, J).h); BROAD.set(id, o); } return o; };
    const N9 = (2 * 2 ** BAND) / CORE; const at9 = (a, b) => { const x = (a + 1) * 2 ** BAND - 0.5, y = (b + 1) * 2 ** BAND - 0.5, X = Math.floor(x), Y = Math.floor(y), I = clamp(Math.floor(X / CORE), 0, N9 - 1), J = clamp(Math.floor(Y / CORE), 0, N9 - 1), o = broad(I, J), c = (Y - J * CORE + M) * G + X - I * CORE + M, u = x - X, v = y - Y; return (o[c] * (1 - u) + o[c + 1] * u) * (1 - v) + (o[c + G] * (1 - u) + o[c + G + 1] * u) * v; };
    const H = new Float32Array(G * G); for (let y = 0; y < G; y += 1) for (let x = 0; x < G; x += 1) H[y * G + x] = at9((i * CORE + x - M + 0.5) * s - 1, (j * CORE + y - M + 0.5) * s - 1);
    const wide = 2 ** (n - BAND);
    // (From the broad land only, twice over a square of eleven samples: a map's line of height goes round a hill, not round each stone on it.)
    for (let y = 3; y < G - 3; y += 1) for (let x = 3; x < G - 3; x += 1) {
      const c = y * G + x; if (isWet(r.kind[c])) { if (r.kind[c] === K.WATER) continue; let d = 9; for (let b = -3; b <= 3; b += 1) for (let a = -3; a <= 3; a += 1) if (r.h[c + b * G + a] > 0) d = Math.min(d, Math.max(Math.abs(a), Math.abs(b))); if (d === 3) line[c] = 3; continue; }
      const gx = (H[c + 2] - H[c - 2]) / 4, gy = (H[c + 2 * G] - H[c - 2 * G]) / 4, slope = Math.max(1e-7, Math.hypot(gx, gy)), apart = LINE / slope; if (H[c] < LINE * 0.5) continue; const at = Math.round(H[c] / LINE), off = Math.abs(H[c] - at * LINE) / slope, heavy = at % 5 === 0; if (at < 1) continue;
      // (By how far the place lies from the line, so that it is as wide everywhere: two samples, the heavy one three.)
      if (apart > 60 * wide) continue; // (Nearly level land has no line: a hair of height would move it far.)
      if (heavy ? apart > 1.8 * wide && off < 1.6 : apart > 6.5 * wide && off < 1.15) line[c] = heavy ? 2 : 1;
    }
    // (No scraps: a line shorter than nine samples goes.)
    const none = new Uint8Array(G * G); clean(none, line, 40, () => false, 8);
  }
  return { raw, done, topAt, kindAt, count, CORE, M, G, K, isWet, TALL, THICK, cellOf };
}
module.exports = { makeMaps, nearAt, chartAt, LINE, K, isWet, TALL, THICK, cellOf, CORE, M, G };
