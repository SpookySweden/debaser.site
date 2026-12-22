import { dye, mix, pixel, type Palette } from '../engine';
import { ease } from './cycle';
import { fft2 } from './fft';

/**
 * CYCLICAL OMEGA's hot soup: what the opening's colours turn into (3:00 of the default hour, `SOUP.from`), up to the oldest light
 * (4:48). A prototype, OFF on the site (`SOUP.on`): a clip for Luke to judge first.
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
 * 6. CLEAR (`clear`): the sound stops where it is, the glow thins to an ember and is gone, and the web shows through it, the
 *    engine's own, drawn as ever. From `SOUP.to` on not a cell is touched.
 *
 * By the cycle's share alone, seeded by the cycle: the same moment is the same for everyone. Dots and dyes only.
 */
export const SOUP = {
  on: false,
  from: 0.05,
  fizz: [0.05, 0.0585] as const,
  bubbles: [0.0562, 0.064] as const,
  elements: [0.0633, 0.0695] as const,
  sound: [0.0677, 0.0787] as const,
  clear: [0.0785, 0.0827] as const,
  to: 0.0827,
  /** How far sound has come when it stops, in widths of the universe (the real one is about a two-hundredth of it: drawn large, to be seen). */
  reach: 0.085,
  /** Bubbles over the whole universe. */
  count: 330,
  /** The thickest places, whose rings are the loudest. */
  knots: 30,
};

const SW = 256;
const SH = 128;
const SIZE = SW * SH;
const TAU = Math.PI * 2;
const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);
/** How far through a stretch, eased. */
const through = (f: number, [a, b]: readonly [number, number]): number => ease(clamp01((f - a) / (b - a)));
/** The same, even. */
const along = (f: number, [a, b]: readonly [number, number]): number => clamp01((f - a) / (b - a));
const wrap = (v: number, span: number): number => v - span * Math.round(v / span);
function dealt(a: number, b: number, c: number): number {
  let v = Math.imul(a ^ 0x51ed270b, 0x9e3779b1) ^ Math.imul(b + 0x2545f491, 0x85ebca6b) ^ Math.imul(c + 0x3ad8025f, 0xc2b2ae35);
  v = Math.imul(v ^ (v >>> 15), 0x2c1b3c6d);
  v = Math.imul(v ^ (v >>> 12), 0x297a2d39);
  return ((v ^ (v >>> 15)) >>> 0) / 4294967296;
}

/** What it reads of the opening: whose colour each square has, how thick the web is there (`w` by `h` squares over the universe). */
export type SoupFrom = { w: number; h: number; owner: Uint8Array; level: Float32Array; /** Each place's colour, as a turn of the spectrum. */ hue: readonly number[] };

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
const SOUPS = new WeakMap<object, { made: Soup | null; making: Generator<void, Soup> }>();
const workRe = new Float64Array(SIZE);
const workIm = new Float64Array(SIZE);

/** Smooth noise that goes round, `cols` by `rows` patches over the universe, 0 to 1. */
function patches(cols: number, rows: number, seed: number): (x: number, y: number) => number {
  const at = Float32Array.from({ length: cols * rows }, (_, i) => dealt(i % cols, Math.floor(i / cols), seed));
  return (x, y) => {
    const [gx, gy] = [(x / SW) * cols, (y / SH) * rows];
    const [ix, iy] = [Math.floor(gx), Math.floor(gy)];
    const [tx, ty] = [ease(gx - ix), ease(gy - iy)];
    const get = (a: number, b: number): number => at[((((iy + b) % rows) + rows) % rows) * cols + ((((ix + a) % cols) + cols) % cols)];
    const a = get(0, 0) + (get(1, 0) - get(0, 0)) * tx;
    const b = get(0, 1) + (get(1, 1) - get(0, 1)) * tx;
    return a + (b - a) * ty;
  };
}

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
  return { n, re: longOf(re), im: longOf(im), hueRe: longOf(hueRe), hueIm: longOf(hueIm), knotRe: longOf(knotRe), knotIm: longOf(knotIm), mean, turn, comes, sites, at: NaN, loose: NaN, field: new Float32Array(SIZE), web: new Float32Array(SIZE), gold: new Float32Array(SIZE), beads: new Float32Array(SIZE), arrowX: new Float32Array(SIZE), arrowY: new Float32Array(SIZE), spread: new Float32Array(SIZE) };
}

/** A cycle's soup, its making moved on by one part (`all`: made now). */
export function soupOf(cycle: { n: number }, from: SoupFrom, all: boolean): Soup | null {
  let kept = SOUPS.get(cycle);
  if (kept === undefined) SOUPS.set(cycle, (kept = { made: null, making: making(cycle.n, from) }));
  while (kept.made === null) {
    const next = kept.making.next();
    if (next.done === true) kept.made = next.value;
    if (!all) break;
  }
  return kept.made;
}

/**
 * The waves are put back together on a grid of half the squares each way (nothing it carries is smaller than two of them, and it is a
 * fifth of the work), then doubled. Two laws by a wave's size, worked out for a quarter of the waves: the rest mirror them.
 */
const HW = SW / 2;
const HH = SH / 2;
const HALF = HW * HH;
const QW = HW / 2 + 1;
const QH = HH / 2 + 1;
const lawA = new Float64Array(QW * QH);
const lawB = new Float64Array(QW * QH);
const quarter = Uint16Array.from({ length: HALF }, (_, i) => Math.min(Math.floor(i / HW), HH - Math.floor(i / HW)) * QW + Math.min(i % HW, HW - (i % HW)));
const quarterK2 = Float64Array.from({ length: QW * QH }, (_, q) => ((TAU * (q % QW)) / SW) ** 2 + ((TAU * Math.floor(q / QW)) / SH) ** 2);
const halfRe = new Float64Array(HALF);
const halfIm = new Float64Array(HALF);
/** The long waves alone of a whole grid's (its values come out as the whole grid's own). */
function longOf(all: Float64Array): Float64Array {
  return Float64Array.from({ length: HALF }, (_, i) => {
    const [x, y] = [i % HW, Math.floor(i / HW)];
    if (x === HW / 2 || y === HH / 2) return 0;
    return all[(y < HH / 2 ? y : y + HH) * SW + (x < HW / 2 ? x : x + HW)] / 4;
  });
}
/** A half grid doubled, each square between by the four about it, first along and then down. */
function doubled(from: Float64Array, by: number, to: Float32Array): void {
  for (let y = 0; y < HH; y += 1) {
    const r = y * HW;
    const out = y * 2 * SW;
    for (let x = 0; x < HW; x += 1) {
      const here = from[r + x];
      to[out + x * 2] = here * by;
      to[out + x * 2 + 1] = ((here + from[r + ((x + 1) & (HW - 1))]) * 0.5625 - (from[r + ((x - 1) & (HW - 1))] + from[r + ((x + 2) & (HW - 1))]) * 0.0625) * by;
    }
  }
  for (let y = 0; y < HH; y += 1) {
    const b = y * 2 * SW;
    const a = ((y * 2 - 2) & (SH - 1)) * SW;
    const c = ((y * 2 + 2) & (SH - 1)) * SW;
    const d = ((y * 2 + 4) & (SH - 1)) * SW;
    const out = b + SW;
    for (let x = 0; x < SW; x += 1) to[out + x] = (to[b + x] + to[c + x]) * 0.5625 - (to[a + x] + to[d + x]) * 0.0625;
  }
}
/** The waves given times `lawA`, and the web's own times `lawB` beside them (two real fields of the one transform), each against the web's mean, its even part left out. */
function twoFields(soup: Soup, fromRe: Float64Array, fromIm: Float64Array, one: Float32Array, two: Float32Array): void {
  const { re, im } = soup;
  lawA[0] = lawB[0] = 0;
  for (let i = 0; i < HALF; i += 1) {
    const a = lawA[quarter[i]];
    const b = lawB[quarter[i]];
    halfRe[i] = fromRe[i] * a - im[i] * b;
    halfIm[i] = fromIm[i] * a + re[i] * b;
  }
  fft2(halfRe, halfIm, HW, HH, true);
  doubled(halfRe, 1 / soup.mean, one);
  doubled(halfIm, 1 / soup.mean, two);
}
/** Held under 1 either way, gently. */
const held = (v: number): number => v / Math.sqrt(1 + v * v);

/** A soft round light put on the grid. */
function bead(on: Float32Array, x: number, y: number, r: number, light: number): void {
  const reach = Math.ceil(r);
  const [cx, cy] = [Math.floor(x), Math.floor(y)];
  for (let dy = -reach; dy <= reach; dy += 1)
    for (let dx = -reach; dx <= reach; dx += 1) {
      const d2 = ((cx + dx + 0.5 - x) ** 2 + (cy + dy + 0.5 - y) ** 2) / (r * r);
      if (d2 >= 1) continue;
      const i = ((cy + dy) & (SH - 1)) * SW + ((cx + dx) & (SW - 1));
      const v = light * (1 - d2) * Math.sqrt(1 - d2);
      if (v > on[i]) on[i] = v;
    }
}

/* ---------------------------------------------------------------- the inks */
const HUES = 48;
const LIGHTS = 12;
const TONES = 20;
/** How pale: unlike colours lying over one another. */
const PALES = 7;
const spectrum = new Uint32Array(HUES * LIGHTS * PALES);
const GOLDS = 6;
const OPALS = 24;
const pearl = new Uint32Array(TONES * GOLDS);
/** The same, its shades still touched by the spectrum it was mixed from. */
const opal = new Uint32Array(OPALS * TONES);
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
    [mix(d('vellum'), d('moon-ink'), 0.4), mix(d('moon-ink'), d('salmon'), 0.45), mix(d('daffodil'), d('tangerine'), 0.3)],
    [mix(mix(d('sepia-paper'), d('daffodil'), 0.12), d('tangerine'), 0.13), mix(mix(d('tangerine'), d('daffodil'), 0.1), d('moon-ink'), 0.2), mix(d('daffodil'), d('tangerine'), 0.3)],
    [mix(mix(d('daffodil'), d('tangerine'), 0.4), d('vellum'), 0.35), mix(d('tangerine'), d('light-red'), 0.3), d('daffodil')],
    [mix(d('tangerine'), d('daffodil'), 0.3), mix(d('light-red'), d('deep-red'), 0.5), d('daffodil')],
    [mix(d('light-red'), d('deep-red'), 0.45), mix(d('deep-red'), d('nigrosine'), 0.45), d('daffodil')],
  ];
  const k = Math.min(stops.length - 2, Math.floor(c));
  return [0, 1, 2].map((n) => mix(stops[k][n], stops[k + 1][n], c - k)) as [number, number, number];
}

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((n) => (n + 0.5) / 16);
const BLACK = pixel(0, 0, 0);
const brighter = (a: number, b: number): number => (0xff000000 | Math.max(a & 0xff0000, b & 0xff0000) | Math.max(a & 0xff00, b & 0xff00) | Math.max(a & 0xff, b & 0xff)) >>> 0;
let wayA = new Int32Array(0);
let wayB = new Int32Array(0);
let wayT = new Float32Array(0);
const NONE = new Float32Array(SW);
const rowY = new Float32Array(SW);
const rows = Array.from({ length: 6 }, () => new Float32Array(SW));

const SINES = Float32Array.from({ length: 1280 }, (_, k) => Math.sin((TAU * k) / 1024));
/** An arrow's way as a turn, 0 to 1 (to a five-hundredth: a fraction of one step of the spectrum). */
function wayOf(x: number, y: number): number {
  const [ax, ay] = [x < 0 ? -x : x, y < 0 ? -y : y];
  const r = ax > ay ? ay / (ax + 1e-9) : ax / (ay + 1e-9);
  const a = r * (0.1591549 - 0.0455 * r * (r - 1) - 0.0341549 * r);
  const q = ax > ay ? a : 0.25 - a;
  const up = x < 0 ? 0.5 - q : q;
  return y < 0 ? 1 - up : up;
}

/** The colours come loose, at share `f`: the light diffused off its threads, its hue opened, and how pale it is, on the grid. */
function loosen(soup: Soup, f: number): void {
  const { field, turn } = soup;
  const fizz = through(f, SOUP.fizz);
  const opens = openedAt(f);
  const bubbling = along(f, SOUP.bubbles);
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
  doubled(halfRe, 1, soup.arrowX);
  doubled(halfIm, 1, soup.arrowY);
  const paling = Math.min(1, opens * 1.5);
  for (let i = 0; i < SIZE; i += 1) {
    const lit = clamp01((1 + field[i]) * soup.mean);
    // Its own hue, opened by how far it has come from its thread: each colour goes its own distance.
    const by = fizz * (1 - Math.min(1, lit * 1.7)) * (0.95 + turn[i]);
    const at = ((by * 1024) | 0) & 1023;
    const [sin, cos] = [SINES[at], SINES[at + 256]];
    const [x, y] = [soup.arrowX[i], soup.arrowY[i]];
    const long = Math.sqrt(x * x + y * y) + 1e-9;
    soup.arrowX[i] = (x * cos - y * sin) / long;
    soup.arrowY[i] = (x * sin + y * cos) / long;
    // Where unlike colours lie over one another they add up to a paler one.
    const all = Math.max(0, 1 + soup.spread[i]) * soup.mean;
    soup.spread[i] = clamp01(1.15 - (1.5 * long) / (all + 1e-4)) * paling;
    field[i] = clamp01(lit * (1 - 0.15 * fizz) + 0.44 * fizz ** 1.3 + 0.1 * bubbling);
  }
}

export type SoupView = { readonly s: number; readonly cx: number; readonly cy: number };

/** How far it has gone over from the opening's own drawing of the same light to its own (0 to 1). */
const openedAt = (f: number): number => clamp01((f - SOUP.from) / (0.4 * (SOUP.fizz[1] - SOUP.fizz[0])));
/** Whether the opening's own colours are still to be drawn under it, held at their fullest (nothing of them fades: they turn). */
export const soupNeedsOpening = (f: number): boolean => f < SOUP.from + 0.4 * (SOUP.fizz[1] - SOUP.fizz[0]);

/**
 * Drawn over the frame, last of the dark matter's: `pixels` holds the opening's colours while they are still there, and the web as it
 * is drawn on any day once they are not. `ground`: what the empty sky is.
 */
export function drawSoup(pixels: Uint32Array, w: number, h: number, view: SoupView, soup: Soup, f: number, palette: Palette, ground: number): void {
  if (f <= SOUP.from || f >= SOUP.to) return;
  const fizz = through(f, SOUP.fizz);
  const opens = openedAt(f);
  const bubbling = along(f, SOUP.bubbles);
  const turned = ease(opens);
  const { field, web, gold, comes } = soup;
  const near = 0.07;
  const bubbled = bubbling * (1 + 2 * near) - near;

  /* The field of the moment. */
  const loosening = bubbling < 1;
  const sounding = f >= SOUP.sound[0];
  if (soup.at !== f) {
    soup.at = f;
    const swells = through(f, [SOUP.sound[0], SOUP.sound[0] + 0.005]);
    // (Once all of it is bound the hue it still has in its shades is the last loose moment's, whenever a page opens.)
    const loose = Math.min(f, SOUP.bubbles[1]);
    if (loosening || (soup.loose !== loose && f < SOUP.sound[0] + 0.0095)) loosen(soup, loose);
    if (sounding) {
      // Sound at one speed; what is smaller than the light has leaked is gone.
      const went = along(f, SOUP.sound);
      const r = SOUP.reach * SW * went;
      const leak = 1.35 + 0.95 * went;
      const shade = 4.5 - 2.9 * went;
      const loud = swells * (1.7 + 0.5 * went);
      for (let q = 0; q < quarterK2.length; q += 1) {
        const k = quarterK2[q];
        lawA[q] = Math.cos(Math.sqrt(k) * r) * Math.exp((-k * leak * leak) / 2);
        lawB[q] = Math.exp((-k * shade * shade) / 2);
      }
      twoFields(soup, soup.knotRe, soup.knotIm, web, soup.spread);
      const gathers = 0.5 * ease(went);
      for (let i = 0; i < SIZE; i += 1) web[i] = 0.57 + 0.56 * (held(loud * web[i]) - gathers * held(Math.max(0, soup.spread[i]) * 0.55));
    }
    /* The beads: bound in each bubble, drawn in, a quarter of them joined by fours. */
    const formed = along(f, SOUP.elements);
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
        const [jx, jy] = [1.1 * Math.sin(f * 1700 + k), 1.1 * Math.cos(f * 1450 + k * 1.7)];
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
      else for (let i = 0; i < SIZE; i += 1) web[i] += (beads[i] * 0.8 - 0.47) * fades;
    }
  }

  /* The inks of the moment. */
  const cooled = through(f, [0.0708, 0.0733]) + through(f, [0.0726, 0.0749]) + through(f, [0.0743, 0.077]) + through(f, [0.0764, 0.0787]) + along(f, [0.0787, 0.082]);
  const thins = through(f, SOUP.clear);
  const [hot, cool, honey] = heat(palette, Math.min(5, cooled));
  for (let k = 0; k < TONES; k += 1) {
    const tone = mix(cool, hot, k / (TONES - 1));
    for (let g = 0; g < GOLDS; g += 1) pearl[k * GOLDS + g] = mix(ground, mix(tone, honey, g * 0.12), 1 - thins);
  }
  // White is the spectrum mixed: a little of it is still in the shades, less and less.
  const opaline = 0.62 * (1 - through(f, [SOUP.bubbles[0] + 0.003, SOUP.sound[0] + 0.0095])) * (1 - 0.35 * through(f, SOUP.elements));
  if (opaline > 0)
    for (let c = 0; c < OPALS; c += 1) {
      const low = mix(cool, wheel(palette, c / OPALS), opaline);
      for (let k = 0; k < TONES; k += 1) opal[c * TONES + k] = mix(low, hot, (k / (TONES - 1)) ** (1 - 0.3 * opaline));
    }
  if (bubbling < 1) {
    const deep = dye(palette, 'royal-blue');
    const night = dye(palette, 'nigrosine');
    const white = mix(hot, cool, 0.35);
    // The spectrum's colours lie over one another more and more as it opens: what they add up to is white.
    const mixed = 0.12 * fizz + 0.2 * bubbling;
    for (let k = 0; k < HUES; k += 1) {
      const own = wheel(palette, k / HUES);
      const lean = 0.1 * Math.sin(TAU * (0.78 - k / HUES));
      // (Its shade is the next colour down towards violet: a yellow dimmed is khaki.)
      const dark = mix(night, mix(deep, wheel(palette, k / HUES + 2 * lean), 0.6), 0.6);
      const half = mix(dark, wheel(palette, k / HUES + lean), 0.78);
      for (let l = 0; l < LIGHTS; l += 1) {
        const v = l / (LIGHTS - 1);
        const ink = v < 0.3 ? mix(dark, half, v / 0.3) : v < 0.55 ? mix(half, own, (v - 0.3) / 0.25) : mix(own, dye(palette, 'vellum'), (v - 0.55) * 0.75);
        for (let q = 0; q < PALES; q += 1) spectrum[(k * LIGHTS + l) * PALES + q] = mix(mix(ink, white, mixed), mix(night, white, 0.24 + 0.7 * v), (0.8 * q) / (PALES - 1));
      }
    }
  }

  /* Each cell, between the grid's squares: each row of the screen has its own row of each field first, then only goes along it. */
  if (wayA.length !== w) [wayA, wayB, wayT] = [new Int32Array(w), new Int32Array(w), new Float32Array(w)];
  for (let x = 0; x < w; x += 1) {
    const u = view.cx + (x + 0.5 - w / 2) / view.s;
    const gx = (u - Math.floor(u)) * SW - 0.5;
    const x0 = Math.floor(gx);
    wayA[x] = (x0 + SW) & (SW - 1);
    wayB[x] = (x0 + 1) & (SW - 1);
    wayT[x] = gx - x0;
  }
  const joined = f > SOUP.elements[0] && f < SOUP.sound[0] + 0.005;
  const hued = loosening || opaline > 0;
  const seen = ease(clamp01(thins * 1.4));
  const fields = [web, loosening ? comes : NONE, loosening ? field : NONE, loosening ? soup.spread : NONE, joined ? gold : NONE];
  const [tones, reached, lights, pales, golds, ways] = rows;
  const arrows = [soup.arrowX, soup.arrowY];
  const wx = ways;
  const wy = rowY;
  for (let y = 0; y < h; y += 1) {
    const v = (view.cy + (y + 0.5 - h / 2) / view.s) * 2;
    const gy = (v - Math.floor(v)) * SH - 0.5;
    const y0 = Math.floor(gy);
    const ty = gy - y0;
    const ra = ((y0 + SH) & (SH - 1)) * SW;
    const rb = ((y0 + 1) & (SH - 1)) * SW;
    for (let k = 0; k < fields.length; k += 1) {
      const from2 = fields[k];
      if (from2 === NONE) continue;
      const to = rows[k];
      for (let x = 0; x < SW; x += 1) to[x] = from2[ra + x] + (from2[rb + x] - from2[ra + x]) * ty;
    }
    if (hued)
      for (let x = 0; x < SW; x += 1) {
        wx[x] = arrows[0][ra + x] + (arrows[0][rb + x] - arrows[0][ra + x]) * ty;
        wy[x] = arrows[1][ra + x] + (arrows[1][rb + x] - arrows[1][ra + x]) * ty;
      }
    const row = y * w;
    const by = (y & 3) << 2;
    for (let x = 0; x < w; x += 1) {
      const a = wayA[x];
      const b = wayB[x];
      const t = wayT[x];
      const dots = BAYER[by | (x & 3)];
      let since = 1;
      let ink = 0;
      if (loosening) since = bubbled - (reached[a] + (reached[b] - reached[a]) * t);
      if (since >= near || since / near + 0.5 > dots) {
        // Bound: the soup's own light. A bubble's rim is its palest, its middle a bead.
        let tone = tones[a] + (tones[b] - tones[a]) * t;
        if (loosening) {
          if (since < 0.16) tone = 0.1 + (tone - 0.1) * clamp01(since / 0.2 + 0.2);
          if (since < 0.24) {
            const off = (since - 0.03) / 0.085;
            const rim = 1 / (1 + off * off);
            tone += 0.55 * rim * rim;
          }
        }
        const n = tone <= 0 ? 0 : Math.min(TONES - 1, (tone * (TONES - 1) + dots) | 0);
        const g = joined ? Math.min(GOLDS - 1, ((golds[a] + (golds[b] - golds[a]) * t) * (GOLDS - 1) + dots) | 0) : 0;
        if (opaline > 0 && g === 0) ink = opal[(((wayOf(wx[a] + (wx[b] - wx[a]) * t, wy[a] + (wy[b] - wy[a]) * t) * OPALS + dots) | 0) % OPALS) * TONES + n];
        else ink = pearl[n * GOLDS + g];
      } else {
        // Loose: the light's own hue where it has spread to.
        const p = ((wayOf(wx[a] + (wx[b] - wx[a]) * t, wy[a] + (wy[b] - wy[a]) * t) * HUES + dots) | 0) % HUES;
        const l = Math.min(LIGHTS - 1, ((lights[a] + (lights[b] - lights[a]) * t) * (LIGHTS - 1) + dots) | 0);
        const q = ((pales[a] + (pales[b] - pales[a]) * t) * (PALES - 1) + dots * 0.999) | 0;
        ink = spectrum[(p * LIGHTS + l) * PALES + q];
        if (opens < 1) ink = mix(pixels[row + x], ink, turned);
      }
      if (thins > 0) {
        const was = pixels[row + x];
        if (was !== 0) ink = brighter(mix(BLACK, was, seen), ink);
      }
      pixels[row + x] = ink;
    }
  }
}
