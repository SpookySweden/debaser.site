/**
 * SECOND SUNS 5: THE SEA AT DUSK, a mirror with waves on it (docs/lanes/second-suns/BRIEF-5.md, 2026-12-23: "those visual artifacts detract from the gains").
 *
 * A wave is a small tilted piece of that mirror: it shows the sky a little higher or lower than the calm water beside it. So where the sky changes slowly it can hardly be told from the water, near
 * the glow it can, and it is never darker than the darkest sky it could show. Far off many of them share a cell, and what is seen there is their mean: an even sea.
 *
 * The sky is asked for once a frame, into a small table by height and direction (`SKY_HIGHS`, `SKY_ROUND`); a sample of the sea keeps the two ends of what its waves can show (`SEA`), and a cell is
 * somewhere between them. Numbers in, colours out: where the sky and the water are is globe.ts's business.
 */

/** The table of the sky: steps of height (their root: finest at the horizon) and of the way round. */
export const SKY_HIGHS = 40;
export const SKY_ROUND = 96;

/** How far a wave leans (radians, about): what it shows lies twice as far off the calm water's. */
export const LEAN = 0.05;

/** The numbers a sample of the sea keeps: red, green, blue of the lowest and of the highest sky its waves show; how much of the longest waves a cell shows; the suns' path there: how much, and its colour;
 * how much of the two next sizes of wave. */
export const SEA_KEEPS = 13;

/** The waves' map: SIDE by SIDE places, WAVES_ACROSS waves of it the long way; it goes on over its edges. */
const SIDE = 256;
const WAVES_ACROSS = 14;
/** Two dozen trains of waves, each about across the wind, their crests nowhere in line. */
const MAP = (() => {
  const out = new Float32Array(SIDE * SIDE);
  let seed = 7;
  const next = (): number => (seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff) / 0x7fffffff;
  for (let n = 0; n < 24; n += 1) {
    const way = (next() + next() - 1) * 1.15;
    const k = WAVES_ACROSS * (0.55 + 0.9 * next());
    const [a, b] = [Math.round(Math.cos(way) * k), Math.round(Math.sin(way) * k)];
    const turn = next() * Math.PI * 2;
    for (let v = 0; v < SIDE; v += 1) for (let u = 0; u < SIDE; u += 1) out[v * SIDE + u] += Math.sin(((a * u + b * v) / SIDE) * Math.PI * 2 + turn);
  }
  // (From -127 to 127, a fiftieth of it cut off at either end.)
  const most = Float32Array.from(out).map(Math.abs).sort()[Math.floor(out.length * 0.96)];
  return Int8Array.from(out, (x) => Math.round(Math.max(-1, Math.min(1, x / most)) * 127));
})();

/** A wave's length in the map's places. */
export const WAVE_LONG = SIDE / WAVES_ACROSS;
/** How long a wave is against how high the eye stands over the water: near, a dozen cells and more. */
export const WAVE_OF = 0.19;
/** How far it goes in a second of the air's clock, in the map's places. */
const WAVE_PACE = 1.3;

/** One size of them at (u, v) of its own map, `odd` or not: every other one lies across the last and goes its own way along the wind, so that no picture of it comes back. */
const waveAt = (u: number, v: number, odd: boolean, go: number): number =>
  odd ? MAP[(((u * 0.42 + v * 0.91 + go * 0.4) & 255) << 8) | ((u * 0.91 - v * 0.42 - go * 1.3) & 255)] : MAP[(((v - go * 0.25) & 255) << 8) | ((u - go) & 255)];
/**
 * How a cell's wave leans, -1 to 1: three sizes of them, each half the last, at (u, v) on the map of the longest; `odd` whether that is an odd halving; `rise` (0 to 1) how far the longest has given
 * way to the shortest (as the eye comes down: then the next is the longest, and nothing jumps); `one`, `two`, `three` how much of each a cell shows; `time` the air's clock.
 */
export function leanAt(u: number, v: number, odd: boolean, rise: number, one: number, two: number, three: number, time: number): number {
  const go = time * WAVE_PACE;
  let t = 0;
  if (one > 0.01) t = waveAt(u, v, odd, go) * one * (1 - rise);
  if (two > 0.01) t += waveAt(u * 2, v * 2, !odd, go) * two;
  if (three > 0.01) t += waveAt(u * 4, v * 4, odd, go) * three * rise;
  t *= 1 / 127 / 1.3;
  return t < -1 ? -1 : t > 1 ? 1 : t;
}

/** The light of the drawn sea in steps the eye has as even ones (each STEP more than the last), and between two of them the sky's own dither: no band has an edge. */
const STEP = 1.075;
const FOOT = 7;
const LIGHTS = 1024;
/** What a colour is times, by its light (a quarter of 255 a step) and its cell's dither (16 of it). */
const EVEN = (() => {
  const out = new Float32Array(LIGHTS * 16);
  for (let n = 0; n < LIGHTS; n += 1) for (let d = 0; d < 16; d += 1) {
    const l = (n + 0.5) / 4;
    const q = Math.floor(Math.log(1 + l / FOOT) / Math.log(STEP) + (d + 0.5) / 16);
    out[n * 16 + d] = (FOOT * (STEP ** q - 1)) / l;
  }
  return out;
})();
/** Red, green and blue as a pixel, in those steps; `bayer` the cell's dither (0 to 1). */
export function seaInk(r: number, g: number, b: number, bayer: number): number {
  const l = ((0.3 * r + 0.59 * g + 0.11 * b) * 4) | 0;
  const k = EVEN[((l > 1023 ? 1023 : l) << 4) | ((bayer * 16) | 0)];
  const [x, y, z] = [r * k + 0.5, g * k + 0.5, b * k + 0.5];
  return (0xff000000 | ((z > 255 ? 255 : z) << 16) | ((y > 255 ? 255 : y) << 8) | (x > 255 ? 255 : x)) >>> 0;
}

/** How much of a wave a cell shows, by how many cells a wave is across there (the way it lies and up the screen, their middle): far off none, there many share one cell. */
export const wavesBy = (cells: number): number => {
  const t = (cells - 3) / 9;
  return t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
};
/** How much of the water's own hue there is in what it mirrors, by how flat it is seen (`face` the cosine from straight down): its light stays the sky's. */
export const ownHue = (face: number): number => {
  const flat = 1 - Math.min(1, Math.max(0, face));
  return 0.22 * (1 - flat * flat);
};
