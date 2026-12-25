/**
 * LAND GROWN BY RAIN, IN PIECES (`docs/lanes/land-by-rain/DESIGN.md`): WORLD once, coarse, all of it; then REGION and COUNTRY pieces where one
 * looks, each begun from its parent's land, given the water that its parent says runs in over its rim, sharpened by a few rounds of the same rain, and blended
 * with its neighbours over a narrow band. A piece reads its parents, its place and the world, and nothing else: the same whoever asks, in whatever order.
 *
 * Everything is a row of short steps (a generator), so a helper can bake a tile between two of them, or leave a piece unfinished: nothing of it is
 * anywhere but in its own work until its last step.
 */
import { facePoint } from '../tiles';
import type { World } from '../planet';
import { DX, DY, calm, clamp, read, smooth } from './grid';
import { BAND, CORE, EDGE, FINEST, GROWS as N, KEEPS, NET, PAD, SIZE, WHO, cellAt, netAt, onNet, pieceAt, whereIs, whoAt } from './ball';
import { GROWN as BEDS } from './bedded';
import { bankIn, bedsIn, heldIn } from './beds';
import { GROWN as BONES, bonesIn, sunkOf } from './bones';
import { cutIn } from './canyon';
import { coarseOf, type Coarse } from './coarse';
import type { Deep } from './deep';
import { mouthsIn } from './deltas-make';
import { makeRim, openDoors } from './doors';
import { LAKE, lakeAt, lakesIn, type Lakes } from './lakes';
import { GROWN, iceOn, isIced, worldIce } from './ice';
import { linesOf, makeLines, REACH, type Lines } from './lines';
import { RAIN, SILT, easeOver, fillUp, heldTo, openValleys, rainOn } from './rain';
import { EACH, FALLEN, IS, fallAt, floorShare } from './seas';
import { ON_FLOOR, SKY, STRONG, DRY, ownHeight, rangeOf, roughAt, skyAt } from './rough';
import { bareAt, rocksOf, shownIn, type Rocks } from './strata';
import { downhill, likesRound, makeWay, share, wayOver, wayRound, type Way } from './way';

/** Which worlds have grown land: the green and the dry ones, and a sea's islands. The others (eye, volcanic, metal, airless; and ice worlds while `GROWN.ice` is off) keep today's. */
const KINDS: ReadonlySet<World['kind']> = new Set(['temperate', 'ocean', 'desert']);
export const isGrown = (w: World): boolean => (KINDS.has(w.kind) || (w.kind === 'ice' && GROWN.ice)) && w.hasSea;

/** How often the rain is solved for at each fineness, and how many of its rounds one solve is worth. */
const SOLVES = [8, 2, 2];
const WORTH = [6, 9, 9];
/** The samples the laws' numbers were found at (radians). */
const FINE = 2.35e-4;
/** What a round lifts the rock by where the world's own land is of middling height; and how much of it is left to the finer pieces. */
const LIFT = 0.0125;
/** Rain solved to its end leaves a world lower than it was, some to less than half: so its land is made taller again, all by one number (no water runs another way for that), till it stands on the whole at two thirds of its own height. */
const STANDS = 0.66;
const TALLEST = 2.4;
const LIFT_ON = 0.18;
/** Land higher than this is asked for crests narrower than a cell: at four places in it, seen so finely (radians). */
const CRESTS_FROM = 0.05;
const CREST_FINE = 0.006;
/** For water it counts so many times. */
const ROUND_IT = 2;
/** In a range: from so much water (cells of full rain) a river of the whole world's land begins to lie in a valley of its own, and with so much it lies as deep as the rain has cut it. */
const GORGE_FROM = 2;
const GORGE_FULL = 18;
/** A shore is hard by where the parent's land has both sea and land within so many of our samples: about one of its own. (A steep coast, where no height is near the sea's.) */
const HARD_BY = 5;
/** The least rain anywhere: a desert has its rivers too. */
const DEW = 0.08;
/** THE SEAS THAT SHRINK: on the floor of a sea that fell no rock rises, rain only cuts: it stands no higher than the world's own by more than this, and beside it, where that floor gives way to the old shore, by so much more. */
const FLOOR_OVER = 0.0006;
const SHORE_OVER = 0.2;
/** Ground that ice lies on so thick, or has let down so far (heights), shows none of its beds. */
const ICE_TOUCHES = 0.012;
/** A lake's shore stands over it by this at the least. */
const SHORE = 0.0015;

/** The whole world's land, coarse. `area` is how much water comes through a cell, in radians of ground squared times rain: it means the same at every fineness. */
export type WorldLand = { h: Float32Array; own: Float32Array; /** Its own height with the crests too narrow for a cell (half of what they stand over it): what is a range goes by this, and no river runs through them. */ crest: Float32Array; up: Float32Array; lift: Float32Array; heat: Float32Array; wet: Float32Array; area: Float32Array; /** How much rain falls on all the land a cell's water comes from, in the middle (0 to 1): what the river there is fed by. */ fed: Float32Array; rec: Int32Array; at: Float32Array; /** THE SEAS THAT SHRINK: its lakes (null: none, or the switch is off). */ lakes: Lakes | null; /** DELTAS: its mouths, the strongest first (deltas-make.ts; null: none, or the switch is off). */ mouths: Float64Array | null } & Partial<Rocks> & Partial<WorldIce>;
/** ICE (`ice.ts`), where that law speaks: how thick it lies, what each place wins or loses in a year, the ice that runs there and that ran in the colder time, the world's own sky. */
export type WorldIce = { ice: Float32Array; bal: Float32Array; iceQ: Float32Array; iceWas: Float32Array; sky: Float32Array; /** On a frozen world: its tongues (`flow.ts`), how far each cell is from its sheet's edge, and the land at large under it. */ flow?: Float32Array; deep?: Float32Array; base?: Float32Array; /** What each place wins or loses by the land at large, before its sheets' lobes. */ large?: Float32Array };
/** Warmth and rain change slowly: every eighth sample is asked. */
export const EVERY = 8;
export const SKIES = KEEPS / EVERY + 1;
/** One piece, KEEPS samples a side. `up` how high over its water (UPS to a height), `rec` which of the eight ways its water goes (8: out), `line` and `great` how far inside a river (LINES to a sample), `broad` how wide it is there; `heat`, `wet` SKIES a side. */
export type Piece = { name: number; h: Float32Array; area: Float32Array; up: Uint16Array; rec: Uint8Array; line: Int8Array; great: Int8Array; broad: Uint8Array; heat: Float32Array; wet: Float32Array; doors: number; /** CANYONS IN BEDS: how far each sample is cut under `h` (`canyon.ts`; none: nowhere). No rain and no finer piece reads it. */ cut?: Float32Array; /** ...and how much of its beds it shows (`strata.ts`; COUNTRY only). */ shown?: Float32Array; /** THE LAND'S BONES (`bones.ts` bonesIn; metres): its heights with them, as all finer land and the door read it; its rivers' own heights; how deep they lie (decimetres). */ bone?: Float32Array; boneLine?: Float32Array; boneDeep?: Uint16Array; /** ...how deep each sample's water would cut, in metres (`sunkOf` in `bones.ts`; none: the switch is off). Nothing but the ladder reads it. */ sunk?: Float32Array } & Partial<PieceIce>;
/** ICE: the ground as it is seen, ice and all (`h` is the ground before it); how thick it lies; what a place wins or loses; a lake's height on it and on its rim (0: none near). REGION has besides, for its children: how far ice has let it down, how deep its lakes are (and less than 0 how high their shores), and what runs and ran. */
export type PieceIce = { pool: Float32Array; top: Float32Array; ice: Float32Array; bal: Float32Array; level: Float32Array; drop: Float32Array; iceQ: Float32Array; iceWas: Float32Array };
export const UPS = 16384;
export const LINES = 8;
/** Half a river's width is kept in so many steps to a sample (`broad`). */
export const BROADS = 32;
export const PIECE_BYTES = KEEPS * KEEPS * (4 + 4 + 2 + 1 + 1 + 1 + 1) + SKIES * SKIES * 8;
/** What ICE adds to one, REGION and COUNTRY alike at the most. */
export const ICE_BYTES = KEEPS * KEEPS * 4 * 4;
export const bytesOf = (land: Land): number => PIECE_BYTES + (land.world?.tilt === undefined ? 0 : KEEPS * KEEPS * 8) + (land.world?.sky === undefined ? 0 : ICE_BYTES) + (BONES.bones ? KEEPS * KEEPS * 14 : 0);

/** A world's land as far as it is grown. */
export type Land = { w: World; /** THE LAND'S RECORD: how much of a place (a unit way) is wood by the level above METRE, 0 to 1, over 1: as much needle wood (1 is taken off). None: METRE's trees come up by themselves. */ wood?: (x: number, y: number, z: number) => number; world: WorldLand | null; kept: Map<number, Piece>; /** WORLD LADDER: the land under COUNTRY (`deep.ts`; none: its switch is off, or nothing of it is grown). */ deep?: Map<number, Deep>; /** Work arrays not in use. */ spare: Work[] };
export const makeLand = (w: World): Land => ({ w, world: null, kept: new Map(), spare: [] });

/* ------------------------------------------------------------------ the whole world */

/** The net itself, the same for every world. */
type Net = { at: Float32Array; next: Int32Array; far: Float32Array; size: Float32Array };
let net: Net | null = null;
function netOf(): Net {
  if (net !== null) return net;
  const cells = 6 * NET * NET;
  const at = new Float32Array(cells * 3);
  const next = new Int32Array(cells * 8);
  const far = new Float32Array(cells * 8);
  const size = new Float32Array(cells);
  const P = new Float64Array(3);
  const place = (f: number, i: number, j: number): void => facePoint(f, ((i + 0.5) / NET) * 2 - 1, ((j + 0.5) / NET) * 2 - 1, P);
  for (let c = 0; c < cells; c += 1) {
    const i = c % NET;
    const j = Math.floor(c / NET) % NET;
    place(Math.floor(c / (NET * NET)), i, j);
    at.set(P, c * 3);
    const a = ((i + 0.5) / NET) * 2 - 1;
    const b = ((j + 0.5) / NET) * 2 - 1;
    const m = 1 + a * a + b * b;
    size[c] = 1 / (m * Math.sqrt(m));
  }
  for (let c = 0; c < cells; c += 1) {
    for (let d = 0; d < 8; d += 1) {
      place(Math.floor(c / (NET * NET)), (c % NET) + DX[d], (Math.floor(c / NET) % NET) + DY[d]);
      const k = cellAt(P[0], P[1], P[2]);
      const [x, y, z] = [at[c * 3] - at[k * 3], at[c * 3 + 1] - at[k * 3 + 1], at[c * 3 + 2] - at[k * 3 + 2]];
      next[c * 8 + d] = k === c ? -1 : k;
      far[c * 8 + d] = k === c ? 1 : Math.sqrt(x * x + y * y + z * z) / SIZE[0];
    }
  }
  net = { at, next, far, size };
  return net;
}

/** The WORLD step: about a second in a helper, once a world. */
export function* worldSteps(w: World): Generator<undefined, WorldLand> {
  const cells = 6 * NET * NET;
  const { at, next, far, size } = netOf();
  yield;
  const own = new Float32Array(cells);
  const crest = new Float32Array(cells);
  const over = new Float32Array(cells);
  const P = new Float64Array(3);
  const heat = new Float32Array(cells);
  const wet = new Float32Array(cells);
  const rain = new Float32Array(cells);
  const lift = new Float32Array(cells);
  const h = new Float32Array(cells);
  const floor = new Float32Array(cells);
  // (Where the last of each sunken sea lies: its lowest place on the net.)
  const lowest = new Int32Array(w.seas === undefined ? 0 : w.seas.each.length / EACH).fill(-1);
  for (let c = 0; c < cells; c += 1) {
    const [x, y, z] = [at[c * 3], at[c * 3 + 1], at[c * 3 + 2]];
    own[c] = ownHeight(w, x, y, z, SIZE[0]);
    crest[c] = own[c];
    floor[c] = floorShare(w);
    const sea = floor[c] > 0.5 ? FALLEN[10] : -1;
    if (sea >= 0 && (lowest[sea] < 0 || own[c] < own[lowest[sea]])) lowest[sea] = c;
    if (own[c] > CRESTS_FROM) {
      let top = own[c];
      for (let k = 0; k < 4; k += 1) {
        facePoint(Math.floor(c / (NET * NET)), (((c % NET) + 0.25 + 0.5 * (k & 1)) / NET) * 2 - 1, (((Math.floor(c / NET) % NET) + 0.25 + 0.5 * (k >> 1)) / NET) * 2 - 1, P);
        top = Math.max(top, ownHeight(w, P[0], P[1], P[2], CREST_FINE));
      }
      crest[c] += (top - own[c]) / 2;
    }
    skyAt(w, x, y, z);
    heat[c] = SKY[0];
    wet[c] = SKY[1];
    rain[c] = size[c] * (DEW + wet[c]);
    lift[c] = LIFT * clamp(own[c] / 0.36, 0.12, 2) * (1 - floor[c]);
    h[c] = own[c];
    if ((c & 511) === 511) yield;
  }
  // (Water that is less than a cell wide, or a pan with none left, is still where all that comes down to it ends.)
  for (let n = 0; n < lowest.length; n += 1) if (lowest[n] >= 0 && w.seas !== undefined && w.seas.each[n * EACH + IS.FELL] > 0 && own[lowest[n]] > 0) own[lowest[n]] = crest[lowest[n]] = h[lowest[n]] = 0;
  const way = makeWay(0, cells);
  for (let c = 0; c < cells; c += 1) way.id[c] = Math.imul(c + 1, 73856093);
  likesRound(way, next);
  yield;
  // (Which hollows are lakes is told by the world's own land, before the rain: they hold through it.)
  const found = lakesIn(w, h, heat, wet, size, next, far, rain, way);
  const held = found === null ? null : found.held;
  if (held !== null) for (let c = 0; c < cells; c += 1) if (held.level[c] > 0) h[c] = held.level[c];
  yield;
  const dx = SIZE[0] / FINE;
  const old = new Float32Array(cells);
  const { filled, rec, order, area } = way;
  // (Water goes round a crest that its cell is too wide to show, from the first round on: a bed once cut there would stay.)
  const round = (): void => {
    for (let c = 0; c < cells; c += 1) over[c] = h[c] > 0 && (held === null || held.level[c] === 0) ? h[c] + ROUND_IT * (crest[c] - own[c]) : h[c];
    wayRound(way, over, next, far, rain);
  };
  for (let r = 0; r < SOLVES[0]; r += 1) {
    round();
    yield;
    for (let k = 0; k < way.count; k += 1) {
      const c = order[k];
      const j = rec[c];
      if (j < 0 || (held !== null && held.level[c] > 0)) continue;
      const cut = (WORTH[0] * RAIN.cut * Math.sqrt(Math.max(0, area[c] * dx * dx - RAIN.least))) / dx;
      h[c] = (Math.max(h[c], Math.min(filled[c] - over[c] + h[c], h[c] + SILT)) + WORTH[0] * lift[c] + cut * Math.max(0, h[j])) / (1 + cut);
    }
    old.set(h);
    for (let c = 0; c < cells; c += 1) {
      if (h[c] <= 0 || (held !== null && held.level[c] > 0)) continue;
      let sum = 0;
      let n = 0;
      for (let d = 0; d < 8; d += 2) {
        const k = next[c * 8 + d];
        if (k < 0) continue;
        sum += Math.max(0, old[k]);
        n += 1;
      }
      h[c] += 0.12 * (sum / n - old[c]);
    }
    yield;
  }
  let was = 0;
  let is = 0;
  for (let c = 0; c < cells; c += 1) {
    if (own[c] <= 0) continue;
    was += own[c] * size[c];
    is += h[c] * size[c];
  }
  const tall = clamp((STANDS * was) / Math.max(1e-9, is), 1, TALLEST);
  for (let c = 0; c < cells; c += 1) {
    if (h[c] <= 0) continue;
    h[c] *= 1 + (tall - 1) * (1 - floor[c]);
    if (floor[c] > 0) h[c] = Math.min(h[c], own[c] + FLOOR_OVER + SHORE_OVER * (1 - floor[c]));
    // (A range keeps the world's own height; what the rain has cut stays cut where water comes together.)
    const range = Math.max(rangeOf(crest[c]), held === null ? 0 : held.keeps[c]);
    if (range <= 0) continue;
    const bed = smooth(GORGE_FROM, GORGE_FULL, area[c]) * (held === null ? 1 : 1 - held.keeps[c]);
    h[c] += range * (own[c] + bed * (Math.min(own[c], h[c]) - own[c]) - h[c]);
  }
  if (held !== null) for (let c = 0; c < cells; c += 1) if (held.level[c] > 0) h[c] = over[c] = held.level[c];
  round();
  downhill(way, h);
  // How far a place stands over its water: what the finer pieces take at their rims.
  const up = new Float32Array(cells);
  const to = new Float32Array(cells);
  for (let k = 0; k < way.count; k += 1) {
    const c = order[k];
    to[c] = rec[c] < 0 || area[c] > 5 ? Math.max(0, h[c]) : to[rec[c]];
    up[c] = Math.max(0, h[c] - to[c]);
  }
  // (`order` has the lowest first: so from its end every cell has all its land before it hands it on.)
  const all = to.fill(0);
  for (let k = way.count - 1; k >= 0; k -= 1) {
    const c = order[k];
    all[c] += size[c];
    if (rec[c] >= 0) all[rec[c]] += all[c];
  }
  const fed = Float32Array.from(area, (v, c) => (all[c] > 0 ? Math.max(0, v / all[c] - DEW) : 0));
  const s2 = SIZE[0] * SIZE[0];
  const water = Float32Array.from(area, (v) => v * s2);
  let mouths: Float64Array | null = null;
  if (w.deltas !== undefined) {
    yield;
    mouths = mouthsIn(own, h, water, rec, wet, heat, at, size, next, order, way.count, held === null ? null : held.level);
  }
  const land: WorldLand = { h, own, crest, up, lift, heat, wet, area: water, fed, rec: rec.slice(), at, lakes: found === null ? null : found.lakes, mouths, ...(BEDS.beds ? rocksOf(w, h, crest, wet, heat, at) : {}) };
  if (isIced(w)) yield* worldIce(w, land, order, way.count, size, next, far);
  return land;
}

/* ------------------------------------------------------------------ a piece */

type Work = { at: Float64Array; h: Float32Array; g: Float32Array; /** The ground before the rain. */ first: Float32Array; old: Float32Array; by: Float32Array; lift: Float32Array; rain: Float32Array; rimUp: Float32Array; half: Float32Array; /** The highest the ground may stand, by the floors of shrunken seas (at every second sample). */ top: Float32Array; /** How much of a mountain each place is (`rangeOf`), and the world's own land as the coarser one saw it. */ range: Float32Array; seen: Float32Array; /** How steep the parent's land is (heights a sample). */ fall: Float32Array; inflow: Float64Array; out: Uint8Array; to: Float32Array; way: Way; lines: Lines };
const makeWork = (): Work => {
  const f = (): Float32Array => new Float32Array(N * N);
  return { at: new Float64Array(N * N * 3), h: f(), g: f(), first: f(), old: f(), by: f(), lift: f(), rain: f(), rimUp: f(), half: new Float32Array(HALF * HALF), top: new Float32Array(HALF * HALF), range: f(), seen: new Float32Array(WAS * WAS), fall: f(), inflow: new Float64Array(N * N), out: new Uint8Array(N * N), to: f(), way: makeWay(N), lines: makeLines(N * N) };
};
const HALF = N / 2 + 1;
/** The world's own land as the coarser one saw it changes slowly: asked for at every fourth sample. */
const WAS = N / 4 + 1;
const WIDE = N / EVERY + 1;

const PARENTS = new Map<number, readonly number[]>();
const NONE: readonly number[] = [];
/** The pieces of the fineness before that a piece is made from: every one that has a say anywhere in it or its margin. */
export function parentsOf(name: number): readonly number[] {
  const had = PARENTS.get(name);
  if (had !== undefined) return had;
  const { l, f, a0, b0, side } = whereIs(name);
  if (l < 2) return NONE;
  const found = new Set<number>();
  const P = new Float64Array(3);
  // (Every place where a joint can be crossed is met at this step: it is under half a blend of the parent's.)
  for (let y = 0; y <= N; y += 12) {
    for (let x = 0; x <= N; x += 12) {
      facePoint(f, a0 + ((Math.min(x, N - 1) - PAD) / CORE) * side, b0 + ((Math.min(y, N - 1) - PAD) / CORE) * side, P);
      const n = whoAt(l - 1, P[0], P[1], P[2]);
      for (let k = 0; k < n; k += 1) found.add(WHO.name[k]);
    }
  }
  if (PARENTS.size > 2000) PARENTS.clear();
  const all = [...found];
  PARENTS.set(name, all);
  return all;
}

/** A piece grown (its parents first, if they are not kept): it is put in `land.kept` by its last step and not before. */
export function* pieceSteps(land: Land, name: number): Generator<undefined, Piece> {
  const had = land.kept.get(name);
  if (had !== undefined) return had;
  const { w, kept } = land;
  if (land.world === null) land.world = yield* worldSteps(w);
  const world = land.world;
  const here = whereIs(name);
  const { l, f, i, j, a0, b0, side } = here;
  const parents = parentsOf(name);
  for (const p of parents) if (!kept.has(p)) yield* pieceSteps(land, p);
  const work = land.spare.pop() ?? makeWork();
  const { at, h, g, first, old, by, lift, rain, rimUp, half, top, range, seen, fall, inflow, out, to, way, lines } = work;
  const s = SIZE[l];
  const dx = s / FINE;
  const P = new Float64Array(3);

  /* 1. the parent's land, read smoothly */
  facePoint(f, a0 + side / 2, b0 + side / 2, P);
  const over = l === 1 ? undefined : kept.get(pieceAt(l - 1, P[0], P[1], P[2]));
  const overAt = l === 1 ? here : whereIs(over?.name ?? 0);
  const inOver = CORE / overAt.side;
  const low = EDGE + BAND;
  const high = EDGE + CORE - BAND;
  for (let y = 0; y < N; y += 1) {
    const b = b0 + ((y - PAD) / CORE) * side;
    const v = (b - overAt.b0) * inOver + EDGE;
    for (let x = 0; x < N; x += 1) {
      const c = y * N + x;
      const a = a0 + ((x - PAD) / CORE) * side;
      facePoint(f, a, b, P);
      at[c * 3] = P[0];
      at[c * 3 + 1] = P[1];
      at[c * 3 + 2] = P[2];
      if (over === undefined) {
        netAt(P[0], P[1], P[2]);
        h[c] = onNet(world.h);
        rimUp[c] = onNet(world.up);
        continue;
      }
      // (Where no joint of the parent's is near, its samples lie in straight rows under ours: read so, without asking who has a say.)
      const u = (a - overAt.a0) * inOver + EDGE;
      if (u > low && v > low && u < high && v < high) {
        h[c] = read(over.h, KEEPS, u, v);
        rimUp[c] = read(over.up, KEEPS, u, v) / UPS;
        continue;
      }
      let n = whoAt(l - 1, P[0], P[1], P[2]);
      for (let k = 0; k < n; k += 1) {
        if (kept.has(WHO.name[k])) continue;
        // (A parent `parentsOf` missed: grown now, so that the land never hangs on what was there.)
        yield* pieceSteps(land, WHO.name[k]);
        n = whoAt(l - 1, P[0], P[1], P[2]);
      }
      let sum = 0;
      let sumUp = 0;
      for (let k = 0; k < n; k += 1) {
        const o = kept.get(WHO.name[k]) as Piece;
        sum += WHO.k[k] * read(o.h, KEEPS, WHO.x[k], WHO.y[k]);
        sumUp += WHO.k[k] * read(o.up, KEEPS, WHO.x[k], WHO.y[k]);
      }
      h[c] = sum;
      rimUp[c] = sumUp / UPS;
    }
    if ((y & 31) === 31) yield;
  }

  /* 2. the sky over it, and how its rock rises */
  const cHeat = new Float32Array(WIDE * WIDE);
  const cWet = new Float32Array(WIDE * WIDE);
  const cLift = new Float32Array(WIDE * WIDE);
  const cOwn = new Float32Array(WIDE * WIDE);
  const cCrest = new Float32Array(WIDE * WIDE);
  const cBare = new Float32Array(WIDE * WIDE);
  const cTilt = new Float32Array(WIDE * WIDE);
  for (let y = 0; y < WIDE; y += 1) {
    for (let x = 0; x < WIDE; x += 1) {
      facePoint(f, a0 + ((x * EVERY - PAD) / CORE) * side, b0 + ((y * EVERY - PAD) / CORE) * side, P);
      const c = y * WIDE + x;
      skyAt(w, P[0], P[1], P[2]);
      cHeat[c] = SKY[0];
      cWet[c] = SKY[1];
      netAt(P[0], P[1], P[2]);
      cLift[c] = LIFT_ON * STRONG * onNet(world.lift);
      cOwn[c] = onNet(world.own);
      cCrest[c] = onNet(world.crest);
      if (world.tilt === undefined) continue;
      cBare[c] = 1;
      cTilt[c] = onNet(world.tilt);
    }
  }
  // (A sample toward a face's corner is less ground than one at its middle, and catches less rain: so a river's water is one amount in every piece.)
  for (let y = 0; y < N; y += 1) {
    const b = b0 + ((y - PAD) / CORE) * side;
    for (let x = 0; x < N; x += 1) {
      const c = y * N + x;
      const a = a0 + ((x - PAD) / CORE) * side;
      const m = 1 + a * a + b * b;
      rain[c] = (DEW + read(cWet, WIDE, x / EVERY, y / EVERY)) / (m * Math.sqrt(m));
      range[c] = rangeOf(read(cCrest, WIDE, x / EVERY, y / EVERY));
      // (A range has its height already: no rock rises under it.)
      lift[c] = read(cLift, WIDE, x / EVERY, y / EVERY) * (1 - range[c]);
    }
  }
  calm(h, g, by, N);
  for (let y = 0; y < N; y += 1) {
    const [y0, y1] = [Math.max(0, y - 3) * N, Math.min(N - 1, y + 3) * N];
    for (let x = 0; x < N; x += 1) {
      const ex = g[y * N + Math.min(N - 1, x + 3)] - g[y * N + Math.max(0, x - 3)];
      const ey = g[y1 + x] - g[y0 + x];
      fall[y * N + x] = Math.sqrt(ex * ex + ey * ey) / 6;
    }
  }
  yield;

  /* 3. what the coarser land could not show: asked for at every second sample, and read smoothly between */
  seen.fill(NaN);
  const seenAt = (i: number, j: number): number => {
    const k = j * WAS + i;
    if (Number.isNaN(seen[k])) {
      facePoint(f, a0 + ((i * 4 - PAD) / CORE) * side, b0 + ((j * 4 - PAD) / CORE) * side, P);
      seen[k] = ownHeight(w, P[0], P[1], P[2], SIZE[l - 1]);
    }
    return seen[k];
  };
  let floors = false;
  /** How much of each second sample is the floor of a sea that fell. */
  const floorOf = new Float32Array(w.seas === undefined ? 0 : HALF * HALF);
  const { lakes } = world;
  const levels = new Float32Array(lakes === null ? 0 : N * N);
  /** No floor of a shrunken sea stands higher than it lay. */
  const heldDown = (): void => {
    if (!floors) return;
    for (let y = 0; y < N; y += 1) for (let x = 0; x < N; x += 1) {
      const most = read(top, HALF, x / 2, y / 2);
      if (g[y * N + x] > most) g[y * N + x] = most;
    }
  };
  for (let v = 0; v < HALF; v += 1) {
    const y = Math.min(N - 1, v * 2);
    const [y0, y1] = [Math.max(0, y - HARD_BY) * N, Math.min(N - 1, y + HARD_BY) * N];
    for (let u = 0; u < HALF; u += 1) {
      const x = Math.min(N - 1, u * 2);
      const c = y * N + x;
      const [x0, x1] = [Math.max(0, x - HARD_BY), Math.min(N - 1, x + HARD_BY)];
      const wetter = g[c] <= 0;
      const shore = g[y0 + x0] <= 0 !== wetter || g[y0 + x1] <= 0 !== wetter || g[y1 + x0] <= 0 !== wetter || g[y1 + x1] <= 0 !== wetter;
      half[v * HALF + u] = roughAt(w, at[c * 3], at[c * 3 + 1], at[c * 3 + 2], l, s, SIZE[l - 1], g[c], read(cOwn, WIDE, (u * 2) / EVERY, (v * 2) / EVERY), shore, rimUp[c], range[c], fall[c], () => {
        // (Read smoothly between its samples.)
        const [i, j] = [u >> 1, v >> 1];
        const [p, q] = [(u & 1) / 2, (v & 1) / 2];
        const low = seenAt(i, j) * (1 - p) + (p === 0 ? 0 : seenAt(i + 1, j) * p);
        return q === 0 ? low : low * (1 - q) + (seenAt(i, j + 1) * (1 - p) + (p === 0 ? 0 : seenAt(i + 1, j + 1) * p)) * q;
      });
      top[v * HALF + u] = ON_FLOOR[0] > 0 ? ON_FLOOR[1] + FLOOR_OVER + SHORE_OVER * (1 - ON_FLOOR[0]) : 9;
      if (ON_FLOOR[0] > 0) {
        floors = true;
        floorOf[v * HALF + u] = ON_FLOOR[0];
      }
    }
    if ((v & 15) === 15) yield;
  }
  for (let y = 0; y < N; y += 1) for (let x = 0; x < N; x += 1) g[y * N + x] += read(half, HALF, x / 2, y / 2);
  heldDown();
  /** A lake's surface is a floor nothing cuts under; beside it the ground comes down to its shore, and is never lower. (`shore`: before the rain, when that ground is laid.) */
  const still = lakes === null ? null : new Float32Array(N * N).fill(-1);
  let surface = 0;
  if (lakes !== null && still !== null) for (let c = 0; c < N * N; c += 1) if (lakeAt(w, lakes, at[c * 3], at[c * 3 + 1], at[c * 3 + 2], s)) {
    still[c] = LAKE[0];
    surface = 1;
    levels[c] = LAKE[1];
    if (LAKE[0] > -0.45) lift[c] = 0;
  }
  const atLakes = (shore: boolean): void => {
    if (still === null || surface === 0) return;
    for (let c = 0; c < N * N; c += 1) {
      const v = still[c];
      if (v <= -0.499) continue;
      const level = levels[c];
      if (v > 0) g[c] = level;
      else if (shore) g[c] = level + SHORE + Math.max(0, g[c] - level) * smooth(0, 0.45, -v);
      else if (g[c] < level + DRY) g[c] = level + DRY;
    }
  };
  /** (Rivers run in at its level and out at it, whatever bed the coarser land gave them.) */
  const inLakes = (): void => {
    if (still !== null) for (let c = 0; c < N * N; c += 1) if (still[c] > 0) g[c] = levels[c];
  };
  atLakes(true);

  /* 4. the old rivers' beds, its doors, and rain */
  // (Every sample's own number, the same in every piece of this face that holds it.)
  const { id, rec, order, area } = way;
  for (let y = 0; y < N; y += 1) for (let x = 0; x < N; x += 1) id[y * N + x] = Math.imul(i * CORE + x + 4096, 73856093) ^ Math.imul(j * CORE + y + 4096, 19349663) ^ (f * 7 + l);
  const cell = s * s;
  const before = coarseOf(here, world, kept, parents);
  facePoint(f, a0 + side / 2, b0 + side / 2, P);
  const rim = makeRim();
  const beds = bedsIn(g, here, w, before, dx, P, rim);
  yield;
  bankIn(g, beds, here, dx, range, fall);
  heldDown();
  yield;
  if (surface > 0) inLakes();
  first.set(g);
  // (The sea is what is sea to the whole world's land. A pool that only the finer coast has is a pond: its river runs on.)
  const { used: sea } = lines;
  for (let y = 0; y < N; y += 1) for (let x = 0; x < N; x += 1) {
    const c = y * N + x;
    // (And the last water of a sea that shrank, however little it is.)
    sea[c] = g[c] <= 0 && (read(cOwn, WIDE, x / EVERY, y / EVERY) <= 0 || (w.seas !== undefined && fallAt(w.seas, at[c * 3], at[c * 3 + 1], at[c * 3 + 2], false) && FALLEN[1] > 0.5)) ? 1 : 0;
  }
  // (LANDS TOGETHER 2: and a water that has no part in the coarser land's sea is a pond too. Told by each piece for itself, a great river seen from above ended in one, a step farther down.)
  if (l > 1) onlySea(sea, before, at, old);
  const doors = openDoors(rim, before, cell, inflow, out, sea);
  // (Over a lake that lies across the rim its water would run out anywhere: it leaves where its river does; and where a river comes in over the rim upon a lake and doesn't leave it there, its way out lies in the piece.)
  if (surface > 0 && still !== null) {
    const ways = rim.left.filter((k) => out[k] === 1 && still[k] > -0.499);
    const comes = rim.doors.some((d) => d.river && still[d.at] > 0);
    if (ways.length > 0 || comes) for (let k = 0; k < N; k += 1) for (const c of [k, (N - 1) * N + k, k * N, k * N + N - 1]) if (still[c] > 0 && sea[c] === 0) out[c] = 0;
    for (const k of ways) out[k] = 1;
  }
  yield;
  yield* rainOn(g, way, SOLVES[l], WORTH[l], dx, lift, range, fall, out, rain, inflow, old, () => {
    atLakes(false);
    heldIn(g, beds);
    heldDown();
    if (surface > 0) inLakes();
  });

  // (Its shape: what the rain cut is eased, held to so much, and its beds opened into valleys. The old beds have the last word each time.)
  easeOver(g, N, 2, old);
  heldTo(g, first, l, range);
  heldIn(g, beds);
  yield;
  wayOver(way, g, out, rain, inflow);
  fillUp(way, g, l);
  downhill(way, g);
  yield;
  share(way, rain, inflow);
  yield;
  openValleys(g, way, l, old, range, fall);
  heldTo(g, first, l, range);
  easeOver(g, N, 2, old);
  atLakes(false);
  heldIn(g, beds, true);
  if (surface > 0) inLakes();
  yield;

  /* 5. its water, and how high each place stands over it */
  wayOver(way, g, out, rain, inflow);
  fillUp(way, g, l);
  heldDown();
  downhill(way, g);
  yield;
  const stream = Math.max(6, (390 / dx / dx) * (l === 1 ? 3 : 1));
  const tall = old;
  for (let k = 0; k < way.count; k += 1) {
    const c = order[k];
    const r = rec[c];
    // (The rim is no water unless the parent says so.)
    to[c] = g[c] <= 0 ? 0 : area[c] >= stream ? g[c] : r < 0 ? g[c] - rimUp[c] : to[r];
    tall[c] = Math.max(0, g[c] - to[c]);
  }
  if (world.bare !== undefined) dryAll(cBare, cWet, w, cHeat, cCrest);
  const course: number[] | null = cBare.some((v) => v > 0) ? [] : null;
  linesOf(lines, w, way, g, ([0, 7, 2.5][l] * 1300) / dx / dx, 2.6, at, s, PAD - BAND, course);
  yield;

  /* 5b. what is done to the finished land and read by no rain */
  // (No rock lies bare in a lake or by its shore, or its river would run out under it; nor in the mud of a dried sea: a river's cut ends at the old shore.)
  const bare = (x: number, y: number): number => {
    const dry = read(cBare, WIDE, x / EVERY, y / EVERY);
    if (dry <= 0) return dry;
    return dry * (surface > 0 && still !== null ? smooth(0, 0.45, -still[y * N + x]) : 1) * (floors ? 1 - read(floorOf, HALF, x / 2, y / 2) : 1);
  };
  const cutBy = course === null ? null : cutIn(g, way, cell, s, bare, course);
  yield;
  const shown = course === null || l < FINEST ? null : shownIn(w, g, cutBy, way, s, bare, (x, y) => read(cTilt, WIDE, x / EVERY, y / EVERY));
  yield;

  /* 6. kept: its own ground and a little round it */
  const K2 = KEEPS * KEEPS;
  const p: Piece = { name, h: new Float32Array(K2), area: new Float32Array(K2), up: new Uint16Array(K2), rec: new Uint8Array(K2), line: new Int8Array(K2), great: new Int8Array(K2), broad: new Uint8Array(K2), heat: new Float32Array(SKIES * SKIES), wet: new Float32Array(SKIES * SKIES), doors, ...(cutBy === null ? {} : { cut: new Float32Array(K2) }), ...(shown === null ? {} : { shown: new Float32Array(K2) }) };
  const cut = PAD - EDGE;
  for (let y = 0; y < KEEPS; y += 1) {
    for (let x = 0; x < KEEPS; x += 1) {
      const c = (y + cut) * N + x + cut;
      const k = y * KEEPS + x;
      p.h[k] = g[c];
      if (p.cut !== undefined && cutBy !== null) p.cut[k] = cutBy[c];
      if (p.shown !== undefined && shown !== null) p.shown[k] = shown[c];
      p.area[k] = area[c] * cell;
      p.up[k] = Math.min(65535, Math.floor(tall[c] * UPS + 0.5));
      p.rec[k] = wayOut(rec[c] - c);
      p.line[k] = Math.floor(clamp(lines.all[c], -REACH, 15) * LINES + 0.5);
      p.broad[k] = Math.floor(clamp(lines.broad[c], 0, 7.9) * BROADS + 0.5);
      p.great[k] = Math.floor(clamp(lines.great[c], -REACH, 15) * LINES + 0.5);
    }
  }
  const from = cut / EVERY;
  for (let y = 0; y < SKIES; y += 1) {
    for (let x = 0; x < SKIES; x += 1) {
      p.heat[y * SKIES + x] = cHeat[(y + from) * WIDE + x + from];
      p.wet[y * SKIES + x] = cWet[(y + from) * WIDE + x + from];
    }
  }
  if (world.sky !== undefined) yield* iceOn(w, p, here, world, kept, g, way, inflow, cHeat, WIDE, EVERY);
  // (ICE comes after the beds and the cuts: where it lies, or has carved, no ledge is left, nor a river's narrow cut.)
  if (p.top !== undefined && (p.cut !== undefined || p.shown !== undefined)) for (let k = 0; k < K2; k += 1) {
    const by = p.top[k] - p.h[k];
    const left = smooth(ICE_TOUCHES, 0, by < 0 ? -by : by);
    if (p.cut !== undefined) p.cut[k] *= left;
    if (p.shown !== undefined) p.shown[k] *= left;
  }
  if (BONES.bones) {
    yield;
    const tall = new Float32Array(K2);
    const water = new Float32Array(K2);
    for (let k = 0; k < K2; k += 1) {
      tall[k] = ((p.top ?? p.h)[k] - (p.cut === undefined ? 0 : p.cut[k])) * 6100;
      water[k] = p.area[k] * 6_371_000 * 6_371_000;
    }
    p.sunk = sunkOf(w, world.lakes, name, tall, water, p.rec, p.ice ?? null, l === 1 ? null : kept);
    yield;
    Object.assign(p, bonesIn(name, tall, water, p.rec, p.sunk, p.wet, p.heat, p.ice ?? null));
  }
  land.spare.push(work);
  kept.set(name, p);
  return p;
}
const TODO = new Int32Array(N * N);
/** Of what a piece takes for the sea, the waters no sample of which the coarser land has in its own: put out. `met` lent. */
function onlySea(sea: Uint8Array, before: Coarse, at: Float64Array, met: Float32Array): void {
  met.fill(0);
  for (let s = 0; s < N * N; s += 1) {
    if (sea[s] === 0 || met[s] !== 0) continue;
    let is = false;
    let n = 1;
    TODO[0] = s;
    met[s] = 1;
    for (let k = 0; k < n; k += 1) {
      const c = TODO[k];
      if (!is && before.sea(before.of(at[c * 3], at[c * 3 + 1], at[c * 3 + 2]))) is = true;
      const x = c % N;
      const y = (c - x) / N;
      for (let d = 0; d < 8; d += 1) {
        const [a, b] = [x + DX[d], y + DY[d]];
        if (a < 0 || b < 0 || a >= N || b >= N) continue;
        const j = b * N + a;
        if (sea[j] === 0 || met[j] !== 0) continue;
        met[j] = 1;
        TODO[n] = j;
        n += 1;
      }
    }
    if (!is) for (let k = 0; k < n; k += 1) sea[TODO[k]] = 0;
  }
}
/** How bare the rock lies at every eighth sample, by the wettest of it and those round it: rain between them is not missed. (`cBare`: 0 where there are no beds at all.) */
function dryAll(bare: Float32Array, wet: Float32Array, w: World, heat: Float32Array, crest: Float32Array): void {
  for (let c = 0; c < bare.length; c += 1) {
    if (bare[c] <= 0) continue;
    const x = c % WIDE;
    const y = (c - x) / WIDE;
    let most = wet[c];
    for (let b = Math.max(0, y - 1); b <= Math.min(WIDE - 1, y + 1); b += 1) for (let a = Math.max(0, x - 1); a <= Math.min(WIDE - 1, x + 1); a += 1) if (wet[b * WIDE + a] > most) most = wet[b * WIDE + a];
    bare[c] = bareAt(w, most, heat[c], crest[c]);
  }
}
const wayOut = (step: number): number => {
  for (let d = 0; d < 8; d += 1) if (step === DX[d] + DY[d] * N) return d;
  return 8;
};

/** All of a row of steps at once. */
export function whole<T>(steps: Generator<undefined, T>): T {
  for (;;) {
    const step = steps.next();
    if (step.done === true) return step.value;
  }
}
