import { D } from './block-fields';
import { HALF_CUT, standOf } from './block-life';
import { EDGE_MID, SLICE_HOLE, seatOn, VW, type Slice } from './block-slice';
import { BY_EDGE, BY_HOLE } from './drawing-in';
import { isHomePatch } from './galaxies';
import { forgetDwarfs } from './dwarfs';
import { keepLifts, liftsOf } from './lift';
import { highPatchOf, keepPlaces, placesOf } from './places';
import { universeTime } from './cycle';
import { carriedAt, CYCLICAL_SEED, FALL, H, hash, keepPatchRails, LAG, movesAt, newState, patchAt, patchRailsOf, stateAt, webPlaceAt, type Cycle, type HolePlaces, type RailState, type Species } from './rails';
import { forgetBand } from './rim-look';
import { keepCut, traitsOf } from './sim';

/**
 * CYCLICAL OMEGA's block (`block.ts`): A CUT MADE INTO A MAP. What lies on a turned cut (`block-slice.ts`) becomes a cycle of its own that the
 * map's drawing, its words, its clicks and the way into a galaxy read as they read any other, so a turned cut looks and answers as the
 * map does, and none of them knows of it.
 *
 * - THE MAP'S GALAXIES KEEP THEIR NUMBERS, their patches and so their names, their insides and their lives. Those off the cut are gone
 *   from it (by the edge's way: they stand where they are and are not drawn).
 * - The others take the numbers of those that are gone, each with a seed of its own from its box in the block (`Species.seeds`), its own
 *   life, kind and look. The home galaxy's numbers are given to nobody.
 * - Each galaxy's height over the map (`lift.ts`) is how far it truly stands off the cut.
 * - The holes are the map's, in their order, then the block's; one off the cut weighs nothing there, so it is not drawn.
 *
 * Everything on it goes on along its own way, as the map's do (`put`): filled again every few seconds while it is looked at whole (`fillCut`,
 * the same arrays), each is found where it has come to, and nothing hops. It is left alone once somebody has gone in.
 */
export type CutMap = { cycle: Cycle & HolePlaces; rails: RailState; of: Cycle & HolePlaces; slice: Slice; /** Which box each number holds (-1: the map's own, or none). */ cells: Int32Array; slots: Map<number, number>; free: number[] };

/** (A road that is over at once: a thing is where its push puts it, whatever the time.) */
const AT_ONCE = 1e-6;
/** How a galaxy that is not on the cut is told: taken long ago, where it stood. */
const NOT_HERE = -1;

const still = (m: Species, n = m.n): Species => ({ n, cols: m.cols, rows: m.rows, qx: new Float32Array(n), qy: new Float32Array(n), px: new Float32Array(n), py: new Float32Array(n), d1: new Float32Array(n).fill(AT_ONCE), d2: new Float32Array(n).fill(AT_ONCE), ex: new Float32Array(n), ey: new Float32Array(n), slide: new Float32Array(n) });
/** Thing `i` at (x, y) when the growth is `g`, and from there on at so much a growth (`goX`, `goY`), until `until`. */
function put(m: Species, i: number, x: number, y: number, goX = 0, goY = 0, g = 0, until = Infinity): void {
  const goes = (goX !== 0 || goY !== 0) && g > AT_ONCE;
  const back = goes ? g - AT_ONCE : 0;
  m.px[i] = (x - goX * back - m.qx[i]) / AT_ONCE;
  m.py[i] = (y - goY * back - m.qy[i]) / AT_ONCE;
  m.ex[i] = goes ? goX : 0;
  m.ey[i] = goes ? goY : 0;
  m.d2[i] = goes ? until : AT_ONCE;
  m.slide[i] = goes ? 1 : 0;
}

/** A galaxy's seed off the first cut, by its box: the same from every cut. */
export const cellSeed = (u: number, n: number, cell: number): number => hash(CYCLICAL_SEED, 12, u, n, cell, 0xb10c) || 1;
/** How it looks on the map (`sim.ts` `traitsOf`): its kind, whether it has a heart, its lean, its size. */
const cellTrait = (kind: number, cell: number): number => kind | ((kind > 0 ? 1 : 0) << 2) | ((hash(CYCLICAL_SEED, 32, cell, 0xb10c) & 31) << 3) | ((hash(CYCLICAL_SEED, 33, cell, 0xb10c) & 7) << 8);

/** A cut made from its slice. (There is room for as much dust as the cut would hold with none taken yet, so its threads fade as the map's do.) */
export function makeCut(first: { cycle: Cycle & HolePlaces; rails: RailState }, slice: Slice): CutMap {
  const { cycle: map, rails } = first;
  const m = map.matter;
  let left = 0;
  for (const gone of rails.gooIn) if (gone !== 1) left += 1;
  const room = Math.ceil((slice.dust.count * 1.15) / Math.max(0.05, left / Math.max(1, map.goo.n)));
  const holes = map.holes.map((hole) => ({ ...hole }));
  const { at, count } = slice.holes;
  for (let k = 0; k < count; k += 1) {
    const j = k * SLICE_HOLE;
    holes.push({ id: hash(CYCLICAL_SEED, 65, map.u, map.n, k), qx: at[j], qy: H / 2 + at[j + 1], mass0: at[j + 3], born: at[j + 4], fall: at[j + 5], age: 0, inherited: false });
  }
  const own = patchRailsOf(map);
  const places = placesOf(map);
  const ripples = map.ripples.slice();
  const matter = still(m);
  matter.qx.set(m.qx);
  matter.qy.set(m.qy);
  matter.seeds = new Float64Array(m.n);
  const cycle: Cycle & HolePlaces = {
    ...map,
    ripples,
    matter,
    goo: { ...still(map.goo, room), cols: room, rows: 1 },
    holes,
    ignite: map.ignite.slice(),
    tau: map.tau.slice(),
    owner: map.owner.slice(),
    swallow: map.swallow.slice(),
    by: map.by.slice(),
    gooOwner: new Int16Array(room),
    gooSwallow: new Float32Array(room).fill(NOT_HERE),
    gooBy: new Uint8Array(room).fill(BY_EDGE),
    joins: new Float32Array(holes.length),
    takes: holes.map((_, k) => map.takes[k] ?? new Float32Array(0)),
    feeds: holes.map((_, k) => map.feeds[k] ?? new Float32Array(0)),
    hx: new Float32Array(holes.length * 2),
    hy: new Float32Array(holes.length * 2),
  };
  const lives = {
    ...own,
    ...still(own),
    qx: own.qx,
    qy: own.qy,
    ignite: own.ignite.slice(),
    tau: own.tau.slice(),
    owner: own.owner.slice(),
    swallow: new Float32Array(own.n).fill(NOT_HERE),
    by: new Uint8Array(own.n).fill(BY_EDGE),
    drawn: own.drawn === null ? null : { ...own.drawn, coast: { ...own.drawn.coast, x: new Float32Array(holes.length), y: new Float32Array(holes.length) }, joins: cycle.joins, date: own.drawn.date, by: own.drawn.by },
  };
  keepPatchRails(ripples, lives);
  keepPlaces(ripples, { ...places, place: places.place.slice(), kind: places.kind.slice(), seat: places.seat.slice(), seatPatch: Int32Array.from(holes, (hole, k) => places.seatPatch[k] ?? patchAt(hole.qx, hole.qy)) });
  keepCut(cycle, traitsOf(map).slice());
  keepLifts(cycle, { web: new Float32Array(m.n), lift: new Float32Array(m.n), holes: new Float32Array(holes.length) });
  // Whose numbers a newcomer may have: any of the map's that are not on the cut, but HOME's; the farthest off it first (they come back last).
  const [c, s] = [Math.cos(slice.turn.a), Math.sin(slice.turn.a)];
  const off = new Float32Array(m.n);
  const free: number[] = [];
  for (let i = 0; i < m.n; i += 1) {
    if (isHomePatch(...highPatchOf(m.qx[i], m.qy[i]))) continue;
    const here = ownOn(first, i, c, s, slice.turn);
    off[i] = Math.abs(VW[1]);
    if (!here) free.push(i);
  }
  free.sort((a, b) => off[b] - off[a] || a - b);
  const cut: CutMap = { cycle, rails: newState(cycle), of: map, slice, cells: new Int32Array(m.n).fill(-1), slots: new Map(), free };
  fillCut(cut, first, slice);
  return cut;
}

/** Whether galaxy `i` of the map's own is on a cut, and where (`VW`): at its own small depth, or its hole's as it falls into it. */
function ownOn({ cycle, rails }: { cycle: Cycle; rails: RailState }, i: number, c: number, s: number, turn: Slice['turn']): boolean {
  const [depth, reach] = standOf(cycle.u, cycle.n, i);
  const falls = cycle.by[i] === BY_HOLE ? Math.min(1, Math.max(0, (cycle.swallow[i] - rails.t) / FALL)) : 1;
  seatOn(c, s, turn, rails.matterY[i], depth * falls);
  return Math.abs(VW[1]) < Math.max(Math.abs(depth) + 1e-6, reach * EDGE_MID);
}

/** A cut filled as its slice has it now: the same cycle, each thing in the place it had. */
export function fillCut(cut: CutMap, first: { cycle: Cycle & HolePlaces; rails: RailState }, slice: Slice): void {
  const { cycle, cells, slots, free } = cut;
  const { cycle: map, rails } = first;
  cut.slice = slice;
  const { turn, galaxies, dust } = slice;
  const [c, s] = [Math.cos(turn.a), Math.sin(turn.a)];
  const { matter, holes } = cycle;
  const seeds = matter.seeds as Float64Array;
  const lives = patchRailsOf(cycle);
  const own = patchRailsOf(map);
  const places = placesOf(cycle);
  const wasPlaces = placesOf(map);
  const traits = traitsOf(cycle);
  const wasTraits = traitsOf(map);
  const { lift, web, holes: holeLift } = liftsOf(cycle);
  const mid = H / 2;
  // (How far the growth is that each kind runs on: now, and when the slice was cut.)
  const [tNow, tThen] = [rails.t, universeTime(slice.f)];
  const grown = carriedAt(map.n, Math.max(0, tNow - LAG));
  const grownThen = carriedAt(map.n, Math.max(0, tThen - LAG));
  const grainsThen = carriedAt(map.n, tThen);
  const holesNow = movesAt(map.n, tNow);
  const holesThen = movesAt(map.n, tThen);

  // The newcomers' numbers: the same as before for those that were here.
  const now = new Set<number>();
  for (let j = 0; j < galaxies.count; j += 1) now.add(galaxies.cell[j]);
  for (const [cell, i] of slots) if (!now.has(cell)) {
    slots.delete(cell);
    cells[i] = -1;
    free.push(i);
  }

  // The map's own on the cut, where they are; the rest not here.
  for (let i = 0; i < matter.n; i += 1) {
    if (cells[i] >= 0) continue;
    const patch = patchAt(matter.qx[i], matter.qy[i]);
    let [x, y] = [rails.matterX[i], rails.matterY[i]];
    // (Its own way on the map: to its thread, or along it, or at rest there.)
    const own1 = map.matter;
    const leg = grown < own1.d1[i] ? 1 : grown < own1.d2[i] ? 2 : 0;
    let [goX, goY, until] = leg === 1 ? [own1.px[i], own1.py[i], own1.d1[i]] : leg === 2 ? [own1.ex[i] * own1.slide[i], own1.ey[i] * own1.slide[i], own1.d2[i]] : [0, 0, 0];
    if (map.by[i] === BY_HOLE && map.swallow[i] > rails.t && map.swallow[i] - rails.t < FALL) {
      // (Falling into its hole: from where it falls. These rails take it on.)
      ({ x, y } = webPlaceAt(map, matter.qx[i], matter.qy[i], Math.max(0, rails.t - LAG)));
      goX = goY = until = 0;
    }
    const here = ownOn({ cycle: map, rails }, i, c, s, turn);
    const high = VW[1];
    seatOn(c, s, turn, y, standOf(map.u, map.n, i)[0]);
    const v = Number.isFinite(VW[1]) ? VW[0] : 0;
    seeds[i] = 0;
    traits[i] = wasTraits[i];
    lift[i] = web[i] = Number.isFinite(high) ? -high : 0;
    places.kind[patch] = wasPlaces.kind[patch];
    places.place[patch] = wasPlaces.place[patch];
    places.seat[patch] = wasPlaces.seat[patch];
    for (const [to, from, k] of [[cycle, map, i], [lives, own, patch]] as const) {
      to.ignite[k] = from.ignite[k];
      to.tau[k] = from.tau[k];
      to.owner[k] = from.owner[k];
      to.swallow[k] = here ? from.swallow[k] : NOT_HERE;
      to.by[k] = here ? from.by[k] : BY_EDGE;
    }
    put(matter, i, x, mid + v, goX, goY * c, grown, until);
    put(lives, patch, x, mid + v, goX, goY * c, grown, until);
  }

  // The newcomers.
  for (let j = 0; j < galaxies.count; j += 1) {
    const cell = galaxies.cell[j];
    let i = slots.get(cell);
    if (i === undefined) {
      i = free.shift();
      if (i === undefined) break;
      slots.set(cell, i);
      cells[i] = cell;
    }
    const patch = patchAt(matter.qx[i], matter.qy[i]);
    const kind = galaxies.kind[j];
    seeds[i] = cellSeed(map.u, map.n, cell);
    traits[i] = cellTrait(kind, cell);
    lift[i] = web[i] = -galaxies.w[j];
    places.kind[patch] = places.place[patch] = kind;
    places.seat[patch] = -1;
    for (const [to, k] of [[cycle, i], [lives, patch]] as const) {
      to.ignite[k] = galaxies.ignite[j];
      to.tau[k] = galaxies.tau[j];
      to.owner[k] = galaxies.owner[j];
      to.swallow[k] = galaxies.swallow[j];
      to.by[k] = galaxies.by[j];
    }
    put(matter, i, galaxies.x[j], mid + galaxies.v[j], galaxies.goX[j], galaxies.goV[j], grownThen);
    put(lives, patch, galaxies.x[j], mid + galaxies.v[j], galaxies.goX[j], galaxies.goV[j], grownThen);
  }

  // The dust: as much as there is room for.
  const { goo } = cycle;
  const grains = Math.min(goo.n, dust.count);
  for (let i = 0; i < goo.n; i += 1) {
    const here = i < grains;
    if (here) put(goo, i, dust.x[i], mid + dust.v[i], dust.goX[i], dust.goV[i], grainsThen);
    cycle.gooOwner[i] = here ? dust.owner[i] : 0;
    cycle.gooSwallow[i] = here ? dust.swallow[i] : NOT_HERE;
    cycle.gooBy[i] = here ? dust.by[i] : BY_EDGE;
  }

  // The holes: one off the cut has no weight there.
  const known = map.holes.length;
  const list = slice.holes;
  holes.forEach((hole, k) => {
    let on = false;
    const j = (k - known) * SLICE_HOLE;
    if (k < known) {
      seatOn(c, s, turn, rails.holeY[k], 0);
      on = Math.abs(VW[1]) < HALF_CUT;
      cycle.hx[k * 2 + 1] = map.hx[k * 2 + 1];
      cycle.hy[k * 2 + 1] = map.hy[k * 2 + 1] * c;
      cycle.hx[k * 2] = rails.holeX[k] - holesNow * cycle.hx[k * 2 + 1];
      cycle.joins[k] = map.joins[k];
      hole.mass0 = on ? map.holes[k].mass0 : 0;
      cycle.takes[k] = on ? map.takes[k] : NONE;
      cycle.feeds[k] = on ? map.feeds[k] : NONE;
    } else {
      VW.set([list.at[j + 1], list.at[j + 2]]);
      on = Math.abs(VW[1]) < HALF_CUT;
      cycle.hx[k * 2 + 1] = list.at[j + 7];
      cycle.hy[k * 2 + 1] = list.at[j + 8];
      cycle.hx[k * 2] = list.at[j] - holesThen * list.at[j + 7];
      cycle.joins[k] = list.at[j + 6];
      hole.mass0 = on ? list.at[j + 3] : 0;
      cycle.takes[k] = cycle.feeds[k] = on ? list.takes.subarray(list.from[k - known], list.from[k - known + 1]) : NONE;
    }
    // (One that is on no copy of the cut at all stands at its middle, unseen.)
    if (!Number.isFinite(VW[1])) cycle.hy[k * 2 + 1] = 0;
    cycle.hy[k * 2] = mid + (Number.isFinite(VW[1]) ? VW[0] : 0) - (k < known ? holesNow : holesThen) * cycle.hy[k * 2 + 1];
    holeLift[k] = Number.isFinite(VW[1]) ? -Math.max(-D / 2, Math.min(D / 2, VW[1])) : 0;
    if (lives.drawn !== null) {
      lives.drawn.coast.x[k] = cycle.hx[k * 2] + holesNow * cycle.hx[k * 2 + 1];
      lives.drawn.coast.y[k] = cycle.hy[k * 2] + holesNow * cycle.hy[k * 2 + 1];
    }
  });
  forgetBand(cycle);
  forgetDwarfs(cycle);
  stateAt(cycle, rails.f, cut.rails);
}
const NONE = new Float32Array(0);

/** The universe's own meters on a cut: they belong to all of it, not to the cut. */
export function metersOf(cut: CutMap, first: { rails: RailState }): void {
  const { entropy, potentialLeft, frictionNow } = first.rails;
  Object.assign(cut.rails, { entropy, potentialLeft, frictionNow });
}
