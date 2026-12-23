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
  /** The kinds of a block's cells, eight a row (globe.ts `kindsOf`, into KINDS). */
  kindsOf: (s00: number) => void;
  KINDS: Uint8Array;
  hazeAt: (s00: number, mu: number, part: number) => number;
  veil: (from: number, sky: number, part: number) => number;
  /** The colour `c` of a cell of a kind with the sun this low: into night, life's lights and the warm band. */
  lowSun: (c: number, biome: number, tone: number, mu: number, s00: number, fu: number, fv: number) => number;
  /** The sun's height under which `lowSun` is asked. */
  lowFrom: number;
};

/** Every cell's height, in steps of the finer sheets, and its kind of ground (255: none). */
let cH = new Float32Array(0);
let cB = new Uint8Array(0);
/** The blocks that are water all through (1). */
let cWet = new Uint8Array(0);
/** The lowest and highest of a block's cells where it is one kind of land all through (NONE: it is not). */
let cLow = new Float32Array(0);
let cHigh = new Float32Array(0);
const NONE = -1e9;
/** How far the shadow stands over a sheet at its soft edge, and over water before it shows there (levels). */
const SOFT = 0.12;
const EDGE_WET = 0.35;
/** At each sample: how far the new edges are open there (0 to 1), and the way to the sun over the screen (levels a radian, by the change a cell). */
let sOpen = new Float32Array(0);
let sSunX = new Float32Array(0);
let sSunY = new Float32Array(0);
/** ...how high the shadow stands there (levels), and at each cell of a block that a shadow's edge may cross (those blocks: 1; 2, all of it in the shade). */
let sCast = new Float32Array(0);
let sOver = new Float32Array(0);
let cCast = new Float32Array(0);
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
/** The slope of a tile's ground at a place on it (heights a radian), between its samples. */
function riseIn(t: Tile, a: number, b: number): number {
  const u = Math.min(STEPS, Math.max(0, ((a - t.a0) / t.side) * STEPS));
  const v = Math.min(STEPS, Math.max(0, ((b - t.b0) / t.side) * STEPS));
  const i = u >= STEPS ? STEPS - 1 : u | 0;
  const j = v >= STEPS ? STEPS - 1 : v | 0;
  const x = u - i;
  const y = v - j;
  const S = t.slope;
  const k = (j * TILE + i) * 3;
  const d = k + TILE * 3;
  const w00 = (1 - x) * (1 - y), w10 = x * (1 - y), w01 = (1 - x) * y, w11 = x * y;
  const p = S[k] * w00 + S[k + 3] * w10 + S[d] * w01 + S[d + 3] * w11;
  const q = S[k + 1] * w00 + S[k + 4] * w10 + S[d + 1] * w01 + S[d + 4] * w11;
  const r = S[k + 2] * w00 + S[k + 5] * w10 + S[d + 2] * w01 + S[d + 5] * w11;
  return Math.sqrt(p * p + q * q + r * r);
}
/** ...as much its own and as much its parent's as its heights are (`own`), so that nothing jumps from one level of the tiles to the next. */
function riseAt(t: Tile, a: number, b: number, own: number): number {
  if (t.parent === null) return riseIn(t, a, b);
  const mine = own <= 0 ? 0 : riseIn(t, a, b);
  return own >= 1 ? mine : riseIn(t.parent, a, b) * (1 - own) + mine * own;
}

/** The inks of this picture: per kind, by height (TINTS steps), a sheet, its lit edge, its dark edge. Mixed when first asked for. */
const TINTS = 64;
const PARTS = 3;
const INK = new Int32Array(BIOMES * 2 * TINTS * PARTS);
const SHEET = 0;
const LIT = 1;
const DARK = 2;
function inkOf(v: PaperView, at: number): number {
  const part = at % PARTS;
  const tint = ((at / PARTS) | 0) % TINTS;
  const b = (at / PARTS / TINTS) | 0;
  const base = v.pal[b * TONES + 2];
  // (Higher is paler, as on a map: a tone of its own to a sheet, close to its neighbours'.)
  const sheet = mix(shade(base, 0.74 + 0.045 * 0.25 * tint), v.white, 0.004 * tint);
  const c = part === SHEET ? sheet : part === LIT ? mix(sheet, v.white, 0.5) : cool(shade(sheet, 0.66), 1);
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

/** The first of a picture: every cell's height and kind, and what the sheets go by. */
export function paperHeights(v: PaperView): void {
  const { GW, GH, SN, x0, y0, x1, y1, width, height, sA, sB, sTile, sFine, sBiome, sQx, sQy, sQz, sMu, KINDS } = v;
  if (cH.length < width * height) {
    cH = new Float32Array(width * height);
    cB = new Uint8Array(width * height);
    cCast = new Float32Array(width * height);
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
  const toLevels = 1 / step;
  const H1 = cH;
  const B1 = cB;
  const C1 = cCast;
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
      const low = sMu[s00] < v.lowFrom || sMu[s10] < v.lowFrom || sMu[s01] < v.lowFrom || sMu[s11] < v.lowFrom;
      const l00 = LIKE[b00];
      const one = low ? b00 === sBiome[s10] && b00 === sBiome[s01] && b00 === sBiome[s11] : l00 === LIKE[sBiome[s10]] && l00 === LIKE[sBiome[s01]] && l00 === LIKE[sBiome[s11]];
      if (one && LAND_WATER[b00] === 1) {
        // (Open water: no height to work out.)
        cWet[s00] = 1;
        // (Its shadows are read off its samples, over its own level: they fall on level water, so their edges are smooth.)
        if (sOver[s00] > EDGE_WET || sOver[s10] > EDGE_WET || sOver[s01] > EDGE_WET || sOver[s11] > EDGE_WET) cShade[s00] = 1;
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
      const shades = casts > heightNear(first, a00, f00) * toLevels - 2;
      let least = 1e9;
      let highest = NONE;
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
          h *= toLevels;
          H1[row + x] = h;
          if (shades) C1[row + x] = castAt(t, pa, pb, t.parent === null ? 1 : Math.min(most, e * from - 2 < 0 ? 0 : e * from - 2), v.clock) * toLevels;
          if (h < least) least = h;
          if (h > highest) highest = h;
          B1[row + x] = one ? b00 : KINDS[inRow | (x - xs)];
        }
      }
      if (shades && casts > least) cShade[s00] = 1;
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

/** Paint the ground of the cells (xs..xe, ys..ye) of the block whose first sample is `s00`; `over` the cells a cloud is about to cover, a bit each. */
export function paperBlock(v: PaperView, xs: number, xe: number, ys: number, ye: number, s00: number, over: number): void {
  const { GW, SN, x0, y0, width, sMu, sPart, pixels } = v;
  const H = cH;
  const B = cB;
  const open = sOpen;
  const s10 = s00 + 1;
  const s01 = s00 + GW;
  const s11 = s01 + 1;
  const bx = x0 + (s00 % GW) * SN;
  const by = y0 + ((s00 / GW) | 0) * SN;
  const per = 1 / SN;
  const m00 = sMu[s00], m10 = sMu[s10], m01 = sMu[s01], m11 = sMu[s11];
  const o00 = open[s00], o10 = open[s10], o01 = open[s01], o11 = open[s11];
  const low = Math.min(m00, m10, m01, m11);
  const lowSun = low < v.lowFrom;
  const middle = (m00 + m10 + m01 + m11) * 0.25;
  const part = (sPart[s00] + sPart[s10] + sPart[s01] + sPart[s11]) * 0.25;
  const hazed = part >= 0.04;
  const sky = hazed ? v.hazeAt(s00, middle, part) : 0;
  const sunX = (sSunX[s00] + sSunX[s10] + sSunX[s01] + sSunX[s11]) * 0.25;
  const sunY = (sSunY[s00] + sSunY[s10] + sSunY[s01] + sSunY[s11]) * 0.25;
  const flat = 1 / Math.sqrt(Math.max(0.02, 1 - middle * middle));
  // How much of a sheet the one above it shades, for a slope of one level a radian: as tall as its step stands, by the sun's height.
  const cast = NOW.step / fallOf(middle);
  // The shade: a share of the light gone, the warm of it first, so it is cool; less as the sun goes down, and none by night.
  const dark = shadeBy(middle);
  const shade = cShade[s00];
  if (!lowSun && cWet[s00] === 1 && over === 0 && xe > xs && s00 >= GW && cWet[s00 - 1] === 1 && cWet[s10] === 1 && cWet[s00 - GW] === 1 && cWet[s01] === 1 && shade === 0) {
    // (Open water, no coast beside it.)
    const at = B[ys * width + xs] * TINTS * PARTS;
    let c = INK[at] !== 0 ? INK[at] : inkOf(v, at);
    if (hazed) c = v.veil(c, sky, part) | 0;
    for (let y = ys; y <= ye; y += 1) for (let i = y * width + xs; i <= y * width + xe; i += 1) pixels[i] = c;
    return;
  }
  const tints = NOW.step * 48;
  const tintOf = (lift: number): number => {
    const tint = (lift * tints + 8) | 0;
    return tint < 0 ? 0 : tint >= TINTS ? TINTS - 1 : tint;
  };
  if (cLow[s00] !== NONE && xe > xs && over === 0 && shade === 0) {
    // (Well inside one sheet, no edge near and no shadow: one colour. How near by the most the ground climbs in the block, which is no less than in a cell.)
    const least = cLow[s00];
    const most = cHigh[s00];
    const climb = most - least;
    const level = Math.floor(least);
    const none = o00 <= 0 && o10 <= 0 && o01 <= 0 && o11 <= 0;
    const all = o00 >= 1 && o10 >= 1 && o01 >= 1 && o11 >= 1;
    const odd = (level & 1) === 1;
    const shadow = Math.min(0.8, climb * (Math.abs(sunX) + Math.abs(sunY)) * flat * cast);
    if (most < level + 1 && (none || all) && least - level + (none && odd ? 1 : 0) > climb * WIDE_HEAVY && level + 1 - most + (none && !odd ? 1 : 0) > shadow) {
      const at = (B[ys * width + xs] * TINTS + tintOf(odd && none ? level - 1 : level)) * PARTS;
      let c = INK[at] !== 0 ? INK[at] : inkOf(v, at);
      if (hazed) c = v.veil(c, sky, part) | 0;
      for (let y = ys; y <= ye; y += 1) for (let i = y * width + xs; i <= y * width + xe; i += 1) pixels[i] = c;
      return;
    }
  }
  const thin = WIDE * WIDE;
  const thick = WIDE_HEAVY * WIDE_HEAVY;
  let ink0 = 0;
  let out0 = 0;
  let ink1 = 0;
  let out1 = 0;
  for (let y = ys; y <= ye; y += 1) {
    const fv = (y - by) * per;
    const oL = o00 + (o01 - o00) * fv;
    const oD = (o10 + (o11 - o10) * fv - oL) * per;
    let i = y * width + xs;
    for (let x = xs; x <= xe; x += 1, i += 1) {
      if (over !== 0 && ((over >> (((y - by) << 2) | (x - bx))) & 1) === 1) continue;
      const biome = B[i];
      if (biome === 255) continue;
      const g = H[i];
      const kw = x > 0 ? LAND[B[i - 1]] : 0;
      const ke = x + 1 < width ? LAND[B[i + 1]] : 0;
      const kn = i >= width ? LAND[B[i - width]] : 0;
      const ks = y + 1 < v.height ? LAND[B[i + width]] : 0;
      let kind = SHEET;
      let shaded = 0;
      let tone = 0;
      let at: number;
      if (LAND_WATER[biome] === 1) {
        at = biome * TINTS * PARTS;
        // THE COAST: the heaviest line of all, drawn on the water's side of it.
        if (kw + ke + kn + ks > 0) kind = DARK;
        else if (shade === 1) {
          const f = (x - bx) * per;
          const stands = cWet[s00] === 1 ? (sOver[s00] * (1 - f) + sOver[s10] * f) * (1 - fv) + (sOver[s01] * (1 - f) + sOver[s11] * f) * fv - EDGE_WET : cCast[i] - (g > 0 ? g : 0) - EDGE_WET;
          if (stands > 0) shaded = stands < SOFT ? 1 : 2;
        }
        tone = kind === DARK ? 0 : 1;
        at += kind;
      } else {
        const gx = ke === 1 ? (kw === 1 ? (H[i + 1] - H[i - 1]) * 0.5 : H[i + 1] - g) : kw === 1 ? g - H[i - 1] : 0;
        const gy = ks === 1 ? (kn === 1 ? (H[i + width] - H[i - width]) * 0.5 : H[i + width] - g) : kn === 1 ? g - H[i - width] : 0;
        // Levels a cell, the way the ground rises fastest; and a radian, toward the sun.
        const steep2 = gx * gx + gy * gy;
        const toSun = gx * sunX + gy * sunY;
        const o = oL + oD * (x - bx);
        let level = Math.floor(g);
        let up = g - level;
        let left = 1 - up;
        const odd = (level & 1) === 1;
        const lift = odd ? level - 1 + o : level;
        // (An edge not yet cut: the sheet goes on under it.)
        let cut = 1;
        if (odd) {
          if (o <= 0) {
            level -= 1;
            up += 1;
          } else cut = o;
        }
        let above = 1;
        if (!odd) {
          if (o <= 0) left += 1;
          else above = o;
        }
        const wide2 = (level % HEAVY === 0 ? thick : thin) * cut * cut;
        const lit = toSun < 0;
        const shadow = toSun * flat * cast;
        if (up * up < wide2 * steep2) {
          kind = lit ? LIT : DARK;
        } else if (shadow > 0 && left < (shadow > 0.8 ? 0.8 : shadow) * above) shaded = 2;
        if (shaded === 0 && shade === 1) {
          // THE LONG SHADOWS: a sheet lies in the shade where the shadow stands as high as the next sheet up would.
          const stands = cCast[i] - (odd ? (o <= 0 ? level + 2 : level + 1) : level + 2 - (o > 0 ? o : 0));
          if (stands > 0) shaded = stands < SOFT ? 1 : 2;
        }
        at = (biome * TINTS + tintOf(lift)) * PARTS;
        at += kind;
        tone = kind === LIT ? 2 : kind === DARK || shaded > 0 ? 0 : 1;
      }
      let c = INK[at] !== 0 ? INK[at] : inkOf(v, at);
      if (shaded > 0) c = cool(c, shaded === 1 ? dark * 0.5 : dark);
      if (lowSun) {
        const fu = (x - bx) * per;
        const mu = (m00 + (m10 - m00) * fu) * (1 - fv) + (m01 + (m11 - m01) * fu) * fv;
        if (mu < v.lowFrom) c = v.lowSun(c, biome, tone, mu, s00, fu, fv) | 0;
      }
      if (hazed) {
        if (c === ink0) c = out0;
        else if (c === ink1) c = out1;
        else {
          ink1 = ink0;
          out1 = out0;
          ink0 = c;
          out0 = c = v.veil(c, sky, part) | 0;
        }
      }
      pixels[i] = c;
    }
  }
}
