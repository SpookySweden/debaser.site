// LIVING GROUND: LIFE. A few kinds, each by what it needs and what it does to the place. No kind is told where to live: every place goes to the one that
// lives best there, what they do changes the places, and they are asked again. Provinces and their borders are what is left.
const { fbm, smooth, clamp, blur, flow } = require('./grid.cjs');
const C = require('./causes.cjs');

/** The most a kind's ragged edge can add or take (0.12 of a noise that never passes 1.07). */
const RAGGED = 0.129;
/** How well a need is met: 1 between `b` and `c`, none under `a` or over `d`. */
const need = (x, n) => {
  // (Plainly met or plainly not, as it is nearly everywhere: no curve is worked out.)
  if (x <= n[0] || x >= n[3]) return 0;
  if (x >= n[1] && x <= n[2]) return 1;
  return smooth(n[0], n[1], x) * (1 - smooth(n[2], n[3], x));
};
/**
 * The kinds. `heat` degrees, `wet` 0 to 1 (rain and what the ground holds), `soil` how deep it must root (0 to 1), `flood` how much standing water it bears.
 * What it does: `holds` soil against rain, `shade` takes the light of the lower ones, `burns`, `drinks` the ground dry, `makes` soil.
 */
const KINDS = [
  { name: 'CRUST', heat: [-12, -4, 40, 55], wet: [0.1, 0.15, 0.24, 0.4], soil: [-1, 0, 2, 3], steep: 0.03, height: 0.1, holds: 0.15, shade: 0, burns: 0, drinks: 0, makes: 0.1 },
  { name: 'MOSS', heat: [-16, -8, 5, 9], wet: [0.12, 0.3, 2, 3], soil: [-1, 0, 2, 3], steep: 0.02, height: 0.2, holds: 0.3, shade: 0.1, burns: 0.1, drinks: -0.1, makes: 0.2 },
  { name: 'GRASS', heat: [-2, 5, 30, 40], wet: [0.12, 0.26, 0.6, 1], soil: [0.05, 0.2, 2, 3], steep: 0.016, height: 0.45, holds: 0.6, shade: 0.3, burns: 0.9, drinks: 0.1, makes: 0.4 },
  { name: 'NEEDLE WOOD', heat: [-6, -1, 11, 17], wet: [0.24, 0.38, 1, 1.4], soil: [0.02, 0.16, 2, 3], steep: 0.021, height: 0.9, holds: 0.85, shade: 0.8, burns: 0.8, drinks: 0.2, makes: 0.4 },
  { name: 'BROADLEAF WOOD', heat: [6, 11, 34, 42], wet: [0.4, 0.58, 1.1, 1.5], soil: [0.2, 0.42, 2, 3], steep: 0.0175, height: 1, holds: 0.95, shade: 1, burns: 0.4, drinks: 0.25, makes: 0.7 },
  { name: 'REED AND PEAT', heat: [-3, 4, 34, 42], wet: [0.72, 0.98, 3, 4], soil: [0.1, 0.3, 2, 3], steep: 0.0042, height: 0.7, holds: 1, shade: 0.6, burns: 0.1, drinks: -0.2, makes: 1 },
];

/**
 * Who lives where. `heat(i)`, `rain(i)` as the place has them; `up` how high it stands over the water it drains to; `slope` heights a sample. `rounds` times
 * the kinds are asked, and what they did is felt. Returns the kind (0 bare, else 1 + its number), and the soil and the wetness they left.
 */
function settle(N, { heat, rain, up, slope, h, salt = 0, rounds = 3, may = null, dx = 1, near = null, ox = 0, oy = 0 }) {
  const n = N * N;
  const kind = new Uint8Array(n);
  const rag = new Float64Array(n * KINDS.length).fill(NaN);
  const K0 = KINDS.length;
  const plain = new Float64Array(K0);
  // (Warmth, slope and stature: the same every round.)
  const fixed = new Float32Array(n * K0);
  for (let k = 0; k < K0; k += 1) { const K = KINDS[k]; for (let i = 0; i < n; i += 1) { const v = need(heat[i], K.heat); fixed[k * n + i] = v <= 0 ? 0 : v * (1 - smooth(K.steep * 0.75, K.steep * 1.25, slope[i])) * (0.55 + 0.45 * K.height); } }
  const best = new Float32Array(n);
  const wet = new Float32Array(n), soil = new Float32Array(n);
  let does = { holds: new Float32Array(n), drinks: new Float32Array(n), makes: new Float32Array(n) };
  const can = new Uint8Array(n);
  for (let k = 0; k < K0; k += 1) for (let i = 0; i < n; i += 1) if (fixed[k * n + i] > 0) can[i] |= 1 << k;
  for (let r = 0; r < rounds; r += 1) {
    for (let i = 0; i < n; i += 1) {
      // (A part of what falls goes up again: woods make their own rain.)
      // Ground low over its water is wet from below; steep ground sheds rain and soil; roots keep both.
      const low = smooth(0.07, 0.0, up[i]) * (0.2 + 0.7 * smooth(0.012, 0.002, slope[i])) * (near === null ? 1 : near[i]);
      soil[i] = clamp(0.95 - slope[i] * 46 + 0.25 * smooth(0.1, 0, up[i]) + 0.35 * does.holds[i] * 0.7 + 0.15 * does.makes[i] - 0.1, 0, 1);
      wet[i] = clamp(rain[i] * (0.62 + 0.4 * soil[i]) + low - 0.35 * does.drinks[i], 0, 1.6);
    }
    for (let i = 0; i < n; i += 1) {
      // Each kind without its ragged edge first. Most places are clearly one kind's: no noise is asked for there.
      let first = 0;
      const who0 = can[i];
      if (who0 === 0) { kind[i] = 0; best[i] = 0.16; continue; }
      for (let k = 0; k < K0; k += 1) {
        let v = (who0 >> k) & 1 ? fixed[k * n + i] : 0;
        if (v > 0) { const K = KINDS[k]; v *= need(wet[i], K.wet); if (v > 0) v *= need(soil[i], K.soil); if (may !== null && v > 0 && !may(k, i)) v = 0; }
        plain[k] = v;
        if (v > first) first = v;
      }
      let top = 0.16, who = 0;
      const least = Math.max(0.16, first * (1 - RAGGED)) / (1 + RAGGED);
      let rivals = 0, last = -1;
      for (let k = 0; k < K0; k += 1) if (plain[k] > least) { rivals += 1; last = k; }
      if (rivals === 1 && plain[last] * (1 - RAGGED) > 0.16) { who = last + 1; top = plain[last]; }
      else if (rivals > 0) {
        const x = i % N, y = (i - x) / N;
        for (let k = 0; k < K0; k += 1) {
          if (plain[k] <= least) continue;
          let g = rag[k * n + i];
          if (g !== g) { g = 0.12 * fbm(((x + ox) * dx) / 26 + k * 7.3, ((y + oy) * dx) / 26, 300 + salt + k, 3); rag[k * n + i] = g; }
          const v = plain[k] * (1 + g);
          if (v > top) { top = v; who = k + 1; }
        }
      }
      kind[i] = who; best[i] = top;
    }
    if (r === rounds - 1) break; // (What they do to each other after the last asking changes nothing.)
    const of = (f) => {
      const what = new Float32Array(K0 + 1);
      for (let k = 0; k < K0; k += 1) what[k + 1] = KINDS[k][f];
      const out = new Float32Array(n);
      for (let i = 0; i < n; i += 1) out[i] = what[kind[i]];
      return blur(out, N, 5 / dx, 2);
    };
    does = { holds: of('holds'), drinks: of('drinks'), makes: of('makes') };
  }
  return { kind, soil, wet, best };
}

/**
 * HOW FAR A STREAM WATERS: the ground beside it, not the plain it crosses, and only as much as the rain that fed it. 0 to 1 a place. `f` the water's way (its
 * area counted in rain), `plain` the same counted in land; a stream is where more than `least` of rain comes together.
 */
function besideStreams(f, rain, N, { least, reach }) {
  const far = new Float32Array(N * N), fed = new Float32Array(N * N), land = new Float32Array(N * N).fill(1);
  for (let k = f.order.length - 1; k >= 0; k -= 1) { const i = f.order[k]; if (f.rec[i] >= 0) land[f.rec[i]] += land[i]; }
  for (const i of f.order) {
    const j = f.rec[i];
    const stream = j < 0 || f.area[i] >= least;
    far[i] = stream ? 0 : far[j] + 1;
    // (What it carries for each piece of land it drains: a river from wet hills is a river still in the desert.)
    fed[i] = stream ? smooth(0.02, 0.22, f.area[i] / land[i]) : fed[j];
  }
  return blur(far.map((d, i) => smooth(reach, reach * 0.3, d) * fed[i]), N, Math.max(1, reach / 9), 1);
}

/**
 * RAIN FROM THE SEA: the wind (toward +x) takes water up over the sea, drops it where the land lifts it, and comes down dry behind the range.
 * On a coarse net, a row at a time. Returns 0 to about 1 a place.
 */
function rains(h, N, { sea = 0, carry = 0.012, lift = 0.5, seep = 0.0085, back = 0.35 }) {
  const M = 256, f = N / M;
  const g = blur(h, N, (6 * N) / 1024, 2);
  const out = new Float32Array(M * M);
  for (let y = 0; y < M; y += 1) {
    let air = 0.9, was = 0;
    for (let x = 0; x < M; x += 1) {
      const v = Math.max(0, g[Math.min(N - 1, Math.round(y * f)) * N + Math.min(N - 1, Math.round(x * f))]);
      if (v <= sea) { air += (1 - air) * carry * 3; out[y * M + x] = 0.7; } else { const fall = air * (seep + lift * Math.max(0, v - was) + 0.004 * smooth(0.2, 0.6, v)); air = Math.max(0.03, air - fall * (1 - back)); out[y * M + x] = fall * 62; }
      was = v;
    }
  }
  const { resize } = require('./grid.cjs');
  return resize(blur(out, M, 5, 3), M, N).map((v) => clamp(v, 0, 1.05));
}
module.exports = { KINDS, settle, rains, besideStreams };
