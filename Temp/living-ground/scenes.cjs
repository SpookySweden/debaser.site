// LIVING GROUND: the pieces of land. Each says which real world, where on it, which causes ran and in what order, what covers it, and from where it is seen.
// A scene's `grow(base, N, tools)` gives { h, wet, cover (a number a place), inks, lines, water, ... }; draw.cjs does the rest.
const G = require('./grid.cjs');
const C = require('./causes.cjs');
const { fbm, smooth, clamp, blur, resize, flow, tidy, rivers, lineFields, rng, hash } = G;

const B = { DEEP: 0, SEA: 1, SHELF: 2, SEA_ICE: 3, SAND: 4, GRASS: 5, SAVANNA: 6, HOT_DESERT: 7, COLD_DESERT: 8, FOREST: 9, BOREAL: 10, JUNGLE: 11, WETLAND: 12, TUNDRA: 13, ICE: 14, SNOW: 15, ROCK: 16, BASALT: 17, LAVA: 18, ASH: 19, RUST: 22, DUNES: 25, SALT: 26 };
const map = (N, f) => { const out = new Float32Array(N * N); for (let y = 0; y < N; y += 1) for (let x = 0; x < N; x += 1) out[y * N + x] = f(x, y, y * N + x); return out; };
const kinds = (N, f) => { const out = new Uint8Array(N * N); for (let y = 0; y < N; y += 1) for (let x = 0; x < N; x += 1) out[y * N + x] = f(x, y, y * N + x); return out; };
const slopeOf = (h, N) => map(N, (x, y, i) => Math.hypot(h[y * N + Math.min(N - 1, x + 1)] - h[y * N + Math.max(0, x - 1)], h[Math.min(N - 1, y + 1) * N + x] - h[Math.max(0, y - 1) * N + x]) / 2);
/** Coarse to fine: `run(h, n, dx)` at N/4, N/2, N. */
function fromCoarse(h, N, run) { let n = N / 4; let g = resize(blur(h, N, 2, 1), N, n); for (; ;) { run(g, n, N / n); if (n === N) return g; g = resize(g, n, n * 2); n *= 2; const m = n; g = map(m, (x, y, i) => g[i] + 0.0015 * fbm(x / 6, y / 6, 70 + m, 2)); } }
const WATER = { shallow: { kind: B.SHELF, v: 2.6, white: 0.08 }, deep: { kind: B.SEA, v: 0.8 }, step: 0.05 };

const scenes = {};

/* 1. RAIN: a river tree cut into rising land, and green that follows the water. */
scenes.rain = {
  title: 'RAIN CUTS A TREE',
  cause: 'Rain runs together. Every stream cuts its own valley. Green follows the water.',
  world: { kind: 'temperate', nth: 0 },
  place: { land: 0.93, mean: [0.1, 0.45], rough: 0.4 },
  sun: [-0.8, 0.35, 0.5],
  views: { near: { at: [0.02, -0.5], up: 0.014, turn: 0.1, down: 0.46 }, high: { at: [0, -0.42], up: 0.1, turn: 0, down: 1.12 } },
  grow(base, N, { each }) {
    let h = map(N, (x, y, i) => Math.max(0.015, base[i] * 0.55 + 0.03 * fbm(x / (N * 0.16), y / (N * 0.16), 3, 3)));
    h = fromCoarse(h, N, (g, n, dx) => C.rain(g, n, { rounds: n === N ? 14 : n === N / 2 ? 30 : 60, lift: 0.0135, cut: 0.42, least: 260, lean: 0.0105, creep: 0.35, dx, each: each && ((q, f, r) => each(q, n, r)) }));
    h = blur(h, N, 1, 1);
    const f = flow(h, N);
    const up = blur(C.overWater(f, h, N, 1500), N, 3, 1);
    const wet = new Float32Array(N * N);
    const cover = tidy(kinds(N, (x, y, i) => { const v = up[i] + 0.012 * fbm(x / 18, y / 18, 8, 3); return h[i] > 0.62 ? 4 : v < 0.034 ? 1 : v < 0.105 ? 2 : v < 0.21 ? 0 : 3; }), N, 90);
    const r = rivers(f, N, { least: 1500, width: 0.9, most: 5 });
    return { h, wet, cover, up,
      inks: [{ kind: B.GRASS, v: 2.4, up: 0 }, { kind: B.FOREST, v: 1.2, up: 0.02 }, { kind: B.FOREST, v: 2.2, up: 0.01 }, { kind: B.SAVANNA, v: 2.8, up: 0 }, { kind: B.ROCK, v: 3, up: 0, white: 0.2 }],
      lines: [{ fields: r.fields, from: [0, 1.0, 2.6, 5], ink: { kind: B.SHELF, v: 2.8, white: 0.12 }, dip: 1, least: 0.8 }], sheet: 0.06, high: 0.8, rake: 0.55, apart: 8 };
  },
};

/* 2. A DELTA: a river drops its load where it meets the sea, splits, and builds land; mangrove and marsh hold it. */
scenes.delta = {
  title: 'A RIVER BUILDS A DELTA',
  cause: 'The river slows at the sea and drops its mud. The mud splits it, again and again. Marsh roots hold the new land.',
  world: { kind: 'temperate', nth: 0 },
  place: { land: 0.42, mean: [-0.2, 0.15], split: true },
  sun: [-0.8, 0.2, 0.55],
  views: { near: { at: [0.0, -0.36], up: 0.016, turn: 0, down: 0.5 }, high: { at: [0, -0.28], up: 0.1, turn: 0, down: 1.15 } },
  grow(base, N) {
    // (The piece is turned so that its land lies near and its sea far.) The sea's floor is a shelf the mud can fill.
    let h = map(N, (x, y, i) => { const b = base[i]; return b > 0 ? 0.004 + b * 0.8 : Math.max(-0.5, b * 0.8); });
    h = fromCoarse(h, N, (g, n, dx) => C.rain(g, n, { rounds: n === N ? 6 : 24, lift: 0.004, cut: 0.4, least: 300, lean: 0.01, creep: 0.3, dx, sea: 0 }));
    // The great river comes in at the near rim, from the land behind.
    const mid = Math.round(N * 0.5);
    let mouth = 0;
    const lane = (y) => mid + N * 0.05 * fbm(y / (N * 0.13), 3.3, 12, 2) * smooth(0, N * 0.1, N * 0.5 - y);
    for (let y = 0; y < N; y += 1) if (h[y * N + Math.round(lane(y))] > 0) mouth = y; else if (y > N * 0.2) break;
    mouth = clamp(mouth, N * 0.2, N * 0.5);
    const main = [];
    for (let y = 0; y <= mouth; y += 3) main.push([lane(y), y, 7.5]);
    // Its valley: flat, wide.
    for (let y = 0; y < mouth; y += 1) { const cx = lane(y); for (let x = 0; x < N; x += 1) { const d = Math.abs(x - cx); const w = 34 + 26 * fbm(y / 60, x > cx ? 5 : 9, 14, 2); const top = 0.012 + Math.max(0, d - w) * 0.0045; const i = y * N + x; if (h[i] > top) h[i] = top; } }
    const [ax, ay] = [main[main.length - 1][0], mouth];
    const old = [];
    const shelf = () => { for (let i = 0; i < N * N; i += 1) if (h[i] < 0) { const x = i % N, y = (i / N) | 0; const d = Math.hypot(x - ax, y - ay) / N; h[i] = Math.max(h[i], -0.02 - d * 0.7 - 0.02 * fbm(x / 40, y / 40, 15, 2)); } };
    shelf();
    // Two older mouths, left when the river found a shorter way; then the one that lives now.
    const a = C.delta(h, N, { x: ax, y: ay - 24, dir: Math.PI / 2 + 0.95, wide: 6, least: 1.5, seed: 21, land: 0.01, old: true });
    const b = C.delta(h, N, { x: ax, y: ay - 14, dir: Math.PI / 2 - 0.9, wide: 6, least: 1.5, seed: 33, land: 0.011, old: true });
    const c = C.delta(h, N, { x: ax, y: ay, dir: Math.PI / 2, wide: 7.5, least: 1.3, seed: 48, land: 0.015 });
    old.push(...a.lines, ...b.lines);
    const live = lineFields(N, 3), dead = lineFields(N, 2);
    const calm = (pts) => pts.map((_, n) => { let x = 0, y = 0, w = 0, k = 0; const r = Math.min(4, n, pts.length - 1 - n); for (let m = -r; m <= r; m += 1) { x += pts[n + m][0]; y += pts[n + m][1]; w += pts[n + m][2]; k += 1; } return [x / k, y / k, w / k]; });
    G.layLine(live, N, main, 2);
    for (const l of c.lines) G.layLine(live, N, calm(l.pts), l.pts[0][2] > 4 ? 2 : l.pts[0][2] > 2.2 ? 1 : 0);
    for (const l of old) G.layLine(dead, N, calm(l.pts).map(([x, y, w]) => [x, y, w * 0.55]), l.pts[0][2] > 3 ? 1 : 0);
    const sea = kinds(N, (x, y, i) => (h[i] < 0 ? 1 : 0));
    tidy(sea, N, 60);
    const wet = Float32Array.from(sea);
    const near = blur(wet, N, 5, 2);
    const newest = c.built;
    const cover = tidy(kinds(N, (x, y, i) => {
      if (sea[i]) return 0;
      const mine = newest[i] >= 0, was = a.built[i] >= 0 || b.built[i] >= 0;
      const v = fbm(x / 14, y / 14, 18, 3) * 0.5;
      const bank = Math.max(live[0][i], dead[0][i] + 1);
      if (mine) return near[i] > 0.42 + v * 0.3 ? 1 : bank > -7 + v * 6 ? 3 : 2;
      if (was) return near[i] > 0.5 + v * 0.3 ? 1 : bank > -6 + v * 6 ? 3 : 4;
      return h[i] > 0.05 + 0.03 * v ? 5 : 4;
    }), N, 50);
    const f = flow(h, N, { sea: 0 });
    const side = rivers(f, N, { least: 1800, width: 0.8, most: 3, until: map(N, (x, y, i) => (live[0][i] > 0 || h[i] <= 0 || c.built[i] >= 0 || a.built[i] >= 0 || b.built[i] >= 0 ? 1 : 0)) });
    const water = { kind: B.SHELF, v: 2.5, with: [B.SAND, 2.6, 0.18] };
    return { h: map(N, (x, y, i) => (sea[i] ? Math.min(h[i], -0.004) : Math.max(h[i], 0.003))), wet, cover,
      inks: [{ kind: B.GRASS, v: 2.6, up: 0 }, { kind: B.SAND, v: 3, up: 0 }, { kind: B.WETLAND, v: 2.6, up: 0.008, with: [B.GRASS, 3, 0.45] }, { kind: B.FOREST, v: 1.5, up: 0.02 }, { kind: B.WETLAND, v: 2.2, up: 0.008 }, { kind: B.GRASS, v: 2.6, up: 0 }],
      lines: [{ fields: live, from: [0, 1.4, 3], ink: water, dip: 1, least: 0.8 }, { fields: dead, from: [0, 1.4], ink: { kind: B.SHELF, v: 1.7 }, dip: 1, least: 0.7, until: 3 }, { fields: side.fields, from: [0, 1.2, 2.6, 5], ink: water, dip: 1, least: 0.7 }],
      water: { shallow: { kind: B.SHELF, v: 3, with: [B.SAND, 3, 0.25] }, deep: { kind: B.SEA, v: 1 }, step: 0.045 }, sheet: 0.05, high: 0.7, rake: 0.5, apart: 8 };
  },
};

/* 3. A CANYON: hard and soft beds, a great river coming from far, the land lifted under it. */
const BEDS = [0.1, 0.17, 0.3, 0.37, 0.46, 0.58, 0.64, 0.78, 0.86, 1.02, 1.3];
const bedOf = (h) => { let n = 0; while (n < BEDS.length - 1 && h > BEDS[n]) n += 1; return n; };
scenes.canyon = {
  title: 'A RIVER SAWS THROUGH LAYERS',
  cause: 'The land rose slowly under an old river. Hard beds stand as cliffs, soft ones slope between them.',
  world: { kind: 'desert', nth: 4 },
  place: { land: 1, mean: [0.3, 0.8], rough: 0.3 },
  sun: [-0.75, 0.25, 0.5],
  views: { near: { at: [0.1, -0.52], up: 0.0135, turn: -0.15, down: 0.44 }, high: { at: [0, -0.42], up: 0.1, turn: 0, down: 1.12 } },
  grow(base, N) {
    const run = (n) => {
      const outlet = new Uint8Array(n * n), inflow = new Float32Array(n * n);
      for (let k = -2; k <= 2; k += 1) outlet[Math.round(n * 0.62) * n + n - 1 + k * n] = 1;
      inflow[Math.round(n * 0.34) * n + 1] = 3.2e5 * (n / N) ** 2;
      return { outlet, inflow };
    };
    const top = (x, y) => 0.93 + 0.05 * fbm(x / (N * 0.3), y / (N * 0.3), 5, 2) + 0.012 * fbm(x / 30, y / 30, 6, 2);
    let h = map(N, (x, y) => top(x, y));
    // (The old river's bends, from when the land was low: it has kept them.)
    for (let x = 0; x < N; x += 1) { const cy = N * (0.34 + 0.28 * (x / N)) + N * 0.1 * Math.sin((x / N) * 9.5) * smooth(0, 0.12, x / N) * smooth(1, 0.88, x / N) + N * 0.02 * fbm(x / 60, 2, 7, 2); for (let y = 0; y < N; y += 1) { const d = Math.abs(y - cy); h[y * N + x] -= 0.1 * Math.exp(-((d / 16) ** 2)) + 0.02 * Math.exp(-((d / 90) ** 2)); } }
    const hardOf = (z) => (bedOf(z) % 2 === 0 ? 0.35 : 1);
    h = fromCoarse(h, N, (g, n, dx) => {
      const { outlet, inflow } = run(n);
      const rounds = n === N ? 14 : n === N / 2 ? 34 : 60;
      let r = 0;
      const drop = () => { const t = n === N ? 1 : n === N / 2 ? 1 : Math.min(1, r / (rounds * 0.7)); const z = 0.82 + (0.06 - 0.82) * t; for (let i = 0; i < n * n; i += 1) if (outlet[i]) g[i] = z; };
      for (; r < rounds; r += 1) { drop(); C.rain(g, n, { rounds: 1, cut: 0.2, least: 700, creep: 0.06, dx, outlet, inflow, salt: 3 + r, hard: hardOf, lean: 0.02, lean2: (z) => (bedOf(z) % 2 === 0 ? 0.05 : 0.0085) }); }
    });
    h = map(N, (x, y, i) => h[i]);
    const { outlet, inflow } = run(N);
    const f = flow(h, N, { outlet, inflow });
    const r = rivers(f, N, { least: 2500, width: 0.8, classes: [1, 5, 25, 90], most: 5 });
    const s = slopeOf(h, N);
    const near = blur(map(N, (x, y, i) => (r.fields[2][i] > -4 ? 1 : 0)), N, 4, 1);
    const cover = tidy(kinds(N, (x, y, i) => (near[i] > 0.4 && h[i] < 0.42 ? 1 : 2 + bedOf(h[i] + 0.002))), N, 120);
    const paint = [[B.RUST, 1.8, B.SAND, 0.2], [B.SAND, 2.4, B.RUST, 0.28], [B.RUST, 2.4, B.SAND, 0.3], [B.SAND, 2.9, B.RUST, 0.12], [B.RUST, 2.7, B.SAND, 0.45], [B.SAND, 2.7, B.RUST, 0.3], [B.ROCK, 2.6, B.RUST, 0.35], [B.SAND, 3, B.RUST, 0.15], [B.RUST, 2.8, B.SAND, 0.5], [B.HOT_DESERT, 2.9, B.SAND, 0.3], [B.HOT_DESERT, 2.9, B.SAND, 0.4]].map(([kind, v, w, k]) => ({ kind, v, with: [w, v, k] }));
    return { h, wet: new Float32Array(N * N), cover, slope: s,
      inks: [{ kind: B.HOT_DESERT, v: 2.6, up: 0 }, { kind: B.GRASS, v: 1.9, up: 0.015 }, ...paint.map((p) => ({ ...p, up: 0 }))], beds: BEDS.map((t, n) => ({ top: t, ink: paint[n] })),
      lines: [{ fields: r.fields.slice(1), from: [0, 1.4, 3], ink: { kind: B.SHELF, v: 2.4, with: [B.SAND, 2, 0.2] }, dip: 1, least: 0.9 }], sheet: 0.06, high: 1.4, rake: 0.75, apart: 5 };
  },
};

/* 4. DUNES: one wind, sand to spare in the middle and little at the rim, rocks in the way. */
scenes.dunes = {
  title: 'THE WIND COMBS THE SAND',
  cause: 'One steady wind. Much sand makes long waves, little sand makes horned dunes. Behind a rock it is calm.',
  world: { kind: 'desert', nth: 4 },
  place: { land: 1, mean: [0.05, 0.4], rough: 0.12 },
  sun: [0.85, 0.25, 0.42],
  views: { near: { at: [-0.1, -0.5], up: 0.0125, turn: 0.5, down: 0.42 }, high: { at: [0, -0.42], up: 0.1, turn: 0, down: 1.12 } },
  grow(base, N) {
    const n = N / 2;
    const rock = map(n, (x, y) => { const v = fbm(x / (n * 0.14), y / (n * 0.14), 51, 3); const e = Math.min(x, y, n - x, n - y) / n; return v > 0.38 && e > 0.06 ? Math.round(16 * smooth(0.38, 0.46, v) + 12 * smooth(0.47, 0.52, v)) : 0; });
    const sand = map(n, (x, y) => { const v = 0.5 + 0.9 * fbm(x / (n * 0.4), y / (n * 0.4), 52, 2) + 0.5 * (0.5 - y / n); const a = clamp(v, 0.05, 1) * 9; return Math.floor(a + hash(x, y, 53)); });
    C.wind(sand, rock, n, { rounds: 190, hop: 5, seed: 54 });
    const slab = 0.0094;
    const s = blur(resize(sand, n, N), N, 2, 2), k = blur(resize(rock, n, N), N, 1, 1);
    const ground = map(N, (x, y, i) => 0.1 + 0.02 * fbm(x / 260, y / 260, 55, 2));
    const h = map(N, (x, y, i) => ground[i] + (s[i] + k[i] * 1.25) * slab);
    const cover = tidy(kinds(N, (x, y, i) => (k[i] > 3 && s[i] < 2.2 ? 1 : s[i] < 1.15 ? 2 : 0)), N, 110);
    return { h, wet: new Float32Array(N * N), cover, inks: [{ kind: B.DUNES, v: 2.7, up: 0 }, { kind: B.ROCK, v: 1.7, up: 0, with: [B.RUST, 2, 0.35] }, { kind: B.SALT, v: 2.6, up: 0, with: [B.DUNES, 2.4, 0.35] }], lines: [], sheet: 0.042, high: 0.7, rake: 0.42, apart: 6, sand: true };
  },
};

/* 5. ICE: rain's valleys first; then ice fills them, grinds them wide, and goes: lakes in its hollows, woods up to one height. */
scenes.ice = {
  title: 'ICE CARVED IT AND LEFT LAKES',
  cause: 'Ice filled the river valleys and ground them wide and deep. It melted: lakes lie in the hollows. Trees stop at one height.',
  world: { kind: 'temperate', nth: 0 },
  place: { land: 0.95, mean: [0.25, 0.8], rough: 0.5 },
  sun: [-0.8, 0.2, 0.5],
  views: { near: { at: [0, -0.5], up: 0.0175, turn: 0, down: 0.46 }, high: { at: [0, -0.42], up: 0.1, turn: 0, down: 1.12 } },
  grow(base, N) {
    let h = map(N, (x, y, i) => Math.max(0.02, base[i] * 0.4 + 0.28 * smooth(0.55, 0.1, Math.abs(x / N - 0.5 + 0.12 * fbm(y / (N * 0.3), 3, 61, 2))) + 0.05 * fbm(x / (N * 0.1), y / (N * 0.1), 62, 3)));
    h = fromCoarse(h, N, (g, n, dx) => C.rain(g, n, { rounds: n === N ? 10 : n === N / 2 ? 24 : 50, lift: 0.021, cut: 0.36, least: 700, lean: 0.0125, creep: 0.3, dx }));
    const line = 0.5;
    const q = C.ice(h, N, { line, feed: 0.35, melt: 1.1, wide: 1.25, deep: 0.0085 });
    const { f, deep } = C.lakes(h, N, { least: 0.004 });
    const wet = tidy(kinds(N, (x, y, i) => (deep[i] > 0.004 ? 1 : 0)), N, 160);
    const s = blur(slopeOf(h, N), N, 2, 1);
    const hs = blur(h, N, 3, 1);
    const cover = tidy(kinds(N, (x, y, i) => {
      const v = 0.05 * fbm(x / 24, y / 24, 64, 3);
      if (hs[i] + v * 1.2 - s[i] * 6 > 0.66) return 4;
      if (hs[i] + v > 0.52 || s[i] > 0.0145) return 3;
      if (hs[i] + v * 0.5 > 0.37) return 0;
      return s[i] < 0.0035 && hs[i] < 0.14 ? 2 : 1;
    }), N, 110);
    const r = rivers(f, N, { least: 2600, width: 0.8, most: 3.5, until: wet });
    return { h, wet: Float32Array.from(wet), deep, cover, ice: q,
      inks: [{ kind: B.TUNDRA, v: 2.7, up: 0, with: [B.GRASS, 2.6, 0.45] }, { kind: B.BOREAL, v: 2, up: 0.018 }, { kind: B.GRASS, v: 2.5, up: 0 }, { kind: B.ROCK, v: 2.6, up: 0, white: 0.1 }, { kind: B.SNOW, v: 3, up: 0.01 }],
      lines: [{ fields: r.fields, from: [0, 1.0, 2.4, 5], ink: { kind: B.SHELF, v: 2.8, white: 0.1 }, dip: 1, least: 0.7 }], water: { shallow: { kind: B.SHELF, v: 2.7 }, deep: { kind: B.SEA, v: 1.2 }, step: 0.02 }, sheet: 0.06, high: 1.1, rake: 0.6, apart: 6 };
  },
};

/* 6. SALT: a sea that dried by stages; its floor cracked into plates; what is left is brine, pink with what lives in it. */
scenes.salt = {
  title: 'A SEA DRIED AND CRACKED',
  cause: 'Each step on the shore is an old waterline. The mud shrank and split. Pink is life: it blooms where the brine is strongest.',
  world: { kind: 'desert', nth: 4 },
  place: { land: 1, mean: [0, 0.3], rough: 0.2, low: true },
  sun: [-0.8, 0.25, 0.45],
  views: { near: { at: [0.05, -0.4], up: 0.0115, turn: 0.05, down: 0.42 }, high: { at: [0, -0.42], up: 0.1, turn: 0, down: 1.12 } },
  grow(base, N) {
    const mid = [N * 0.5, N * 0.52];
    const bowl = map(N, (x, y, i) => { const d = Math.hypot((x - mid[0]) * 0.92, y - mid[1]) / N; return Math.max(0, 1.5 * (d - 0.24) ** 1.0) * (d > 0.24 ? 1 : 0) + 0.11 * fbm(x / (N * 0.17), y / (N * 0.17), 71, 4) * smooth(0.12, 0.4, d) + 0.03 * fbm(x / 34, y / 34, 72, 2) * smooth(0.2, 0.36, d) + base[i] * 0.15; });
    // The lake stood at these heights, longest at some: each time its waves cut a step.
    const stand = [0.03, 0.065, 0.12, 0.155, 0.22, 0.3];
    const floor = 0.05;
    const h = map(N, (x, y, i) => { const z = bowl[i]; if (z <= stand[0]) return floor; let n = 0; while (n + 1 < stand.length && z > stand[n + 1]) n += 1; if (n + 1 >= stand.length) return floor + z; const a = stand[n], b = stand[n + 1], t = (z - a) / (b - a); return floor + a + (b - a) * smooth(0.72, 1, t) * 0.92 + (b - a) * 0.08 * t; });
    const flat = kinds(N, (x, y, i) => (bowl[i] <= stand[0] ? 1 : 0));
    tidy(flat, N, 4000);
    const inside = blur(Float32Array.from(flat), N, 24, 2);
    // The mud is thickest in the middle: it dries slowest there and its plates are the largest.
    const lines = lineFields(N, 4);
    C.cracks(lines, N, { size: (x, y) => 17 + 46 * G.read(inside, N, x, y) ** 2, wide: 3, seed: 73, keep: (x, y) => { const v = G.read(inside, N, x, y); return v > 0.1; } });
    for (const g of lines) for (let i = 0; i < N * N; i += 1) if (!flat[i]) g[i] = -G.REACH;
    // Brine, in the lowest corner of the floor.
    const pool = map(N, (x, y) => { const d = Math.hypot((x - mid[0] - N * 0.1) * 0.8, y - mid[1] - N * 0.03) / N + 0.045 * fbm(x / 90, y / 90, 74, 4); return 0.125 - d; });
    const wet = tidy(kinds(N, (x, y, i) => (flat[i] && pool[i] > 0.028 ? 1 : 0)), N, 300);
    const cover = tidy(kinds(N, (x, y, i) => { if (!flat[i]) return bowl[i] > 0.3 ? 5 : 1; const p = pool[i]; return p > 0.012 ? 2 : p > -0.006 ? 3 : p > -0.028 ? 4 : 0; }), N, 120);
    for (const g of lines) for (let i = 0; i < N * N; i += 1) if (pool[i] > 0.008) g[i] = -G.REACH;
    const deep = map(N, (x, y, i) => (wet[i] ? 0.004 + (pool[i] - 0.028) * 0.9 : 0));
    return { h: map(N, (x, y, i) => (flat[i] ? floor + 0.004 * clamp(-pool[i] * 10, 0, 1) : h[i])), wet: Float32Array.from(wet), deep, cover, level: true,
      inks: [{ kind: B.SALT, v: 3, up: 0, white: 0.18 }, { kind: B.HOT_DESERT, v: 2.6, up: 0 }, { kind: B.LAVA, v: 2.2, up: 0, with: [B.SALT, 3, 0.45] }, { kind: B.LAVA, v: 3, up: 0, with: [B.SALT, 3.4, 0.72] }, { kind: B.SALT, v: 4, up: 0, white: 0.55 }, { kind: B.ROCK, v: 2.4, up: 0, with: [B.HOT_DESERT, 2.6, 0.5] }],
      lines: [{ fields: lines, from: [0, 1.1, 2.0, 3.0], ink: { kind: B.ROCK, v: 1.6, with: [B.SALT, 2, 0.3] }, dip: 1, least: 0.62 }],
      water: { shallow: { kind: B.SHELF, v: 3, with: [B.LAVA, 3, 0.3] }, deep: { kind: B.SHELF, v: 1.2 }, step: 0.018 }, sheet: 0.03, high: 0.8, rake: 0.4, apart: 5 };
  },
};

/* 7. CORAL: a hot spot under a moving floor makes islands one after another; each sinks; its reef keeps up with the light. */
scenes.reef = {
  title: 'ISLANDS SINK, REEFS STAY',
  cause: 'One hot spot makes island after island. Each old one sinks. Coral keeps growing up to the light, and a ring is left.',
  world: { kind: 'ocean', nth: 0 },
  place: { land: 0.03, mean: [-1, 0] },
  sun: [-0.8, 0.2, 0.55],
  views: { near: { at: [-0.05, -0.46], up: 0.0155, turn: 0.12, down: 0.48 }, high: { at: [0, -0.42], up: 0.1, turn: 0, down: 1.12 } },
  grow(base, N) {
    const h = map(N, (x, y, i) => Math.min(-0.34, base[i] * 0.5) - 0.12 + 0.03 * fbm(x / 120, y / 120, 81, 3));
    const reef = new Uint8Array(N * N);
    const r = rng(82);
    const rounds = 150;
    const born = [];
    // Oldest first, far right; the hot spot has stayed, the floor has moved.
    const line = [[0.83, 0.86, 0, 0.7], [0.62, 0.74, 14, 0.85], [0.8, 0.52, 34, 0.75], [0.52, 0.5, 58, 1.05], [0.3, 0.64, 72, 0.8], [0.36, 0.3, 108, 1.2], [0.14, 0.36, 128, 0.8], [0.13, 0.1, 146, 1.1]];
    for (const [u, v, t, size] of line) born.push({ x: u * N, y: v * N, t, size, s: Math.floor(r() * 1e4) });
    const cone = (b) => { for (let y = 0; y < N; y += 1) for (let x = 0; x < N; x += 1) { const dx = x - b.x, dy = y - b.y; const R = 92 * b.size; const a = Math.atan2(dy, dx); const d = Math.hypot(dx, dy) / (R * (1 + 0.24 * fbm(Math.cos(a) * 1.3 + b.s, Math.sin(a) * 1.3, 83, 2))); if (d > 2.4) continue; const i = y * N + x; const z = -0.5 + 1.12 * b.size ** 0.6 * (d < 1 ? 1 - 0.58 * d : 0.42 * Math.max(0, 1 - (d - 1) / 1.4)) - 0.09 * Math.exp(-((d / 0.13) ** 2)); if (z > h[i]) { h[i] = z; } } };
    for (let t = 0; t < rounds; t += 1) {
      for (const b of born) if (b.t === t) cone(b);
      if (t % 5 === 0) C.rain(h, N, { rounds: 1, cut: 0.32, least: 60, lean: 0.016, creep: 0.12, sea: 0, salt: 84 + t, hold: map(N, (x, y, i) => (h[i] > 0 && !reef[i] ? 1 : 0)) });
      let fresh = null;
      if (t % 10 === 0 || fresh === null) { /* mouths, below */ }
      C.coral(h, reef, N, { sink: 0.0044, grow: 0.0105, fresh: scenes.reef.mouths });
      if (t % 10 === 0) { const f = flow(h, N, { sea: 0, salt: 85 }); const m = new Float32Array(N * N); for (const i of f.order) { if (h[i] <= 0) continue; const j = f.rec[i]; if (j >= 0 && h[j] <= 0 && f.area[i] > 420) { const x = j % N, y = (j / N) | 0; for (let b = -9; b <= 9; b += 1) for (let a = -9; a <= 9; a += 1) if (a * a + b * b < 80 && x + a >= 0 && y + b >= 0 && x + a < N && y + b < N) m[(y + b) * N + x + a] = 1; } } scenes.reef.mouths = m; }
    }
    scenes.reef.mouths = null;
    // Sand thrown up on the side the waves come from: the only land an old ring has; palms' green holds the widest of it.
    const rim = blur(map(N, (x, y, i) => (reef[i] && h[i] > -0.012 ? 1 : 0)), N, 2, 1);
    const deepOf = blur(map(N, (x, y, i) => (h[i] < -0.12 ? 1 : 0)), N, 14, 2);
    const motu = tidy(kinds(N, (x, y, i) => { const wx = G.read(deepOf, N, x - 12, y + 9) - G.read(deepOf, N, x + 12, y - 9); return rim[i] > 0.75 && h[i] < 0 && wx > 0.02 && fbm(x / 26, y / 26, 86, 2) > -0.05 ? 1 : 0; }), N, 60);
    const inland = blur(Float32Array.from(motu), N, 2, 1);
    for (let i = 0; i < N * N; i += 1) if (motu[i]) h[i] = 0.006;
    const wet = tidy(kinds(N, (x, y, i) => (h[i] <= 0 ? 1 : 0)), N, 40);
    const shoal = kinds(N, (x, y, i) => (wet[i] && reef[i] && h[i] > -0.02 ? 1 : 0));
    tidy(shoal, N, 60);
    const hs = blur(h, N, 2, 1);
    const cover = tidy(kinds(N, (x, y, i) => { if (motu[i]) return inland[i] > 0.86 ? 2 : 1; if (wet[i]) return 0; const v = 0.04 * fbm(x / 16, y / 16, 87, 3); return hs[i] < 0.018 ? 1 : hs[i] + v > 0.4 ? 3 : hs[i] + v < 0.2 ? 2 : 4; }), N, 40);
    return { h: map(N, (x, y, i) => (wet[i] ? Math.min(h[i], -0.002) : Math.max(0.004, h[i]))), wet: map(N, (x, y, i) => (wet[i] && !shoal[i] ? 1 : 0)), shoal, cover: kinds(N, (x, y, i) => (shoal[i] ? 5 : cover[i])),
      inks: [{ kind: B.JUNGLE, v: 2, up: 0 }, { kind: B.SAND, v: 3.6, up: 0, white: 0.15 }, { kind: B.JUNGLE, v: 1.6, up: 0.018 }, { kind: B.BASALT, v: 3, up: 0, with: [B.JUNGLE, 2, 0.3] }, { kind: B.JUNGLE, v: 2.6, up: 0.01 }, { kind: B.SHELF, v: 3.6, up: 0, with: [B.SAND, 3.6, 0.5] }],
      lines: [], water: { shallow: { kind: B.SHELF, v: 3.4, white: 0.1 }, deep: { kind: B.SEA, v: 1.1 }, step: 0.045 }, sheet: 0.05, high: 0.9, rake: 0.55, apart: 6 };
  },
};

/* 8. THIRST: too little rain for a whole cover. */
scenes.thirst = {
  title: 'THIRST DRAWS STRIPES',
  cause: 'Too little rain to cover the ground. Plants share shade close by and steal water from farther off: stripes on slopes, spots where it is driest.',
  world: { kind: 'desert', nth: 2 },
  place: { land: 1, mean: [0.05, 0.5], rough: 0.15 },
  sun: [-0.8, 0.25, 0.5],
  views: { near: { at: [0, -0.5], up: 0.0125, turn: 0.1, down: 0.44 }, high: { at: [0, -0.42], up: 0.1, turn: 0, down: 1.12 } },
  grow(base, N) {
    let h = map(N, (x, y, i) => 0.24 + 0.17 * fbm(x / (N * 0.3), y / (N * 0.3), 91, 3, 0.4) + base[i] * 0.15);
    h = fromCoarse(h, N, (g, n, dx) => C.rain(g, n, { rounds: n === N ? 4 : 14, lift: 0.0005, cut: 0.16, least: 2200, lean: 0.006, creep: 0.5, dx }));
    h = blur(h, N, 5, 2);
    const w = blur(h, N, 12, 2);
    const f = flow(h, N);
    const up = C.overWater(f, h, N, 9000);
    const sx = new Float32Array(N * N), sy = new Float32Array(N * N);
    for (let y = 1; y < N - 1; y += 1) for (let x = 1; x < N - 1; x += 1) { const i = y * N + x; const a = (w[i + 1] - w[i - 1]) / 2, b = (w[i + N] - w[i - N]) / 2; const s = Math.hypot(a, b); const k = smooth(0.0002, 0.0011, s) / (s || 1); sx[i] = a * k; sy[i] = b * k; }
    // More rain to the left, and wherever water gathers.
    const wetness = map(N, (x, y, i) => clamp(0.72 - 0.5 * (x / N) + 0.16 * fbm(x / (N * 0.3), y / (N * 0.3), 92, 2) + 0.34 * smooth(0.05, 0.0, up[i]), 0.08, 1));
    const b = C.thirst(N, { wet: wetness, sx, sy, near: 4, far: 11, rounds: 80, seed: 93 });
    const cover = tidy(kinds(N, (x, y, i) => (b[i] > 0.5 ? (wetness[i] > 0.78 ? 2 : 1) : 0)), N, 45);
    const r = rivers(f, N, { least: 9000, width: 1.1, classes: [1, 3, 9], most: 3.4 });
    return { h, wet: new Float32Array(N * N), cover, inks: [{ kind: B.HOT_DESERT, v: 2.9, up: 0, with: [B.SAND, 3, 0.35] }, { kind: B.SAVANNA, v: 1.2, up: 0.017, with: [B.FOREST, 1.8, 0.62] }, { kind: B.FOREST, v: 1.7, up: 0.02 }],
      lines: [{ fields: r.fields, from: [0, 1.6, 3.4], ink: { kind: B.SHELF, v: 2.4, with: [B.SAND, 2.4, 0.25] }, dip: 1, least: 0.8 }], sheet: 0.045, high: 0.9, rake: 0.5, apart: 9 };
  },
};
module.exports = { scenes, B, map, kinds, slopeOf, fromCoarse, WATER };
