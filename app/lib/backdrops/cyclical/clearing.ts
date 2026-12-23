import { dye, mix, type Palette } from '../engine';
import { ease } from './cycle';
import { fft2 } from './fft';
import { aim, aimRow, along, BAYER, cellOf, cellsOf, clamp01, dealt, doubled, HALF, halfIm, halfRe, HH, HW, look, patches, quarter, quarterK2, rowOf, seenAs, SH, SIZE, slopesOf, SW, TAU, type FlatView, type SoupView } from './soup-grid';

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
  /** The dots of light: where and when each sets out, and which way. */
  motes: { x: Float32Array; y: Float32Array; at: Float32Array; left: Float32Array; way: Float32Array };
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
  const motes = { x: new Float32Array(many), y: new Float32Array(many), at: new Float32Array(many), left: new Float32Array(many), way: new Float32Array(many) };
  for (let k = 0; k < many; k += 1) {
    motes.x[k] = dealt(k, n, 21) * SW;
    motes.y[k] = dealt(k, n, 22) * SH;
    motes.at[k] = when[Math.floor(motes.y[k]) * SW + Math.floor(motes.x[k])];
    motes.left[k] = wentAt(motes.at[k]);
    motes.way[k] = dealt(k, n, 23) * TAU;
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
  halfRe.fill(0);
  halfIm.fill(0);
  for (let y = 0; y < SH; y += 2) for (let x = 0; x < SW; x += 2) {
    const e = edge[y * SW + x];
    halfRe[(y >> 1) * HW + (x >> 1)] = 1 / (1 + e * e * 0.4);
  }
  fft2(halfRe, halfIm, HW, HH);
  for (let i = 0; i < HALF; i += 1) {
    const keep = Math.exp(-quarterK2[quarter[i]] * 9);
    halfRe[i] *= keep;
    halfIm[i] *= keep;
  }
  fft2(halfRe, halfIm, HW, HH, true);
  doubled(halfRe, 1, c.faces);
}

const FOGS = 20;
const LIPS = 10;
const GLOWS = 24;
const fogs = new Uint32Array(FOGS * LIPS);
const glows = new Uint32Array(GLOWS);
const wall = new Uint32Array(FOGS);
const rows = Array.from({ length: 8 }, () => new Float32Array(0));
let under = new Uint32Array(0);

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
  const web = webAt(all);
  const warm = 0.92 * (1 - clamp01((went - 0.06) / 0.78)) ** 1.15;
  for (let x = 0; rows[0].length !== w && x < rows.length; x += 1) rows[rows.length - 1 - x] = new Float32Array(w);
  const [edges, thicks, rings, faces, bulk, slopes, falls, walls] = rows;
  // What is under it, today's web, stands closer together too, and its gas a little off its threads.
  const near = inside ? 1 : stretchAt(all);
  const off = inside ? 0 : SINKS * (1 - ease(all)) * cellsOf(view);
  const moved = !inside && all < 1;
  if (moved) under = under.length === pixels.length ? under : new Uint32Array(pixels.length);
  if (moved) under.set(pixels);
  const below = moved ? under : pixels;
  // (All of it closer together: `seenBy`.)
  const seenBy: SoupView = 'eye' in view ? view : { ...view, s: view.s * near };
  const [wide, tall] = inside ? [w, h] : [Math.round((view as FlatView).s), Math.round((view as FlatView).s / 2)];
  // From inside: the wall, its light redder as it runs, its lumps the finer the farther off it is (two sizes of them, one giving way to the other).
  const far = 1.5 + 2.4 * ease(clamp01(all / 0.9));
  const size = Math.floor(far * 2) / 2;
  const next = far * 2 - Math.floor(far * 2);
  const [one, two] = [{ ...view, turns: size }, { ...view, turns: size + 0.5 }];
  const run = 1 - clamp01((all - 0.12) / 0.86) ** 1.3;
  if (inside) for (let k = 0; k < FOGS; k += 1) wall[k] = seenAs(reddened((0.63 + (0.29 * k) / (FOGS - 1)) * run, palette, ground), palette, ground);
  look(0);
  aim(seenBy, w, h);
  const [skinned, ringed, goes] = [1 - reds * 0.6, 0.02 * (1 - ease(all)), (1 - ease(clamp01((all - 0.86) / 0.14))) * (GLOWS - 1)];
  for (let y = 0; y < h; y += 1) {
    if (view.rough !== true || (y & 1) === 0) {
      if (inside) {
        aimRow(one, y);
        rowOf(tones, walls);
        aimRow(two, y);
        rowOf(tones, falls);
        for (let x = 0; x < w; x += 1) walls[x] += (falls[x] - walls[x]) * next;
      }
      aimRow(seenBy, y);
      rowOf(c.edge, edges);
      rowOf(tones, thicks);
      rowOf(c.rings, rings);
      rowOf(c.faces, faces);
      rowOf(c.thick, bulk);
      if (moved && off > 0.4) slopesOf(c.thick, slopes, falls);
    }
    const by = (y & 3) << 2;
    for (let x = 0; x < w; x += 1) {
      const dots = BAYER[by | (x & 3)];
      const e = edges[x];
      const i = y * w + x;
      if (e < -7.6) {
        // (Whole fog, far from any edge: its own ink.)
        const tone = thicks[x] * (FOGS - 1) + dots;
        pixels[i] = fogs[(tone < 0 ? 0 : tone >= FOGS ? FOGS - 1 : tone | 0) * LIPS];
        continue;
      }
      // How thin the fog is here: thin fog goes out softly, over a wide edge. `clear`: how much of it has gone.
      const thin = 1 - bulk[x];
      const soft = 1.5 + 5 * thin;
      const clear = e / soft + 0.5;
      const part = clear <= 0 ? 0 : clear >= 1 ? 1 : clear + (dots - 0.5) * 0.5 * Math.min(1, 4 * Math.min(clear, 1 - clear));
      let fog = 0; // (Which ink, not the ink: one held in a number of its own on its way costs more than the rest of its cell.)
      if (part < 1) {
        const reach = 1.6 + 6 * thin;
        const near = e > -reach ? (e < 0 ? (1 + e / reach) ** 2 : 1) : 0;
        const lip = near * (0.1 + 0.9 * thin) * clamp01(0.3 + 2.2 * (faces[x] - 0.1));
        fog = Math.max(0, Math.min(FOGS - 1, (thicks[x] * (FOGS - 1) + dots) | 0)) * LIPS + Math.min(LIPS - 1, (lip * (LIPS - 1) + dots) | 0);
        if (part <= 0) {
          pixels[i] = fogs[fog];
          continue;
        }
      }
      if (inside) {
        // Behind the near fog, the wall; and what it has run past comes into sight as its light goes.
        const at = Math.max(0, Math.min(FOGS - 1, (walls[x] * (FOGS - 1) + dots) | 0));
        if (run > 0.02) pixels[i] = pixels[i] === 0 ? wall[at] : mix(pixels[i], wall[at], Math.min(1, run * 1.6));
        if (part < 1) pixels[i] = mix(fogs[fog], pixels[i] || ground, part);
        continue;
      }
      // Clear: the warm light on its way through it, longest in the great holes, the last of the skin, and the web coming out of the dark.
      const skins = (0.45 * thin + 0.12) / (1 + e * e * 0.12);
      const glow = Math.max(skins * skinned, warm * (0.7 + 0.3 * thin) * clamp01(0.8 + e / 30)) + ringed * Math.max(0, rings[x]);
      const g = Math.min(GLOWS - 1, (glow * goes + dots * 0.999) | 0);
      let from = i;
      if (moved && web > 0) {
        let ix = Math.floor(w / 2 + (x + 0.5 - w / 2) / near + (off > 0.4 ? slopes[x] * off : 0));
        let iy = Math.floor(h / 2 + (y + 0.5 - h / 2) / near + (off > 0.4 ? falls[x] * off : 0));
        // (Past the edge of the map it goes round. Past the edge of a nearer view what there is was never drawn: as much of what is just inside it stands in, so that no empty frame closes in on the picture.)
        if (wide <= w) ix = ((ix % wide) + wide) % wide;
        else ix = ix < 0 ? -1 - ix : ix >= w ? 2 * w - 1 - ix : ix;
        if (tall <= h) iy = ((iy % tall) + tall) % tall;
        else iy = iy < 0 ? -1 - iy : iy >= h ? 2 * h - 1 - iy : iy;
        from = ix < 0 || iy < 0 || ix >= w || iy >= h ? -1 : iy * w + ix;
      }
      const seen = web * clamp01(e / 3);
      if (from >= 0 && web > 0 && below[from] !== 0) pixels[i] = g > 0 ? mix(glows[g], below[from], seen * 0.5) : mix(ground, below[from], seen);
      else pixels[i] = g > 0 ? glows[g] : 0;
      if (part < 1) pixels[i] = mix(fogs[fog], pixels[i] || ground, part);
    }
  }
  if (!inside) flights(pixels, seenBy, c, went);
}

/** Dots of light, each setting out as its place clears and going on straight, seen where it is clear; redder the longer it has flown, its streak a little longer, until it is past seeing. */
function flights(pixels: Uint32Array, view: SoupView, c: Clearing, went: number): void {
  const { x, y, left, way } = c.motes;
  // (Each a streak of cells one beside the next, however near it is seen.)
  const step = 1.1 / cellsOf(view);
  // (The last thin out: each has its own moment by which it is gone.)
  const last = clamp01((went - 0.72) / 0.26);
  for (let k = 0; k < x.length; k += 1) {
    const since = went - left[k];
    if (since <= 0 || (k * 0.6180339887) % 1 < last) continue;
    const far = since * CLEARING.flies;
    const loud = 1 - since * 1.7;
    if (loud <= 0.04) continue;
    const [dx, dy] = [Math.cos(way[k]), Math.sin(way[k])];
    const long = 3 + Math.floor(5 * (1 - loud));
    for (let tail = 0; tail < long; tail += 1) {
      if (tail * step > far) break;
      const [gx, gy] = [x[k] + dx * (far - tail * step), y[k] + dy * (far - tail * step)];
      if (c.edge[(Math.floor(gy) & (SH - 1)) * SW + (Math.floor(gx) & (SW - 1))] < 1) continue;
      const cell = cellOf(view, gx, gy);
      if (cell < 0) continue;
      pixels[cell] = glows[Math.max(1, Math.floor(Math.min(1, 0.12 + loud) * (1 - (0.55 * tail) / long) * (GLOWS - 1)))];
    }
  }
}
