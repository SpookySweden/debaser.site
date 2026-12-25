import { timeOfGrowth, STILL_FROM } from './cycle';
import { ageOf, burnAt } from './fate';
import { IGNITE, LAG } from './rails';
import { LATTICES } from './web-ripples';

/**
 * THE GALAXIES' LIVES ON THE WEB: when each lights and how long it burns, by the piece of cloth it began on, as the site's own galaxies have it (`makeLife` in `block-life.ts`): what folds twice is a knot's and
 * lights first, what folds once a rope's, what never folds a hollow's, which lights late or never. READ ONCE, at the seat's own beginning: the same at every depth, and nothing about it changes as one nears.
 * Pure: whole sums alone, so every browser has the same.
 */
export const BORN = { /** How large a galaxy is by where it began (hollow, rope, knot): great ones need much matter about them. */ size: [0.1, 0.45, 1], /** The light's own law is steep, and the eye's isn't: light by this power of how fast it burns. */ eye: 0.35 };
type Potential = { at: Float32Array; lattice: 0 | 1; amp: number };

/** The least two of the three stretches of a symmetric table (xx, yy, zz, xy, xz, yz), least first, into `out`. */
function leastTwo(a: number, d: number, f: number, b: number, e: number, g: number, out: Float64Array): void {
  const q = (a + d + f) / 3;
  const p = Math.sqrt(((a - q) * (a - q) + (d - q) * (d - q) + (f - q) * (f - q) + 2 * (b * b + e * e + g * g)) / 6) + 1e-12;
  const [A, D, F, B, E, G] = [(a - q) / p, (d - q) / p, (f - q) / p, b / p, e / p, g / p];
  const h = Math.max(-1, Math.min(1, (A * (D * F - G * G) - B * (B * F - G * E) + E * (B * G - D * E)) / 2));
  // (The cosine of a third of the angle whose cosine is h: by the cubic it solves.)
  let c = 0.5 + 0.5 * Math.sqrt((1 + h) / 2);
  for (let k = 0; k < 4; k += 1) c -= (4 * c * c * c - 3 * c - h) / (12 * c * c - 3 + 1e-6);
  c = Math.max(0.5, Math.min(1, c));
  const most = q + 2 * p * c;
  out[0] = q + 2 * p * (-0.5 * c - 0.8660254037844386 * Math.sqrt(Math.max(0, 1 - c * c)));
  out[1] = 3 * q - most - out[0];
}
const TWO = new Float64Array(2);
/** One seat's life into `out`: when it lights and how long it burns (shares of the hour; never: Infinity), and what it is (0 a hollow's, 1 a rope's, 2 a knot's). `r`, `s`, `t`: its own three dice. */
export function bornAt({ at, lattice, amp }: Potential, x: number, y: number, z: number, r: number, s: number, t: number, out: Float64Array): void {
  const l = LATTICES[lattice];
  const [nx, ny, nz] = l.dim;
  // (Over as much as a rope is wide: its hairs don't decide when it lights.)
  const wide = lattice === 1 ? 3 : 2;
  const [a, b, c] = [x, y, z].map((v, q) => Math.round((v - l.from[q]) / l.cell));
  const id = (i: number, j: number, k: number): number => at[((((c + k * wide) % nz) + nz) % nz * ny + ((((b + j * wide) % ny) + ny) % ny)) * nx + ((((a + i * wide) % nx) + nx) % nx)];
  const by = amp / (l.cell * wide * (l.cell * wide));
  const m = id(0, 0, 0);
  const cross = (i: number, j: number, k: number, u: number, v: number, w: number): number => (by * (id(i + u, j + v, k + w) + id(-i - u, -j - v, -k - w) - id(i - u, j - v, k - w) - id(u - i, v - j, w - k))) / 4;
  leastTwo(by * (id(1, 0, 0) + id(-1, 0, 0) - 2 * m), by * (id(0, 1, 0) + id(0, -1, 0) - 2 * m), by * (id(0, 0, 1) + id(0, 0, -1) - 2 * m), cross(1, 0, 0, 0, 1, 0), cross(1, 0, 0, 0, 0, 1), cross(0, 1, 0, 0, 0, 1), TWO);
  const [first, second] = [TWO[0], TWO[1]].map((v) => (v < 0 ? timeOfGrowth(-1 / v) + LAG : Infinity));
  if (second <= STILL_FROM) {
    out[0] = Math.max(IGNITE.from, second + 0.01) + IGNITE.knot * r;
    out[1] = 0.035 + 0.025 * t;
    out[2] = 2;
  } else if (first <= STILL_FROM) {
    out[0] = Math.max(IGNITE.from, first + 0.02) + IGNITE.sheet * r;
    out[1] = 0.07 + 0.05 * t;
    out[2] = 1;
  } else {
    out[0] = r < 0.3 ? Infinity : IGNITE.void + IGNITE.voidSpread * s;
    out[1] = 0.12 + 0.08 * t;
    out[2] = 0;
  }
}
/** Three numbers a galaxy: lights at, burns for (minutes of the hour), how large (0 to 1). */
export type Lives = Float32Array;
export function livesOf(which: (i: number) => Potential, q: Float32Array, dice: Float32Array): Lives {
  const n = q.length / 3;
  const lives = new Float32Array(n * 3);
  const out = new Float64Array(3);
  for (let i = 0, o = 0; i < n; i += 1, o += 3) {
    bornAt(which(i), q[o], q[o + 1], q[o + 2], dice[o], dice[o + 1], dice[o + 2], out);
    lives[o] = out[0] * 60;
    lives[o + 1] = out[1] * 60;
    lives[o + 2] = BORN.size[out[2]];
  }
  return lives;
}
const STEPS = 64;
const MOST = Math.max(...Array.from({ length: 256 }, (_, i) => burnAt(i / STEPS)));
/** By burn times (`STEPS` to one): how much light, and how old it looks. */
const LIGHT = Float32Array.from({ length: 32 * STEPS + 1 }, (_, i) => Math.pow(burnAt(i / STEPS) / MOST, BORN.eye));
const AGE = Float32Array.from(LIGHT, (_, i) => ageOf(i / STEPS));
/** How much of its light galaxy `i` gives at a minute (none before it is born), and how old it looks then (0 blue, 1 red). */
export function litAt(lives: Lives, i: number, minute: number): number {
  const since = minute - lives[i * 3];
  if (!(since > 0)) return 0;
  const x = Math.min(32 * STEPS - 1, (since / lives[i * 3 + 1]) * STEPS);
  const k = x | 0;
  return lives[i * 3 + 2] * (LIGHT[k] + (LIGHT[k + 1] - LIGHT[k]) * (x - k));
}
export const agedAt = (lives: Lives, i: number, minute: number): number => AGE[Math.max(0, Math.min(32 * STEPS, Math.round(((minute - lives[i * 3]) / lives[i * 3 + 1]) * STEPS)))];
