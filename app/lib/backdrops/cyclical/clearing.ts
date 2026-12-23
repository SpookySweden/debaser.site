import { dye, mix, type Palette } from '../engine';
import { ease } from './cycle';
import { fft2 } from './fft';
import { aim, aimRound, alike, aimRow, along, BAYER, blend, cellsOf, clamp01, dealt, doubled, halfRe, HH, HW, look, meld, patches, readRound, rowOf, rowRound, seenAs, SH, SHARP, SIZE, slopesOf, SOFT, SW, TAU, WALL, WALL2, wholes, wrap, type FlatView, type RoundView, type SoupView } from './soup-grid';

/**
 * The end of CYCLICAL OMEGA's hot soup (`soup.ts`): THE CLEARING, 4:39 to 4:58 of the default hour. A glowing fog in which light
 * could go nowhere turned to clear gas, and the light it held flew free in every direction (Luke, 2026-12-23: "the clearing part
 * needs work at 4:50"; then "i like the new goo transition, keep working on the light escaping").
 *
 * Each place has one moment at which it clears (`when`, 0 to 1, as many places in each moment): the empty places first, by luck, the
 * thickest threads last. The threads are the web's own of the moment the soup is over (`thread`), so the last of the fog lies on the
 * very threads that are seen next. All else is read from it:
 * - THE FOG thins out where it is thin, and its lip is soft and wide there; where it is thick there is almost none, and it is brightest
 *   where many edges face each other. Its last is the threads themselves, finer and finer, a red skin.
 * - THE LIGHT flies off straight, dots of it, from every place every way, over a warm glow. Space draws it out as it goes: pale gold, gold,
 *   orange, deep red, and past what an eye can see. It does not fade: it reddens, all of it the redder the later it is.
 * - SPACE goes on stretching all the while (`stretchAt`; no burst: that was long over): all of it stands closer together before, and comes to where today's web
 *   stands. Threads, lips and dots keep their own width: it is what lies between them that grows, so it is no camera's zoom.
 * - THE GAS, no longer held up by the light, begins to sink to the threads (`SINKS`).
 * From inside a galaxy (`eye`) one sees farther and farther instead: the near fog opens all round, and behind it the wall of the fog still whole runs away
 * at the speed of light, gold, then ember, then gone. That wall is the oldest light there is.
 */
export const CLEARING = {
  /** How far light goes while it clears, in squares. */
  flies: 105,
  /** How many dots of light. */
  dots: 6400,
  /** How many times farther apart everything is at its end than at its start (truly about 1.4). */
  stretch: 1.25,
};
export type Clearing = {
  /** When each square clears, and squares a unit of that (how far off the edge is, from how long ago it passed). */
  when: Float32Array;
  apart: Float32Array;
  /** What sound left: more matter on its circles. */
  rings: Float32Array;
  /** The dots of light: where and when each sets out, which way (across and down), and by when it is gone at the end. */
  motes: { x: Float32Array; y: Float32Array; left: Float32Array; dx: Float32Array; dy: Float32Array; till: Float32Array };
  /** How thick the threads are, 0 to 1. */
  thick: Float32Array;
  at: number;
  edge: Float32Array;
  /** How bright the lip is there: many edges about. */
  faces: Float32Array;
};

const unit = (a: Float32Array): Float32Array => {
  let [sum, two] = [0, 0];
  for (const v of a) sum += v;
  const mean = sum / a.length;
  for (const v of a) two += (v - mean) ** 2;
  const by = 1 / Math.sqrt(two / a.length + 1e-12);
  return a.map((v) => (v - mean) * by);
};
/** Smoothed by `s` squares, going round. */
function smooth(from: Float32Array, s: number): Float32Array {
  const [re, im] = [Float64Array.from(from), new Float64Array(SIZE)];
  fft2(re, im, SW, SH);
  for (let y = 0; y < SH; y += 1) for (let x = 0; x < SW; x += 1) {
    const k2 = ((TAU * Math.min(x, SW - x)) / SW) ** 2 + ((TAU * Math.min(y, SH - y)) / SH) ** 2;
    const keep = Math.exp((-k2 * s * s) / 2);
    re[y * SW + x] *= keep;
    im[y * SW + x] *= keep;
  }
  fft2(re, im, SW, SH, true);
  return Float32Array.from(re);
}

/** Made with the cycle's soup, a part at a time. */
export function* makeClearing(n: number, thread: Float32Array, rings: Float32Array): Generator<void, Clearing> {
  const near = unit(smooth(thread, 1.1));
  yield;
  const far = unit(smooth(thread, 5));
  yield;
  const ring = unit(rings);
  // The threads' own crests, thick threads and thin alike: what is left last is a line, not the knots alone.
  const about = smooth(thread, 3.2);
  const crest = unit(smooth(thread, 0.7).map((v, i) => v - about[i]));
  yield;
  const [big, small] = [patches(9, 5, n * 7 + 5), patches(22, 11, n * 7 + 6)];
  const late = new Float32Array(SIZE);
  for (let y = 0; y < SH; y += 1) for (let x = 0; x < SW; x += 1) {
    const i = y * SW + x;
    // (Luck says where it opens first; near the threads only how thick they are.)
    const thin = 1 - ease(clamp01((near[i] + 0.1) / 1.3));
    late[i] = 0.7 * near[i] + 0.75 * crest[i] + 0.2 * far[i] + thin * (0.35 * ring[i] + 2.4 * (big(x, y) - 0.5) + 1.7 * (small(x, y) - 0.5));
  }
  const even = smooth(late, 0.6);
  yield;
  const order = Array.from({ length: SIZE }, (_, i) => i).sort((a, b) => even[a] - even[b]);
  const rank = new Float32Array(SIZE);
  order.forEach((i, k) => (rank[i] = k / (SIZE - 1)));
  const when = smooth(rank, 0.55);
  yield;
  const apart = new Float32Array(SIZE);
  for (let y = 0; y < SH; y += 1) for (let x = 0; x < SW; x += 1) {
    const [a, b] = [y * SW + ((x + 1) & (SW - 1)), y * SW + ((x - 1) & (SW - 1))];
    const [c, d] = [((y + 1) & (SH - 1)) * SW + x, ((y - 1) & (SH - 1)) * SW + x];
    apart[y * SW + x] = 1 / Math.max(0.022, Math.hypot(when[a] - when[b], when[c] - when[d]) / 2);
  }
  const many = CLEARING.dots;
  const motes = { x: new Float32Array(many), y: new Float32Array(many), left: new Float32Array(many), dx: new Float32Array(many), dy: new Float32Array(many), till: new Float32Array(many) };
  for (let k = 0; k < many; k += 1) {
    motes.x[k] = dealt(k, n, 21) * SW;
    motes.y[k] = dealt(k, n, 22) * SH;
    motes.left[k] = wentAt(when[Math.floor(motes.y[k]) * SW + Math.floor(motes.x[k])]);
    const way = dealt(k, n, 23) * TAU;
    motes.dx[k] = Math.cos(way);
    motes.dy[k] = Math.sin(way);
    motes.till[k] = (k * 0.6180339887) % 1;
  }
  return { when, apart, rings: ring, motes, thick: near.map((v) => ease(clamp01((v + 0.4) / 2))), at: NaN, edge: new Float32Array(SIZE), faces: new Float32Array(SIZE) };
}

/** How far through the clearing it is at share `f`, as `when` counts (under 0: none yet; over 1: all). */
const reached = (went: number): number => -0.1 + 1.18 * (0.55 * went + 0.45 * went * went * (3 - 2 * went));
/** How far apart everything stands at `went` against where it comes to rest: closer before, easing out. */
export const stretchAt = (went: number): number => 1 / (1 + (CLEARING.stretch - 1) * (1 - clamp01(went)) ** 2);
/** How far the faint gas still is from where it sinks to by the end, in squares of a slope of one. */
const SINKS = 5;
/** How much of the web is seen in what is clear: out of true dark, whole as the last of the fog goes. */
export const webAt = (went: number): number => ease(clamp01((went - 0.3) / 0.7));
/** `went` at which `reached` comes to `p`. */
function wentAt(p: number): number {
  let [a, b] = [0, 1];
  for (let k = 0; k < 14; k += 1) {
    const m = (a + b) / 2;
    if (reached(m) < p) a = m;
    else b = m;
  }
  return a;
}

/** (Kept by `went`, not the hour: from inside it is another at the same moment.) */
function work(c: Clearing, went: number): void {
  if (c.at === went) return;
  c.at = went;
  const p = reached(went);
  const { edge, when, apart } = c;
  // (Whatever is left at the very end goes too, so that the picture after it is no jump.)
  const all = 4 * ease(clamp01((went - 0.88) / 0.12));
  for (let i = 0; i < SIZE; i += 1) {
    // (How far off the edge is, by the slope here; none is near what clears much later, however steep it is there: no lip before there is an edge.)
    const later = when[i] - p;
    const e = -later * apart[i] + all - (later > 0.05 ? (later - 0.05) * 70 : 0);
    edge[i] = e < -12 ? -12 : e > 12 ? 12 : e;
  }
  // Where the edges are, spread about: high where many of them face each other.
  spreadEdges(edge, c.faces);
}
/** (On a grid of a quarter the squares each way: what it says is five times as smooth as that.) */
const [QX, QY] = [HW / 2, HH / 2];
const quarters = new Float64Array(QX * QY);
const acrossed = new Float64Array(HW * QY);
/** A soft round of light of 4.2 squares, a quarter's share of itself and of the three on either side. */
const SPREADS = (() => {
  const all = [0, 1, 2, 3].map((k) => Math.exp((-k * k) / (2 * (17 / 16))));
  const sum = all[0] + 2 * (all[1] + all[2] + all[3]);
  return all.map((v) => v / sum);
})();
function spreadEdges(edge: Float32Array, faces: Float32Array): void {
  for (let y = 0, n = 0; y < SH; y += 4) for (let x = 0; x < SW; x += 4, n += 1) {
    const i = y * SW + x;
    const a = edge[i];
    const b = edge[i + 2];
    const c = edge[i + 2 * SW];
    const d = edge[i + 2 * SW + 2];
    quarters[n] = (1 / (1 + a * a * 0.4) + 1 / (1 + b * b * 0.4) + 1 / (1 + c * c * 0.4) + 1 / (1 + d * d * 0.4)) / 4;
  }
  const [s0, s1, s2, s3] = SPREADS;
  // Along and doubled at once (each quarter stands a square past its corner: a fourth of the way between two), then the same down.
  for (let y = 0; y < QY; y += 1) {
    const r = y * QX;
    const m = QX - 1;
    for (let x = 0; x < QX; x += 1) line[x] = quarters[r + x] * s0 + (quarters[r + ((x - 1) & m)] + quarters[r + ((x + 1) & m)]) * s1 + (quarters[r + ((x - 2) & m)] + quarters[r + ((x + 2) & m)]) * s2 + (quarters[r + ((x - 3) & m)] + quarters[r + ((x + 3) & m)]) * s3;
    for (let x = 0; x < QX; x += 1) {
      const [a, b, c] = [line[(x - 1) & m], line[x], line[(x + 1) & m]];
      acrossed[y * HW + 2 * x] = a * FOURTH[1] + b * FOURTH[0] + c * FOURTH[2] + line[(x - 2) & m] * FOURTH[3];
      acrossed[y * HW + 2 * x + 1] = a * FOURTH[2] + b * FOURTH[0] + c * FOURTH[1] + line[(x + 2) & m] * FOURTH[3];
    }
  }
  const row = (y: number): number => (y & (QY - 1)) * HW;
  for (let y = 0; y < QY; y += 1) for (let x = 0; x < HW; x += 1) line2[y * HW + x] = acrossed[row(y) + x] * s0 + (acrossed[row(y - 1) + x] + acrossed[row(y + 1) + x]) * s1 + (acrossed[row(y - 2) + x] + acrossed[row(y + 2) + x]) * s2 + (acrossed[row(y - 3) + x] + acrossed[row(y + 3) + x]) * s3;
  for (let y = 0; y < QY; y += 1) for (let x = 0; x < HW; x += 1) {
    const [a, b, c] = [line2[row(y - 1) + x], line2[row(y) + x], line2[row(y + 1) + x]];
    halfRe[2 * y * HW + x] = a * FOURTH[1] + b * FOURTH[0] + c * FOURTH[2] + line2[row(y - 2) + x] * FOURTH[3];
    halfRe[(2 * y + 1) * HW + x] = a * FOURTH[2] + b * FOURTH[0] + c * FOURTH[1] + line2[row(y + 2) + x] * FOURTH[3];
  }
  doubled(halfRe, 1, faces);
}
const line = new Float64Array(QX);
const line2 = new Float64Array(HW * QY);
/** A curve through four, a fourth of the way from the second to the third: the second's share, the third's, the first's, the last's. */
const FOURTH = [0.8671875, 0.2265625, -0.0703125, -0.0234375];

const FOGS = 20;
const LIPS = 10;
const GLOWS = 24;
const fogs = new Int32Array(FOGS * LIPS);
const glows = new Int32Array(GLOWS);
const wall = new Int32Array(FOGS);
const rows = Array.from({ length: 8 }, () => new Float32Array(0));
let under = new Int32Array(0);

/** Light drawn out by space, `v` from 1 (as it was let go) to 0 (past what an eye can see): pale gold, gold, orange, deep red, nothing. */
function reddened(v: number, palette: Palette, ground: number): number {
  const d = (name: Parameters<typeof dye>[1]): number => dye(palette, name);
  const stops = [ground, mix(ground, mix(d('deep-red'), d('tangerine'), 0.2), 0.42), mix(d('deep-red'), d('tangerine'), 0.32), mix(d('light-red'), d('tangerine'), 0.75), mix(d('tangerine'), d('daffodil'), 0.6), mix(d('daffodil'), d('vellum'), 0.6)];
  const at = clamp01(v) * (stops.length - 1);
  const n = Math.min(stops.length - 2, Math.floor(at));
  return mix(stops[n], stops[n + 1], at - n);
}

/** Every cell of it: `tones`, how thick the soup is in each square; `hot`, `cool`: its inks. What it leaves at 0 is as empty as on any day. */
export function drawClearing(pixels: Uint32Array, w: number, h: number, view: SoupView, c: Clearing, tones: Float32Array, f: number, span: readonly [number, number], hot: number, cool: number, palette: Palette, ground: number): void {
  const inside = 'eye' in view;
  const all = along(f, span);
  // (From inside the near fog is gone by the middle of it: what goes on is the wall behind.)
  const went = inside ? Math.min(1, all * 1.6) : all;
  work(c, went);
  const pale = mix(dye(palette, 'daffodil'), dye(palette, 'vellum'), 0.62);
  // (The last of the fog is a red skin.)
  const skin = reddened(0.36, palette, ground);
  const reds = ease(clamp01((went - 0.66) / 0.3));
  for (let k = 0; k < FOGS; k += 1) for (let l = 0; l < LIPS; l += 1) fogs[k * LIPS + l] = seenAs(mix(mix(mix(cool, hot, k / (FOGS - 1)), pale, (l / (LIPS - 1)) * 0.92), skin, reds), palette, ground);
  // (Wall to wall the later light is the redder: space has stretched for all of it.)
  for (let k = 0; k < GLOWS; k += 1) glows[k] = seenAs(reddened((k / (GLOWS - 1)) * (1 - 0.3 * went), palette, ground), palette, ground);
  if (rows[0].length !== w) for (let k = 0; k < rows.length; k += 1) rows[k] = new Float32Array(w);
  if ('eye' in view) drawInside(wholes(pixels), w, h, view, c, tones, all, palette, ground);
  else drawOutside(wholes(pixels), w, h, view, c, tones, all, reds, ground);
}

/** From inside: the near fog, and behind it the wall, its light redder as it runs, its lumps the finer the farther off it is (two sizes of them, one giving way to the other). */
function drawInside(pixels: Int32Array, w: number, h: number, view: RoundView, c: Clearing, tones: Float32Array, all: number, palette: Palette, ground: number): void {
  const [edges, thicks, faces, bulk, walls, finer] = rows;
  const far = 1.5 + 2.4 * ease(clamp01(all / 0.9));
  const size = Math.floor(far * 2) / 2;
  const next = far * 2 - Math.floor(far * 2);
  const run = 1 - clamp01((all - 0.12) / 0.86) ** 1.3;
  for (let k = 0; k < FOGS; k += 1) wall[k] = seenAs(reddened((0.63 + (0.29 * k) / (FOGS - 1)) * run, palette, ground), palette, ground);
  const walled = run > 0.02;
  aimRound(SHARP, view, w, h);
  readRound(SHARP, 0, c.edge);
  readRound(SHARP, 1, tones);
  readRound(SHARP, 2, c.thick);
  aimRound(SOFT, view, w, h);
  readRound(SOFT, 0, c.faces);
  let two = false;
  if (walled) {
    aimRound(WALL, { ...view, turns: size }, w, h);
    readRound(WALL, 0, tones);
    aimRound(WALL2, { ...view, turns: size + 0.5 }, w, h);
    readRound(WALL2, 0, tones);
    two = !alike(WALL, WALL2);
    if (!two) meld(WALL, WALL2, next);
  }
  // (What it has run past comes into sight as its light goes.)
  const behind = Math.min(256, Math.round(run * 1.6 * 256));
  const empty = ground | 0;
  for (let y = 0; y < h; y += 1) {
    if (view.rough !== true || (y & 1) === 0) {
      rowRound(SHARP, 0, y, edges);
      rowRound(SHARP, 1, y, thicks);
      rowRound(SHARP, 2, y, bulk);
      rowRound(SOFT, 0, y, faces);
      if (walled) rowRound(WALL, 0, y, walls);
      if (two) {
        rowRound(WALL2, 0, y, finer);
        for (let x = 0; x < w; x += 1) walls[x] += (finer[x] - walls[x]) * next;
      }
    }
    const by = (y & 3) << 2;
    for (let x = 0; x < w; x += 1) {
      const dots = BAYER[by | (x & 3)];
      const e = edges[x];
      const i = y * w + x;
      const tone = toneOf(thicks[x], dots);
      if (e < -7.6) {
        // (Whole fog, far from any edge: its own ink.)
        pixels[i] = fogs[tone];
        continue;
      }
      // (Smooth from knot to knot, it can go a hair past what it was made of.)
      const thin = clamp01(1 - bulk[x]);
      const part = partOf(e, thin, dots);
      const fog = part < 1 ? tone + lipOf(e, thin, faces[x], dots) : 0;
      if (part <= 0) {
        pixels[i] = fogs[fog];
        continue;
      }
      let ink = pixels[i];
      if (walled) {
        const lump = wall[Math.max(0, Math.min(FOGS - 1, (walls[x] * (FOGS - 1) + dots) | 0))];
        ink = ink === 0 || behind === 256 ? lump : blend(ink, lump, behind);
      }
      pixels[i] = part < 1 ? blend(fogs[fog], ink === 0 ? empty : ink, (part * 256 + 0.5) | 0) : ink;
    }
  }
}

/** By how thin the fog is, in so many steps: how much of it goes a square past the edge, and how near an edge its lip begins. */
const THINS = 48;
const SOFTS = Float64Array.from({ length: THINS + 1 }, (_, k) => 1 / (1.5 + (5 * k) / THINS));
const REACHES = Float64Array.from({ length: THINS + 1 }, (_, k) => 1 / (1.6 + (6 * k) / THINS));
/** How much warm light there is in the clear, by how thin and by how far past the edge (-8 to 12 squares, an eighth each): once a picture, not once a cell. */
const FROM = 8;
const EIGHTHS = (12 + FROM) * 8 + 1;
const warmth = new Float32Array((THINS + 1) * EIGHTHS);
/** Where the inks of so thick a fog begin. */
function toneOf(thick: number, dots: number): number {
  const n = (thick * (FOGS - 1) + dots) | 0;
  return (n < 0 ? 0 : n > FOGS - 1 ? FOGS - 1 : n) * LIPS;
}
/** How much of the fog has gone at a cell `e` past the edge. Where it is `thin` it goes out softly, over a wide edge. */
function partOf(e: number, thin: number, dots: number): number {
  const clear = e * SOFTS[(thin * THINS + 0.5) | 0] + 0.5;
  return clear <= 0 ? 0 : clear >= 1 ? 1 : clear + (dots - 0.5) * 0.5 * Math.min(1, 4 * Math.min(clear, 1 - clear));
}
/** Which step of its lip's light it has there. */
function lipOf(e: number, thin: number, faces: number, dots: number): number {
  const near = e < 0 ? 1 + e * REACHES[(thin * THINS + 0.5) | 0] : 1;
  if (near <= 0) return 0;
  const lit = 0.08 + 2.2 * faces;
  const n = (near * near * (0.1 + 0.9 * thin) * (lit < 0 ? 0 : lit > 1 ? 1 : lit) * (LIPS - 1) + dots) | 0;
  return n > LIPS - 1 ? LIPS - 1 : n;
}

/** On the map: the fog, the warm light in what is clear, today's web coming out of the dark, and the dots of light. */
function drawOutside(pixels: Int32Array, w: number, h: number, view: FlatView, c: Clearing, tones: Float32Array, all: number, reds: number, ground: number): void {
  const [edges, thicks, rings, faces, bulk, slopes, falls] = rows;
  const web = webAt(all);
  const warm = 0.92 * (1 - clamp01((all - 0.06) / 0.78)) ** 1.15;
  // What is under it, today's web, stands closer together too, and its gas a little off its threads.
  const near = stretchAt(all);
  const off = SINKS * (1 - ease(all)) * cellsOf(view);
  const moved = all < 1 && web > 0;
  const sinks = moved && off > 0.4;
  const [skinned, ringed, goes] = [1 - reds * 0.6, 0.02 * (1 - ease(all)), (1 - ease(clamp01((all - 0.86) / 0.14))) * (GLOWS - 1)];
  for (let k = 0, n = 0; k <= THINS; k += 1) for (let m = 0; m < EIGHTHS; m += 1, n += 1) {
    const thin = k / THINS;
    const e = m / 8 - FROM;
    warmth[n] = Math.max(((0.45 * thin + 0.12) / (1 + e * e * 0.12)) * skinned, warm * (0.7 + 0.3 * thin) * clamp01(0.8 + e / 30)) * goes;
  }
  if (moved) {
    if (under.length !== pixels.length) under = new Int32Array(pixels.length);
    under.set(pixels);
  }
  const below = moved ? under : pixels;
  // (All of it closer together: `seenBy`.)
  const seenBy: FlatView = { ...view, s: view.s * near };
  const [wide, tall] = [Math.round(view.s), Math.round(view.s / 2)];
  const [endX, endY, apart, goesX] = [Math.min(w, wide), Math.min(h, tall), 1 / near, w / 2 + (0.5 - w / 2) / near];
  look(0);
  aim(seenBy, w, h);
  const ringing = ringed * goes;
  const empty = ground | 0;
  for (let y = 0; y < h; y += 1) {
    if (view.rough !== true || (y & 1) === 0) {
      aimRow(seenBy, y);
      rowOf(c.edge, edges);
      rowOf(tones, thicks);
      rowOf(c.thick, bulk);
      // (These two change so slowly that two cells share one, both ways.)
      if ((y & 1) === 0) {
        rowOf(c.rings, rings, 2);
        rowOf(c.faces, faces, 2);
      }
      if (sinks) slopesOf(c.thick, slopes, falls);
    }
    const by = (y & 3) << 2;
    const goesY = h / 2 + (y + 0.5 - h / 2) / near;
    for (let x = 0; x < w; x += 1) {
      const dots = BAYER[by | (x & 3)];
      const e = edges[x];
      const i = y * w + x;
      if (e < -7.6) {
        pixels[i] = fogs[toneOf(thicks[x], dots)];
        continue;
      }
      const thin = 1 - bulk[x];
      const part = partOf(e, thin, dots);
      const fog = part < 1 ? fogs[toneOf(thicks[x], dots) + lipOf(e, thin, faces[x & ~1], dots)] : 0;
      if (part <= 0) {
        pixels[i] = fog;
        continue;
      }
      // Clear: the warm light on its way through it, longest in the great holes, the last of the skin, and the web coming out of the dark.
      const ring = rings[x & ~1];
      const lit = (warmth[((thin * THINS + 0.5) | 0) * EIGHTHS + (((e + FROM) * 8 + 0.5) | 0)] + (ring > 0 ? ring * ringing : 0) + dots * 0.999) | 0;
      const g = lit > GLOWS - 1 ? GLOWS - 1 : lit;
      let ink = 0;
      if (web > 0) {
        let from = i;
        if (moved) {
          // (Far enough off nought that a whole number is only cut short.)
          let ix = ((goesX + x * apart + (sinks ? slopes[x & ~1] * off : 0) + 65536) | 0) - 65536;
          let iy = ((goesY + (sinks ? falls[x & ~1] * off : 0) + 65536) | 0) - 65536;
          // (Past the edge of the map it goes round. Past the edge of a nearer view what there is was never drawn: as much of what is just inside it stands in, so that no empty frame closes in on the picture.)
          if (ix < 0 || ix >= endX) ix = wide <= w ? ((ix % wide) + wide) % wide : ix < 0 ? -1 - ix : ix >= w ? 2 * w - 1 - ix : ix;
          if (iy < 0 || iy >= endY) iy = tall <= h ? ((iy % tall) + tall) % tall : iy < 0 ? -1 - iy : iy >= h ? 2 * h - 1 - iy : iy;
          from = ix < 0 || iy < 0 || ix >= w || iy >= h ? -1 : iy * w + ix;
        }
        if (from >= 0) ink = below[from];
      }
      if (ink !== 0) {
        const seen = e >= 3 ? web : e <= 0 ? 0 : (web * e) / 3;
        ink = g > 0 ? blend(glows[g], ink, (seen * 128 + 0.5) | 0) : blend(empty, ink, (seen * 256 + 0.5) | 0);
      } else if (g > 0) ink = glows[g];
      pixels[i] = part < 1 ? blend(fog, ink === 0 ? empty : ink, (part * 256 + 0.5) | 0) : ink;
    }
  }
  flights(pixels, w, h, seenBy, c, all);
}

/** Dots of light, each setting out as its place clears and going on straight, seen where it is clear; redder the longer it has flown, its streak a little longer, until it is past seeing. */
function flights(pixels: Int32Array, w: number, h: number, view: FlatView, c: Clearing, went: number): void {
  const { x, y, left, dx, dy, till } = c.motes;
  const { edge } = c;
  // (Each a streak of cells one beside the next, however near it is seen.)
  const step = 1.1 / cellsOf(view);
  const [across, down] = [view.s / SW, view.s / 2 / SH];
  // (The last thin out: each has its own moment by which it is gone.)
  const last = clamp01((went - 0.72) / 0.26);
  for (let k = 0; k < x.length; k += 1) {
    const since = went - left[k];
    if (since <= 0 || till[k] < last) continue;
    const loud = 1 - since * 1.7;
    if (loud <= 0.04) continue;
    const far = since * CLEARING.flies;
    const light = Math.min(1, 0.12 + loud) * (GLOWS - 1);
    const long = 3 + Math.floor(5 * (1 - loud));
    for (let tail = 0; tail < long; tail += 1) {
      const gone = far - tail * step;
      if (gone < 0) break;
      const gx = x[k] + dx[k] * gone;
      const gy = y[k] + dy[k] * gone;
      if (edge[(Math.floor(gy) & (SH - 1)) * SW + (Math.floor(gx) & (SW - 1))] < 1) continue;
      const px = Math.floor(wrap(gx - view.cx * SW, SW) * across + w / 2);
      const py = Math.floor(wrap(gy - view.cy * 2 * SH, SH) * down + h / 2);
      if (px >= 0 && px < w && py >= 0 && py < h) pixels[py * w + px] = glows[Math.max(1, Math.floor(light * (1 - (0.55 * tail) / long)))];
    }
  }
}
