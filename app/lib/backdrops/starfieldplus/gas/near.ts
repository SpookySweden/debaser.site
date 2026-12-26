/**
 * INTO A GAS WORLD, near by: the clouds round one, to a cell. The view is worked out as a ring of columns, one for each cell's width of the compass: each asks only the clouds that lie
 * that way, and keeps the nearest at each cell. The ring is kept and looked up,
 * each cell moved as the camera has moved since (it knows how far off it is), while the next is made behind it, a few columns a picture, all from one place and moment.
 * What there is: heaps of round heads, as clouds are, set down where the grown air (`skin.ts`) has cloud and as high as it says: a first deck broken into heaps and gaps, clear air, a
 * second deck, clear air, the last; and thunder towers from the last one up through both. Each head is a ball whose skin the stirred air roughens, lit by how it faces the sun.
 */
import type { GasLook } from './looks';
import { LEVELS, TOWER_GRID, WINDOW, lot as draw, type Skin } from './skin';
import { DEEP } from './way';

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);
const LESS = new Float32Array(2050);
for (let n = 0; n < 2050; n += 1) LESS[n] = Math.exp(-n / 256);
export const less = (x: number): number => (x <= 0 ? 1 : x >= 8 ? 0 : LESS[(x * 256) | 0]);

/** The ring reaches from so far up to so far down (tangents), and from the first distance to the last, each a step farther by this share. */
const UP = 0.95, DOWN = 1.95;
const FIRST = DEEP * 0.16, STEP = 1.021, STEPS = 218;
export const FAR = new Float32Array(STEPS + 1);
for (let n = 0; n <= STEPS; n += 1) FAR[n] = FIRST * STEP ** n;
export const NEAR_ENDS = FAR[STEPS];
export const NONE = 255;
/**
 * JOIN: how far off (radii) near clouds are told from `height` over the tops: as far as one of their heads is a few cells high, and none at all from some three and a half decks' depths up.
 * On the way there they go over into the tops as seen from afar: first each head SINKS into its deck (`sunkAt`: lower, flatter, and of the deck's own tone and light), and a little behind
 * that the two colours of a cell go over into one another evenly (`draw.ts`, MIX). So nothing ever hangs half gone where it stood.
 */
export const toldTo = (height: number, focal: number): number => { const c = clamp01((3.55 - height / DEEP) / 1.95); return DEEP * 0.04 * focal * c * (2 - c); };
/** From which share of that on the near clouds go over into the tops, and over how much more of it. Past both nothing of them is seen, so nothing is made there (a storm's wall alone). */
export const SURE = 0.37, GOES = 0.3;
/** How far a head `far` off is sunk into its deck (0 to 1), near clouds being told as far as `told`. */
const sunkAt = (far: number, told: number): number => { const c = clamp01((far / Math.max(1e-9, told) - 0.28) / 0.38); return c * c * (3 - 2 * c); };
/** How many steps of light an ink has (each cell takes the one under or over its own, by the pattern). */
export const TONES = 13;

/**
 * One stretch of a ring, column after column, `r1 - r0` cells each. Four numbers a cell of it are one buffer, so that a helper thread hands it over as it is, without a copy.
 */
export type Stretch = {
  ink: Uint32Array;
  /** The two tones its light lies between, as they are drawn, and which share of the cells takes the lighter. */
  low: Uint32Array; light: Uint32Array; part: Uint8Array;
  /** How far off each cell is (`FAR`'s number; `NONE`: nothing near). */
  step: Uint8Array;
};
export const STRETCH_BYTES = 14;
export const stretchIn = (buffer: ArrayBuffer, n: number): Stretch => ({ ink: new Uint32Array(buffer, 0, n), low: new Uint32Array(buffer, n * 4, n), light: new Uint32Array(buffer, n * 8, n), part: new Uint8Array(buffer, n * 12, n), step: new Uint8Array(buffer, n * 13, n) });
/** A ring: all of it seen from one place at one moment (`height`, `x`, `y`: the camera's), `cols` columns from `c0`, rows `r0` to `r1`; the first `cut` columns are in the one stretch, the others in the other. */
export type Ring = {
  of: Skin | null; focal: number; round: number; height: number; x: number; y: number; c0: number; cols: number; cut: number; r0: number; r1: number; a: Stretch; b: Stretch;
};

export type NearSight = {
  skin: Skin; look: GasLook; ink: Float32Array; focal: number;
  /** The picture's own focal length, where the ring is a coarser one (`toldTo` goes by that). */
  sees?: number;
  /** How far the near clouds have come (`draw.ts` GasView). */
  comes?: number; comesIn?: number;
  /** The camera: its height over the middle top, its place on the map, and the map's squares a radian east and north. */
  height: number; x: number; y: number; perEast: number; perNorth: number;
  /** The sun as seen from there: up, east and north; its colour; how much day there is. */
  sunUp: number; sunE: number; sunN: number; sun: readonly [number, number, number]; day: number;
  /** The page's black: nothing is drawn under it. */
  black: readonly [number, number, number];
  /** The finest level that may be read. */
  finest: number;
};

/** Which rows a ring needs for tangents `highest` to `lowest`. */
export const rowOf = (focal: number, up: number): number => (UP - up) * focal;
export const topRow = (focal: number, highest: number): number => Math.max(0, Math.floor((UP - highest) * focal));
export const endRow = (focal: number, lowest: number): number => Math.min(Math.ceil((UP + DOWN) * focal), Math.ceil((UP - lowest) * focal) + 1);
/** The stretch at hand: what it is seen from, its first column, its rows, and where it is put. */
let seen: NearSight, at0 = 0, rowA = 0, rowB = 0, into: Stretch;
/** Begins a stretch of `many` columns from `c0`, rows `r0` to `r1`: sets down the clouds that lie that way. Then `column` by `column`; or all at once (`stretch`). */
export function begin(s: NearSight, c0: number, many: number, r0: number, r1: number, out: Stretch): void {
  seen = s; at0 = c0; rowA = r0; rowB = r1; into = out;
  gather(s, c0, c0 + many - 1);
}
export function stretch(s: NearSight, c0: number, many: number, r0: number, r1: number, out: Stretch): void {
  begin(s, c0, many, r0, r1, out);
  for (let n = 0; n < many; n += 1) column(n);
}
/** How many columns go round. */
export const ringRound = (focal: number): number => Math.max(64, Math.round((Math.PI * 2 * focal) / 8) * 8);

/**
 * Where in a ring to look for what is seen along each line of the net: its column `cols` (counted on, not rolled round; `per` of the ring's to one of theirs) and tangent `ups`, the camera
 * having moved since by `east`, `north` and `rise` (in radii; `e`, `n`: which way each line goes over the ground). Column and row into `outC` and `outR`, how far off it is into `outF`
 * (0: nothing there). What is near has moved the farther: twice asked is near enough. Over tangent `clears` there is nothing at all. (One loop, and nothing handed about: ten thousand lines a picture.)
 */
export function lookAll(it: Readonly<Ring>, many: number, cols: Float32Array, per: number, ups: Float32Array, e: Float32Array, n: Float32Array, east: number, north: number, rise: number, clears: number, outC: Float32Array, outR: Float32Array, outF: Float32Array): void {
  const { focal, round, c0, cut, r0, r1, a, b } = it, wide = it.cols, tall = r1 - r0;
  for (let g = 0; g < many; g += 1) {
    const c = cols[g] * per, t = ups[g];
    if (t > clears) { outC[g] = c; outR[g] = 0; outF[g] = 0; continue; }
    const ahead = east * e[g] + north * n[g], aside = east * n[g] - north * e[g];
    let lc = c, lr = (UP - t) * focal, off = 0;
    if (wide > 0) for (let k = 0; k < 3; k += 1) {
      // (Steeper up or down than it goes: its last row. It is made with room for what is foretold; this is for a hand that surprises it.)
      let row = Math.floor(lr), col = Math.floor(lc) - c0;
      row = row < r0 ? r0 : row >= r1 ? r1 - 1 : row;
      if (k === 2 && (lr < r0 || lr >= r1)) lr = lr < r0 ? r0 : r1 - 0.01;
      // (Past what it holds there is nothing to say: the tops are drawn there as from afar.)
      if (col < 0) col += round; else if (col >= round) col -= round;
      if (col < 0 || col >= wide) { off = 0; break; }
      const q = col < cut ? a.step[col * tall + row - r0] : b.step[(col - cut) * tall + row - r0], far = q === NONE ? NEAR_ENDS : FAR[q];
      off = q === NONE ? 0 : far;
      if (k === 2) break;
      const was = far + ahead > far * 0.3 ? far + ahead : far * 0.3, nc = c + (aside / was / TAU) * round, nr = (UP - (t * far + rise) / was) * focal, still = Math.abs(nc - lc) + Math.abs(nr - lr) < 0.3;
      lc = nc; lr = nr;
      // (It has found its place: asked again it would say the same.)
      if (still && nr >= r0 && nr < r1) break;
    }
    outC[g] = lc; outR[g] = lr; outF[g] = off;
  }
}
/**
 * The same where the camera is NOT where the ring was made for (the hand turned the wheel a moment ago): by as much as `bent` cells for what is nearest, `least` off (radii). Asked twice only,
 * a line that ends on the far side of a cloud's edge found now the one, now the other: torn rims, and rings round every head. So each line is followed from near to far, by some two cells a
 * hop: the first thing that stands where the line then is, is what is seen; and what is thinner than the hop is passed behind.
 */
export function followAll(it: Readonly<Ring>, many: number, cols: Float32Array, per: number, ups: Float32Array, e: Float32Array, n: Float32Array, east: number, north: number, rise: number, clears: number, outC: Float32Array, outR: Float32Array, outF: Float32Array, bent: number, least: number): void {
  const { focal, round, c0, cut, r0, r1, a, b } = it, wide = it.cols, tall = r1 - r0, hops = Math.max(2, Math.min(12, Math.ceil(bent / 2))), turn = round / TAU;
  for (let g = 0; g < many; g += 1) {
    const c = cols[g] * per, t = ups[g];
    let lc = c, lr = (UP - t) * focal, off = 0;
    if (t <= clears && wide > 0) {
      const ahead = east * e[g] + north * n[g], aside = east * n[g] - north * e[g];
      let before = least * 0.6, behindC = c, behindR = lr, behindD = 0, k = 0;
      for (; k <= hops; k += 1) {
        const far = k === hops ? 1e6 : (least * hops) / (hops - k), was = far + ahead > far * 0.3 ? far + ahead : far * 0.3;
        lc = c + (aside / was) * turn; lr = (UP - (t * far + rise) / was) * focal;
        let row = Math.floor(lr), col = Math.floor(lc) - c0;
        row = row < r0 ? r0 : row >= r1 ? r1 - 1 : row;
        if (col < 0) col += round; else if (col >= round) col -= round;
        if (col < 0 || col >= wide) continue;
        // (The nearest of four cells: a veil is but some of its cells, and lines that hit it by turns combed it out in bristles.)
        const { step } = col < cut ? a : b, o = (col < cut ? col : col - cut) * tall + (row < r0 + 1 ? 0 : row > r1 - 3 ? Math.max(0, tall - 4) : row - r0 - 1);
        let q = step[o];
        if (step[o + 1] < q) q = step[o + 1];
        if (step[o + 2] < q) q = step[o + 2];
        if (step[o + 3] < q) q = step[o + 3];
        const d = q === NONE ? 1e6 : FAR[q];
        if (d > behindD) { behindD = d; behindC = lc; behindR = lr; }
        if (d <= was && (d >= before * 0.8 || q === NONE)) { off = d; break; }
        before = was;
      }
      if (off === 0) { lc = behindC; lr = behindR; off = behindD; }
      if (off >= 1e6) off = 0;
      else if (off > 0) {
        // (Between two hops: by its own distance.)
        const was = off, far = off - ahead > off * 0.3 ? off - ahead : off * 0.3, nc = c + (aside / was) * turn, nr = (UP - (t * far + rise) / was) * focal;
        const row = Math.floor(nr);
        let col = Math.floor(nc) - c0;
        if (col < 0) col += round; else if (col >= round) col -= round;
        if (col >= 0 && col < wide && row >= r0 && row < r1) { const q = col < cut ? a.step[col * tall + row - r0] : b.step[(col - cut) * tall + row - r0]; if (q !== NONE && Math.abs(FAR[q] - off) < off * 0.12) { lc = nc; lr = nr; off = FAR[q]; } }
      }
      lr = lr < r0 ? r0 : lr > r1 - 0.01 ? r1 - 0.01 : lr;
    }
    outC[g] = lc; outR[g] = lr; outF[g] = off;
  }
}
const TAU = Math.PI * 2;

let cells: Uint8Array = new Uint8Array(0), overs: Uint8Array = cells, cx0 = 0, cy0 = 0, scale = 1, windowed = false, mapW = 1, mapH = 1;
function read(x: number, y: number): number {
  const xi = Math.floor((x + 0.5) * scale), yi = Math.floor((y + 0.5) * scale);
  if (windowed) {
    // (Past the window's edge: its own edge, never what is rolled in from the other side.)
    const a = xi < cx0 ? cx0 : xi >= cx0 + WINDOW ? cx0 + WINDOW - 1 : xi, b = yi < cy0 ? cy0 : yi >= cy0 + WINDOW ? cy0 + WINDOW - 1 : yi;
    return ((b & (WINDOW - 1)) * WINDOW + (a & (WINDOW - 1))) << 2;
  }
  return ((yi < 0 ? 0 : yi >= mapH ? mapH - 1 : yi) * mapW + (xi & (mapW - 1))) << 2;
}
function level(skin: Skin, l: number, x: number, y: number, room: number): number {
  let n = Math.min(l, LEVELS);
  for (; n > 0; n -= 1) {
    const lv = skin.levels[n];
    if (lv === undefined) continue;
    const s = 1 << n;
    if ((x - room) * s >= lv.x && (x + room) * s < lv.x + WINDOW && (y - room) * s >= lv.y && (y + room) * s < lv.y + WINDOW) { cells = lv.cells; overs = lv.tops; cx0 = lv.x; cy0 = lv.y; scale = s; windowed = true; return n; }
  }
  cells = skin.levels[0].cells; overs = skin.levels[0].tops; scale = 1; windowed = false; mapW = skin.air.w; mapH = skin.air.h;
  return 0;
}

/** A first-deck head's top for how high its square stands, and how much of a cloud is there at all: in DEEP. */
export const topOf = (ice: number): number => -0.2 + (ice / 255) * 0.42;
export const bodyOf = (ice: number, low: number): number => (ice - 96 + (140 - low) * 1.15) / 70;

/** How far a head's swellings can stand out over its round, squared; and how far that is from its middle, in its own widths. (Asked less far, a head that swells there ended in a straight edge.) */
const MOST_ROUGH = 0.68, STANDS = 1.297;
/** The heads round one now: how far, which way (in columns), how wide, how high, how flat, and what they are made of. */
const MOST = 9000;
const pFar = new Float32Array(MOST), pWay = new Float32Array(MOST), pWide = new Float32Array(MOST), pHigh = new Float32Array(MOST), pFlat = new Float32Array(MOST), pHalf = new Float32Array(MOST), pSeed = new Float32Array(MOST);
const pIce = new Float32Array(MOST), pDust = new Float32Array(MOST), pLit = new Float32Array(MOST), pKind = new Uint8Array(MOST), pSunk = new Float32Array(MOST);
let heads = 0;
/** How far near clouds are told in the ring that is made (`toldTo`, in DEEP). */
let told = 1;
/** For each column of a stretch of the ring, the heads that lie across it (chained). */
let first = new Int32Array(0), chain = new Int32Array(0), owner = new Int32Array(0), links = 0;

/** Sets down every head within sight, of the columns `from` to `to`, a stretch of ground at a time. All lengths here are in DEEP, which is a square of the map. */
function gather(s: NearSight, from: number, to: number): void {
  heads = 0;
  const { skin } = s, kx = 1 / (s.perEast * DEEP), ky = 1 / (s.perNorth * DEEP);
  const mid = (from + to) / 2, half = (to - from) / 2 + 2, round = ringRound(s.focal), perTurn = round / (Math.PI * 2);
  const flat = Math.max(0.12, Math.hypot(s.sunE, s.sunN)), lx = (s.sunE / flat) * DEEP * s.perEast, ly = -(s.sunN / flat) * DEEP * s.perNorth, falls = Math.max(0.16, s.sunUp) / flat;
  const camera = s.height / DEEP;
  told = (toldTo(s.height, s.sees ?? s.focal) * (s.comes ?? 1)) / DEEP;
  /** One head at (`e` east, `n` north), as wide as `r`, its middle `z` high. */
  const put = (e: number, n: number, r: number, z: number, thin: number, kind: number, ice: number, dust: number, lit: number, seed: number): void => {
    const far = Math.sqrt(e * e + n * n);
    // (One hangs in clear air: a head that would close over the eye is a smaller one.)
    const room = Math.sqrt(far * far + (z - camera) * (z - camera)) - 0.42;
    if (r > room) r = room;
    if (r < 0.05 || heads >= MOST) return;
    let way = Math.atan2(e, n) * perTurn - mid;
    way -= Math.round(way / round) * round;
    const wide = far > r ? Math.asin(Math.min(1, (r * STANDS) / far)) * perTurn : round / 2;
    if (Math.abs(way) - wide > half) return;
    const p = heads;
    heads += 1;
    // JOIN: far off a head goes down into its deck, and takes the tone the deck has there from afar. (A storm's wall is told from any distance: only the camera's height sinks it.)
    const sunk = sunkAt(kind === 6 ? Math.min(far, WALL_NEAR) : far, told);
    if (sunk > 0) {
      z -= Math.max(0, z + r * thin - 0.02) * sunk; thin *= 1 - 0.55 * sunk;
      const o = read(s.x + e / kx, s.y - n / ky);
      ice += ((overs.length > 0 ? overs[o >> 2] : Math.min(255, cells[o] + cells[o + 3] * 0.35)) - ice) * sunk;
    }
    pSunk[p] = sunk;
    pFar[p] = far; pWay[p] = way + mid; pWide[p] = r; pHigh[p] = z; pFlat[p] = thin; pHalf[p] = wide; pSeed[p] = seed; pIce[p] = ice; pDust[p] = dust; pLit[p] = lit; pKind[p] = kind;
  };
  /** What stands between a place and the sun: 0 nothing, 1 a tower. */
  const shaded = (x: number, y: number, z: number): number => {
    let most = 0;
    for (let k = 1; k <= 3; k += 1) {
      const d = k * 0.6, q = read(x + lx * d, y + ly * d), t = cells[q + 3], stands = t > TOWER_FROM ? 0.1 + ((t - TOWER_FROM) / (255 - TOWER_FROM)) * 0.8 : -0.2 + topOf(cells[q]) * 0.6;
      most = Math.max(most, clamp01((stands - z - d * falls) * 4));
    }
    return most;
  };
  const l = Math.min(3, Math.floor(s.finest)), ends = Math.min(NEAR_ENDS / DEEP, told * (SURE + GOES) + 1);
  const grid = (size: number, reach: number, salt: number, each: (x: number, y: number, e: number, n: number, i: number, j: number) => void): void => {
    const i0 = Math.floor((s.x - reach / kx) / size), i1 = Math.ceil((s.x + reach / kx) / size), j0 = Math.floor((s.y - reach / ky) / size), j1 = Math.ceil((s.y + reach / ky) / size);
    for (let j = j0; j <= j1; j += 1) for (let i = i0; i <= i1; i += 1) {
      const x = (i + 0.15 + 0.7 * draw(i, j, salt)) * size, y = (j + 0.15 + 0.7 * draw(i, j, salt + 1)) * size;
      const e = (x - s.x) * kx, n = -(y - s.y) * ky;
      if (e * e + n * n < reach * reach) each(x, y, e, n, i, j);
    }
  };
  level(skin, l, s.x, s.y, 14);
  // The last deck, and the second, as wide low heads side by side.
  if (camera < 3) grid(1.25, Math.min(ends, 9), 11, (x, y, e, n, i, j) => { const o = read(x, y), low = cells[o + 2]; put(e, n, 1.1 + 0.35 * draw(i, j, 13), -1.12 + (low / 255) * 0.12, 0.3, 3, 255 - low, cells[o + 1], 0.75, draw(i, j, 14)); });
  grid(0.92, ends, 21, (x, y, e, n, i, j) => {
    const o = read(x, y), low = cells[o + 2];
    if (low < 84) return;
    const over = bodyOf(cells[o], low) > 0.2 ? 0.5 : 1, z = -0.66 + (low / 255) * 0.14;
    put(e, n, (0.5 + 0.35 * draw(i, j, 23)) * (0.7 + 0.3 * clamp01((low - 84) / 60)), z, 0.42, 2, low, cells[o + 1], over * (1 - 0.45 * shaded(x, y, z)), draw(i, j, 24));
  });
  // The first deck: great heads, and smaller ones on their shoulders where one is near enough to tell.
  grid(0.74, ends, 31, (x, y, e, n, i, j) => {
    const o = read(x, y), ice = cells[o], body = bodyOf(ice, cells[o + 2]);
    if (body <= 0) return;
    const r = (0.36 + 0.3 * draw(i, j, 33)) * Math.sqrt(0.25 + 0.75 * Math.min(1, body)), z = topOf(ice) - r * 0.72 + 0.06 * draw(i, j, 34), lit = 1 - 0.5 * shaded(x, y, z);
    const dust = cells[o + 1];
    put(e, n, r, z, 0.8, 1, ice, dust, lit, draw(i, j, 35));
    if (e * e + n * n < 42) for (let k = 0; k < 3; k += 1) {
      const a = draw(i, j, 40 + k) * 6.283, u = 0.35 + 0.5 * draw(i, j, 50 + k), q = r * (0.36 + 0.24 * draw(i, j, 60 + k));
      put(e + Math.cos(a) * r * u, n + Math.sin(a) * r * u, q, z + r * 0.8 * Math.sqrt(1 - u * u), 0.92, 1, ice + 14, dust, lit, draw(i, j, 70 + k));
    }
  });
  // Thunder towers, from the last deck up through the others, each heap leaning a little on the one under it, and spread out at the top where it can rise no higher.
  grid(TOWER_GRID, ends, 81, (x, y, e, n, i, j) => {
    const o = read(x, y), t = cells[o + 3];
    if (t <= TOWER_FROM) return;
    const strong = clamp01((t - TOWER_FROM) / (255 - TOWER_FROM)), top = 0.16 + 0.62 * strong + 0.16 * draw(i, j, 83), r0 = 0.36 + 0.22 * strong + 0.12 * draw(i, j, 84), ice = cells[o], dust = cells[o + 1], deck = topOf(ice);
    // (It is white where its fresh ice has risen clear of the deck; down in it, it is of the deck's own stuff. White all the way down it showed as pale scraps between the heads it stands among.)
    const fresh = (z: number): number => { const f = clamp01((z - deck) / 0.28 + 0.45); return f * f * (3 - 2 * f); };
    let z = -0.92, a = draw(i, j, 85) * 6.283, ce = e, cn = n;
    for (let k = 0; k < 9 && z < top; k += 1) {
      const up = clamp01((z + 0.92) / (top + 0.92)), r = r0 * (1.08 - 0.62 * up + 0.42 * clamp01((up - 0.72) / 0.28)) * (0.85 + 0.3 * draw(i, j, 90 + k));
      const under = z < -0.25 ? 0.7 : 1, lit = under * (1 - 0.35 * (z > 0 ? 0 : shaded(x, y, z)));
      const f = fresh(z);
      put(ce, cn, r, z, 0.9, 4, ice + (205 + 45 * up - ice) * f, dust * (1 - 0.55 * f), lit, draw(i, j, 100 + k));
      for (let q = 0; q < 4; q += 1) {
        const w = a + q * 1.57 + draw(i, j, 110 + k * 5 + q), b = r * (0.42 + 0.22 * draw(i, j, 150 + k * 5 + q));
        const zq = z + r * (0.7 * draw(i, j, 190 + k * 5 + q) - 0.2), g = fresh(zq);
        put(ce + Math.cos(w) * r * 0.78, cn + Math.sin(w) * r * 0.78, b, zq, 0.95, 4, ice + (210 + 40 * up - ice) * g, dust * (1 - 0.55 * g), lit, draw(i, j, 230 + k * 5 + q));
      }
      z += r * 0.78; a += 1.1;
      ce += Math.cos(a) * r * 0.16; cn += Math.sin(a) * r * 0.16;
    }
  });
  // A great storm's wall: where the grown air turns hard against the ball's turning a front stands, heap on heap, twice as high as any tower, and seen from farther than all else.
  const { cells: map, w: mw, h: mh } = skin.air;
  grid(1.3, WALL_SEEN, 401, (x, y, e, n, i, j) => {
    const xi = Math.floor(x) & (mw - 1), yi = Math.max(0, Math.min(mh - 1, Math.floor(y))), storm = map[(yi * mw + xi) * 4 + 2];
    const rim = 1 - Math.abs(storm - 168) / 20;
    if (rim <= 0) return;
    const dust = map[(yi * mw + xi) * 4 + 1], top = 0.25 + 1.35 * rim;
    for (let z = -0.5, k = 0; z < top; k += 1) {
      const r = 0.85 - 0.22 * clamp01(z / top) + 0.2 * draw(i, j, 405 + k);
      put(e + (draw(i, j, 420 + k) - 0.5) * 0.7, n + (draw(i, j, 440 + k) - 0.5) * 0.7, r, z, 0.8, 6, 150 + 70 * clamp01(z / top), dust, 1, draw(i, j, 460 + k));
      z += r * 0.8;
    }
  });
  // Veils: thin high ice the wind has drawn out from the heads, over the gaps.
  grid(2.1, Math.min(ends, 8), 301, (x, y, e, n, i, j) => {
    const o = read(x, y);
    if (draw(i, j, 303) > 0.45 || cells[o + 2] < 105) return;
    const z = 0.02 + 0.3 * draw(i, j, 304);
    for (let k = -2; k <= 2; k += 1) put(e + k * 0.52, n + 0.16 * Math.sin(k * 1.3 + i), 0.55 - 0.09 * Math.abs(k), z + 0.02 * k, 0.13, 5, 225, cells[o + 1] * 0.3, 1.05, draw(i, j, 305 + k));
  });
  // Each column's own list, the nearest first (what stands before it says how much of the rest needn't be asked).
  sorted();
  const many = to - from + 1;
  if (first.length < many) first = new Int32Array(many + 64);
  first.fill(-1, 0, many);
  links = 0;
  for (let n = heads - 1; n >= 0; n -= 1) {
    const p = order[n], a = Math.max(from, Math.floor(pWay[p] - pHalf[p])), b = Math.min(to, Math.ceil(pWay[p] + pHalf[p]));
    if (links + b - a + 1 > chain.length) { const size = Math.max(65536, (links + b - a + 1) * 2), c = new Int32Array(size), d = new Int32Array(size); c.set(chain); d.set(owner); chain = c; owner = d; }
    for (let c = a; c <= b; c += 1) { chain[links] = first[c - from]; owner[links] = p; first[c - from] = links; links += 1; }
  }
}
/** The heads by how far off they are, in some hundreds of drawers (near enough, and no sorting). */
const order = new Uint16Array(MOST), drawer = new Uint16Array(MOST), filled = new Uint32Array(514);
function sorted(): void {
  filled.fill(0);
  for (let p = 0; p < heads; p += 1) { const d = Math.min(511, (pFar[p] * 28) | 0); drawer[p] = d; filled[d + 1] += 1; }
  for (let d = 1; d < 513; d += 1) filled[d] += filled[d - 1];
  for (let p = 0; p < heads; p += 1) { order[filled[drawer[p]]] = p; filled[drawer[p]] += 1; }
}
/** How far off a storm's wall is seen (in DEEP); then the ball's bend hides it. */
const WALL_SEEN = 17;
/** How strong a square's tower must be for one to stand there (its fourth number). */
export const TOWER_FROM = 40;

/** Which cells of a thin edge are seen past: an even scatter, 8 by 8. */
const FRAY = Float32Array.from({ length: 64 }, (_, n) => { const x = n & 7, y = n >> 3, a = x ^ y; return ((((a & 1) << 5) | ((y & 1) << 4) | ((a & 2) << 2) | ((y & 2) << 1) | ((a & 4) >> 1) | ((y & 4) >> 2)) + 0.5) / 64; });
/**
 * A cloud's own relief: round swellings of three sizes heaped on one another, a square of 256 that meets itself on every side. Three numbers a place: how it leans across and up (128: not at
 * all), and how high it stands (0: a crease between two swellings).
 */
const HEAP = 256;
let heap: Uint8Array | null = null;
function heapOf(): Uint8Array {
  if (heap !== null) return heap;
  const high = new Float32Array(HEAP * HEAP);
  for (const [k, [size, strong]] of ([[32, 1], [16, 0.5], [8, 0.26]] as const).entries()) {
    const one = new Float32Array(HEAP * HEAP), many = HEAP / size;
    for (let j = 0; j < many; j += 1) for (let i = 0; i < many; i += 1) for (let q = 0; q < 2; q += 1) {
      const x = (i + draw(i, j, 500 + k * 9 + q)) * size, y = (j + draw(i, j, 520 + k * 9 + q)) * size, r = size * (0.5 + 0.42 * draw(i, j, 540 + k * 9 + q));
      for (let b = Math.ceil(y - r); b <= y + r; b += 1) for (let a = Math.ceil(x - r); a <= x + r; a += 1) {
        const d = 1 - ((a - x) * (a - x) + (b - y) * (b - y)) / (r * r), o = ((b & (HEAP - 1)) << 8) | (a & (HEAP - 1));
        if (d > 0) { const z = Math.sqrt(d) * r; if (z > one[o]) one[o] = z; }
      }
    }
    for (let n = 0; n < one.length; n += 1) high[n] += one[n] * (0.35 + 0.65 * strong);
  }
  const out = new Uint8Array(HEAP * HEAP * 3), byte = (v: number): number => Math.max(0, Math.min(255, Math.round(v)));
  for (let b = 0; b < HEAP; b += 1) for (let a = 0; a < HEAP; a += 1) {
    const at = (x: number, y: number): number => high[((y & (HEAP - 1)) << 8) | (x & (HEAP - 1))], o = ((b << 8) | a) * 3;
    out[o] = byte(128 - (at(a + 1, b) - at(a - 1, b)) * 32); out[o + 1] = byte(128 - (at(a, b + 1) - at(a, b - 1)) * 32); out[o + 2] = byte((at(a, b) - 12) * 8);
  }
  return (heap = out);
}
/** How far a head's skin stands out over its round at each place of the square: its own swellings, and the stirred air. One number a place, kept for the air it was made of. */
let relief = new Float32Array(0), reliefOf: Uint8Array | null = null;
/**
 * The same `FINER` times as fine, evenly between the places, column after column (a head's cells are asked downward), in steps of 1/`DEEPLY`: for a head so wide (`LARGE` cells and over) that a
 * place of the square is more than a cell. Read place by place its edge was blocks, upright and level runs of some 14 cells.
 */
const LARGE = 46, FINER = 4, SIDE = HEAP * FINER, DEEPLY = 40000;
let smooth = new Int16Array(0);
function reliefFor(tile: Uint8Array): Float32Array {
  if (reliefOf === tile) return relief;
  const heaped = heapOf();
  relief = Float32Array.from({ length: HEAP * HEAP }, (_, q) => (tile[q << 1] - 128) * 0.0025 + (heaped[q * 3 + 2] - 150) * 0.0034);
  smooth = new Int16Array(SIDE * SIDE);
  for (let x = 0; x < SIDE; x += 1) {
    // (In the middle of each finer place.)
    const fx = (x + 0.5) / FINER, a = Math.floor(fx) & 255, b = (a + 1) & 255, u = fx - Math.floor(fx);
    for (let y = 0; y < SIDE; y += 1) {
      const fy = (y + 0.5) / FINER, c = (Math.floor(fy) & 255) << 8, d = (c + 256) & 0xff00, v = fy - Math.floor(fy), up = relief[c | a] + (relief[c | b] - relief[c | a]) * u, down = relief[d | a] + (relief[d | b] - relief[d | a]) * u;
      smooth[x * SIDE + y] = Math.round((up + (down - up) * v) * DEEPLY);
    }
  }
  reliefOf = tile;
  return relief;
}
const smoothly = (x: number, y: number): number => smooth[(((x * FINER) | 0) & (SIDE - 1)) * SIDE + (((y * FINER) | 0) & (SIDE - 1))] / DEEPLY;
/**
 * From how deep in its ball outward (`e`) a head's skin is the one it has there all the way out along the same line from its middle: so what stands out hangs together with the head. Read cell by
 * cell, a swelling beyond a crease stood over the crown by itself: loose white specks. (Deeper than this it hides enough by its ball alone to be drawn.)
 */
const RIM = 0.34;
/** How far round a ball a place on its disc lies, for its distance from the middle, squared (64 steps): what is on it crowds together toward its edge. */
const BEND = Float32Array.from({ length: 66 }, (_, n) => { const d = Math.sqrt(Math.min(1, n / 64)); return d < 0.05 ? 1 : (Math.asin(d) / d) * (1 + 0.25 * d * d); });
/** All that is met along each row of the column at hand. The nearest cloud, and the next behind it: how far off, whose head, where on its ball. */
const near = new Float32Array(2600), who = new Int32Array(2600), side = new Float32Array(2600), over = new Float32Array(2600);
const back = new Float32Array(2600), who2 = new Int32Array(2600), side2 = new Float32Array(2600), over2 = new Float32Array(2600);
/**
 * How much of each there is (1 and over: it hides all; under that a thin edge), and how deep the line goes into its ball (0 at the edge, 1 through the middle). `last`: how far off the one
 * behind the next is, as far as it was met. `shut`: nothing is seen through the nearest there, nor does light come through it, so what stands behind needn't be known.
 */
const much = new Float32Array(2600), edge = new Float32Array(2600), much2 = new Float32Array(2600), edge2 = new Float32Array(2600), last = new Float32Array(2600), shut = new Uint8Array(2600);
/** And how much all that was met there hides together. */
const inAll = new Float32Array(2600);
/** The veils, apart from the clouds: how far off the nearest is, whose it is, and how much all of them hide. */
const veil = new Float32Array(2600), whose = new Int32Array(2600), veils = new Float32Array(2600);
/**
 * How deep into a head one still sees past it, and how deep light still comes through (as shares of its disc). A far one is a few cells wide: there both go as many CELLS deep as they must
 * to be told, or its edge is one white line.
 */
const softOf = (cells: number): number => (cells > 21 ? 0.24 : cells < 12.5 ? 0.4 : 5 / cells), glowOf = (cells: number): number => (cells > 28 ? 0.45 : cells < 21 ? 0.6 : 12.6 / cells);
/** (One very near is torn less: its frays, many cells wide each, hung down from it as straight strips.) */
const tornAt = (far: number): number => (far > 1.4 ? 1 : far < 0.5 ? 0.36 : far / 1.4);
/** Head `p` stands in this row, `deep` off: `m` of it, the line `e` deep in its ball. */
function stands(row: number, p: number, deep: number, u: number, v: number, m: number, e: number, glow: number, fray: number): void {
  inAll[row] = m >= 1 ? 1 : 1 - (1 - inAll[row]) * (1 - m);
  if (deep < near[row]) {
    // (What was nearest is the next now; where that is thin itself, some cells of it are seen past.)
    if (much[row] >= fray || back[row] > 1e8) { last[row] = back[row]; back[row] = near[row]; who2[row] = who[row]; side2[row] = side[row]; over2[row] = over[row]; much2[row] = much[row]; edge2[row] = edge[row]; }
    near[row] = deep; who[row] = p; side[row] = u; over[row] = v; much[row] = m; edge[row] = e; shut[row] = m >= 1 && e >= glow ? 1 : 0;
    // (One too thin for this cell of the scatter is kept as long as there is no better: not knowing of it, the edge before it was lit as if only sky were behind, white hatches among the clouds.)
  } else if (shut[row] === 0 && (back[row] > 1e8 || (m >= fray && (deep < back[row] || much2[row] < fray)))) { last[row] = back[row]; back[row] = deep; who2[row] = p; side2[row] = u; over2[row] = v; much2[row] = m; edge2[row] = e; }
}
/** How light each of the tones' steps is, 0 to 255; and how much is seen through so much air (of what one sees through at all), from a table. */
const STEP_LIGHT = Float64Array.from({ length: TONES + 3 }, (_, n) => Math.min(1, n / TONES) ** 2 * 255);
const THIN = Float32Array.from({ length: 1282 }, (_, n) => Math.exp(-((n / 256) ** 1.3)));
const thinned = (x: number): number => (x <= 0 ? 1 : x >= 5 ? 0 : THIN[(x * 256 + 0.5) | 0]);
/** Head `p` met truly by each line of the column, in the share `truly` of its cells: its middle `a` ahead and `u` of its widths aside, `z` higher than the eye. */
function underfoot(p: number, a: number, u: number, z: number, seed: number, skin: Float32Array, col: number, truly: number): void {
  const { focal } = seen, r = pWide[p], flat = 1 / (pFlat[p] * pFlat[p]), tu = ((u * 46 + 512) | 0) + (seed & 255), across = u * u * r * r, per = 1 / (r * pFlat[p]);
  // (Which rows can meet it, by the lines that touch its outermost skin.)
  const wide = (1 + MOST_ROUGH) * r * r - across, high = wide / flat, A0 = a * a - wide, C0 = z * z - high, root = a * a * z * z - A0 * C0;
  if (wide <= 0) return;
  let lowest = -Infinity, highest = Infinity;
  if (root > 0 && Math.abs(A0) > 1e-6) {
    const m1 = (a * z - Math.sqrt(root)) / A0, m2 = (a * z + Math.sqrt(root)) / A0;
    if (A0 > 0) { if (a < 0) return; lowest = m1; highest = m2; } else if (C0 > 0) { if (z < 0) highest = Math.min(m1, m2); else lowest = Math.max(m1, m2); }
  }
  const cells = (focal * r) / Math.max(0.1, pFar[p]), whole = 1.2 / softOf(cells), glow = glowOf(cells), torn = tornAt(pFar[p]), large = cells > LARGE, xu = u * 46 + 512 + (seed & 255), yv = 512 + (seed >> 8);
  const top = Math.max(rowA, Math.ceil((UP - highest) * focal - 0.5)), end = Math.min(rowB, Math.ceil((UP - lowest) * focal - 0.5)), nearest = a - Math.sqrt(wide);
  for (let row = top; row < end; row += 1) {
    if (nearest >= near[row] && (shut[row] === 1 || (nearest >= back[row] && (much[row] >= 1 || much2[row] >= 1)))) continue;
    const fray = FRAY[((row * 7 + col * 3) & 7) * 8 + ((col * 5 + row) & 7)];
    if (fray >= truly) continue;
    const slope = (UP * focal - row - 0.5) / focal, A = 1 + slope * slope * flat, half = (a + slope * z * flat) / A, deepest = half * half - (a * a + across + z * z * flat - r * r * (1 + MOST_ROUGH)) / A;
    // (Even with its highest swellings the line goes by it.)
    if (deepest <= 0) continue;
    const at = half - Math.sqrt(deepest) * 0.8;
    let v = (slope * at - z) * per;
    const rough = (large ? smoothly(xu, v * 46 + yv) : skin[((((v * 46 + yv) | 0) & 255) << 8) | (tu & 255)]) * torn, meets = deepest + (r * r * (rough - MOST_ROUGH)) / A;
    if (meets <= 0) continue;
    const deep = half - Math.sqrt(meets);
    if (deep <= 0.02) continue;
    v = (slope * deep - z) * per;
    const e = (deepest * A) / (r * r);
    stands(row, p, deep, u, v, (e + rough - MOST_ROUGH) * whole, e - MOST_ROUGH, glow, fray);
  }
}
/** One column of the stretch: the nearest head at each cell, then how each is lit. */
export function column(at: number): void {
  const s = seen, { look, ink, focal, height } = s, { step, low, light, part } = into, out = into.ink, top = rowA, tall = rowB, round = ringRound(focal);
  const col = (((at0 + at) % round) + round) % round, base = at * (tall - top) - top, camera = height / DEEP, tile = s.skin.curls[1], heaped = heapOf(), skins = reliefFor(tile);
  for (const list of [near, back, last, veil]) list.fill(1e9, top, tall);
  much.fill(0, top, tall); inAll.fill(0, top, tall); veils.fill(0, top, tall); shut.fill(0, top, tall);
  const way = (col / round) * Math.PI * 2, east = Math.sin(way), north = Math.cos(way);
  for (let link = first[at]; link >= 0; link = chain[link]) {
    const p = owner[link], r = pWide[p], turn = ((pWay[p] - col - Math.round((pWay[p] - col) / round) * round) / round) * Math.PI * 2;
    const far = pFar[p] * Math.cos(turn), aside = -pFar[p] * Math.sin(turn);
    const u = aside / r, z = pHigh[p] - camera - (pFar[p] * pFar[p] * DEEP) / 2, thin = pFlat[p], k = focal / far, seed = (pSeed[p] * 60000) | 0;
    if (u > STANDS || u < -STANDS) continue;
    // (Right over one or under one's feet: there it is no disc set up before the eye, which ended in a straight upright edge where the disc went by; it is met where the line meets it.)
    // (Between the two, as one drifts by, cell by cell the one or the other.)
    // (A veil so near is but let go: seen on its flat it is no streak any more, it whitened half the picture.)
    const kind = pKind[p], truly = kind === 2 || kind === 3 ? (2 - pFar[p] / r) * 1.6 : kind === 5 ? (1.9 - pFar[p] / r) * 1.6 : (1.5 - pFar[p] / r) * 4;
    if (truly > 0 && kind !== 5) underfoot(p, far, u, z, seed, skins, col, truly);
    if (truly >= 1 || far <= 0.02) continue;
    // (As far up and down as its skin can stand out there at all.)
    const rises = 1.226 - u * u;
    if (rises <= 0) continue;
    const reach = r * thin * Math.sqrt(rises);
    let r0 = Math.ceil(UP * focal - (z + reach) * k - 0.5), r1 = Math.ceil(UP * focal - (z - reach) * k - 0.5);
    if (r0 < top) r0 = top;
    if (r1 > tall) r1 = tall;
    const per = 1 / (k * r * thin), mid = (UP * focal - z * k - 0.5);
    const wide = k * r, whole = 1.2 / softOf(wide), glow = glowOf(wide), torn = tornAt(far), large = wide > LARGE, xs = 512 + (seed & 255), ys = 512 + (seed >> 8);
    const tu = ((u * 46 + 512) | 0) + (seed & 255);
    // (What stands wholly behind another needn't be asked after.)
    const front = far - r * 1.2;
    if (kind === 5) {
      // A veil has no skin and hides nothing whole: it is but thicker or thinner, going out to nothing at its edge; and one that drifts over the eye thins out.
      const there = 0.62 * (truly > 0 ? 1 - truly : 1);
      for (let row = r0; row < r1; row += 1) {
        if (front >= near[row] && much[row] >= 1) continue;
        const v = (mid - row) * per, q = ((((v * 46 + 512 + (seed >> 8)) | 0) & 255) << 8) | (tu & 255), d = 1 - u * u - v * v + (tile[q << 1] - 128) * 0.0015 + (heaped[q * 3 + 2] - 150) * 0.002;
        if (d <= 0) continue;
        const root = d < 1 ? Math.sqrt(d) : 1, deep = far - root * r * 0.9;
        veils[row] = 1 - (1 - veils[row]) * (1 - there * root * root * root);
        if (deep < veil[row]) { veil[row] = deep; whose[row] = p; }
      }
      continue;
    }
    for (let row = r0; row < r1; row += 1) {
      const hidden = front >= near[row];
      if (hidden && (shut[row] === 1 || (front >= back[row] && (much[row] >= 1 || much2[row] >= 1)))) continue;
      const v = (mid - row) * per, e = 1 - u * u - v * v;
      // (Behind what hides it, it only keeps the light from coming through there: its ball will do.)
      if (hidden && much[row] >= 1) { if (e > 0) { const deep = far - Math.sqrt(e) * r * 0.9; if (deep < back[row]) { back[row] = deep; much2[row] = e * whole; } } continue; }
      // (Its edge isn't a circle: its swellings stand out there too, and the stirred air frays it. But it hangs together: no hole goes through its ball, and none of it stands far off that; scraps hung over the towers.)
      const out = e < RIM ? Math.sqrt((1 - RIM) / (1 - e)) * 46 : 46, x = u * out + xs, y = v * out + ys;
      const skin = (e < 0 ? e * 3 : e) + (large ? smoothly(x, y) : skins[((y | 0) & 255) << 8 | ((x | 0) & 255)]) * torn, d = skin < e * 0.4 ? e * 0.4 : skin;
      if (d <= 0) continue;
      // (Mostly it is the first thing met there.)
      if (truly <= 0 && much[row] === 0) { const m = d * whole; inAll[row] = m >= 1 ? 1 : m; near[row] = far - Math.sqrt(d) * r * 0.9; who[row] = p; side[row] = u; over[row] = v; much[row] = m; edge[row] = e; shut[row] = m >= 1 && e >= glow ? 1 : 0; continue; }
      const fray = FRAY[((row * 7 + col * 3) & 7) * 8 + ((col * 5 + row) & 7)];
      if (fray < truly) continue;
      stands(row, p, far - Math.sqrt(d) * r * 0.9, u, v, d * whole, e, glow, fray);
    }
  }
  const gone = Math.min(told * (SURE + GOES), (NEAR_ENDS * 0.9) / DEEP);
  const [sr, sg, sb] = s.sun, day = s.day, deepHere = Math.max(0, -camera), [hr, hg, hb] = look.haze;
  // How far one sees: over the tops as far as the ball goes; among the clouds some dozen of their heights; at the bottom a few. (In DEEP.)
  const sight = 9 - 5.4 * clamp01(deepHere * 1.6 + 0.2) - 2.4 * clamp01(deepHere * 1.7 - 0.75);
  // The sun, by this column's own right, up and away.
  const sunRight = s.sunE * north - s.sunN * east, sunAway = s.sunE * east + s.sunN * north, { sunUp } = s;
  const floorAt = -1.06, [kr, kg, kb] = s.black, wr = 1 / (look.reach[0] * look.reach[0]), wg = 1 / (look.reach[1] * look.reach[1]), wb = 1 / (look.reach[2] * look.reach[2]);
  // (How light a veil is: the light goes all through it, so it is the same wherever one looks at it.)
  const lace = 0.74 + 0.24 * clamp01(sunAway), inAir = clamp01(1 - camera / 0.32);
  // (The sky over one, as `draw.ts` skyOf has it down among the clouds.)
  const bright = clamp01((sunUp + 0.1) / 0.4) * (1 - 0.25 * inAir), dim2 = deepHere * deepHere;
  const skyR = (look.haze[0] * 0.65 + look.second[0] * 0.35) * sr * less(dim2 * wr), skyG = (look.haze[1] * 0.65 + look.second[1] * 0.35) * sg * less(dim2 * wg), skyB = (look.haze[2] * 0.65 + look.second[2] * 0.35) * sb * less(dim2 * wb);
  for (let row = top; row < tall; row += 1) {
    const slope = (UP * focal - row - 0.5) / focal, next = back[row];
    // (JOIN: past `gone` the tops as from afar have taken over, but for a storm's wall.)
    const first = near[row] > gone && near[row] < 1e8 && pKind[who[row]] !== 6 ? 1e9 : near[row], cover = first < 1e8 ? much[row] : 0;
    // (Under the last deck only the dark; over it, clear air.)
    const floor = cover < 1 && slope < -1e-4 ? (floorAt - camera) / slope : 1e9, floored = floor > 0 && floor <= gone && height <= DEEP * 3;
    // A cloud's thin edge is a part of its own colour and a part of what stands behind it. (Where that is thin too, and only sky behind both, they hide together what they hide: taken for whole, single cells of two thin edges stood in the sky.)
    const past = cover > 0 && cover < 1 && (next < 1e8 || floored), full = cover >= 1 || floored || (past && floor < 1e8) ? 1 : cover > 0 ? inAll[row] : 0;
    let laid = veil[row] > gone ? 0 : veils[row];
    if (laid > 0 && veil[row] > first) laid *= cover >= 1 ? 0 : (1 - cover) * (veil[row] > next ? 1 - Math.min(1, much2[row]) : 1);
    if (laid < 0.01) laid = 0;
    // Before the open sky, which isn't known here, a cloud ends in one clean edge, lumpy as its skin is: left out by the pattern, its cells stood up as bristles as soon as a ring was bent.
    // (Down among the clouds the sky's colour is as good as known: there the edge goes over into that. A veil alone is let go cell by cell where it isn't.)
    const all = 1 - (1 - full) * (1 - laid), sky = (1 - all) * inAir;
    if (all < 1 && (full > 0 ? all < 0.4 - 0.34 * inAir : all + sky * Math.min(1, all * 4) < FRAY[((row * 7 + col * 3) & 7) * 8 + ((col * 5 + row) & 7)])) { step[base + row] = NONE; continue; }
    let red = 0, green = 0, blue = 0, shows = first, wall = false;
    for (let layer = past ? 1 : full > 0 ? 0 : 2; layer >= 0;) {
      const behind = layer === 1;
      let far = layer === 2 ? veil[row] : behind ? next : first, li = 0.62, tone = 90, dust = 128, kind = 3, z = floorAt, flat = 0; // (`flat`, JOIN: how far it is sunk.)
      if (layer === 2) { const p = whose[row]; kind = 5; flat = pSunk[p]; z = (camera + slope * far) * (1 - flat); li = pLit[p] * lace; li += (1 - li) * flat; tone = pIce[p]; dust = pDust[p]; }
      else if (far < 1e8) {
        const p = behind ? who2[row] : who[row], u = behind ? side2[row] : side[row], v = behind ? over2[row] : over[row], deep = behind ? edge2[row] : edge[row]; kind = pKind[p]; flat = pSunk[p];
        const seed = (pSeed[p] * 60000) | 0, e = 1 - u * u - v * v, size = kind === 4 || kind === 1 || kind === 6 ? 1 : 0.6, cells = (focal * pWide[p]) / far;
        z = (camera + slope * far) * (1 - flat);
        // Its folds are its own swellings, laid round the ball: smaller and closer toward its edge; and where one is near enough, theirs on them.
        const bend = BEND[e > 0 ? ((1 - e) * 64) | 0 : 64] * 36, x = u * bend + (seed & 255), y = v * bend + (seed >> 8);
        const a = (((y & 255) << 8) | (x & 255)) * 3;
        let bu = (heaped[a] - 128) * 0.0082 * size, bv = (heaped[a + 1] - 128) * 0.0082 * size;
        if (cells > 45 && !behind) { const b = ((((y * 4.7 + x * 1.3) & 255) << 8) | ((x * 4.7 - y * 1.3) & 255)) * 3, close = clamp01((cells - 45) / 90) * 0.0042 * size; bu += (heaped[b] - 128) * close; bv += (heaped[b + 1] - 128) * close; }
        const fold = heaped[a + 2] * 0.0039;
        const faces = (u + bu) * sunRight + (v + bv) * sunUp - (e > -0.25 ? Math.sqrt((e + 0.25) * 0.8) : 0) * sunAway;
        li = pLit[p] * (0.4 + 0.24 * clamp01(0.5 + 0.5 * (v + bv)) + 0.68 * clamp01(0.3 + faces * 0.85));
        // Light goes through where it is thin: brighter toward the sun, a little all round; and evenly less the thicker it is, over many cells (by the ball it is, not by its frayed skin).
        // (As much as there is air behind it: before another cloud a thin edge lets through nothing but that one's own dimness. Where that one is thin itself, some still comes.)
        // (And the next one's own, or it would go out all at once where the first one's edge begins.)
        const thin = deep < 0.6 ? 1 - (deep + 0.25) / (glowOf(cells) + 0.25) : 0;
        if (thin > 0) { const then = behind ? last[row] : next, air = then > 1e8 ? 1 : 1 - (1 - clamp01((then - far - 0.6) * 0.4)) * (behind || much2[row] > 1 ? 1 : much2[row]); li += pLit[p] * Math.min(1, thin * thin) * air * (0.14 + 0.5 * clamp01(sunAway * 0.9 + 0.35 * v + 0.3 * u * sunRight)); }
        li *= 0.66 + 0.46 * fold;
        li += (1 - li) * flat;
        tone = pIce[p] + (v * 16 + fold * 22 - 14) * (1 - flat); dust = pDust[p];
      } else { far = floor; flat = sunkAt(far, told); z *= 1 - flat; li += (1 - li) * flat; tone += 40 * flat; } // (Nothing there: the dark under the last deck.)
      const dep = z < 0 ? -z : 0, fog = 1 - thinned((kind === 6 ? far * 0.45 : far) / sight);
      const d2 = dep * dep, dr = less(d2 * wr), dg = less(d2 * wg), db = less(d2 * wb);
      const i = ((dust >> 4) * 64 + (tone < 0 ? 0 : tone > 252 ? 63 : tone >> 2)) * 3;
      let cr = ink[i], cg = ink[i + 1], cb = ink[i + 2];
      if (kind === 2 || kind === 3) {
        const c = kind === 3 ? look.third : look.second, own = (kind === 3 ? 0.85 : 0.4 + 0.6 * clamp01(deepHere * 3)) * (1 - flat), f = 0.7 + tone / 420;
        cr = (cr + (c[0] - cr) * own) * f; cg = (cg + (c[1] - cg) * own) * f; cb = (cb + (c[2] - cb) * own) * f;
      }
      const ember = look.ember * dep * dep * (kind === 2 || kind === 3 ? 1 : 0.6) * (0.7 + 0.5 * (1 - tone / 255));
      let r0 = cr * li * day * sr * dr, g0 = cg * li * day * sg * dg, b0 = cb * li * day * sb * db;
      // The air between: paler over the tops and among them, and with the depth as dark as the depth is.
      const airy = 0.8 * day, mean = deepHere * 0.5 + dep * 0.5, m2 = mean * mean;
      r0 += (hr * airy * sr * less(m2 * wr) - r0) * fog; g0 += (hg * airy * sg * less(m2 * wg) - g0) * fog; b0 += (hb * airy * sb * less(m2 * wb) - b0) * fog;
      r0 += look.glow[0] * ember; g0 += look.glow[1] * ember; b0 += look.glow[2] * ember;
      if (layer === 2) {
        const part = laid / all;
        red += (r0 - red) * part; green += (g0 - green) * part; blue += (b0 - blue) * part;
        if (part > 0.5) { shows = far; wall = false; }
        break;
      }
      const part = behind || !past ? 1 : cover;
      red += (r0 - red) * part; green += (g0 - green) * part; blue += (b0 - blue) * part;
      if (part > 0.4) { shows = far; wall = kind === 6; }
      layer = behind ? 0 : laid > 0 ? 2 : -1;
    }
    if (sky > 0) {
      const long = 1 / Math.sqrt(1 + slope * slope), up = Math.max(0, slope * long), air = 0.42 / (up + 0.07), toSun = Math.max(0, (sunAway + slope * sunUp) * long), part = sky / (all + sky);
      const lit = bright * (1 - (1 - inAir * 0.96) * less(air)) * (0.42 + (0.4 - 0.3 * inAir) * Math.min(1, air / 3) + inAir * (0.3 * Math.min(1, up * 1.6) + 0.55 * toSun ** 40 + 0.35 * toSun ** 7));
      red += (skyR * lit - red) * part; green += (skyG * lit - green) * part; blue += (skyB * lit - blue) * part;
    }
    let most = red > green ? red : green;
    if (blue > most) most = blue;
    if (most < 0.5) most = 0.5;
    const fit = most > 255 ? 255 / most : 1;
    red *= fit; green *= fit; blue *= fit;
    out[base + row] = (red | 0) | ((green | 0) << 8) | ((blue | 0) << 16);
    // The two tones it lies between (TONES: the light in steps, evener to the eye by its root).
    const lum = most * fit, q = Math.sqrt(lum / 255) * TONES, q0 = Math.floor(q), k0 = STEP_LIGHT[q0] / lum, k1 = STEP_LIGHT[q0 + 1] / lum;
    // (None is over 255: the lighter tone's own light is not.)
    const b0 = blue * k0, g0 = green * k0, r0 = red * k0, b1 = blue * k1, g1 = green * k1, r1 = red * k1;
    low[base + row] = 0xff000000 | ((b0 > kb ? b0 : kb) << 16) | ((g0 > kg ? g0 : kg) << 8) | (r0 > kr ? r0 : kr);
    light[base + row] = 0xff000000 | ((b1 > kb ? b1 : kb) << 16) | ((g1 > kg ? g1 : kg) << 8) | (r1 > kr ? r1 : kr);
    part[base + row] = (q - q0) * 255;
    // (A wall far off counts as nearer than it is, so that no far tops are drawn before it.)
    step[base + row] = Math.min(wall ? WALL_STEP : STEPS - 1, stepOf(shows));
  }
}
const PER_STEP = 1 / Math.log(STEP);
/** Which of `FAR`'s steps is so far off (in DEEP): by the number's own first bits, from a table (asked at every cell, and a logarithm is dear). */
const LONG = new Float32Array(1), WORD = new Uint32Array(LONG.buffer), WORDS = 128 * 10, WORD0 = 0x3e000000 >>> 16;
const STEP_BY = Uint8Array.from({ length: WORDS }, (_, n) => { WORD[0] = ((WORD0 + n) << 16) + 0x8000; return Math.max(0, Math.min(STEPS - 1, Math.round(Math.log((LONG[0] * DEEP) / FIRST) * PER_STEP))); });
function stepOf(far: number): number { LONG[0] = far; const n = (WORD[0] >>> 16) - WORD0; return n <= 0 ? 0 : n >= WORDS ? STEPS - 1 : STEP_BY[n]; }
/** (In DEEP.) */
const WALL_NEAR = 3.4, WALL_STEP = Math.floor(Math.log((DEEP * WALL_NEAR) / FIRST) * PER_STEP);
