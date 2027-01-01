import { seeded } from '../starfieldplus/universe';
import { D, foldsOf, makeFields, newRails3, P3, pushAt, railAt, webAt3, type Fields, type Rails3 } from './block-fields';
import { darkDateAt, darkOrHole } from './block-dark';
import { WIDTH } from './cosmology';
import { ease, STILL_FROM, timeOfGrowth, universeTime } from './cycle';
import { BY_EDGE, BY_HOLE, shownAt } from './drawing-in';
import { burnAt, leftAt } from './fate';
import { KIND_IDS, KNOT_GROWTH, THREAD_GROWTH } from './places';
import { carriedAt, CYCLICAL_SEED, FALL, H, hash, IGNITE, LAG, LAST_SWALLOW, movesAt, nearsOf, patchRailsOf, TAU_REF, W, type Cycle, type HolePlaces, type Species } from './rails';
import { BAND, GOING, JOINED } from './rim-look';

/**
 * CYCLICAL OMEGA's block (`block.ts`), its galaxies: every one off the first cut, from its start to the black hole that takes it, by
 * `rails.ts` `makeCycle`'s rules with a depth in the distances. The map's own galaxies are never worked out here: they are where the
 * map has them, each at a small depth of its own (`standOf`).
 *
 * A CUT SHOWS THE GALAXIES WITHIN THEIR REACH OF IT. Each has a reach of its own, from its seed. The map's own all lie within theirs of
 * the cut at depth 0; no other galaxy ever comes within its own of it.
 *
 * Each has the map's own kind of life: it lights and burns by where it folds, and is taken by the hole that pulls it hardest or, in a cycle
 * that is drawn in, by the edge of the dark, whichever is first (`block-dark.ts`).
 *
 * In a cycle that gathers gently (`rails.ts` GENTLE) all of it goes by the map's own growths, `movesAt` and `carriedAt`. Nothing has to be stopped at a thread
 * here as the map's loose ones are (`landInto`): a galaxy folds three ways in a block, so most come to one by themselves (`Temp/gentle/block-bench.cjs`).
 */

/** The steps of the map's inks (`sim.ts` `inkOf`): how much light it has left by how hard it burns; and what counts as a full burn. */
export const INKS = { left: 32, burn: 8, full: 1 / 0.6 };
/** A galaxy's step on them; `cooler`: steps lost as the edge comes. */
export function inkStep(left: number, burn: number, cooler = 0): number {
  const k = Math.min(INKS.left - 1, Math.max(0, Math.round(left * (INKS.left - 1)) - Math.round(cooler)));
  return k * INKS.burn + Math.round(Math.min(1, Math.sqrt(burn * INKS.full)) * (INKS.burn - 1));
}

/** The galaxies off the first cut: columns, rows, layers; a layer's depth, and half the first cut's thickness. */
export const LAYOUT = { cols: 96, rows: 48, layers: 48 };
export const LAYER = D / 48;
export const HALF_CUT = 2 * LAYER;
/** A reach is half a cut, give or take this share of it; a galaxy fades over the outer `EDGE` of its reach. */
export const SOFT = 0.6;
export const EDGE = 0.35;
/** A hole off the first cut pulls at most this share of what would take one of the map's galaxies. */
const SPARE = 0.9;
/** A black hole stopped this much short of the first cut's face. */
const CLEAR = 0.012;

const near = (d: number, span: number): number => d - span * Math.round(d / span);
const wrapped = (v: number, span: number): number => v - span * Math.floor(v / span);

/** A number from 0 to 1 for galaxy `i`, by its seed; `k`: which of its numbers. */
const luckOf = (u: number, n: number, i: number, k: number): number => hash(u, n, i, k) / 4294967296;
/** How far from a cut a galaxy still shows, by its number `luck`. */
export const reachAt = (luck: number): number => HALF_CUT * (1 + SOFT * (luck - 0.5) * 2);

/** Where the map's own galaxy `i` stands: its depth, and its reach, which is farther. */
export function standOf(u: number, n: number, i: number): [number, number] {
  for (let k = 0; ; k += 2) {
    const depth = (luckOf(u, n, i, 70 + k) * 2 - 1) * HALF_CUT * (1 + SOFT);
    const reach = reachAt(luckOf(u, n, i, 71 + k));
    if (Math.abs(depth) < reach) return [depth, reach];
  }
}

/** A black hole of the block: where it starts, its push at full growth, how hard it pulls (`pull`), its mass; `known`: the map's own; `joins`: when the edge of the dark is at it (Infinity: never). */
export type BlockHole = { x: number; y: number; z: number; px: number; py: number; pz: number; pull: number; born: number; fall: number; mass0: number; known: boolean; joins: number };

export type BlockLife = {
  u: number;
  n: number;
  /** How many galaxies, their rails, which side of the first cut each started on, whether it is turned back at the cut's face, its reach. */
  count: number;
  rails: Rails3;
  side: Int8Array;
  turned: Uint8Array;
  reach: Float32Array;
  /** Each one's number, 0 to 1: a share of them is those under it. */
  luck: Float32Array;
  owner: Int16Array;
  swallow: Float32Array;
  ignite: Float32Array;
  /** How long each burns, what takes it (`BY_HOLE`, `BY_EDGE`), its kind (`KIND_IDS`), and its box of the lattice, which names it. */
  tau: Float32Array;
  by: Uint8Array;
  kind: Uint8Array;
  cell: Int32Array;
  holes: BlockHole[];
  /** Each hole's swallowing times, sorted, and the mass a galaxy adds. */
  takes: Float32Array[];
  unit: number;
  spacing: number;
  /** Holes whose pull was held back, holes stopped short of the cut, galaxies left out (their road crosses it). */
  held: number;
  stopped: number;
  leftOut: number;
};

/** Where each of the map's own ends: x, y, one after another. */
function endsOf(n: number, m: Species): Float64Array {
  const g = carriedAt(n, STILL_FROM - LAG);
  const out = new Float64Array(m.n * 2);
  for (let i = 0; i < m.n; i += 1) {
    const first = Math.min(g, m.d1[i]);
    const along = Math.max(0, Math.min(g, m.d2[i]) - m.d1[i]) * m.slide[i];
    out[i * 2] = m.qx[i] + first * m.px[i] + along * m.ex[i];
    out[i * 2 + 1] = m.qy[i] + first * m.py[i] + along * m.ey[i];
  }
  return out;
}

/** The whole block of a cycle (made at HIGH). */
export function makeLife(cycle: Cycle & HolePlaces, fields: Fields = makeFields(cycle)): BlockLife {
  const { u, n } = cycle;
  const { cols, rows, layers } = LAYOUT;
  const all = cols * rows * layers;
  const m = cycle.matter;

  // Where each starts: one to a box of the lattice, moved about in it.
  const rails = newRails3(all);
  const side = new Int8Array(all);
  const reach = new Float32Array(all);
  const places = seeded(hash(CYCLICAL_SEED, 62, u, n));
  for (let l = 0, i = 0; l < layers; l += 1) {
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1, i += 1) {
        const z = (l + 0.5 - layers / 2 + 0.9 * (places() - 0.5)) * LAYER;
        const x = ((c + 0.5 + 0.9 * (places() - 0.5)) / cols) * W;
        const y = ((r + 0.5 + 0.9 * (places() - 0.5)) / rows) * H;
        side[i] = z > 0 ? 1 : -1;
        reach[i] = reachAt(luckOf(u, n, i + m.n, 66));
        railAt(fields, rails, i, x, y, z);
      }
    }
  }

  // The holes: the map's own, then the others, each stopped short of the first cut and held back until it takes none of the map's galaxies
  // (asked of their patches, which are the same at every DETAIL).
  const holes: BlockHole[] = cycle.holes.map((hole, k) => ({ x: hole.qx, y: hole.qy, z: 0, px: cycle.hx[k * 2 + 1], py: cycle.hy[k * 2 + 1], pz: 0, pull: hole.mass0 + 0.5, born: hole.born, fall: hole.fall, mass0: hole.mass0, known: true, joins: cycle.joins[k] }));
  const known = holes.length;
  const patches = patchRailsOf(cycle);
  const { drawn } = patches;
  const ends = endsOf(n, patches);
  // (How much of its push a hole has gone by the end: all of it, or, where THE MAP GATHERS GENTLY, a share.)
  const whole = movesAt(n, STILL_FROM);
  let held = 0;
  let stopped = 0;
  for (const hole of fields.deep) {
    const push = pushAt(fields, hole.qx, hole.qy, hole.qz);
    const deep = near(hole.qz, D);
    const room = Math.abs(deep) - HALF_CUT - CLEAR;
    const way = Math.sign(deep);
    if (whole * push[2] * way < -room) {
      push[2] = (-way * room) / whole;
      stopped += 1;
    }
    const [ex, ey, ez] = [hole.qx + whole * push[0], hole.qy + whole * push[1], hole.qz + whole * push[2]];
    let pull = hole.mass0 + 0.5;
    for (let i = 0; i < patches.n; i += 1) {
      const own = holes[patches.owner[i]];
      const [x, y] = [ends[i * 2], ends[i * 2 + 1]];
      const theirs = near(own.x + whole * own.px - x, W) ** 2 + near(own.y + whole * own.py - y, H) ** 2 + 1e-5;
      const its = near(ex - x, W) ** 2 + near(ey - y, H) ** 2 + near(ez, D) ** 2 + 1e-5;
      pull = Math.min(pull, (SPARE * own.pull * its) / theirs);
    }
    if (pull < hole.mass0 + 0.5) held += 1;
    holes.push({ x: hole.qx, y: hole.qy, z: hole.qz, px: push[0], py: push[1], pz: push[2], pull, born: hole.born, fall: hole.fall, mass0: hole.mass0, known: false, joins: drawn === null ? Infinity : darkDateAt(drawn.coast, ex, ey, near(ez, D)) });
  }

  // Each galaxy's life: when it lights, which hole takes it and when, and whether its road ever comes into the first cut.
  const ignite = new Float32Array(all);
  const owner = new Int16Array(all);
  const swallow = new Float32Array(all);
  const turned = new Uint8Array(all);
  const luck = new Float32Array(all);
  const kept = new Int32Array(all);
  const tau = new Float32Array(all);
  const by = new Uint8Array(all);
  const kind = new Uint8Array(all);
  let count = 0;
  const fates = seeded(hash(CYCLICAL_SEED, 63, u, n));
  const last = carriedAt(n, STILL_FROM - LAG);
  const nears = nearsOf(n);
  const many = holes.length;
  const hx = Float64Array.from(holes, (hole) => wrapped(hole.x + whole * hole.px, W));
  const hy = Float64Array.from(holes, (hole) => wrapped(hole.y + whole * hole.py, H));
  const hz = Float64Array.from(holes, (hole) => wrapped(hole.z + whole * hole.pz, D));
  const pulls = Float64Array.from(holes, (hole) => hole.pull);
  for (let i = 0; i < all; i += 1) {
    if (Math.abs(rails.q[i * 3 + 2]) < reach[i]) continue;
    const [a, b] = foldsOf(rails, i);
    const r = fates();
    const first = timeOfGrowth(a) + LAG;
    const second = timeOfGrowth(b) + LAG;
    if (second <= STILL_FROM) ignite[i] = Math.max(IGNITE.from, second + 0.01) + IGNITE.knot * r;
    else if (first <= STILL_FROM) ignite[i] = Math.max(IGNITE.from, first + 0.02) + IGNITE.sheet * r;
    else ignite[i] = r < 0.3 ? Infinity : IGNITE.void + IGNITE.voidSpread * fates();
    const long = luckOf(u, n, i + m.n, 68);
    tau[i] = (second <= STILL_FROM ? 0.035 + 0.025 * long : first <= STILL_FROM ? 0.07 + 0.05 * long : 0.12 + 0.08 * long) / cycle.constants.burn;
    kind[i] = b <= KNOT_GROWTH ? 2 : a <= THREAD_GROWTH ? 1 : 0;
    webAt3(rails, i, last);
    const x = wrapped(P3[0], W);
    const y = wrapped(P3[1], H);
    const z = wrapped(P3[2], D);
    let best = 0;
    let most = -1;
    let away = 0;
    for (let k = 0; k < many; k += 1) {
      let dx = Math.abs(hx[k] - x);
      let dy = Math.abs(hy[k] - y);
      let dz = Math.abs(hz[k] - z);
      if (dx > W / 2) dx = W - dx;
      if (dy > H / 2) dy = H - dy;
      if (dz > D / 2) dz = D - dz;
      const d2 = dx * dx + dy * dy + dz * dz;
      const pull = pulls[k] / (d2 + 1e-5);
      if (pull > most) {
        most = pull;
        best = k;
        away = d2;
      }
    }
    owner[i] = best;
    const from = Math.max(0, holes[best].fall + FALL);
    const share = Math.min(1, 0.1 + 0.9 * Math.pow(Math.min(1, Math.sqrt(away) / fields.spacing), nears) * (0.75 + 0.25 * fates()));
    if (drawn === null) swallow[i] = from + (LAST_SWALLOW - from) * share;
    else [swallow[i], by[i]] = darkOrHole(drawn, holes[best].joins, x, y, near(z, D), Math.sqrt(away), from, share);
    // (Its road is straight between folds, so it is looked at where it folds.)
    luck[i] = luckOf(u, n, i + m.n, 67);
    const crosses = comesIn(rails, i, reach[i], carriedAt(n, Math.max(0, Math.min(STILL_FROM, swallow[i]) - LAG)));
    if (crosses && luckOf(u, n, i + m.n, 65) >= 0.5) continue;
    turned[i] = crosses ? 1 : 0;
    kept[count] = i;
    count += 1;
  }

  // The ones left out are dropped.
  for (let k = 0; k < count; k += 1) {
    const i = kept[k];
    if (i === k) continue;
    for (let j = 0; j < 3; j += 1) {
      rails.q[k * 3 + j] = rails.q[i * 3 + j];
      rails.folds[k * 3 + j] = rails.folds[i * 3 + j];
    }
    for (let j = 0; j < 9; j += 1) rails.steps[k * 9 + j] = rails.steps[i * 9 + j];
    side[k] = side[i];
    reach[k] = reach[i];
    turned[k] = turned[i];
    luck[k] = luck[i];
    ignite[k] = ignite[i];
    owner[k] = owner[i];
    swallow[k] = swallow[i];
    tau[k] = tau[i];
    by[k] = by[i];
    kind[k] = kind[i];
  }
  const lists: number[][] = holes.map(() => []);
  for (let k = 0; k < count; k += 1) if (by[k] === BY_HOLE) lists[owner[k]].push(swallow[k]);
  return {
    u,
    n,
    count,
    rails,
    side,
    turned,
    reach,
    luck,
    owner,
    swallow,
    ignite,
    tau,
    by,
    kind,
    cell: kept,
    holes,
    takes: lists.map((list) => Float32Array.from(list).sort()),
    unit: (2 * many) / (count + m.n),
    spacing: fields.spacing,
    held,
    stopped: known === many ? 0 : stopped,
    leftOut: all - count,
  };
}

/** Whether galaxy `i` comes within its reach of the first cut before growth `end`. */
function comesIn(rails: Rails3, i: number, reach: number, end: number): boolean {
  const stops = [0, rails.folds[i * 3], rails.folds[i * 3 + 1], rails.folds[i * 3 + 2]].filter((g) => g < end).sort((a, b) => a - b);
  let was: number | null = null;
  for (const g of [...stops, end]) {
    webAt3(rails, i, g);
    const z = P3[2];
    const off = near(z, D);
    if (Math.abs(off) < reach) return true;
    if (was !== null && Math.sign(off) !== Math.sign(near(was, D)) && Math.abs(z - was) < D / 2 && Math.abs(off) < D / 4) return true;
    was = z;
  }
  return false;
}

/** How much of a hole off the map is there at `t`: gone soon after the edge reaches it, and, reached at the very last, by POINT B with the map's own (`rim-look.ts` `leftAt`). */
export const holeLeft = (joins: number, t: number): number =>
  joins === Infinity ? 1 : Math.min(t < LAST_SWALLOW ? 1 : 1 - ease((t - LAST_SWALLOW) / (STILL_FROM - LAST_SWALLOW)), t < joins ? 1 : Math.max(0, 1 - (t - joins) / JOINED.fade));

/** What is in `P3` falling into a hole, `left` of its time to go: as on the map, winding in (`rails.ts` `fallInto`), and going to its hole's depth. */
export function fallTo(hole: BlockHole, g: number, left: number): void {
  const [hx, hy, hz] = [hole.x + g * hole.px, hole.y + g * hole.py, hole.z + g * hole.pz];
  const v = 1 - left / FALL;
  const k = 1 - v * v * (3 - 2 * v);
  const c = Math.cos(v * 2.5);
  const s = Math.sin(v * 2.5);
  const dx = near(P3[0] - hx, W);
  const dy = near(P3[1] - hy, H);
  P3[0] = hx + (dx * c - dy * s) * k;
  P3[1] = hy + (dx * s + dy * c) * k;
  P3[2] = hz + near(P3[2] - hz, D) * k;
}

/**
 * The block at a moment: every galaxy still to be seen (x, y, z, and its reach; z from -D/2 to D/2), its step on the map's inks, how much of its
 * light the coming edge leaves it (255 all), its kind, its box and its number in `BlockLife`; and the holes off the first cut (x, y, z, mass, how much of each is there).
 */
/** How far each thing goes until the next answer: added to its place bit by bit, so that it glides and never hops with all the others. */
export type Moves = { x: Float32Array; y: Float32Array; z: Float32Array };
export type BlockPlaces = { /** (An answer's own; none: they stand.) */ moves?: Moves; /** All of it side by side (`block-bins.ts`). */ pack?: Float32Array; /** How far from a cut each is still at full light. */ full?: Float32Array; /** The holes' as well, three numbers each. */ holeMoves?: Float32Array; count: number; x: Float32Array; y: Float32Array; z: Float32Array; reach: Float32Array; ink: Uint8Array; light: Uint8Array; kind: Uint8Array; cell: Int32Array; who: Int32Array; holes: Float32Array };
/** Numbers a hole has in `BlockPlaces.holes`. */
export const HOLE_STRIDE = 5;
/** The arrays of an answer, to be handed over whole. */
export const arraysOf = (all: object): ArrayBuffer[] => Object.values(all).filter((each) => ArrayBuffer.isView(each)).map((each) => (each as Uint8Array).buffer as ArrayBuffer);

/** At point `f` of the cycle; `share`: only the galaxies whose number is under it. `fallen` false: one falling into its hole is told where it falls from. */
export function placesAt(life: BlockLife, f: number, share = 1, fallen = true): BlockPlaces {
  const { rails, holes, owner, swallow, side, turned, luck, reach, by, tau, ignite, kind, cell } = life;
  const t = universeTime(f);
  const g = movesAt(life.n, t);
  const gm = carriedAt(life.n, Math.max(0, t - LAG));
  const x = new Float32Array(life.count);
  const y = new Float32Array(life.count);
  const z = new Float32Array(life.count);
  const far = new Float32Array(life.count);
  const inks = new Uint8Array(life.count);
  const lights = new Uint8Array(life.count);
  const kinds = new Uint8Array(life.count);
  const cells = new Int32Array(life.count);
  const who = new Int32Array(life.count);
  let count = 0;
  for (let i = 0; i < life.count; i += 1) {
    const left = swallow[i] - t;
    const edged = by[i] === BY_EDGE;
    // (What the edge takes is there a moment longer, as on the map: `rim-look.ts`.)
    if ((edged ? left <= -BAND.after : left <= 0) || luck[i] >= share) continue;
    let shown = 1;
    let light = 1;
    if (edged) {
      const lead = Math.min(BAND.lead * BAND.kind[KIND_IDS[kind[i]]], swallow[i] - WIDTH.turn);
      shown = shownAt(swallow[i], lead, t);
      light = (GOING.light + (1 - GOING.light) * shown) * shownAt(swallow[i] + BAND.after, BAND.after, t);
    }
    webAt3(rails, i, gm);
    let [px, py, pz] = P3;
    pz = near(pz, D);
    if (turned[i] === 1) {
      // Turned back at its own reach of the first cut.
      const way = side[i];
      const out = pz * way;
      if (out < reach[i] && Math.abs(rails.q[i * 3 + 2] - P3[2]) < D / 2) pz = (2 * reach[i] - out) * way;
    }
    if (left < FALL && !edged) {
      P3.set([px, py, pz]);
      fallTo(holes[owner[i]], g, left);
      if (!fallen && Math.abs(near(P3[2], D)) < reach[i]) continue;
      if (fallen) {
        [px, py] = P3;
        pz = near(P3[2], D);
      }
    }
    // Within its reach of the first cut on its way to a hole: dark already.
    if (Math.abs(pz) < reach[i]) continue;
    x[count] = px - Math.floor(px);
    y[count] = ((py % H) + H) % H;
    z[count] = pz;
    far[count] = reach[i];
    const since = t - ignite[i];
    inks[count] = since >= 0 ? inkStep(leftAt(since / tau[i]), (burnAt(since / tau[i]) * TAU_REF) / tau[i], GOING.cooler * (1 - shown)) : inkStep(1, 0, GOING.cooler * (1 - shown));
    lights[count] = Math.round(255 * light);
    kinds[count] = kind[i];
    cells[count] = cell[i];
    who[count] = i;
    count += 1;
  }
  const deep: number[] = [];
  holes.forEach((hole, k) => {
    const there = holeLeft(hole.joins, t);
    if (hole.known || t < hole.born || there === 0) return;
    const list = life.takes[k];
    let taken = 0;
    while (taken < list.length && list[taken] <= t) taken += 1;
    const hx = hole.x + g * hole.px;
    const hy = hole.y + g * hole.py;
    deep.push(hx - Math.floor(hx), ((hy % H) + H) % H, near(hole.z + g * hole.pz, D), hole.mass0 + taken * life.unit, there);
  });
  return { count, x: x.slice(0, count), y: y.slice(0, count), z: z.slice(0, count), reach: far.slice(0, count), ink: inks.slice(0, count), light: lights.slice(0, count), kind: kinds.slice(0, count), cell: cells.slice(0, count), who: who.slice(0, count), holes: Float32Array.from(deep) };
}
