/**
 * PAPER LAND (Luke, 2026-12-23: "for the terrain, paper is in a great direction, since its readable and from afar it even feels map like, its
 * just missing something so can you expand on it, and implement the best ideas"; docs/lanes/paper-land/): the ground as stacked cut sheets. The
 * land's own heights are cut in level sheets with sheer edges: one tone on a sheet, a wall at its edge, lit or dark by the sun, and its shadow below.
 *
 * A finish beside the readable one (read.ts), over the same samples, clouds, haze and night: globe.ts takes the samples as it does, then this file
 * works out every cell's height from the tiles (`paperHeights`) and paints the sheets (`paperBlock`) where the readable ground would be painted.
 *
 * - NOTHING IS DRAWN THAT IS NOT AT LEAST TWO CELLS WIDE (the coordinator's law, from what Luke saw in the first film: "i can see a lot of visual
 *   artificts"). So the step between sheets goes by how large it is on the screen at that place: `sStep`, from how coarse the picture is there and
 *   how steep the land lies about it. Toward the horizon, and on a steep mountain, the sheets are fewer and thicker.
 * - THE STEP HALVES AND DOUBLES WITHOUT A BREAK. The edges of the thicker sheets are always edges of the thinner ones too. Between them a new edge
 *   leaves the old one, and climbs to the middle of the sheet as the step goes from one to the half of it (`split`). So over the land one edge
 *   forks into two, and coming down a sheet splits in two; no edge ever ends in the open.
 * - AN EDGE LIES WHERE THE WORLD HAS IT: a cell's height is read off the tile under it, never off the picture's samples, and one level coarser than
 *   the readable ground's (`sheetTile`): the outlines are cut with a calm hand, without crumbs.
 */
import { mix, shade } from '../../engine';
import { BIOME, BIOMES, isSea } from './biome';
import { DISSOLVE, FA, MOST_LEVEL, TILE, faceOf, finest, type Tile, type WorldTiles } from './tiles';
import { TONES } from './palette';
import { sample, type World } from './planet';
import { changesAt, hueOf } from './hue';
import { kindsOn } from './read';
import { PLACES, WATER, sheetOf, sheetOver, type Sheet } from './paper-sheet';
import { castAt, castSome, CAST_MS, fallOf, shadeBy } from './paper-shadow';

/** The one switch. Off, the ground is the readable one, to the bit. (A drawing switch only: no world and no tile differs by it.) */
export const PAPER = { on: false };
/** How much taller than the readable ground this one stands up close in (raycast.ts): a land of sheets has to have height. */
export const PAPER_TALL = 1.6;

const STEPS = TILE - 1;
/** How wide a sheet is on the screen where the land lies as it does about there (cells). */
const SHEET_CELLS = 11;
/** The least step from one radius up (heights), and how slowly it falls with the camera's height: what a plain is cut by. */
const STEP_AT_ONE = 0.035;
const STEP_FALLS = 0.28;
/** Every fifth edge is the heavy one. */
const HEAVY = 5;
/** An edge's width and a heavy one's where its wall is too low to be seen; the tallest a wall is drawn (cells). */
const WIDE = 2;
const WIDE_HEAVY = 3;
const WALL_MOST = 7;
/** A shadow's soft edge (a share of a sheet's step), and how far it stands over water before it shows there. */
const SOFT = 0.1;
const NONE = -1e6;
/** Heights are counted from this far down, so that none is under nought (a whole number of the thickest step). */
const LIFT = 8;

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
  /** The camera's height over the ground (radii), and how tall the ground stands up there (heights to radii; 0 from high up). */
  high: number;
  world: World;
  wt: WorldTiles;
  frame: number;
  lift: number;
  /** Where the camera is (the planet's frame; null: the world is seen as a disc from straight out), and how many cells a radian is at the picture's middle. */
  camera: { px: number; py: number; pz: number } | null;
  focal: number;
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
  /** How much of its world's own hue each sample has (over a half: that hue). */
  sHued: Float32Array;
  hazeAt: (s00: number, mu: number, part: number) => number;
  veil: (from: number, sky: number, part: number) => number;
  /** The colour `c` of a cell of a kind with the sun this low: into night, life's lights and the warm band. */
  lowSun: (c: number, biome: number, tone: number, mu: number, s00: number, fu: number, fv: number) => number;
  /** The night's one colour of each kind of ground, where it has but one (null: starlight or lights are on it). */
  darkInks: Uint32Array | null;
  /** The sun's height under which `lowSun` is asked. */
  lowFrom: number;
};

/** Every cell's height, and its kind of ground (255: none). */
let cH = new Float32Array(0);
let cB = new Uint8Array(0);
/** The blocks that are water all through (1; 3, of more than one kind), or land by day (2); the lowest and highest cell of a block of one kind of land (NONE: it is not); the blocks a shadow's edge may cross (1; 2, all in the shade). */
let cWet = new Uint8Array(0);
let cLow = new Float32Array(0);
let cHigh = new Float32Array(0);
let cShade = new Uint8Array(0);
/** At each sample: the step between sheets there (its logarithm: 2 to this many heights), how many cells tall a wall of one height stands, the way to the sun over the screen, how high the shadow stands, and over a water's level. */
let sStep = new Float32Array(0);
let sWall = new Float32Array(0);
let sSunX = new Float32Array(0);
let sSunY = new Float32Array(0);
let sCast = new Float32Array(0);
let sOver = new Float32Array(0);

/** 2 to the power n, for a step's n from -20 up. */
const POWER = Float64Array.from({ length: 41 }, (_, n) => 2 ** (n - 20));
/** How far a new edge has come from the old one to the middle of its sheet (0 to 1), `part` of the way from the thinner step (0) to the thicker (1): it stands still at both ends for a while. */
export function split(part: number): number {
  const x = (0.8 - part) / 0.6;
  return x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
}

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


/** The least step for a camera this high over a world of such relief (heights). */
export const leastStep = (high: number, relief: number): number => STEP_AT_ONE * relief * Math.max(1e-6, high) ** STEP_FALLS;

/** Kinds that are land (what a cell's slope is taken over). */
const LAND = Uint8Array.from({ length: 256 }, (_, b) => (b < BIOMES * 2 && !isSea(b % BIOMES) ? 1 : 0));
const holds = (t: Tile, a: number, b: number): boolean => a >= t.a0 && a <= t.a0 + t.side && b >= t.b0 && b <= t.b0 + t.side;
/** The tile the sheets are cut from where the readable ground has `t`: the one above it. */
const sheetTile = (t: Tile): Tile => t.parent ?? t;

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
/** A tile's height at its sample nearest a place. */
const heightNear = (t: Tile, a: number, b: number): number => t.height[Math.min(STEPS, Math.max(0, Math.round(((b - t.b0) / t.side) * STEPS))) * TILE + Math.min(STEPS, Math.max(0, Math.round(((a - t.a0) / t.side) * STEPS)))];
/** How steep the land lies about a place (heights a radian), without its small shapes: off the tiles some levels up, going evenly from one to the next (`own`: globe.ts). */
const ABOUT = 3;
function riseAbout(t: Tile, a: number, b: number, own: number): number {
  let q = t;
  for (let n = 0; n < ABOUT && q.parent !== null; n += 1) q = q.parent;
  const mine = riseIn(q, a, b);
  return q.parent === null || t.level - q.level < ABOUT ? mine : riseIn(q.parent, a, b) * (1 - own) + mine * own;
}

/** The inks of this picture: per kind, by height (TINTS steps), a sheet, its edge toward the sun, its edge from it. Mixed when first asked for. */
const TINTS = 10;
/** ...and each of those in the sun, at a shadow's soft edge and in the shade (by day: `dark` 1). */
const PARTS = 9;
const INK = new Int32Array(BIOMES * 2 * TINTS * PARTS);
const SHEET = 0;
const LIT = 1;
const DARK = 2;
/** From this light up (of 255) a ground is pale: on it an edge toward the sun is drawn darker than the sheet, or it is white on white. */
const PALE = 165;
function inkOf(v: PaperView, at: number): number {
  const part = at % 3;
  const shaded = ((at % PARTS) / 3) | 0;
  const tint = ((at / PARTS) | 0) % TINTS;
  const b = (at / PARTS / TINTS) | 0;
  const base = v.pal[b * TONES + 2];
  // (Higher is paler, as on a map: a tone of its own to a sheet, close to its neighbours'.)
  // (On pale ground, snow and ice, the steps are smaller: it is kept under white for his eyes, palette.ts SOFT.)
  const pale = 0.3 * (base & 255) + 0.59 * ((base >>> 8) & 255) + 0.11 * ((base >>> 16) & 255) > PALE;
  const sheet = pale ? shade(base, Math.min(1.04, 0.88 + 0.035 * tint)) : mix(shade(base, Math.min(1.05, 0.78 + 0.075 * tint)), v.white, Math.min(0.4, 0.05 * Math.max(0, tint - 2)));
  const light = 0.3 * (sheet & 255) + 0.59 * ((sheet >>> 8) & 255) + 0.11 * ((sheet >>> 16) & 255);
  let c = part === SHEET ? sheet : part === LIT ? (light > PALE ? cool(sheet, 0.42) : mix(sheet, v.white, 0.5)) : cool(shade(sheet, light > PALE ? 0.6 : 0.66), 1);
  if (shaded > 0) c = cool(c, shaded === 1 ? 0.5 : 1);
  INK[at] = c;
  return c | 0;
}

/** Per kind as the tiles have it, the kind it is drawn as: the first with its ink; and per one of those in its world's own hue. */
const LIKE = new Uint8Array(256);
const FAMILY = new Uint8Array(256);
function familiesOf(pal: Uint32Array, w: World): void {
  for (let b = 0; b < BIOMES * 2; b += 1) {
    LIKE[b] = b;
    for (let a = 0; a < b && LIKE[b] === b; a += 1) if (LIKE[a] === a && LAND[a] === LAND[b] && pal[a * TONES + 2] === pal[b * TONES + 2]) LIKE[b] = a;
  }
  for (let b = 0; b < BIOMES * 2; b += 1) FAMILY[b] = b;
  // (A green world's beaches are its shore's own edge, not a kind of ground: a cell or two wide, they lay as red and brown crumbs along every coast.)
  const count = kindsOn(w);
  const greens = [BIOME.GRASS, BIOME.FOREST, BIOME.BOREAL, BIOME.JUNGLE, BIOME.WETLAND];
  const dries = [BIOME.SAVANNA, BIOME.HOT_DESERT, BIOME.COLD_DESERT, BIOME.TUNDRA, BIOME.DUNES, BIOME.SALT];
  let dry = 0;
  for (const b of dries) dry += count[b];
  let green: number = BIOME.GRASS;
  let all = 0;
  for (const b of greens) {
    all += count[b];
    if (count[b] > count[green]) green = b;
  }
  if (all > count[BIOME.SAND]) FAMILY[BIOME.SAND] = green;
  // (Few colours, and strong: dry ground that is only a patch here and there is not a province of its own.)
  if (dry * 5 < all) for (const b of dries) FAMILY[b] = green;
}

/** Where a block's cells lie on its tile, carried from cell to cell; how much of the tile's own detail is in (`e`, up to `most`); and the lowest and highest of them. */
const G = { u: 0, v: 0, ux: 0, vx: 0, uy: 0, vy: 0, uxy: 0, vxy: 0, e: 0, ex: 0, ey: 0, exy: 0, most: 1, least: 0, highest: 0 };
/** Steps along a tile's smooth ground. */
const SIDE = PLACES - 1;
/** A block's heights off one tile, its own coming in over its parent's (`O`), evenly, by how far apart its samples stand on the screen here (globe.ts `own`; `whole`: all in). */
function heightsOf(H: Float32Array, O: Float32Array, whole: boolean, xs: number, xe: number, ys: number, ye: number, width: number): void {
  const out = cH;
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
      const i = gu >= SIDE ? SIDE - 1 : gu <= 0 ? 0 : gu | 0;
      const j = gv >= SIDE ? SIDE - 1 : gv <= 0 ? 0 : gv | 0;
      const k = j * PLACES + i;
      const u = gu - i;
      const w = gv - j;
      const top = H[k] + (H[k + 1] - H[k]) * u;
      let h = top + (H[k + PLACES] + (H[k + PLACES + 1] - H[k + PLACES]) * u - top) * w;
      if (!whole && e < 1) {
        const own = e < 0 ? 0 : e > most ? most : e;
        const over = O[k] + (O[k + 1] - O[k]) * u;
        const under = over + (O[k + PLACES] + (O[k + PLACES + 1] - O[k + PLACES]) * u - over) * w;
        h = under + (h - under) * own;
      }
      h += LIFT;
      out[c] = h;
      if (h < least) least = h;
      if (h > highest) highest = h;
    }
  }
  G.least = least;
  G.highest = highest;
}
/** The kind of ground at a place among a tile's samples: the one with most of the four round it, so an edge runs smoothly between them. */
function kindIn(B: Uint8Array, k: number, x: number, y: number): number {
  const a = B[k];
  const b = B[k + 1];
  const c = B[k + PLACES];
  const d = B[k + PLACES + 1];
  if (a === b && a === c && a === d) return a;
  const w00 = (1 - x) * (1 - y), w10 = x * (1 - y), w01 = (1 - x) * y, w11 = x * y;
  const wa = w00 + (b === a ? w10 : 0) + (c === a ? w01 : 0) + (d === a ? w11 : 0);
  const wb = w10 + (a === b ? w00 : 0) + (c === b ? w01 : 0) + (d === b ? w11 : 0);
  const wc = w01 + (a === c ? w00 : 0) + (b === c ? w10 : 0) + (d === c ? w11 : 0);
  if (wa >= wb && wa >= wc && wa >= w11) return a;
  if (wb >= wc && wb >= w11) return b;
  return wc >= w11 ? c : d;
}

/** What the sheets go by at each sample. */
function samplesOf(v: PaperView): void {
  const { GW, GH, SN, sA, sB, sTile, sFine, sBiome, sQx, sQy, sQz, sMu } = v;
  const per = 1 / SN;
  const least = leastStep(v.high, reliefOf(v.world));
  const least2 = least * least;
  const wall = v.lift;
  for (let gj = 0; gj < GH; gj += 1) {
    for (let gi = 0; gi < GW; gi += 1) {
      const s = gj * GW + gi;
      const t = sTile[s];
      if (sBiome[s] === 255 || t === null) continue;
      const own = t.parent === null ? 1 : Math.min(1, Math.max(0, Math.min((sFine[s] / (1 << t.level) - 1) * 2, (v.clock - t.born) / DISSOLVE)));
      const cast = sMu[s] > 0 ? castAt(sheetTile(t), sA[s], sB[s], own, v.clock) : NONE;
      sCast[s] = cast;
      sOver[s] = cast === NONE ? cast : cast - Math.max(0, heightNear(t, sA[s], sB[s]));
      // (The rest at every other sample each way: it changes slowly over the ground.)
      if (((gi | gj) & 1) === 1 && gi + 1 < GW && gj + 1 < GH) continue;
      const r = gi + 1 < GW && sBiome[s + 1] !== 255 ? s + 1 : s;
      const l = gi > 0 && sBiome[s - 1] !== 255 ? s - 1 : s;
      const d = gj + 1 < GH && sBiome[s + GW] !== 255 ? s + GW : s;
      const u = gj > 0 && sBiome[s - GW] !== 255 ? s - GW : s;
      const kx = r === l ? 0 : per / (r === s || l === s ? 1 : 2);
      const ky = d === u ? 0 : per / (d === s || u === s ? 1 : 2);
      // (What one cell right and one cell down are on the ground.)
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
      // The way to the sun along the ground, laid on the screen (least squares over the two).
      sSunX[s] = (at * bb - bt * ab) * k;
      sSunY[s] = (bt * aa - at * ab) * k;
      // How much ground a cell covers here, along the way it covers most and across it: by how far off the place is and how flat it is seen, never by the land's own bumps, so that it changes evenly.
      let long: number;
      let wide: number;
      if (v.camera !== null) {
        const ex = sQx[s] - v.camera.px, ey = sQy[s] - v.camera.py, ez = sQz[s] - v.camera.pz;
        const far = Math.sqrt(ex * ex + ey * ey + ez * ez);
        wide = far / v.focal;
        long = wide / Math.max(0.07, -(ex * sQx[s] + ey * sQy[s] + ez * sQz[s]) / far);
      } else {
        wide = 2 / STEPS / (Math.sqrt(1 + sA[s] * sA[s] + sB[s] * sB[s]) * 2.2 * sFine[s]);
        long = wide * 1.3;
      }
      // THE STEP: what makes a sheet SHEET_CELLS wide where the land lies as steep as it does about here; at least the plain's.
      const step = riseAbout(t, sA[s], sB[s], own) * long * SHEET_CELLS;
      sStep[s] = Math.min(-2.01, 0.5 * Math.log2(least2 + step * step));
      sWall[s] = wall / wide;
    }
  }
  // (The samples between: the middle of the ones either side, or of the four round them; at the land's edge, those that are there.)
  for (let gj = 0; gj < GH - 1; gj += 1) {
    const down = gj & 1;
    for (let gi = 1 - down; gi < GW - 1; gi += 2 - down) {
      const s = gj * GW + gi;
      if (sBiome[s] === 255) continue;
      const across = gi & 1;
      let step = 0;
      let wall1 = 0;
      let n = 0;
      for (let c = 0; c < 4; c += 1) {
        const o = s + ((c & 1) === 0 ? -across : across) + (c < 2 ? -down : down) * GW;
        if (sBiome[o] === 255) continue;
        step += sStep[o];
        wall1 += sWall[o];
        n += 1;
      }
      sStep[s] = n === 0 ? -3 : step / n;
      sWall[s] = n === 0 ? 0 : wall1 / n;
    }
  }
}

/** How far apart two samples lie on the land (squared; nought where one is none). */
const gone = (v: PaperView, m: number, n: number): number => {
  if (v.sBiome[m] === 255 || v.sBiome[n] === 255) return 0;
  const x = v.sQx[m] - v.sQx[n];
  const y = v.sQy[m] - v.sQy[n];
  const z = v.sQz[m] - v.sQz[n];
  return x * x + y * y + z * z;
};
/** Whether the land leaps between samples b and c, neighbours in a line of four: several times as far as from a to b, and from c to d. */
const leaps = (v: PaperView, a: number, b: number, c: number, d: number): boolean => {
  const leap = gone(v, b, c);
  const p = gone(v, a, b);
  const q = gone(v, c, d);
  return p > 0 && q > 0 && leap > 9 * (p < q ? p : q) && leap > 4 * (p < q ? q : p);
};
/** Whether the ground goes on evenly from sample s to its neighbour n (`o`: the other way's). */
const steady = (v: PaperView, s: number, n: number, o: number, face: number): boolean => {
  const its = gone(v, s, n);
  return its > 0 && v.sTile[n]?.face === face && v.sTile[s]?.face === face && its < 9 * Math.max(gone(v, s, o), 1e-14);
};
/** A block that is water all through: its shadows are read off its samples, over its own level; they fall on level water, so their edges are smooth. */
function wetAt(s00: number, s10: number, s01: number, s11: number): void {
  cWet[s00] = 1;
  if (sOver[s00] > 0 || sOver[s10] > 0 || sOver[s01] > 0 || sOver[s11] > 0) cShade[s00] = Math.min(sOver[s00], sOver[s10], sOver[s01], sOver[s11]) > 0.02 ? 2 : 1;
}

/** The place of a tile's smooth ground at or before (u, v) of it; and whether the four round it are all of one kind. */
const placeAt = (u: number, v: number): number => (v <= 0 ? 0 : v >= SIDE ? SIDE - 1 : v | 0) * PLACES + (u <= 0 ? 0 : u >= SIDE ? SIDE - 1 : u | 0);
const allOf = (K1: Uint8Array, k: number, kind: number): boolean => K1[k] === kind && K1[k + 1] === kind && K1[k + PLACES] === kind && K1[k + PLACES + 1] === kind;
/** What a tile's level makes of `sFine`: how much of its own detail is in is this times that, less two (0: it has no parent). */
const near = (t: Tile): number => (t.parent === null ? 0 : 1 / (1 << t.level));
/** In its world's own colour or not: by the height of the ground (`by`), along a sheet's own edge, or by its sun, as the samples have it. */
const HUE = { by: false, at: 0, below: false };
function hueFor(w: World): void {
  const change = changesAt(hueOf(w));
  HUE.by = change !== null;
  if (change === null) return;
  HUE.at = Math.max(0.25, Math.round(change.at * 4) / 4) + LIFT;
  HUE.below = change.below;
}
/** The kind a cell is drawn as, `h` high (LIFT up), `share` how far its samples say its world's own colour. */
const hued = (kind: number, h: number, share: number): number => LIKE[WATER[kind] === 0 && (HUE.by ? h < HUE.at === HUE.below : share > 0.5) ? kind + BIOMES : kind];

/** A field at a tile's place k and (X, Y) on from it. */
const between = (F: Float32Array, k: number, X: number, Y: number): number => (F[k] * (1 - X) + F[k + 1] * X) * (1 - Y) + (F[k + PLACES] * (1 - X) + F[k + PLACES + 1] * X) * Y;
/** A block over more than one tile, over an edge between two faces, or over a ridge: each cell finds its own place. */
const ODD = { least: 0, highest: 0, water: 0, land: 0, one: -1 };
function oddBlock(v: PaperView, s00: number, xs: number, xe: number, ys: number, ye: number, folded: boolean, jumps: boolean): void {
  const { GW, SN, width, sA, sB, sTile, sFine, sQx, sQy, sQz, sHued, wt, frame } = v;
  const s10 = s00 + 1;
  const s01 = s00 + GW;
  const s11 = s01 + 1;
  const first = sheetTile(sTile[s00] as Tile);
  const q = sheetTile(sTile[s10] as Tile);
  const p = sheetTile(sTile[s01] as Tile);
  const o = sheetTile(sTile[s11] as Tile);
  const a00 = sA[s00], a10 = sA[s10], a01 = sA[s01], a11 = sA[s11];
  const f00 = sB[s00], f10 = sB[s10], f01 = sB[s01], f11 = sB[s11];
  const e00 = sFine[s00], e10 = sFine[s10], e01 = sFine[s01], e11 = sFine[s11];
  const per = 1 / SN;
  const N = SIDE;
  let least = 1e9;
  let highest = NONE;
  let water = 0;
  let land = 0;
  let kind0 = -1;
  let one = false;
  for (let y = ys; y <= ye; y += 1) {
    const fv = (y - ys) * per;
    for (let x = xs; x <= xe; x += 1) {
      const fu = (x - xs) * per;
      const w00 = (1 - fu) * (1 - fv), w10 = fu * (1 - fv), w01 = (1 - fu) * fv, w11 = fu * fv;
      let a = a00 * w00 + a10 * w10 + a01 * w01 + a11 * w11;
      let b = f00 * w00 + f10 * w10 + f01 * w01 + f11 * w11;
      const e = e00 * w00 + e10 * w10 + e01 * w01 + e11 * w11;
      let t = first;
      if (folded) {
        // (Over an edge between two of the cube's faces, whose places do not run on: the cell's own place on the world.)
        faceOf(sQx[s00] * w00 + sQx[s10] * w10 + sQx[s01] * w01 + sQx[s11] * w11, sQy[s00] * w00 + sQy[s10] * w10 + sQy[s01] * w01 + sQy[s11] * w11, sQz[s00] * w00 + sQz[s10] * w10 + sQz[s01] * w01 + sQz[s11] * w11);
        a = FA[1];
        b = FA[2];
        const s = fu > 0.5 ? (fv > 0.5 ? s11 : s10) : fv > 0.5 ? s01 : s00;
        t = sheetTile(sTile[s] as Tile);
        if (t.face !== FA[0] || !holds(t, a, b)) {
          for (const c of [first, q, p, o]) if (c.face === FA[0] && holds(c, a, b)) t = c;
          if (t.face !== FA[0]) for (const c of [first, q, p, o]) if (c.face === FA[0]) t = c;
        }
      } else if (jumps) {
        // (Each side of the ridge goes on as it was, to the middle: from the nearest sample, by how the ground went on its own side of it.)
        const right = fu > 0.5;
        const down = fv > 0.5;
        const s = right ? (down ? s11 : s10) : down ? s01 : s00;
        const sx = right ? s + 1 : s - 1;
        const sy = down ? s + GW : s - GW;
        const kx = steady(v, s, sx, sy, first.face) ? (right ? 1 - fu : fu) : 0;
        const ky = steady(v, s, sy, sx, first.face) ? (down ? 1 - fv : fv) : 0;
        a = sA[s] + (sA[s] - sA[sx]) * kx + (sA[s] - sA[sy]) * ky;
        b = sB[s] + (sB[s] - sB[sx]) * kx + (sB[s] - sB[sy]) * ky;
        t = sheetTile(sTile[s] as Tile);
        if (!holds(t, a, b)) t = holds(first, a, b) ? first : holds(q, a, b) ? q : holds(p, a, b) ? p : holds(o, a, b) ? o : t;
      } else if (!holds(first, a, b)) t = holds(q, a, b) ? q : holds(p, a, b) ? p : holds(o, a, b) ? o : first;
      const scale = N / t.side;
      const gu = Math.min(N, Math.max(0, (a - t.a0) * scale));
      const gv = Math.min(N, Math.max(0, (b - t.b0) * scale));
      const i = gu >= N ? N - 1 : gu | 0;
      const j = gv >= N ? N - 1 : gv | 0;
      const k = j * PLACES + i;
      const X = gu - i;
      const Y = gv - j;
            const sheet: Sheet = sheetOf(wt, t, FAMILY, frame, v.clock);
      let h = between(sheet.height, k, X, Y);
      if (t.parent !== null) {
        const own = Math.min(1, Math.max(0, Math.min(e * near(t) - 2, (v.clock - t.born) / DISSOLVE)));
        if (own < 1) {
          const under = between(sheetOver(wt, t, FAMILY, frame, v.clock), k, X, Y);
          h = under + (h - under) * own;
        }
      }
      h += LIFT;
      if (h < least) least = h;
      if (h > highest) highest = h;
      const kind = hued(sheet.single >= 0 ? sheet.single : kindIn(sheet.kind, k, X, Y), h, sHued[s00] * w00 + sHued[s10] * w10 + sHued[s01] * w01 + sHued[s11] * w11);
      if (WATER[kind] === 1) water = 1;
      else land = 1;
      if (kind0 === -1) {
        kind0 = kind;
        one = true;
      } else if (kind !== kind0) one = false;
      cH[y * width + x] = h;
      cB[y * width + x] = kind;
    }
  }
  ODD.least = least;
  ODD.highest = highest;
  ODD.water = water;
  ODD.land = land;
  ODD.one = one ? kind0 : -1;
}

/** The first of a picture: every cell's height and kind, and what the sheets go by. */
export function paperHeights(v: PaperView): void {
  const { GW, GH, SN, x0, y0, x1, y1, width, height, sA, sB, sTile, sFine, sBiome, sMu, sHued, wt, frame } = v;
  if (cH.length < width * height) {
    cH = new Float32Array(width * height);
    cB = new Uint8Array(width * height);
  }
  if (sStep.length < GW * GH) {
    const n = GW * GH;
    cWet = new Uint8Array(n);
    cLow = new Float32Array(n);
    cHigh = new Float32Array(n);
    cShade = new Uint8Array(n);
    sStep = new Float32Array(n);
    sWall = new Float32Array(n);
    sSunX = new Float32Array(n);
    sSunY = new Float32Array(n);
    sCast = new Float32Array(n);
    sOver = new Float32Array(n);
  }
  INK.fill(0);
  cB.fill(255, 0, width * height);
  cWet.fill(0, 0, GW * GH);
  cLow.fill(NONE, 0, GW * GH);
  cShade.fill(0, 0, GW * GH);
  samplesOf(v);
  const B1 = cB;
  const cloud = v.sCloud;
  const solid = v.solid;
  hueFor(v.world);
  const per = 1 / SN;
  const N = SIDE;
  for (let bj = 0; bj < GH - 1; bj += 1) {
    const ys = y0 + bj * SN;
    const ye = Math.min(ys + SN - 1, y1);
    for (let bi = 0; bi < GW - 1; bi += 1) {
      const s00 = bj * GW + bi;
      const s10 = s00 + 1;
      const s01 = s00 + GW;
      const s11 = s01 + 1;
      if (sBiome[s00] === 255 || sBiome[s10] === 255 || sBiome[s01] === 255 || sBiome[s11] === 255) continue;
      const t0 = sTile[s00];
      const t1 = sTile[s10];
      const t2 = sTile[s01];
      const t3 = sTile[s11];
      if (t0 === null || t1 === null || t2 === null || t3 === null) continue;
      // (Under whole cloud there is no ground to work out.)
      if (cloud !== null && cloud[s00] > solid && cloud[s10] > solid && cloud[s01] > solid && cloud[s11] > solid) continue;
      const xs = x0 + bi * SN;
      const xe = Math.min(xs + SN - 1, x1);
      const first = sheetTile(t0);
      const q = sheetTile(t1);
      const p = sheetTile(t2);
      const o = sheetTile(t3);
      const folded = first.face !== q.face || first.face !== p.face || first.face !== o.face;
      const a00 = sA[s00], a10 = sA[s10], a01 = sA[s01], a11 = sA[s11];
      const f00 = sB[s00], f10 = sB[s10], f01 = sB[s01], f11 = sB[s11];
      // (A ridge with farther ground behind it: the samples either side of it lie far apart on the land, and nothing between them is to be seen.)
      const jumps = v.lift > 0 && !folded && bi > 0 && bj > 0 && bi + 2 < GW && bj + 2 < GH && (leaps(v, s00 - GW, s00, s01, s01 + GW) || leaps(v, s10 - GW, s10, s11, s11 + GW) || leaps(v, s00 - 1, s00, s10, s10 + 1) || leaps(v, s01 - 1, s01, s11, s11 + 1));
      const many = folded || jumps || (first !== q && !holds(first, a10, f10)) || (first !== p && !holds(first, a01, f01)) || (first !== o && !holds(first, a11, f11));
      const e00 = sFine[s00], e10 = sFine[s10], e01 = sFine[s01], e11 = sFine[s11];
      let least = 1e9;
      let highest = NONE;
      let water = 0;
      let land = 0;
      let kind0 = -1;
      let one = true;
      if (!many) {
        // (The common block, the lean way: one tile.)
        const scale = N / first.side;
        const fall = near(first);
        G.u = (a00 - first.a0) * scale;
        G.v = (f00 - first.b0) * scale;
        G.ux = (a10 - a00) * per * scale;
        G.vx = (f10 - f00) * per * scale;
        G.uy = (a01 - a00) * per * scale;
        G.vy = (f01 - f00) * per * scale;
        G.uxy = (a11 - a10 - a01 + a00) * per * per * scale;
        G.vxy = (f11 - f10 - f01 + f00) * per * per * scale;
        // (Its own detail: `lx` half of the readable ground's tile's, on a tile one level up.)
        const whole = first.parent === null || (Math.min(e00, e10, e01, e11) * fall >= 3 && v.clock - first.born >= DISSOLVE);
        G.e = e00 * fall - 2;
        G.ex = (e10 - e00) * per * fall;
        G.ey = (e01 - e00) * per * fall;
        G.exy = (e11 - e10 - e01 + e00) * per * per * fall;
        G.most = Math.min(1, Math.max(0, (v.clock - first.born) / DISSOLVE));
        // Its kinds: all of one where every sample round it is.
        const sheet = sheetOf(wt, first, FAMILY, frame, v.clock);
        const K1 = sheet.kind;
        kind0 = sheet.single;
        if (kind0 < 0) {
          const c00 = placeAt(G.u, G.v);
          const c10 = placeAt((a10 - first.a0) * scale, (f10 - first.b0) * scale);
          const c01 = placeAt((a01 - first.a0) * scale, (f01 - first.b0) * scale);
          const c11 = placeAt((a11 - first.a0) * scale, (f11 - first.b0) * scale);
          kind0 = K1[c00];
          one = allOf(K1, c00, kind0) && allOf(K1, c10, kind0) && allOf(K1, c01, kind0) && allOf(K1, c11, kind0);
        }
        if (WATER[kind0] === 0 || !one) {
          heightsOf(sheet.height, whole ? sheet.height : sheetOver(wt, first, FAMILY, frame, v.clock), whole, xs, xe, ys, ye, width);
          least = G.least;
          highest = G.highest;
        }
        one = one && (WATER[kind0] === 1 || (HUE.by ? highest < HUE.at || least >= HUE.at : (sHued[s00] > 0.5) === (sHued[s10] > 0.5) && (sHued[s00] > 0.5) === (sHued[s01] > 0.5) && (sHued[s00] > 0.5) === (sHued[s11] > 0.5)));
        if (one) {
          const b = hued(kind0, least, sHued[s00]);
          for (let y = ys; y <= ye; y += 1) for (let i = y * width + xs, k = i + xe - xs; i <= k; i += 1) B1[i] = b;
          if (WATER[b] === 1) {
            // (Open water: no height to work out.)
            wetAt(s00, s10, s01, s11);
            continue;
          }
          land = 1;
        } else {
          for (let y = ys; y <= ye; y += 1) for (let x = xs; x <= xe; x += 1) {
            const n = y - ys;
            const m = x - xs;
            const gu = G.u + G.uy * n + (G.ux + G.uxy * n) * m;
            const gv = G.v + G.vy * n + (G.vx + G.vxy * n) * m;
            const i = gu >= N ? N - 1 : gu <= 0 ? 0 : gu | 0;
            const j = gv >= N ? N - 1 : gv <= 0 ? 0 : gv | 0;
            const kind = hued(kindIn(K1, j * PLACES + i, gu - i, gv - j), cH[y * width + x], (sHued[s00] * (1 - m * per) + sHued[s10] * m * per) * (1 - n * per) + (sHued[s01] * (1 - m * per) + sHued[s11] * m * per) * n * per);
            if (WATER[kind] === 1) water = 1;
            else land = 1;
            B1[y * width + x] = kind;
          }
        }
      } else {
        oddBlock(v, s00, xs, xe, ys, ye, folded, jumps);
        least = ODD.least;
        highest = ODD.highest;
        water = ODD.water;
        land = ODD.land;
        one = ODD.one >= 0;
      }
      if (land === 0) {
        wetAt(s00, s10, s01, s11);
        // (3: water of more than one kind.)
        if (!one) cWet[s00] = 3;
        continue;
      }
      if (Math.max(sCast[s00], sCast[s10], sCast[s01], sCast[s11]) + LIFT > least) {
        // (2: the shadow stands well over all of it.)
        cShade[s00] = Math.min(sCast[s00], sCast[s10], sCast[s01], sCast[s11]) + LIFT > highest + 2.3 * POWER[Math.ceil(Math.max(sStep[s00], sStep[s10], sStep[s01], sStep[s11])) + 20] ? 2 : 1;
      }
      const day = sMu[s00] >= v.lowFrom && sMu[s10] >= v.lowFrom && sMu[s01] >= v.lowFrom && sMu[s11] >= v.lowFrom;
      if (water === 0 && day) {
        cWet[s00] = 2;
        if (one) {
          cLow[s00] = least;
          cHigh[s00] = highest;
        }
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
  familiesOf(v.pal, v.world);
  SEEN.clear();
  let last: Tile | null = null;
  for (let s = 0; s < GW * GH; s += 1) {
    const t = v.sTile[s];
    if (t === last || t === null || sBiome[s] === 255) continue;
    last = t;
    const sheet = sheetTile(t);
    SEEN.add(sheet);
    if (sheet.parent !== null) SEEN.add(sheet.parent);
  }
  if (bakeMs > 0) castSome(wt, [...SEEN], v.Px, v.Py, v.Pz, v.clock, CAST_MS, now, FAMILY, frame);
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

/**
 * A sheet's tint, by how high it lies: in broad bands of BAND, whose edges are edges of the sheets themselves at every step there is (each is a whole number of the
 * thickest). So a sheet is one tone all over, and no tone changes but at an edge.
 */
const BAND = 0.25;
function tintOf(low: number): number {
  const tint = ((low - LIFT) / BAND + 1) | 0;
  return tint < 0 ? 0 : tint >= TINTS ? TINTS - 1 : tint;
}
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
/** A block's numbers for its cells' loops: the four samples', each a value at its first cell and what it gains a cell right, a cell down and both. */
const K = { sunX: 0, sunY: 0, l0: 0, lx: 0, ly: 0, lxy: 0, c0: 0, cx: 0, cy: 0, cxy: 0, wall: 0, part: 0, sky: 0, shade: 0, dark: 1, hazed: false };

/** A new edge that is to be a fifth one: heavier by and by as it nears its place. */
const heavier = (turn: number): number => (turn <= 0.5 ? WIDE : WIDE + (turn - 0.5) * 2 * (WIDE_HEAVY - WIDE));

/**
 * WHAT A CELL IS, in one number: its place in INK (its sheet's tint, SHEET, LIT or DARK, in the sun, at a shadow's soft edge or in the shade).
 * `h` its height, `gx`, `gy` how that rises a cell right and a cell down, `l` the step there, `stood` how high the shadow stands (LIFT up).
 */
function cellAt(biome: number, h: number, gx: number, gy: number, l: number, stood: number, sunX: number, sunY: number, wall: number, shade: number, lx: number, ly: number): number {
  const whole = Math.floor(l);
  const thin = POWER[whole + 20];
  const thick = thin * 2;
  const turn = split(l - whole);
  const n = (h / thick) | 0;
  // The thicker sheet it lies in, and the edge that has left its lower one: which side of that.
  const low = n * thick;
  const middle = low + turn * thin;
  const upper = h >= middle && turn > 0;
  const base = upper ? middle : low;
  const roof = upper || turn <= 0 ? low + thick : middle;
  // (How much of a step stands at its lower edge: a wall is as tall as that.)
  const drop = upper ? turn * thin : thick - turn * thin;
  const ax = gx < 0 ? -gx : gx;
  const ay = gy < 0 ? -gy : gy;
  const steep = ax > ay ? ax + 0.4 * ay : ay + 0.4 * ax;
  const toSun = gx * sunX + gy * sunY;
  // (How fast the ground climbs from the edge itself: the new one slants a little as the step changes over the land.)
  let climb = steep;
  if (upper && turn < 1) {
    const x = (0.8 - (l - whole)) / 0.6;
    const slant = (thin * 6 * x * (1 - x)) / 0.6;
    const ex = Math.abs(gx + slant * lx);
    const ey = Math.abs(gy + slant * ly);
    climb = ex > ey ? ex + 0.4 * ey : ey + 0.4 * ex;
  }
  let kind = SHEET;
  let shaded = 0;
  const heavy = (upper ? (n * 2 + 1) % HEAVY : (n * 2) % HEAVY) === 0 ? (upper ? heavier(turn) : WIDE_HEAVY) : WIDE;
  // A wall facing us stands as tall as it is; one turned away shows its rim alone.
  let tall = drop * wall;
  if (tall > WALL_MOST) tall = WALL_MOST;
  const face = heavy * climb + (gy < 0 && tall > heavy ? (tall - heavy) * ay : 0);
  if (h - base < face) kind = toSun < 0 ? LIT : DARK;
  else if (roof - h < (toSun > 0.4 ? 0.8 : toSun * 2) * (roof - base)) shaded = 2;
  if (shade !== 0 && shaded === 0) {
    // THE LONG SHADOWS: a sheet lies in the shade where the shadow stands as high as the next sheet up would.
    const stands = stood - roof;
    if (stands > 0) shaded = stands < SOFT * thin ? 1 : 2;
  }
  return (biome * TINTS + tintOf(low)) * PARTS + shaded * 3 + kind;
}

/** How a height goes from one side of a cell to the other, a cell: the middle of the two, but where one is far the steeper (a ridge, with other ground behind it) the gentler alone. */
const across = (before: number, after: number): number => {
  const p = before < 0 ? -before : before;
  const q = after < 0 ? -after : after;
  return p > 4 * q + 1e-5 && p > 0.01 ? after : q > 4 * p + 1e-5 && q > 0.01 ? before : (before + after) * 0.5;
};

/**
 * Clear land by day, land all round it: every cell's sheet, wall and shade. What `cellAt` says, its sums that are the block's own done once: its sheets are of one pair of steps
 * (nearly always; else false, and nothing is drawn), and the new edge's height is carried straight between them.
 */
function landBlock(v: PaperView, xs: number, xe: number, ys: number, ye: number, width: number, pixels: Uint32Array, l00: number, l10: number, l01: number, l11: number, least: number, highest: number): boolean {
  const whole = Math.floor(Math.min(l00, l10, l01, l11));
  // (Just over a whole step the thinner sheets are all there and just under it the thicker have not split yet: the same edges. So a block across it goes by the lower.)
  if (Math.max(l00, l10, l01, l11) > whole + 1.2) return false;
  const H = cH;
  const B = cB;
  const ink = INK;
  const { sunX, sunY, wall, part, sky, shade, dark, hazed } = K;
  const thin = POWER[whole + 20];
  const thick = thin * 2;
  const per1 = 1 / thick;
  const t00 = split(l00 - whole) * thin, t10 = split(l10 - whole) * thin, t01 = split(l01 - whole) * thin, t11 = split(l11 - whole) * thin;
  const forks = t00 > 0 || t10 > 0 || t01 > 0 || t11 > 0;
  const per = 1 / v.SN;
  if (least > NONE && shade !== 1) {
    // (Well inside one sheet, no wall near and no shadow's edge: one colour.)
    const n = (least * per1) | 0;
    const low = n * thick;
    const tMost = Math.max(t00, t10, t01, t11);
    const tLeast = Math.min(t00, t10, t01, t11);
    const climb = (highest - least) * 0.36 + (tMost - tLeast) * 0.36 + thin * 0.004;
    const upper = forks && least > low + tMost;
    if (upper || !forks || highest < low + tLeast) {
      const base = upper ? low + tMost : low;
      const roof = upper || !forks ? low + thick : low + tLeast;
      const tall = Math.min(WALL_MOST, thick * wall);
      const share = Math.min(0.8, 2 * climb * (Math.abs(sunX) + Math.abs(sunY)));
      if (least - base > climb * 1.1 * Math.max(WIDE_HEAVY, tall) && (shade === 2 || roof - highest > share * thick) && highest < roof) {
        const at = (B[ys * width + xs] * TINTS + tintOf(low)) * PARTS;
        let c = ink[dark < 1 ? at : at + shade * 3];
        if (c === 0) c = inkOf(v, dark < 1 ? at : at + shade * 3);
        if (dark < 1 && shade !== 0) c = cool(c, dark);
        if (hazed) c = v.veil(c, sky, part) | 0;
        fill(pixels, c, xs, xe, ys, ye, width);
        return true;
      }
    }
  }
  const keys = MEMO_AT;
  const memo = MEMO;
  const mine = nextBlock();
  const tx = (t10 - t00) * per;
  const ty = (t01 - t00) * per;
  const txy = (t11 - t10 - t01 + t00) * per * per;
  const slantX = (t10 - t00 + t11 - t01) * 0.5 * per;
  const slantY = (t01 - t00 + t11 - t10) * 0.5 * per;
  const soft = SOFT * thin;
  for (let y = ys; y <= ye; y += 1) {
    const n = y - ys;
    let i = y * width + xs;
    let gap = t00 + ty * n;
    const gd = tx + txy * n;
    let stood = K.c0 + K.cy * n;
    const cd = K.cx + K.cxy * n;
    for (let x = xs; x <= xe; x += 1, i += 1, gap += gd, stood += cd) {
      const h = H[i];
      const gx = across(h - H[i - 1], H[i + 1] - h);
      const gy = across(h - H[i - width], H[i + width] - h);
      const m0 = (h * per1) | 0;
      const low = m0 * thick;
      const up = h - low;
      let from = up;
      let ax = gx < 0 ? -gx : gx;
      let ay = gy < 0 ? -gy : gy;
      const facing = gy < 0 ? ay : 0;
      let roof = low + thick;
      let base = low;
      let drop = thick - gap;
      let heavy = WIDE;
      if (gap > 0 && up >= gap) {
        from = up - gap;
        base = low + gap;
        drop = gap;
        const ex = gx - slantX;
        const ey = gy - slantY;
        ax = ex < 0 ? -ex : ex;
        ay = ey < 0 ? -ey : ey;
        if ((m0 * 2 + 1) % HEAVY === 0) heavy = heavier(gap / thin);
      } else {
        if (gap > 0) roof = low + gap;
        if ((m0 * 2) % HEAVY === 0) heavy = WIDE_HEAVY;
      }
      const climb = ax > ay ? ax + 0.4 * ay : ay + 0.4 * ax;
      const toSun = gx * sunX + gy * sunY;
      let tall = drop * wall;
      if (tall > WALL_MOST) tall = WALL_MOST;
      let at = (B[i] * TINTS + tintOf(low)) * PARTS;
      let shaded = 0;
      if (from < heavy * climb + (tall > heavy ? (tall - heavy) * facing : 0)) at += toSun < 0 ? LIT : DARK;
      else if (roof - h < (toSun > 0.4 ? 0.8 : toSun * 2) * (roof - base)) shaded = 2;
      if (shade !== 0 && shaded === 0) {
        const stands = stood - roof;
        if (stands > 0) shaded = stands < soft ? 1 : 2;
      }
      at += shaded * 3;
      const m = at & 15;
      const key = mine | at;
      let c = memo[m];
      if (keys[m] !== key) {
        // (Toward evening the shade is weaker: mixed as it is wanted.)
        const plain = dark < 1 ? at - shaded * 3 : at;
        c = ink[plain];
        if (c === 0) c = inkOf(v, plain);
        if (dark < 1 && shaded !== 0) c = cool(c, shaded === 1 ? dark * 0.5 : dark);
        if (hazed) c = v.veil(c, sky, part) | 0;
        keys[m] = key;
        memo[m] = c;
      }
      pixels[i] = c;
    }
  }
  return true;
}

/** A block with a coast in it or beside it, or the line into night over it, or some of its cells alone: every cell asks what lies round it. */
function mixedBlock(v: PaperView, xs: number, xe: number, ys: number, ye: number, s00: number, lowSun: boolean): void {
  const { GW, SN, x0, y0, width, height, sMu, pixels } = v;
  const H = cH;
  const B = cB;
  const { sunX, sunY, wall, part, sky, shade, dark, hazed } = K;
  const s10 = s00 + 1;
  const s01 = s00 + GW;
  const s11 = s01 + 1;
  const m00 = sMu[s00], m10 = sMu[s10], m01 = sMu[s01], m11 = sMu[s11];
  const wet = (cWet[s00] & 1) === 1;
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
      const fu = (x - bx) * per;
      const kw = x > 0 ? LAND[B[i - 1]] : 0;
      const ke = x + 1 < width ? LAND[B[i + 1]] : 0;
      const kn = y > 0 ? LAND[B[i - width]] : 0;
      const ks = y + 1 < height ? LAND[B[i + width]] : 0;
      const l = K.l0 + K.lx * (x - bx) + K.ly * (y - by) + K.lxy * (x - bx) * (y - by);
      const stood = K.c0 + K.cx * (x - bx) + K.cy * (y - by) + K.cxy * (x - bx) * (y - by);
      let at: number;
      if (WATER[biome] === 1) {
        at = biome * TINTS * PARTS;
        // THE COAST: the heaviest line of all, two cells of it, drawn on the water's side.
        if (kw + ke + kn + ks > 0 || (x > 1 && LAND[B[i - 2]] === 1) || (x + 2 < width && LAND[B[i + 2]] === 1) || (y > 1 && LAND[B[i - 2 * width]] === 1) || (y + 2 < height && LAND[B[i + 2 * width]] === 1)) at += DARK;
        else if (shade !== 0) {
          const stands = (wet ? (sOver[s00] * (1 - fu) + sOver[s10] * fu) * (1 - fv) + (sOver[s01] * (1 - fu) + sOver[s11] * fu) * fv : stood - Math.max(H[i], LIFT));
          if (stands > 0) at += stands < 0.001 ? 3 : 6;
        }
      } else {
        // (The same as `landBlock`'s, but that a slope is taken over land alone.)
        const h = H[i];
        const gx = ke === 1 ? (kw === 1 ? across(h - H[i - 1], H[i + 1] - h) : H[i + 1] - h) : kw === 1 ? h - H[i - 1] : 0;
        const gy = ks === 1 ? (kn === 1 ? across(h - H[i - width], H[i + width] - h) : H[i + width] - h) : kn === 1 ? h - H[i - width] : 0;
        at = cellAt(biome, h, gx, gy, l, stood, sunX, sunY, wall, shade, K.lx, K.ly);
      }
      const mu = lowSun ? (m00 + (m10 - m00) * fu) * (1 - fv) + (m01 + (m11 - m01) * fu) * fv : 1;
      const m = at & 15;
      const key = mine | at;
      let c = MEMO[m];
      if (mu < v.lowFrom || MEMO_AT[m] !== key) {
        const kind = at % 3;
        const shaded = ((at % PARTS) / 3) | 0;
        const from = dark < 1 ? at - shaded * 3 : at;
        c = INK[from];
        if (c === 0) c = inkOf(v, from);
        if (dark < 1 && shaded !== 0) c = cool(c, shaded === 1 ? dark * 0.5 : dark);
        if (mu < v.lowFrom) c = v.lowSun(c, biome, kind === LIT ? 2 : kind === DARK ? 0 : 1, mu, s00, fu, fv) | 0;
        if (hazed) c = v.veil(c, sky, part) | 0;
        MEMO_AT[m] = mu < v.lowFrom ? 0 : key;
        MEMO[m] = c;
      }
      pixels[i] = c;
    }
  }
}

/** How many of the cells right round a block are land (a cell off the picture is none). */
function landRound(xs: number, xe: number, ys: number, ye: number, width: number, height: number): number {
  const B = cB;
  const L = LAND;
  const x0 = xs < 0 ? 0 : xs;
  const x1 = xe < width ? xe : width - 1;
  let n = 0;
  if (ys > 0) for (let i = (ys - 1) * width + x0, k = i + x1 - x0; i <= k; i += 1) n += L[B[i]];
  if (ye + 1 < height) for (let i = (ye + 1) * width + x0, k = i + x1 - x0; i <= k; i += 1) n += L[B[i]];
  const y0 = ys < 0 ? 0 : ys;
  const y1 = ye < height ? ye : height - 1;
  if (xs > 0) for (let y = y0; y <= y1; y += 1) n += L[B[y * width + xs - 1]];
  if (xe + 1 < width) for (let y = y0; y <= y1; y += 1) n += L[B[y * width + xe + 1]];
  return n;
}
/** All of a block in one colour. */
function fill(pixels: Uint32Array, c: number, xs: number, xe: number, ys: number, ye: number, width: number): void {
  for (let y = ys; y <= ye; y += 1) for (let i = y * width + xs, k = i + xe - xs; i <= k; i += 1) pixels[i] = c;
}

/** Paint the ground of the cells (xs..xe, ys..ye) of the block whose first sample is `s00`. */
export function paperBlock(v: PaperView, xs: number, xe: number, ys: number, ye: number, s00: number): void {
  const { GW, SN, width, height, sMu, sPart, pixels } = v;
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
  if (wet && xe > xs && ((quick && shade !== 1) || night) && landRound(xs, xe, ys, ye, width, height) + landRound(xs - 1, xe + 1, ys - 1, ye + 1, width, height) === 0) {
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
  // (The sun's way, at every other sample each way. How much of a sheet the one above it shades goes by its height.)
  const n00 = s00 - ((s00 % GW) & 1) - (((s00 / GW) | 0) & 1) * GW;
  const cast = 1 / fallOf(middle) / Math.sqrt(Math.max(0.02, 1 - middle * middle));
  const per = 1 / SN;
  const l00 = sStep[s00], l10 = sStep[s10], l01 = sStep[s01], l11 = sStep[s11];
  K.sunX = sSunX[n00] * cast;
  K.sunY = sSunY[n00] * cast;
  K.l0 = l00;
  K.lx = (l10 - l00) * per;
  K.ly = (l01 - l00) * per;
  K.lxy = (l11 - l10 - l01 + l00) * per * per;
  K.c0 = sCast[s00] + LIFT;
  K.cx = (sCast[s10] - sCast[s00]) * per;
  K.cy = (sCast[s01] - sCast[s00]) * per;
  K.cxy = (sCast[s11] - sCast[s10] - sCast[s01] + sCast[s00]) * per * per;
  K.wall = sWall[s00];
  K.part = part;
  K.sky = sky;
  K.shade = shade;
  K.dark = dark;
  K.hazed = hazed;
  if (day && cWet[s00] === 2 && xs > 0 && ys > 0 && xe + 1 < width && ye + 1 < height && landRound(xs, xe, ys, ye, width, height) === 2 * (xe - xs + ye - ys + 2) && landBlock(v, xs, xe, ys, ye, width, pixels, l00, l10, l01, l11, cLow[s00], cHigh[s00])) return;
  mixedBlock(v, xs, xe, ys, ye, s00, lowSun);
}
