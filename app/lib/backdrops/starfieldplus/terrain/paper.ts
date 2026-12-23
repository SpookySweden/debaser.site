/**
 * PAPER LAND (Luke, 2026-12-23: "for the terrain, paper is in a great direction, since its readable and from afar it even feels map like, its
 * just missing something so can you expand on it, and implement the best ideas"; docs/lanes/paper-land/): the ground as stacked cut sheets. The
 * land's own heights are cut in level sheets with sheer edges: one tone on a sheet, its cut edge pale toward the sun and dark away from it.
 *
 * A finish beside the readable one (read.ts), over the same samples, clouds, haze and night: globe.ts takes the samples as it does, then this file
 * works out every cell's height from the tiles (`paperHeights`) and paints the sheets (`paperBlock`) where the readable ground would be painted.
 *
 * - AN EDGE LIES WHERE THE WORLD HAS IT: a cell's height is read off the tile under it, never off the picture's samples, and the edge is found from
 *   that height and its neighbours', so it stays put on the ground as the view is dragged.
 * - THE STEP between sheets goes by how high the camera is (`stepAt`), the same over the whole picture, so no ring of a finer step can lie on the land.
 *   It halves as you come down: every old edge stays exactly where it is, and halfway up each sheet a new one is cut. The cut opens where the old edges
 *   run closest together, on the steep ground, and grows from there along the level line out onto the flats (`openAt`); going up it closes the same way.
 *   So an edge never moves on the ground: it only gets longer or shorter.
 */
import { mix, shade } from '../../engine';
import { BIOMES, isSea } from './biome';
import { DISSOLVE, FA, MOST_LEVEL, TILE, faceOf, finest, type Tile, type WorldTiles } from './tiles';
import { TONES } from './palette';
import { sample, type World } from './planet';
import { castAt, castSome, CAST_MS, fallOf, shadeBy } from './paper-shadow';

/** The one switch. Off, the ground is the readable one, to the bit. (A drawing switch only: no world and no tile differs by it.) */
export const PAPER = { on: false };

const STEPS = TILE - 1;
/** The step between two sheets (heights) from one radius up, and how slowly it falls with the camera's height. */
const STEP_AT_ONE = 0.12;
const STEP_FALLS = 0.28;
/** Every fifth edge is the heavy one. */
const HEAVY = 5;
/** An edge's width, a heavy one's, the coast's (cells). */
const WIDE = 1.35;
const WIDE_HEAVY = 2.4;

/** What one picture hands over: globe.ts's samples, its camera's numbers, and its own ways of finding a kind and laying haze, dusk and night. */
export type PaperView = {
  GW: number;
  GH: number;
  SN: number;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  width: number;
  height: number;
  /** The camera's height over the ground (radii), and how tall the relief is drawn (heights to radii). */
  high: number;
  world: World;
  kRelief: number;
  clock: number;
  Px: number;
  Py: number;
  Pz: number;
  pixels: Uint32Array;
  pal: Uint32Array;
  white: number;
  sA: Float32Array;
  sB: Float32Array;
  sTile: (Tile | null)[];
  sFine: Float32Array;
  sBiome: Uint8Array;
  sQx: Float32Array;
  sQy: Float32Array;
  sQz: Float32Array;
  sMu: Float32Array;
  sPart: Float32Array;
  /** The clouds over the samples (null: none), and the cover that hides the ground whole. */
  sCloud: Float32Array | null;
  solid: number;
  /** The kinds of a block's cells, eight a row (globe.ts `kindsOf`, into KINDS). */
  kindsOf: (s00: number) => void;
  KINDS: Uint8Array;
  hazeAt: (s00: number, mu: number, part: number) => number;
  veil: (from: number, sky: number, part: number) => number;
  /** The colour `c` of a cell of a kind with the sun this low: into night, life's lights and the warm band. */
  lowSun: (c: number, biome: number, tone: number, mu: number, s00: number, fu: number, fv: number) => number;
  /** The night's one colour of each kind of ground, where it has but one (null: starlight or lights are on it). */
  darkInks: Uint32Array | null;
  /** The sun's height under which `lowSun` is asked. */
  lowFrom: number;
};

/** Every cell's height, in steps of the finer sheets, and its kind of ground (255: none). */
let cH = new Float32Array(0);
let cB = new Uint8Array(0);
/** The blocks that are water all through (1), or land by day (2). */
let cWet = new Uint8Array(0);
/** The lowest and highest of a block's cells where it is one kind of land all through (NONE: it is not). */
let cLow = new Float32Array(0);
let cHigh = new Float32Array(0);
const NONE = -1e9;
/** Levels are kept this many up, so that none is under nought and its whole part is quick to take (a multiple of ten: even and odd, and every fifth, stay so). */
const LIFT = 4000;
/** How far the shadow stands over a sheet at its soft edge, and over water before it shows there (levels). */
const SOFT = 0.12;
const EDGE_WET = 0.35;
/** At each sample: how far the new edges are open there (0 to 1), and the way to the sun over the screen (levels a radian, by the change a cell). */
let sOpen = new Float32Array(0);
let sSunX = new Float32Array(0);
let sSunY = new Float32Array(0);
/** ...how high the shadow stands there (levels), and over a water's own level; and the blocks a shadow's edge may cross (1; 2, all of it in the shade). */
let sCast = new Float32Array(0);
let sOver = new Float32Array(0);
let cShade = new Uint8Array(0);

const reliefs = new WeakMap<World, number>();
/** How much a world's land rises and falls beside a middling one's (its lowest twentieth to its highest, by places of its own; once a world, a millisecond or so): a world of tall ranges has thicker sheets, not more. */
export function reliefOf(w: World): number {
  let r = reliefs.get(w);
  if (r === undefined) {
    const h: number[] = [];
    for (let n = 0; n < 400; n += 1) {
      const y = 1 - (2 * (n + 0.5)) / 400;
      const out = Math.sqrt(1 - y * y);
      const at = sample(w, Math.cos(n * 2.399963) * out, y, Math.sin(n * 2.399963) * out, 0.02, false);
      if (!w.hasSea || at > 0) h.push(at);
    }
    h.sort((p, q) => p - q);
    r = h.length < 20 ? 1 : Math.min(2.2, Math.max(0.6, (h[Math.floor(h.length * 0.95)] - h[Math.floor(h.length * 0.05)]) / 0.55));
    reliefs.set(w, r);
  }
  return r;
}

/** This picture's step: the finer of the two, and how far on its way in it is. */
const NOW = { step: 0.03, part: 0 };
/** The sheets' two steps for a camera this high: the finer one, and how much of it is in (0: only the coarser, twice as thick, is there). */
export function stepAt(high: number, relief = 1): { step: number; part: number } {
  const lv = -Math.log2(STEP_AT_ONE * relief) - STEP_FALLS * Math.log2(Math.max(1e-6, high));
  const whole = Math.floor(lv);
  return { step: 2 ** -(whole + 1), part: lv - whole };
}
/** How steep the middling ground is (heights a radian) seen from this high: where half of the new edges are open when half of the way is gone. */
const middling = (high: number): number => 3.2 * Math.max(0.02, Math.min(1, high)) ** -0.2;
/** How far a new edge is open on ground this steep, `part` of the way from one step to the next: the steepest first, the flattest last. None at 0, all at 1. */
export function openAt(rise: number, mid: number, part: number): number {
  const l = Math.log2(Math.max(1e-3, rise) / mid);
  const o = (l < -4 ? -4 : l > 4 ? 4 : l) + 5 * (2 * part - 1);
  return o <= 0 ? 0 : o >= 1 ? 1 : o;
}

const LAND_WATER = Uint8Array.from({ length: 256 }, (_, b) => (b < BIOMES * 2 && isSea(b % BIOMES) ? 1 : 0));
/** ...and of land (what a cell's slope is taken over). */
const LAND = Uint8Array.from({ length: 256 }, (_, b) => (b < BIOMES * 2 && !isSea(b % BIOMES) ? 1 : 0));
const holds = (t: Tile, a: number, b: number): boolean => a >= t.a0 && a <= t.a0 + t.side && b >= t.b0 && b <= t.b0 + t.side;

/** A tile's heights as its parent has them at the same places (kept with it): its own come in from these. */
function overOf(t: Tile): Float32Array {
  const p = t.parent as Tile;
  const out = new Float32Array(TILE * TILE);
  for (let j = 0; j < TILE; j += 1) {
    const v = ((t.j & 1) * STEPS + j) / 2;
    const j0 = v >= STEPS ? STEPS - 1 : v | 0;
    const y = v - j0;
    for (let i = 0; i < TILE; i += 1) {
      const u = ((t.i & 1) * STEPS + i) / 2;
      const i0 = u >= STEPS ? STEPS - 1 : u | 0;
      const x = u - i0;
      const k = j0 * TILE + i0;
      const H = p.height;
      out[j * TILE + i] = (H[k] * (1 - x) + H[k + 1] * x) * (1 - y) + (H[k + TILE] * (1 - x) + H[k + TILE + 1] * x) * y;
    }
  }
  t.over = out;
  return out;
}

/** A tile's height at its sample nearest a place. */
const heightNear = (t: Tile, a: number, b: number): number => t.height[Math.min(STEPS, Math.max(0, Math.round(((b - t.b0) / t.side) * STEPS))) * TILE + Math.min(STEPS, Math.max(0, Math.round(((a - t.a0) / t.side) * STEPS)))];
/** How steep a tile's ground is at each of its samples (heights a radian; kept with it), and between them. */
function risesOf(t: Tile): Float32Array {
  const out = new Float32Array(TILE * TILE);
  const S = t.slope;
  for (let k = 0; k < out.length; k += 1) out[k] = Math.sqrt(S[k * 3] * S[k * 3] + S[k * 3 + 1] * S[k * 3 + 1] + S[k * 3 + 2] * S[k * 3 + 2]);
  t.rise = out;
  return out;
}
function riseIn(t: Tile, a: number, b: number): number {
  const R = t.rise ?? risesOf(t);
  const u = Math.min(STEPS, Math.max(0, ((a - t.a0) / t.side) * STEPS));
  const v = Math.min(STEPS, Math.max(0, ((b - t.b0) / t.side) * STEPS));
  const i = u >= STEPS ? STEPS - 1 : u | 0;
  const j = v >= STEPS ? STEPS - 1 : v | 0;
  const x = u - i;
  const k = j * TILE + i;
  return (R[k] * (1 - x) + R[k + 1] * x) * (1 - v + j) + (R[k + TILE] * (1 - x) + R[k + TILE + 1] * x) * (v - j);
}
/** ...as much its own and as much its parent's as its heights are (`own`), so that nothing jumps from one level of the tiles to the next. */
function riseAt(t: Tile, a: number, b: number, own: number): number {
  if (t.parent === null) return riseIn(t, a, b);
  const mine = own <= 0 ? 0 : riseIn(t, a, b);
  return own >= 1 ? mine : riseIn(t.parent, a, b) * (1 - own) + mine * own;
}

/** The inks of this picture: per kind, by height (TINTS steps), a sheet, its lit edge, its dark edge. Mixed when first asked for. */
const TINTS = 64;
/** ...and each of those in the sun, at a shadow's soft edge and in the shade (by day: `dark` 1). */
const PARTS = 9;
const INK = new Int32Array(BIOMES * 2 * TINTS * PARTS);
const SHEET = 0;
const LIT = 1;
const DARK = 2;
function inkOf(v: PaperView, at: number): number {
  const part = at % 3;
  const shaded = ((at % PARTS) / 3) | 0;
  const tint = ((at / PARTS) | 0) % TINTS;
  const b = (at / PARTS / TINTS) | 0;
  const base = v.pal[b * TONES + 2];
  // (Higher is paler, as on a map: a tone of its own to a sheet, close to its neighbours'.)
  const sheet = mix(shade(base, 0.74 + 0.045 * 0.25 * tint), v.white, 0.004 * tint);
  let c = part === SHEET ? sheet : part === LIT ? mix(sheet, v.white, 0.5) : cool(shade(sheet, 0.66), 1);
  if (shaded > 0) c = cool(c, shaded === 1 ? 0.5 : 1);
  INK[at] = c;
  return c | 0;
}

/** Per kind, the first one with its ink (and as wet, or as dry): between those there is no edge to work out by day. */
const LIKE = new Uint8Array(256);
function likesOf(pal: Uint32Array): void {
  for (let b = 0; b < BIOMES * 2; b += 1) {
    LIKE[b] = b;
    for (let a = 0; a < b && LIKE[b] === b; a += 1) if (LIKE[a] === a && LAND[a] === LAND[b] && pal[a * TONES + 2] === pal[b * TONES + 2]) LIKE[b] = a;
  }
}

/** Where a block's cells lie on its tile, carried from cell to cell; how much of the tile's own detail is in (`e`, up to `most`); and the lowest and highest of them. */
const G = { u: 0, v: 0, ux: 0, vx: 0, uy: 0, vy: 0, uxy: 0, vxy: 0, e: 0, ex: 0, ey: 0, exy: 0, most: 1, to: 1, least: 0, highest: 0 };
/** A block's heights (levels) off one tile whose own detail is all in. */
function heightsIn(H: Float32Array, xs: number, xe: number, ys: number, ye: number, width: number): void {
  const out = cH;
  const to = G.to;
  let least = 1e9;
  let highest = NONE;
  for (let y = ys; y <= ye; y += 1) {
    const n = y - ys;
    let gu = G.u + G.uy * n;
    let gv = G.v + G.vy * n;
    const su = G.ux + G.uxy * n;
    const sv = G.vx + G.vxy * n;
    for (let c = y * width + xs, end = y * width + xe; c <= end; c += 1, gu += su, gv += sv) {
      const i = gu >= STEPS ? STEPS - 1 : gu <= 0 ? 0 : gu | 0;
      const j = gv >= STEPS ? STEPS - 1 : gv <= 0 ? 0 : gv | 0;
      const k = j * TILE + i;
      const u = gu - i;
      const top = H[k] + (H[k + 1] - H[k]) * u;
      const h = (top + (H[k + TILE] + (H[k + TILE + 1] - H[k + TILE]) * u - top) * (gv - j)) * to + LIFT;
      out[c] = h;
      if (h < least) least = h;
      if (h > highest) highest = h;
    }
  }
  G.least = least;
  G.highest = highest;
}
/** ...and off one whose own comes in over its parent's (`O`), evenly, by how far apart its samples stand on the screen here (globe.ts `own`). */
function heightsBetween(H: Float32Array, O: Float32Array, xs: number, xe: number, ys: number, ye: number, width: number): void {
  const out = cH;
  const to = G.to;
  const most = G.most;
  let least = 1e9;
  let highest = NONE;
  for (let y = ys; y <= ye; y += 1) {
    const n = y - ys;
    let gu = G.u + G.uy * n;
    let gv = G.v + G.vy * n;
    let e = G.e + G.ey * n;
    const su = G.ux + G.uxy * n;
    const sv = G.vx + G.vxy * n;
    const se = G.ex + G.exy * n;
    for (let c = y * width + xs, end = y * width + xe; c <= end; c += 1, gu += su, gv += sv, e += se) {
      const i = gu >= STEPS ? STEPS - 1 : gu <= 0 ? 0 : gu | 0;
      const j = gv >= STEPS ? STEPS - 1 : gv <= 0 ? 0 : gv | 0;
      const k = j * TILE + i;
      const u = gu - i;
      const own = e < 0 ? 0 : e > most ? most : e;
      const h00 = O[k] + (H[k] - O[k]) * own;
      const h10 = O[k + 1] + (H[k + 1] - O[k + 1]) * own;
      const h01 = O[k + TILE] + (H[k + TILE] - O[k + TILE]) * own;
      const h11 = O[k + TILE + 1] + (H[k + TILE + 1] - O[k + TILE + 1]) * own;
      const top = h00 + (h10 - h00) * u;
      const h = (top + (h01 + (h11 - h01) * u - top) * (gv - j)) * to + LIFT;
      out[c] = h;
      if (h < least) least = h;
      if (h > highest) highest = h;
    }
  }
  G.least = least;
  G.highest = highest;
}

/** What the sheets go by at each sample: how far the new edges are open, how high the shadow stands, the way to the sun. */
function samplesOf(v: PaperView, step: number, part: number): void {
  const { GW, GH, SN, sA, sB, sTile, sFine, sBiome, sQx, sQy, sQz, sMu } = v;
  const mid = middling(v.high);
  const per = 1 / SN;
  const open = sOpen;
  for (let gj = 0; gj < GH; gj += 1) {
    for (let gi = 0; gi < GW; gi += 1) {
      const s = gj * GW + gi;
      const t = sTile[s];
      if (sBiome[s] === 255 || t === null) {
        open[s] = 0;
        continue;
      }
      const own = t.parent === null ? 1 : Math.min(1, Math.max(0, Math.min((sFine[s] / (1 << t.level) - 1) * 2, (v.clock - t.born) / DISSOLVE)));
      sCast[s] = sMu[s] > 0 ? castAt(t, sA[s], sB[s], own, v.clock) / step : NONE;
      sOver[s] = sCast[s] === NONE || LAND_WATER[sBiome[s]] === 0 ? sCast[s] : sCast[s] - Math.max(0, heightNear(t, sA[s], sB[s])) / step;
      // (How far the edges are open, and the sun's way, at every other sample each way: both change slowly over the ground.)
      if (((gi | gj) & 1) === 1 && gi + 1 < GW && gj + 1 < GH) continue;
      open[s] = openAt(riseAt(t, sA[s], sB[s], own), mid, part);
      // The way to the sun along the ground, laid on the screen: what moves the ground's point by it (least squares over a cell right, a cell down).
      const r = gi + 1 < GW && sBiome[s + 1] !== 255 ? s + 1 : s;
      const l = gi > 0 && sBiome[s - 1] !== 255 ? s - 1 : s;
      const d = gj + 1 < GH && sBiome[s + GW] !== 255 ? s + GW : s;
      const u = gj > 0 && sBiome[s - GW] !== 255 ? s - GW : s;
      const kx = r === l ? 0 : per / (r === s || l === s ? 1 : 2);
      const ky = d === u ? 0 : per / (d === s || u === s ? 1 : 2);
      const ax = (sQx[r] - sQx[l]) * kx, ay = (sQy[r] - sQy[l]) * kx, az = (sQz[r] - sQz[l]) * kx;
      const bx = (sQx[d] - sQx[u]) * ky, by = (sQy[d] - sQy[u]) * ky, bz = (sQz[d] - sQz[u]) * ky;
      const mu = sMu[s];
      const tx = v.Px - mu * sQx[s], ty = v.Py - mu * sQy[s], tz = v.Pz - mu * sQz[s];
      const aa = ax * ax + ay * ay + az * az;
      const bb = bx * bx + by * by + bz * bz;
      const ab = ax * bx + ay * by + az * bz;
      const at = ax * tx + ay * ty + az * tz;
      const bt = bx * tx + by * ty + bz * tz;
      const det = aa * bb - ab * ab;
      const k = det > 1e-4 * aa * bb && det > 0 ? 1 / det : 0;
      sSunX[s] = (at * bb - bt * ab) * k;
      sSunY[s] = (bt * aa - at * ab) * k;
    }
  }
  // (The samples between: the middle of the ones either side, or of the four round them; at the land's edge, the one that is there.)
  for (let gj = 0; gj < GH - 1; gj += 1) {
    const down = gj & 1;
    for (let gi = 1 - down; gi < GW - 1; gi += 2 - down) {
      const s = gj * GW + gi;
      if (sBiome[s] === 255) continue;
      const across = gi & 1;
      const a = s - across - down * GW;
      const b = s + across + down * GW;
      const c = s + across - down * GW;
      const d = s - across + down * GW;
      let sum = 0;
      let n = 0;
      if (sBiome[a] !== 255) { sum += open[a]; n += 1; }
      if (sBiome[b] !== 255) { sum += open[b]; n += 1; }
      if (sBiome[c] !== 255) { sum += open[c]; n += 1; }
      if (sBiome[d] !== 255) { sum += open[d]; n += 1; }
      open[s] = n === 0 ? 0 : sum / n;
    }
  }
}

/** The first of a picture: every cell's height and kind, and what the sheets go by. */
export function paperHeights(v: PaperView): void {
  const { GW, GH, SN, x0, y0, x1, y1, width, height, sA, sB, sTile, sFine, sBiome, sMu, KINDS } = v;
  if (cH.length < width * height) {
    cH = new Float32Array(width * height);
    cB = new Uint8Array(width * height);
  }
  if (sOpen.length < GW * GH) {
    sOpen = new Float32Array(GW * GH);
    cWet = new Uint8Array(GW * GH);
    cLow = new Float32Array(GW * GH);
    cHigh = new Float32Array(GW * GH);
    sCast = new Float32Array(GW * GH);
    sOver = new Float32Array(GW * GH);
    cShade = new Uint8Array(GW * GH);
    sSunX = new Float32Array(GW * GH);
    sSunY = new Float32Array(GW * GH);
  }
  INK.fill(0);
  cB.fill(255, 0, width * height);
  cWet.fill(0, 0, GW * GH);
  cLow.fill(NONE, 0, GW * GH);
  cShade.fill(0, 0, GW * GH);
  likesOf(v.pal);
  const { step, part } = stepAt(v.high, reliefOf(v.world));
  NOW.step = step;
  NOW.part = part;
  samplesOf(v, step, part);
  const cloud = v.sCloud;
  const solid = v.solid;
  const per = 1 / SN;
  const toLevels = 1 / step;
  const H1 = cH;
  const B1 = cB;
  const N = STEPS;
  for (let bj = 0; bj < GH - 1; bj += 1) {
    const ys = y0 + bj * SN;
    const ye = Math.min(ys + SN - 1, y1);
    for (let bi = 0; bi < GW - 1; bi += 1) {
      const s00 = bj * GW + bi;
      const s10 = s00 + 1;
      const s01 = s00 + GW;
      const s11 = s01 + 1;
      const b00 = sBiome[s00];
      if (b00 === 255 || sBiome[s10] === 255 || sBiome[s01] === 255 || sBiome[s11] === 255) continue;
      const first = sTile[s00];
      const q = sTile[s10];
      const p = sTile[s01];
      const o = sTile[s11];
      if (first === null || q === null || p === null || o === null) continue;
      const xs = x0 + bi * SN;
      const xe = Math.min(xs + SN - 1, x1);
      // (Under whole cloud there is no ground to work out.)
      if (cloud !== null && cloud[s00] > solid && cloud[s10] > solid && cloud[s01] > solid && cloud[s11] > solid) continue;
      const low = sMu[s00] < v.lowFrom || sMu[s10] < v.lowFrom || sMu[s01] < v.lowFrom || sMu[s11] < v.lowFrom;
      const l00 = LIKE[b00];
      const one = low ? b00 === sBiome[s10] && b00 === sBiome[s01] && b00 === sBiome[s11] : l00 === LIKE[sBiome[s10]] && l00 === LIKE[sBiome[s01]] && l00 === LIKE[sBiome[s11]];
      if (one && LAND_WATER[b00] === 1) {
        // (Open water: no height to work out.)
        cWet[s00] = 1;
        // (Its shadows are read off its samples, over its own level: they fall on level water, so their edges are smooth.)
        if (sOver[s00] > EDGE_WET || sOver[s10] > EDGE_WET || sOver[s01] > EDGE_WET || sOver[s11] > EDGE_WET) cShade[s00] = Math.min(sOver[s00], sOver[s10], sOver[s01], sOver[s11]) > EDGE_WET + SOFT ? 2 : 1;
        for (let y = ys; y <= ye; y += 1) for (let i = y * width + xs; i <= y * width + xe; i += 1) cB[i] = b00;
        continue;
      }
      if (!one) v.kindsOf(s00);
      const folded = first.face !== q.face || first.face !== p.face || first.face !== o.face;
      const a00 = sA[s00], a10 = sA[s10], a01 = sA[s01], a11 = sA[s11];
      const f00 = sB[s00], f10 = sB[s10], f01 = sB[s01], f11 = sB[s11];
      const many = folded || (first !== q && !holds(first, a10, f10)) || (first !== p && !holds(first, a01, f01)) || (first !== o && !holds(first, a11, f11));
      const e00 = sFine[s00], e10 = sFine[s10], e01 = sFine[s01], e11 = sFine[s11];
      // (Where all of a tile's own detail is in, its parent's is not asked.)
      const whole = !many && (first.parent === null || (Math.min(e00, e10, e01, e11) * 2 >= 3 * (1 << first.level) && v.clock - first.born >= DISSOLVE));
      // (A shadow's edge can be in the block only where the shadow stands over its lowest sheet somewhere; how high that lies its cells say.)
      const casts = Math.max(sCast[s00], sCast[s10], sCast[s01], sCast[s11]);
      let least = 1e9;
      let highest = NONE;
      if (!many) {
        // (The common block, the lean way: one tile.)
        const scale = N / first.side;
        const fall = first.parent === null ? 0 : 2 / (1 << first.level);
        G.u = (a00 - first.a0) * scale;
        G.v = (f00 - first.b0) * scale;
        G.ux = (a10 - a00) * per * scale;
        G.vx = (f10 - f00) * per * scale;
        G.uy = (a01 - a00) * per * scale;
        G.vy = (f01 - f00) * per * scale;
        G.uxy = (a11 - a10 - a01 + a00) * per * per * scale;
        G.vxy = (f11 - f10 - f01 + f00) * per * per * scale;
        G.to = toLevels;
        if (whole) heightsIn(first.height, xs, xe, ys, ye, width);
        else {
          G.e = e00 * fall - 2;
          G.ex = (e10 - e00) * per * fall;
          G.ey = (e01 - e00) * per * fall;
          G.exy = (e11 - e10 - e01 + e00) * per * per * fall;
          G.most = Math.min(1, Math.max(0, (v.clock - first.born) / DISSOLVE));
          heightsBetween(first.height, first.over ?? overOf(first), xs, xe, ys, ye, width);
        }
        let water = 0;
        least = G.least;
        highest = G.highest;
        if (one) for (let y = ys; y <= ye; y += 1) for (let x = y * width + xs; x <= y * width + xe; x += 1) B1[x] = b00;
        else {
          for (let y = ys; y <= ye; y += 1) for (let x = xs; x <= xe; x += 1) {
            const kind = KINDS[((y - ys) << 3) | (x - xs)];
            water |= LAND_WATER[kind];
            B1[y * width + x] = kind;
          }
        }
        if (water === 0 && !low) cWet[s00] = 2;
        if (casts + LIFT > least) cShade[s00] = Math.min(sCast[s00], sCast[s10], sCast[s01], sCast[s11]) + LIFT > highest + 2.6 ? 2 : 1;
        if (one && !low) {
          cLow[s00] = least;
          cHigh[s00] = highest;
        }
        continue;
      }
      let water = 0;
      let t: Tile | null = null;
      let H = first.height;
      let O = H;
      let a0 = 0;
      let b0 = 0;
      let scale = 0;
      let from = 0;
      let most = 1;
      let quad = -1;
      let h0 = 0, h1 = 0, h2 = 0, h3 = 0;
      let g0 = 0, g1 = 0, g2 = 0, g3 = 0;
      for (let y = ys; y <= ye; y += 1) {
        const fv = (y - ys) * per;
        let a = a00 + (a01 - a00) * fv;
        const da = (a10 + (a11 - a10) * fv - a) * per;
        let b = f00 + (f01 - f00) * fv;
        const db = (f10 + (f11 - f10) * fv - b) * per;
        let e = e00 + (e01 - e00) * fv;
        const de = (e10 + (e11 - e10) * fv - e) * per;
        const row = y * width;
        const inRow = (y - ys) << 3;
        for (let x = xs; x <= xe; x += 1, a += da, b += db, e += de) {
          let its: Tile = first;
          let pa = a;
          let pb = b;
          if (many) {
            if (folded) {
              // (Over an edge between two of the cube's faces, whose places do not run on: the nearest sample's own.)
              const s = (x - xs) * per > 0.5 ? (fv > 0.5 ? s11 : s10) : fv > 0.5 ? s01 : s00;
              its = sTile[s] as Tile;
              pa = sA[s];
              pb = sB[s];
            } else if (!holds(first, a, b)) its = holds(q, a, b) ? q : holds(p, a, b) ? p : holds(o, a, b) ? o : first;
          }
          if (its !== t) {
            t = its;
            H = t.height;
            O = whole || t.parent === null ? H : (t.over ?? overOf(t));
            a0 = t.a0;
            b0 = t.b0;
            scale = N / t.side;
            from = t.parent === null ? 0 : 2 / (1 << t.level);
            most = Math.min(1, Math.max(0, (v.clock - t.born) / DISSOLVE));
            quad = -1;
          }
          let gu = (pa - a0) * scale;
          let gv = (pb - b0) * scale;
          gu = gu < 0 ? 0 : gu > N ? N : gu;
          gv = gv < 0 ? 0 : gv > N ? N : gv;
          const i = gu >= N ? N - 1 : gu | 0;
          const j = gv >= N ? N - 1 : gv | 0;
          const k = j * TILE + i;
          if (k !== quad) {
            quad = k;
            h0 = H[k];
            h1 = H[k + 1] - h0;
            h2 = H[k + TILE] - h0;
            h3 = H[k + TILE + 1] - h0 - h1 - h2;
            g0 = O[k];
            g1 = O[k + 1] - g0;
            g2 = O[k + TILE] - g0;
            g3 = O[k + TILE + 1] - g0 - g1 - g2;
          }
          const u = gu - i;
          const w = gv - j;
          // (Its own detail comes in over its parent's evenly, by how far apart its samples stand on the screen here: globe.ts `own`.)
          let h = h0 + h1 * u + (h2 + h3 * u) * w;
          if (!whole && from !== 0) {
            let own = e * from - 2;
            own = own < 0 ? 0 : own > 1 ? 1 : own;
            if (own > most) own = most;
            if (own < 1) {
              const under = g0 + g1 * u + (g2 + g3 * u) * w;
              h = under + (h - under) * own;
            }
          }
          h = h * toLevels + LIFT;
          H1[row + x] = h;
          if (h < least) least = h;
          if (h > highest) highest = h;
          const kind = one ? b00 : KINDS[inRow | (x - xs)];
          water |= LAND_WATER[kind];
          B1[row + x] = kind;
        }
      }
      if (water === 0 && !low) cWet[s00] = 2;
      if (casts + LIFT > least) {
        // (2: the shadow stands well over all of it.)
        cShade[s00] = Math.min(sCast[s00], sCast[s10], sCast[s01], sCast[s11]) + LIFT > highest + 2.6 ? 2 : 1;
      }
      if (one && !low) {
        cLow[s00] = least;
        cHigh[s00] = highest;
      }
    }
  }
}

const SEEN = new Set<Tile>();
/** How far past the picture's sides and foot its ground is asked for ahead of time (samples). */
const AHEAD = [5, 12];
/**
 * The ground about to come into view, asked for before it does: a tile asked for only once it was seen came in, over half a second, beside others
 * that were whole, and the edges broke along the line between them.
 */
export function paperAhead(v: PaperView, wt: WorldTiles, frame: number, bakeMs: number, now: () => number): void {
  const { GW, GH, sBiome, sQx, sQy, sQz, sFine } = v;
  // (And the shadows of what is in view, a few tiles' a picture. Each one's parent's too: its own come in over those.)
  SEEN.clear();
  let last: Tile | null = null;
  for (let s = 0; s < GW * GH; s += 1) {
    const t = v.sTile[s];
    if (t === last || t === null || sBiome[s] === 255) continue;
    last = t;
    SEEN.add(t);
    if (t.parent !== null) SEEN.add(t.parent);
  }
  if (bakeMs > 0) castSome(wt, [...SEEN], v.Px, v.Py, v.Pz, v.clock, CAST_MS, now);
  const ask = (s: number, inner: number, far: number): void => {
    if (sBiome[s] === 255 || sBiome[inner] === 255) return;
    const k = far / 2;
    const x = sQx[s] + (sQx[s] - sQx[inner]) * k;
    const y = sQy[s] + (sQy[s] - sQy[inner]) * k;
    const z = sQz[s] + (sQz[s] - sQz[inner]) * k;
    faceOf(x, y, z);
    const fine = sFine[s];
    finest(wt, FA[0], FA[1], FA[2], fine <= 1 ? 0 : Math.min(MOST_LEVEL, 31 - Math.clz32(fine)), frame);
  };
  if (GH < 6 || GW < 6) return;
  for (const far of AHEAD) {
    for (let gi = 0; gi < GW; gi += 2) ask((GH - 1) * GW + gi, (GH - 3) * GW + gi, far);
    for (let gj = 0; gj < GH; gj += 2) {
      ask(gj * GW, gj * GW + 2, far);
      ask(gj * GW + GW - 1, gj * GW + GW - 3, far);
    }
  }
}

/** A colour in the shade, `by` of the way: one clear cool tone, never black. */
function cool(c: number, by: number): number {
  const r = 256 - ((by * 118) | 0);
  const g = 256 - ((by * 100) | 0);
  const b = 256 - ((by * 62) | 0);
  return 0xff000000 | (((((c >>> 16) & 255) * b) >>> 8) << 16) | (((((c >>> 8) & 255) * g) >>> 8) << 8) | (((c & 255) * r) >>> 8);
}

/** A sheet's tint, by how high it lies (levels, LIFT up). */
function tintOf(lift: number, tints: number): number {
  const tint = ((lift - LIFT) * tints + 8) | 0;
  return tint < 0 ? 0 : tint >= TINTS ? TINTS - 1 : tint;
}
const THIN = WIDE * WIDE;
const THICK = WIDE_HEAVY * WIDE_HEAVY;
/** A block's inks once hazed and shaded, each worked out once: by its place in INK and the block's number (sixteen at a time; a block has a handful). */
const MEMO_AT = new Int32Array(16);
const MEMO = new Int32Array(16);
let block = 0;
const nextBlock = (): number => {
  block = (block + 1) & 0x7fff;
  if (block === 0) {
    MEMO_AT.fill(0);
    block = 1;
  }
  return block << 16;
};
/** A block's numbers for the lean loop (`landBlock`). */
const K = { c0: 0, cx: 0, cy: 0, cxy: 0, sunX: 0, sunY: 0, o0: 0, ox: 0, oy: 0, oxy: 0, tints: 0, part: 0, sky: 0, shade: 0, dark: 1, hazed: false };

/** Clear land by day, land all round it: every cell's sheet, edge and shade. */
function landBlock(v: PaperView, xs: number, xe: number, ys: number, ye: number, width: number, pixels: Uint32Array): void {
  const H = cH;
  const B = cB;
  const ink = INK;
  const { sunX, sunY, ox, oy, oxy, tints, part, sky, shade, dark, hazed } = K;
  const keys = MEMO_AT;
  const memo = MEMO;
  const mine = nextBlock();
  for (let y = ys; y <= ye; y += 1) {
    let i = y * width + xs;
    let o = K.o0 + oy * (y - ys);
    const od = ox + oxy * (y - ys);
    let stood = K.c0 + K.cy * (y - ys);
    const cd = K.cx + K.cxy * (y - ys);
    for (let x = xs; x <= xe; x += 1, i += 1, o += od, stood += cd) {
      const g = H[i];
      const gx = (H[i + 1] - H[i - 1]) * 0.5;
      const gy = (H[i + width] - H[i - width]) * 0.5;
      const level = g | 0;
      let up = g - level;
      let left = 1 - up;
      let cut = 1;
      let above = 1;
      let wide = level;
      let lift = level;
      let roof = level + 1;
      if ((level & 1) === 1) {
        lift = level - 1 + (o > 0 ? o : 0);
        if (o > 0) cut = o;
        else {
          up += 1;
          wide = level - 1;
        }
      } else if (o > 0) {
        above = o;
        roof = level + 2 - o;
      } else {
        left += 1;
        roof = level + 2;
      }
      const steep = gx * gx + gy * gy;
      // (How much of a sheet the next one up shades here, by how it rises toward the sun.)
      const shadow = gx * sunX + gy * sunY;
      let part3 = 0;
      let shaded = 0;
      const near = cut * cut * steep;
      if (up * up < THICK * near && (up * up < THIN * near || wide % HEAVY === 0)) part3 = shadow < 0 ? LIT : DARK;
      else if (left < (shadow > 0.8 ? 0.8 : shadow) * above) shaded = 2;
      if (shade !== 0 && shaded === 0) {
        if (shade === 2) shaded = 2;
        else {
          const stands = stood - roof;
          if (stands > 0) shaded = stands < SOFT ? 1 : 2;
        }
      }
      const at = (B[i] * TINTS + tintOf(lift, tints)) * PARTS + shaded * 3 + part3;
      const m = at & 15;
      const key = mine | at;
      let c = memo[m];
      if (keys[m] !== key) {
        // (Toward evening the shade is weaker: mixed as it is wanted.)
        const from = dark < 1 ? at - shaded * 3 : at;
        c = ink[from];
        if (c === 0) c = inkOf(v, from);
        if (dark < 1 && shaded !== 0) c = cool(c, shaded === 1 ? dark * 0.5 : dark);
        if (hazed) c = v.veil(c, sky, part) | 0;
        keys[m] = key;
        memo[m] = c;
      }
      pixels[i] = c;
    }
  }
}

/** How many of the cells right round a block are land (a cell off the picture is none). */
function landRound(xs: number, xe: number, ys: number, ye: number, width: number, height: number): number {
  const B = cB;
  const L = LAND;
  let n = 0;
  if (ys > 0) for (let i = (ys - 1) * width + xs, k = i + xe - xs; i <= k; i += 1) n += L[B[i]];
  if (ye + 1 < height) for (let i = (ye + 1) * width + xs, k = i + xe - xs; i <= k; i += 1) n += L[B[i]];
  if (xs > 0) for (let y = ys; y <= ye; y += 1) n += L[B[y * width + xs - 1]];
  if (xe + 1 < width) for (let y = ys; y <= ye; y += 1) n += L[B[y * width + xe + 1]];
  return n;
}
/** All of a block in one colour. */
function fill(pixels: Uint32Array, c: number, xs: number, xe: number, ys: number, ye: number, width: number): void {
  for (let y = ys; y <= ye; y += 1) for (let i = y * width + xs, k = i + xe - xs; i <= k; i += 1) pixels[i] = c;
}

/** A block with a coast in it or beside it, or the line into night over it, or some of its cells alone: every cell asks what lies round it. */
function mixedBlock(v: PaperView, xs: number, xe: number, ys: number, ye: number, s00: number, sunX: number, sunY: number, tints: number, part: number, sky: number, dark: number, lowSun: boolean, shade: number): void {
  const { GW, SN, x0, y0, width, height, sMu, pixels } = v;
  const H = cH;
  const B = cB;
  const s10 = s00 + 1;
  const s01 = s00 + GW;
  const s11 = s01 + 1;
  const m00 = sMu[s00], m10 = sMu[s10], m01 = sMu[s01], m11 = sMu[s11];
  const o00 = sOpen[s00], o10 = sOpen[s10], o01 = sOpen[s01], o11 = sOpen[s11];
  const wet = cWet[s00] === 1;
  const hazed = part >= 0.04;
  const per = 1 / SN;
  const bx = x0 + (s00 % GW) * SN;
  const by = y0 + ((s00 / GW) | 0) * SN;
  const mine = nextBlock();
  for (let y = ys; y <= ye; y += 1) {
    const fv = (y - by) * per;
    let i = y * width + xs;
    for (let x = xs; x <= xe; x += 1, i += 1) {
      const biome = B[i];
      if (biome === 255) continue;
      const g = H[i];
      const kw = x > 0 ? LAND[B[i - 1]] : 0;
      const ke = x + 1 < width ? LAND[B[i + 1]] : 0;
      const kn = i >= width ? LAND[B[i - width]] : 0;
      const ks = y + 1 < height ? LAND[B[i + width]] : 0;
      const fu = (x - bx) * per;
      let kind = SHEET;
      let shaded = 0;
      let tone = 1;
      let at: number;
      if (LAND_WATER[biome] === 1) {
        at = biome * TINTS * PARTS;
        // THE COAST: the heaviest line of all, drawn on the water's side of it.
        if (kw + ke + kn + ks > 0) kind = DARK;
        else if (shade !== 0) {
          const stands = (wet ? (sOver[s00] * (1 - fu) + sOver[s10] * fu) * (1 - fv) + (sOver[s01] * (1 - fu) + sOver[s11] * fu) * fv : LIFT + (sCast[s00] * (1 - fu) + sCast[s10] * fu) * (1 - fv) + (sCast[s01] * (1 - fu) + sCast[s11] * fu) * fv - (g > LIFT ? g : LIFT)) - EDGE_WET;
          if (stands > 0) shaded = stands < SOFT ? 1 : 2;
        }
        if (kind === DARK) tone = 0;
      } else {
        // (The same as `landBlock`'s, but that a slope is taken over land alone.)
        const gx = ke === 1 ? (kw === 1 ? (H[i + 1] - H[i - 1]) * 0.5 : H[i + 1] - g) : kw === 1 ? g - H[i - 1] : 0;
        const gy = ks === 1 ? (kn === 1 ? (H[i + width] - H[i - width]) * 0.5 : H[i + width] - g) : kn === 1 ? g - H[i - width] : 0;
        const o = (o00 + (o10 - o00) * fu) * (1 - fv) + (o01 + (o11 - o01) * fu) * fv;
        const level = g | 0;
        let up = g - level;
        let left = 1 - up;
        // (An edge not yet cut: the sheet goes on under it.)
        let cut = 1;
        let above = 1;
        let wide = level;
        let lift = level;
        let roof = level + 1;
        if ((level & 1) === 1) {
          lift = level - 1 + (o > 0 ? o : 0);
          if (o > 0) cut = o;
          else {
            up += 1;
            wide = level - 1;
          }
        } else if (o > 0) {
          above = o;
          roof = level + 2 - o;
        } else {
          left += 1;
          roof = level + 2;
        }
        const shadow = gx * sunX + gy * sunY;
        if (up * up < (wide % HEAVY === 0 ? THICK : THIN) * cut * cut * (gx * gx + gy * gy)) kind = shadow < 0 ? LIT : DARK;
        else if (left < (shadow > 0.8 ? 0.8 : shadow) * above) shaded = 2;
        if (shaded === 0 && shade !== 0) {
          // THE LONG SHADOWS: a sheet lies in the shade where the shadow stands as high as the next sheet up would.
          const stands = LIFT + (sCast[s00] * (1 - fu) + sCast[s10] * fu) * (1 - fv) + (sCast[s01] * (1 - fu) + sCast[s11] * fu) * fv - roof;
          if (stands > 0) shaded = stands < SOFT ? 1 : 2;
        }
        at = (biome * TINTS + tintOf(lift, tints)) * PARTS;
        tone = kind === LIT ? 2 : kind === DARK || shaded > 0 ? 0 : 1;
      }
      at += kind + shaded * 3;
      const mu = lowSun ? (m00 + (m10 - m00) * fu) * (1 - fv) + (m01 + (m11 - m01) * fu) * fv : 1;
      const m = at & 15;
      const key = mine | at;
      let c = MEMO[m];
      if (mu < v.lowFrom || MEMO_AT[m] !== key) {
        const from = dark < 1 ? at - shaded * 3 : at;
        c = INK[from];
        if (c === 0) c = inkOf(v, from);
        if (dark < 1 && shaded !== 0) c = cool(c, shaded === 1 ? dark * 0.5 : dark);
        if (mu < v.lowFrom) c = v.lowSun(c, biome, tone, mu, s00, fu, fv) | 0;
        if (hazed) c = v.veil(c, sky, part) | 0;
        MEMO_AT[m] = mu < v.lowFrom ? 0 : key;
        MEMO[m] = c;
      }
      pixels[i] = c;
    }
  }
}

/** Paint the ground of the cells (xs..xe, ys..ye) of the block whose first sample is `s00`. */
export function paperBlock(v: PaperView, xs: number, xe: number, ys: number, ye: number, s00: number): void {
  const { GW, SN, width, sMu, sPart, pixels } = v;
  const B = cB;
  const s10 = s00 + 1;
  const s01 = s00 + GW;
  const s11 = s01 + 1;
  const m00 = sMu[s00], m10 = sMu[s10], m01 = sMu[s01], m11 = sMu[s11];
  const lowSun = m00 < v.lowFrom || m10 < v.lowFrom || m01 < v.lowFrom || m11 < v.lowFrom;
  const middle = (m00 + m10 + m01 + m11) * 0.25;
  const part = (sPart[s00] + sPart[s10] + sPart[s01] + sPart[s11]) * 0.25;
  const hazed = part >= 0.04;
  const sky = hazed ? v.hazeAt(s00, middle, part) : 0;
  // The shade: a share of the light gone, the warm of it first, so it is cool; less as the sun goes down, and none by night.
  const dark = shadeBy(middle);
  const shade = cShade[s00];
  const wet = cWet[s00] === 1;
  const day = !lowSun && xe > xs;
  const quick = day && dark >= 1;
  const night = m00 < -0.05 && m10 < -0.05 && m01 < -0.05 && m11 < -0.05;
  if (wet && xe > xs && ((quick && shade !== 1) || night) && landRound(xs, xe, ys, ye, width, v.height) === 0) {
    // (Open water, no coast beside it.)
    const b = B[ys * width + xs];
    const at = b * TINTS * PARTS + (night ? 0 : shade * 3);
    let c = INK[at] !== 0 ? INK[at] : inkOf(v, at);
    if (night) c = v.lowSun(c, b, 1, middle, s00, 0, 0) | 0;
    if (hazed) c = v.veil(c, sky, part) | 0;
    fill(pixels, c, xs, xe, ys, ye, width);
    return;
  }
  if (night && v.darkInks !== null && xe > xs) {
    let was = -1;
    let c = 0;
    for (let y = ys; y <= ye; y += 1) for (let i = y * width + xs, k = i + xe - xs; i <= k; i += 1) {
      const b = B[i];
      if (b !== was) {
        was = b;
        c = hazed ? v.veil(v.darkInks[b], sky, part) | 0 : v.darkInks[b];
      }
      if (b !== 255) pixels[i] = c;
    }
    return;
  }
  const open = sOpen;
  const o00 = open[s00], o10 = open[s10], o01 = open[s01], o11 = open[s11];
  // How much of a sheet the one above it shades, for a slope of one level a radian: as tall as its step stands, by the sun's height. (The sun's way: at every other sample each way.)
  const n00 = s00 - ((s00 % GW) & 1) - (((s00 / GW) | 0) & 1) * GW;
  const cast = NOW.step / fallOf(middle) / Math.sqrt(Math.max(0.02, 1 - middle * middle));
  const sunX = sSunX[n00] * cast;
  const sunY = sSunY[n00] * cast;
  const tints = NOW.step * 48;
  const per = 1 / SN;
  if (quick && cLow[s00] !== NONE) {
    const least = cLow[s00];
    const most = cHigh[s00];
    const level = least | 0;
    if (shade !== 1 && most < level + 1) {
      // (Well inside one sheet, no edge near and no shadow's: one colour. How near, by the most the ground can climb in a cell: half of what it does in the block.)
      const climb = (most - least) * 0.55 + 0.004;
      if (least - level > climb * (level % HEAVY === 0 ? WIDE_HEAVY : WIDE) && (shade === 2 || level + 1 - most > Math.min(0.8, climb * (Math.abs(sunX) + Math.abs(sunY))))) {
        const o = Math.max(0, (o00 + o10 + o01 + o11) * 0.25);
        const at = (B[ys * width + xs] * TINTS + tintOf((level & 1) === 1 ? level - 1 + o : level, tints)) * PARTS + shade * 3;
        let c = INK[at] !== 0 ? INK[at] : inkOf(v, at);
        if (hazed) c = v.veil(c, sky, part) | 0;
        fill(pixels, c, xs, xe, ys, ye, width);
        return;
      }
    }
    // (Drawn whole where a cloud covers some of it: that is laid over it after.)
  }
  if (day && cWet[s00] === 2) {
    if (xs > 0 && ys > 0 && xe + 1 < width && ye + 1 < v.height && landRound(xs, xe, ys, ye, width, v.height) === 2 * (xe - xs + ye - ys + 2)) {
      K.sunX = sunX;
      K.sunY = sunY;
      K.o0 = o00;
      K.ox = (o10 - o00) * per;
      K.oy = (o01 - o00) * per;
      K.oxy = (o11 - o10 - o01 + o00) * per * per;
      K.c0 = sCast[s00] + LIFT;
      K.cx = (sCast[s10] - sCast[s00]) * per;
      K.cy = (sCast[s01] - sCast[s00]) * per;
      K.cxy = (sCast[s11] - sCast[s10] - sCast[s01] + sCast[s00]) * per * per;
      K.tints = tints;
      K.part = part;
      K.sky = sky;
      K.shade = shade;
      K.dark = dark;
      K.hazed = hazed;
      landBlock(v, xs, xe, ys, ye, width, pixels);
      return;
    }
  }
  mixedBlock(v, xs, xe, ys, ye, s00, sunX, sunY, tints, part, sky, dark, lowSun, shade);
}
