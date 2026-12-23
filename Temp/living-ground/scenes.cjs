// LIVING GROUND: the pieces of land. Each says which real world, where on it, which causes ran and in what order, what covers it, and from where it is seen.
// A scene's `grow(base, N, tools)` gives { h, wet, cover (a number a place), inks, lines, water, ... }; draw.cjs does the rest.
const G = require('./grid.cjs');
const C = require('./causes.cjs');
const { fbm, smooth, clamp, blur, resize, flow, tidy, rivers, lineFields, rng, hash, under } = G;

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
  world: { kind: 'temperate', nth: 11 },
  place: { land: 0.93, mean: [0.1, 0.45], rough: 0.4 },
  sun: [-0.8, 0.35, 0.5],
  views: { near: { at: [0.02, -0.5], up: 0.014, turn: 0.1, down: 0.46 }, high: { at: [0, -0.4], up: 0.086, turn: 0, down: 1.18 } },
  grow(base, N, { each }) {
    let h = map(N, (x, y, i) => Math.max(0.015, base[i] * 0.55 + 0.03 * fbm(x / (N * 0.16), y / (N * 0.16), 3, 3)));
    h = fromCoarse(h, N, (g, n, dx) => C.rain(g, n, { rounds: n === N ? 14 : n === N / 2 ? 30 : 60, lift: 0.0135, cut: 0.42, least: 260, lean: 0.0105, creep: 0.35, dx, each: each && ((q, f, r) => each(q, n, r)) }));
    h = blur(h, N, 1, 1);
    const f = flow(h, N);
    const up = blur(C.overWater(f, h, N, 1500), N, 3, 1);
    const wet = new Float32Array(N * N);
    // Dealt by share: the lowest third over its water can feed woods, the next grass, and the driest tops go to straw and stone.
    const [a, b, c] = [under(up, 0.3), under(up, 0.66), under(up, 0.93)];
    const cover = tidy(kinds(N, (x, y, i) => { const v = up[i] + a * 0.25 * fbm(x / 18, y / 18, 8, 3); return v < a ? 1 : v < b ? 0 : v < c ? 3 : 4; }), N, 90);
    const r = rivers(f, N, { least: 1500, width: 0.9, most: 5 });
    return { h, wet, cover, up,
      inks: [{ kind: B.GRASS, v: 3, up: 0 }, { kind: B.FOREST, v: 1.3, up: 0.03 }, { kind: B.FOREST, v: 2.2, up: 0.01 }, { kind: B.SAVANNA, v: 2.8, up: 0 }, { kind: B.ROCK, v: 3, up: 0, white: 0.2 }],
      lines: [{ fields: r.fields, from: [0, 0.7, 1.7, 3.6], ink: { kind: B.SHELF, v: 2.8, white: 0.12 }, dip: 1, least: 1.15 }], sheet: 0.1, high: 0.9, rake: 0.55, apart: 11, rim: 0.8 };
  },
};

/* 2. A DELTA: a river drops its load where it meets the sea, splits, and builds land; mangrove and marsh hold it. */
scenes.delta = {
  title: 'A RIVER BUILDS A DELTA',
  cause: 'The river slows at the sea and drops its mud. The mud splits it, again and again. Marsh roots hold the new land.',
  world: { kind: 'temperate', nth: 13 },
  place: { land: 0.42, mean: [-0.2, 0.15], split: true },
  sun: [-0.8, 0.2, 0.55],
  views: { near: { at: [0.0, -0.36], up: 0.016, turn: 0, down: 0.5 }, high: { at: [0, -0.24], up: 0.088, turn: 0, down: 1.2 } },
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
    const a = C.delta(h, N, { x: ax, y: ay, dir: Math.PI / 2 + 0.8, wide: 6.5, least: 1.5, seed: 21, land: 0.01, old: true });
    const b = C.delta(h, N, { x: ax, y: ay, dir: Math.PI / 2 - 0.75, wide: 6.5, least: 1.5, seed: 33, land: 0.011, old: true });
    const c = C.delta(h, N, { x: ax, y: ay, dir: Math.PI / 2, wide: 7.5, least: 1.3, seed: 48, land: 0.015 });
    old.push(...a.lines, ...b.lines);
    // Between the arms the still water silts up: marsh where it is shut in, ponds where it is not yet.
    for (const [d, up] of [[a, 0.004], [b, 0.0045], [c, 0.006]]) { const shut = blur(map(N, (x, y, i) => (d.built[i] >= 0 ? 1 : 0)), N, 13, 2); for (let i = 0; i < N * N; i += 1) if (h[i] < 0 && shut[i] > 0.4 + 0.24 * fbm((i % N) / 17, ((i / N) | 0) / 17, 19, 3)) { h[i] = up; d.built[i] = 0; } }
    const live = lineFields(N, 3), dead = lineFields(N, 2);
    // (Every arm runs on until it finds the sea.)
    for (const l of [...c.lines, ...old]) { if (l.pts.length < 3) continue; let [x, y, w] = l.pts[l.pts.length - 1]; for (let k = 0; k < 50; k += 1) { x += Math.cos(l.dir) * 2; y += Math.sin(l.dir) * 2; const i = (y | 0) * N + (x | 0); if (x < 2 || y < 2 || x > N - 3 || y > N - 3) break; if (c.built[i] >= 0 && old.includes(l)) break; l.pts.push([x, y, w]); if (h[i] < 0 && k > 3) break; } }
    const calm = (pts) => pts.map((_, n) => { let x = 0, y = 0, w = 0, k = 0; const r = Math.min(4, n, pts.length - 1 - n); for (let m = -r; m <= r; m += 1) { x += pts[n + m][0]; y += pts[n + m][1]; w += pts[n + m][2]; k += 1; } const e = smooth(0, 8, Math.min(n, pts.length - 1 - n)) * 6; return [x / k + e * fbm(x / k / 26, y / k / 26, 203, 2), y / k + e * fbm(x / k / 26, y / k / 26, 204, 2), w / k]; });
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
      water: { shallow: { kind: B.SHELF, v: 3, with: [B.SAND, 3, 0.25] }, deep: { kind: B.SEA, v: 1 }, step: 0.045 }, sheet: 0.09, high: 0.7, rake: 0.5, apart: 11 };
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
  views: { near: { at: [0.1, -0.52], up: 0.0135, turn: -0.15, down: 0.44 }, high: { at: [0, -0.4], up: 0.086, turn: 0, down: 1.18 } },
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
    for (let x = 0; x < N; x += 1) { const cy = N * (0.34 + 0.28 * (x / N)) + N * 0.1 * Math.sin((x / N) * 9.5) * smooth(0, 0.12, x / N) * smooth(1, 0.88, x / N) + N * 0.02 * fbm(x / 60, 2, 7, 2); for (let y = 0; y < N; y += 1) { const d = Math.abs(y - cy); h[y * N + x] -= 0.34 * Math.exp(-((d / 14) ** 2)) + 0.02 * Math.exp(-((d / 90) ** 2)) + 0.08 * (x / N) * Math.exp(-((d / 14) ** 2)); } }
    const hardOf = (z) => (bedOf(z) % 2 === 0 ? 0.35 : 1);
    h = fromCoarse(h, N, (g, n, dx) => {
      const { outlet, inflow } = run(n);
      const rounds = n === N ? 14 : n === N / 2 ? 34 : 60;
      let r = 0;
      const drop = () => { const t = n === N ? 1 : n === N / 2 ? 1 : Math.min(1, r / (rounds * 0.7)); const z = 0.46 + (0.06 - 0.46) * t; for (let i = 0; i < n * n; i += 1) if (outlet[i]) g[i] = z; };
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
      lines: [{ fields: r.fields.slice(1), from: [0, 1.4, 3], ink: { kind: B.SHELF, v: 2.4, with: [B.SAND, 2, 0.2] }, dip: 1, least: 0.9 }], sheet: 0.075, high: 1.4, rake: 0.75, apart: 7, rim: 0.6 };
  },
};

/* 4. DUNES: one wind, sand to spare in the middle and little at the rim, rocks in the way. */
scenes.dunes = {
  title: 'THE WIND COMBS THE SAND',
  cause: 'One steady wind. Much sand makes long waves, little sand makes horned dunes. Behind a rock it is calm.',
  world: { kind: 'desert', nth: 4 },
  place: { land: 1, mean: [0.05, 0.4], rough: 0.12 },
  sun: [0.85, 0.25, 0.42],
  views: { near: { at: [-0.1, -0.5], up: 0.0125, turn: 0.5, down: 0.42 }, high: { at: [0, -0.4], up: 0.086, turn: 0, down: 1.18 } },
  grow(base, N) {
    const n = N / 2;
    const rock = map(n, (x, y) => { const v = fbm(x / (n * 0.14), y / (n * 0.14), 51, 3); const e = Math.min(x, y, n - x, n - y) / n; return v > 0.38 && e > 0.06 ? Math.round(16 * smooth(0.38, 0.46, v) + 12 * smooth(0.47, 0.52, v)) : 0; });
    const sand = map(n, (x, y) => { const v = 0.5 + 0.9 * fbm(x / (n * 0.4), y / (n * 0.4), 52, 2) + 0.5 * (0.5 - y / n); const a = clamp(v, 0.05, 1) * 9; return Math.floor(a + hash(x, y, 53)); });
    C.wind(sand, rock, n, { rounds: 230, hop: 5, seed: 54 });
    const slab = 0.0094;
    const s = blur(resize(sand, n, N), N, 2, 3), k = blur(resize(rock, n, N), N, 1, 1);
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
  world: { kind: 'temperate', nth: 12 },
  place: { land: 0.95, mean: [0.25, 0.8], rough: 0.5 },
  sun: [-0.8, 0.2, 0.5],
  views: { near: { at: [0.5, -0.66], up: 0.0175, turn: 0.05, down: 0.46 }, high: { at: [0, -0.4], up: 0.086, turn: 0, down: 1.18 } },
  grow(base, N) {
    let h = map(N, (x, y, i) => Math.max(0.02, base[i] * 0.4 + 0.28 * smooth(0.55, 0.1, Math.abs(x / N - 0.5 + 0.12 * fbm(y / (N * 0.3), 3, 61, 2))) + 0.05 * fbm(x / (N * 0.1), y / (N * 0.1), 62, 3)));
    h = fromCoarse(h, N, (g, n, dx) => C.rain(g, n, { rounds: n === N ? 10 : n === N / 2 ? 24 : 50, lift: 0.027, cut: 0.36, least: 700, lean: 0.0125, creep: 0.3, dx }));
    const line = 0.5;
    const q = C.ice(h, N, { line, feed: 0.35, melt: 1.1, wide: 1.35, deep: 0.013 });
    h = blur(h, N, 2, 1);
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
    }), N, 420);
    const r = rivers(f, N, { least: 2600, width: 0.8, most: 3.5, until: wet });
    return { h, wet: Float32Array.from(wet), deep, cover, ice: q,
      inks: [{ kind: B.TUNDRA, v: 2.7, up: 0, with: [B.GRASS, 2.6, 0.45] }, { kind: B.BOREAL, v: 2, up: 0.018 }, { kind: B.GRASS, v: 2.5, up: 0 }, { kind: B.ROCK, v: 2.6, up: 0, white: 0.1 }, { kind: B.SNOW, v: 3, up: 0.01 }],
      lines: [{ fields: r.fields, from: [0, 0.7, 1.7, 3.6], ink: { kind: B.SHELF, v: 2.8, white: 0.1 }, dip: 1, least: 1.15 }], water: { shallow: { kind: B.SHELF, v: 2.7 }, deep: { kind: B.SEA, v: 1.2 }, step: 0.02 }, sheet: 0.13, crag: 0.6, high: 1.3, rake: 0.6, apart: 8, rim: 0.6 };
  },
};

/* 6. SALT: a sea that dried by stages; its floor cracked into plates; what is left is brine, pink with what lives in it. */
scenes.salt = {
  title: 'A SEA DRIED AND CRACKED',
  cause: 'Each step on the shore is an old waterline. The mud shrank and split. Pink is life: it blooms where the brine is strongest.',
  world: { kind: 'desert', nth: 8 },
  place: { land: 1, mean: [0, 0.3], rough: 0.2, low: true },
  sun: [-0.8, 0.25, 0.45],
  views: { near: { at: [0.05, -0.36], up: 0.0115, turn: 0.05, down: 0.42 }, high: { at: [0, -0.4], up: 0.086, turn: 0, down: 1.18 } },
  grow(base, N) {
    const mid = [N * 0.5, N * 0.52];
    const bowl = map(N, (x, y, i) => { const d = Math.hypot((x - mid[0]) * 0.86, y - mid[1]) / N; return Math.max(0, 1.5 * (d - 0.24) ** 1.0) * (d > 0.24 ? 1 : 0) + 0.13 * fbm(x / (N * 0.2), y / (N * 0.2), 71, 2) * smooth(0.12, 0.4, d) + base[i] * 0.15 * smooth(0.24, 0.4, d); });
    // The lake stood at these heights, longest at some: each time its waves cut a step.
    const stand = [0.03, 0.065, 0.12, 0.155, 0.22, 0.3];
    const floor = 0.065;
    const h = map(N, (x, y, i) => { const z = bowl[i]; if (z <= stand[0]) return floor; let n = 0; while (n + 1 < stand.length && z > stand[n + 1]) n += 1; if (n + 1 >= stand.length) return floor + z; const a = stand[n], b = stand[n + 1], t = (z - a) / (b - a); return floor + a + (b - a) * smooth(0.72, 1, t) * 0.92 + (b - a) * 0.08 * t; });
    const flat = kinds(N, (x, y, i) => (bowl[i] <= stand[0] ? 1 : 0));
    tidy(flat, N, 4000);
    const inside = blur(Float32Array.from(flat), N, 24, 2);
    // The mud is thickest in the middle: it dries slowest there and its plates are the largest.
    const lines = lineFields(N, 4);
    C.cracks(lines, N, { size: (x, y) => 17 + 46 * G.read(inside, N, x, y) ** 2, wide: 3, seed: 73 });
    for (const g of lines) for (let i = 0; i < N * N; i += 1) if (!flat[i]) g[i] = -G.REACH;
    // Brine, in the lowest corner of the floor.
    const pool = map(N, (x, y) => { const d = Math.hypot((x - mid[0] - N * 0.1) * 0.8, y - mid[1] - N * 0.03) / N + 0.045 * fbm(x / 90, y / 90, 74, 4); return 0.125 - d; });
    const wet = tidy(kinds(N, (x, y, i) => (flat[i] && pool[i] > 0.028 ? 1 : 0)), N, 300);
    const cover = tidy(kinds(N, (x, y, i) => { if (!flat[i]) return bowl[i] > 0.3 ? 5 : 1; const p = pool[i]; return p > 0.012 ? 2 : p > -0.006 ? 3 : p > -0.028 ? 4 : 0; }), N, 120);
    for (const g of lines) for (let i = 0; i < N * N; i += 1) if (pool[i] > 0.008) g[i] = -G.REACH;
    const deep = map(N, (x, y, i) => (wet[i] ? 0.004 + (pool[i] - 0.028) * 0.9 : 0));
    return { h: map(N, (x, y, i) => (flat[i] ? floor - deep[i] : h[i])), wet: Float32Array.from(wet), deep, cover, level: true,
      inks: [{ kind: B.SALT, v: 3, up: 0, white: 0.34, own: true }, { kind: B.HOT_DESERT, v: 2.6, up: 0 }, { kind: B.RUST, v: 3.6, up: 0, white: 0.16, own: true }, { kind: B.RUST, v: 4, up: 0, white: 0.46, own: true }, { kind: B.SALT, v: 4, up: 0, white: 0.7, own: true }, { kind: B.ROCK, v: 2.4, up: 0, with: [B.HOT_DESERT, 2.6, 0.5] }],
      lines: [{ fields: lines, from: [0, 1.1, 2.0, 3.0], ink: { kind: B.ROCK, v: 1.6, with: [B.SALT, 2, 0.35] }, dip: 1, least: 0.62 }],
      water: { shallow: { kind: B.SHELF, v: 3, with: [B.RUST, 3.4, 0.4], own: true }, deep: { kind: B.SHELF, v: 1.2 }, step: 0.018 }, sheet: 0.05, high: 0.9, rake: 0.4, apart: 7 };
  },
};

/* 7. CORAL: a hot spot under a moving floor makes islands one after another; each sinks; its reef keeps up with the light. */
scenes.reef = {
  title: 'ISLANDS SINK, REEFS STAY',
  cause: 'One hot spot makes island after island. Each old one sinks. Coral keeps growing up to the light, and a ring is left.',
  world: { kind: 'ocean', nth: 9 },
  place: { land: 0.03, mean: [-1, 0] },
  sun: [-0.8, 0.2, 0.55],
  views: { near: { at: [-0.05, -0.46], up: 0.0155, turn: 0.12, down: 0.48 }, high: { at: [0, -0.4], up: 0.086, turn: 0, down: 1.18 } },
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
      if (t % 5 === 0) C.rain(h, N, { rounds: 1, cut: 0.018, least: 60, lean: 0.016, creep: 0.12, sea: 0, salt: 84 + t, hold: map(N, (x, y, i) => (h[i] > 0 && !reef[i] ? 1 : 0)) });
      let fresh = null;
      if (t % 10 === 0 || fresh === null) { /* mouths, below */ }
      C.coral(h, reef, N, { sink: 0.0036, grow: 0.013, fresh: scenes.reef.mouths });
      if (t % 10 === 0) { const f = flow(h, N, { sea: 0, salt: 85 }); const m = new Float32Array(N * N); for (const i of f.order) { if (h[i] <= 0) continue; const j = f.rec[i]; if (j >= 0 && h[j] <= 0 && f.area[i] > 420) { const x = j % N, y = (j / N) | 0; for (let b = -9; b <= 9; b += 1) for (let a = -9; a <= 9; a += 1) if (a * a + b * b < 80 && x + a >= 0 && y + b >= 0 && x + a < N && y + b < N) m[(y + b) * N + x + a] = 1; } } scenes.reef.mouths = m; }
    }
    scenes.reef.mouths = null;
    // Sand thrown up on the side the waves come from: the only land an old ring has; palms' green holds the widest of it.
    const rim = blur(map(N, (x, y, i) => (reef[i] && h[i] > -0.012 ? 1 : 0)), N, 2, 1);
    const deepOf = blur(map(N, (x, y, i) => (h[i] < -0.12 ? 1 : 0)), N, 14, 2);
    const motu = tidy(kinds(N, (x, y, i) => { const wx = G.read(deepOf, N, x - 12, y + 9) - G.read(deepOf, N, x + 12, y - 9); return rim[i] > 0.75 && h[i] < 0 && wx > 0.02 && fbm(x / 30, y / 30, 86, 3) > -0.02 ? 1 : 0; }), N, 60);
    const inland = blur(Float32Array.from(motu), N, 2, 1);
    for (let i = 0; i < N * N; i += 1) if (motu[i]) h[i] = 0.006;
    const wet = tidy(kinds(N, (x, y, i) => (h[i] <= 0 ? 1 : 0)), N, 40);
    const shoal = kinds(N, (x, y, i) => (wet[i] && reef[i] && h[i] > -0.02 ? 1 : 0));
    tidy(shoal, N, 60);
    const hs = blur(h, N, 2, 1);
    const cover = tidy(kinds(N, (x, y, i) => { if (motu[i]) return inland[i] > 0.97 ? 2 : 1; if (wet[i]) return 0; const v = 0.04 * fbm(x / 16, y / 16, 87, 3); return hs[i] < 0.018 ? 1 : hs[i] + v > 0.4 ? 3 : hs[i] + v < 0.2 ? 2 : 4; }), N, 40);
    return { h: map(N, (x, y, i) => (wet[i] ? Math.min(h[i], -0.002) : Math.max(0.004, h[i]))), wet: map(N, (x, y, i) => (wet[i] && !shoal[i] ? 1 : 0)), shoal, cover: kinds(N, (x, y, i) => (shoal[i] ? 5 : cover[i])),
      inks: [{ kind: B.JUNGLE, v: 2, up: 0 }, { kind: B.SAND, v: 3.6, up: 0, white: 0.15 }, { kind: B.JUNGLE, v: 2.7, up: 0.018 }, { kind: B.BASALT, v: 3, up: 0, with: [B.JUNGLE, 2, 0.3] }, { kind: B.JUNGLE, v: 3.5, up: 0.01 }, { kind: B.SHELF, v: 4, up: 0, with: [B.SAND, 4, 0.3], white: 0.3, own: true }],
      lines: [], water: { shallow: { kind: B.SHELF, v: 3.4, white: 0.1 }, deep: { kind: B.SEA, v: 1.1 }, step: 0.045 }, sheet: 0.08, high: 0.9, rake: 0.55, apart: 8 };
  },
};

/* 8. THIRST: too little rain for a whole cover. */
scenes.thirst = {
  title: 'THIRST DRAWS STRIPES',
  cause: 'Too little rain to cover the ground. Plants share shade close by and steal water from farther off: stripes on slopes, spots where it is driest.',
  world: { kind: 'desert', nth: 4 },
  place: { land: 1, mean: [0.05, 0.5], rough: 0.15 },
  sun: [-0.8, 0.25, 0.5],
  views: { near: { at: [0, -0.5], up: 0.0125, turn: 0.1, down: 0.44 }, high: { at: [0, -0.4], up: 0.086, turn: 0, down: 1.18 } },
  grow(base, N) {
    let h = map(N, (x, y, i) => 0.24 + 0.17 * fbm(x / (N * 0.3), y / (N * 0.3), 91, 3, 0.4) + base[i] * 0.15);
    h = fromCoarse(h, N, (g, n, dx) => C.rain(g, n, { rounds: n === N ? 4 : 14, lift: 0.0005, cut: 0.16, least: 2200, lean: 0.006, creep: 0.5, dx }));
    h = blur(h, N, 5, 2);
    const w = blur(h, N, 12, 2);
    const f = flow(h, N);
    const up = C.overWater(f, h, N, 9000);
    const sx = new Float32Array(N * N), sy = new Float32Array(N * N);
    for (let y = 1; y < N - 1; y += 1) for (let x = 1; x < N - 1; x += 1) { const i = y * N + x; const a = (w[i + 1] - w[i - 1]) / 2, b = (w[i + N] - w[i - N]) / 2; const s = Math.hypot(a, b); const k = smooth(0.00005, 0.0005, s) / (s || 1); sx[i] = a * k; sy[i] = b * k; }
    // More rain to the left, and wherever water gathers.
    const wetness = map(N, (x, y, i) => clamp(0.66 - 0.44 * (x / N) + 0.16 * fbm(x / (N * 0.3), y / (N * 0.3), 92, 2) + 0.4 * smooth(0.016, 0.0, up[i]), 0.08, 1));
    const b = C.thirst(N, { wet: wetness, sx, sy, near: 4, far: 11, rounds: 80, seed: 93 });
    const cover = tidy(kinds(N, (x, y, i) => (b[i] > 0.5 ? (wetness[i] > 0.78 ? 2 : 1) : 0)), N, 45);
    const r = rivers(f, N, { least: 9000, width: 1.1, classes: [1, 3, 9], most: 3.4 });
    return { h, wet: new Float32Array(N * N), cover, inks: [{ kind: B.HOT_DESERT, v: 2.9, up: 0, with: [B.SAND, 3, 0.35] }, { kind: B.SAVANNA, v: 1.2, up: 0.017, with: [B.FOREST, 1.8, 0.62] }, { kind: B.FOREST, v: 1.7, up: 0.02 }],
      lines: [{ fields: r.fields, from: [0, 1.6, 3.4], ink: { kind: B.SHELF, v: 2.4, with: [B.SAND, 2.4, 0.25] }, dip: 1, least: 1.15 }], sheet: 0.09, high: 0.9, rake: 0.5, apart: 12 };
  },
};
/* 9. FIRE: woods that burn when they are old enough; every scar a patch of one age. Under a red sun leaves are dark, to drink all of a poor light. */
scenes.fire = {
  title: 'FIRE KEEPS THE WOODS IN PATCHES',
  cause: 'Lightning burns old woods. Rivers stop it. Every scar grows back at its own age. Under a red sun leaves are nearly black, to catch all its light.',
  world: { kind: 'temperate', nth: 8 },
  place: { land: 1, mean: [0.05, 0.45], rough: 0.2 },
  sun: [-0.8, 0.25, 0.45],
  views: { near: { at: [0, -0.5], up: 0.0135, turn: -0.35, down: 0.45 }, high: { at: [0, -0.4], up: 0.086, turn: 0, down: 1.18 } },
  grow(base, N) {
    let h = map(N, (x, y, i) => Math.max(0.03, 0.16 + base[i] * 0.3 + 0.1 * fbm(x / (N * 0.25), y / (N * 0.25), 101, 3)));
    h = fromCoarse(h, N, (g, n, dx) => C.rain(g, n, { rounds: n === N ? 8 : 24, lift: 0.004, cut: 0.3, least: 1100, lean: 0.0075, creep: 0.4, dx }));
    h = blur(h, N, 2, 1);
    const f = flow(h, N);
    const r = rivers(f, N, { least: 3000, width: 1, most: 4.5 });
    const M = N / 2;
    const block = resize(map(N, (x, y, i) => (r.fields[1][i] > -1.5 ? 1 : 0)), N, M).map((v) => (v > 0.3 ? 1 : 0));
    const age = C.fires(M, { rounds: 120, burns: 4, block, wx: 0.75, wy: 0.35, up: resize(h, N, M), seed: 103, start: 40 });
    const a = blur(resize(age, M, N), N, 1, 1);
    const up = blur(C.overWater(f, h, N, 3000), N, 3, 1);
    const damp = under(up, 0.14);
    const cover = tidy(kinds(N, (x, y, i) => (a[i] < 7 ? 1 : a[i] < 20 ? 2 : a[i] < 42 ? 3 : up[i] < damp ? 4 : 0)), N, 260);
    return { h, wet: new Float32Array(N * N), cover,
      inks: [{ kind: B.BOREAL, v: 1.1, up: 0.03, own: true, with: [B.RUST, 0.6, 0.45] }, { kind: B.ASH, v: 0.6, up: 0, own: true }, { kind: B.RUST, v: 2.9, up: 0, own: true, with: [B.SAND, 2.8, 0.35] }, { kind: B.RUST, v: 1.9, up: 0.012, own: true, with: [B.BOREAL, 2, 0.25] }, { kind: B.BOREAL, v: 0.6, up: 0.034, own: true, with: [B.RUST, 0.4, 0.3] }],
      lines: [{ fields: r.fields, from: [0, 0.7, 1.7, 3.6], ink: { kind: B.SHELF, v: 2.8, white: 0.1 }, dip: 1, least: 1.15 }], sheet: 0.13, high: 1.2, rake: 0.45, apart: 12, rim: 0.35 };
  },
};
require('./provinces.cjs')(scenes, { B, map, kinds, slopeOf, fromCoarse });
/* 6 again, as a law of the place (pan.cjs): what the site can ask for one point at a time. */
let pan = null;
scenes.pan = {
  title: 'THE DRIED SEA, ASKED PLACE BY PLACE', cause: 'One number, how deep the sea was, gives the pool, the salt, the mud and the size of its plates.',
  world: { kind: 'desert', nth: 8 }, sun: [-0.8, 0.25, 0.45],
  views: { near: { at: [0.05, -0.36], up: 0.0115, turn: 0.05, down: 0.42 }, high: { at: [0, -0.4], up: 0.086, turn: 0, down: 1.18 } },
  at(w) { const { makePan, square, lookAt } = require('./pan.cjs'); const T = require('./round-world.cjs').terrain(); const P = makePan(T, w); const S = square(lookAt(T, P), Math.tan(0.12), 1024); pan = { P, S }; return { c: S.c, e: S.e, n: S.n, mean: 0, land: 1, rough: 0 }; },
  grow(base, N) {
    const { P } = pan; const half = Math.tan(0.12), s = (2 * half) / N; const S = require('./pan.cjs').square(pan.S.c, half, N);
    const lines = lineFields(N, 4), ridges = lineFields(N, 1); const cover = new Uint8Array(N * N), wet = new Float32Array(N * N), deep = new Float32Array(N * N), h = new Float32Array(N * N);
    for (let y = 0; y < N; y += 1) for (let x = 0; x < N; x += 1) { const i = y * N + x; const q = S.q(x, y); const o = P.placeAt(q);
      const t = o.out / 0.03, k = Math.floor(t); h[i] = 0.065 + (o.out > 0 ? 0.05 * (k + smooth(0.75, 1, t - k)) + 0.03 * t * 0.3 : 0.012 * smooth(0.05, 0, -o.out) - 0.01 * smooth(0.02, 0, o.toSalt));
      cover[i] = { MUD: 0, SHORE: 1, RED: 2, POOL: 2, PINK: 3, SALT: 4 }[o.zone]; if (o.zone === 'POOL') { wet[i] = 1; deep[i] = 0.004 + 0.5 * o.water; }
      const c = P.crackAt(q, o); if (c.v > -0.004) for (let g = 0; g < 4; g += 1) if (c.gen <= 7 - 2 * g) lines[g][i] = Math.max(-G.REACH, c.v / s); const rv = P.ridgeAt(q, o); if (rv > -0.004) ridges[0][i] = Math.max(-G.REACH, rv / s); }
    return { h: map(N, (x, y, i) => h[i] - deep[i]), wet, deep, cover, level: true,
      inks: [{ kind: B.SALT, v: 3, up: 0, white: 0.34, own: true }, { kind: B.HOT_DESERT, v: 2.6, up: 0 }, { kind: B.RUST, v: 3.6, up: 0, white: 0.16, own: true }, { kind: B.RUST, v: 4, up: 0, white: 0.46, own: true }, { kind: B.SALT, v: 4, up: 0, white: 0.7, own: true }],
      lines: [{ fields: lines, from: [0, 1.1, 2.0, 3.0], ink: { kind: B.ROCK, v: 1.6, with: [B.SALT, 2, 0.35] }, dip: 1, least: 0.62 }, { fields: ridges, from: [0], until: 1.6, ink: { kind: B.SALT, v: 4, white: 0.95, own: true }, dip: 0, least: 0.5 }],
      water: { shallow: { kind: B.SHELF, v: 3, with: [B.RUST, 3.4, 0.4], own: true }, deep: { kind: B.SHELF, v: 1.2 }, step: 0.018 }, sheet: 0.05, high: 0.9, rake: 0.4, apart: 7 };
  },
};
/* ICE on the grown land (ice2.cjs), real worlds: one where it still lies, one where it lay. */
const iceScene = (kind, nth, lying, title) => { let got = null; return {
  title, cause: 'Snow over what melts runs down the valleys as ice. It ends where it is used up.', world: { kind, nth }, sun: [-0.8, 0.2, 0.5],
  views: { near: { at: [0.1, -0.5], up: 0.0165, turn: 0.05, down: 0.44 }, high: { at: [0, -0.4], up: 0.086, turn: 0, down: 1.18 } },
  at(w) { const { makeIce, spotOf, terrain, worldsOf } = require('./ice2.cjs'); const T = terrain(); const I = makeIce(T, worldsOf(T, kind, nth + 1)[nth]); const S = require('./pan.cjs').square(spotOf(I, lying), Math.tan(0.12), 1024); got = { I, S }; return { c: S.c, e: S.e, n: S.n, mean: 0, land: 1, rough: 0 }; },
  grow(base, N) {
    const { I } = got; const S = require('./pan.cjs').square(got.S.c, Math.tan(0.12), N); const h = new Float32Array(N * N), ice = new Float32Array(N * N), lake = new Float32Array(N * N), heat = new Float32Array(N * N), wetness = new Float32Array(N * N);
    for (let y = 0; y < N; y += 1) for (let x = 0; x < N; x += 1) { const i = y * N + x; const say = I.sayAt(2, S.q(x, y)); for (const [p, u, v, k] of say) { const o = I.iced(p); h[i] += k * G.read(o.h, I.N, u, v); ice[i] += k * G.read(o.ice, I.N, u, v); lake[i] += k * G.read(o.lake, I.N, u, v); heat[i] += k * G.read(o.heat, I.N, u, v); wetness[i] += k * G.read(o.wet, I.N, u, v); } }
    const steep = blur(slopeOf(h, N), N, 3, 1); for (let i = 0; i < N * N; i += 1) if (h[i] > 0 && ice[i] < 0.004 && lake[i] < 0.004) h[i] += 0.02 * fbm((i % N) / 16, ((i / N) | 0) / 16, 91, 3) * smooth(0.002, 0.008, steep[i]);
    const wet = tidy(kinds(N, (x, y, i) => (h[i] <= 0 || (lake[i] > 0.005 && ice[i] < 0.004) ? 1 : 0)), N, 90); const t = map(N, (x, y, i) => heat[i] - I.LAPSE * Math.max(0, h[i]));
    const cold0 = heat.reduce((a, v) => a + v, 0) / heat.length < -8; const cover = tidy(kinds(N, (x, y, i) => { const v = 0.8 * fbm(x / 26, y / 26, 92, 3); if (ice[i] > 0.004) return t[i] > -6 - v * 4 && ice[i] < 0.14 ? 3 : 2; if (steep[i] > 0.0135 + 0.003 * v) return 1; if (t[i] + v * 3 < -6) return wetness[i] > (cold0 ? 0.03 : 0.3) ? 2 : 6; if (t[i] + v * 2 < 0.5) return 0; if (wetness[i] < 0.2) return 6; return t[i] + v * 2 < 9 ? 4 : 5; }), N, 160);
    const top = map(N, (x, y, i) => (ice[i] > 0.004 ? h[i] + ice[i] : lake[i] > 0.005 ? h[i] + lake[i] : h[i])); const deep = map(N, (x, y, i) => (wet[i] ? (h[i] <= 0 ? -h[i] : lake[i]) : 0)); const cold = t.reduce((a, v) => a + v, 0) / t.length < -6;
    return { h: map(N, (x, y, i) => (wet[i] ? Math.max(0, top[i]) - deep[i] : top[i])), wet: Float32Array.from(wet), deep, cover,
      inks: [{ kind: B.TUNDRA, v: 2.7, up: 0 }, { kind: B.ROCK, v: 2.2, up: 0 }, { kind: B.SNOW, v: 3, up: 0.006 }, { kind: B.ICE, v: 2.6, up: 0, with: [B.SHELF, 3, 0.3] }, { kind: B.BOREAL, v: 2, up: 0.016 }, { kind: B.GRASS, v: 2.5, up: 0 }, { kind: B.COLD_DESERT, v: 2.6, up: 0 }], lines: [],
      water: cold ? { shallow: { kind: B.SEA_ICE, v: 2.6 }, deep: { kind: B.SEA_ICE, v: 1.6 }, step: 0.03 } : { shallow: { kind: B.SHELF, v: 2.7 }, deep: { kind: B.SEA, v: 1.2 }, step: 0.03 }, sheet: 0.13, crag: 0.6, high: 1.3, rake: 0.6, apart: 8, rim: 0.6 };
  } }; };
scenes.icelands = iceScene('ice', 2, true, 'WHERE THE ICE STILL LIES'); scenes.oldice = iceScene('temperate', 1, false, 'WHERE THE ICE HAS GONE'); scenes.oldice2 = iceScene('temperate', 5, false, 'WHERE THE ICE HAS GONE, 2'); scenes.icelands2 = iceScene('ice', 5, true, 'WHERE THE ICE STILL LIES, 2');
/* CANYONS IN BEDS on the grown land (canyon.cjs). */
const canyonScene = (kind, nth, title, back = false) => { let got = null; return {
  title, cause: 'A river from far away saws down through a dry land. Hard beds stand as cliffs, soft ones slope between them.', world: { kind, nth }, sun: [-0.75, 0.25, 0.5],
  views: { near: { at: [0.1, -0.5], up: 0.0135, turn: -0.12, down: 0.44 }, high: { at: [0, -0.4], up: 0.086, turn: 0, down: 1.18 } },
  at(w) { const { terrain, worldsOf } = require('./ice2.cjs'); const { makeCanyon, spotOf } = require('./canyon.cjs'); const { makeRound } = require(process.env.OTHER ? './other-round.cjs' : './round2.cjs'); const T = terrain(); const v = worldsOf(T, kind, nth + 1)[nth]; const C = makeCanyon(T, v, makeRound(T, v)); const S = require('./pan.cjs').square(spotOf(C), Math.tan(0.12), 1024); got = { C, S }; return { c: S.c, e: S.e, n: S.n, mean: 0.4, land: 1, rough: 0 }; },
  grow(base, N) {
    const { C } = got; const S = require('./pan.cjs').square(got.S.c, Math.tan(0.12), N); const h0 = new Float32Array(N * N), wetL = new Float32Array(N * N), E = 8, M = Math.ceil((N - 1) / E) + 1; const cb = new Float32Array(M * M), ct = new Float32Array(M * M); for (let y = 0; y < M; y += 1) for (let x = 0; x < M; x += 1) { const q = S.q(x * E, y * E); cb[y * M + x] = C.bareAt(q); ct[y * M + x] = C.tilt(q); }
    const near = new Float32Array(N * N).fill(-9), step = (2 * Math.tan(0.12)) / N; for (let y = 0; y < N; y += 1) for (let x = 0; x < N; x += 1) { const i = y * N + x; for (const [p, u, v, k] of C.sayAt(2, S.q(x, y))) h0[i] += k * G.read(back ? C.cut(p).pre : C.cut(p).h, C.N, u, v); }
    const hs = blur(h0, N, 1, 1); for (let i = 0; i < N * N; i += 1) if (hs[i] > 0) hs[i] += 0.006 * fbm((i % N) / 14, ((i / N) | 0) / 14, 93, 3) * smooth(0, 0.05, hs[i]);
    const bare = map(N, (x, y) => G.read(cb, M, x / E, y / E)), tilt = map(N, (x, y) => G.read(ct, M, x / E, y / E)); const h = map(N, (x, y, i) => (back ? hs[i] : C.drawn(hs[i], bare[i], tilt[i])));
    const f = flow(hs, N, { sea: 0 }); const r = rivers(f, N, { least: 5200, width: 0.7, classes: [1, 5, 25], most: 4, until: map(N, (x, y, i) => (hs[i] <= 0 ? 1 : 0)) });
    const green = blur(map(N, (x, y, i) => (r.fields[0][i] > -3 ? 1 : 0)), N, 2, 1); const steep = blur(slopeOf(h, N), N, 5, 1); const cover = tidy(kinds(N, (x, y, i) => { if (green[i] > 0.35 || bare[i] < 0.2) return 1; const o = C.beds.of(hs[i] + 0.06 + tilt[i]); return steep[i] < 0.0085 ? 0 : 2 + (o.hard ? 4 : 0) + o.ink; }), N, 60);
    const soft = [[B.SAND, 2.6, B.RUST, 0.2], [B.HOT_DESERT, 2.7, B.SAND, 0.3], [B.SAND, 2.9, B.RUST, 0.1], [B.RUST, 3, B.SAND, 0.55]], hard = [[B.RUST, 2, B.SAND, 0.2], [B.ROCK, 2.4, B.RUST, 0.4], [B.RUST, 2.5, B.SAND, 0.35], [B.SAND, 2.2, B.RUST, 0.4]]; const paint = [...soft, ...hard].map(([kind2, v, o, k]) => ({ kind: kind2, v, with: [o, v, k], up: 0 })); const wet = kinds(N, (x, y, i) => (hs[i] <= 0 ? 1 : 0));
    return { h, wet: Float32Array.from(wet), deep: map(N, (x, y, i) => Math.max(0, -hs[i])), cover, inks: [{ kind: B.HOT_DESERT, v: 2.6, up: 0 }, { kind: B.GRASS, v: 2, up: 0.01 }, ...paint],
      lines: [{ fields: r.fields.slice(0, 2), from: [0, 1.4], ink: { kind: B.SHELF, v: 2.4, with: [B.SAND, 2, 0.2] }, dip: 1, least: 0.9 }], sheet: 3, crag: 0.6, high: 1.2, rake: 0.75, apart: 7, rim: 0.6 };
  } }; };
scenes.canyons = canyonScene('desert', 4, 'CANYONS IN BEDS'); scenes.canyons2 = canyonScene('desert', 7, 'CANYONS IN BEDS, 2'); scenes.canyonsbefore = canyonScene('desert', 4, 'THE SAME WITHOUT', true);
/* SHORES AND ROOTS on the grown land (shores.cjs). */
const shoreScene = (kind, nth, title, what) => { let got = null; return {
  title, cause: '', world: { kind, nth }, sun: [-0.8, 0.3, 0.5],
  views: { near: { at: [0.06, -0.46], up: 0.0145, turn: -0.05, down: 0.46 }, high: { at: [0, -0.4], up: 0.086, turn: 0, down: 1.18 } },
  at(w) { const { terrain, worldsOf } = require('./ice2.cjs'); const { makeShores } = require('./shores.cjs'); const { makeRound } = require('./other-round.cjs'); const T = terrain(); const v = worldsOf(T, kind, nth + 1)[nth]; const S = makeShores(T, v, makeRound(T, v)); const W = S.world; let c = [1, 0, 0], turn = 0;
    if (what === 'delta') { const m = S.mouths.filter((o) => S.grown(o) !== null).sort((a, b) => S.grown(b).lines.length + S.grown(b).added * 4000 - S.grown(a).lines.length - S.grown(a).added * 4000)[0]; c = S.grown(m).q; const g = S.grown(m); const l = Math.hypot(c[0], c[2]), e0 = [c[2] / l, 0, -c[0] / l], n0 = [c[1] * e0[2], c[2] * e0[0] - c[0] * e0[2], -c[1] * e0[0]]; const sx = Math.cos(g.dir), sy = Math.sin(g.dir); const to = [0, 1, 2].map((i) => g.S.e[i] * sx + g.S.n[i] * sy); turn = Math.atan2(to[0] * n0[0] + to[1] * n0[1] + to[2] * n0[2], to[0] * e0[0] + to[1] * e0[1] + to[2] * e0[2]) - Math.PI / 2; c = c.map((v2, i) => v2 + to[i] * 0.022); const k = Math.hypot(...c); c = c.map((v2) => v2 / k); }
    else { let top = -9; for (let i = 0; i < W.h.length; i += 1) { const q = [W.at[i * 3], W.at[i * 3 + 1], W.at[i * 3 + 2]]; if (Math.abs(q[1]) > 0.62) continue; T.climateAt(v, ...q, Math.max(0, W.h[i])); const wet = T.CLIMATE[1], t = T.CLIMATE[0]; let m; if (what === 'cliff') { if (!(W.own[i] > 0 && W.own[i] < 0.1)) continue; m = S.cliff(0.01, q) * 20 + Math.min(0.5, S.high[i]) * 2 - Math.abs(wet - 0.45) - (t < 2 ? 2 : 0); } else { if (W.h[i] < 0.12 || W.h[i] > 0.34) continue; let lo = 1, hi = 0; for (let k = 0; k < 8; k += 1) { const a = k * 0.785, L2 = Math.hypot(q[0], q[2]), e = [q[2] / L2, 0, -q[0] / L2], n = [q[1] * e[2], q[2] * e[0] - q[0] * e[2], -q[1] * e[0]]; const p = q.map((o, j) => o + 0.06 * (Math.cos(a) * e[j] + Math.sin(a) * n[j])); T.climateAt(v, ...p, 0); lo = Math.min(lo, T.CLIMATE[1]); hi = Math.max(hi, T.CLIMATE[1]); if (S.worldAt(W.h, p) <= 0.02) { lo = 9; break; } } if (lo > 1) continue; m = Math.min(hi, 0.7) - Math.abs(lo - 0.22) * 2 - (t < 6 || t > 32 ? 1 : 0); } if (m > top) { top = m; c = q; } } }
    const Q = require('./pan.cjs').square(c, Math.tan(0.12), 1024, turn); got = { S, Q, T, v, turn }; return { c: Q.c, e: Q.e, n: Q.n, mean: 0.2, land: 1, rough: 0 }; },
  grow(base, N) {
    const { S, T, v } = got; const Q = require('./pan.cjs').square(got.Q.c, Math.tan(0.12), N, got.turn); const h = new Float32Array(N * N), arm = new Float32Array(N * N).fill(-1), fresh = new Float32Array(N * N), step = (2 * Math.tan(0.12)) / N; const near = what === 'delta' ? S.mouths.filter((m) => S.grown(m) !== null && Math.hypot(...S.grown(m).q.map((o, i) => o - Q.c[i])) < 0.24) : [];
    const E = 8, M = Math.ceil((N - 1) / E) + 1, ch = new Float32Array(M * M), cw = new Float32Array(M * M); for (let y = 0; y < M; y += 1) for (let x = 0; x < M; x += 1) { const q = Q.q(x * E, y * E); T.climateAt(v, ...q, 0); ch[y * M + x] = T.CLIMATE[0]; cw[y * M + x] = T.CLIMATE[1]; }
    for (let y = 0; y < N; y += 1) for (let x = 0; x < N; x += 1) { const i = y * N + x, q = Q.q(x, y); for (const [p, a, b, k] of S.sayAt(2, q)) h[i] += k * G.read(p.h, S.N, a, b); if (Math.abs(h[i]) < 0.03) { const s = T.sample(v, ...q, step, false) - T.sample(v, ...q, 0.001, false); h[i] = h[i] > 0 ? Math.max(1e-4, h[i] + s) : Math.min(-1e-4, h[i] + s); } if (what === 'cliff') h[i] = S.cliff(h[i], q); for (const m of near) { const o = S.byMouth(m, q); if (o === null) continue; if (o.land > 0.45 && o.h > h[i]) { h[i] = o.h; fresh[i] = 1; } arm[i] = Math.max(arm[i], o.arm); } }
    for (let i = 0; i < N * N; i += 1) if (arm[i] > 0 && h[i] > 0 && fresh[i]) h[i] = -0.003; const wet = tidy(kinds(N, (x, y, i) => (h[i] <= 0 ? 1 : 0)), N, 24); const f = flow(h, N, { sea: 0 }); const r = rivers(f, N, { least: 3000, width: 0.7, classes: [1, 5, 25], most: 3.4, until: wet }); const steep = blur(slopeOf(h, N), N, 3, 1); const rain = map(N, (x, y) => G.read(cw, M, x / E, y / E)), heat = map(N, (x, y, i) => G.read(ch, M, x / E, y / E) - T.LAPSE * Math.max(0, h[i]));
    const by = blur(map(N, (x, y, i) => (r.fields[0][i] > -5 ? 1 : 0)), N, 2, 1); const cover = tidy(kinds(N, (x, y, i) => { const t = heat[i], m = rain[i] + 0.04 * fbm(x / 22, y / 22, 95, 3) + (by[i] > 0.4 ? 0.12 : 0); if (fresh[i]) return h[i] < 0.0062 ? 1 : 2; if (steep[i] > 0.012) return 3; if (t < -4) return 4; if (h[i] < 0.004 && what !== 'delta') return 5; return m > 0.42 ? 6 : m > 0.27 ? 2 : m > 0.17 ? 7 : 0; }), N, 90);
    return { h: map(N, (x, y, i) => (wet[i] ? Math.min(h[i], -0.002) : Math.max(h[i], 0.0015))), wet: Float32Array.from(wet), deep: map(N, (x, y, i) => (wet[i] ? Math.max(0.002, -h[i]) : 0)), cover, inks: [{ kind: B.HOT_DESERT, v: 2.6, up: 0 }, { kind: B.WETLAND, v: 2.6, up: 0.004, with: [B.GRASS, 3, 0.45] }, { kind: B.GRASS, v: 2.6, up: 0 }, { kind: B.ROCK, v: 2.3, up: 0 }, { kind: B.SNOW, v: 3, up: 0 }, { kind: B.SAND, v: 3, up: 0 }, { kind: B.FOREST, v: 1.6, up: 0.014 }, { kind: B.SAVANNA, v: 2.7, up: 0 }],
      lines: [{ fields: r.fields, from: [0, 1.2, 2.6], ink: { kind: B.SHELF, v: 2.4 }, dip: 1, least: 0.8 }], water: { shallow: { kind: B.SHELF, v: 2.9 }, deep: { kind: B.SEA, v: 1 }, step: 0.05 }, sheet: 3, crag: 0.6, high: 1.1, rake: 0.6, apart: 8, rim: 0.6 };
  } }; };
scenes.newdelta = shoreScene('temperate', 0, 'A RIVER BUILDS ITS OWN LAND', 'delta'); scenes.newdelta2 = shoreScene('temperate', 7, 'A RIVER BUILDS ITS OWN LAND, 2', 'delta'); scenes.seacliff = shoreScene('temperate', 1, 'THE SEA CUTS BACK THE HIGH LAND', 'cliff'); scenes.roots = shoreScene('temperate', 4, 'ROOTS HOLD', 'roots');
module.exports = { scenes, B, map, kinds, slopeOf, fromCoarse, WATER };
