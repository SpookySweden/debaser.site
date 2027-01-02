/**
 * DOTS AND GLOW (docs/lanes/dots-and-glow/BRIEF.md): a galaxy's own suns as single dots on HEARTH's disc: the light that isn't glow. How misty it is is `../cyclical/glow.ts`'s to say.
 *
 *   once a galaxy:   `dotsOf`: its grains that show from far outside, the brightest first, where they stand. That order is for good: as the glow goes the next ones come, each fading in by itself
 *   once a dress:    `sow`: each dot's ink, and how much of it comes through the dust before and behind the disc's middle; and how much light the glow has lost (`lost`), which they share
 *   every picture:   `drawDots`: numbers in rows and nothing made, for there are thousands of them
 */
import { mix, type Palette, dye } from '../engine';
import type { Dress } from './hearth';
import type { PortraitGrains } from './portrait';
import type { Camera } from './universe';

export const DOTS = {
  /** So many at full glow (as HEARTH had them), and with none left. */
  least: 700,
  most: 9500,
  /** A dot fades in over so much of the glow; and over this share of the most the window has room for, as one comes nearer. */
  fades: 0.05,
  edge: 0.1,
  /** How many there is room for, by the galaxy's radius on the screen squared: at full glow, and with none left. */
  room: [0.06, 0.55] as readonly [number, number],
  /** Black between them: no more of a small place's cells (`PLACES`) are dots than this, however many suns lie there; the rest stand back till one is nearer. */
  packed: 0.82,
  /** THE SAME LIGHT, ONLY GATHERED: what the glow has lost is shared among the dots there are, each so much brighter. No more than so many times (in a large window, near by, they are too few); and a little
   *  more than the sum says, for dots that stand before one another or before the glow count once. */
  brightest: 3.2,
  over: 1.5,
  /** What an age of 1 takes of a sun's heat: the galaxy's body's own (`draw-behind.ts` ARMS.cool). */
  cool: 0.5,
};
export type Dots = { readonly n: number; /** Its places, three numbers a dot. */ readonly at: Float32Array; /** How many of the others in its small place come before it; and what share of the dots is so far down. */ readonly round: Uint8Array; readonly rounds: Float32Array; readonly heat: Float32Array; readonly luck: Float32Array; /** GALAXIES THAT LIVE: those that stand on an arm (1). */ readonly onArm: Uint8Array };
/** What each dot wears with a dress: its ink, and how much of it there is on this side of the disc and beyond it (0 to 255). */
export type Sown = {
  readonly ink: Uint32Array; readonly near: Uint8Array; readonly past: Uint8Array;
  /** The light there would be to share if all of the glow were gone (as `lightOf` counts it; a full cell of white over the galaxy's radius squared is 255), and how much a dot gives at its own brightness, by how bright it is, in sixteen steps. */
  lost: number; readonly gives: Float32Array;
};
export const newSown = (n: number): Sown => ({ ink: new Uint32Array(n), near: new Uint8Array(n), past: new Uint8Array(n), lost: 0, gives: new Float32Array(16) });

const lum = (c: number): number => 0.3 * (c & 255) + 0.5 * ((c >>> 8) & 255) + 0.2 * ((c >>> 16) & 255);
/** How much light a dress sends, seen from its slant: each place of it, times the ground it stands for (the galaxy's radius: 1). */
export function lightOf(d: Dress, box: number, slant: number): number {
  let s = 0;
  for (let i = 0; i < d.cells.length; i += 1) s += lum(d.cells[i]);
  return (s * (box / d.n) ** 2) / slant;
}

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);
const luckOf = (n: number): number => ((Math.imul(n + 5, 0x9e3779b1) >>> 16) & 255) / 255;

/** After the first of them, the shares in which a galaxy's next dots are taken: from its heart's crowd, from between a spiral's arms, from on them (`grains.ts` `far`: 1, 2, 3). By their number alone nearly all would lie on the arms, and the old suns between them, whose glow it was too, would be missed. */
/** So many small places to the galaxy's radius, for telling where they crowd. */
const PLACES = 50;
const ROUNDS = 64;
/** How much of a dot so far down its small place's list is seen now. */
const stands = new Float32Array(ROUNDS);
const SHARES = [0, 0.25, 0.22, 0.53] as const;
export function dotsOf(grains: PortraitGrains & { readonly far?: Uint8Array }, unit: number): Dots {
  const { far, light } = grains;
  const by: number[] = [];
  // (The brightest first; their own order among equals is a seeded shuffle.)
  const rows: number[][] = Array.from({ length: 256 }, () => []);
  for (let i = 0; i < grains.n; i += 1) if (far === undefined || far[i] > 0) rows[255 - light[i]].push(i);
  for (const row of rows) for (const i of row) by.push(i);
  const n = Math.min(by.length, DOTS.most);
  const of = by.slice(0, Math.min(n, DOTS.least));
  const sorts: number[][] = [[], [], [], []];
  for (let k = of.length; k < by.length; k += 1) sorts[far === undefined ? 1 : Math.min(3, far[by[k]])].push(by[k]);
  // (Spread before they crowd: the first of each small place come before the second of any, or an arm's inner end is one white band while the rest of it is bare.)
  const held = new Map<number, number>();
  const roundOf = new Map<number, number>();
  const count = (i: number): void => {
    const place = Math.round((grains.x[i] / unit) * PLACES) * 4096 + Math.round((grains.z[i] / unit) * PLACES);
    const round = held.get(place) ?? 0;
    held.set(place, round + 1);
    roundOf.set(i, round);
  };
  for (const i of of) count(i);
  for (const sort of sorts) {
    for (const i of sort) count(i);
    sort.sort((a, b) => (roundOf.get(a) as number) - (roundOf.get(b) as number));
  }
  const next = [0, 0, 0, 0];
  while (of.length < n) {
    // (The sort that is farthest behind its share.)
    let best = 0;
    for (let q = 1; q < 4; q += 1) if (next[q] < sorts[q].length && (best === 0 || (next[q] + 1) * SHARES[best] < (next[best] + 1) * SHARES[q])) best = q;
    if (best === 0) break;
    of.push(sorts[best][next[best]]);
    next[best] += 1;
  }
  const row = (at: (i: number) => number): Float32Array => Float32Array.from(of, at);
  const round = Uint8Array.from(of, (i) => Math.min(ROUNDS - 1, roundOf.get(i) as number));
  const rounds = new Float32Array(ROUNDS);
  for (const r of round) rounds[r] += 1 / of.length;
  return { n: of.length, round, rounds, at: Float32Array.from({ length: of.length * 3 }, (_, q) => [grains.x, grains.y, grains.z][q % 3][of[(q / 3) | 0]] / unit), heat: row((i) => grains.heat[i] / 255), luck: row(luckOf), onArm: Uint8Array.from(of, (i) => (far !== undefined && far[i] === 3 ? 1 : 0)) };
}

/** The suns' inks by their heat, in so many steps, from the coolest. */
const HEATS = 64;
const SCALE = ['light-red', 'tangerine', 'vellum', 'white', 'light-blue'] as const;
/** GALAXIES THAT LIVE: an old one's suns are from tangerine half way to vellum, by their heat. */
const OLD = { from: 0.2, by: 0.22 } as const;
export function sunInks(palette: Palette): Uint32Array {
  const out = new Uint32Array(HEATS);
  for (let i = 0; i < HEATS; i += 1) {
    const at = (i / (HEATS - 1)) * (SCALE.length - 1);
    const c = Math.min(SCALE.length - 2, Math.floor(at));
    out[i] = mix(dye(palette, SCALE[c]), dye(palette, SCALE[c + 1]), at - c);
  }
  return out;
}
/** ...and in WHAT IS LEFT: a cool one is spent, a hot one full (`left`: that way's own ramp, three numbers a step). */
export function leftInks(left: Float32Array): Uint32Array {
  const out = new Uint32Array(HEATS);
  for (let i = 0; i < HEATS; i += 1) {
    const at = Math.round((0.12 + (0.88 * i) / (HEATS - 1)) * (left.length / 3 - 1)) * 3;
    out[i] = (0xff000000 | (Math.min(255, 255 * left[at + 2]) << 16) | (Math.min(255, 255 * left[at + 1]) << 8) | Math.min(255, 255 * left[at])) >>> 0;
  }
  return out;
}

/** Each dot's ink and how much of it comes, for a dress, an age and a glow, into `out`. (`dwarf`: with its glow it thins out, and so do its suns. GALAXIES THAT LIVE: `there`, how much of its suns is there yet; `spent`, how far its hot suns have burnt out: what is left is amber and gold; `stays`, how much of each is left.) */
export function sow(dots: Dots, d: Dress, box: number, inks: Uint32Array, age: number, glow: number, dwarf: boolean, out: Sown, there = 1, spent = 0, stays: ((n: number, far: number) => number) | null = null): void {
  const { cells, n: side } = d;
  const k = side / box;
  const { gives } = out;
  gives.fill(0);
  const cools = (1 - DOTS.cool * clamp01(age)) * (HEATS - 1);
  for (let n = 0; n < dots.n; n += 1) {
    const u = Math.round(dots.at[n * 3] * k + side / 2 - 0.5);
    const v = Math.round(dots.at[n * 3 + 2] * k + side / 2 - 0.5);
    const c = u < 0 || v < 0 || u >= side || v >= side ? 0xff000000 : cells[v * side + u];
    // (Behind the dust it is dimmed by it; before it, hardly.)
    const comes = Math.max(0, ((c >>> 24) / 255 - 0.5) * 2);
    const luck = dots.luck[n];
    // The less glow, the fewer sorts of dot: a few great suns, some bright ones, and the rest.
    const soft = 0.32 + 0.6 * luck * luck * luck;
    const bold = luck > 0.985 ? 1 : luck > 0.85 ? 0.85 : luck > 0.5 ? 0.6 : 0.4;
    const top = dwarf ? Math.max(c & 255, (c >>> 8) & 255, (c >>> 16) & 255) : 255;
    const thins = (dwarf ? 1 - glow * (1 - Math.min(1, top / 40)) : 1) * there * (stays === null ? 1 : stays(n, Math.sqrt(dots.at[n * 3] ** 2 + dots.at[n * 3 + 2] ** 2)));
    const much = 255 * thins * (soft + (bold - soft) * (1 - glow));
    const hot = dots.heat[n] * cools;
    const ink = inks[((spent > 0 ? hot + ((OLD.from + OLD.by * dots.heat[n]) * (HEATS - 1) - hot) * spent : hot) + 0.5) | 0];
    out.ink[n] = ink;
    out.near[n] = much * (0.5 + 0.5 * comes);
    out.past[n] = much * comes;
    // (Half of them stand before the disc's middle, half behind.)
    const mean = (out.near[n] + out.past[n]) / 2;
    gives[(mean / 16) | 0] += lum(ink) / dots.n;
  }
}
/** Between two of them, `t` of the way (their inks go over half way: the two differ by a step of the age at most). */
export function sownBetween(a: Sown, b: Sown, t: number, out: Sown): void {
  out.ink.set(t < 0.5 ? a.ink : b.ink);
  out.lost = a.lost + (b.lost - a.lost) * t;
  for (let i = 0; i < 16; i += 1) out.gives[i] = a.gives[i] + (b.gives[i] - a.gives[i]) * t;
  for (let n = 0; n < out.near.length; n += 1) {
    out.near[n] = a.near[n] + (b.near[n] - a.near[n]) * t;
    out.past[n] = a.past[n] + (b.past[n] - a.past[n]) * t;
  }
}

/** What so many dots give, each `gain` times as bright (none over all of its ink). */
const given = (gives: Float32Array, gain: number): number => {
  let s = 0;
  for (let i = 0; i < 16; i += 1) s += gives[i] * Math.min(1, (gain * (i + 0.5)) / 16);
  return s;
};
/** How many times as bright each of `n` dots has to be to give what is `wanted` of them all. */
function gainFor(gives: Float32Array, wanted: number, n: number): number {
  let [lo, hi] = [0.5, DOTS.brightest];
  if (n <= 0 || given(gives, hi) * n <= wanted) return hi;
  for (let k = 0; k < 12; k += 1) {
    const mid = (lo + hi) / 2;
    if (given(gives, mid) * n < wanted) lo = mid;
    else hi = mid;
  }
  return hi;
}

/** GALAXIES THAT LIVE: with more dots than its glow leaves, each is at least so bright against its own ink. */
const FAINT = 0.66;
/** The dots over the picture so far, `by` of them. `glow`: as it is now (not a dress's step of it): so many of them are there, and the next are on their way in. (`many`, GALAXIES THAT LIVE: so many are there whatever its glow is, as if that share of it were gone.) */
export function drawDots(pixels: Uint32Array, w: number, h: number, camera: Camera, unit: number, dots: Dots, sown: Sown, glow: number, by: number, ground: number, many = 0): void {
  const [ox, oy, oz] = [camera.x / unit, camera.y / unit, camera.z / unit];
  const { fx, fy, fz, rx, ry, rz, ux, uy, uz, focal } = camera;
  const wide = focal / Math.max(1e-6, Math.sqrt(ox * ox + oy * oy + oz * oz));
  const [bare, clear] = [Math.max(1 - glow, many), DOTS.fades];
  // (A small galaxy has fewer suns to begin with: the same share of them.)
  const least = Math.min(DOTS.least, dots.n);
  const more = dots.n - least;
  /** Dot `least + q * more` is due when `bare` is `q (1 - clear)`, whole `clear` later. */
  const whole = bare >= 1 ? more : more * clamp01((bare - clear) / (1 - clear));
  const ends = more * clamp01(bare / (1 - clear));
  const room = wide * wide * (DOTS.room[0] + (DOTS.room[1] - DOTS.room[0]) * bare);
  const last = Math.min(dots.n, Math.ceil(least + ends), Math.ceil(room));
  const fadeFrom = Math.min(least + whole, room * (1 - DOTS.edge));
  const { ink, near, past } = sown;
  // (What HEARTH's own few gave at full glow, and what the glow has lost since; the dots on their way in counted by half.)
  // (A small place has so many cells of the screen: the flatter one looks, the fewer. With all of its glow a galaxy has its few dots as they were.)
  const cells = ((wide / PLACES) ** 2 * Math.abs(oy)) / Math.max(1e-6, Math.sqrt(ox * ox + oy * oy + oz * oz));
  const free = clamp01(1 - 4 * bare);
  let standing = 0;
  for (let r = 0; r < ROUNDS; r += 1) {
    stands[r] = Math.max(free, clamp01(cells * DOTS.packed - r));
    standing += stands[r] * dots.rounds[r];
  }
  const seen = Math.max(1, standing * Math.min(least + (whole + ends) / 2, room * (1 - DOTS.edge / 2), dots.n));
  const own = given(sown.gives, 1) * Math.min(least, room * (1 - DOTS.edge / 2));
  const gain = Math.max(many > 0 ? FAINT : 0, gainFor(sown.gives, own + DOTS.over * sown.lost * (1 - glow) * wide * wide, seen));
  const part = Math.round(by * 256 * gain);
  const top = Math.round(by * 65280);
  // (Where each stands on the screen: the camera's own sums, laid out once so that a dot takes nine products and one division.)
  const [cx, cy] = [w / 2, h / 2];
  const [f0, f1, f2, f3] = [fx, fy, fz, -(ox * fx + oy * fy + oz * fz)];
  const [a0, a1, a2, a3] = [rx * focal + f0 * cx, ry * focal + f1 * cx, rz * focal + f2 * cx, -(ox * rx + oy * ry + oz * rz) * focal + f3 * cx];
  const [b0, b1, b2, b3] = [f0 * cy - ux * focal, f1 * cy - uy * focal, f2 * cy - uz * focal, (ox * ux + oy * uy + oz * uz) * focal + f3 * cy];
  const { at, round } = dots;
  const above = oy > 0;
  for (let n = 0, q = 0; n < last; n += 1, q += 3) {
    const here = stands[round[n]];
    if (here <= 0) continue;
    const x = at[q];
    const y = at[q + 1];
    const z = at[q + 2];
    const depth = x * f0 + y * f1 + z * f2 + f3;
    if (depth < 0.01) continue;
    const k = 1 / depth;
    const sx = (x * a0 + y * a1 + z * a2 + a3) * k;
    const sy = (x * b0 + y * b1 + z * b2 + b3) * k;
    if (!(sx >= 0 && sy >= 0 && sx < w && sy < h)) continue;
    let much = (y > 0 === above ? near[n] : past[n]) * part;
    if (much > top) much = top;
    if (here < 1) much = (much * here) | 0;
    if (n > fadeFrom) {
      const edge = clamp01((room - n) / (room * DOTS.edge));
      much = (much * (n < least ? edge : Math.min(edge, clamp01((bare - ((n - least) / Math.max(1, more)) * (1 - clear)) / clear)))) | 0;
    }
    if (much < 256) continue;
    const i = (sy | 0) * w + (sx | 0);
    const lies = pixels[i];
    const under = lies === 0 ? ground : lies;
    const c = ink[n];
    // (The brighter of the two in each channel: a sun never darkens the light it stands before.)
    const r = under & 255;
    const g = (under >>> 8) & 255;
    const b = (under >>> 16) & 255;
    const R = (c & 255) - r;
    const G = ((c >>> 8) & 255) - g;
    const B = ((c >>> 16) & 255) - b;
    pixels[i] = 0xff000000 | ((b + (B > 0 ? (B * much) >> 16 : 0)) << 16) | ((g + (G > 0 ? (G * much) >> 16 : 0)) << 8) | (r + (R > 0 ? (R * much) >> 16 : 0));
  }
}
