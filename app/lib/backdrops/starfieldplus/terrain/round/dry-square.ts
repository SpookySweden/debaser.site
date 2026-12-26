/**
 * LAND WITHOUT WATER, THE DRY WORLDS (`LAND_WITHOUT_WATER.dry`): one square of a world that has air and no sea to speak of (past.ts `noSea`): a lake or a few in its deepest hollows, under a twentieth to a tenth of the ball, or not a drop. It is made as
 * a dead one's square is, by itself and by whoever is asked, out of `sample`; and besides:
 *  - WATER LIES WHERE THE LAND LIES UNDER ITS LEVEL, and nowhere else: by height alone, so its shore is as ragged as the ground is and no water stands on a slope. Such a world isn't lifted: its sea's level is the line's own nought.
 *  - WHAT ELSE LIES THERE (ice and snow, burnt rock, salt, green) is asked of the site's own climate (biome.ts), a few samples apart and torn as every border is; how it is drawn is paper-dead.ts `dryKind`'s.
 *  - Its height is asked for at every second sample and laid between by a cubic: a fourth of the time, for such a world has all that a living one's ground has and `dead-fast.ts` doesn't know it.
 */
import { BIOME, biomeAt } from '../biome';
import { snoise } from '../noise';
import { OUT, RELIEF, sample, type World } from '../planet';
import { FIELDS, METRES, MAPPED, UNTORN, aside, atLarge, tornKinds, type DeadLie } from './dead-square';
import { LAND } from './finer';
import { DEAD, dryKind, type Dry } from './paper-dead';
import { DEPTHS } from './paper';
import { CORE, EDGE, RADIUS, SIDE, facePoint, type Square, type Three } from './squares';

const N = SIDE * SIDE;
/** Places reckoned along a side: every second sample, one before the first and two after the last. */
const M = SIDE / 2 + 3;
/** What the climate says lies there, in `Dry`'s words, and salt. */
const COLD: ReadonlySet<number> = new Set([BIOME.ICE, BIOME.SNOW, BIOME.SEA_ICE, BIOME.OLD_ICE, BIOME.DUST_ICE]), BURNT: ReadonlySet<number> = new Set([BIOME.BASALT, BIOME.LAVA, BIOME.ASH]);
const GREEN: ReadonlySet<number> = new Set([BIOME.GRASS, BIOME.SAVANNA, BIOME.FOREST, BIOME.BOREAL, BIOME.JUNGLE, BIOME.WETLAND, BIOME.TUNDRA]), SALT: ReadonlySet<number> = new Set([BIOME.SALT]);
/** `sample` is asked for nothing finer than this (metres): under it a living ground's ridges stand up in needles as high as houses, which the site's own tiles never come near enough to show. */
const SMOOTH = 60;
/** What lies between is waves of these lengths (metres), each so much of its length high: enough that a shore on level ground isn't a ruled line. */
const RUFFLES = [90, 40, 18, 8] as const, RUFFLED = 0.004;
const clamp = (v: number): number => (v < 0 ? 0 : v >= SIDE ? SIDE - 1 : v);

export function dryLieOf(w: World, l: number, f: number, i: number, j: number): DeadLie {
  const side = 2 / 4 ** l, step = side / CORE, a0 = -1 + i * side - EDGE * step, b0 = -1 + j * side - EDGE * step, P: Three = [0, 0, 0], node = new Float64Array(M * M), lean = new Float64Array(M * M), h = new Float64Array(N), own = new Float64Array(N);
  const fine = Math.max(step, SMOOTH / RADIUS), waves = RUFFLES.filter((v) => v >= 6 * step * RADIUS);
  for (let r = 0, k = 0; r < M; r += 1) for (let c = 0; c < M; c += 1, k += 1) {
    facePoint(f, a0 + (c * 2 - 2) * step, b0 + (r * 2 - 2) * step, P); let z = sample(w, P[0], P[1], P[2], fine, true); lean[k] = Math.sqrt(OUT[1] * OUT[1] + OUT[2] * OUT[2] + OUT[3] * OUT[3]);
    for (const v of waves) { const q = RADIUS / v / 0.6; z += ((RUFFLED * v) / METRES) * snoise(w.hillNoise, P[0] * q + 3.3, P[1] * q - v, P[2] * q + 7.1); }
    node[k] = z;
  }
  // (Along x on the rows that were reckoned, then along y.)
  const row = new Float64Array(M * SIDE), between = (a: number, b: number, c: number, d: number): number => (9 * (b + c) - a - d) / 16;
  for (let r = 0; r < M; r += 1) for (let x = 0; x < SIDE; x += 1) { const c = r * M + (x >> 1) + 1; row[r * SIDE + x] = x & 1 ? between(node[c - 1], node[c], node[c + 1], node[c + 2]) : node[c]; }
  for (let y = 0, k = 0; y < SIDE; y += 1) { const r = (y >> 1) + 1; for (let x = 0; x < SIDE; x += 1, k += 1) { const o = r * SIDE + x, c = r * M + (x >> 1) + 1; h[k] = y & 1 ? between(row[o - SIDE], row[o], row[o + SIDE], row[o + 2 * SIDE]) : row[o]; own[k] = lean[c]; } }
  const off = l > UNTORN ? aside(w, l, f, i, j) : null, broad = l > MAPPED ? atLarge(w, l, f, i, j, off) : null, kinds = new Uint8Array(N), by = w.kind === 'metal' ? null : climateOf(w, l, f, i, j, off, h);
  const on: Dry = { wet: false, cold: false, burnt: false, green: false };
  for (let y = 0, k = 0; y < SIDE; y += 1) for (let x = 0; x < SIDE; x += 1, k += 1) {
    facePoint(f, a0 + x * step, b0 + y * step, P); const o = k * FIELDS, tear = off === null ? 0 : off[o + 3], jag = snoise(w.hillNoise, P[0] * 60, P[1] * 60, P[2] * 60), slope = (broad === null ? own[k] : broad[k]) * Math.max(0.3, 1 - 0.32 * tear), its = by === null ? 0 : by[k];
    if (off !== null) for (let n = 0; n < 3; n += 1) P[n] += off[o + n];
    on.cold = COLD.has(its); on.burnt = BURNT.has(its); on.green = GREEN.has(its);
    if (w.past !== undefined) kinds[k] = dryKind(w.past, P[0], P[1], P[2], h[k], slope * RELIEF, false, jag + tear, 0, on);
    else { const steep = slope * RELIEF > 0.03 * (1 + 0.2 * (jag + tear)); kinds[k] = steep ? DEAD.ROCK : on.burnt ? (h[k] > HIGH + 0.05 * (jag + tear) ? DEAD.ROCK : DEAD.FLOOD) : on.cold ? DEAD.FROST : on.green ? DEAD.LIFE : h[k] > HIGH + 0.05 * (jag + tear) ? DEAD.HIGH : DEAD.DUST; }
    if (SALT.has(its) && (kinds[k] === DEAD.DUST || kinds[k] === DEAD.HIGH)) kinds[k] = DEAD.RAY; // (Salt is as pale as young dust.)
  }
  if (off !== null) tornKinds(kinds, l, i, j);
  // WATER LAST, by height alone: whatever tore the borders of the ground, none of it carries water up a slope.
  if (w.hasSea) for (let k = 0; k < N; k += 1) if (h[k] < 0) kinds[k] = by !== null && COLD.has(by[k]) ? DEAD.FROST : DEAD.SEA;
  return { h, kinds };
}
/** What is called high where no past says so (heights over the sea). */
const HIGH = 0.25;

/** The climate's own word at every sample: asked for at every fourth, at the place moved aside, the nearest one's taken. */
function climateOf(w: World, l: number, f: number, i: number, j: number, off: Float64Array | null, h: Float64Array): Uint8Array {
  const side = 2 / 4 ** l, step = side / CORE, W = SIDE / 4 + 1, P: Three = [0, 0, 0], at = new Uint8Array(W * W), out = new Uint8Array(N);
  for (let r = 0; r < W; r += 1) for (let c = 0; c < W; c += 1) {
    const x = clamp(c * 4), y = clamp(r * 4), k = y * SIDE + x; facePoint(f, -1 + i * side + (c * 4 - EDGE) * step, -1 + j * side + (r * 4 - EDGE) * step, P);
    if (off !== null) { for (let n = 0; n < 3; n += 1) P[n] += off[k * FIELDS + n]; const len = Math.sqrt(P[0] * P[0] + P[1] * P[1] + P[2] * P[2]); for (let n = 0; n < 3; n += 1) P[n] /= len; }
    // (Told as level ground: what is steep is rock, by the ground's own slope.)
    at[r * W + c] = biomeAt(w, P[0], P[1], P[2], h[k], 0);
  }
  for (let y = 0, k = 0; y < SIDE; y += 1) for (let x = 0; x < SIDE; x += 1, k += 1) out[k] = at[((y + 2) >> 2) * W + ((x + 2) >> 2)];
  return out;
}

/** Water's place in half a byte of the map's inks (paper.ts HALF): shallows, sea, deep. */
const HALVES = [13, 14, 15] as const;
/** The square's water made what the line's drawer takes for a sea: under its level, its own kind, and on the map by how deep it is; land stands over it. (No bank is made: the ground runs out under the water as it lies, and the water's face is level, `Square.lakes`.) */
export function layWater(S: Square, h: Float64Array, kinds: Uint8Array): void {
  S.lakes = true;
  for (let k = 0; k < N; k += 1) {
    if (h[k] >= 0) { if (S.h[k] < 0.01) S.h[k] = 0.01; continue; }
    const z = h[k] * METRES; S.h[k] = z < -0.01 ? z : -0.01; if (kinds[k] !== DEAD.SEA) continue; // (Ice on it lies level too.)
    S.kind[k] = LAND.SEA; if (S.paper !== undefined) S.paper[k] = HALVES[z > -DEPTHS[0] ? 0 : z > -DEPTHS[1] ? 1 : 2] * 17;
  }
}
