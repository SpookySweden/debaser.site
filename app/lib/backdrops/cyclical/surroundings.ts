import { actAt, type ActId } from './cosmology';
import { BY_EDGE } from './drawing-in';
import { KIND_IDS, PLACE_IDS, placesOf, type KindId, type PlaceId } from './places';
import { H, LATTICES, W, patchesAt, patchRailsOf, type Cycle, type HolePlaces, type PatchPlaces } from './rails';

/**
 * GALAXY-LIFE GL1, WHERE YOU ARE (I:\DEBASER\sessions\thinkers\OMEGA-STRUCTURE\GALAXY-LIFE.md section 3.1): what a galaxy's
 * surroundings are at the moment the rails stand at. Pure, and read by patch (`rails.ts` `patchRailsOf`): the same answer at
 * every DETAIL, since nothing here reads a dot. Read again only when the rails have moved a step (the deep field's rule:
 * a four-hundredth of the cycle), so the words hold still between steps.
 *
 *   place    void, thread or knot (fixed for the cycle, `places.ts`)
 *   count    the galaxies standing within REACH now, this one with them; `crowd` the same 0 to 1. It changes through the
 *            hour: it rises in a knot as the web gathers and falls in a void as it empties
 *   nearest  up to 8 neighbours: direction and distance (universe units), kind, and whether it is nearing or leaving
 *   pull     the heaviest single pull on it: a neighbour (by kind) or a hole (by its mass now), strength 0 to 1
 *   hole     its own hole: how far, how heavy, and when it takes this galaxy (a share of the cycle; Infinity: the edge of the dark does, `drawing-in.ts`)
 *   opening  the local expansion: how fast the nearest are leaving (above 0) or nearing (below), per cycle
 *   act      the time in the cycle (`cosmology.ts`)
 */

/**
 * `steps` a cycle (the read rule); `reach` in patch spacings (the crowd's circle); `full` the count that reads as the thick of
 * a knot (crowd 1); `weights` a galaxy's pull by kind, in patches' worth of a hole's mass; the pull's strength runs on a log
 * scale from `lo` (0) to `hi` (1) in raw pull (a patch's worth one spacing away is 1): measured over cycles 5, 350 and 900
 * (Temp/cyclical/gl1/raw.cjs), mid-hour the 60th percentile is about 28 and the 90th about 170, so about 4 galaxies in 10
 * are PULLED and 1 in 10 PULLED HARD (`readout.ts` PLACE_LINE), and almost none at the start, before the web has gathered.
 */
export const SURROUND = {
  steps: 400,
  reach: 2.5,
  full: 120,
  nearest: 8,
  weights: { dwarf: 0.5, spiral: 1, giant: 3 } as Record<KindId, number>,
  lo: 6,
  hi: 1000,
};

export type Neighbour = { patch: number; dx: number; dy: number; distance: number; kind: KindId; nearing: boolean };
export type PullFrom = 'own-hole' | 'hole' | KindId;
export type Pull = { strength: number; dx: number; dy: number; from: PullFrom; index: number };
export type Surroundings = {
  patch: number;
  /** The step the rails stood at (0 to SURROUND.steps), and its share of the cycle. */
  step: number;
  f: number;
  /** Taken already: everything else is read where its hole is, or where it stood if the edge of the dark took it (`byEdge`). */
  gone: boolean;
  byEdge: boolean;
  place: PlaceId;
  count: number;
  crowd: number;
  nearest: Neighbour[];
  pull: Pull | null;
  hole: { index: number; distance: number; mass: number; takenAt: number } | null;
  opening: number;
  act: ActId;
};

/** The step a moment falls in, and that step's moment. */
export const stepOf = (f: number): number => Math.max(0, Math.min(SURROUND.steps, Math.floor(f * SURROUND.steps)));
const momentOfStep = (step: number): number => step / SURROUND.steps;

const nearOn = (d: number, span: number): number => d - span * Math.round(d / span);

/** The last steps' patch places, by cycle (two: now and the next, for nearing and opening). */
const PLACED = new WeakMap<Float64Array, Map<number, PatchPlaces>>();

function placedAt(cycle: Cycle & HolePlaces, step: number): PatchPlaces {
  let kept = PLACED.get(cycle.ripples);
  if (!kept) {
    kept = new Map();
    PLACED.set(cycle.ripples, kept);
  }
  const have = kept.get(step);
  if (have) return have;
  const out = patchesAt(cycle, patchRailsOf(cycle), momentOfStep(step));
  if (kept.size >= 4) kept.delete(kept.keys().next().value as number);
  kept.set(step, out);
  return out;
}

/** The last answer, so a frame that asks again for the same galaxy at the same step costs nothing. */
const LAST = new WeakMap<Float64Array, Surroundings>();

/** The galaxies within REACH of patch `patch` at `f`, itself with them (`surroundingsOf`'s `count`, and nothing else of it: half the work); 0: it is gone. */
export function countAround(cycle: Cycle & HolePlaces, f: number, patch: number): number {
  const step = stepOf(f);
  const last = LAST.get(cycle.ripples);
  if (last !== undefined && last.patch === patch && last.step === step) return last.count;
  const { x, y, gone } = placedAt(cycle, step);
  if (gone[patch] === 1) return 0;
  const reach = (SURROUND.reach * W) / LATTICES.high.matter[0];
  let count = 0;
  for (let i = 0; i < x.length; i += 1) if (gone[i] !== 1 && Math.hypot(nearOn(x[i] - x[patch], W), nearOn(y[i] - y[patch], H)) <= reach) count += 1;
  return count;
}

/** GL1's reading for galaxy patch `patch` (a HIGH patch, `places.ts` `patchIndexOf`) at moment `f` of the cycle. */
export function surroundingsOf(cycle: Cycle & HolePlaces, f: number, patch: number): Surroundings {
  const step = stepOf(f);
  const last = LAST.get(cycle.ripples);
  if (last !== undefined && last.patch === patch && last.step === step) return last;
  const rails = patchRailsOf(cycle);
  const now = placedAt(cycle, step);
  const next = placedAt(cycle, Math.min(SURROUND.steps, step + 1));
  const places = placesOf(cycle);
  const spacing = W / LATTICES.high.matter[0];
  const reach = SURROUND.reach * spacing;
  const x = now.x[patch];
  const y = now.y[patch];
  const gone = now.gone[patch] === 1;

  // The crowd, and the nearest few (live ones only; a galaxy its hole has taken is not a neighbour).
  let count = 0;
  const keep = SURROUND.nearest;
  const best: { i: number; d: number }[] = [];
  for (let i = 0; i < rails.n; i += 1) {
    if (now.gone[i] === 1) continue;
    const dx = nearOn(now.x[i] - x, W);
    const dy = nearOn(now.y[i] - y, H);
    const d = Math.hypot(dx, dy);
    if (d <= reach) count += 1;
    if (i === patch) continue;
    if (best.length < keep || d < best[best.length - 1].d) {
      let at = best.length;
      while (at > 0 && best[at - 1].d > d) at -= 1;
      best.splice(at, 0, { i, d });
      if (best.length > keep) best.pop();
    }
  }
  if (gone) count = 0;
  const nearest: Neighbour[] = best.map(({ i, d }) => {
    const dx = nearOn(now.x[i] - x, W);
    const dy = nearOn(now.y[i] - y, H);
    const later = Math.hypot(nearOn(next.x[i] - next.x[patch], W), nearOn(next.y[i] - next.y[patch], H));
    return { patch: i, dx, dy, distance: d, kind: KIND_IDS[places.kind[i]], nearing: later < d };
  });
  let opening = 0;
  if (nearest.length > 0 && next !== now) {
    let sum = 0;
    for (const n of nearest) {
      const later = Math.hypot(nearOn(next.x[n.patch] - next.x[patch], W), nearOn(next.y[n.patch] - next.y[patch], H));
      sum += (later - n.distance) / Math.max(1e-9, n.distance);
    }
    opening = (sum / nearest.length) * SURROUND.steps;
  }

  // The pull: the heaviest single one, a neighbour by its kind or a hole by its mass now (in patches' worth, `rails.unit`).
  let pull: Pull | null = null;
  let raw = 0;
  const own = rails.owner[patch];
  const byEdge = rails.by[patch] === BY_EDGE;
  // (A hole the edge has reached is not there to pull any more.)
  const joined = (h: number): boolean => rails.drawn !== null && now.f >= rails.drawn.joins[h];
  const consider = (mass: number, dx: number, dy: number, from: PullFrom, index: number): void => {
    const d2 = dx * dx + dy * dy;
    if (!(mass > 0) || d2 <= 0) return;
    const p = mass / (d2 / (spacing * spacing));
    if (p > raw) {
      raw = p;
      pull = { strength: 0, dx, dy, from, index };
    }
  };
  if (!gone) {
    for (const n of nearest) consider(SURROUND.weights[n.kind], n.dx, n.dy, n.kind, n.patch);
    for (let h = 0; h < now.holeMass.length; h += 1) {
      if (!joined(h)) consider(now.holeMass[h] / rails.unit, nearOn(now.holeX[h] - x, W), nearOn(now.holeY[h] - y, H), h === own && !byEdge ? 'own-hole' : 'hole', h);
    }
  }
  if (pull !== null) (pull as Pull).strength = Math.max(0, Math.min(1, Math.log(raw / SURROUND.lo) / Math.log(SURROUND.hi / SURROUND.lo)));

  const hole =
    rails.owner.length === 0 || now.holeMass.length === 0
      ? null
      : {
          index: own,
          distance: Math.hypot(nearOn(now.holeX[own] - x, W), nearOn(now.holeY[own] - y, H)),
          mass: now.holeMass[own],
          takenAt: byEdge ? Infinity : rails.swallow[patch],
        };

  const out: Surroundings = {
    patch,
    step,
    f: momentOfStep(step),
    gone,
    byEdge,
    place: PLACE_IDS[places.place[patch]],
    count,
    crowd: Math.min(1, Math.log1p(count) / Math.log1p(SURROUND.full)),
    nearest,
    pull,
    hole,
    opening,
    act: actAt(momentOfStep(step)).id,
  };
  LAST.set(cycle.ripples, out);
  return out;
}

/** The pull's source as a code for a reading: 0 its own hole, 1 another hole, 2 a dwarf, 3 a spiral, 4 a giant. */
export const PULL_FROM: readonly PullFrom[] = ['own-hole', 'hole', 'dwarf', 'spiral', 'giant'];

/** Where it is, as a code for a reading: see below. */
export const placeCode = (s: Pick<Surroundings, 'gone' | 'byEdge' | 'place'>): number => (s.gone ? (s.byEdge ? 4 : 3) : PLACE_IDS.indexOf(s.place));

/**
 * The readings the place line is made from (`readout.ts` `placeLine`): `here-place` 0 VOID, 1 THREAD, 2 KNOT, 3 TAKEN by its hole, 4 TAKEN;
 * `here-count` the crowd's count; `near-galaxy-ly` the nearest galaxy in light-years; `pull` 0 to 1 and `pull-from`.
 */
export function surroundingsReadings(s: Surroundings, lyPerUnit: number): { id: string; label: string; value: number; most: number; quiet: true }[] {
  const out: { id: string; label: string; value: number; most: number; quiet: true }[] = [
    { id: 'here-place', label: 'PLACE', value: placeCode(s), most: placeCode(s) === 4 ? 4 : 3, quiet: true },
    { id: 'here-count', label: 'CROWD', value: s.count, most: Math.max(1, SURROUND.full), quiet: true },
  ];
  if (s.nearest.length > 0) out.push({ id: 'near-galaxy-ly', label: 'NEAREST GALAXY', value: s.nearest[0].distance * lyPerUnit, most: W * lyPerUnit, quiet: true });
  if (s.pull !== null) {
    out.push({ id: 'pull', label: 'PULL', value: s.pull.strength, most: 1, quiet: true });
    out.push({ id: 'pull-from', label: 'PULLED BY', value: PULL_FROM.indexOf(s.pull.from), most: PULL_FROM.length - 1, quiet: true });
  }
  return out;
}
