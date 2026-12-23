// The tenth piece: nothing is placed. A range, a wind from the sea, six kinds of life; the provinces come by themselves.
const G = require('./grid.cjs');
const C = require('./causes.cjs');
const L = require('./life.cjs');
const { fbm, smooth, clamp, blur, flow, tidy, rivers } = G;
module.exports = (scenes, { B, map, kinds, slopeOf, fromCoarse }) => {
  const INK = [
    { kind: B.HOT_DESERT, v: 2.7, up: 0, with: [B.ROCK, 2.6, 0.35] },
    { kind: B.SAND, v: 2.9, up: 0, with: [B.HOT_DESERT, 2.6, 0.3] },
    { kind: B.TUNDRA, v: 2.7, up: 0.006, with: [B.SAVANNA, 2.6, 0.3] },
    { kind: B.GRASS, v: 3.1, up: 0.008 },
    { kind: B.BOREAL, v: 1.8, up: 0.024 },
    { kind: B.FOREST, v: 1.9, up: 0.028 },
    { kind: B.WETLAND, v: 2.3, up: 0.012, with: [B.SHELF, 2, 0.25] },
    { kind: B.SNOW, v: 3, up: 0.006 },
    { kind: B.SAVANNA, v: 1.1, up: 0.016, with: [B.FOREST, 1.8, 0.45] },
    { kind: B.ROCK, v: 2.7, up: 0, white: 0.08 },
  ];
  scenes.provinces = {
    title: 'NOBODY PLACED ANYTHING',
    cause: 'Wind brings rain from the sea on the left. Mountains take it. Six kinds of life each settle where they live best, and change the place.',
    world: { kind: 'temperate', nth: 12 },
    place: { land: 0.8, mean: [0.05, 0.4], split: true },
    turned: true,
    sun: [-0.75, 0.35, 0.5],
    views: { near: { at: [-0.55, -0.62], up: 0.024, turn: 0.42, down: 0.52 }, high: { at: [0, -0.4], up: 0.086, turn: 0, down: 1.18 } },
    grow(base, N, { each, still } = {}) {
      const at = (x, y) => x / N + 0.07 * fbm(y / (N * 0.24), 2.2, 401, 3);
      let h = map(N, (x, y) => { const u = at(x, y); return 0.24 * smooth(0.06, 0.3, u) - 0.12 + 0.34 * Math.exp(-(((u - 0.5) / 0.13) ** 2)) + 0.05 * fbm(x / (N * 0.13), y / (N * 0.13), 402, 3); });
      const lift = (n) => map(n, (x, y) => { const u = x / n + 0.07 * fbm(y / (n * 0.24), 2.2, 401, 3); return u < 0.1 ? 0 : 0.004 + 0.021 * Math.exp(-(((u - 0.5) / 0.12) ** 2)); });
      h = fromCoarse(h, N, (g, n, dx) => C.rain(g, n, { rounds: n === N ? 10 : n === N / 2 ? 26 : 56, lift: lift(n), cut: 0.38, least: 420, lean: 0.0125, creep: 0.32, dx, sea: 0 }));
      h = blur(h, N, 1, 1);
      const rain = L.rains(h, N, {});
      const f = flow(h, N, { sea: 0, rain: rain.map((r) => 0.1 + r) });
      const up = blur(C.overWater(f, h, N, 900), N, 3, 1);
      const slope = blur(slopeOf(h, N), N, 2, 1);
      const hs = blur(h, N, 3, 1);
      const heat = map(N, (x, y, i) => 19 - 27 * Math.max(0, hs[i]) + 1.5 * fbm(x / 160, y / 160, 403, 2));
      const got = L.settle(N, { heat, rain, up, slope, h, rounds: 4 });
      // Where grass has too little rain for a whole cover, thirst draws it.
      const w = blur(h, N, 9, 2);
      const sx = new Float32Array(N * N), sy = new Float32Array(N * N);
      for (let y = 1; y < N - 1; y += 1) for (let x = 1; x < N - 1; x += 1) { const i = y * N + x; const a = (w[i + 1] - w[i - 1]) / 2, b = (w[i + N] - w[i - N]) / 2; const s = Math.hypot(a, b); const k = smooth(0.0001, 0.0012, s) / (s || 1); sx[i] = a * k; sy[i] = b * k; }
      const thirst = C.thirst(N, { wet: got.wet.map((v) => clamp(0.12 + 1.15 * v, 0, 1)), sx, sy, near: 3, far: 8, rounds: 60, seed: 404 });
      const cover = tidy(kinds(N, (x, y, i) => {
        if (h[i] <= 0) return 0;
        if (heat[i] < -4.5 && slope[i] < 0.0145) return 7;
        const k = got.kind[i];
        if (k === 0) return slope[i] > 0.0105 ? 9 : 0;
        if ((k === 3 || k === 1) && got.wet[i] < 0.36) return thirst[i] > 0.5 ? 8 : 0;
        return k;
      }), N, 130);
      const wet = kinds(N, (x, y, i) => (h[i] <= 0 ? 1 : 0));
      tidy(wet, N, 80);
      const r = rivers(f, N, { least: 900, width: 0.9, most: 5, until: wet });
      const share = new Float64Array(INK.length); let land = 0;
      for (let i = 0; i < N * N; i += 1) if (!wet[i]) { share[cover[i]] += 1; land += 1; }
      console.log('provinces: shares %', [...share].map((s) => Math.round((100 * s) / land)).join(' '), '| bare crust moss grass needle broadleaf reed snow stripes rock');
      return { h: map(N, (x, y, i) => (wet[i] ? Math.min(h[i], -0.004) : Math.max(0.004, h[i]))), wet: Float32Array.from(wet), cover, inks: INK, rain, soil: got.soil,
        lines: [{ fields: r.fields, from: [0, 0.7, 1.7, 3.6], ink: { kind: B.SHELF, v: 2.8, white: 0.12 }, dip: 1, least: 1.1 }], sheet: 0.11, crag: 0.72, high: 1.1, rake: 0.55, apart: 10, rim: 0.6 };
    },
  };
};
