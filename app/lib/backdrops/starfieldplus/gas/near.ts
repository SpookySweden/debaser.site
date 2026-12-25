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
/** How many steps of light an ink has (each cell takes the one under or over its own, by the pattern). */
export const TONES = 13;

/** One ring: all of it seen from one place at one moment (`height`, `x`, `y`: the camera's), columns `c0` to `c1`, rows `r0` to `r1`. */
type Ring = {
  of: Skin | null; focal: number; round: number; tall: number; height: number; x: number; y: number; c0: number; c1: number; r0: number; r1: number; done: number;
  /** How many columns are made as one (while the view moves fast: it is looked at for a moment). */
  wide: number;
  ink: Uint32Array;
  /** The two tones its light lies between, as they are drawn, and which share of the cells takes the lighter. */
  low: Uint32Array; light: Uint32Array; part: Uint8Array;
  /** How far off each cell is (`FAR`'s number; `NONE`: nothing near). */
  step: Uint8Array;
};
const newRing = (): Ring => ({ of: null, focal: 0, round: 0, tall: 0, height: 0, x: 0, y: 0, c0: 0, c1: -1, r0: 0, r1: 0, done: -1, wide: 1, ink: new Uint32Array(0), low: new Uint32Array(0), light: new Uint32Array(0), part: new Uint8Array(0), step: new Uint8Array(0) });
/** The one that is shown, and the one that is being made behind it. */
let shown = newRing(), ring = newRing();
export const ringShown = (): Readonly<Ring> => shown;
/** The one before it, while the new one comes in its place cell by cell, over `PASSES` pictures; and how much of the new one there is (1: all). The next isn't begun till then. */
export const ringWas = (): Readonly<Ring> => ring;
export const PASS = { part: 1 };
const PASSES = 9;
/** What the last picture worked out (for the checks). */
export const RING = { columns: 0, made: 0, turns: 0 };

export type NearSight = {
  skin: Skin; look: GasLook; ink: Float32Array; focal: number;
  /** The camera: its height over the middle top, its place on the map, and the map's squares a radian east and north. */
  height: number;
  /** The height the wheel is taking it to. */
  goes: number;
  x: number; y: number; perEast: number; perNorth: number;
  /** The sun as seen from there: up, east and north; its colour; how much day there is. */
  sunUp: number; sunE: number; sunN: number; sun: readonly [number, number, number]; day: number;
  /** The page's black: nothing is drawn under it. */
  black: readonly [number, number, number];
  /** The finest level that may be read. */
  finest: number;
};

/** Columns and rows to spare on every side of what is in view. */
const ROOM = 26;
/** Whether the ring shown holds all that is in view (columns, and rows by their tangents). */
const holds = (it: Ring, s: NearSight, from: number, to: number, r0: number, r1: number): boolean => it.of === s.skin && it.focal === s.focal && from >= it.c0 && to <= it.c1 && r0 >= it.r0 && r1 <= it.r1;
/**
 * Sees to it that there is a ring for what is in view: columns `from` to `to`, tangents `lowest` to `highest`. `many` columns of the next one are worked out; when all are, it is shown.
 * `whole`: at once.
 */
export function tendRing(s: NearSight, from: number, to: number, share: number, highest: number, lowest: number, whole: boolean): void {
  const round = ringRound(s.focal), tall = Math.ceil((UP + DOWN) * s.focal);
  const r0 = Math.max(0, Math.floor((UP - highest) * s.focal)), r1 = Math.min(tall, Math.ceil((UP - lowest) * s.focal) + 1);
  const lacks = !holds(shown, s, from, to, r0, r1);
  // (Seen from another window, or of another world: it says nothing here.)
  // (Nor does one seen from down among them, once the camera is well over the tops: scraps of it hung there.)
  if (shown.of !== s.skin || shown.focal !== s.focal || (s.height > DEEP * 0.4 && s.height > shown.height * 1.7 + DEEP * 0.9)) { shown.of = null; shown.c1 = shown.c0 - 1; if (PASS.part < 1) { PASS.part = 1; ring.of = null; ring.c1 = ring.c0 - 1; ring.done = -1; } }
  // How far the camera has gone since, against how far off the nearest clouds are.
  const gone = shown.of === null ? 1 : Math.abs(s.height - shown.height) / Math.max(DEEP * 0.5, s.height);
  const swift = !whole && (lacks || gone > 0.16);
  // (One that is being made for a view already left is begun again.)
  if (whole) PASS.part = 1;
  else if (PASS.part < 1) {
    PASS.part = Math.min(1, PASS.part + (gone > 0.16 ? 1.6 : 1) / PASSES);
    if (PASS.part < 1 && ring.of === s.skin && ring.focal === s.focal) return;
    PASS.part = 1;
  }
  if (whole || ring.done < 0 || !holds(ring, s, from, to, r0, r1)) { ring.wide = swift ? 3 : 1; begin(s, round, tall, from, to, r0, r1); }
  let left = whole ? Infinity : Math.ceil(((ring.c1 - ring.c0 + 1) / share) * (shown.of === null ? 2.5 : 1));
  RING.made = 0;
  // (The heads first, a sixth of them a picture; then the columns.)
  if (setting !== null) {
    let n = whole ? Infinity : swift ? 20 : 3;
    while (n > 0 && setting.next().done !== true) n -= 1;
    if (n > 0) setting = null;
    if (!whole) return;
  }
  while (left > 0 && ring.done <= ring.c1 - ring.c0) {
    column(ring.done);
    for (let k = 1; k < ring.wide && ring.done + k <= ring.c1 - ring.c0; k += 1) same(ring.done, ring.done + k);
    ring.done += ring.wide; left -= 1; RING.made += 1;
  }
  RING.columns = ring.c1 - ring.c0 + 1;
  if (ring.done > ring.c1 - ring.c0) { [shown, ring] = [ring, shown]; ring.done = -1; PASS.part = whole || ring.of === null || ring.c1 < ring.c0 ? 1 : 1 / PASSES; RING.turns += 1; }
}
let seen: NearSight;
/** The heads being set down for the ring that is made (null: they stand). */
let setting: Generator<void, void, void> | null = null;
/** One column as another is. */
function same(a: number, b: number): void {
  const { round, tall, c0, r0, r1 } = ring, from = ((((c0 + a) % round) + round) % round) * tall, to = ((((c0 + b) % round) + round) % round) * tall;
  for (const list of [ring.ink, ring.low, ring.light, ring.part, ring.step]) list.copyWithin(to + r0, from + r0, from + r1);
}
function begin(s: NearSight, round: number, tall: number, from: number, to: number, r0: number, r1: number): void {
  if (ring.round !== round || ring.tall !== tall) { const n = round * tall; Object.assign(ring, { round, tall, ink: new Uint32Array(n), low: new Uint32Array(n), light: new Uint32Array(n), part: new Uint8Array(n), step: new Uint8Array(n) }); }
  let c0 = from - ROOM, c1 = to + ROOM;
  if (c1 - c0 >= round) { c0 = from; c1 = from + round - 1; }
  // (Seen from where the camera will be by the time it is done, not from where it was: some way on to where the wheel takes it.)
  const height = s.height + (s.goes - s.height) * 0.55;
  // (On the way down what is near slides up into view from far under one, on the way out it comes down from overhead: more rows on that side.)
  const down = s.goes < s.height - DEEP * 0.02 && s.height < DEEP * 3, out = s.goes > s.height + DEEP * 0.02;
  Object.assign(ring, { of: s.skin, focal: s.focal, height, x: s.x, y: s.y, c0, c1, r0: Math.max(0, r0 - ROOM - Math.round(out ? 0.5 * s.focal : 0)), r1: Math.min(tall, r1 + ROOM + Math.round((down ? 0.75 : 0.05) * s.focal)), done: 0 });
  seen = { ...s, height };
  setting = gather(seen, c0, c1);
}
/** How many columns go round. */
export const ringRound = (focal: number): number => Math.max(64, Math.round((Math.PI * 2 * focal) / 8) * 8);

/**
 * Where in a ring to look for what is seen along each line of the net: its column `cols` (counted on, not rolled round) and tangent `ups`, the camera having moved since by `east`, `north`
 * and `rise` (in radii; `e`, `n`: which way each line goes over the ground). Column and row into `outC` and `outR`, how far off it is into `outF` (0: nothing there). What is near has
 * moved the farther: twice asked is near enough. Over tangent `clears` there is nothing at all. (One loop, and nothing handed about: ten thousand lines a picture.)
 */
export function lookAll(it: Readonly<Ring>, many: number, cols: Float32Array, ups: Float32Array, e: Float32Array, n: Float32Array, east: number, north: number, rise: number, clears: number, outC: Float32Array, outR: Float32Array, outF: Float32Array): void {
  const { focal, round, tall, step, c0, c1, r0, r1 } = it;
  for (let g = 0; g < many; g += 1) {
    const c = cols[g], t = ups[g];
    if (t > clears) { outC[g] = c; outR[g] = 0; outF[g] = 0; continue; }
    const ahead = east * e[g] + north * n[g], aside = east * n[g] - north * e[g];
    let lc = c, lr = (UP - t) * focal, off = 0;
    if (tall !== 0 && c1 >= c0) for (let k = 0; k < 3; k += 1) {
      // (Steeper up or down than it goes: its last rows turned back, for the moment till the next is there. It is all cloud, and gone by.)
      let row = Math.floor(lr);
      row = row < r0 ? r0 : row >= r1 ? r1 - 1 : row;
      if (k === 2 && (lr < r0 || lr >= r1)) { lr = lr < r0 ? 2 * r0 - lr : 2 * (r1 - 1) - lr; lr = lr < r0 ? r0 : lr > r1 - 1 ? r1 - 1 : lr; }
      // (Past what it holds there is nothing to say: the tops are drawn there as from afar.)
      if (lc < c0 || lc >= c1 + 1) { off = 0; break; }
      const col = Math.floor(lc), q = step[(col < 0 ? col + round : col >= round ? col - round : col) * tall + row], far = q === NONE ? NEAR_ENDS : FAR[q];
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
const TAU = Math.PI * 2;

let cells: Uint8Array = new Uint8Array(0), cx0 = 0, cy0 = 0, scale = 1, windowed = false, mapW = 1, mapH = 1;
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
    if ((x - room) * s >= lv.x && (x + room) * s < lv.x + WINDOW && (y - room) * s >= lv.y && (y + room) * s < lv.y + WINDOW) { cells = lv.cells; cx0 = lv.x; cy0 = lv.y; scale = s; windowed = true; return n; }
  }
  cells = skin.levels[0].cells; scale = 1; windowed = false; mapW = skin.air.w; mapH = skin.air.h;
  return 0;
}

/** A first-deck head's top for how high its square stands, and how much of a cloud is there at all: in DEEP. */
export const topOf = (ice: number): number => -0.2 + (ice / 255) * 0.42;
export const bodyOf = (ice: number, low: number): number => (ice - 96 + (140 - low) * 1.15) / 70;

/** The heads round one now: how far, which way (in columns), how wide, how high, how flat, and what they are made of. */
const MOST = 9000;
const pFar = new Float32Array(MOST), pWay = new Float32Array(MOST), pWide = new Float32Array(MOST), pHigh = new Float32Array(MOST), pFlat = new Float32Array(MOST), pHalf = new Float32Array(MOST), pSeed = new Float32Array(MOST);
const pIce = new Float32Array(MOST), pDust = new Float32Array(MOST), pLit = new Float32Array(MOST), pKind = new Uint8Array(MOST);
let heads = 0;
/** For each column of a stretch of the ring, the heads that lie across it (chained). */
let first = new Int32Array(0), chain = new Int32Array(0), owner = new Int32Array(0), links = 0;

/** Sets down every head within sight, of the columns `from` to `to`, a stretch of ground at a time. All lengths here are in DEEP, which is a square of the map. */
function* gather(s: NearSight, from: number, to: number): Generator<void, void, void> {
  heads = 0;
  const { skin } = s, kx = 1 / (s.perEast * DEEP), ky = 1 / (s.perNorth * DEEP);
  const mid = (from + to) / 2, half = (to - from) / 2 + 2, round = ringRound(s.focal), perTurn = round / (Math.PI * 2);
  const flat = Math.max(0.12, Math.hypot(s.sunE, s.sunN)), lx = (s.sunE / flat) * DEEP * s.perEast, ly = -(s.sunN / flat) * DEEP * s.perNorth, falls = Math.max(0.16, s.sunUp) / flat;
  const camera = s.height / DEEP;
  /** One head at (`e` east, `n` north), as wide as `r`, its middle `z` high. */
  const put = (e: number, n: number, r: number, z: number, thin: number, kind: number, ice: number, dust: number, lit: number, seed: number): void => {
    const far = Math.sqrt(e * e + n * n);
    // (One hangs in clear air: a head that would close over the eye is a smaller one.)
    const room = Math.sqrt(far * far + (z - camera) * (z - camera)) - 0.42;
    if (r > room) r = room;
    if (r < 0.05 || heads >= MOST) return;
    let way = Math.atan2(e, n) * perTurn - mid;
    way -= Math.round(way / round) * round;
    const wide = far > r ? Math.asin(Math.min(1, (r * 1.2) / far)) * perTurn : round / 2;
    if (Math.abs(way) - wide > half) return;
    const p = heads;
    heads += 1;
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
  const l = Math.min(3, Math.floor(s.finest)), ends = NEAR_ENDS / DEEP;
  let asked = 0;
  const grid = function* (size: number, reach: number, salt: number, each: (x: number, y: number, e: number, n: number, i: number, j: number) => void): Generator<void, void, void> {
    const i0 = Math.floor((s.x - reach / kx) / size), i1 = Math.ceil((s.x + reach / kx) / size), j0 = Math.floor((s.y - reach / ky) / size), j1 = Math.ceil((s.y + reach / ky) / size);
    for (let j = j0; j <= j1; j += 1) {
      asked += i1 - i0;
      if (asked > 170) { asked = 0; yield; level(skin, l, s.x, s.y, 14); }
      for (let i = i0; i <= i1; i += 1) {
      const x = (i + 0.15 + 0.7 * draw(i, j, salt)) * size, y = (j + 0.15 + 0.7 * draw(i, j, salt + 1)) * size;
      const e = (x - s.x) * kx, n = -(y - s.y) * ky;
      if (e * e + n * n < reach * reach) each(x, y, e, n, i, j);
      }
    }
  };
  level(skin, l, s.x, s.y, 14);
  // The last deck, and the second, as wide low heads side by side.
  if (camera < 3) yield* grid(1.25, Math.min(ends, 9), 11, (x, y, e, n, i, j) => { const o = read(x, y), low = cells[o + 2]; put(e, n, 1.1 + 0.35 * draw(i, j, 13), -1.12 + (low / 255) * 0.12, 0.3, 3, 255 - low, cells[o + 1], 0.75, draw(i, j, 14)); });
  yield* grid(0.92, ends, 21, (x, y, e, n, i, j) => {
    const o = read(x, y), low = cells[o + 2];
    if (low < 84) return;
    const over = bodyOf(cells[o], low) > 0.2 ? 0.5 : 1, z = -0.66 + (low / 255) * 0.14;
    put(e, n, (0.5 + 0.35 * draw(i, j, 23)) * (0.7 + 0.3 * clamp01((low - 84) / 60)), z, 0.42, 2, low, cells[o + 1], over * (1 - 0.45 * shaded(x, y, z)), draw(i, j, 24));
  });
  // The first deck: great heads, and smaller ones on their shoulders where one is near enough to tell.
  yield* grid(0.74, ends, 31, (x, y, e, n, i, j) => {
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
  yield* grid(TOWER_GRID, ends, 81, (x, y, e, n, i, j) => {
    const o = read(x, y), t = cells[o + 3];
    if (t <= TOWER_FROM) return;
    const strong = clamp01((t - TOWER_FROM) / (255 - TOWER_FROM)), top = 0.16 + 0.62 * strong + 0.16 * draw(i, j, 83), r0 = 0.36 + 0.22 * strong + 0.12 * draw(i, j, 84), dust = cells[o + 1] * 0.45;
    let z = -0.92, a = draw(i, j, 85) * 6.283, ce = e, cn = n;
    for (let k = 0; k < 9 && z < top; k += 1) {
      const up = clamp01((z + 0.92) / (top + 0.92)), r = r0 * (1.08 - 0.62 * up + 0.42 * clamp01((up - 0.72) / 0.28)) * (0.85 + 0.3 * draw(i, j, 90 + k));
      const under = z < -0.25 ? 0.7 : 1, lit = under * (1 - 0.35 * (z > 0 ? 0 : shaded(x, y, z)));
      put(ce, cn, r, z, 0.9, 4, 205 + 45 * up, dust, lit, draw(i, j, 100 + k));
      for (let q = 0; q < 4; q += 1) {
        const w = a + q * 1.57 + draw(i, j, 110 + k * 5 + q), b = r * (0.42 + 0.22 * draw(i, j, 150 + k * 5 + q));
        put(ce + Math.cos(w) * r * 0.78, cn + Math.sin(w) * r * 0.78, b, z + r * (0.7 * draw(i, j, 190 + k * 5 + q) - 0.2), 0.95, 4, 210 + 40 * up, dust, lit, draw(i, j, 230 + k * 5 + q));
      }
      z += r * 0.78; a += 1.1;
      ce += Math.cos(a) * r * 0.16; cn += Math.sin(a) * r * 0.16;
    }
  });
  // A great storm's wall: where the grown air turns hard against the ball's turning a front stands, heap on heap, twice as high as any tower, and seen from farther than all else.
  const { cells: map, w: mw, h: mh } = skin.air;
  yield* grid(1.3, WALL_SEEN, 401, (x, y, e, n, i, j) => {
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
  yield* grid(2.1, Math.min(ends, 8), 301, (x, y, e, n, i, j) => {
    const o = read(x, y);
    if (draw(i, j, 303) > 0.45 || cells[o + 2] < 105) return;
    const z = 0.02 + 0.3 * draw(i, j, 304);
    for (let k = -2; k <= 2; k += 1) put(e + k * 0.52, n + 0.16 * Math.sin(k * 1.3 + i), 0.55 - 0.09 * Math.abs(k), z + 0.02 * k, 0.13, 5, 225, cells[o + 1] * 0.3, 1.05, draw(i, j, 305 + k));
  });
  yield;
  // Each column's own list.
  const many = to - from + 1;
  if (first.length < many) first = new Int32Array(many + 64);
  first.fill(-1, 0, many);
  links = 0;
  // (The farthest first, so that each column's list begins with the nearest: what stands behind that needn't be worked out.)
  const order = new Float64Array(heads);
  for (let p = 0; p < heads; p += 1) order[p] = Math.floor((pFar[p] - pWide[p]) * 4096 + 65536) * 16384 + p;
  order.sort();
  for (let k = heads - 1; k >= 0; k -= 1) {
    const p = order[k] % 16384;
    const a = Math.max(from, Math.floor(pWay[p] - pHalf[p])), b = Math.min(to, Math.ceil(pWay[p] + pHalf[p]));
    if (links + b - a + 1 > chain.length) { const size = Math.max(65536, (links + b - a + 1) * 2), c = new Int32Array(size), d = new Int32Array(size); c.set(chain); d.set(owner); chain = c; owner = d; }
    for (let c = a; c <= b; c += 1) { chain[links] = first[c - from]; owner[links] = p; first[c - from] = links; links += 1; }
  }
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
/** How far round a ball a place on its disc lies, for its distance from the middle, squared (64 steps): what is on it crowds together toward its edge. */
const BEND = Float32Array.from({ length: 66 }, (_, n) => { const d = Math.sqrt(Math.min(1, n / 64)); return d < 0.05 ? 1 : (Math.asin(d) / d) * (1 + 0.25 * d * d); });
/**
 * The nearest cloud at each row, and the next behind it (`back`): how far off, whose head, where on its disc, and how much of it there is (`much`: 1 and over, it hides all; under that
 * a thin edge). `last`: how far off the one behind that is, as far as it was met. `shut`: neither is anything seen through the nearest there, nor does light come through it: what stands behind needn't be known.
 */
const near = new Float32Array(2600), who = new Int32Array(2600), side = new Float32Array(2600), over = new Float32Array(2600), much = new Float32Array(2600), shut = new Uint8Array(2600);
const back = new Float32Array(2600), who2 = new Int32Array(2600), side2 = new Float32Array(2600), over2 = new Float32Array(2600), much2 = new Float32Array(2600), last = new Float32Array(2600);
/**
 * How deep into a head one still sees past it, and how deep light still comes through (as shares of its disc: 0 at its edge, 1 in its middle). A far one is a few cells wide: there both
 * go as many CELLS deep as they must to be told, or its edge is one white line.
 */
const softOf = (cells: number): number => (cells > 21 ? 0.24 : cells < 12.5 ? 0.4 : 5 / cells), glowOf = (cells: number): number => (cells > 28 ? 0.5 : cells < 20 ? 0.7 : 14 / cells);
/** How light each of the tones' steps is, 0 to 255; and how much is seen through so much air (of what one sees through at all), from a table. */
const STEP_LIGHT = Float64Array.from({ length: TONES + 3 }, (_, n) => Math.min(1, n / TONES) ** 2 * 255);
const THIN = Float32Array.from({ length: 1282 }, (_, n) => Math.exp(-((n / 256) ** 1.3)));
const thinned = (x: number): number => (x <= 0 ? 1 : x >= 5 ? 0 : THIN[(x * 256 + 0.5) | 0]);
/** One column of the ring: the nearest head at each cell, then how each is lit. */
function column(at: number): void {
  const s = seen, { look, ink, focal, height } = s, { step, low, light, part, round } = ring, out = ring.ink, top = ring.r0, tall = ring.r1;
  const col = (((ring.c0 + at) % round) + round) % round, base = col * ring.tall, camera = height / DEEP, tile = s.skin.curls[1], heaped = heapOf();
  near.fill(1e9, top, tall); back.fill(1e9, top, tall); much.fill(0, top, tall); shut.fill(0, top, tall); last.fill(1e9, top, tall);
  const way = (col / round) * Math.PI * 2, east = Math.sin(way), north = Math.cos(way);
  for (let link = first[at]; link >= 0; link = chain[link]) {
    const p = owner[link], r = pWide[p], turn = ((pWay[p] - col - Math.round((pWay[p] - col) / round) * round) / round) * Math.PI * 2;
    const far = pFar[p] * Math.cos(turn), aside = -pFar[p] * Math.sin(turn);
    if (far <= 0.02) continue;
    const u = aside / r, z = pHigh[p] - camera - (pFar[p] * pFar[p] * DEEP) / 2, thin = pFlat[p], k = focal / far, seed = (pSeed[p] * 60000) | 0;
    // (As far up and down as its skin can stand out there at all.)
    const stands = 1.376 - u * u;
    if (stands <= 0) continue;
    const reach = r * thin * Math.min(1.16, Math.sqrt(stands));
    let r0 = Math.ceil(UP * focal - (z + reach) * k - 0.5), r1 = Math.ceil(UP * focal - (z - reach) * k - 0.5);
    if (r0 < top) r0 = top;
    if (r1 > tall) r1 = tall;
    const per = 1 / (k * r * thin), mid = (UP * focal - z * k - 0.5);
    const wide = k * r, soft = pKind[p] === 5 ? 1.5 : softOf(wide), whole = 1.1 / soft, glow = glowOf(wide);
    // (One very near is torn less: its frays, many cells wide each, hung down from it as straight strips.)
    const torn = far > 1.4 ? 1 : far < 0.5 ? 0.36 : far / 1.4;
    const tu = ((u * 46 + 512) | 0) + (seed & 255);
    // (What stands wholly behind another needn't be asked after.)
    const front = far - r * 1.2;
    for (let row = r0; row < r1; row += 1) {
      const hidden = front >= near[row];
      if (hidden && (shut[row] === 1 || front >= back[row])) continue;
      const v = (mid - row) * per, e = 1 - u * u - v * v;
      // (Behind what hides it, it only keeps the light from coming through there: its ball will do.)
      if (hidden && much[row] >= 1) { if (e > 0) { const deep = far - Math.sqrt(e) * r * 0.9; if (deep < back[row]) { back[row] = deep; much2[row] = e * whole; } } continue; }
      // (Its edge isn't a circle: its swellings stand out there too, and the stirred air frays it.)
      const q = ((((v * 46 + 512 + (seed >> 8)) | 0) & 255) << 8) | (tu & 255), d = (e < 0 ? e * 1.8 : e) + ((tile[q << 1] - 128) * 0.0025 + (heaped[q * 3 + 2] - 150) * 0.0034) * torn;
      if (d <= 0) continue;
      const deep = far - Math.sqrt(d) * r * 0.9, m = d * whole;
      if (deep < near[row]) {
        // (What was nearest is the next now; where that is thin itself, some cells of it are seen past.)
        if (much[row] >= 1 || much[row] >= FRAY[((row * 7 + at * 3) & 7) * 8 + ((at * 5 + row) & 7)]) { last[row] = back[row]; back[row] = near[row]; who2[row] = who[row]; side2[row] = side[row]; over2[row] = over[row]; much2[row] = much[row]; }
        near[row] = deep; who[row] = p; side[row] = u; over[row] = v; much[row] = m; shut[row] = m >= 1 && e >= glow ? 1 : 0;
      } else if (deep < back[row] && shut[row] === 0 && (m >= 1 || m >= FRAY[((row * 7 + at * 3) & 7) * 8 + ((at * 5 + row) & 7)])) { last[row] = back[row]; back[row] = deep; who2[row] = p; side2[row] = u; over2[row] = v; much2[row] = m; }
    }
  }
  const [sr, sg, sb] = s.sun, day = s.day, deepHere = Math.max(0, -camera), [hr, hg, hb] = look.haze;
  // How far one sees: over the tops as far as the ball goes; among the clouds some dozen of their heights; at the bottom a few. (In DEEP.)
  const sight = 9 - 5.4 * clamp01(deepHere * 1.6 + 0.2) - 2.4 * clamp01(deepHere * 1.7 - 0.75);
  // The sun, by this column's own right, up and away.
  const sunRight = s.sunE * north - s.sunN * east, sunAway = s.sunE * east + s.sunN * north, { sunUp } = s;
  const floorAt = -1.06, [kr, kg, kb] = s.black, wr = 1 / (look.reach[0] * look.reach[0]), wg = 1 / (look.reach[1] * look.reach[1]), wb = 1 / (look.reach[2] * look.reach[2]);
  for (let row = top; row < tall; row += 1) {
    const slope = (UP * focal - row - 0.5) / focal;
    const first = near[row], cover = first < 1e8 ? much[row] : 0, next = back[row];
    // (Under the last deck only the dark; over it, clear air.)
    const floor = cover < 1 && slope < -1e-4 ? (floorAt - camera) / slope : 1e9, floored = floor > 0 && floor * DEEP <= NEAR_ENDS * 0.9 && height <= DEEP * 3;
    // Its thin edge is a part of its own colour and a part of what stands behind it. (Only where that is the open sky, which isn't known here, some cells of it are left out.)
    const past = cover > 0 && cover < 1 && (next < 1e8 || floored);
    if (cover === 0 ? !floored : !past && cover < FRAY[((row * 7 + at * 3) & 7) * 8 + ((at * 5 + row) & 7)]) { step[base + row] = NONE; continue; }
    let red = 0, green = 0, blue = 0, shows = first, wall = false;
    for (let layer = past ? 1 : 0; layer >= 0; layer -= 1) {
      const behind = layer === 1;
      let far = behind ? next : first, li = 0.62, tone = 90, dust = 128, kind = 3, z = floorAt;
      if (far < 1e8) {
        const p = behind ? who2[row] : who[row], u = behind ? side2[row] : side[row], v = behind ? over2[row] : over[row]; kind = pKind[p];
        const seed = (pSeed[p] * 60000) | 0, e = 1 - u * u - v * v, size = kind === 4 || kind === 1 || kind === 6 ? 1 : 0.6, cells = (focal * pWide[p]) / far;
        z = camera + slope * far;
        // Its folds are its own swellings, laid round the ball: smaller and closer toward its edge; and where one is near enough, theirs on them.
        const bend = BEND[e > 0 ? ((1 - e) * 64) | 0 : 64] * 36, x = u * bend + (seed & 255), y = v * bend + (seed >> 8);
        const a = (((y & 255) << 8) | (x & 255)) * 3, b = ((((y * 4.7 + x * 1.3) & 255) << 8) | ((x * 4.7 - y * 1.3) & 255)) * 3, close = clamp01((cells - 45) / 90);
        const bu = ((heaped[a] - 128) * 0.0082 + (heaped[b] - 128) * 0.0042 * close) * size, bv = ((heaped[a + 1] - 128) * 0.0082 + (heaped[b + 1] - 128) * 0.0042 * close) * size;
        const fold = heaped[a + 2] * 0.0039;
        const faces = (u + bu) * sunRight + (v + bv) * sunUp - (e > -0.25 ? Math.sqrt((e + 0.25) * 0.8) : 0) * sunAway;
        li = pLit[p] * (0.4 + 0.24 * clamp01(0.5 + 0.5 * (v + bv)) + 0.68 * clamp01(0.3 + faces * 0.85));
        // Light goes through where it is thin: brighter toward the sun, a little all round; and evenly less the thicker it is, over many cells (by the ball it is, not by its frayed skin).
        // (As much as there is air behind it: before another cloud a thin edge lets through nothing but that one's own dimness. Where that one is thin itself, some still comes.)
        // (And the next one's own, or it would go out all at once where the first one's edge begins.)
        const thin = e < 0.7 ? 1 - (e + 0.25) / (glowOf(cells) + 0.25) : 0;
        if (thin > 0) { const then = behind ? last[row] : next, air = then > 1e8 ? 1 : 1 - (1 - clamp01((then - far - 0.6) * 0.4)) * (behind || much2[row] > 1 ? 1 : much2[row]); li += pLit[p] * thin * thin * air * (0.14 + 0.5 * clamp01(sunAway * 0.9 + 0.35 * v + 0.3 * u * sunRight)); }
        li *= 0.66 + 0.46 * fold;
        tone = pIce[p] + v * 16 + fold * 22 - 14; dust = pDust[p];
      } else far = floor; // (Nothing there: the dark under the last deck.)
      const dep = z < 0 ? -z : 0, fog = 1 - thinned((kind === 6 ? far * 0.45 : far) / sight);
      const d2 = dep * dep, dr = less(d2 * wr), dg = less(d2 * wg), db = less(d2 * wb);
      const i = ((dust >> 4) * 64 + (tone < 0 ? 0 : tone > 252 ? 63 : tone >> 2)) * 3;
      let cr = ink[i], cg = ink[i + 1], cb = ink[i + 2];
      if (kind === 2 || kind === 3) {
        const c = kind === 3 ? look.third : look.second, own = kind === 3 ? 0.85 : 0.4 + 0.6 * clamp01(deepHere * 3), f = 0.7 + tone / 420;
        cr = (cr + (c[0] - cr) * own) * f; cg = (cg + (c[1] - cg) * own) * f; cb = (cb + (c[2] - cb) * own) * f;
      }
      const ember = look.ember * dep * dep * (kind === 2 || kind === 3 ? 1 : 0.6) * (0.7 + 0.5 * (1 - tone / 255));
      let r0 = cr * li * day * sr * dr, g0 = cg * li * day * sg * dg, b0 = cb * li * day * sb * db;
      // The air between: paler over the tops and among them, and with the depth as dark as the depth is.
      const airy = 0.8 * day, mean = deepHere * 0.5 + dep * 0.5, m2 = mean * mean;
      r0 += (hr * airy * sr * less(m2 * wr) - r0) * fog; g0 += (hg * airy * sg * less(m2 * wg) - g0) * fog; b0 += (hb * airy * sb * less(m2 * wb) - b0) * fog;
      r0 += look.glow[0] * ember; g0 += look.glow[1] * ember; b0 += look.glow[2] * ember;
      if (behind) { red = r0; green = g0; blue = b0; shows = far; wall = kind === 6; }
      else if (past) { red += (r0 - red) * cover; green += (g0 - green) * cover; blue += (b0 - blue) * cover; if (cover > 0.4) { shows = far; wall = kind === 6; } }
      else { red = r0; green = g0; blue = b0; shows = far; wall = kind === 6; }
    }
    let most = red > green ? red : green;
    if (blue > most) most = blue;
    if (most < 0.5) most = 0.5;
    const fit = most > 255 ? 255 / most : 1;
    red *= fit; green *= fit; blue *= fit;
    out[base + row] = (red | 0) | ((green | 0) << 8) | ((blue | 0) << 16);
    // The two tones it lies between (TONES: the light in steps, evener to the eye by its root).
    const lum = most * fit, q = Math.sqrt(lum / 255) * TONES, q0 = Math.floor(q), k0 = STEP_LIGHT[q0] / lum, k1 = STEP_LIGHT[q0 + 1] / lum;
    low[base + row] = (0xff000000 | (Math.max(kb, blue * k0) << 16) | (Math.max(kg, green * k0) << 8) | Math.max(kr, red * k0)) >>> 0;
    light[base + row] = (0xff000000 | (Math.max(kb, Math.min(255, blue * k1)) << 16) | (Math.max(kg, Math.min(255, green * k1)) << 8) | Math.max(kr, Math.min(255, red * k1))) >>> 0;
    part[base + row] = (q - q0) * 255;
    // (A wall far off counts as nearer than it is, so that no far tops are drawn before it.)
    step[base + row] = Math.max(0, Math.min(wall ? WALL_STEP : STEPS - 1, Math.round(Math.log((shows * DEEP) / FIRST) * PER_STEP)));
  }
}
const PER_STEP = 1 / Math.log(STEP);
const WALL_STEP = Math.floor(Math.log((DEEP * 3.4) / FIRST) * PER_STEP);
