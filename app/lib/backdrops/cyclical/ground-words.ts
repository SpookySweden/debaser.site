import { UNITS } from './edit-model';
import { GROUND, kmSaid, type Ground } from './readout';
import { type Biome, BIOME, FA, RAYCAST_FROM, RAYCAST_FULL, RELIEF, biomeAt, cameraBasis, faceOf, frozenAt, hash32, isEyed, isSea, makeRiverOut, riverAt, sample, slopeOfOut, type CameraBasis, type RiverNet, type TerrainCamera, type World } from '../starfieldplus/terrain';
import { BRUSH_ROCK } from '../starfieldplus/terrain/finish';
import { OUT } from '../starfieldplus/terrain/planet';
import { RIVER_LEAST, UNDER, landUnder } from '../starfieldplus/terrain/tiles';
import { waterAt } from '../starfieldplus/terrain/grown/water';
import { DISP, meander } from '../starfieldplus/terrain/rivers';

/**
 * WHERE AM I, LOW OVER A WORLD (docs/lanes/ground-words/BRIEF.md, 2026-12-22): what is under the middle of the view, and the nearest
 * other thing worth going to, how far and which way. Read from the ground the world is made of (its heights, its biomes, its
 * rivers), never from the picture, so it is the same by night, through cloud and in every colour. Pure: a world and a point in,
 * numbers out; `readout.ts` has the words (`groundLine`), and the table of every word and its rule is in that folder.
 *
 * ONE RULE SAYS WHAT A PLACE IS (`kindAt`), here and at the far end: go where the line sends you and that is what is there.
 * `wordAt` is the same with one thing more: beside a lake or a river, the water is what is said.
 *
 * THE SEARCH goes out in rings, along rays that lie in the eight ways a person says (none more than 12 degrees off one), so the way
 * said is the way it lies. A little a picture (`groundStep`'s `spent`), and the answer kept till the view has moved.
 *
 * All sizes are in radians of the world's round (its own size makes them KM), slopes in radii a radian, heights in `planet.ts`'s.
 */

/** The footprints the ground is read at: a place and the ground round it, the look along the view, a river's line looked for near by. */
const FP = 0.001;
const LOOK_FP = 0.002;
const LINE_FP = 0.0004;
/** How far round a place its lie is judged; and how near water is BY it. */
const ROUND = 0.003;
const BESIDE = 0.0015;
/** The ground's rise and fall within ROUND, from which it is HILLS, and MOUNTAINS (1 is RELIEF: about 150 m a side of it on an Earth is a plain, 900 m a range). */
export const RISE = { hills: 0.03, mountains: 0.12 };
/** A slope under this has no hill in it (a point's slope times the ground judged is its rise): it is not looked at more closely. */
const LEVEL = (RISE.hills * RELIEF) / (ROUND * 2) / 2;
/** A river worth a word: this much flow (cells of full rain), which this low is drawn as plainly as the great ones (`rivers.ts` LINE_SHOW); the threads under it are not. */
const RIVER_FLOW = 1;
/** The least crater worth a word (its middle to its rim), and how much of that is floor. */
const CRATER = { least: 0.006, floor: 0.7 };

const AT = Object.fromEntries(GROUND.map((name, n) => [name, n])) as Record<Ground, number>;
const { SEA, LAKE, SHORE, RIVER, BEACH, PLAIN, HILLS, MOUNTAINS, ICE, DESERT, FOREST, CRATER: BOWL, LAVA, LAND, RIM } = AT;

type Point = readonly [x: number, y: number, z: number];

/** The ground at a place as the tiles have it: where a world's land is grown (`tiles.ts` `landUnder`), that; else the world's own. Its slope is left where `sample` leaves it. */
function ground(w: World, x: number, y: number, z: number, fp: number, slope: boolean): number {
  if (landUnder.read === null || !landUnder.read(w, x, y, z, fp)) return sample(w, x, y, z, fp, slope);
  // (ICE: a lake's face is level, and as high as it stands.)
  const lake = UNDER[9] > 0 && UNDER[0] > 0 && UNDER[0] < UNDER[9];
  if (slope) for (let n = 1; n < 4; n += 1) OUT[n] = lake ? 0 : UNDER[n];
  return lake ? UNDER[9] : UNDER[0];
}
/** Whether a grown river runs at a place, as wide as the tiles have it; undefined where the land is not grown. */
function grownRiver(w: World, [x, y, z]: Point, fp: number): boolean | undefined {
  if (landUnder.read === null || !landUnder.read(w, x, y, z, fp)) return undefined;
  return UNDER[5] > 0 && UNDER[4] < Math.max(UNDER[5], fp * RIVER_LEAST);
}

const FROZEN: ReadonlySet<number> = new Set([BIOME.ICE, BIOME.SNOW, BIOME.TUNDRA]);
/** Whether water on the ground last read (HERE), of this kind, is ice. */
const iced = (w: World, x: number, y: number, z: number, biome: number): boolean => FROZEN.has(biome) && frozenAt(w, biome, x, y, z, HERE.h);
const COLD: ReadonlySet<number> = new Set([BIOME.ICE, BIOME.SNOW]);
const TREES: ReadonlySet<number> = new Set([BIOME.FOREST, BIOME.BOREAL, BIOME.JUNGLE]);
const SANDS: ReadonlySet<number> = new Set([BIOME.DUNES, BIOME.HOT_DESERT, BIOME.SALT, BIOME.MUD, BIOME.BLUSH, BIOME.BLOOM, BIOME.CRUST, BIOME.BARE, BIOME.THIN_SAND, BIOME.HALF_SAND, BIOME.SALT_SAND, BIOME.LOOSE_SAND, BIOME.BELT_HOT_1, BIOME.BAND_HOT_1_GREEN, BIOME.BAND_HOT_1_BARE, BIOME.SILT, BIOME.CRACK]);

const river = makeRiverOut();
/** The river net once it is made; none on a world that has none. */
const wet = (net: RiverNet | null): net is RiverNet => net !== null && net.active && net.baked;

/** The lake at a place, if there is one to see (`tiles.ts` `bakeTile`: where its level is over the ground; the scorched middle of an EYE has none). */
function lakeAt(w: World, net: RiverNet | null, [x, y, z]: Point, h: number, biome: number): boolean {
  if (!wet(net) || h < 0) return false;
  // (Grown land has its own: those that are paid for, and what stands in the hollows ice has left.)
  if (landUnder.read !== null && landUnder.read(w, x, y, z, FP)) return UNDER[16] > 0 || (UNDER[9] > 0 && UNDER[0] < UNDER[9]);
  // (Asked only where the coarse grid has one in the cell or beside it: nearly nowhere.)
  faceOf(x, y, z);
  const n = net.n;
  const along = (at: number): number => Math.min(n - 1, Math.max(0, Math.floor(((at + 1) * n) / 2)));
  const cell = (FA[0] * n + along(FA[2])) * n + along(FA[1]);
  let near = net.lake[cell] === 1;
  for (let d = 0; d < 8 && !near; d += 1) near = net.nbr[cell * 8 + d] >= 0 && net.lake[net.nbr[cell * 8 + d]] === 1;
  if (!near) return false;
  riverAt(net, x, y, z, FP, river);
  return river.lake > 0.5 && h - river.carve < river.level && !(w.kind === 'eye' && (SANDS.has(biome) || biome === BIOME.BASALT));
}

/** Whether a river worth a word runs here, drawn at a footprint (`bakeTile`: none on bare rock or snow, nor on an EYE's burnt middle; a frozen one is ice). Asked straight after the place's `biomeAt`. */
function riverHere(w: World, net: RiverNet | null, [x, y, z]: Point, fp: number, biome: number): boolean {
  const grown = iced(w, x, y, z, biome) ? undefined : grownRiver(w, [x, y, z], fp);
  if (grown !== undefined) return grown;
  if (!wet(net) || w.kind === 'ice' || biome === BIOME.ROCK || iced(w, x, y, z, biome) || (w.eight && BRUSH_ROCK[0] > 0.02) || (w.kind === 'eye' && (biome === BIOME.BASALT || biome === BIOME.SALT))) return false;
  riverAt(net, x, y, z, fp, river);
  return river.river > 0.5 && river.flow >= RIVER_FLOW;
}

/** The last place read by `groundAtPoint`: its height, its slope, what lies there (a BIOME). */
const HERE = { h: 0, slope: 0, biome: 0 };
function read(w: World, net: RiverNet | null, [x, y, z]: Point): void {
  HERE.h = ground(w, x, y, z, FP, true);
  HERE.slope = slopeOfOut();
  const steep = HERE.slope * (w.eight ? 3 : 1);
  landUnder.on = landUnder.read !== null && landUnder.read(w, x, y, z, FP);
  HERE.biome = biomeAt(w, x, y, z, HERE.h, steep, 0.5, !landUnder.on ? waterAt(w, net, x, y, z, HERE.h, FP) : w.grown && landUnder.water !== null ? landUnder.water(w, x, y, z, HERE.h, FP) : null);
  // (ICE has its own word on where snow lies.)
  if (landUnder.on && UNDER[10] > 0 && landUnder.ice !== null) HERE.biome = landUnder.ice.kind(w, x, y, z, HERE.h, steep, FP, HERE.biome as Biome);
}

/** A world that turns the other way about its axis: the pole it is seen turning anticlockwise from, its north, is the other one (so its sun comes up in the east, as anywhere). */
const backwards = (w: World): boolean => w.spin < 0;
/** The way to the ground's own pole (its y) at a place and square to it, along the ground: north and east, but both the other way about where a world turns `backwards`. */
function compass([x, y, z]: Point): { n: Point; e: Point } {
  const across = Math.hypot(x, z);
  // (On the very pole every way is south: any will do.)
  if (across < 1e-9) return { n: [1, 0, 0], e: [0, 0, 1] };
  return { n: [(-y * x) / across, across, (-y * z) / across], e: [z / across, 0, -x / across] };
}
/** The place `far` radians from `p`, setting out `bearing` radians round from north by east. */
export function goFrom(p: Point, bearing: number, far: number): Point {
  const { n, e } = compass(p);
  const [cb, sb, c, s] = [Math.cos(bearing), Math.sin(bearing), Math.cos(far), Math.sin(far)];
  return [p[0] * c + (n[0] * cb + e[0] * sb) * s, p[1] * c + (n[1] * cb + e[1] * sb) * s, p[2] * c + (n[2] * cb + e[2] * sb) * s];
}
/** How far (radians along the round ground) and which way (radians round from north by east) `to` lies from `p`. */
export function wayFrom(p: Point, to: Point): { far: number; bearing: number } {
  const { n, e } = compass(p);
  const [up, north, east] = [p, n, e].map((a) => a[0] * to[0] + a[1] * to[1] + a[2] * to[2]);
  return { far: Math.atan2(Math.hypot(north, east), up), bearing: Math.atan2(east, north) };
}

/** A crater a place lies in: its middle on the ground and how far (radians) its rim is from that. */
type Crater = { x: number; y: number; z: number; rim: number };
/**
 * The smallest crater worth a word that `p` lies inside, within `part` of its rim; `clear`: one that place is not in. Read off
 * the lattice `planet.ts` `craters` seeds them by (the same hashes: the check holds each rim to the ground's own heights).
 */
function craterAt(w: World, p: Point, part: number, clear?: Point): Crater | null {
  if (!(w.craterDensity > 0)) return null;
  let best: Crater | null = null;
  let s = w.craterScale;
  for (let layer = 0; 0.33 / s >= CRATER.least && !(w.thick > 0 && s > 40); layer += 1, s *= 1.9) {
    const from = p.map((v) => Math.floor(v * s) - (v * s - Math.floor(v * s) < 0.5 ? 1 : 0));
    for (let c = 0; c < 8; c += 1) {
      const [cx, cy, cz] = [from[0] + (c & 1), from[1] + ((c >> 1) & 1), from[2] + ((c >> 2) & 1)];
      const h0 = hash32(cx, cy, hash32(cz, layer, w.seed));
      if (h0 / 4294967296 > w.craterDensity) continue;
      const [h1, h2] = [hash32(h0, 1), hash32(h0, 2)];
      const [mx, my, mz] = [(cx + (h1 & 0xffff) / 65536) / s, (cy + (h1 >>> 16) / 65536) / s, (cz + (h2 & 0xffff) / 65536) / s];
      const u = (h2 >>> 16) / 65536;
      const r = (0.06 + 0.27 * u * u) / s;
      const out = Math.hypot(mx, my, mz);
      // (Its bowl is a ball's: cut by the ground well off its middle it is a dent, not a crater.)
      if (r < CRATER.least || Math.abs(out - 1) > r / 2) continue;
      const rim = Math.acos(Math.min(1, (1 + out * out - r * r) / (2 * out)));
      const off = (q: Point): number => Math.acos(Math.min(1, (q[0] * mx + q[1] * my + q[2] * mz) / out));
      if (rim < CRATER.least || off(p) > rim * part || (best !== null && best.rim <= rim) || (clear !== undefined && off(clear) <= rim)) continue;
      best = { x: mx / out, y: my / out, z: mz / out, rim };
    }
  }
  return best;
}
/** Whether it still shows as one: its rim over its middle most of the way round (a range or a later crater may have broken it). */
function stands(w: World, c: Crater): boolean {
  const middle = ground(w, c.x, c.y, c.z, FP, false) + RISE.hills;
  let up = 0;
  for (let k = 0; k < 8; k += 1) {
    const q = goFrom([c.x, c.y, c.z], (k * Math.PI) / 4, c.rim);
    if (ground(w, q[0], q[1], q[2], FP, false) >= middle) up += 1;
  }
  return up >= 6;
}
/** ...and where its rim is nearest along one of the eight ways, if it stands over `h`, the height at `p` (another crater may have cut it down). */
function rimFrom(w: World, p: Point, h: number, c: Crater): Point | null {
  let best: Point | null = null;
  let least = Infinity;
  for (let way = 0; way < 8; way += 1) {
    let [a, b] = [0, c.rim * 2];
    for (let k = 0; k < 14; k += 1) {
      const m = (a + b) / 2;
      const q = goFrom(p, (way * Math.PI) / 4, m);
      if (Math.acos(Math.min(1, q[0] * c.x + q[1] * c.y + q[2] * c.z)) < c.rim) a = m;
      else b = m;
    }
    if (b >= least) continue;
    const q = goFrom(p, (way * Math.PI) / 4, b);
    if (ground(w, q[0], q[1], q[2], FP, false) < h + RISE.hills) continue;
    [best, least] = [q, b];
  }
  return best;
}

/** What a place is (an index of GROUND), the first of these that is true of it. The one rule for the word under you and the thing it points to. */
export function kindAt(w: World, net: RiverNet | null, p: Point): number {
  read(w, net, p);
  const { h, biome } = HERE;
  if (isSea(biome)) return biome === BIOME.SEA_ICE ? ICE : w.hasSea ? SEA : LAKE;
  if (biome === BIOME.LAVA) return LAVA;
  if (lakeAt(w, net, p, h, biome)) return iced(w, p[0], p[1], p[2], biome) || w.kind === 'ice' ? ICE : LAKE;
  const bowl = craterAt(w, p, CRATER.floor);
  if (bowl !== null && stands(w, bowl) && rimFrom(w, p, h, bowl) !== null) return BOWL;
  let [least, most] = [h, h];
  for (let k = 0; k < 12; k += 1) {
    const q = goFrom(p, (k * Math.PI) / 6, k % 2 === 0 ? ROUND : ROUND / 2);
    const there = ground(w, q[0], q[1], q[2], FP, false);
    least = Math.min(least, there);
    most = Math.max(most, there);
  }
  // (Over water only what stands out of it is a rise.)
  const rise = most - (w.hasSea ? Math.max(0, least) : least);
  if (rise >= RISE.mountains) return MOUNTAINS;
  if (rise >= RISE.hills) return HILLS;
  if (COLD.has(biome)) return ICE;
  if (biome === BIOME.SAND && least < 0) return BEACH;
  if (SANDS.has(biome) || (biome === BIOME.COLD_DESERT && w.kind === 'desert') || (biome === BIOME.BASALT && isEyed(w))) return DESERT;
  return TREES.has(biome) ? FOREST : PLAIN;
}

/** What is under you: `kindAt`, or the water you are beside; and whether it lies over the sea (ice may). */
export function wordAt(w: World, net: RiverNet | null, p: Point): { word: number; afloat: boolean } {
  const kind = kindAt(w, net, p);
  read(w, net, p);
  const { biome } = HERE;
  const afloat = isSea(biome);
  if (afloat || kind === LAKE || kind === LAVA || kind === BOWL || !wet(net)) return { word: kind, afloat };
  if (riverHere(w, net, p, FP, biome)) return { word: RIVER, afloat };
  if (w.kind !== 'ice' && !iced(w, p[0], p[1], p[2], biome)) {
    for (let k = 0; k < 6; k += 1) {
      const q = goFrom(p, (k * Math.PI) / 3, BESIDE);
      if (lakeAt(w, net, q, ground(w, q[0], q[1], q[2], FP, false), biome)) return { word: SHORE, afloat };
    }
  }
  return { word: kind, afloat };
}

/** Worth going to from each: what is not there already. (LAND is any ground out of the sea; a RIM is found by `rimFrom`.) */
const WATERS = [SEA, LAKE, RIVER];
const FROM: Partial<Record<number, readonly number[]>> = {
  [SEA]: [LAND],
  [LAKE]: [SEA, HILLS, MOUNTAINS],
  [SHORE]: [SEA, HILLS, MOUNTAINS],
  [RIVER]: [SEA, LAKE, HILLS, MOUNTAINS],
  [BEACH]: [LAKE, RIVER, HILLS, MOUNTAINS],
  [HILLS]: [...WATERS, MOUNTAINS, ICE, LAVA, BOWL],
  [MOUNTAINS]: [...WATERS, PLAIN, ICE, LAVA, BOWL],
  [ICE]: [SEA, HILLS, MOUNTAINS],
};
const LEVELS = [...WATERS, HILLS, MOUNTAINS, ICE, LAVA, BOWL];
export const worthFrom = (word: number, afloat: boolean): readonly number[] => (word === ICE && afloat ? [SEA, LAND] : (FROM[word] ?? LEVELS));

/** A crater worth going to at `q`, not one `p` is in. */
function craterThere(w: World, q: Point, p: Point): boolean {
  const c = craterAt(w, q, 1, p);
  return c !== null && stands(w, c);
}

/** What of `wanted` a place is, or -1. `p`: where you are (a crater you stand in is not one to go to). */
function thingAt(w: World, net: RiverNet | null, q: Point, wanted: readonly number[], p: Point): number {
  if (wanted[0] === LAND) return ground(w, q[0], q[1], q[2], FP, false) >= 0 ? LAND : -1;
  read(w, net, q);
  const { h, slope, biome } = HERE;
  let kind: number;
  if (isSea(biome)) kind = biome === BIOME.SEA_ICE ? ICE : w.hasSea ? SEA : LAKE;
  else if (wanted.includes(LAND)) kind = LAND;
  // (By its real line, and as wide as `wordAt` will have it.)
  else if (wanted.includes(RIVER) && riverHere(w, net, q, LINE_FP, biome) && riverHere(w, net, q, FP, biome)) kind = RIVER;
  else if (wanted.includes(BOWL) && craterThere(w, q, p)) kind = BOWL;
  // (Level ground, no water, no ice: seen at a glance, and nearly everywhere.)
  else if (slope < LEVEL && !COLD.has(biome) && biome !== BIOME.LAVA && !wanted.includes(PLAIN) && !lakeAt(w, net, q, h, biome)) return -1;
  else kind = kindAt(w, net, q);
  return wanted.includes(kind) ? kind : -1;
}

/** The rays: so many degrees either side of each of the eight ways; the first ring, each next so many times farther, the last. */
const ASIDE = [-12, -4, 4, 12];
const RINGS = { first: 0.0015, by: 1.15, last: 2.8 };
/** A thing goes on at least this far past its near edge: a speck is not worth a journey. */
const DEEP = 0.002;
/** Rivers are met by the rays this far out (past it a line that thin slips between two rings), and past that found on the river net: so many of its nearest cells. */
const RIVER_NEAR = 0.02;
const RIVER_CELLS = 48;
/** The most a way said may be off the way it lies. */
export const ASTRAY = (15 * Math.PI) / 180;

export type Found = { thing: number; x: number; y: number; z: number };
/** How far a bearing is from the nearest of the eight ways. */
const astray = (bearing: number): number => Math.abs(bearing - (Math.round(bearing / (Math.PI / 4)) * Math.PI) / 4);

/** The rivers past RIVER_NEAR, nearest first: where each cell's stretch truly runs (the net's line moved back by its meander). A step a point. */
function* riversFrom(w: World, net: RiverNet, p: Point): Generator<undefined, { far: number; at: Point } | null> {
  const cells: { c: number; near: number }[] = [];
  for (let c = 0; c < net.cells; c += 1) {
    if (c % 4096 === 0) yield;
    if (net.down[c] < 0 || net.height[c] < 0 || net.flow[net.down[c]] < RIVER_FLOW) continue;
    const near = p[0] * net.P[c * 3] + p[1] * net.P[c * 3 + 1] + p[2] * net.P[c * 3 + 2];
    // (The nearest so many, kept in order as they are met.)
    if (near < 0.8 || (cells.length === RIVER_CELLS && near <= cells[RIVER_CELLS - 1].near)) continue;
    let k = cells.length === RIVER_CELLS ? RIVER_CELLS - 1 : cells.length;
    for (; k > 0 && cells[k - 1].near < near; k -= 1) cells[k] = cells[k - 1];
    cells[k] = { c, near };
  }
  let best: { far: number; at: Point } | null = null;
  for (const { c, near } of cells) {
    // (A cell's stretch lies within three of its sides of its middle, the meander's own reach with it.)
    if (best !== null && Math.acos(Math.min(1, near)) - 0.06 > best.far) break;
    const d = net.down[c];
    for (let k = 0; k < 4; k += 1) {
      const t = (k / 4) * net.tEnd[c];
      if (net.flow[c] + (net.flow[d] - net.flow[c]) * t * t < RIVER_FLOW) continue;
      const line = [0, 1, 2].map((i) => net.P[c * 3 + i] + t * (net.P[d * 3 + i] - net.P[c * 3 + i]));
      let at: Point = [line[0], line[1], line[2]];
      for (let turn = 0; turn < 6; turn += 1) {
        meander(net, at[0], at[1], at[2], LINE_FP);
        const q = [line[0] - DISP[0], line[1] - DISP[1], line[2] - DISP[2]];
        const long = Math.hypot(q[0], q[1], q[2]);
        at = [q[0] / long, q[1] / long, q[2] / long];
      }
      yield;
      const { far, bearing } = wayFrom(p, at);
      if (far <= RIVER_NEAR || (best !== null && far >= best.far) || astray(bearing) > (12 * Math.PI) / 180) continue;
      read(w, net, at);
      if (HERE.h >= 0 && riverHere(w, net, at, LINE_FP, HERE.biome) && riverHere(w, net, at, FP, HERE.biome)) best = { far, at };
    }
  }
  return best;
}

/** The nearest thing worth going to from `p`, where `word` is what is under it: a step a place looked at. Null: none within RINGS.last. */
export function* search(w: World, net: RiverNet | null, p: Point, word: number, afloat: boolean): Generator<undefined, Found | null> {
  if (word === BOWL) {
    read(w, net, p);
    const bowl = craterAt(w, p, CRATER.floor);
    const rim = bowl === null ? null : rimFrom(w, p, HERE.h, bowl);
    return rim === null ? null : { thing: RIM, x: rim[0], y: rim[1], z: rim[2] };
  }
  const wanted = worthFrom(word, afloat);
  const stream = wanted.includes(RIVER) && wet(net) && w.kind !== 'ice' ? yield* riversFrom(w, net, p) : null;
  const dry = wanted.filter((thing) => thing !== RIVER);
  const inner = RINGS.first / RINGS.by;
  for (let far = RINGS.first; far <= RINGS.last && !(stream !== null && far > stream.far * RINGS.by); far *= RINGS.by) {
    const list = far <= RIVER_NEAR ? wanted : dry;
    let best: { thing: number; far: number; bearing: number } | null = null;
    for (let way = 0; way < 8; way += 1) {
      for (const aside of ASIDE) {
        const bearing = (way * 45 + aside) * (Math.PI / 180);
        const thing = thingAt(w, net, goFrom(p, bearing, far), list, p);
        yield;
        if (thing < 0) continue;
        if (thing !== RIVER && thingAt(w, net, goFrom(p, bearing, far + DEEP), [thing], p) !== thing) continue;
        // Its near edge: between the ring before, where it was not, and this one.
        let [a, b] = [far > inner * 1.2 ? far / RINGS.by : far, far];
        for (let k = 0; k < 3 && a < b; k += 1) {
          yield;
          const m = (a + b) / 2;
          if (thingAt(w, net, goFrom(p, bearing, m), [thing], p) === thing) b = m;
          else a = m;
        }
        if (best === null || b < best.far) best = { thing, far: b, bearing };
      }
    }
    if (best === null || (stream !== null && stream.far <= best.far)) continue;
    const [x, y, z] = goFrom(p, best.bearing, best.far);
    return { thing: best.thing, x, y, z };
  }
  return stream === null ? null : { thing: RIVER, x: stream.at[0], y: stream.at[1], z: stream.at[2] };
}

/* ------------------------------------------------------------------ the middle of the view */

/** How much taller than they are the heights are drawn close in (`globe.ts` RELIEF_NEAR; the check holds the two together). */
export const STANDS = 5;
const basis: CameraBasis = { px: 0, py: 0, pz: 0, rx: 1, ry: 0, rz: 0, dx: 0, dy: 1, dz: 0, fx: 0, fy: 0, fz: 1 };

/** The place under the middle of the view, or null when it looks past the world: met with the ground as it is drawn, standing up, the camera riding over what is under it (`globe.ts`, T5 RAYCAST; under height 0 it is drawn level). */
export function middleOf(w: World, c: TerrainCamera): Point | null {
  const b = cameraBasis(c, basis);
  const away = Math.hypot(b.px, b.py, b.pz);
  const t = Math.min(1, Math.max(0, (RAYCAST_FROM - (away - 1)) / (RAYCAST_FROM - RAYCAST_FULL)));
  const tall = t * t * (3 - 2 * t) * RELIEF * STANDS;
  const ride = 1 + (tall * Math.max(0, ground(w, b.px / away, b.py / away, b.pz / away, Math.max(FP, away - 1), false))) / away;
  const [px, py, pz] = [b.px * ride, b.py * ride, b.pz * ride];
  const along = px * b.fx + py * b.fy + pz * b.fz;
  const pp = px * px + py * py + pz * pz;
  /** Where the look meets a ball `up` over the sea. */
  const meets = (up: number): number => {
    const under = along * along - pp + (1 + up) * (1 + up);
    return under < 0 ? NaN : -along - Math.sqrt(under);
  };
  const at = (far: number): Point => {
    const q = [px + b.fx * far, py + b.fy * far, pz + b.fz * far];
    const long = Math.hypot(q[0], q[1], q[2]);
    return [q[0] / long, q[1] / long, q[2] / long];
  };
  const over = (far: number): number => {
    const q = at(far);
    const height = px * q[0] + py * q[1] + pz * q[2] + far * (b.fx * q[0] + b.fy * q[1] + b.fz * q[2]) - 1;
    return height - Math.max(0, ground(w, q[0], q[1], q[2], LOOK_FP, false)) * tall;
  };
  const deep = meets(0);
  if (!(deep > 0)) return null;
  if (tall === 0) return at(deep);
  const top = Math.max(0, meets(1.3 * tall) || 0);
  let was = top;
  const STEPS = 16;
  for (let k = 1; k <= STEPS; k += 1) {
    let far = top + ((deep - top) * k) / STEPS;
    if (k < STEPS && over(far) > 0) {
      was = far;
      continue;
    }
    for (let half = 0; half < 5; half += 1) {
      const m = (was + far) / 2;
      if (over(m) > 0) was = m;
      else far = m;
    }
    return at(far);
  }
  return null;
}

/* ------------------------------------------------------------------ kept from picture to picture */

/** From this near the ground (radii over it: where the ground stands up, `globe.ts` RAYCAST_FROM) the corner says it, till this far again. */
export const LOW = { from: RAYCAST_FROM, till: RAYCAST_FROM * 1.15 };
/** A line stands at least this long (milliseconds: the corner is told twice a second, so never under three seconds on the page). */
export const HOLD = 3500;
/** A picture's share of the search, in milliseconds (one place more than that at most: under a tenth). */
export const SHARE_MS = 0.25;
/** The view has moved: so far, or so much of the way to the thing; and at rest after so many pictures. */
const MOVED = 3e-4;
const MOVED_SHARE = 0.08;
const REST = 20;
/** The middle of the view is looked for once in so many pictures. */
const LOOK_EVERY = 4;

/** Where the view looks this picture. */
export function viewOf(g: GroundWords, w: World, c: TerrainCamera, still: boolean): Point | null {
  if (g.world?.key !== w.key || g.view === null || still || g.tick % LOOK_EVERY === 0) g.view = middleOf(w, c);
  return g.view;
}

/** `km` and `way` (0 NORTH, by east, to 7) are of `thing`; -1 with nothing to go to. */
export type Said = { word: number; thing: number; km: number; way: number };
export type GroundWords = {
  world: World | null;
  /** The place under the middle of the view, as last looked for (every LOOK_EVERY pictures). */
  view: Point | null;
  /** Where the word was read; where the search began, and what it is finding or found. */
  word: { word: number; afloat: boolean; at: Point } | null;
  from: Point | null;
  job: Generator<undefined, Found | null> | null;
  /** Undefined: not known yet. */
  found: Found | null | undefined;
  last: Point | null;
  rest: number;
  tick: number;
  said: Said | null;
  saidAt: number;
};
export const newGroundWords = (): GroundWords => ({ world: null, view: null, word: null, from: null, job: null, found: undefined, last: null, rest: 0, tick: 0, said: null, saidAt: 0 });

export const never = (): boolean => false;
const apart = (a: Point, b: Point): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const same = (a: Said, b: Said): boolean => a.word === b.word && a.thing === b.thing && a.way === b.way && kmSaid(a.km) === kmSaid(b.km);
/** A radian of a world's ground in KM (the EDIT card's own size for it). */
export const kmOf = (w: Pick<World, 'radius'>): number => w.radius * UNITS.earthsPerRadius * 6371;

/**
 * One picture's share: `p` the place under the middle of the view, `net` the world's rivers (null while they are being made: then
 * nothing is said, since a lake would pass for a plain), `now` in milliseconds, `spent` whether
 * this picture's share is over, asked before each place looked at (`SHARE_MS`; `never`: all of it now, for a picture that stands still).
 * At rest the answer is worked out from that very place, so it hangs on where you are and not on how you came.
 */
export function groundStep(g: GroundWords, w: World, net: RiverNet | null, p: Point, now: number, spent: () => boolean): void {
  if (g.world?.key !== w.key) Object.assign(g, newGroundWords());
  if (net === null || !net.baked) return;
  g.tick += 1;
  g.rest = g.last !== null && apart(g.last, p) < 1e-7 ? g.rest + 1 : 0;
  g.last = p;
  // (The same ground with another climate, EDIT's: read again.)
  const anew = g.world !== w;
  g.world = w;
  const settled = spent === never || g.rest >= REST;
  if (g.word === null || anew || (settled && apart(g.word.at, p) > 0) || (g.tick % 6 === 0 && apart(g.word.at, p) > 1e-4)) {
    const next = { ...wordAt(w, net, p), at: p };
    if (g.word === null || anew || next.word !== g.word.word || next.afloat !== g.word.afloat) {
      if (g.found && !anew && next.word !== BOWL && g.found.thing !== RIM && worthFrom(next.word, next.afloat).includes(g.found.thing)) g.from = null;
      else g.found = undefined;
      g.job = null;
    }
    g.word = next;
  }
  const { word, afloat } = g.word;
  const to = g.found ? wayFrom(p, [g.found.x, g.found.y, g.found.z]) : null;
  const lost = to !== null && (to.far < RINGS.first / 2 || astray(to.bearing) > ASTRAY);
  const moved = g.from === null ? Infinity : apart(g.from, p);
  if ((settled && moved > 0) || (g.job === null && (g.found === undefined || lost || moved > Math.max(MOVED, MOVED_SHARE * (to?.far ?? 0.1))))) {
    g.job = search(w, net, p, word, afloat);
    g.from = p;
  }
  while (g.job !== null && !spent()) {
    const step = g.job.next();
    if (step.done !== true) continue;
    g.found = step.value;
    g.job = null;
  }
  if (g.found === undefined) return;
  let next: Said = { word, thing: -1, km: 0, way: 0 };
  if (g.found !== null) {
    const { far, bearing } = wayFrom(p, [g.found.x, g.found.y, g.found.z]);
    // (Gone by, or no longer in one of the eight ways: the next search says.)
    if (far < RINGS.first / 2 || astray(bearing) > ASTRAY) return;
    next = { word, thing: g.found.thing, km: far * kmOf(w), way: (((Math.round(bearing / (Math.PI / 4)) + (backwards(w) ? 4 : 0)) % 8) + 8) % 8 };
  }
  if (g.said !== null && (same(g.said, next) || (now - g.saidAt < HOLD && now >= g.saidAt))) return;
  g.said = next;
  g.saidAt = now;
}
