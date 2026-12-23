// The tenth piece: nothing is placed. A range, a wind from the sea, six kinds of life; the provinces come by themselves. Also what the film is made of
// (film.cjs): the same land, round by round. `dx`: how many of the finest samples one step is, so that a coarser run is the same land.
const G = require('./grid.cjs');
const C = require('./causes.cjs');
const L = require('./life.cjs');
const { fbm, smooth, clamp, blur, flow, tidy, rivers } = G;
const FINE = 1024;

module.exports = (scenes, { B, map, kinds, slopeOf, fromCoarse }) => {
  const INK = [
    { kind: B.SAND, v: 3, up: 0, with: [B.HOT_DESERT, 3, 0.4] },
    { kind: B.HOT_DESERT, v: 2.3, up: 0.004, with: [B.SAVANNA, 2, 0.35] },
    { kind: B.TUNDRA, v: 3, up: 0.006, with: [B.GRASS, 3, 0.35] },
    { kind: B.GRASS, v: 3.5, up: 0.008, with: [B.SAVANNA, 3.4, 0.4] },
    { kind: B.BOREAL, v: 1.35, up: 0.026 },
    { kind: B.GRASS, v: 2.3, up: 0.028, with: [B.FOREST, 2.4, 0.4] },
    { kind: B.WETLAND, v: 2.6, up: 0.01, with: [B.SHELF, 2.8, 0.5] },
    { kind: B.SNOW, v: 3, up: 0.006 },
    { kind: B.FOREST, v: 1.7, up: 0.016, with: [B.SAVANNA, 1.4, 0.4] },
    { kind: B.ROCK, v: 2.7, up: 0, white: 0.1 },
  ];
  const NAMES = ['BARE GROUND', 'CRUST', 'MOSS', 'GRASS', 'NEEDLE WOOD', 'BROADLEAF WOOD', 'REED AND PEAT', 'SNOW', 'STRIPES OF SCRUB', 'BARE ROCK'];
  /** Where a place lies between the sea (0) and the far side (1), bent so that no range stands in a row. */
  const across = (x, y, n) => x / n + 0.1 * fbm(y / (n * 0.27), 2.2, 401, 3) + 0.05 * fbm(x / (n * 0.16), y / (n * 0.16), 405, 2);
  const range = (u, x, y, n) => Math.exp(-(((u - 0.45) / 0.13) ** 2)) * (0.75 + 0.75 * fbm(x / (n * 0.15), y / (n * 0.15), 406, 2));
  const land = {
    INK, NAMES,
    begin: (n) => map(n, (x, y) => { const u = across(x, y, n); return 0.2 * smooth(0.05, 0.24, u) - 0.1 + 0.14 * range(u, x, y, n) + 0.045 * fbm(x / (n * 0.12), y / (n * 0.12), 402, 3); }),
    lift: (n) => map(n, (x, y) => { const u = across(x, y, n); return u < 0.17 ? 0 : 0.0016 * smooth(0.17, 0.3, u) + 0.024 * Math.max(0, range(u, x, y, n)); }),
    // (`slow`: the same rain in so many smaller showers, for the film.)
    rain: (h, n, lift, rounds, slow = 1) => C.rain(h, n, { rounds, lift: slow === 1 ? lift : lift.map((v) => v / slow), cut: 0.38 / slow, least: 420, lean: 0.0125, creep: 0.32 / slow, dx: FINE / n, sea: 0, salt: 3 }),
    /** What lives on land of heights `h`. `may(k, i)`: whether kind k has come so far yet; `thirsty` a pattern already grown. */
    live(h, n, { may = null, thirsty = null, thirstRounds = 60 } = {}) {
      const dx = FINE / n;
      const rain = L.rains(h, n, {});
      const f = flow(h, n, { sea: 0, rain: rain.map((r) => 0.02 + r) });
      const near = L.besideStreams(f, rain, n, { least: 260 / dx / dx, reach: 26 / dx });
      const up = blur(C.overWater(f, h, n, 600 / dx / dx), n, 3 / dx, 1);
      const slope = blur(slopeOf(h, n), n, 2 / dx, 1).map((v) => v / dx);
      const hs = blur(h, n, 3 / dx, 1);
      const heat = map(n, (x, y, i) => 17 - 27 * Math.max(0, hs[i]) + 1.5 * fbm((x * dx) / 160, (y * dx) / 160, 403, 2));
      const got = L.settle(n, { heat, rain, up, slope, h, rounds: 4, may, dx, near });
      const w = blur(h, n, 9 / dx, 2);
      const sx = new Float32Array(n * n), sy = new Float32Array(n * n);
      for (let y = 1; y < n - 1; y += 1) for (let x = 1; x < n - 1; x += 1) { const i = y * n + x; const a = (w[i + 1] - w[i - 1]) / 2 / dx, b = (w[i + n] - w[i - n]) / 2 / dx; const s = Math.hypot(a, b); const k = smooth(0.0001, 0.0012, s) / (s || 1); sx[i] = a * k; sy[i] = b * k; }
      const T = thirsty ?? C.thirst(n, { wet: got.wet.map((v) => clamp(0.1 + 1.25 * v, 0, 1)), sx, sy, near: Math.max(1, Math.round(4 / dx)), far: Math.max(3, Math.round(9 / dx)), rounds: thirstRounds, seed: 404 });
      const wet = tidy(kinds(n, (x, y, i) => (h[i] <= 0 ? 1 : 0)), n, 80 / dx / dx);
      const cover = tidy(kinds(n, (x, y, i) => {
        if (h[i] <= 0) return 0;
        if (heat[i] < 2.2 && slope[i] < 0.0142) return 7;
        const k = got.kind[i];
        if (k === 0) return slope[i] > 0.0095 ? 9 : 0;
        if (k === 3 && got.wet[i] < 0.42) return T[i] > 0.5 ? 8 : 0;
        return k;
      }), n, Math.round(150 / dx / dx));
      return { f, wet, cover, rain, heat, ground: got.wet, soil: got.soil, T };
    },
    /** Heights, water, cover and rivers as the look wants them. */
    made(h, n, { f, wet, cover }) {
      const dx = FINE / n;
      const r = rivers(f, n, { least: 900 / dx / dx, width: 0.9 / dx, most: 5 / dx, until: wet, smoothBy: Math.max(2, Math.round(5 / dx)) });
      return { h: map(n, (x, y, i) => (wet[i] ? Math.min(h[i], -0.004) : Math.max(0.004, h[i]))), wet: Float32Array.from(wet), cover, inks: INK,
        lines: [{ fields: r.fields, from: [0, 0.7 / dx, 1.7 / dx, 3.6 / dx], ink: { kind: B.SHELF, v: 2.8, white: 0.12 }, dip: 1, least: 1.1 }], sheet: 0.11, crag: 0.7, high: 1.1, rake: 0.55, apart: 10, rim: 0.6 };
    },
  };
  scenes.provinces = {
    title: 'NOBODY PLACED ANYTHING', land,
    cause: 'Wind brings rain from the sea on the left. Mountains take it. Six kinds of life each settle where they live best, and change the place.',
    world: { kind: 'temperate', nth: 12 },
    place: { land: 0.8, mean: [0.05, 0.4] },
    sun: [-0.75, 0.35, 0.5],
    views: { near: { at: [-0.12, -0.72], up: 0.036, turn: 0.2, down: 0.62 }, high: { at: [0, -0.4], up: 0.086, turn: 0, down: 1.18 } },
    grow(base, N) {
      let h = fromCoarse(land.begin(N), N, (g, n) => land.rain(g, n, land.lift(n), n === N ? 10 : n === N / 2 ? 26 : 56));
      // (Soil creeps: the heads of valleys are hollows, not the ends of boxes.)
      h = blur(h, N, 3, 2);
      const life = land.live(h, N);
      const share = new Float64Array(INK.length); let all = 0;
      for (let i = 0; i < N * N; i += 1) if (!life.wet[i]) { share[life.cover[i]] += 1; all += 1; }
      console.log('provinces: grown shares %', [...share].map((s, k) => `${NAMES[k]} ${Math.round((100 * s) / all)}`).join(', '));
      return { ...land.made(h, N, life), maps: { RAIN: life.rain, WARMTH: life.heat.map((t) => (t + 2) / 20), 'WET GROUND': life.ground, 'DEEP SOIL': life.soil } };
    },
  };
};
