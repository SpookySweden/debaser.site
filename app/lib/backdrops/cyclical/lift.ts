import { patchIndexOf, placesOf } from './places';
import { H, W, hash, type Cycle, type HolePlaces, type RailState } from './rails';
import { SHEET, wayOn } from './sheet';
import { heightsOf, TRUE_MAP } from './true-map';

/**
 * CYCLICAL OMEGA's web in depth (DIVE part 3; Luke, 2026-12-11: "you really feel yourself going to it and becoming surrounded
 * by everything that surrounds it and weeding through the universe on the way to it"). Each galaxy has a height over the map,
 * its LIFT: the web's voids stand high and its knots lie deep, and each galaxy a little of its own. The view comes down as it
 * is rolled in, to the height of the galaxy aimed at: those above it grow, slide out past the edges and are gone, those below
 * lag and stay behind as the far field.
 *
 * As a place: the cosmos is a slab a tenth as thick as it is wide, the camera coming straight down into it. How high over the
 * slab's middle it is (`heightOf`) is the one number the picture is made from; the zoom is that height seen from the galaxy aimed
 * at (one over how far off it is). So aiming at another changes what the zoom says and not one cell of the picture (`refocus`).
 *
 * PORTABLE: pure, seeded, no clock; the same on every machine and at every DETAIL (a galaxy's lift is its patch's, places.ts).
 */
export const LIFT = {
  /** How much of a lift is the web's, how much a galaxy's own. */
  web: 0.09,
  own: 0.03,
  /** The zooms the depth opens between: the flat map up to the first. */
  from: 2,
  to: 8,
  /** The lowest anything lies: the web's haze and its black holes, behind every galaxy. */
  floor: -0.12,
  /** How big a galaxy has grown (its own zoom) as it starts to fade, and as it is gone by. */
  fade: 60,
  gone: 120,
  /** The least and the most a galaxy's light is changed by. */
  light: [0.6, 1.3] as readonly number[],
  /** How far round a place its smooth lift is read, in universe widths. */
  round: 0.015,
};

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (v: number): number => clamp01(v) ** 2 * (3 - 2 * clamp01(v));
/** The shortest way round a thing that goes round: from minus a half to a half of it. */
const nearest = wayOn;

/** A cycle's lifts, a galaxy each: the web's part (smooth over the web) and the whole. `holes`: each cosmos hole's. */
export type Lifts = { readonly web: Float32Array; readonly lift: Float32Array; readonly holes: Float32Array };
const kept = new WeakMap<object, Lifts>();
/** The heights of a cycle that is one cut of THE BLOCK (`block-cut.ts`): the true ones, which `liftsOf` then says. */
export const keepLifts = (cycle: Cycle, lifts: Lifts): void => void kept.set(cycle, lifts);

/** The patches' lifts spread over their neighbours, `half` patches each way, three times over (a smooth hump). */
function spread(values: Float32Array, cols: number, rows: number, half: number): Float32Array {
  let from = values;
  const size = half * 2 + 1;
  for (let pass = 0; pass < 6; pass += 1) {
    const to = new Float32Array(values.length);
    const along = pass % 2 === 0;
    const [lines, length] = along ? [rows, cols] : [cols, rows];
    for (let line = 0; line < lines; line += 1) {
      const at = (n: number): number => (along ? line * cols + ((n + length) % length) : ((n + length) % length) * cols + line);
      let sum = 0;
      for (let n = -half; n <= half; n += 1) sum += from[at(n)];
      for (let n = 0; n < length; n += 1) {
        to[at(n)] = sum / size;
        sum += from[at(n + half + 1)] - from[at(n - half)];
      }
    }
    from = to;
  }
  return from;
}

/** A cycle's lifts, made once and kept with it (a few milliseconds). */
export function liftsOf(cycle: Cycle): Lifts {
  const had = kept.get(cycle);
  if (had !== undefined) return had;
  const by = (cycle as Cycle & Partial<HolePlaces>).true;
  if (by !== undefined && TRUE_MAP.heights) {
    // (THE TRUE MAP: as gravity has them, the web's and a galaxy's own in one.)
    const lift = heightsOf(by.table, cycle.matter.qx, cycle.matter.qy, W);
    const made = { web: lift, lift, holes: heightsOf(by.table, cycle.holes.map((hole) => hole.qx), cycle.holes.map((hole) => hole.qy), W) };
    kept.set(cycle, made);
    return made;
  }
  const places = placesOf(cycle);
  const { cols, rows, place } = places;
  const size = cols * rows;
  const raw = new Float32Array(size);
  for (let n = 0; n < size; n += 1) raw[n] = 1 - place[n];
  // Spread a little, so a thread is one slope, and a lot, so a void's middle is higher than its edge.
  const near = spread(raw, cols, rows, 2);
  const far = spread(raw, cols, rows, 7);
  // Then each by how many are under it: the deepest is at -1 and the highest at 1, and there are as many at every height.
  const ranks = new Float32Array(2049);
  const rung = (n: number): number => Math.round(((near[n] + far[n]) / 4 + 0.5) * 2048);
  for (let n = 0; n < size; n += 1) ranks[rung(n)] += 1 / size;
  for (let n = 0, under = 0; n < ranks.length; n += 1) {
    const here = ranks[n];
    ranks[n] = (under + here / 2) * 2 - 1;
    under += here;
  }
  const { matter } = cycle;
  const made = { web: new Float32Array(matter.n), lift: new Float32Array(matter.n), holes: new Float32Array(cycle.holes.length) };
  for (let i = 0; i < matter.n; i += 1) {
    const patch = patchIndexOf(matter.qx[i], matter.qy[i]);
    made.web[i] = LIFT.web * ranks[rung(patch)];
    made.lift[i] = made.web[i] + LIFT.own * ((hash(cycle.u, cycle.n, patch, 0x11f7) / 4294967296) * 2 - 1);
  }
  for (let k = 0; k < cycle.holes.length; k += 1) made.holes[k] = LIFT.web * ranks[rung(places.seatPatch[k])];
  kept.set(cycle, made);
  return made;
}

/** The web's own height at a place of the cosmos now: the galaxies' round it, the nearest counting most. */
export function webLiftAt(cycle: Cycle, rails: RailState, x: number, y: number): number {
  const { web } = liftsOf(cycle);
  const reach = LIFT.round * LIFT.round;
  let sum = 0;
  let all = 0;
  for (let i = 0; i < web.length; i += 1) {
    if (rails.matterIn[i] === 1) continue;
    const dy = nearest(rails.matterY[i] - y, H);
    const dx = nearest(rails.matterX[i] - x, W);
    const left = 1 - (dx * dx + dy * dy) / reach;
    if (left <= 0) continue;
    sum += web[i] * left * left;
    all += left * left;
  }
  // (A place with none round it is the middle of a void.)
  return all === 0 ? LIFT.web : sum / all;
}

/** How far the depth is open with the view so high: 0 (the flat map, from zoom `from` out) to 1. */
export const openAt = (height: number): number => (height <= 1 / LIFT.to ? 1 : smooth(Math.log(1 / LIFT.from / height) / Math.log(LIFT.to / LIFT.from)));

/** How high the view is, at zoom `z` of a galaxy of some lift. */
export function heightOf(z: number, lift: number): number {
  const flat = 1 / z;
  if (flat >= 1 / LIFT.from || lift === 0) return flat;
  if (flat + lift <= 1 / LIFT.to) return flat + lift;
  // Between the two (the higher the view the higher what is worked out from it, so one height fits).
  let low = flat - Math.abs(lift);
  let high = flat + Math.abs(lift);
  for (let k = 0; k < 44; k += 1) {
    const mid = (low + high) / 2;
    if (mid - openAt(mid) * lift > flat) high = mid;
    else low = mid;
  }
  return (low + high) / 2;
}

/** A galaxy's own zoom, the view being so high; 0 when the view has gone by it. */
export function zoomOf(height: number, lift: number): number {
  const off = height - openAt(height) * lift;
  return off * LIFT.gone > 1 ? 1 / off : 0;
}

/** The light a galaxy is drawn at, times its own: its own zoom against the one the view is at, and its fade as it goes by. */
export function lightOf(zoom: number, seen: number): number {
  const [least, most] = LIFT.light;
  return Math.min(most, Math.max(least, Math.sqrt(zoom / seen))) * passing(zoom);
}
/** How much of a galaxy there is as it goes by the view, or comes past it from behind: all of it (1) up to `fade`, none at `gone`. */
export const passing = (zoom: number): number => 1 - smooth((zoom - LIFT.fade) / (LIFT.gone - LIFT.fade));
/** The same for one that comes from behind the view of itself: in half a second or so, by how far before it that is. */
export const fromBehind = (zoom: number): number => smooth((LIFT.gone / zoom - 1) / 3);

/** A view of the web: the screen in cells, the camera's place over the map, its height, and the zoom it reads (`lightOf`). */
/** `k`: GL6b's spread (`spreadAt`), the places drawn that much further apart, the sizes (`zoom`) not; 1 when left out. */
export type LiftView = { readonly w: number; readonly h: number; readonly x: number; readonly y: number; readonly height: number; readonly seen: number; readonly k?: number };
/** Cells a unit of the cosmos at zoom 1 (`viewAt`'s). */
export const baseOf = (w: number, h: number): number => Math.max(w / W, h / H);

/** The same view, its zoom read from a galaxy of another lift (`null`: it has gone by that one). */
export function refocus(z: number, lift: number, to: number): number | null {
  const height = heightOf(z, lift);
  if (to === lift || openAt(height) === 0) return z;
  return zoomOf(height, to) || null;
}

/** The galaxies on the screen: which, where (in cells, not rounded), at what zoom of its own and what light. */
export type Lifted = { n: number; dot: Int32Array; x: Float32Array; y: Float32Array; zoom: Float32Array; light: Float32Array };
export const newLifted = (): Lifted => ({ n: 0, dot: new Int32Array(0), x: new Float32Array(0), y: new Float32Array(0), zoom: new Float32Array(0), light: new Float32Array(0) });

/**
 * Every galaxy in view, `margin` cells past the edges counted (at zoom 2 and over; under it each may be in view twice: the old way).
 * `over`: only these dots are looked at (its first `n`, in their order); `least`: only galaxies seen at a zoom above it. `until`: when what the edge of the
 * dark takes is gone from the picture, a moment past its date (`rim-look.ts`).
 */
export function placeDots(out: Lifted, cycle: Cycle, rails: RailState, view: LiftView, margin: number, least = 0, over?: { readonly dot: Int32Array; readonly n: number }, until?: Float32Array): void {
  const { lift } = liftsOf(cycle);
  const count = lift.length;
  if (out.dot.length < count) {
    out.dot = new Int32Array(count);
    out.x = new Float32Array(count);
    out.y = new Float32Array(count);
    out.zoom = new Float32Array(count);
    out.light = new Float32Array(count);
  }
  const { w, h, height, seen } = view;
  const base = baseOf(w, h);
  const spread = view.k ?? 1;
  const open = openAt(height);
  const { matterX, matterY, matterIn } = rails;
  let n = 0;
  const many = over === undefined ? count : over.n;
  for (let k = 0; k < many; k += 1) {
    const i = over === undefined ? k : over.dot[k];
    if (matterIn[i] === 1 && (until === undefined || rails.t >= until[i])) continue;
    const off = height - open * lift[i];
    if (off * LIFT.gone <= 1 || off * least >= 1) continue;
    const zoom = 1 / off;
    let dx = matterX[i] - view.x;
    if (!SHEET.flat) {
      if (dx > W / 2) dx -= W;
      else if (dx < -W / 2) dx += W;
    }
    const x = w / 2 + dx * base * zoom * spread;
    if (x < -margin || x >= w + margin) continue;
    let dy = matterY[i] - view.y;
    if (!SHEET.flat) {
      if (dy > H / 2) dy -= H;
      else if (dy < -H / 2) dy += H;
    }
    const y = h / 2 + dy * base * zoom * spread;
    if (y < -margin || y >= h + margin) continue;
    out.dot[n] = i;
    out.x[n] = x;
    out.y[n] = y;
    out.zoom[n] = zoom;
    out.light[n] = lightOf(zoom, seen);
    n += 1;
  }
  out.n = n;
}

/**
 * Which of those placed is nearest a cell, within `reach` of it (one going by, half faded, is not to be picked): its dot, or -1.
 * `half`: how far out from its middle a galaxy of this zoom is drawn; pointed at on it (or 8 cells off) it is always in reach.
 */
export function pickDot(placed: Lifted, x: number, y: number, reach: number, half?: (dot: number, zoom: number) => number): number {
  let best = -1;
  let bestD = Infinity;
  for (let n = 0; n < placed.n; n += 1) {
    if (placed.zoom[n] > (LIFT.fade + LIFT.gone) / 2) continue;
    const off = Math.hypot(placed.x[n] - x, placed.y[n] - y);
    const drawn = half === undefined ? 0 : half(placed.dot[n], placed.zoom[n]);
    if (off >= Math.max(reach, drawn === 0 ? 0 : drawn + 8)) continue;
    const d = drawn === 0 ? off : Math.max(0, off - drawn) + off * 0.01;
    if (d < bestD) [best, bestD] = [placed.dot[n], d];
  }
  return best;
}
