import { seeded } from '../starfieldplus/universe';
import { goneAt, momentOf, tableOf, TRUE_MAP, waysOf, type TrueTable } from './true-map';
import { fft2 } from './fft';
import { STILL_FROM, growthAt, timeOfGrowth, universeTime } from './cycle';
import { burnAt, leftAt } from './fate';
import { HOME } from './home-switch';
import { BY_HOLE, byEdgeOrHole, holeDate, massFar, massSide, centreAt, drawnFrom, drawnIn, massFrom, type DrawnIn } from './drawing-in';
import { fallMany, flowAt } from './ending';

/**
 * CYCLICAL OMEGA's universe "on rails" (SPEC-starfield-2.md, push 1; Luke, 2026-12-05: "treating it as a continuous but
 * parallel timeline from a seed. make the universe itself disperse and relfect the real one to a better degree with
 * variations based on the philosphy relating to primordial black holes").
 *
 * Every dot's whole life is fixed when its cycle is made: where the web carries it, when it ignites, how long it burns,
 * which black hole takes it and when. So any moment is worked out straight from the seed and the time, never added up
 * frame by frame: nothing drifts, a hidden tab costs nothing, and everyone sees the same universe at the same moment.
 *
 * The rule the theme keeps: up to today it follows the real universe as measured; after today it follows Luke's theory.
 * - THE WEB (real cosmology): ripples with the real spectrum's shape (rising, then falling past a turnover) on a periodic
 *   grid, grown by the Zel'dovich approximation, the standard first model of the cosmic web. "Sticky": a dot stops along
 *   the direction it first collapses in (it has reached a sheet), then slides along the sheet until it collapses the other
 *   way too (a thread or a knot). So threads stay sharp and every position is a formula of time.
 * - 85 / 15 (his B7, Q1): the goo (the dark matter) is 85% of the dots, ordinary matter 15%.
 * - GROWS WHERE OLD HOLES WERE (his answer to the Q2 stand-in): each cycle's ripples carry a bump at every black hole the
 *   last cycle had, so each universe inherits the last one's map.
 * - BLACK HOLES NEVER EVAPORATE (B7): a hole's mass only rises; what it takes never comes back.
 * - ENTROPY is how much is hidden (Luke, 2026-12-22): of all the matter, what has burned and what a hole has taken. It is
 *   what POTENTIAL is not, so the two always add up to 1: it never falls through a cycle, is 1 from POINT B to the turn
 *   (everything is inside), and 0 as the next cycle opens.
 * - INHERITED CONSTANTS (B9, "passing the constants of nature"): each cycle's gravity and burn rate come from the cycles
 *   before it, nudged by the seed.
 * - PBH SPREAD: a wide spread of the black holes' masses adds small-scale ripples (as primordial black holes would), so the
 *   web forms earlier and clumpier, and more black holes are born.
 *
 * - THE HOLES TAKE THE GOO TOO (Luke, 2026-12-05: "The holes take it too", "The black holes swallow the dust as well, so at
 *   POINT B the sky is dark, with only the holes left"): from EVENT HORIZON on, the goo falls into the black holes as the
 *   matter does, and by POINT B nothing is left outside them. The other two ways stay as a switch (`RAILS.gooAtPointB`):
 *   'even' (the field turns perfectly even and still) and 'frozen' (still in its web).
 */

/** What the goo does on the way to POINT B: Luke's answer is 'swallowed' (2026-12-05). */
export type GooAtPointB = 'even' | 'swallowed' | 'frozen';
export const RAILS = { gooAtPointB: 'swallowed' as GooAtPointB };

/** The one seed every visitor's universe comes from. */
export const CYCLICAL_SEED = 1205;

/** The universe is periodic, `W` across and `H` down (its own units), on a ripple grid of `GW` by `GH` (powers of two). */
export const W = 1;
export const H = 0.5;
export const GW = 256;
export const GH = 128;

export type Detail = 'high' | 'medium' | 'low';
/**
 * The dots, as lattices of columns by rows (twice as many columns as rows, as the universe is twice as wide). Goo and
 * matter are 85 / 15 to within a fraction of a per cent at every detail.
 */
export const LATTICES: Record<Detail, { goo: [number, number]; matter: [number, number] }> = {
  high: { goo: [452, 226], matter: [190, 95] }, /* REAL A2 A10 */
  medium: { goo: [320, 160], matter: [134, 67] },
  low: { goo: [226, 113], matter: [94, 47] },
};

/** The ripples' shape: rising with size up to a turnover (`k0`, in waves across the universe), falling past it. */
export const SPECTRUM = { k0: 6, smooth: 1.4 }; /* REAL A5 */
/**
 * How strongly the web grows: by POINT B about two dots in three have collapsed at least one way, most of them during DARK
 * MATTER (a flat web saturates near 70%, so stronger only sharpens it).
 */
export const AMP = { base: 3.5 };
/**
 * When matter ignites (shares of the cycle): nothing before FRICTION starts (`from`), knots spread over `knot` after their
 * collapse, sheets over `sheet`, voids from `void` over `voidSpread`. Tuned so burning peaks about a third of the way
 * through (SPEC: "Burning peaks about a third of the way through and then dies down").
 */
export const IGNITE = { from: 0.25, knot: 0.03, sheet: 0.08, void: 0.3, voidSpread: 0.12 }; /* REAL B11 */
/**
 * C7, THE SCARS (COSMOLOGY.md; his "each web grows along the last"): from cycle `from` on, the random part of a cycle's ripples
 * is its own fresh field and the fields of the `ages - 1` cycles before it, weighted `keep ^ age` (the same memory the holes and
 * the constants of nature have), set back to spread 1 before the one transform: each web shares about 0.65 of its pattern with
 * the last (half from the fields, the rest from the old holes' bumps, which it always shared: about 0.28 alone). `from` is the first hour of 2026-12-13 at the default hour's count (`CYCLE_EPOCH`), after it went live, so the web
 * people are in did not change under them (a reader with a shorter cycle has a higher count: theirs changes at their next load).
 */
export const SCARS = { from: 192, keep: 0.5, ages: 8 };

/**
 * THE ONE NUMBER TO SET AS THE MAP THAT GATHERS GENTLY LANDS: the first cycle that goes by it (as `SCARS.from`), counted in hours from `CYCLE_EPOCH`, 5 December 00:00 UTC. It has to
 * begin at least an hour after the site has it, so that nobody's universe changes under them: `node Temp/check-omega-gentle-from.cjs` says which that is now, and is red if this one is too soon.
 * 478: 24 December, 22:00 UTC. Once it has begun it is history: leave it.
 * That is at CYCLE 60, which everybody has who chose nothing. A cycle's number goes by its own length (`cycleAt`): whoever has a shorter CYCLE is past this number already and has the
 * new map with the next load, in the middle of a universe (Luke, at 10, is about number 2,850); a longer one comes to it later (at 180: 2 February). One number cannot suit them all.
 */
export const GENTLE_FROM = 478;

/**
 * THE MAP GATHERS GENTLY (docs/lanes/gentle-map/BRIEF.md): where everything stands, so that the galaxies come to stand in their threads and stay
 * there. WHEN each lights is not touched: the folds are still read against `growthAt`. Off: cell for cell as before.
 * - `from`: the first cycle that goes by it (`GENTLE_FROM`).
 * - `share`: how much of the web's growth the holes, and the threads they stand on, are moved by; `open` of that is there as the cycle opens (`movesAt`).
 * - `far`: how far the loose ones are carried on, each until it comes to a thread at least `thick` (the average is 1) and stays (`landInto`): so the
 *   hollows empty as they always did (Luke, 2026-12-24: "i dont necessarily want to lose our current view, and its style"). As `share`: none are.
 * - `loose`, `crowd`, `widest`: how loosely they stand about it, in squares of the ripples' grid: `loose` and `crowd` times how thick it is there, to `widest`.
 * - `drift`: how much of its way along the thread each still goes, once it has come to it: nothing ever quite stands.
 * - `nears`: how a hole's taking goes by how near a thing ends (`nearsOf`).
 */
export const GENTLE = { on: true as boolean, from: GENTLE_FROM, share: 0.2, open: 0.4, far: 0.6, thick: 1.6, loose: 0.8, crowd: 0.5, widest: 8, drift: 0.3, nears: 0.41 }; /* REAL B5 */
/** Whether cycle `n` gathers gently. */
export const gentleFrom = (n: number): boolean => GENTLE.on && n >= GENTLE.from;
/** How far along its way everything of cycle `n` is at universe time `t` (1: the whole push). */
export const movesAt = (n: number, t: number): number => (gentleFrom(n) ? GENTLE.share * (GENTLE.open + (1 - GENTLE.open) * growthAt(t)) : growthAt(t));

/** Whether the loose ones are carried on past `share`, each until it comes to a thread (`landings`). */
const carried = (n: number): boolean => gentleFrom(n) && GENTLE.far > GENTLE.share;
/** How far along its way a galaxy or a grain is at `t`, if nothing has stopped it: as `movesAt`, but the loose ones are carried on to `far`. */
export const carriedAt = (n: number, t: number): number => {
  if (!carried(n)) return movesAt(n, t);
  const from = GENTLE.share * GENTLE.open;
  return from + (GENTLE.far - from) * growthAt(t);
};

/** THE TRUE MAP: the table a cycle goes by, by its ripples, if there was one as it was made. */
const TRUE = new WeakMap<Float64Array, TrueTable>();
/** As `carriedAt`, for dots that may go by a table: what `webAt` is then asked is which of its moments it is. */
const wentAt = (table: TrueTable | undefined, n: number, t: number): number => (table === undefined ? carriedAt(n, t) : momentOf(table, movesAt(n, t)));

/** How a hole's taking goes by how near a thing ends (the lower, the longer the near ones are left): gently, the holes stand on the knots, with far more beside them. */
export const nearsOf = (n: number): number => (gentleFrom(n) ? GENTLE.nears : 0.6);

/** The bump each black hole puts in the next cycle's ripples: height (in the ripples' own spread) and width. */
export const BUMP = { height: 2.4, width: 0.018 };
/** How much small-scale ripple a wide PBH SPREAD adds. */
export const SPREAD_NOISE = 0.45;
/** Matter follows the goo this far behind (a share of the cycle). */
export const LAG = 0.015;
/** How long a dot takes to fall into its black hole (a share of the cycle). */
export const FALL = 0.012;
/** Everything that is swallowed is inside by here, just before POINT B. */
export const LAST_SWALLOW = 0.845;
/** Where the goo starts and finishes evening out ('even'). */
const EVEN_FROM = 0.62;
const EVEN_TO = 0.84;
/** The burn time friction is measured against (a share of the cycle). */
export const TAU_REF = 0.05;

/** How the black holes are born and how long they last. */
export const HOLES = { born: 5, bornSpread: 6, longest: 8, lifePace: 2.6 };

/** A small hash of whole numbers (for seeds). */
export function hash(...parts: number[]): number {
  let h = 0x811c9dc5;
  for (const part of parts) {
    h = Math.imul(h ^ (part | 0), 0x01000193);
    h ^= h >>> 13;
    h = Math.imul(h, 0x5bd1e995);
    h ^= h >>> 15;
  }
  return h >>> 0;
}

/** A normal random number (mean 0, spread 1). */
function gauss(random: () => number): number {
  const a = Math.max(1e-12, random());
  return Math.sqrt(-2 * Math.log(a)) * Math.cos(2 * Math.PI * random());
}

const wrapX = (x: number): number => ((x % W) + W) % W;
const wrapY = (y: number): number => ((y % H) + H) % H;
/** The shortest way from one point to another across the periodic universe. */
const nearX = (d: number): number => d - W * Math.round(d / W);
const nearY = (d: number): number => d - H * Math.round(d / H);

/**
 * A black hole of one cycle. `qx`, `qy` is where it sits in the ripples; `born` is when it appears (a share of the cycle);
 * `fall`, when what it pulls in starts to fall (its `born` before COSMOLOGY.md C6 moved that earlier: no swallow moved with it).
 */
export type Hole = { id: number; qx: number; qy: number; mass0: number; born: number; fall: number; age: number; inherited: boolean };

type Birth = { id: number; x: number; y: number; life: number; mass0: number };

/** The black holes born in cycle `m` of universe `u`. */
function birthsOf(u: number, m: number, spread: number): Birth[] {
  const random = seeded(hash(CYCLICAL_SEED, 1, u, m));
  const count = Math.round(HOLES.born + HOLES.bornSpread * spread);
  const sigma = 0.25 + spread;
  const out: Birth[] = [];
  for (let j = 0; j < count; j += 1) {
    const x = random() * W;
    const y = random() * H;
    const life = Math.min(HOLES.longest, 1 + Math.floor(-Math.log(1 - random() * 0.999999) * HOLES.lifePace));
    const mass0 = Math.exp(sigma * gauss(random)); /* REAL A8 */
    out.push({ id: hash(u, m, j), x, y, life, mass0 });
  }
  return out;
}

/** How a black hole's place shifts from one cycle to the next (the same in every universe). */
function drift(m: number, id: number): { dx: number; dy: number } {
  const random = seeded(hash(CYCLICAL_SEED, 2, m, id));
  return { dx: (random() - 0.5) * 0.012, dy: (random() - 0.5) * 0.012 };
}

/**
 * The black holes of cycle `n` in universe `u`: the ones it was born with, and every hole of the cycles before that still
 * lives (each lives a seeded number of cycles, at most `HOLES.longest`), shifted a little each cycle. So cycle n's holes
 * come from seeds n-7..n alone, and "grows where old holes were" holds exactly with no endless chain back to cycle 0.
 * A sibling universe (u > 0) inherits the main timeline's holes, its parent's, and is born with its own.
 */
export function holesOf(u: number, n: number, spread: number): Hole[] {
  const out: Hole[] = [];
  for (let age = 0; age < HOLES.longest; age += 1) {
    const m = n - age;
    const births = birthsOf(age === 0 ? u : 0, m, spread);
    for (const birth of births) {
      if (age >= birth.life) continue;
      let x = birth.x;
      let y = birth.y;
      for (let j = m + 1; j <= n; j += 1) {
        const step = drift(j, birth.id);
        x += step.dx;
        y += step.dy;
      }
      const draw = seeded(hash(CYCLICAL_SEED, 6, birth.id, n))();
      out.push({
        id: birth.id,
        qx: wrapX(x),
        qy: wrapY(y),
        mass0: birth.mass0 * (1 + age),
        // A carried hole is complete by 18 to 100 million years (`cosmology.ts`'s clock: f 0.2126 to 0.25), before any sun:
        // DIRECT collapse, no star phase (COSMOLOGY.md C6). The same draw as before (0.22 + 0.06 x it), so their order holds.
        born: age > 0 ? 0.2126 + 0.0374 * draw : 0.3 + 0.15 * draw,
        fall: age > 0 ? 0.22 + 0.06 * draw : 0.3 + 0.15 * draw,
        age,
        inherited: age > 0,
      });
    }
  }
  return out;
}

/** A cycle's constants of nature, as multiples of the usual: a slow seeded walk with the same memory as the holes (B9). */
export function constantsOf(u: number, n: number): { gravity: number; burn: number } {
  let gravity = 0;
  let burn = 0;
  for (let age = 0; age < HOLES.longest; age += 1) {
    const random = seeded(hash(CYCLICAL_SEED, 3, age === 0 ? u : 0, n - age));
    const weight = 1 - age / HOLES.longest;
    gravity += weight * gauss(random) * 0.035;
    burn += weight * gauss(random) * 0.035;
  }
  const clamp = (v: number) => Math.max(0.75, Math.min(1.25, 1 + v));
  return { gravity: clamp(gravity), burn: clamp(burn) };
}

/** One kind of dot on its rails. */
export type Species = {
  n: number;
  cols: number;
  rows: number;
  /** Where each dot starts. */
  qx: Float32Array;
  qy: Float32Array;
  /** Its push (the Zel'dovich displacement at full growth). */
  px: Float32Array;
  py: Float32Array;
  /** The growth at which it collapses the first way (reaches a sheet) and the second (a thread or knot); Infinity: never. */
  d1: Float32Array;
  d2: Float32Array;
  /** Along the sheet: the direction it slides in, and how far per unit of growth. */
  ex: Float32Array;
  ey: Float32Array;
  slide: Float32Array;
  /** THE TRUE MAP: how far each has gone at the table's moments (`waysOf`), and then nothing above says where it is; not there: today's places. */
  ways?: Int16Array;
  /** THE BLOCK (`block-cut.ts`): the seeds of the galaxies on a turned cut that are not the map's, by dot; 0, or no list: its patch's (`galaxies.ts`). */
  seeds?: Float64Array;
};

export type Cycle = {
  u: number;
  n: number;
  spread: number;
  goo: Species;
  matter: Species;
  gooAtPointB: GooAtPointB;
  holes: Hole[];
  constants: { gravity: number; burn: number };
  /** The ripples, on the grid (rms of the web part 1): for the checks and the picture's faint first ripples. */
  ripples: Float64Array;
  /** Each matter dot's ignition (Infinity: never), burn time, black hole and swallowing time (shares of the cycle). */
  ignite: Float32Array;
  tau: Float32Array;
  owner: Int16Array;
  swallow: Float32Array;
  /** The same for the goo, used only when the goo is swallowed. */
  gooOwner: Int16Array;
  /** THE DRAWING OUT: when its hole has each dot, whatever the edge does: by this the map's copies behind go (`mass-draw.ts`). */
  gooOwn?: Float32Array;
  gooSwallow: Float32Array;
  /** THE DRAWING IN (`drawing-in.ts`): whether a hole or the dark's edge takes each dot, and when the edge is at each hole (Infinity: never, as in every cycle before it). */
  by: Uint8Array;
  gooBy: Uint8Array;
  joins: Float32Array;
  /** Each hole's swallowing times, sorted, and the mass each dot adds. What the edge takes comes to its hole's weight too, never before the hole has joined. */
  takes: Float32Array[];
  /** Those of them that fall into it (all, before THE DRAWING IN): what a hole's light, its pull and its words go by. */
  feeds: Float32Array[];
  unit: number;
  /** The highest FRICTION this cycle reaches, so its meter reads 0 to 1. */
  frictionMost: number;
};

/** The ripples' power at wavenumber `k` (radians per unit). */
export function power(k: number): number {
  const k0 = 2 * Math.PI * SPECTRUM.k0;
  const r = k / k0;
  return k / ((1 + r * r) * (1 + r * r));
}

/** A field sampled between grid points (periodic). */
function sample(field: Float64Array, x: number, y: number): number {
  const gx = (wrapX(x) / W) * GW;
  const gy = (wrapY(y) / H) * GH;
  const x0 = Math.floor(gx);
  const y0 = Math.floor(gy);
  const fx = gx - x0;
  const fy = gy - y0;
  const xa = x0 % GW;
  const xb = (x0 + 1) % GW;
  const ya = (y0 % GH) * GW;
  const yb = ((y0 + 1) % GH) * GW;
  return (field[ya + xa] * (1 - fx) + field[ya + xb] * fx) * (1 - fy) + (field[yb + xa] * (1 - fx) + field[yb + xb] * fx) * fy;
}

/**
 * The four grid points and weights around one place, worked out once and read for several fields (`prepare`, then
 * `read`): the build samples five fields at every dot, so this saves the index work four times over. Module scratch, so
 * nothing is allocated per dot.
 */
let ia = 0;
let ib = 0;
let ic = 0;
let id = 0;
let wa = 0;
let wb = 0;
let wc = 0;
let wd = 0;
function prepare(x: number, y: number): void {
  const gx = (wrapX(x) / W) * GW;
  const gy = (wrapY(y) / H) * GH;
  const x0 = Math.floor(gx);
  const y0 = Math.floor(gy);
  const fx = gx - x0;
  const fy = gy - y0;
  const xa = x0 % GW;
  const xb = (x0 + 1) % GW;
  const ya = (y0 % GH) * GW;
  const yb = ((y0 + 1) % GH) * GW;
  ia = ya + xa;
  ib = ya + xb;
  ic = yb + xa;
  id = yb + xb;
  wa = (1 - fx) * (1 - fy);
  wb = fx * (1 - fy);
  wc = (1 - fx) * fy;
  wd = fx * fy;
}
const read = (field: Float64Array): number => field[ia] * wa + field[ib] * wb + field[ic] * wc + field[id] * wd;

/** Sets a field's mean to 0 and its spread to 1. */
function normalise(field: Float64Array): void {
  let sum = 0;
  for (let i = 0; i < field.length; i += 1) sum += field[i];
  const mean = sum / field.length;
  let sq = 0;
  for (let i = 0; i < field.length; i += 1) {
    field[i] -= mean;
    sq += field[i] * field[i];
  }
  const rms = Math.sqrt(sq / field.length) || 1;
  for (let i = 0; i < field.length; i += 1) field[i] /= rms;
}

/**
 * Where every black hole of the cycle before was, as this cycle's ripples see it: the ones carried on are this cycle's own
 * inherited holes; the ones whose lives ended still leave their mark (their place, drifted one cycle, and their mass), so
 * this universe grows where EVERY old hole was ("Grows where old holes were (Recommended)"). A sibling's cycle before is
 * its parent's, the main timeline's.
 */
export function oldHolesOf(n: number, spread: number, holes: Hole[]): { qx: number; qy: number; mass0: number }[] {
  const out: { qx: number; qy: number; mass0: number }[] = holes.filter((hole) => hole.inherited);
  for (const hole of holesOf(0, n - 1, spread)) {
    if (holes.some((other) => other.id === hole.id)) continue;
    const step = drift(n, hole.id);
    out.push({ qx: wrapX(hole.qx + step.dx), qy: wrapY(hole.qy + step.dy), mass0: hole.mass0 });
  }
  return out;
}

/**
 * The ripples of one cycle: the web's random ripples, PBH SPREAD's small ones, and a bump at every black hole of the
 * cycle before (`oldHolesOf`) and at every new one (black holes sit on the ripples' peaks).
 */
function makeRipples(u: number, n: number, spread: number, holes: Hole[]): Float64Array {
  const count = GW * GH;
  const re = new Float64Array(count);
  const im = new Float64Array(count);
  const random = seeded(hash(CYCLICAL_SEED, 4, u, n));
  for (let i = 0; i < count; i += 1) re[i] = gauss(random);
  if (n >= SCARS.from) {
    // C7: the fields of the cycles before, each as it was made in its own cycle, fainter with age.
    let spread2 = 1;
    for (let age = 1; age < SCARS.ages; age += 1) {
      const weight = SCARS.keep ** age;
      const before = seeded(hash(CYCLICAL_SEED, 4, u, n - age));
      for (let i = 0; i < count; i += 1) re[i] += weight * gauss(before);
      spread2 += weight * weight;
    }
    const back = 1 / Math.sqrt(spread2);
    for (let i = 0; i < count; i += 1) re[i] *= back;
  }
  fft2(re, im, GW, GH);
  const smooth = SPECTRUM.smooth / GW;
  for (let iy = 0; iy < GH; iy += 1) {
    const l = iy < GH / 2 ? iy : iy - GH;
    const ky = (2 * Math.PI * l) / H;
    for (let ix = 0; ix < GW; ix += 1) {
      const m = ix < GW / 2 ? ix : ix - GW;
      const kx = (2 * Math.PI * m) / W;
      const k2 = kx * kx + ky * ky;
      const i = iy * GW + ix;
      const gain = k2 === 0 ? 0 : Math.sqrt(power(Math.sqrt(k2))) * Math.exp((-k2 * smooth * smooth) / 2);
      re[i] *= gain;
      im[i] *= gain;
    }
  }
  fft2(re, im, GW, GH, true);
  const field = new Float64Array(re);
  normalise(field);
  if (spread > 0) {
    // Small ripples: white noise blurred twice over 3 x 3 cells (across, then down), then scaled.
    const noise = seeded(hash(CYCLICAL_SEED, 7, u, n));
    const a = new Float64Array(count);
    const b = new Float64Array(count);
    for (let i = 0; i < count; i += 1) a[i] = gauss(noise);
    for (let pass = 0; pass < 2; pass += 1) {
      for (let y = 0; y < GH; y += 1) {
        const row = y * GW;
        for (let x = 0; x < GW; x += 1) b[row + x] = a[row + ((x + GW - 1) & (GW - 1))] + a[row + x] + a[row + ((x + 1) & (GW - 1))];
      }
      for (let y = 0; y < GH; y += 1) {
        const up = ((y + GH - 1) & (GH - 1)) * GW;
        const row = y * GW;
        const down = ((y + 1) & (GH - 1)) * GW;
        for (let x = 0; x < GW; x += 1) a[row + x] = (b[up + x] + b[row + x] + b[down + x]) / 9;
      }
    }
    normalise(a);
    for (let i = 0; i < count; i += 1) field[i] += SPREAD_NOISE * spread * a[i];
  }
  const reach = Math.ceil((4 * BUMP.width * GW) / W);
  const bumps = [...oldHolesOf(n, spread, holes), ...holes.filter((hole) => !hole.inherited)];
  for (const hole of bumps) {
    const height = BUMP.height * (1 + 0.5 * Math.log(1 + hole.mass0));
    const cx = (hole.qx / W) * GW;
    const cy = (hole.qy / H) * GH;
    const sigma = (BUMP.width / W) * GW;
    for (let dy = -reach; dy <= reach; dy += 1) {
      const gy = Math.floor(cy) + dy;
      const y = ((gy % GH) + GH) % GH;
      for (let dx = -reach; dx <= reach; dx += 1) {
        const gx = Math.floor(cx) + dx;
        const x = ((gx % GW) + GW) % GW;
        const ddx = gx - cx;
        const ddy = gy - cy;
        field[y * GW + x] += height * Math.exp(-(ddx * ddx + ddy * ddy) / (2 * sigma * sigma));
      }
    }
  }
  return field;
}

/** The push and the stretching (Zel'dovich displacement and its gradient) of a field, on the grid. */
function makePush(field: Float64Array): { px: Float64Array; py: Float64Array; txx: Float64Array; txy: Float64Array; tyy: Float64Array } {
  const count = GW * GH;
  const a = new Float64Array(field);
  const b = new Float64Array(count);
  fft2(a, b, GW, GH);
  // Packed pairs: (px + i py), (txx + i tyy), and txy alone; each pair is two real fields in one inverse transform.
  const pr = new Float64Array(count);
  const pi = new Float64Array(count);
  const tr = new Float64Array(count);
  const ti = new Float64Array(count);
  const xr = new Float64Array(count);
  const xi = new Float64Array(count);
  for (let iy = 0; iy < GH; iy += 1) {
    const l = iy < GH / 2 ? iy : iy - GH;
    const ky = (2 * Math.PI * l) / H;
    for (let ix = 0; ix < GW; ix += 1) {
      const i = iy * GW + ix;
      if (ix === GW / 2 || iy === GH / 2) continue; // Nyquist: no real derivative there.
      const m = ix < GW / 2 ? ix : ix - GW;
      const kx = (2 * Math.PI * m) / W;
      const k2 = kx * kx + ky * ky;
      if (k2 === 0) continue;
      const re = a[i] / k2;
      const im = b[i] / k2;
      // psi_k = i k delta_k / k^2 (so the divergence of the push is minus the ripples).
      pr[i] = -kx * im - ky * re;
      pi[i] = kx * re - ky * im;
      // T_ij = -k_i k_j delta_k / k^2.
      tr[i] = -kx * kx * re + ky * ky * im;
      ti[i] = -kx * kx * im - ky * ky * re;
      xr[i] = -kx * ky * re;
      xi[i] = -kx * ky * im;
    }
  }
  fft2(pr, pi, GW, GH, true);
  fft2(tr, ti, GW, GH, true);
  fft2(xr, xi, GW, GH, true);
  return { px: pr, py: pi, txx: tr, txy: xr, tyy: ti };
}

/** Lays out one kind of dot on a jittered lattice and puts each on its rails. */
function makeSpecies(cols: number, rows: number, seed: number, push: ReturnType<typeof makePush>, amp: number, threads: Float32Array | null, grain = false): Species {
  const count = cols * rows;
  const s: Species = {
    n: count,
    cols,
    rows,
    qx: new Float32Array(count),
    qy: new Float32Array(count),
    px: new Float32Array(count),
    py: new Float32Array(count),
    d1: new Float32Array(count),
    d2: new Float32Array(count),
    ex: new Float32Array(count),
    ey: new Float32Array(count),
    slide: new Float32Array(count),
  };
  const random = seeded(seed);
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const i = r * cols + c;
      const x = ((c + 0.5 + 0.9 * (random() - 0.5)) / cols) * W;
      const y = ((r + 0.5 + 0.9 * (random() - 0.5)) / rows) * H;
      railInto(s, i, x, y, push, amp);
      if (threads !== null) landInto(s, i, threads, grain);
    }
  }
  return s;
}

/** One dot's rails at its starting place (`makeSpecies`; GL1's patches, `patchRailsOf`, the same way at a patch's middle). */
function railInto(s: Species, i: number, x: number, y: number, push: ReturnType<typeof makePush>, amp: number): void {
  s.qx[i] = x;
  s.qy[i] = y;
  prepare(x, y);
  const px = amp * read(push.px);
  const py = amp * read(push.py);
  const a = amp * read(push.txx);
  const b = amp * read(push.txy);
  const d = amp * read(push.tyy);
  const mean = (a + d) / 2;
  const spread = Math.sqrt(((a - d) / 2) * ((a - d) / 2) + b * b);
  const l1 = mean - spread;
  const l2 = mean + spread;
  let ex: number;
  let ey: number;
  if (Math.abs(b) > 1e-12) {
    ex = b;
    ey = l2 - a;
    const len = Math.hypot(ex, ey);
    ex /= len;
    ey /= len;
  } else if (a >= d) {
    ex = 1;
    ey = 0;
  } else {
    ex = 0;
    ey = 1;
  }
  s.px[i] = px;
  s.py[i] = py;
  s.d1[i] = l1 < 0 ? -1 / l1 : Infinity;
  s.d2[i] = l2 < 0 ? -1 / l2 : Infinity;
  s.ex[i] = ex;
  s.ey[i] = ey;
  s.slide[i] = px * ex + py * ey;
}

const TW = GW * 2;
const TH = GH * 2;
const THREADS = new WeakMap<Float64Array, Float32Array>();
/**
 * Where cycle's threads stand, as how thick it is there (1: the average), on the ripples' own grid: everything put down where `share` of its
 * way has it, one from each square (so it goes by no DETAIL), then softened. null: nothing is carried on to them.
 */
function threadsOf(cycle: Pick<Cycle, 'n' | 'ripples' | 'constants'>): Float32Array | null {
  // (By a table nobody is stopped anywhere: gravity did it.)
  if (!carried(cycle.n) || TRUE.has(cycle.ripples)) return null;
  const kept = THREADS.get(cycle.ripples);
  if (kept) return kept;
  const push = pushOf(cycle);
  const far = GENTLE.share * AMP.base * cycle.constants.gravity;
  const thick = new Float64Array(GW * GH);
  for (let y = 0; y < GH; y += 1) for (let x = 0; x < GW; x += 1) {
    const i = y * GW + x;
    const gx = x + (far * push.px[i] * GW) / W;
    const gy = y + (far * push.py[i] * GH) / H;
    const x0 = Math.floor(gx);
    const y0 = Math.floor(gy);
    const fx = gx - x0;
    const fy = gy - y0;
    const xa = x0 & (GW - 1);
    const xb = (x0 + 1) & (GW - 1);
    const ya = (y0 & (GH - 1)) * GW;
    const yb = ((y0 + 1) & (GH - 1)) * GW;
    thick[ya + xa] += (1 - fx) * (1 - fy);
    thick[ya + xb] += fx * (1 - fy);
    thick[yb + xa] += (1 - fx) * fy;
    thick[yb + xb] += fx * fy;
  }
  const soft = new Float64Array(GW * GH);
  for (let y = 0; y < GH; y += 1) for (let x = 0; x < GW; x += 1) soft[y * GW + x] = (thick[y * GW + ((x - 1) & (GW - 1))] + 2 * thick[y * GW + x] + thick[y * GW + ((x + 1) & (GW - 1))]) / 4;
  for (let y = 0; y < GH; y += 1) for (let x = 0; x < GW; x += 1) thick[y * GW + x] = (soft[((y - 1) & (GH - 1)) * GW + x] + 2 * soft[y * GW + x] + soft[((y + 1) & (GH - 1)) * GW + x]) / 4;
  // (Twice as fine, so that it can be looked up a square at a time.)
  const fine = new Float32Array(TW * TH);
  for (let y = 0; y < TH; y += 1) for (let x = 0; x < TW; x += 1) fine[y * TW + x] = sample(thick, ((x + 0.5) / TW) * W, ((y + 0.5) / TH) * H);
  THREADS.set(cycle.ripples, fine);
  return fine;
}

/** How many steps of its way are looked at for the thread a thing comes to. */
const LAND_STEPS = 20;
/**
 * Where on its way dot `i` comes to a thread: the first place from which it would go down into thinner again, where it is `thick`. There it stays,
 * but for the `drift` along it: written into its rails as if it folded there, so finding where it is costs what it always did. (So its `d1` and
 * `d2` are then of its WAY: when it lights is read from its folds before this, `evenRailsOf`.)
 */
function landInto(s: Species, i: number, threads: Float32Array, grain = false): void {
  const from = GENTLE.share * GENTLE.open;
  const step = (GENTLE.far - from) / LAND_STEPS;
  const d1 = s.d1[i];
  const d2 = s.d2[i];
  // (As `webAt` goes, a step at a time, in squares; kept above 0, so that cutting off the fraction is the square it is in.)
  const px = step * s.px[i] * (TW / W);
  const py = step * s.py[i] * (TH / H);
  const ex = step * s.slide[i] * s.ex[i] * (TW / W);
  const ey = step * s.slide[i] * s.ey[i] * (TH / H);
  webAt(s, i, from);
  let x = atX * (TW / W) + 8 * TW;
  let y = atY * (TH / H) + 8 * TH;
  let was = threads[((y | 0) & (TH - 1)) * TW + ((x | 0) & (TW - 1))];
  for (let k = 1; k <= LAND_STEPS; k += 1) {
    const at = from + (k - 0.5) * step;
    if (at < d1) {
      x += px;
      y += py;
    } else if (at < d2) {
      x += ex;
      y += ey;
    } else return;
    const now = threads[((y | 0) & (TH - 1)) * TW + ((x | 0) & (TW - 1))];
    if (was > GENTLE.thick && now < was) {
      // Not all on one line, or the web is a net of wire: each stays a little short of it or a little past it, the farther the thicker it is
      // there, so a knot is a crowd. (A galaxy's luck is its patch's, so its dot stands as its patch does, at every DETAIL, and two that meet by
      // their patches are drawn together; a grain's is its own.)
      const roll = hash(grain ? i : patchAt(s.qx[i], s.qy[i]), grain ? 32 : 31);
      const luck = ((roll & 1023) + ((roll >>> 10) & 1023) + ((roll >>> 20) & 1023)) / 511.5 - 3;
      const off = Math.min(GENTLE.widest, GENTLE.loose + GENTLE.crowd * was) * (W / GW) * luck;
      const land = Math.max(from, from + (k - 1) * step + off / Math.max(1e-6, Math.hypot(s.px[i], s.py[i])));
      if (land < d1) {
        s.d1[i] = land;
        s.d2[i] = Infinity;
        s.slide[i] *= GENTLE.drift;
      } else s.d2[i] = Math.min(d2, land);
      return;
    }
    was = now;
  }
}

/** The pushes of cycles whose folds were asked for (`foldsAt`), by the cycle's ripples: made once, on the first question. */
const PUSHES = new WeakMap<Float64Array, ReturnType<typeof makePush>>();

/**
 * At what growth the web first folds at a place, the way `makeSpecies` works it out for a dot: `d1` once it reaches a sheet,
 * `d2` once it folds the other way too (a thread or a knot); Infinity: never. OMEGA's PLACES read it at a galaxy's patch,
 * not at a dot, so a patch's place is the same on every machine at every DETAIL (the ripples do not depend on it).
 */
export function foldsAt(cycle: Cycle, x: number, y: number): { d1: number; d2: number } {
  let push = PUSHES.get(cycle.ripples);
  if (!push) {
    push = makePush(cycle.ripples);
    PUSHES.set(cycle.ripples, push);
  }
  const amp = AMP.base * cycle.constants.gravity;
  prepare(x, y);
  const a = amp * read(push.txx);
  const b = amp * read(push.txy);
  const d = amp * read(push.tyy);
  const mean = (a + d) / 2;
  const spread = Math.sqrt(((a - d) / 2) * ((a - d) / 2) + b * b);
  const l1 = mean - spread;
  const l2 = mean + spread;
  return { d1: l1 < 0 ? -1 / l1 : Infinity, d2: l2 < 0 ? -1 / l2 : Infinity };
}

/** Where `webAt` and `fallInto` put their answer (module scratch, so the per-frame loops allocate nothing). */
let atX = 0;
let atY = 0;

/** Where dot `i` of a species is at growth `g` (sticky Zel'dovich), unwrapped, into `atX`, `atY`. */
function webAt(s: Species, i: number, g: number): void {
  const ways = s.ways;
  if (ways !== undefined) {
    atX = s.qx[i] + goneAt(ways, s.n, i * 2, g);
    atY = s.qy[i] + goneAt(ways, s.n, i * 2 + 1, g);
    return;
  }
  const d1 = s.d1[i];
  if (g <= d1) {
    atX = s.qx[i] + g * s.px[i];
    atY = s.qy[i] + g * s.py[i];
    return;
  }
  const d2 = s.d2[i];
  const along = ((g < d2 ? g : d2) - d1) * s.slide[i];
  atX = s.qx[i] + d1 * s.px[i] + along * s.ex[i];
  atY = s.qy[i] + d1 * s.py[i] + along * s.ey[i];
}

/** Where a black hole is at growth `g`: on the web at its own place in the ripples. */
function holeAt(push: { px: Float64Array; py: Float64Array }, amp: number, hole: Hole, g: number): { x: number; y: number } {
  return { x: hole.qx + g * amp * sample(push.px, hole.qx, hole.qy), y: hole.qy + g * amp * sample(push.py, hole.qx, hole.qy) };
}

/** Options for making a cycle. */
/** `share`: the part of the detail's dots this universe gets (PARALLEL's panes share one budget: 1/2, 1/3 or 1/4 each). */
export type CycleOptions = { detail?: Detail; spread?: number; gooAtPointB?: GooAtPointB; share?: number };

/**
 * A detail's lattices with `share` of their dots: the rows scaled by its square root (rounded down, so the panes together never
 * have more dots than one), the columns twice the rows, so goo and matter stay 85 / 15 (to within a per cent).
 */
export function latticeOf(detail: Detail, share = 1): { goo: [number, number]; matter: [number, number] } {
  const base = LATTICES[detail];
  if (!(share < 1)) return base;
  const k = Math.sqrt(Math.max(0.05, share));
  const scaled = (rows: number): [number, number] => {
    const r = Math.max(8, Math.floor(rows * k + 1e-9));
    return [2 * r, r];
  };
  return { goo: scaled(base.goo[1]), matter: scaled(base.matter[1]) };
}

/** Where every hole is through the cycle: its push (unscaled) and amp, so the picture can place it at any growth. */
/** `true`: THE TRUE MAP's, and then `holeInto` alone says where a hole is (the pairs are then only the straight way to where it ends). */
export type HolePlaces = { hx: Float32Array; hy: Float32Array; true?: { readonly table: TrueTable; readonly ways: Int16Array } };
/** Where hole `h` is at the universe's time `t`, unwrapped, into `HOLE`. */
export const HOLE = { x: 0, y: 0 };
export function holeInto(cycle: Pick<Cycle & HolePlaces, 'n' | 'hx' | 'hy' | 'true'>, h: number, t: number): void {
  const g = movesAt(cycle.n, t);
  const by = cycle.true;
  if (by === undefined) {
    HOLE.x = cycle.hx[h * 2] + g * cycle.hx[h * 2 + 1];
    HOLE.y = cycle.hy[h * 2] + g * cycle.hy[h * 2 + 1];
    return;
  }
  const many = cycle.hx.length / 2;
  const at = momentOf(by.table, g);
  HOLE.x = cycle.hx[h * 2] + goneAt(by.ways, many, h * 2, at);
  HOLE.y = cycle.hy[h * 2] + goneAt(by.ways, many, h * 2 + 1, at);
}

/**
 * Makes cycle `n` of universe `u`: its ripples, every dot on its rails, every fate. Pure: the same arguments give the same
 * cycle on every machine. Costs well under 150 ms at HIGH (the check measures it).
 */
export function makeCycle(u: number, n: number, options: CycleOptions = {}): Cycle & HolePlaces {
  const detail = options.detail ?? 'high';
  const spread = Math.max(0, Math.min(1, options.spread ?? 0.5));
  const gooAtPointB = options.gooAtPointB ?? RAILS.gooAtPointB;
  const holes = holesOf(u, n, spread);
  const constants = constantsOf(u, n);
  const ripples = makeRipples(u, n, spread, holes);
  const push = makePush(ripples);
  const amp = AMP.base * constants.gravity;
  const lattice = latticeOf(detail, options.share ?? 1);
  PUSHES.set(ripples, push);
  const table = tableOf(u, n, spread) ?? undefined;
  if (table !== undefined) TRUE.set(ripples, table);
  const threads = threadsOf({ n, ripples, constants });
  const goo = makeSpecies(lattice.goo[0], lattice.goo[1], hash(CYCLICAL_SEED, 8, u, n), push, amp, threads, true);
  const matter = makeSpecies(lattice.matter[0], lattice.matter[1], hash(CYCLICAL_SEED, 9, u, n), push, amp, threads);
  if (table !== undefined) for (const s of [goo, matter]) s.ways = waysOf(table, s.qx, s.qy, W);

  // Each hole's place in its ripples, as an unscaled push (the picture and the swallowing both read it).
  const hx = new Float32Array(holes.length * 2);
  const hy = new Float32Array(holes.length * 2);
  for (let h = 0; h < holes.length; h += 1) {
    hx[h * 2] = holes[h].qx;
    hy[h * 2] = holes[h].qy;
    hx[h * 2 + 1] = amp * sample(push.px, holes[h].qx, holes[h].qy);
    hy[h * 2 + 1] = amp * sample(push.py, holes[h].qx, holes[h].qy);
  }
  const holeCount = holes.length;
  const byTable = table === undefined ? undefined : { table, ways: waysOf(table, holes.map((hole) => hole.qx), holes.map((hole) => hole.qy), W) };
  if (byTable !== undefined) for (let h = 0; h < holeCount; h += 1) {
    const whole = movesAt(n, STILL_FROM);
    holeInto({ n, hx, hy, true: byTable }, h, STILL_FROM);
    hx[h * 2 + 1] = (HOLE.x - hx[h * 2]) / whole;
    hy[h * 2 + 1] = (HOLE.y - hy[h * 2]) / whole;
  }
  const endX = new Float64Array(holeCount);
  const endY = new Float64Array(holeCount);
  const weight = new Float64Array(holeCount);
  for (let h = 0; h < holeCount; h += 1) {
    if (byTable !== undefined) holeInto({ n, hx, hy, true: byTable }, h, STILL_FROM);
    const end = byTable !== undefined ? HOLE : holeAt(push, amp, holes[h], movesAt(n, STILL_FROM));
    endX[h] = wrapX(end.x);
    endY[h] = wrapY(end.y);
    weight[h] = holes[h].mass0 + 0.5;
  }
  const spacing = Math.sqrt((W * H) / Math.max(1, holeCount));

  /** The hole that pulls hardest on a point at the end (`picked`). */
  let picked = 0;
  const pick = (px: number, py: number): void => {
    const x = wrapX(px);
    const y = wrapY(py);
    let bestPull = -1;
    picked = 0;
    for (let h = 0; h < holeCount; h += 1) {
      let dx = endX[h] - x;
      let dy = endY[h] - y;
      dx = dx > W / 2 ? dx - W : dx < -W / 2 ? dx + W : dx;
      dy = dy > H / 2 ? dy - H : dy < -H / 2 ? dy + H : dy;
      const d2 = dx * dx + dy * dy;
      const pull = weight[h] / (d2 + 1e-5);
      if (pull > bestPull) {
        bestPull = pull;
        picked = h;
      }
    }
  };
  /** How far a point is from hole `h` at the end. */
  const distanceTo = (h: number, px: number, py: number): number => {
    let dx = endX[h] - wrapX(px);
    let dy = endY[h] - wrapY(py);
    dx = dx > W / 2 ? dx - W : dx < -W / 2 ? dx + W : dx;
    dy = dy > H / 2 ? dy - H : dy < -H / 2 ? dy + H : dy;
    return Math.sqrt(dx * dx + dy * dy);
  };
  /** When a dot this far from its hole is taken: near ones first, the last just before POINT B. From when it may be, and how much of the way from there it has. */
  const startOf = (owner: number, from: number): number => Math.max(from, holes[owner].fall + FALL);
  const shareOf = (distance: number, r: number): number => Math.min(1, 0.1 + 0.9 * Math.pow(Math.min(1, distance / spacing), table === undefined ? nearsOf(n) : TRUE_MAP.nears) * (0.75 + 0.25 * r));

  // A dot lives the life of the galaxy it holds, its patch's: one life for one galaxy at every DETAIL, on the web, in the words and inside.
  const lives = patchRailsOf({ u, n, ripples, constants, holes, hx, hy, true: byTable });
  const ignite = new Float32Array(matter.n);
  const tau = new Float32Array(matter.n);
  const owner = new Int16Array(matter.n);
  const swallow = new Float32Array(matter.n);
  const by = new Uint8Array(matter.n);
  const drawn = lives.drawn;
  for (let i = 0; i < matter.n; i += 1) {
    const patch = patchAt(matter.qx[i], matter.qy[i]);
    ignite[i] = lives.ignite[patch];
    tau[i] = lives.tau[patch];
    owner[i] = lives.owner[patch];
    swallow[i] = lives.swallow[patch];
    by[i] = lives.by[patch];
  }

  // (The goo is taken by the law it always was; its seeded spread is dealt anew, as the galaxies no longer draw from this stream before it.)
  const fates = seeded(hash(CYCLICAL_SEED, 5, u, n));
  const gooOwner = new Int16Array(gooAtPointB === 'swallowed' ? goo.n : 0);
  const gooSwallow = new Float32Array(gooAtPointB === 'swallowed' ? goo.n : 0);
  const gooBy = new Uint8Array(gooSwallow.length);
  const gooOwn = gooAtPointB === 'swallowed' && massFrom(n) ? new Float32Array(goo.n).fill(Infinity) : undefined;
  if (gooAtPointB === 'swallowed') {
    // The goo's hole is read from a coarse map of which hole pulls hardest at each cell's middle (the goo is drawn as
    // density, so a dot right on a border going to the other hole shows nothing), then its distance is measured exactly.
    const OWN_W = 128;
    const OWN_H = 64;
    const map = new Int16Array(OWN_W * OWN_H);
    for (let r = 0; r < OWN_H; r += 1) {
      for (let c = 0; c < OWN_W; c += 1) {
        pick(((c + 0.5) / OWN_W) * W, ((r + 0.5) / OWN_H) * H);
        map[r * OWN_W + c] = picked;
      }
    }
    const gooEnds = wentAt(table, n, STILL_FROM);
    const strays = seeded(hash(CYCLICAL_SEED, 66, u, n));
    const side = massSide({ u, n });
    for (let i = 0; i < goo.n; i += 1) {
      webAt(goo, i, gooEnds);
      const c = Math.min(OWN_W - 1, Math.floor((wrapX(atX) / W) * OWN_W));
      const r = Math.min(OWN_H - 1, Math.floor((wrapY(atY) / H) * OWN_H));
      const h = map[r * OWN_W + c];
      gooOwner[i] = h;
      const start = startOf(h, 0.6);
      const distance = distanceTo(h, atX, atY);
      const fate = fates();
      const s = shareOf(distance, fate);
      if (drawn === null) gooSwallow[i] = start + (LAST_SWALLOW - start) * s;
      else {
        const [date, how] = byEdgeOrHole(drawn, h, wrapX(atX), wrapY(atY), distance, start, s);
        gooSwallow[i] = date;
        if (gooOwn !== undefined) {
          // (ON the map the edge takes the near side early, before its holes do, and the far side late. So in the copies behind, where the edge has come to neither, the near side of one is still full and stands beside the far side of the next, long
          // empty: a ruled line in the haze at the copy's border. There the near side goes by its own holes too, all of it at the border and ever less of it away from there, each grain by its own luck. And where two holes' parts of the map meet, a
          // grain goes by whoever's it would be a little off its own place, so that they run into each other. All this only for when it is seen to go: who has it, and what its hole weighs, stays.)
          const [luck, far, turn] = [strays(), RAGGED.by * strays(), 2 * Math.PI * strays()];
          const inward = massFar(side, wrapX(atX)) - massFar(side, side === 1 ? 0 : W);
          const border = [-1, 1].some((d) => map[r * OWN_W + ((c + d + OWN_W) % OWN_W)] !== h || map[((r + d + OWN_H) % OWN_H) * OWN_W + c] !== h);
          if (border || luck < 1 - smooth(inward / RAGGED.strip)) {
            if (border) pick(atX + far * Math.cos(turn), atY + far * Math.sin(turn));
            const k = border ? picked : h;
            const off = distanceTo(k, atX, atY);
            gooOwn[i] = holeDate(drawn, k, wrapX(atX), wrapY(atY), off, startOf(k, 0.6), shareOf(off, fate));
          }
        }
        gooBy[i] = how;
      }
    }
  }

  const joins = drawn?.joins ?? new Float32Array(holeCount).fill(Infinity);
  const takes = listsOf(holeCount, [[owner, swallow, by], [gooOwner, gooSwallow, gooBy]], joins, false);
  const feeds = drawn === null ? takes : listsOf(holeCount, [[owner, swallow, by], [gooOwner, gooSwallow, gooBy]], joins, true);

  const cycle: Cycle & HolePlaces = {
    u,
    n,
    spread,
    goo,
    matter,
    gooAtPointB,
    holes,
    constants,
    ripples,
    ignite,
    tau,
    owner,
    swallow,
    gooOwner,
    ...(gooOwn === undefined ? {} : { gooOwn }),
    gooSwallow,
    by,
    gooBy,
    joins,
    takes,
    feeds,
    unit: (2 * holes.length) / matter.n, /* REAL A17 */
    frictionMost: 1,
    hx,
    hy,
    ...(byTable === undefined ? {} : { true: byTable }),
  };
  // FRICTION's top: the cycle's own highest, sampled through it.
  // Every dot adds to each sample time its burn, one dot at a time (one pass over the dots, no allocation per sample).
  const SAMPLES = METER_SAMPLES;
  const frictionAt = new Float64Array(SAMPLES + 1);
  const step = STILL_FROM / SAMPLES;
  for (let i = 0; i < matter.n; i += 1) {
    const from = ignite[i];
    if (!(from < STILL_FROM)) continue;
    const until = swallow[i];
    const rate = 1 / tau[i];
    for (let k = Math.max(0, Math.ceil(from / step)); k <= SAMPLES; k += 1) {
      const t = k * step;
      if (until <= t) break;
      frictionAt[k] += burnAt((t - from) * rate) * TAU_REF * rate;
    }
  }
  let frictionMost = 0;
  for (let k = 0; k <= SAMPLES; k += 1) if (frictionAt[k] > frictionMost) frictionMost = frictionAt[k];
  cycle.frictionMost = frictionMost || 1;
  return cycle;
}

/**
 * Each hole's swallowing times, sorted: counted per hole first, then filled into one typed array (no growing lists). What the edge takes
 * is its hole's from the hole's own joining on, so every hole ends as heavy as it ever did; `fed`: only what falls into a hole.
 */
function listsOf(holes: number, kinds: [owner: Int16Array, swallow: Float32Array, by: Uint8Array][], joins: Float32Array, fed: boolean): Float32Array[] {
  const counts = new Int32Array(holes);
  let most = 0;
  for (const [owner, , by] of kinds) for (let i = 0; i < owner.length; i += 1) if (!fed || by[i] === BY_HOLE) {
    counts[owner[i]] += 1;
    most += 1;
  }
  const all = new Float32Array(most);
  const lists: Float32Array[] = [];
  const fill = new Int32Array(holes);
  for (let h = 0, start = 0; h < holes; start += counts[h], h += 1) lists.push(all.subarray(start, start + counts[h]));
  for (const [owner, swallow, by] of kinds) for (let i = 0; i < owner.length; i += 1) if (!fed || by[i] === BY_HOLE) {
    const h = owner[i];
    lists[h][fill[h]++] = by[i] === BY_HOLE ? swallow[i] : weighedAt(swallow[i], joins[h]);
  }
  for (const list of lists) list.sort();
  return lists;
}
/** When what the edge takes at `date` comes to the weight of its hole, which joins at `joins` (the heaviest never does: the edge is its own). */
const weighedAt = (date: number, joins: number): number => (joins < Infinity ? Math.max(date, joins) : date);

/** THE DRAWING OUT, in widths of the map: how far off its own place a grain of dust near the border between two holes' parts of the map asks whose it is, at most; and how far in from the map's near border the dust of its copies goes by its own holes. */
const RAGGED = { by: 0.016, strip: 0.3 };
/** How many times through the cycle FRICTION's top is sampled (every 1% of it). */
const METER_SAMPLES = 85;

/** Everything about a cycle at one moment, in arrays the picture reads. */
export type RailState = {
  /** The point of the cycle this is for, and the universe time it shows (held from POINT B on). */
  f: number;
  t: number;
  gooX: Float32Array;
  gooY: Float32Array;
  /** 1 once a dot is inside a black hole. */
  gooIn: Uint8Array;
  matterX: Float32Array;
  matterY: Float32Array;
  matterIn: Uint8Array;
  /** Each matter dot's potential (colour) and friction (brightness). */
  potential: Float32Array;
  friction: Float32Array;
  holeX: Float32Array;
  holeY: Float32Array;
  /** 0 before a hole is born; only ever rises after. */
  holeMass: Float64Array;
  /** For `advance`: how far through each hole's swallowing list it has counted. */
  holeCounted: Int32Array;
  /** The meters, 0 to 1. */
  entropy: number;
  potentialLeft: number;
  frictionNow: number;
  /** The universe time at which every dot was last placed at once (-1 when a slice has left some behind). */
  settled: number;
  /**
   * Which goo the last call moved, for the picture's goo count: every `movedParts`-th dot from `movedPart` (1: all of it; 0:
   * none, the time stood still).
   */
  movedPart: number;
  movedParts: number;
};

export function newState(cycle: Cycle): RailState {
  return {
    f: -1,
    t: -1,
    gooX: new Float32Array(cycle.goo.n),
    gooY: new Float32Array(cycle.goo.n),
    gooIn: new Uint8Array(cycle.goo.n),
    matterX: new Float32Array(cycle.matter.n),
    matterY: new Float32Array(cycle.matter.n),
    matterIn: new Uint8Array(cycle.matter.n),
    potential: new Float32Array(cycle.matter.n),
    friction: new Float32Array(cycle.matter.n),
    holeX: new Float32Array(cycle.holes.length),
    holeY: new Float32Array(cycle.holes.length),
    holeMass: new Float64Array(cycle.holes.length),
    holeCounted: new Int32Array(cycle.holes.length),
    entropy: 0,
    potentialLeft: 1,
    frictionNow: 0,
    settled: -1,
    movedPart: 0,
    movedParts: 0,
  };
}

/** Where galaxy `i` stands on the web as its fall into its hole begins, against that hole: the short way round (ONE BLACK HOLE, `one-hole-map.ts`). */
export function fallFrom(cycle: Cycle & HolePlaces, i: number): { x: number; y: number } {
  const t = cycle.swallow[i] - FALL;
  const h = cycle.owner[i];
  webAt(cycle.matter, i, wentAt(cycle.true?.table, cycle.n, Math.max(0, t - LAG)));
  if (cycle.true !== undefined) {
    holeInto(cycle, h, t);
    return { x: nearX(atX - HOLE.x), y: nearY(atY - HOLE.y) };
  }
  const g = movesAt(cycle.n, t);
  return { x: nearX(atX - cycle.hx[h * 2] - g * cycle.hx[h * 2 + 1]), y: nearY(atY - cycle.hy[h * 2] - g * cycle.hy[h * 2 + 1]) };
}

/** How many of a sorted list are at or before `t`. */
function countUpTo(list: Float32Array, t: number): number {
  let lo = 0;
  let hi = list.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (list[mid] <= t) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/** A dot falling into its hole: from its place on the web, spiralling in over FALL; into `atX`, `atY`. */
function fallInto(webX: number, webY: number, holeX: number, holeY: number, left: number): void {
  const u = 1 - left / FALL;
  const dx = nearX(webX - holeX);
  const dy = nearY(webY - holeY);
  const k = 1 - u * u * (3 - 2 * u);
  const turn = u * 2.5;
  const c = Math.cos(turn);
  const s = Math.sin(turn);
  atX = holeX + (dx * c - dy * s) * k;
  atY = holeY + (dx * s + dy * c) * k;
}

/** Places every dot and hole at universe time `t` (positions are formulas of time). Masses are left to the caller. */
// With `parts` over 1 only every `parts`-th goo dot from `part` is moved: the picture's slice. The goo creeps far less than a
// cell a step, so a quarter of it a step is not seen, and the frame keeps its budget. Matter and holes always move, all of them.
function place(cycle: Cycle & HolePlaces, state: RailState, t: number, part = 0, parts = 1): void {
  const gg = wentAt(cycle.true?.table, cycle.n, t);
  const gm = wentAt(cycle.true?.table, cycle.n, Math.max(0, t - LAG));
  for (let h = 0; h < cycle.holes.length; h += 1) {
    holeInto(cycle, h, t);
    state.holeX[h] = wrapX(HOLE.x);
    state.holeY[h] = wrapY(HOLE.y);
  }
  const goo = cycle.goo;
  const evenBy = cycle.gooAtPointB === 'even' ? smooth((t - EVEN_FROM) / (EVEN_TO - EVEN_FROM)) : 0;
  const swallowed = cycle.gooAtPointB === 'swallowed';
  const gooX = state.gooX;
  const gooY = state.gooY;
  for (let i = part; i < goo.n; i += parts) {
    // A dot already taken sits at its hole (the holes' places are wrapped already): no need to find its place on the web.
    if (swallowed && cycle.gooSwallow[i] <= t && cycle.gooBy[i] === BY_HOLE) {
      const h = cycle.gooOwner[i];
      gooX[i] = state.holeX[h];
      gooY[i] = state.holeY[h];
      state.gooIn[i] = 1;
      continue;
    }
    webAt(goo, i, gg);
    let x = atX;
    let y = atY;
    if (evenBy > 0) {
      const c = i % goo.cols;
      const r = (i - c) / goo.cols;
      x += nearX(((c + 0.5) / goo.cols) * W - x) * evenBy;
      y += nearY(((r + 0.5) / goo.rows) * H - y) * evenBy;
    }
    let inside = 0;
    if (swallowed) {
      const left = cycle.gooSwallow[i] - t;
      const h = cycle.gooOwner[i];
      // (What the edge takes goes where it stands: nothing of it falls.)
      if (left <= 0) inside = 1;
      else if (left < FALL && cycle.gooBy[i] === BY_HOLE) {
        fallInto(x, y, state.holeX[h], state.holeY[h], left);
        x = atX;
        y = atY;
      }
    }
    // Wrapped into the universe: dots move far less than one width, so one fold either way is enough.
    x = x < 0 ? x + W : x >= W ? x - W : x;
    y = y < 0 ? y + H : y >= H ? y - H : y;
    gooX[i] = x < 0 || x >= W ? wrapX(x) : x;
    gooY[i] = y < 0 || y >= H ? wrapY(y) : y;
    state.gooIn[i] = inside;
  }
  const matter = cycle.matter;
  let potential = 0;
  let friction = 0;
  for (let i = 0; i < matter.n; i += 1) {
    const left = cycle.swallow[i] - t;
    const h = cycle.owner[i];
    const falls = cycle.by[i] === BY_HOLE;
    if (left <= 0) {
      // Taken: it sits at its hole, all of it hidden, so it adds nothing to what is left outside. Its potential and burn are still worked out for the arrays.
      const since = t - cycle.ignite[i];
      const inverse = 1 / cycle.tau[i];
      state.potential[i] = since >= 0 ? leftAt(since * inverse) : 1;
      state.friction[i] = since >= 0 ? burnAt(since * inverse) * TAU_REF * inverse : 0;
      state.matterIn[i] = 1;
      if (falls) {
        state.matterX[i] = state.holeX[h];
        state.matterY[i] = state.holeY[h];
      } else {
        // (By the edge: it goes where it stands.)
        webAt(matter, i, gm);
        state.matterX[i] = wrapX(atX);
        state.matterY[i] = wrapY(atY);
      }
      continue;
    }
    webAt(matter, i, gm);
    let x = atX;
    let y = atY;
    const since = t - cycle.ignite[i];
    let p = 1;
    let rate = 0;
    if (since >= 0) {
      const inverse = 1 / cycle.tau[i];
      p = leftAt(since * inverse);
      rate = burnAt(since * inverse) * TAU_REF * inverse;
    }
    state.potential[i] = p;
    state.friction[i] = rate;
    state.matterIn[i] = 0;
    if (left < FALL && falls) {
      fallInto(x, y, state.holeX[h], state.holeY[h], left);
      x = atX;
      y = atY;
    }
    potential += p;
    friction += rate;
    x = x < 0 ? x + W : x >= W ? x - W : x;
    y = y < 0 ? y + H : y >= H ? y - H : y;
    state.matterX[i] = x < 0 || x >= W ? wrapX(x) : x;
    state.matterY[i] = y < 0 || y >= H ? wrapY(y) : y;
  }
  // THE ONE CENTRE: from the turn all of it falls to one place, whatever else it does.
  const centre = centreAt(cycle, t);
  if (centre !== null) {
    const flow = flowAt(t);
    fallMany(flow, centre.x, centre.y, gooX, gooY, part, parts);
    fallMany(flow, centre.x, centre.y, state.matterX, state.matterY, 0, 1);
    fallMany(flow, centre.x, centre.y, state.holeX, state.holeY, 0, 1);
  }
  state.potentialLeft = potential / matter.n;
  // A dot outside hides the share it has burned, a dot inside a hole all of it: what is not left.
  state.entropy = 1 - state.potentialLeft;
  state.frictionNow = Math.min(1, friction / cycle.frictionMost);
}

const smooth = (u: number): number => {
  const v = Math.min(1, Math.max(0, u));
  return v * v * (3 - 2 * v);
};

/** The whole cycle at point `f`, worked out straight from the seed and the time. */
export function stateAt(cycle: Cycle & HolePlaces, f: number, state: RailState = newState(cycle)): RailState {
  const t = universeTime(f);
  place(cycle, state, t);
  for (let h = 0; h < cycle.holes.length; h += 1) {
    const counted = countUpTo(cycle.takes[h], t);
    state.holeCounted[h] = counted;
    state.holeMass[h] = t < cycle.holes[h].born ? 0 : cycle.holes[h].mass0 + counted * cycle.unit;
  }
  state.f = f;
  state.t = t;
  state.settled = t;
  state.movedPart = 0;
  state.movedParts = 1;
  return state;
}

/**
 * The cycle moved on to point `f` from where `state` was: the same answer as `stateAt`, but each hole's mass is counted on
 * from where it was, not again from the start (what the picture does every frame). Going back starts afresh. `slice` moves
 * only that share of the goo this time (see `place`); left out, all of it, and the answer is exactly `stateAt`'s.
 */
export function advance(cycle: Cycle & HolePlaces, state: RailState, f: number, slice?: { part: number; parts: number }): RailState {
  if (state.f < 0 || f < state.f) return stateAt(cycle, f, state);
  const t = universeTime(f);
  if (t === state.t) {
    // The universe's time has not moved (POINT B and the zoom hold it still): place everything once, then nothing to do.
    state.movedPart = 0;
    state.movedParts = 0;
    if (state.settled !== t) {
      place(cycle, state, t);
      state.settled = t;
      state.movedParts = 1;
    }
    state.f = f;
    return state;
  }
  const parts = slice === undefined ? 1 : Math.max(1, Math.floor(slice.parts));
  const part = slice === undefined ? 0 : ((Math.floor(slice.part) % parts) + parts) % parts;
  place(cycle, state, t, part, parts);
  state.settled = parts === 1 ? t : -1;
  state.movedPart = part;
  state.movedParts = parts;
  for (let h = 0; h < cycle.holes.length; h += 1) {
    const list = cycle.takes[h];
    let counted = state.holeCounted[h];
    while (counted < list.length && list[counted] <= t) counted += 1;
    state.holeCounted[h] = counted;
    state.holeMass[h] = t < cycle.holes[h].born ? 0 : cycle.holes[h].mass0 + counted * cycle.unit;
  }
  state.f = f;
  state.t = t;
  return state;
}

/** The ripples' value at a point (spread 1 for the web's part): for the checks and the picture's first ripples. */
export function rippleAt(cycle: Cycle, x: number, y: number): number {
  return sample(cycle.ripples, x, y);
}

/**
 * GALAXY-LIFE GL1 (WHERE YOU ARE): every galaxy's patch (OMEGA's HIGH patches, `places.ts`) on rails of its own, laid at
 * the patch's middle with the ripples' own push, so where a galaxy stands through the hour, and when its hole takes it, is
 * the same at every DETAIL. A dot is not: LOW's dots are fewer and jittered. The life here (when it lights, how long it burns, its
 * hole and when that takes it) is the galaxy's one life, and every dot in the patch lives it (`makeCycle`). Made once, with the cycle.
 */
export type PatchRails = Species & {
  owner: Int16Array;
  swallow: Float32Array;
  unit: number;
  ignite: Float32Array;
  tau: Float32Array;
  /** THE DRAWING IN: what takes each, and the law it goes by (null: the even law of the cycles before it). */
  by: Uint8Array;
  drawn: DrawnIn | null;
};
/** What a galaxy's life is worked out from: nothing here goes by DETAIL. */
export type Ripples = Pick<Cycle & HolePlaces, 'u' | 'n' | 'ripples' | 'constants' | 'holes' | 'hx' | 'hy' | 'true'>;

/** The index (row * columns + column) of the patch a starting place falls in. */
export function patchAt(qx: number, qy: number): number {
  const [cols, rows] = LATTICES.high.matter;
  const c = Math.floor(((((qx / W) % 1) + 1) % 1) * cols);
  const r = Math.floor(((((qy / H) % 1) + 1) % 1) * rows);
  return Math.min(rows - 1, r) * cols + Math.min(cols - 1, c);
}

const PATCH_RAILS = new WeakMap<Float64Array, PatchRails>();
const EVEN_RAILS = new WeakMap<Float64Array, PatchRails>();
/** The lives of a cycle that is one cut of THE BLOCK (`block-cut.ts`), by its ripples: what `patchRailsOf` says of it. */
export const keepPatchRails = (ripples: Float64Array, lives: PatchRails): void => void PATCH_RAILS.set(ripples, lives);

/**
 * HOME's patches (the few whose middle lies in LOW's middle patch: `galaxies.ts` isHomePatch, by the same rule) hold one galaxy, so they
 * live one life, that of the one nearest the middle: `HOME_LIFE[0]`. (The web's dot for HOME sits in another of them at each DETAIL.)
 * With HOME switched off (`home-switch.ts`) they are galaxies like the rest, each with a life of its own.
 */
const HOME_LIFE: readonly number[] = (() => {
  const [cols, rows] = LATTICES.high.matter;
  const [c0, r0] = LATTICES.low.matter;
  const off = (i: number): number => Math.hypot((((i % cols) + 0.5) / cols - 0.5) * W, ((Math.floor(i / cols) + 0.5) / rows - 0.5) * H);
  const all = Array.from({ length: cols * rows }, (_, i) => i).filter((i) => Math.floor((((i % cols) + 0.5) / cols) * c0) === Math.floor(c0 / 2) && Math.floor(((Math.floor(i / cols) + 0.5) / rows) * r0) === Math.floor(r0 / 2));
  return all.sort((a, b) => off(a) - off(b) || a - b);
})();
/** The patch whose life patch `patch`'s galaxy lives: its own, but HOME's. */
export const lifePatchOf = (patch: number): number => (HOME.on && HOME_LIFE.includes(patch) ? HOME_LIFE[0] : patch);

function pushOf(cycle: Pick<Cycle, 'ripples'>): ReturnType<typeof makePush> {
  let push = PUSHES.get(cycle.ripples);
  if (!push) {
    push = makePush(cycle.ripples);
    PUSHES.set(cycle.ripples, push);
  }
  return push;
}

/** Where what started at (`x`, `y`) stands on the web at universe time `t`: the same at every DETAIL (a dot there is not). */
export function webPlaceAt(cycle: Pick<Cycle, 'n' | 'ripples' | 'constants'>, x: number, y: number, t: number): { x: number; y: number } {
  const one = (): Float32Array => new Float32Array(1);
  const s: Species = { n: 1, cols: 1, rows: 1, qx: one(), qy: one(), px: one(), py: one(), d1: one(), d2: one(), ex: one(), ey: one(), slide: one() };
  railInto(s, 0, x, y, pushOf(cycle), AMP.base * cycle.constants.gravity);
  const threads = threadsOf(cycle);
  if (threads !== null) landInto(s, 0, threads);
  const table = TRUE.get(cycle.ripples);
  if (table !== undefined) s.ways = waysOf(table, s.qx, s.qy, W);
  webAt(s, 0, wentAt(table, cycle.n, t));
  return { x: wrapX(atX), y: wrapY(atY) };
}

const MEET_RAILS = new WeakMap<Float64Array, PatchRails>();
export const patchRailsOf = (cycle: Ripples): PatchRails => railsBy(cycle, PATCH_RAILS, massFrom(cycle.n));
/**
 * The lives by which galaxies are chosen to meet (`great.ts`): THE DRAWING OUT leaves many of them longer outside, and a meeting that is on at
 * the turn was chosen long before it. So who meets whom goes by the law without it: the same meetings, before the turn and after.
 */
export const meetRailsOf = (cycle: Ripples): PatchRails => (massFrom(cycle.n) ? railsBy(cycle, MEET_RAILS, false) : patchRailsOf(cycle));

function railsBy(cycle: Ripples, keep: WeakMap<Float64Array, PatchRails>, mass: boolean): PatchRails {
  const kept = keep.get(cycle.ripples);
  if (kept) return kept;
  let rails = evenRailsOf(cycle);
  if (drawnFrom(cycle.n) && cycle.holes.length > 0) {
    const drawn = drawnIn(cycle, mass);
    rails = { ...rails, swallow: drawn.date.slice(), by: drawn.by.slice(), drawn };
    if (HOME.on) for (const i of HOME_LIFE) for (const life of [rails.swallow, rails.by]) life[i] = life[HOME_LIFE[0]];
  }
  if (HOME.on && TRUE.has(cycle.ripples)) {
    // (THE TRUE MAP: HOME's hour stays today's, until it is decided otherwise: its hole and its date are read from the same universe without the table.)
    const was = railsBy(withoutTable(cycle), keep, mass);
    for (const i of HOME_LIFE) {
      rails.owner[i] = was.owner[i];
      rails.swallow[i] = was.swallow[i];
      rails.by[i] = was.by[i];
    }
  }
  keep.set(cycle.ripples, rails);
  return rails;
}
/** The same universe as it is without its table. */
function withoutTable(cycle: Ripples): Ripples {
  const ripples = cycle.ripples.slice();
  const push = makePush(ripples);
  PUSHES.set(ripples, push);
  const amp = AMP.base * cycle.constants.gravity;
  const [hx, hy] = [cycle.hx.slice(), cycle.hy.slice()];
  cycle.holes.forEach((hole, h) => {
    hx[h * 2 + 1] = amp * sample(push.px, hole.qx, hole.qy);
    hy[h * 2 + 1] = amp * sample(push.py, hole.qx, hole.qy);
  });
  return { ...cycle, ripples, hx, hy, true: undefined };
}

/** The galaxies' lives with every hole taking them at an even pace, as all cycles were until THE DRAWING IN: what its law reads each galaxy's share of the way from. */
export function evenRailsOf(cycle: Ripples): PatchRails {
  const kept = EVEN_RAILS.get(cycle.ripples);
  if (kept) return kept;
  const push = pushOf(cycle);
  const amp = AMP.base * cycle.constants.gravity;
  const [cols, rows] = LATTICES.high.matter;
  const n = cols * rows;
  const holes = cycle.holes;
  const s: PatchRails = {
    n,
    cols,
    rows,
    qx: new Float32Array(n),
    qy: new Float32Array(n),
    px: new Float32Array(n),
    py: new Float32Array(n),
    d1: new Float32Array(n),
    d2: new Float32Array(n),
    ex: new Float32Array(n),
    ey: new Float32Array(n),
    slide: new Float32Array(n),
    owner: new Int16Array(n),
    swallow: new Float32Array(n).fill(Infinity),
    unit: (2 * holes.length) / n, /* REAL A17 */
    ignite: new Float32Array(n),
    tau: new Float32Array(n),
    by: new Uint8Array(n),
    drawn: null,
  };
  for (let r = 0; r < rows; r += 1) for (let c = 0; c < cols; c += 1) railInto(s, r * cols + c, ((c + 0.5) / cols) * W, ((r + 0.5) / rows) * H, push, amp);
  const threads = threadsOf(cycle);
  // GL2a: when each patch's galaxy lights and how long it burns: a knot or thread first, fast and bright; a sheet a little later,
  // slower; a void late and slow, and some never. On streams of their own by patch, so the same at every DETAIL.
  const lights = seeded(hash(CYCLICAL_SEED, 13, cycle.u, cycle.n));
  const fates = seeded(hash(CYCLICAL_SEED, 14, cycle.u, cycle.n));
  for (let i = 0; i < n; i += 1) {
    const r = lights();
    const second = timeOfGrowth(s.d2[i]) + LAG;
    const first = timeOfGrowth(s.d1[i]) + LAG;
    s.ignite[i] = second <= STILL_FROM ? Math.max(IGNITE.from, second + 0.01) + IGNITE.knot * r
      : first <= STILL_FROM ? Math.max(IGNITE.from, first + 0.02) + IGNITE.sheet * r
      : r < 0.3 ? Infinity : IGNITE.void + IGNITE.voidSpread * lights();
    const long = fates();
    s.tau[i] = (second <= STILL_FROM ? 0.035 + 0.025 * long : first <= STILL_FROM ? 0.07 + 0.05 * long : 0.12 + 0.08 * long) / cycle.constants.burn;
  }
  if (threads !== null) for (let i = 0; i < n; i += 1) landInto(s, i, threads);
  const table = TRUE.get(cycle.ripples);
  if (table !== undefined) s.ways = waysOf(table, s.qx, s.qy, W);
  if (holes.length === 0) {
    EVEN_RAILS.set(cycle.ripples, s);
    return s;
  }
  const spacing = Math.sqrt((W * H) / holes.length);
  const ends = wentAt(table, cycle.n, STILL_FROM - LAG);
  const holesEnd = movesAt(cycle.n, STILL_FROM);
  // (Where each hole ends, worked out once and not for every galaxy again.)
  // (By a table too: its pairs are the straight way to where each ends.)
  const endX = Float64Array.from(holes, (_, h) => wrapX(cycle.hx[h * 2] + holesEnd * cycle.hx[h * 2 + 1]));
  const endY = Float64Array.from(holes, (_, h) => wrapY(cycle.hy[h * 2] + holesEnd * cycle.hy[h * 2 + 1]));
  const pulls = Float64Array.from(holes, (hole) => hole.mass0 + 0.5);
  for (let i = 0; i < n; i += 1) {
    webAt(s, i, ends);
    const x = wrapX(atX);
    const y = wrapY(atY);
    let best = 0;
    let bestPull = -1;
    let bestD2 = 0;
    for (let h = 0; h < holes.length; h += 1) {
      const dx = nearX(endX[h] - x);
      const dy = nearY(endY[h] - y);
      const d2 = dx * dx + dy * dy;
      const pull = pulls[h] / (d2 + 1e-5);
      if (pull > bestPull) {
        bestPull = pull;
        best = h;
        bestD2 = d2;
      }
    }
    const start = Math.max(0, holes[best].fall + FALL);
    // (Near ones first, the last just before POINT B, as `makeCycle` has the goo.)
    const share = Math.min(1, 0.1 + 0.9 * Math.pow(Math.min(1, Math.sqrt(bestD2) / spacing), table === undefined ? nearsOf(cycle.n) : TRUE_MAP.nears) * (0.75 + 0.25 * fates()));
    s.owner[i] = best;
    s.swallow[i] = start + (LAST_SWALLOW - start) * share;
  }
  if (HOME.on) for (const i of HOME_LIFE) for (const life of [s.ignite, s.tau, s.owner, s.swallow]) life[i] = life[HOME_LIFE[0]];
  EVEN_RAILS.set(cycle.ripples, s);
  return s;
}

/** Every patch at a moment: where it stands, whether its hole has it, and where each hole is and how heavy (from patches only). */
export type PatchPlaces = { f: number; x: Float32Array; y: Float32Array; gone: Uint8Array; holeX: Float32Array; holeY: Float32Array; holeMass: Float64Array };

export function patchesAt(cycle: Ripples, rails: PatchRails, f: number): PatchPlaces {
  const t = universeTime(f);
  const gm = wentAt(cycle.true?.table, cycle.n, Math.max(0, t - LAG));
  const holes = cycle.holes;
  const out: PatchPlaces = {
    f,
    x: new Float32Array(rails.n),
    y: new Float32Array(rails.n),
    gone: new Uint8Array(rails.n),
    holeX: new Float32Array(holes.length),
    holeY: new Float32Array(holes.length),
    holeMass: new Float64Array(holes.length),
  };
  for (let h = 0; h < holes.length; h += 1) {
    holeInto(cycle, h, t);
    out.holeX[h] = wrapX(HOLE.x);
    out.holeY[h] = wrapY(HOLE.y);
  }
  const taken = new Int32Array(holes.length);
  for (let i = 0; i < rails.n; i += 1) {
    const left = rails.swallow[i] - t;
    const h = rails.owner[i];
    const falls = rails.by[i] === BY_HOLE;
    if (left <= 0) {
      out.gone[i] = 1;
      if (falls || t >= weighedAt(rails.swallow[i], rails.drawn?.joins[h] ?? Infinity)) taken[h] += 1;
      if (falls) {
        out.x[i] = out.holeX[h];
        out.y[i] = out.holeY[h];
        continue;
      }
    }
    webAt(rails, i, gm);
    let x = atX;
    let y = atY;
    if (falls && left < FALL) {
      fallInto(x, y, out.holeX[h], out.holeY[h], left);
      x = atX;
      y = atY;
    }
    out.x[i] = wrapX(x);
    out.y[i] = wrapY(y);
  }
  const centre = centreAt(cycle, t);
  if (centre !== null) {
    const flow = flowAt(t);
    fallMany(flow, centre.x, centre.y, out.x, out.y, 0, 1);
    fallMany(flow, centre.x, centre.y, out.holeX, out.holeY, 0, 1);
  }
  for (let h = 0; h < holes.length; h += 1) out.holeMass[h] = t < holes[h].born ? 0 : holes[h].mass0 + taken[h] * rails.unit;
  return out;
}

/**
 * GALAXIES MEET: where HIGH's dot of a patch starts (HIGH has one a patch, each a little off its patch's middle). The same dice as
 * `makeCycle`'s for its matter, so at MEDIUM and LOW a meeting is where HIGH draws it. `webPlaceAt` says where it stands later.
 */
export function highStarts(cycle: Pick<Cycle, 'u' | 'n'>, patches: Iterable<number>): Map<number, { x: number; y: number }> {
  const [cols, rows] = LATTICES.high.matter;
  const wanted = new Set(patches);
  const last = Math.max(-1, ...wanted);
  const out = new Map<number, { x: number; y: number }>();
  const random = seeded(hash(CYCLICAL_SEED, 9, cycle.u, cycle.n));
  for (let i = 0; i <= last; i += 1) {
    const x = (((i % cols) + 0.5 + 0.9 * (random() - 0.5)) / cols) * W;
    const y = ((Math.floor(i / cols) + 0.5 + 0.9 * (random() - 0.5)) / rows) * H;
    if (wanted.has(i)) out.set(i, { x, y });
  }
  return out;
}
/** Where such a dot stands at the universe's time `t`, as `place` has it (a dot runs a little behind the web, `LAG`). */
export const highPlaceAt = (cycle: Pick<Cycle, 'n' | 'ripples' | 'constants'>, start: { x: number; y: number }, t: number): { x: number; y: number } => webPlaceAt(cycle, start.x, start.y, Math.max(0, t - LAG));
