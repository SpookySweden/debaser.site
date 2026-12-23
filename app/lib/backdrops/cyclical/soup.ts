import { dye, mix, type Palette } from '../engine';
import { SEEING } from '../seeing/layers';
import { ease } from './cycle';
import { drawClearing, makeClearing, stretchAt, webAt, type Clearing } from './clearing';
import { fft2 } from './fft';
import { aim, aimRound, aimRow, along, BAYER, blend, clamp01, dealt, doubled, HALF, halfIm, halfRe, HH, HW, lawA, lawB, longOf, look, patches, quarter, quarterK2, readRound, rowOf, rowRound, seenAs, SH, SHARP, SIZE, SOFT, SW, TAU, through, wholes, WORKED, wrap, type SoupView } from './soup-grid';

/**
 * CYCLICAL OMEGA's hot soup: what the opening's colours turn into (3:00 of the default hour, `SOUP.from`), up to the oldest light, which
 * flies free from 4:39 to 4:58 (`SOUP.to`). `SOUP.on` is its one switch, and its clock's (`cosmology.ts`, `HOT_AGES`).
 *
 * One picture from the first cell to the last, never one laid over another. Everything in it is worked out from ONE field, the web's
 * own thickness (`Pour.level`: where the threads and knots will lie), held as its waves and drawn through the law of the moment:
 *
 * 1. LOOSE (`fizz`): the light diffuses off its threads (each wave of the field dies as exp(-k2 s2 / 2)), and each place's one colour
 *    opens into the whole spectrum, until one spectrum runs over the whole sky.
 * 2. BUBBLES (`bubbles`): in the thinnest places first, small rounds in which the colours are bound together: all of them together are
 *    white. They grow, meet, and the last colour is left in the walls between them, then in the knots, then nowhere. (Quarks carry a
 *    "colour" each, and the bound ones carry none: hence the name, not the look. That it went in bubbles is the picture's choice; by
 *    the best sums today it went smoothly.)
 * 3. FIRST ELEMENTS (`elements`): what was bound in each bubble draws in to one bead. A quarter of the beads (the real share, by
 *    weight) come together by fours, helium; the rest stay single, hydrogen.
 * 4. SOUND (`sound`): light pushes against weight, so a wave runs out through the soup from every thick place, all at one speed: each
 *    wave of the field goes as cos(k r), `r` the distance sound has come; small ones are smoothed away before large ones (the light
 *    leaks out of them), as exp(-k2 / kd2). The threads gather under it, a shade.
 * 5. COOLING: pearl, cream, gold, orange. Under it the shades deepen the colour, not the light: no cell of it is a bright flat white.
 * 6. CLEAR (`clearing.ts`): the sound stops where it is, matter falls to the web's own threads (`threads`), and the fog turns to clear gas in
 *    places, last along those threads; its light flies off, and what is left is the web, the engine's own, drawn as ever. From `SOUP.to` on not a
 *    cell is touched.
 *
 * By the cycle's share alone, seeded by the cycle: the same moment is the same for everyone. Dots and dyes only.
 */
export const SOUP = {
  on: true,
  from: 0.05,
  fizz: [0.05, 0.0585] as const,
  bubbles: [0.0562, 0.064] as const,
  elements: [0.0633, 0.0695] as const,
  sound: [0.0677, 0.0787] as const,
  /** The fog's ridges become the web's own threads. */
  threads: [0.0755, 0.0785] as const,
  clear: [0.0775, 0.0827] as const,
  to: 0.0827,
  /** How far sound has come when it stops, in widths of the universe (the real one is about a two-hundredth of it: drawn large, to be seen). */
  reach: 0.085,
  /** Bubbles over the whole universe. */
  count: 330,
  /** The thickest places, whose rings are the loudest. */
  knots: 30,
};

/** What it reads of the opening: whose colour each square has, how thick the web is there (`w` by `h` squares over the universe). */
export type SoupFrom = { w: number; h: number; owner: Uint8Array; level: Float32Array; /** Each place's colour, as a turn of the spectrum. */ hue: readonly number[]; /** The web's threads as they are once the soup is over, on the soup's own grid (`soup-grid.ts`). */ thread: () => Generator<void, Float32Array> };

type Site = { x: number; y: number; born: number; /** Its three others and where the four meet, if it is one of a four. */ four: { x: number; y: number } | null; first: boolean; size: number };
type Soup = {
  n: number;
  /** The web's thickness as waves, the long ones. */
  re: Float64Array;
  im: Float64Array;
  /** The opening's colours as light: each square's thickness, turned to its place's hue (an arrow: two that differ add up to a shorter one, paler), as waves. */
  hueRe: Float64Array;
  hueIm: Float64Array;
  /** The thickest places alone, sharp, over a little of all the web: where sound runs out from. */
  knotRe: Float64Array;
  knotIm: Float64Array;
  mean: number;
  /** One smooth turn of the spectrum over the whole sky; when each square's bubble reaches it; its bubble's own middle to edge, 0 to 1. */
  turn: Float32Array;
  comes: Float32Array;
  sites: Site[];
  /** The web's threads at the end of it, about -1 to 1; and how it clears. */
  thread: Float32Array;
  clearing: Clearing;
  /** Worked out for the moment. */
  at: number;
  loose: number;
  field: Float32Array;
  web: Float32Array;
  gold: Float32Array;
  beads: Float32Array;
  arrowX: Float32Array;
  arrowY: Float32Array;
  spread: Float32Array;
};
const SOUPS = new WeakMap<object, { from: SoupFrom; made: Soup | null; making: Generator<void, Soup> }>();
const workRe = new Float64Array(SIZE);
const workIm = new Float64Array(SIZE);

/** Made once a cycle, a part at a time. */
function* making(n: number, from: SoupFrom): Generator<void, Soup> {
  const re = new Float64Array(SIZE);
  const im = new Float64Array(SIZE);
  const hueRe = new Float64Array(SIZE);
  const hueIm = new Float64Array(SIZE);
  const [across, down] = [from.w / SW, from.h / SH];
  let sum = 0;
  for (let y = 0; y < SH; y += 1)
    for (let x = 0; x < SW; x += 1) {
      let all = 0;
      for (let b = 0; b < down; b += 1) for (let a = 0; a < across; a += 1) {
        const g = (y * down + b) * from.w + x * across + a;
        const way = TAU * (from.hue[from.owner[g]] ?? 0);
        all += from.level[g];
        hueRe[y * SW + x] += (from.level[g] * Math.cos(way)) / (across * down);
        hueIm[y * SW + x] += (from.level[g] * Math.sin(way)) / (across * down);
      }
      re[y * SW + x] = all / (across * down);
      sum += re[y * SW + x];
    }
  const mean = sum / SIZE;
  yield;
  fft2(re, im, SW, SH);
  yield;
  fft2(hueRe, hueIm, SW, SH);
  const k2 = new Float64Array(SIZE);
  for (let y = 0; y < SH; y += 1)
    for (let x = 0; x < SW; x += 1) {
      const [kx, ky] = [(TAU * (x <= SW / 2 ? x : x - SW)) / SW, (TAU * (y <= SH / 2 ? y : y - SH)) / SH];
      k2[y * SW + x] = kx * kx + ky * ky;
    }
  yield;
  // How thick it is about each square, for where the bubbles start.
  workIm.fill(0);
  for (let i = 0; i < SIZE; i += 1) {
    const keep = Math.exp((-k2[i] * 9) / 2);
    workRe[i] = re[i] * keep;
    workIm[i] = im[i] * keep;
  }
  fft2(workRe, workIm, SW, SH, true);
  const about = Float32Array.from(workRe);
  yield;
  // The thickest places, each the top of all about it.
  const knotRe = new Float64Array(SIZE);
  const knotIm = new Float64Array(SIZE);
  const order = Array.from({ length: SIZE }, (_, i) => i).sort((a, b) => about[b] - about[a]);
  const knots: number[] = [];
  for (const i of order) {
    if (knots.length >= SOUP.knots) break;
    if (knots.every((o) => wrap((i % SW) - (o % SW), SW) ** 2 + wrap((i / SW | 0) - (o / SW | 0), SH) ** 2 > 19 ** 2)) knots.push(i);
  }
  for (const i of knots) {
    const loud = Math.min(1, about[i] / about[knots[2]]);
    for (let dy = -6; dy <= 6; dy += 1) for (let dx = -6; dx <= 6; dx += 1) knotRe[(((i / SW | 0) + dy) & (SH - 1)) * SW + (((i % SW) + dx) & (SW - 1))] += loud * 3.4 * mean * Math.exp(-(dx * dx + dy * dy) / 4.5);
  }
  fft2(knotRe, knotIm, SW, SH);
  for (let i = 0; i < SIZE; i += 1) {
    const keep = 0.33 * Math.exp((-k2[i] * 5) / 2);
    knotRe[i] += re[i] * keep;
    knotIm[i] += im[i] * keep;
  }
  yield;
  // Where they start: spread evenly but by luck (each the farthest off of a few tried).
  const sites: Site[] = [];
  let luck = 0;
  while (sites.length < SOUP.count) {
    let [bx, by, best] = [0, 0, -1];
    for (let k = 0; k < 7; k += 1) {
      luck += 1;
      const [x, y] = [dealt(luck, n, 1) * SW, dealt(luck, n, 2) * SH];
      let near = Infinity;
      for (const s of sites) near = Math.min(near, wrap(x - s.x, SW) ** 2 + wrap(y - s.y, SH) ** 2);
      if (near > best) [bx, by, best] = [x, y, near];
    }
    const thick = clamp01((about[Math.floor(by) * SW + Math.floor(bx)] - 0.55 * mean) / (1.6 * mean));
    sites.push({ x: bx, y: by, born: 0.5 * thick + 0.2 * dealt(luck, n, 3), four: null, first: false, size: dealt(luck, n, 4) });
    if (sites.length % 60 === 0) yield;
  }
  // When each square is reached, and later in the walls between two.
  const comes = new Float32Array(SIZE);
  const wobble = patches(32, 16, n * 7 + 3);
  const PACE = 0.034;
  const cols = 16;
  const bins: number[][] = Array.from({ length: cols * (cols / 2) }, () => []);
  sites.forEach((s, k) => bins[Math.floor(s.y / 16) * cols + Math.floor(s.x / 16)].push(k));
  let last = 0;
  for (let y = 0; y < SH; y += 1) {
    for (let x = 0; x < SW; x += 1) {
      let [first, second] = [Infinity, Infinity];
      const [cx, cy] = [x >> 4, y >> 4];
      const push = 1 + 0.35 * (wobble(x, y) - 0.5);
      for (let b = -2; b <= 2; b += 1)
        for (let a = -2; a <= 2; a += 1)
          for (const k of bins[((cy + b + 8) & 7) * cols + ((cx + a + 16) & 15)]) {
            const s = sites[k];
            // (Quick from nothing to a round that can be seen as one: never a grain of white.)
            const d = Math.sqrt(wrap(x + 0.5 - s.x, SW) ** 2 + wrap(y + 0.5 - s.y, SH) ** 2);
            const t = s.born + (PACE * push * d * d) / (d + 5);
            if (t < first) [first, second] = [t, first];
            else if (t < second) second = t;
          }
      const wall = 1 - clamp01((second - first) / 0.1);
      comes[y * SW + x] = first + 0.12 * wall * wall;
      last = Math.max(last, comes[y * SW + x]);
    }
    if (y % 16 === 15) yield;
  }
  for (let i = 0; i < SIZE; i += 1) comes[i] /= last;
  // A quarter of them come together by fours, each with its nearest three.
  const want = Math.round(SOUP.count / 4 / 4);
  let made = 0;
  for (let k = 0; k < sites.length && made < want; k += 1) {
    const s = sites[(k * 37) % sites.length];
    if (s.four !== null) continue;
    const others = sites
      .filter((o) => o !== s && o.four === null)
      .map((o) => ({ o, d: wrap(o.x - s.x, SW) ** 2 + wrap(o.y - s.y, SH) ** 2 }))
      .sort((a, b) => a.d - b.d)
      .slice(0, 3);
    if (others.length < 3 || others[2].d > 20 ** 2) continue;
    const at = { x: s.x + others.reduce((v, { o }) => v + wrap(o.x - s.x, SW), 0) / 4, y: s.y + others.reduce((v, { o }) => v + wrap(o.y - s.y, SH), 0) / 4 };
    for (const o of [s, ...others.map((one) => one.o)]) o.four = at;
    s.first = true;
    made += 1;
  }
  yield;
  const [big, mid] = [patches(6, 3, n * 7 + 1), patches(14, 7, n * 7 + 2)];
  const turn = new Float32Array(SIZE);
  for (let y = 0; y < SH; y += 1) for (let x = 0; x < SW; x += 1) turn[y * SW + x] = 1.1 * (big(x, y) - 0.5) + 0.4 * (mid(x, y) - 0.5);
  const waves = { re: longOf(re), im: longOf(im), knotRe: longOf(knotRe), knotIm: longOf(knotIm), mean };
  const ridge = yield* from.thread();
  yield;
  // What sound leaves where it stops: its circles.
  const [rings, spare] = [new Float32Array(SIZE), new Float32Array(SIZE)];
  sounded(1);
  twoFields(waves, waves.knotRe, waves.knotIm, rings, spare);
  yield;
  const clearing = yield* makeClearing(n, ridge, rings);
  const make = (): Float32Array => new Float32Array(SIZE);
  return { ...waves, n, hueRe: longOf(hueRe), hueIm: longOf(hueIm), turn, comes, sites, thread: ridge.map((v) => held(v * 1.6)), clearing, at: NaN, loose: NaN, field: make(), web: make(), gold: make(), beads: make(), arrowX: make(), arrowY: make(), spread: make() };
}

/** A cycle's soup, its making moved on by one part, and by more while under `ms` have gone. */
export function soupOf(cycle: { n: number }, from: SoupFrom, ms: number): Soup | null {
  let kept = SOUPS.get(cycle);
  if (kept === undefined || kept.from !== from) SOUPS.set(cycle, (kept = { from, made: null, making: making(cycle.n, from) }));
  const until = performance.now() + ms;
  while (kept.made === null) {
    const next = kept.making.next();
    if (next.done === true) kept.made = next.value;
    if (performance.now() >= until) break;
  }
  return kept.made;
}

/** The waves given times `lawA`, and the web's own times `lawB` beside them (two real fields of the one transform), each against the web's mean, its even part left out. */
function twoFields(soup: Pick<Soup, 're' | 'im' | 'mean'>, fromRe: Float64Array, fromIm: Float64Array, one: Float32Array, two: Float32Array): void {
  const { re, im } = soup;
  lawA[0] = lawB[0] = 0;
  for (let i = 0; i < HALF; i += 1) {
    const a = lawA[quarter[i]];
    const b = lawB[quarter[i]];
    halfRe[i] = fromRe[i] * a - im[i] * b;
    halfIm[i] = fromIm[i] * a + re[i] * b;
  }
  fft2(halfRe, halfIm, HW, HH, true);
  WORKED.made += 1;
  doubled(halfRe, 1 / soup.mean, one);
  doubled(halfIm, 1 / soup.mean, two);
}
/** The laws of sound once it has gone `went` (0 to 1) of its way: one speed; what is smaller than the light has leaked is gone. */
function sounded(went: number): void {
  const r = SOUP.reach * SW * went;
  const leak = 1.35 + 0.95 * went;
  const shade = 4.5 - 2.9 * went;
  for (let q = 0; q < quarterK2.length; q += 1) {
    const k = quarterK2[q];
    lawA[q] = Math.cos(Math.sqrt(k) * r) * Math.exp((-k * leak * leak) / 2);
    lawB[q] = Math.exp((-k * shade * shade) / 2);
  }
}
/** Held under 1 either way, gently. */
const held = (v: number): number => v / Math.sqrt(1 + v * v);

/** A soft round light put on the grid. */
function bead(on: Float32Array, x: number, y: number, r: number, light: number): void {
  const reach = Math.ceil(r);
  const cx = Math.floor(x);
  const cy = Math.floor(y);
  const each = 1 / (r * r);
  for (let dy = -reach; dy <= reach; dy += 1) {
    const off = cy + dy + 0.5 - y;
    const high = 1 - off * off * each;
    if (high <= 0) continue;
    const row = ((cy + dy) & (SH - 1)) * SW;
    // (Along the row only as far as it is round.)
    const half = Math.sqrt(high) * r;
    for (let gx = Math.ceil(x - half - 0.5); gx + 0.5 < x + half; gx += 1) {
      const left = high - (gx + 0.5 - x) * (gx + 0.5 - x) * each;
      if (left <= 0) continue;
      const i = row + (gx & (SW - 1));
      const v = light * left * Math.sqrt(left);
      if (v > on[i]) on[i] = v;
    }
  }
}

/* ---------------------------------------------------------------- the inks */
/** How many times a cycle its fields and inks are worked out again. */
const MOMENTS = 24000;
const HUES = 48;
const LIGHTS = 12;
const TONES = 20;
/** How far it has cooled as HEAT sees it, against the eye. */
const LAGS = 0.5;
/** How pale: unlike colours lying over one another. */
const PALES = 7;
const spectrum = new Int32Array((HUES + 1) * LIGHTS * PALES);
const GOLDS = 6;
const OPALS = 24;
const pearl = new Int32Array(TONES * GOLDS);
/** The same, its shades still touched by the spectrum it was mixed from. */
const opal = new Int32Array((OPALS + 1) * TONES);
type Name = Parameters<typeof dye>[1];
/** The spectrum in the site's dyes, by how far round it each lies (0 to 1). */
const WHEEL: readonly (readonly [number, Name, Name, number])[] = [
  [0, 'light-red', 'light-red', 0],
  [0.07, 'tangerine', 'tangerine', 0],
  [0.155, 'daffodil', 'tangerine', 0.12],
  [0.22, 'lime', 'lime', 0],
  [0.36, 'emerald', 'mint', 0.2],
  [0.44, 'mint', 'mint', 0],
  [0.53, 'mint', 'light-blue', 0.6],
  [0.62, 'light-blue', 'royal-blue', 0.35],
  [0.72, 'royal-blue', 'orchid', 0.45],
  [0.83, 'orchid', 'orchid', 0],
  [0.91, 'brilliant-pink', 'orchid', 0.15],
  [1, 'light-red', 'light-red', 0],
];
function wheel(palette: Palette, turn: number): number {
  const t = turn - Math.floor(turn);
  let k = 0;
  while (k < WHEEL.length - 2 && WHEEL[k + 1][0] <= t) k += 1;
  const [a, b] = [WHEEL[k], WHEEL[k + 1]];
  const ink = (w: (typeof WHEEL)[number]): number => mix(dye(palette, w[1]), dye(palette, w[2]), w[3]);
  return mix(ink(a), ink(b), (t - a[0]) / (b[0] - a[0]));
}
/** How far round the spectrum an ink lies (its hue; the wheel above is set by the dyes' own). */
export function turnOf(ink: number): number {
  const [r, g, b] = [ink & 255, (ink >>> 8) & 255, (ink >>> 16) & 255];
  const [top, low] = [Math.max(r, g, b), Math.min(r, g, b)];
  if (top === low) return 0;
  const h = top === r ? (g - b) / (top - low) : top === g ? 2 + (b - r) / (top - low) : 4 + (r - g) / (top - low);
  const t = h / 6 + 0.02;
  return t - Math.floor(t);
}

/** The soup's own light as it cools, `c`: 0 pearl, 1 blush, 2 cream, 3 gold, 4 orange, 5 ember: its hottest and its coolest. (Shade is a deeper colour, never a dimmed white: that goes khaki.) */
function heat(palette: Palette, c: number): [number, number, number] {
  const d = (name: Name): number => dye(palette, name);
  const stops: [number, number, number][] = [
    [mix(d('vellum'), d('moon-ink'), 0.6), mix(mix(d('moon-ink'), d('light-blue'), 0.36), d('orchid'), 0.1), mix(d('daffodil'), d('tangerine'), 0.3)],
    // (Through a blush: straight from the pearl's cool shade to the cream's warm one is mud.)
    [mix(d('vellum'), d('moon-ink'), 0.8), mix(d('moon-ink'), d('salmon'), 0.6), mix(d('daffodil'), d('tangerine'), 0.3)],
    [mix(mix(d('sepia-paper'), d('daffodil'), 0.12), d('tangerine'), 0.13), mix(mix(d('tangerine'), d('daffodil'), 0.1), d('moon-ink'), 0.2), mix(d('daffodil'), d('tangerine'), 0.3)],
    [mix(mix(d('daffodil'), d('tangerine'), 0.4), d('vellum'), 0.35), mix(d('tangerine'), d('light-red'), 0.3), d('daffodil')],
    [mix(d('tangerine'), d('daffodil'), 0.3), mix(d('light-red'), d('deep-red'), 0.5), d('daffodil')],
    [mix(d('light-red'), d('deep-red'), 0.45), mix(d('deep-red'), d('nigrosine'), 0.45), d('daffodil')],
  ];
  const k = Math.min(stops.length - 2, Math.floor(c));
  return [0, 1, 2].map((n) => mix(stops[k][n], stops[k + 1][n], c - k)) as [number, number, number];
}

const rows = Array.from({ length: 8 }, () => new Float32Array(0));

const SINES = Float32Array.from({ length: 1280 }, (_, k) => Math.sin((TAU * k) / 1024));
/** An arrow's way as a turn, 0 to 1 (to a five-hundredth: a fraction of one step of the spectrum). */
function wayOf(x: number, y: number): number {
  // (No list for the pair of them: two hundred thousand lists a picture were half of what this file cost.)
  const ax = x < 0 ? -x : x;
  const ay = y < 0 ? -y : y;
  const r = ax > ay ? ay / (ax + 1e-9) : ax / (ay + 1e-9);
  const a = r * (0.1591549 - 0.0455 * r * (r - 1) - 0.0341549 * r);
  const q = ax > ay ? a : 0.25 - a;
  const up = x < 0 ? 0.5 - q : q;
  return y < 0 ? 1 - up : up;
}

/** The colours come loose, at share `f`: the light diffused off its threads, its hue opened, and how pale it is, on the grid. (By the end of `fizz` it has all come: nothing here moves after.) */
function loosen(soup: Soup, f: number): void {
  const { field, turn } = soup;
  const fizz = through(f, SOUP.fizz);
  const opens = openedAt(f);
  soup.loose = f;
  const s = 0.4 + 7.5 * along(f, SOUP.fizz) ** 1.25;
  // (The hue spreads ahead of the light, so that no border between two places' colours is lit.)
  const wide = 1.6 * s + 5 * opens;
  for (let q = 0; q < quarterK2.length; q += 1) {
    lawA[q] = Math.exp((-quarterK2[q] * s * s) / 2);
    lawB[q] = Math.exp((-quarterK2[q] * wide * wide) / 2);
  }
  twoFields(soup, soup.re, soup.im, field, soup.spread);
  lawB[0] = 1;
  for (let i = 0; i < HALF; i += 1) {
    const keep = lawB[quarter[i]];
    halfRe[i] = soup.hueRe[i] * keep;
    halfIm[i] = soup.hueIm[i] * keep;
  }
  fft2(halfRe, halfIm, HW, HH, true);
  WORKED.made += 1;
  const paling = Math.min(1, opens * 1.5);
  const mean = soup.mean;
  // Where the hue has got to is as smooth as the waves it is made of: worked out on the half grid, then doubled.
  for (let y = 0, n = 0; y < HH; y += 1) for (let x = 0; x < HW; x += 1, n += 1) {
    const i = y * 2 * SW + x * 2;
    const lit = clamp01((1 + field[i]) * mean);
    // Its own hue, opened by how far it has come from its thread: each colour goes its own distance.
    const by = fizz * (1 - Math.min(1, lit * 1.7)) * (0.95 + turn[i]);
    const at = ((by * 1024) | 0) & 1023;
    const sin = SINES[at];
    const cos = SINES[at + 256];
    const ax = halfRe[n];
    const ay = halfIm[n];
    const long = Math.sqrt(ax * ax + ay * ay) + 1e-9;
    halfRe[n] = (ax * cos - ay * sin) / long;
    halfIm[n] = (ax * sin + ay * cos) / long;
    // Where unlike colours lie over one another they add up to a paler one.
    paled[n] = clamp01(1.15 - (1.5 * long) / (Math.max(0, 1 + soup.spread[i]) * mean + 1e-4)) * paling;
  }
  doubled(halfRe, 1, soup.arrowX);
  doubled(halfIm, 1, soup.arrowY);
  doubled(paled, 1, soup.spread);
  const [own, over] = [1 - 0.15 * fizz, 0.44 * fizz ** 1.3];
  for (let i = 0; i < SIZE; i += 1) field[i] = clamp01((1 + field[i]) * mean) * own + over;
}
const paled = new Float64Array(HALF);

/** How far it has gone over from the opening's own drawing of the same light to its own (0 to 1). */
const openedAt = (f: number): number => clamp01((f - SOUP.from) / (0.4 * (SOUP.fizz[1] - SOUP.fizz[0])));
/** How much of what lies behind the web shows at share `f` (none through the fog). */
export const webShows = (f: number): number => (!SOUP.on || f <= SOUP.from || f >= SOUP.to ? 1 : webAt(along(f, SOUP.clear)));
/** Whether the opening's own colours are still to be drawn under it, held at their fullest (nothing of them fades: they turn). */
export const soupNeedsOpening = (f: number): boolean => f < SOUP.from + 0.4 * (SOUP.fizz[1] - SOUP.fizz[0]);

/** What the inks were last made for, and what the drawing asks of them. */
const inked: { key: string; palette: Palette | null; hot: number; cool: number; opaline: number } = { key: '', palette: null, hot: 0, cool: 0, opaline: 0 };
/** The inks of the moment `f`. */
function makeInks(f: number, palette: Palette, ground: number): void {
  const key = `${f} ${ground} ${SEEING.layer}`;
  if (inked.key === key && inked.palette === palette) return;
  const fizz = through(f, SOUP.fizz);
  const bubbling = along(f, SOUP.bubbles);
  const cooled = through(f, [0.0708, 0.0733]) + through(f, [0.0726, 0.0749]) + through(f, [0.0743, 0.077]) + through(f, [0.0764, 0.0787]) + along(f, [0.0787, 0.082]);
  const [hot, cool, honey] = heat(palette, Math.min(5, cooled * (SEEING.layer === 'heat' ? LAGS : 1)));
  for (let k = 0; k < TONES; k += 1) {
    const tone = mix(cool, hot, k / (TONES - 1));
    for (let n = 0; n < GOLDS; n += 1) pearl[k * GOLDS + n] = mix(tone, honey, n * 0.12);
  }
  Object.assign(inked, { key, palette, hot, cool, opaline: 0 });
  if (f > SOUP.clear[0]) return;
  // White is the spectrum mixed: a little of it is still in the shades, less and less.
  const opaline = 0.62 * (1 - through(f, [SOUP.bubbles[0] + 0.003, SOUP.sound[0] + 0.0075])) * (1 - 0.35 * through(f, SOUP.elements));
  inked.opaline = opaline;
  if (opaline > 0)
    // (All the way round is the first again.)
    for (let c = 0; c <= OPALS; c += 1) {
      const low = mix(cool, wheel(palette, c / OPALS), opaline);
      for (let k = 0; k < TONES; k += 1) opal[c * TONES + k] = mix(low, hot, (k / (TONES - 1)) ** (1 - 0.3 * opaline));
    }
  if (bubbling < 1) {
    const deep = dye(palette, 'royal-blue');
    const night = dye(palette, 'nigrosine');
    const white = mix(hot, cool, 0.35);
    // The spectrum's colours lie over one another more and more as it opens: what they add up to is white.
    const mixed = 0.12 * fizz + 0.2 * bubbling;
    const washed = Array.from({ length: LIGHTS }, (_, l) => mix(night, white, 0.24 + (0.7 * l) / (LIGHTS - 1)) | 0);
    const vellum = dye(palette, 'vellum');
    const [paling, over] = [Math.round(mixed * 256), Array.from({ length: PALES }, (_, q) => Math.round((0.8 * 256 * q) / (PALES - 1)))];
    for (let k = 0; k <= HUES; k += 1) {
      const own = wheel(palette, k / HUES);
      const lean = 0.1 * Math.sin(TAU * (0.78 - k / HUES));
      // (Its shade is the next colour down towards violet: a yellow dimmed is khaki.)
      const dark = mix(night, mix(deep, wheel(palette, k / HUES + 2 * lean), 0.6), 0.6);
      const half = mix(dark, wheel(palette, k / HUES + lean), 0.78);
      for (let l = 0; l < LIGHTS; l += 1) {
        const v = l / (LIGHTS - 1);
        const ink = v < 0.3 ? mix(dark, half, v / 0.3) : v < 0.55 ? mix(half, own, (v - 0.3) / 0.25) : mix(own, vellum, (v - 0.55) * 0.75);
        // (In whole numbers: four thousand inks, forty times a second at the ten minutes' pace.)
        const paler = blend(ink, white, paling);
        for (let q = 0; q < PALES; q += 1) spectrum[(k * LIGHTS + l) * PALES + q] = blend(paler, washed[l], over[q]);
      }
    }
  }

  if (SEEING.layer === 'gases') for (const inks of [pearl, opal, spectrum]) for (let k = 0; k < inks.length; k += 1) inks[k] = seenAs(inks[k], palette, ground);
}

/**
 * Drawn over the frame, last of the dark matter's: `pixels` holds the opening's colours while they are still there, and the web as it
 * is drawn on any day once they are not. `ground`: what the empty sky is.
 */
export function drawSoup(pixels: Uint32Array, w: number, h: number, view: SoupView, soup: Soup, f: number, palette: Palette, ground: number): void {
  if (f <= SOUP.from || f >= SOUP.to) return;
  const opens = openedAt(f);
  const bubbling = along(f, SOUP.bubbles);
  const turned = ease(opens);
  const { field, web, gold, comes } = soup;
  const near = 0.07;
  const bubbled = bubbling * (1 + 2 * near) - near;

  /* The field of the moment: worked out so many times a cycle (what moves goes a quarter of a cell between two), not every picture. */
  const g = Math.floor(f * MOMENTS + 1e-6) / MOMENTS;
  const loosening = bubbling < 1;
  const sounding = g >= SOUP.sound[0];
  // (Once sound has stopped, nothing of it moves.)
  const moment = Math.min(g, SOUP.sound[1]);
  if (soup.at !== moment) {
    soup.at = moment;
    const swells = through(g, [SOUP.sound[0], SOUP.sound[0] + 0.005]);
    // (Once all has come loose the hue is the last loose moment's, whenever a page opens.)
    const loose = Math.min(g, SOUP.fizz[1]);
    if (soup.loose !== loose && g < SOUP.sound[0] + 0.0075) loosen(soup, loose);
    if (sounding) {
      const went = along(g, SOUP.sound);
      const loud = swells * (1.7 + 0.5 * went);
      sounded(went);
      twoFields(soup, soup.knotRe, soup.knotIm, web, soup.spread);
      const gathers = 0.5 * ease(went);
      for (let i = 0; i < SIZE; i += 1) web[i] = 0.57 + 0.56 * (held(loud * web[i]) - gathers * held(Math.max(0, soup.spread[i]) * 0.55));
      // As the push of the light gives out, matter falls to where the weight is: the ridges are the web's own threads, sound's circles faint on them.
      const falls = through(g, SOUP.threads);
      if (falls > 0) for (let i = 0; i < SIZE; i += 1) web[i] += falls * (0.42 + 0.5 * soup.thread[i] + 0.3 * (web[i] - 0.5) - web[i]);
    }
    /* The beads: bound in each bubble, drawn in, a quarter of them joined by fours. */
    const formed = along(g, SOUP.elements);
    if (bubbling > 0 && swells < 1) {
      const beads = soup.beads;
      beads.fill(0);
      gold.fill(0);
      const gathers = ease(clamp01(formed / 0.62));
      const fades = 1 - swells;
      const golden = ease(clamp01((formed - 0.22) / 0.4)) * clamp01(1 - 1.8 * swells);
      let k = 0;
      for (const s of soup.sites) {
        // (Hot: each of them trembles about its place.)
        k += 2.4;
        const [jx, jy] = [1.1 * Math.sin(g * 1700 + k), 1.1 * Math.cos(g * 1450 + k * 1.7)];
        const age = clamp01((bubbled - s.born / 1.2) / 0.35);
        if (age <= 0) continue;
        const own = (0.5 + 0.5 * age) * (0.72 + 0.6 * s.size);
        if (s.four === null) bead(beads, s.x + jx, s.y + jy, 7.8 * own * (1 + 0.5 * swells), age * fades);
        else {
          const [x, y] = [s.x + wrap(s.four.x - s.x, SW) * gathers + jx * (1 - gathers), s.y + wrap(s.four.y - s.y, SH) * gathers + jy * (1 - gathers)];
          const r = (7.8 + 3.4 * ease(clamp01((formed - 0.5) / 0.3))) * own;
          if (!s.first && gathers >= 1) continue;
          bead(beads, x, y, r, age * fades);
          if (golden > 0) bead(gold, x, y, r * 1.05, golden);
        }
      }
      if (!sounding) for (let i = 0; i < SIZE; i += 1) web[i] = 0.1 + 0.8 * beads[i];
    }
  }

  makeInks(g, palette, ground);
  const { hot, cool, opaline } = inked;
  if (f > SOUP.clear[0]) {
    drawClearing(pixels, w, h, view, soup.clearing, web, f, SOUP.clear, hot, cool, palette, ground);
    return;
  }

  /* Each cell: its own share of each field, then its ink. */
  const cells = wholes(pixels);
  const empty = ground | 0;
  if (rows[0].length !== w) for (let k = 0; k < rows.length; k += 1) rows[k] = new Float32Array(w);
  const joined = f > SOUP.elements[0] && f < SOUP.sound[0] + 0.005;
  const hued = loosening || opaline > 0;
  const [tones, reached, lights, pales, golds, wx, wy, bead1] = rows;
  const fading = sounding && bubbling > 0 ? 1 - through(g, [SOUP.sound[0], SOUP.sound[0] + 0.005]) : 0;
  const [bound, coloured] = [!loosening && !joined, opaline > 0];
  // The fields it asks of, each with its row.
  const asked: [Float32Array, Float32Array, number][] = [];
  if (bubbling > 0) asked.push([web, tones, SHARP]);
  if (fading > 0) asked.push([soup.beads, bead1, SHARP]);
  if (loosening && bubbled > -near) asked.push([comes, reached, SHARP]);
  if (loosening) asked.push([field, lights, f < SOUP.fizz[1] ? SHARP : SOFT], [soup.spread, pales, SOFT]);
  if (joined) asked.push([gold, golds, SHARP]);
  if (hued) asked.push([soup.arrowX, wx, SOFT], [soup.arrowY, wy, SOFT]);
  const inside = 'eye' in view;
  // (What sound does stands closer together until it has all been stretched to where the web is, `clearing.ts`; the colours and the beads have no such place to come to.)
  const closer = inside || !sounding ? null : { ...view, s: view.s * stretchAt(0) };
  if (inside) {
    aimRound(SHARP, view, w, h);
    if (hued) aimRound(SOFT, view, w, h);
    asked.forEach(([from, , net], n) => readRound(net, n, from));
  } else {
    if (closer !== null) {
      look(1);
      aim(closer, w, h);
    }
    look(0);
    aim(view, w, h);
  }
  const lighter = 0.1 * bubbling;
  const part = (turned * 256 + 0.5) | 0;
  for (let y = 0; y < h; y += 1) {
    if (view.rough !== true || (y & 1) === 0) {
      if (inside) for (let n = 0; n < asked.length; n += 1) rowRound(asked[n][2], n, y, asked[n][1]);
      else {
        if (closer !== null && bubbling > 0) {
          look(1);
          aimRow(closer, y);
          rowOf(web, tones);
          look(0);
        }
        aimRow(view, y);
        // (Its hue changes so slowly along a row that two cells share one.)
        for (const [from, to] of asked) if (from !== web || closer === null) rowOf(from, to, to === wx || to === wy ? 2 : 1);
      }
      if (fading > 0) for (let x = 0; x < w; x += 1) tones[x] += (bead1[x] * 0.8 - 0.47) * fading;
      if (hued) for (let x = 0; x < w; x += 2) wx[x] = wx[x + 1] = wayOf(wx[x], wy[x]);
    }
    if (bound) boundRow(cells, w, y, coloured);
    else if (bubbled <= -near) looseRow(cells, w, y, lighter, opens < 1 ? part : 256, empty);
    else mixedRow(cells, w, y, loosening ? bubbled : NaN, near, joined, coloured, lighter);
  }
}

/* (Each kind of row by itself: a loop of its own is made quick by itself.) */
/** A row all bound, as most of the time: nothing to ask of each cell but how thick it is. */
function boundRow(cells: Int32Array, w: number, y: number, coloured: boolean): void {
  const [tones, , , , , wx] = rows;
  const by = (y & 3) << 2;
  for (let x = 0, at = y * w; x < w; x += 1, at += 1) {
    const dots = BAYER[by | (x & 3)];
    const tone = tones[x];
    const n = tone <= 0 ? 0 : tone >= 1 ? TONES - 1 : (tone * (TONES - 1) + dots) | 0;
    cells[at] = coloured ? opal[((wx[x] * OPALS + dots) | 0) * TONES + n] : pearl[n * GOLDS];
  }
}
/** Which ink of the spectrum a cell has while its light is loose: the light's own hue where it has spread to. (Smooth from knot to knot, a field can go a hair past what it was made of.) */
function looseAt(hue: number, light: number, pale: number, dots: number): number {
  const l = (light * (LIGHTS - 1) + dots) | 0;
  const q = (pale * (PALES - 1) + dots * 0.999) | 0;
  return (((hue * HUES + dots) | 0) * LIGHTS + (l < 0 ? 0 : l > LIGHTS - 1 ? LIGHTS - 1 : l)) * PALES + (q < 0 ? 0 : q > PALES - 1 ? PALES - 1 : q);
}
/** A row with no bubble in it yet; `part` of the way (to 256) from what is drawn there. */
function looseRow(cells: Int32Array, w: number, y: number, lighter: number, part: number, empty: number): void {
  const [, , lights, pales, , wx] = rows;
  const by = (y & 3) << 2;
  for (let x = 0, at = y * w; x < w; x += 1, at += 1) {
    const ink = spectrum[looseAt(wx[x], lights[x] + lighter, pales[x], BAYER[by | (x & 3)])];
    const was = cells[at];
    cells[at] = part === 256 ? ink : blend(was === 0 ? empty : was, ink, part);
  }
}
/** A row with both: `bubbled`, how far the bubbles have come (no number: all of it bound). */
function mixedRow(cells: Int32Array, w: number, y: number, bubbled: number, near: number, joined: boolean, coloured: boolean, lighter: number): void {
  const [tones, reached, lights, pales, golds, wx] = rows;
  const by = (y & 3) << 2;
  const loosening = bubbled === bubbled;
  for (let x = 0, at = y * w; x < w; x += 1, at += 1) {
    const dots = BAYER[by | (x & 3)];
    const since = loosening ? bubbled - reached[x] : 1;
    if (since < near && since / near + 0.5 <= dots) {
      cells[at] = spectrum[looseAt(wx[x], lights[x] + lighter, pales[x], dots)];
      continue;
    }
    // Bound: the soup's own light. A bubble's rim is its palest, its middle a bead.
    let tone = tones[x];
    if (since < 0.24) {
      if (since < 0.16) tone = 0.1 + (tone - 0.1) * clamp01(since * 5 + 0.2);
      const off = (since - 0.03) / 0.085;
      const rim = 1 / (1 + off * off);
      tone += 0.55 * rim * rim;
    }
    const n = tone <= 0 ? 0 : tone >= 1 ? TONES - 1 : (tone * (TONES - 1) + dots) | 0;
    const gold = joined ? Math.max(0, Math.min(GOLDS - 1, (golds[x] * (GOLDS - 1) + dots) | 0)) : 0;
    cells[at] = coloured && gold === 0 ? opal[((wx[x] * OPALS + dots) | 0) * TONES + n] : pearl[n * GOLDS + gold];
  }
}
