import { HOME } from './home-switch';
import { CYCLICAL_SEED, H, LATTICES, W, foldsAt, hash, movesAt, patchAt, patchRailsOf, type Cycle, type HolePlaces } from './rails';
import { thickOf } from './true-map';

/**
 * CYCLICAL OMEGA's PLACES (DESIGN OMEGA-STRUCTURE, part 4; PORTABLE: pure, seeded, no clock, no browser, the same on every
 * machine). Where each galaxy sits in the web, and what that makes it.
 *
 * - **The patches.** A dot is named by where it STARTED, on HIGH's matter lattice (190 x 95 = 18,050 patches, "18,050
 *   galaxies"). A LOW or MEDIUM dot starts at a point that falls in exactly one HIGH patch, so every DETAIL gives one dot's
 *   patch the same answer.
 * - **The place** of a patch is read from the ripples at the patch's middle (`foldsAt`, rails.ts): a place that folds twice
 *   before the web stops growing (`d2` within `KNOT_GROWTH`) is a KNOT, once (`d1` within `THREAD_GROWTH`) a THREAD, never a VOID.
 * - **The kind** follows the place (real life's rule): VOID dwarf, THREAD spiral, KNOT giant. The patch each cosmos hole was
 *   born in is its knot's SEAT: a giant, whatever its place reads. HOME (the patches whose middle lies in LOW's middle patch,
 *   as the old home was found) is a spiral.
 * - **The heart** (a supermassive hole at the galaxy's middle): its radius in the galaxy's own units, and its mass in suns.
 */

/** The patches' lattice: columns by rows. */
export const PATCHES_HIGH: readonly [number, number] = LATTICES.high.matter;

/** The growth a patch must fold by (the whole web's, 1; a thread's, tuned on 20 cycles of 18,050 patches to about 12 / 40 / 48 per cent: the design's one reference growth (0.6 of the cycle) landed 10 / 52 / 37). */
export const KNOT_GROWTH = 1; /* REAL A11 */
export const THREAD_GROWTH = 0.58; /* REAL A11 */

export type PlaceId = 'void' | 'thread' | 'knot';
export type KindId = 'dwarf' | 'spiral' | 'giant';
/** Codes in `Places.place` and `Places.kind`. */
export const PLACE_IDS: readonly PlaceId[] = ['void', 'thread', 'knot'];
export const KIND_IDS: readonly KindId[] = ['dwarf', 'spiral', 'giant'];
export const KIND_OF_PLACE: Record<PlaceId, KindId> = { void: 'dwarf', thread: 'spiral', knot: 'giant' };

/** What each kind holds, and its width (light-years, the readout's words). */
export const KINDS: Record<KindId, { systems: number; ly: number }> = {
  dwarf: { systems: 96, ly: 32_000 }, /* REAL A12 C1 */
  spiral: { systems: 224, ly: 100_000 }, /* REAL A12 C1 */
  giant: { systems: 320, ly: 138_000 }, /* REAL A12 C1 */
};

export type Places = {
  cols: number;
  rows: number;
  /** Per patch (row * cols + column): the place and kind codes (0 void / dwarf, 1 thread / spiral, 2 knot / giant). */
  place: Uint8Array;
  kind: Uint8Array;
  /** 1 where the patch is HOME (nowhere while `HOME.on` is off). */
  home: Uint8Array;
  /** The cosmos hole whose seat the patch is, or -1. */
  seat: Int16Array;
  /** Each cosmos hole's seat: the patch's index. */
  seatPatch: Int32Array;
};

/** The HIGH patch (column, row) a starting place falls in. */
export function highPatchOf(qx: number, qy: number): [number, number] {
  const patch = patchAt(qx, qy);
  return [patch % PATCHES_HIGH[0], Math.floor(patch / PATCHES_HIGH[0])];
}

/** The patch's middle, as a starting place. */
export function patchMiddle(c: number, r: number): { x: number; y: number } {
  return { x: ((c + 0.5) / PATCHES_HIGH[0]) * W, y: ((r + 0.5) / PATCHES_HIGH[1]) * H };
}

/** LOW's middle patch, where home has always been found (galaxies.ts HOME_PATCH): column 47, row 23 of 94 x 47. */
const HOME_LOW: readonly [number, number] = [Math.floor(LATTICES.low.matter[0] / 2), Math.floor(LATTICES.low.matter[1] / 2)];

function lowPatchOf(x: number, y: number): [number, number] {
  const [cols, rows] = LATTICES.low.matter;
  return [Math.min(cols - 1, Math.floor((x / W) * cols)), Math.min(rows - 1, Math.floor((y / H) * rows))];
}

const CACHE = new WeakMap<Float64Array, Places>();
/** The places of a cycle that is one cut of THE BLOCK (`block-cut.ts`), by its ripples: what `placesOf` says of it. */
export const keepPlaces = (ripples: Float64Array, places: Places): void => void CACHE.set(ripples, places);

/**
 * A cycle's places, made once and kept with it (a few milliseconds over 18,050 patches; the same for a cycle at every DETAIL,
 * since the ripples and the holes are). Takes only what the ripples and the holes give.
 */
export function placesOf(cycle: Cycle): Places {
  const kept = CACHE.get(cycle.ripples);
  if (kept) return kept;
  const [cols, rows] = PATCHES_HIGH;
  const n = cols * rows;
  const out: Places = {
    cols,
    rows,
    place: new Uint8Array(n),
    kind: new Uint8Array(n),
    home: new Uint8Array(n),
    seat: new Int16Array(n).fill(-1),
    seatPatch: new Int32Array(cycle.holes.length),
  };
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const i = r * cols + c;
      const at = patchMiddle(c, r);
      const low = lowPatchOf(at.x, at.y);
      if (HOME.on && low[0] === HOME_LOW[0] && low[1] === HOME_LOW[1]) out.home[i] = 1;
      const f = foldsAt(cycle, at.x, at.y);
      const place = f.d2 <= KNOT_GROWTH ? 2 : f.d1 <= THREAD_GROWTH ? 1 : 0;
      out.place[i] = place;
      out.kind[i] = out.home[i] ? 1 : place;
    }
  }
  // (THE TRUE MAP: the WORD for where a galaxy stands goes by where it does stand: the thickest are knots and the next threads, as many of each as the ripples say. What KIND it is, and when it lights, still goes by the ripples.)
  const by = (cycle as Cycle & Partial<HolePlaces>).true;
  if (by !== undefined) {
    const at = Array.from({ length: n }, (_, i) => patchMiddle(i % cols, Math.floor(i / cols)));
    const thick = thickOf(by.table, at.map((p) => p.x), at.map((p) => p.y), W, (share) => movesAt(cycle.n, share));
    const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => thick[b] - thick[a] || a - b);
    const knots = out.place.filter((p) => p === 2).length;
    const threads = out.place.filter((p) => p === 1).length;
    order.forEach((i, rank) => void (out.place[i] = rank < knots ? 2 : rank < knots + threads ? 1 : 0));
  }
  // Seats: the patch each hole was born in; a taken one (home, or another hole's) goes to the nearest free patch.
  for (let h = 0; h < cycle.holes.length; h += 1) {
    const [c0, r0] = highPatchOf(cycle.holes[h].qx, cycle.holes[h].qy);
    let found = -1;
    for (let ring = 0; found < 0 && ring < Math.max(cols, rows); ring += 1) {
      for (let dr = -ring; dr <= ring && found < 0; dr += 1) {
        for (let dc = -ring; dc <= ring; dc += 1) {
          if (Math.max(Math.abs(dc), Math.abs(dr)) !== ring) continue;
          const c = (((c0 + dc) % cols) + cols) % cols;
          const r = (((r0 + dr) % rows) + rows) % rows;
          const i = r * cols + c;
          if (out.home[i] || out.seat[i] >= 0) continue;
          found = i;
          break;
        }
      }
    }
    out.seat[found] = h;
    out.seatPatch[h] = found;
    out.kind[found] = 2;
  }
  CACHE.set(cycle.ripples, out);
  return out;
}

/** The index of the patch a starting place falls in. */
export const patchIndexOf = patchAt;

/** What a starting place holds: its patch, place, kind, and the cosmos hole it is the seat of (-1: none). */
export function placeAt(places: Places, qx: number, qy: number): { index: number; place: PlaceId; kind: KindId; seat: number; home: boolean } {
  const index = patchIndexOf(qx, qy);
  return { index, place: PLACE_IDS[places.place[index]], kind: KIND_IDS[places.kind[index]], seat: places.seat[index], home: places.home[index] === 1 };
}

/**
 * A galaxy's CAST (OMEGA GRAND part 9): the part of the colour wheel its suns keep to. `at` is the wheel's place (0 to 1,
 * wrapping) of the middle of its colours, `wide` the arc's width as a fraction of the wheel (HOME's is the whole wheel).
 * Nearby galaxies' casts are near each other, so the web has provinces of colour.
 */
export type Cast = { at: number; wide: number };

/** Provinces across the cosmos's width (and its height, in the same size: H is half of W). */
export const CAST_PROVINCES = 6;
/** How far a galaxy's own cast may stray from its province's, either way (fraction of the wheel). */
export const CAST_STRAY = 0.08;
/** Where gold and red sit on the wheel: a giant's cast is pulled halfway there. */
export const CAST_GOLD = 0.1;
/** The cast's widths by kind. */
export const CAST_WIDE: Record<KindId, number> = { dwarf: 0.2, spiral: 0.35, giant: 0.25 };

const smooth = (t: number): number => t * t * (3 - 2 * t);

/** The seeded smooth field over the cosmos, 0 to 1: value noise on a periodic lattice, `CAST_PROVINCES` across. */
export function provinceAt(x: number, y: number): number {
  const cols = CAST_PROVINCES;
  const rows = Math.round(CAST_PROVINCES * (H / W));
  const gx = ((((x / W) % 1) + 1) % 1) * cols;
  const gy = ((((y / H) % 1) + 1) % 1) * rows;
  const x0 = Math.floor(gx);
  const y0 = Math.floor(gy);
  const fx = smooth(gx - x0);
  const fy = smooth(gy - y0);
  const v = (c: number, r: number): number => hash(CYCLICAL_SEED, 41, ((c % cols) + cols) % cols, ((r % rows) + rows) % rows) / 4294967296;
  const top = v(x0, y0) * (1 - fx) + v(x0 + 1, y0) * fx;
  const bottom = v(x0, y0 + 1) * (1 - fx) + v(x0 + 1, y0 + 1) * fx;
  return top * (1 - fy) + bottom * fy;
}

/** The cast of the galaxy in patch `patch` (`patchIndexOf`), of kind `kind`; `home`: the whole wheel. */
export function castOf(kind: KindId, patch: number, home = false): Cast {
  if (home) return { at: 0.5, wide: 1 };
  const at = patchMiddle(patch % PATCHES_HIGH[0], Math.floor(patch / PATCHES_HIGH[0]));
  const stray = (hash(CYCLICAL_SEED, 42, patch) / 4294967296 - 0.5) * 2 * CAST_STRAY;
  let wheel = provinceAt(at.x, at.y) + stray;
  // A giant's colours are pulled halfway toward gold and red, by the short way round the wheel.
  if (kind === 'giant') {
    const d = CAST_GOLD - wheel;
    wheel += (d - Math.round(d)) * 0.5;
  }
  return { at: ((wheel % 1) + 1) % 1, wide: CAST_WIDE[kind] };
}

/** A cosmos hole's mass in suns, per unit of its mass (the figures run 0.3 to 40 billion and more). */
export const SUNS_PER_MASS = 1_000_000_000; /* REAL A8 A9 */

/** A heart: its black disc's radius in the galaxy's own units, and its mass in suns. */
export type Heart = { r: number; suns: number };

/** A black hole's own radius for one sun's mass, in light-years (2.953 km); and its dark disc's, as it is seen, in those. */
const LY_PER_SUN = 3.1215e-13; /* REAL C6 */
const DARK = Math.sqrt(27) / 2;
/** THE HOLE IS FAR: how big the dark disc of a hole of so many suns truly is, its radius in the galaxy's units (`lyPerUnit` light-years each). */
export const darkOfSuns = (suns: number, lyPerUnit: number): number => (DARK * LY_PER_SUN * suns) / lyPerUnit;

/** Home's own heart: radius 10, 4 million suns, as our own galaxy's. */
export const HOME_HEART: Heart = { r: 10, suns: 4_000_000 }; /* REAL C5 */

/** A heart's mass in suns from its radius: `4,000,000 x (r / 10)^4.3`. */
export function sunsOfRadius(r: number): number {
  return 4_000_000 * Math.pow(r / 10, 4.3);
}

/** Radius ranges (galaxy units) by kind: a spiral's 6 to 14, a giant's 16 to 36. */
const RADIUS: Record<'spiral' | 'giant', [number, number]> = { spiral: [6, 14], giant: [16, 36] }; /* REAL C5 */

/** A seat's radius runs 36 to 60 over this range of its cosmos hole's mass in suns (log scale). */
export const SEAT = { from: 5e8, to: 1e11, least: 36, most: 60 };

/** The heart of a galaxy of this kind and seed (null: a dwarf has none). Never for a seat or home: `seatHeart`, `HOME_HEART`. */
export function heartOf(kind: KindId, seed: number): Heart | null {
  if (kind === 'dwarf') return null;
  const [lo, hi] = RADIUS[kind];
  const u = hash(CYCLICAL_SEED, 31, seed) / 4294967296;
  const r = lo + (hi - lo) * u;
  return { r, suns: sunsOfRadius(r) };
}

/** The heart of a knot's seat: sized by the cosmos hole's mass (cosmos units), its words that hole's own figure. */
export function seatHeart(mass: number): Heart {
  const suns = mass * SUNS_PER_MASS;
  const t = (Math.log(Math.max(suns, 1)) - Math.log(SEAT.from)) / (Math.log(SEAT.to) - Math.log(SEAT.from));
  return { r: SEAT.least + (SEAT.most - SEAT.least) * Math.max(0, Math.min(1, t)), suns };
}

/** For each galaxy a hole takes, the goo it takes with it (the web's 85 / 15). */
const WITH_GOO = 1 + (LATTICES.high.goo[0] * LATTICES.high.goo[1]) / (LATTICES.high.matter[0] * LATTICES.high.matter[1]);
/** A seat's cosmos hole's mass at the end of its cycle (what it holds then), in cosmos units: counted in galaxies, not in dots, so its heart is one size at every DETAIL. */
export function seatMass(cycle: Cycle & HolePlaces, hole: number): number {
  const lives = patchRailsOf(cycle);
  const taken = lives.owner.reduce((n, owner) => (owner === hole ? n + 1 : n), 0);
  return cycle.holes[hole].mass0 + taken * WITH_GOO * lives.unit;
}

/** A mass in suns, in words, as the hover reads it: `4.0 MILLION SUNS`, `1.2 BILLION SUNS`, `440,000 SUNS`. */
export function heartWords(suns: number): string {
  if (suns >= 1e9) return `${(suns / 1e9).toFixed(1)} BILLION SUNS`;
  if (suns >= 1e6) return `${(suns / 1e6).toFixed(1)} MILLION SUNS`;
  return `${(Math.round(suns / 1000) * 1000).toLocaleString('en-US')} SUNS`;
}
