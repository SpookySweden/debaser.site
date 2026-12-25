/**
 * ROCK THAT RISES (docs/lanes/hand-on-the-land/BRIEF.md, 1): a stroke of another kind. Not the dig's smooth bowl: steep sides, a broken edge, a rough top and a foot of rubble, all told by numbers that hang on where the stroke lies, so it is the same
 * rock for everybody. It is a stroke in the hand's own list (`hand.ts`), its `deep` under nought by how high it is; only its shape is told here, and what lies there after it: rock, and nothing grows on it.
 *
 * A square whose samples are finer than half the stroke takes the stroke itself; a coarser one takes its mean: the same heap spread over one sample, lower by as much as it is wider. So what stands there fits from the bank up to the ball.
 */
import type { Square } from './squares';

/** How wide a rock may be, half of it, and how high (metres). */
export const ROCK = { least: 5, most: 200, low: 2, high: 60 } as const;
/** How high the spread heap of a coarse sample is, so that it holds as much stone as the rock (measured over many rocks). */
const SPREAD = 0.84;
/** From so much rock on (metres) what lies there is rock. */
const BARE = 0.35;
const KIND_ROCK = 8;

/** A number from two whole ones and the rock's own, 0 to 1; the card has the same sum. */
function rnd(x: number, y: number, s: number): number { let h = Math.imul((x | 0) ^ 0x9e3779b9, 0x85ebca6b); h = Math.imul(h ^ (h >>> 13) ^ (y | 0), 0xc2b2ae35); h = Math.imul(h ^ (h >>> 16) ^ Math.imul(s | 0, 0x27d4eb2f), 0x165667b1); return ((h ^ (h >>> 15)) >>> 0) / 4294967296; }
function noise(x: number, y: number, s: number): number { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const a = rnd(i, j, s), b = rnd(i + 1, j, s), c = rnd(i, j + 1, s), d = rnd(i + 1, j + 1, s); return (a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v - 0.5; }
const smooth = (a: number, b: number, t: number): number => { const u = Math.min(1, Math.max(0, (t - a) / (b - a))); return u * u * (3 - 2 * u); };
/** The rock's own number, from where it lies. */
export const seedOf = (x: number, y: number): number => (Math.imul(Math.round(x * 4), 73856093) ^ Math.imul(Math.round(y * 4), 19349663)) & 0xfffff;

/** How much of its height a rock has at (x, y) from its middle, both as shares of half its width: 0 from 1 on. */
export function shape(x: number, y: number, s: number): number {
  const d2 = x * x + y * y; if (d2 >= 1) return 0; const d = Math.sqrt(d2), n = noise(x * 2.6, y * 2.6, s), m = noise(x * 7.1, y * 7.1, s + 1), k = noise(x * 17, y * 17, s + 2), t = d + 0.26 * n + 0.10 * m;
  const wall = 1 - smooth(0.56, 0.80, t), foot = 0.20 * (1 - smooth(0.62, 1.0, d + 0.12 * m)), top = 0.86 + 0.34 * n + 0.18 * m + 0.07 * k;
  return Math.max(wall * top, foot * (1 + 0.8 * k)) * (1 - smooth(0.9, 1.0, d));
}
/** ...and the same for the card. `q`: metres from its middle, `S`: half its width, how high it is; `s`: its number; `one`: how wide a sample is there. */
export const RISE = `float rkR(ivec2 p, int s) { uint h = (uint(p.x) ^ 0x9e3779b9u) * 0x85ebca6bu; h = (h ^ (h >> 13) ^ uint(p.y)) * 0xc2b2ae35u; h = (h ^ (h >> 16) ^ (uint(s) * 0x27d4eb2fu)) * 0x165667b1u; return float(h ^ (h >> 15)) / 4294967296.0; }
float rkN(vec2 p, int s) { ivec2 i = ivec2(floor(p)); vec2 f = p - vec2(i); f = f * f * (3.0 - 2.0 * f); return mix(mix(rkR(i, s), rkR(i + ivec2(1, 0), s), f.x), mix(rkR(i + ivec2(0, 1), s), rkR(i + ivec2(1, 1), s), f.x), f.y) - 0.5; }
float rockAt(vec2 q, vec2 S, int s, float one) { float w = max(S.x, one * 2.0), k = S.x / w; vec2 p = q / w; float d = length(p); if (d >= 1.0) return 0.0; if (k < 1.0) return S.y * k * k * (1.0 - d * d) * ${SPREAD.toFixed(2)};
  float n = rkN(p * 2.6, s), m = rkN(p * 7.1, s + 1), l = rkN(p * 17.0, s + 2), t = d + 0.26 * n + 0.10 * m; float wall = 1.0 - smoothstep(0.56, 0.80, t), foot = 0.20 * (1.0 - smoothstep(0.62, 1.0, d + 0.12 * m)), top = 0.86 + 0.34 * n + 0.18 * m + 0.07 * l;
  return S.y * max(wall * top, foot * (1.0 + 0.8 * l)) * (1.0 - smoothstep(0.9, 1.0, d)); }
`;
/** The same rock as a sample so wide sees it (metres): the mean of a spread heap where it is finer than the sample can tell. */
export function rockAt(dx: number, dy: number, r: number, high: number, seed: number, one: number): number {
  const w = Math.max(r, one * 2), k = r / w, x = dx / w, y = dy / w; if (k < 1) { const d2 = x * x + y * y; return d2 >= 1 ? 0 : high * k * k * (1 - d2) * SPREAD; }
  return high * shape(x, y, seed);
}
/** How wide a rock is in a square whose samples lie so far apart. */
export const reachOf = (r: number, one: number): number => Math.max(r, one * 2);

/** What lies on a square after rock has risen at sample `k` by `up` metres (`o`: its own copy, `ownOf`): rock, dry and bare, with none of METRE's soil on it. */
export function rocked(o: Square, k: number, up: number): void {
  if (up < BARE) return; o.kind[k] = KIND_ROCK; o.wet[k] = 40; o.cover[k] = 0; const N = o.layers; if (N === undefined) return; const thin = Math.max(0, 1 - up / 1.2);
  N.soil[k] = 0; N.sand[k] = 0; N.gravel[k] *= thin; N.worn[k] = 0; N.wet[k] *= 0.3; if (o.up !== undefined) o.up[k] = 9; if (o.cut !== undefined) o.cut[k] = 0;
}
/** A square of one's own to raise rock in: nothing of what it came out of is changed. */
export function ownOf(S: Square): Square {
  const o: Square = { ...S, h: Float32Array.from(S.h), kind: Uint8Array.from(S.kind), wet: Uint8Array.from(S.wet), cover: Uint8Array.from(S.cover) }, N = S.layers;
  if (N !== undefined) o.layers = { ...N, soil: Float32Array.from(N.soil), sand: Float32Array.from(N.sand), gravel: Float32Array.from(N.gravel), worn: Float32Array.from(N.worn), wet: Float32Array.from(N.wet) };
  if (S.cut !== undefined) o.cut = Float32Array.from(S.cut); if (S.up !== undefined) o.up = Float32Array.from(S.up); return o;
}
/** A river doesn't run over a rock: its stretches that lie under so much of it go. `at`: how much rock has risen at a sample of the square. */
export function parted(o: Square, at: (x: number, y: number) => number): void { const L = o.lines, out: number[] = [], cuts: number[] = []; for (let k = 0; k < L.length; k += 6) if (at((L[k] + L[k + 2]) / 2, (L[k + 1] + L[k + 3]) / 2) < BARE) { for (let c = 0; c < 6; c += 1) out.push(L[k + c]); cuts.push(o.cuts?.[k / 6] ?? 0); } if (out.length === L.length) return; o.lines = Float32Array.from(out); if (o.cuts !== undefined) o.cuts = Float32Array.from(cuts); }
