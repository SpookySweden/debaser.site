/**
 * LIVING: GUSTS. Within a storm's cell it doesn't rain evenly: denser and thinner sheets, some 200 to 700 m wide, go with the cell that feeds them. A sheet is no set of drops: new ones fall along it all the time, so it hangs slanted and lives for some twenty minutes, however fast they fall.
 * ONE FIELD for the law and for whoever draws it (round/storm-words.ts says the same to the card): how many times the even rain falls at a spot; its mean is one. Ours: how wide, how long, and how strong (at any minute the middle half of all spots gets 0.66 to 1.24 times as much, over a whole storm 0.85 to 1.14; rain under storms measured by the minute goes up and down by as much as that and more).
 */
import { PASSED, type Weather } from './weather';

const M = 65536;
/** Metres, metres of height, seconds to one patch; how strong; what its mean would be. */
export const GUST = { wide: 720, tall: 2600, lasts: 1500, slant: 0.35, strong: 3.2, mean: 1.1025 } as const;
const H = (x: number, y: number, z: number): number => { let h = Math.imul(x ^ 0x9e3779b9, 0x85ebca6b); h = Math.imul(h ^ (h >>> 13) ^ y, 0xc2b2ae35); h = Math.imul(h ^ (h >>> 16) ^ z, 0x165667b1); return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };
function patch(x: number, y: number, z: number): number { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), s = (v: number): number => v * v * (3 - 2 * v), f = s(x - i), g = s(y - j), h = s(z - k), m = (a: number, b: number, t: number): number => a + (b - a) * t; return m(m(m(H(i, j, k), H(i + 1, j, k), f), m(H(i, j + 1, k), H(i + 1, j + 1, k), f), g), m(m(H(i, j, k + 1), H(i + 1, j, k + 1), f), m(H(i, j + 1, k + 1), H(i + 1, j + 1, k + 1), f), g), h); }
/** e to the x by six squarings: the same in every browser, which Math.exp isn't. */
const grows = (x: number): number => { let v = 1 + x / 64 + (x * x) / 8192; for (let k = 0; k < 6; k += 1) v *= v; return v; };
/** x, y: metres along and across from the storm's middle; z over the ground; `age`: seconds by `lasts`, and the storm's own number. */
export function gust(x: number, y: number, z: number, age: number): number { const a = (x - GUST.slant * z) / GUST.wide, b = y / GUST.wide, c = z / GUST.tall + age; return grows(GUST.strong * (0.6 * patch(a, b, c) + 0.4 * patch(a * 3.3 + 7, b * 3.3, c * 2.9) - 0.5)) / GUST.mean; }
export const ageOf = (w: Weather, hour: number): number => (hour * 3600) / GUST.lasts + (w.storm?.own ?? 0);

/** A STORM'S RAIN on every place: the day's sum (sixteenths of mm), and how much of it has fallen after each step of five minutes (`share`, 0 to 1, filled by `next`). */
export type Falls = { sum: Int32Array; share: Float32Array; next: (step: number) => void };
export function fallsOf(w: Weather): Falls {
  const s = w.storm!, k = s.dx !== 0 && s.dy !== 0 ? 0.7071 : 1, far = 128 * (k < 1 ? 1.4143 : 1), long = 2 * far + 2.6 * s.half, steps = w.hours * 12, had = new Float64Array(M), all = new Float64Array(M), share = new Float32Array(M), EVERY = 3;
  // (The sheets are asked for on a net of three places; the smallest are seven wide.)
  const na = Math.ceil((2.6 * s.half) / EVERY) + 3, nb = Math.ceil((2 * s.half) / EVERY) + 3, net = new Float32Array(na * nb), passed = (u: number): number => { if (u <= 0) return 0; if (u >= 20) return 1000; const i = Math.floor(u); return PASSED[i] + (PASSED[i + 1] - PASSED[i]) * (u - i); };
  // (A fast storm goes farther in five minutes than a sheet of rain is wide: it is asked so often that it moves no farther between than the smallest sheets are wide.)
  const often = Math.max(1, Math.ceil(long / steps / 7)), step = (n: number, into: Float64Array): void => { for (let q = 0; q < often; q += 1) bit(n + q / often, n + (q + 1) / often, into); }, bit = (n0: number, n1: number, into: Float64Array): void => {
    const t0 = n0 / steps, t1 = n1 / steps, now0 = -far - s.half + long * t0, now1 = -far - s.half + long * t1, mid = (now0 + now1) / 2, age = ageOf(w, w.from + (w.hours * (t0 + t1)) / 2);
    for (let j = 0; j < nb; j += 1) for (let i = 0; i < na; i += 1) net[j * na + i] = gust((-1.6 * s.half + (i - 1) * EVERY) * 31, (-s.half + (j - 1) * EVERY) * 31, 0, age);
    for (let c = 0; c < M; c += 1) {
      const X = c & 255, Y = c >> 8, at = ((X - 128) * s.dx + (Y - 128) * s.dy) * k, a = at - mid; if (a > s.half + 4 || a < -1.6 * s.half - 4) continue; const b = ((X - s.x) * s.dy - (Y - s.y) * s.dx) * k, q = b / s.half; if (q <= -1 || q >= 1) continue;
      const d = passed(((now1 - at) / s.half + 1) * (20 / 2.6)) - passed(((now0 - at) / s.half + 1) * (20 / 2.6)); if (d <= 0) continue;
      const u = Math.min(na - 1.001, Math.max(0, (a + 1.6 * s.half) / EVERY + 1)), v = Math.min(nb - 1.001, Math.max(0, (b + s.half) / EVERY + 1)), i = u | 0, j = v | 0, f = u - i, g = v - j, o = j * na + i; into[c] += ((w.rain * 2 * (1 - q * q) * d) / 1000) * ((net[o] * (1 - f) + net[o + 1] * f) * (1 - g) + (net[o + na] * (1 - f) + net[o + na + 1] * f) * g);
    }
  };
  for (let n = 0; n < steps; n += 1) step(n, all); const sum = new Int32Array(M); for (let c = 0; c < M; c += 1) sum[c] = Math.min(30000, Math.floor(all[c] + 0.5));
  return { sum, share, next: (n) => { if (n >= steps) { share.fill(1); return; } step(n, had); for (let c = 0; c < M; c += 1) share[c] = all[c] > 0 ? Math.min(1, had[c] / all[c]) : 1; } };
}
