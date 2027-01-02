import { KEPLER, seeded } from '../starfieldplus/universe';
import type { Planet, StarSystem } from '../starfieldplus/universe';

/**
 * GALAXY MEANING part M3, SORTS AND WORTH (the thinker's GALAXY-MEANING.md): most suns are poor, a few are rich, and the
 * richest are the anchors. PORTABLE: pure and seeded, no clock, no browser; nothing hooked up (a later push calls it once in
 * `structure.ts` `buildSteps`, between the universe's systems and the layout, with the skeleton's anchors and wealth).
 *
 * It takes a galaxy's systems as the universe made them (the first `count`, in order) and hands back COPIES in the places the
 * layout will fill by list place: the richest swapped to the anchor places, every other system dealt a sort and re-made as a
 * copy. The input is never written to. Planets, moons and sun numbers that are kept are the universe's own, shared; a world
 * kept from a re-made system carries `made`, its place among the planets the universe made, so whatever draws numbers for a
 * planet by its place (`makeBodies`) can draw them for every planet made, kept or not, and nobody's spin, metal or pattern moves.
 *
 * Nothing here names a galaxy: HOME is told the same way as any other (`fixed`: the five odd places are never swapped), and the
 * five odd places are never re-dealt in any galaxy.
 */

/** What a system is. `anchor`: one of the richest, kept as made. `full`: as made (or an odd place, or a chance FULL). */
export type Sort = 'dim' | 'barren' | 'giants' | 'full' | 'anchor';

/** The share of the dealt systems each sort takes in the charted part (they total 0.97; the dealing scales them to 1). */
export const SHARE = { dim: 0.4, barren: 0.18, giants: 0.12, full: 0.27 }; /* REAL C9 */
/** FULL's share inside the uncharted part (what is unknown is richer). */
export const UNKNOWN_FULL = 0.45;
/** `wealth` (0 to 1) moves DIM against FULL by up to this much either way (so up to 10 points of the whole). */
export const WEALTH_SWING = 0.1;
/** The odd places: `makeBodies` deals the odd finds there (`ODD_SYSTEMS` in `starfieldplus/bodies.ts`); they are never re-dealt. */
export const ODD_PLACES: readonly number[] = [0, 3, 7, 14, 29];
/** The list places anchors take, in order: the court's chief (0), then these; hidden anchors take the last of them that are not odd. */
export const ANCHOR_PLACES: readonly number[] = [0, 7, 14, 29, 6, 8, 9, 10];
/** A rocky world is no bigger than this (radius); a giant is over it. */
export const ROCKY = 0.36;
/** A dim sun: its mass, and its heat (red). */
export const DIM = { mass: [0.12, 0.5], heat: [0.02, 0.12], worlds: 2 };
/** The most rocky worlds a barren sun keeps, and the most giants a giants-only sun keeps. */
export const KEEP = { barren: 3, giants: 3 };

/** A system as the sorts hand it back: the universe's fields, its `sort`, and, when re-made, how many planets the universe made. */
export type SortedSystem = StarSystem & { sort: Sort; made?: number };
/** A planet kept from a re-made system: `made` is its place among the planets the universe made. */
export type KeptPlanet = Planet & { made?: number };

/** How rich a system is, 0 to 1: planets, rings (at most two), moons (at most eight), the sun's mass. */
export function worthOf(s: StarSystem): number {
  let ringed = 0;
  let moons = 0;
  for (const p of s.planets) {
    if (p.ring) ringed += 1;
    moons += p.moons.length;
  }
  return (0.5 * s.planets.length) / 7 + (0.2 * Math.min(2, ringed)) / 2 + (0.2 * Math.min(8, moons)) / 8 + (0.1 * (s.mass - 0.6)) / 2.6;
}

/** The anchor places for a galaxy with `total` anchors of which `hidden` are in the uncharted part (those take the last non-odd places). */
export function anchorPlaces(total: number, hidden: number): number[] {
  const visible = Math.max(0, total - hidden);
  const out = ANCHOR_PLACES.slice(0, visible);
  for (const p of ANCHOR_PLACES.slice(visible)) {
    if (out.length >= total) break;
    if (!ODD_PLACES.includes(p)) out.push(p);
  }
  return out;
}

export type SortOpts = {
  seed: number;
  /** How many systems the galaxy shows (the first of the input). */
  count: number;
  /** The skeleton's `wealth`, 0 to 1. */
  wealth: number;
  /** The anchors' list places, ranked (`anchorPlaces`). */
  anchors: readonly number[];
  /** True: the odd places are not swapped either (a galaxy whose odd places were chosen by hand: HOME). */
  fixed?: boolean;
  /** List places that lie in the uncharted part (FULL is likelier there). */
  unknown?: ReadonlySet<number>;
};
export type Sorted = {
  systems: SortedSystem[];
  sorts: Sort[];
  /** Per place: where in the input the system now there began (a swap moves the richest to the anchor places). */
  from: number[];
};

/** A stream of its own for list place `place` (so a place's sort never depends on what the other places drew). */
const placeStream = (seed: number, place: number): (() => number) => seeded(((seed ^ 0x5bd1e995) + Math.imul(place + 1, 0x9e3779b1)) >>> 0);

/** The sorts' chances for a galaxy with wealth `wealth`, charted (`false`) or unknown: dim, barren, giants, full, summing to 1. */
export function chancesOf(wealth: number, unknown: boolean): [number, number, number, number] {
  const swing = (0.5 - Math.max(0, Math.min(1, wealth))) * 2 * WEALTH_SWING;
  const dim = SHARE.dim + swing;
  const full = SHARE.full - swing;
  if (!unknown) {
    const total = dim + SHARE.barren + SHARE.giants + full;
    return [dim / total, SHARE.barren / total, SHARE.giants / total, full / total];
  }
  const poor = dim + SHARE.barren + SHARE.giants;
  const rest = 1 - UNKNOWN_FULL;
  return [(dim / poor) * rest, (SHARE.barren / poor) * rest, (SHARE.giants / poor) * rest, UNKNOWN_FULL];
}

/** What a system with the sun and `kept` worlds reaches. */
const reachOf = (radius: number, kept: Planet[]): number => (kept.length > 0 ? kept[kept.length - 1].a * (1 + kept[kept.length - 1].e) : Math.max(2, radius * 2));

/** Deals the sorts. Under 1 ms a galaxy. */
export function sortSystems(input: readonly StarSystem[], opts: SortOpts): Sorted {
  const count = Math.min(input.length, Math.max(0, Math.floor(opts.count)));
  const places: number[] = Array.from({ length: count }, (_, i) => i);
  const fixedPlace = (p: number): boolean => ODD_PLACES.includes(p);
  const anchorSet = new Set(opts.anchors.filter((p) => p >= 0 && p < count));

  // THE SWAP: the richest go to the anchor places, a swap of list places and nothing else. Odd places stay put where `fixed`.
  const targets = opts.anchors.filter((p) => p >= 0 && p < count && !(opts.fixed === true && fixedPlace(p)));
  const worth = input.slice(0, count).map(worthOf);
  // Rank the free systems by worth (the richest first; the earlier place wins a tie), once.
  const rank = places.filter((p) => !(opts.fixed === true && fixedPlace(p))).sort((a, b) => worth[b] - worth[a] || a - b);
  const held = places.slice(); // held[place] = which input system sits there
  const where = places.slice(); // where[system] = the place it sits at
  let next = 0;
  for (const t of targets) {
    const sys = rank[next];
    next += 1;
    if (sys === undefined) break;
    const at = where[sys];
    if (at === t) continue;
    const other = held[t];
    held[t] = sys;
    held[at] = other;
    where[sys] = t;
    where[other] = at;
  }

  // THE DEALING: every other system gets a sort from its own stream, and is re-made as a copy.
  const systems: SortedSystem[] = new Array(count);
  const sorts: Sort[] = new Array(count);
  for (let place = 0; place < count; place += 1) {
    const made = input[held[place]];
    const random = placeStream(opts.seed, place);
    const roll = random();
    if (anchorSet.has(place)) {
      sorts[place] = 'anchor';
      systems[place] = { ...made, sort: 'anchor' };
      continue;
    }
    if (fixedPlace(place)) {
      sorts[place] = 'full';
      systems[place] = { ...made, sort: 'full' };
      continue;
    }
    const [dim, barren, giants] = chancesOf(opts.wealth, opts.unknown?.has(place) === true);
    const sort: Sort = roll < dim ? 'dim' : roll < dim + barren ? 'barren' : roll < dim + barren + giants ? 'giants' : 'full';
    sorts[place] = sort;
    if (sort === 'full') {
      systems[place] = { ...made, sort };
      continue;
    }
    const indexed = made.planets.map((planet, index) => ({ planet, index }));
    let mass = made.mass;
    let heat = made.heat;
    let radius = made.radius;
    let kept: { planet: Planet; index: number }[];
    if (sort === 'dim') {
      mass = DIM.mass[0] + random() * (DIM.mass[1] - DIM.mass[0]);
      heat = DIM.heat[0] + random() * (DIM.heat[1] - DIM.heat[0]);
      radius = 0.55 + mass * 0.42; /* REAL C12 */
      kept = indexed.filter((q) => q.planet.radius <= ROCKY).slice(0, Math.floor(random() * (DIM.worlds + 1)));
    } else if (sort === 'barren') {
      kept = indexed.filter((q) => q.planet.radius <= ROCKY).slice(0, Math.floor(random() * (KEEP.barren + 1)));
    } else {
      kept = indexed.filter((q) => q.planet.radius > ROCKY).slice(0, 1 + Math.floor(random() * KEEP.giants));
    }
    const planets: KeptPlanet[] = kept.map(({ planet, index }) => {
      const keepsMoons = sort === 'giants';
      const year = sort === 'dim' ? KEPLER * Math.sqrt(mass / (planet.a * planet.a * planet.a)) : planet.n;
      return { ...planet, ring: keepsMoons ? planet.ring : false, moons: keepsMoons ? planet.moons : [], n: year, made: index };
    });
    systems[place] = { ...made, mass, heat, radius, planets, reach: reachOf(radius, planets), sort, made: made.planets.length };
  }
  return { systems, sorts, from: held.slice() };
}
