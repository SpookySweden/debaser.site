import { dye, mix, pixel, type EngineEnv, type Palette } from '../engine';
import { BINS, PACK, packed, type Order } from './block-bins';
import { D } from './block-fields';
import { EDGE, HALF_CUT, HOLE_STRIDE, INKS, SOFT, standOf, type BlockPlaces, type Moves } from './block-life';
import { newSlid, placeFound, SIXTHS, stillMine, type Slid } from './block-slid';
import { fullOf, GRAIN, type RoomDust } from './block-thread';
import { addRun, bringPart, FALLS, roomTurned, startRuns, turnRuns, type Kind } from './block-turned';
import { spreadAt } from './cosmology';
import { trueRails } from './drawing-out';
import { ease } from './cycle';
import { goingRound } from './sheet';
import { BY_HOLE } from './drawing-in';
import { dwarfInk, dwarfsOf, type Dwarfs } from './dwarfs';
import { FALL, H, W, type Cycle } from './rails';
import { holeThere } from './rim-look';
import { discOf, drawHole, grownOf, inkOf, viewAt, webColours, type CyclicalState } from './sim';

/**
 * CYCLICAL OMEGA's block (`block.ts`), THE ROOM: the block as one looks into it while the cut turns, every galaxy in the ink the map gives it.
 * What lies on the cut is in its own light. Behind it the block goes on: farther galaxies closer together, slower, fainter and fewer; before it
 * a few near ones, spread wider and faster, go by and out. With the cut turned back to the map the room closes: there `open` is 0, only the
 * cut is there, and each galaxy is in the cell the map has it in.
 *
 * It fills the window to every edge. Past the chart's top and foot the block goes on into galaxies that are not on the chart. Past its sides,
 * in a window wider than the universe, the block goes round: it is just as wide as the universe, however it is turned.
 *
 * A galaxy is one cell however near (true to scale it is far less than one: a mark). Of two on one cell the stronger shows.
 *
 * LETTING MORE IN MOVES NOTHING (Luke, 2026-12-24: "holding m to let more in looks wonderful"). Where a thing is on the screen goes by how far off
 * the cut it is, never by how much is let in; and its light only ever rises as more is. At rest the cut itself is drawn as a map and what is let in
 * lies under it: ONE SHEET holds that for every thickness at once (`growSheet`, `laySheet`).
 *
 * NOTHING HOPS WITH ALL THE OTHERS. The helper says every two seconds where each thing is and how far it goes till it speaks again (`Moves`). While it
 * turns each is drawn where it has come to (`Look.at`); at rest the sheet for the end of those two seconds is made beforehand, and each cell goes
 * over to it at the moment of the thing that comes or goes there (`goOver`): one by one, as on the map.
 */

/** `eye`: how far before the cut one stands (widths). `behind`: how fast light falls off behind it. `before`: how far before it anything shows. `light`: the room's at rest, and more while it turns. `dust`: a thread's grain, against a galaxy. `let`, `thick`: with more let in, how much light what lies just off the middle cut has, and how fast that falls. */
export const ROOM = { eye: 0.85, behind: 0.085, far: 0.3, before: 0.11, light: 0.24, moving: 0.16, dust: 0.85, let: 0.6, thick: 0.1, opens: 14 };
/** The sheet. `parts`: made in so many pictures. `sorts`: and, of the first cut, put in order in so many more. `depth`: how far off the cut it goes, either way: half the block, so that nothing is there twice. `mist`: by how much let in a grain of dust must come before a galaxy to keep a cell from it. */
export const SHEET = { parts: 56, sorts: 24, depth: D / 2, mist: 0.05 };

/** What the room is painted for. `a`: radians, how far the cut nods; `b`: how far one has gone round the block, about its own upright line, before that (so nothing ever tips over sideways).  `open`, `moving`: 0 to 1. `only`: what lies off the cut alone (the cut itself is drawn as a map). */
export type Look = { a: number; b?: number; x: number; y: number; z: number; thicker: number; open: number; moving: number; rings: boolean; only: boolean; /** How far each thing has come on its way: 0 as heard, 1 where the next answer has it. */ at: number };
/** What there is to paint: the universe's own galaxies as they run, and the block's as last heard. */
export type Things = { cosmos: CyclicalState; places: BlockPlaces | null; order: Order | null; dust: RoomDust | null; spacing: number; /** The moment `places` is of, and the one its moves lead to. */ f: number; to: number };
export type Chart = { x0: number; y0: number; bw: number; bh: number; cells: number };

/** How many galaxies the last picture put on the cut, and their light together (the checks: with `all`, those too faint to show are counted too). */
export const PUT = { is: 0, light: 0, room: 0, all: false };

const near = (d: number, span: number): number => d - span * Math.round(d / span);
const fold = (v: number, span: number): number => v - span * Math.floor(v / span);
const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

/** Where galaxies stand off the first cut: their depth, their reach, and how far off a cut they are still at full light. */
type Stand = { depth: Float32Array; reach: Float32Array; full: Float32Array };
const STANDS = new WeakMap<object, Stand>();
export function standsOf(cycle: Cycle): Stand {
  const had = STANDS.get(cycle);
  if (had !== undefined) return had;
  const { n } = cycle.matter;
  const made: Stand = { depth: new Float32Array(n), reach: new Float32Array(n), full: new Float32Array(n) };
  for (let i = 0; i < n; i += 1) {
    const [depth, reach] = standOf(cycle.u, cycle.n, i);
    made.depth[i] = depth;
    made.reach[i] = reach;
    // (The map's own: at full light at least as far off as they stand.)
    made.full[i] = Math.max(made.depth[i], -made.depth[i], reach * (1 - EDGE));
  }
  STANDS.set(cycle, made);
  return made;
}
/** A picture of the room, in the window's cells: how strong each cell's strongest is, and its colour, mixed with the ground by that (nothing there: 0). */
export type Room = { best: Float32Array; ink: Uint32Array; w: number; h: number };
export const newRoom = (): Room => ({ best: new Float32Array(0), ink: new Uint32Array(0), w: 0, h: 0 });

/** The lens of one picture. */
type Lens = { at: number; c: number; s: number; /** Gone round (`Look.b`): then the universe's width no longer goes round on the screen, and its copies stand beside it as those over and behind it do. `x`, `across`: the middle's own place, and where that is on the chart. */ round: boolean; cb: number; sb: number; x: number; across: number; y: number; z: number; open: number; thicker: number; light: number; cells: number; ox: number; ws: number; middle: number; x0: number; y0: number; bw: number; bh: number; w: number; h: number; only: boolean; /** Making the sheet: all that lies off the cut to `SHEET.depth`, whatever its light. */ sheet: boolean; /** The chart leaves strips of the window free. */ strips: boolean; /** Which copies of the block round this one can be seen: how far each is, down and deep. */ copies: [number, number][] };
/** One kind of thing in the block: where each is, how far from a cut it is still at full light and shows at all, and its luck (0 to 255): which are left out as the light falls. */
type Swarm = { /** All of it side by side, for the turning room (none: the map's own, whose places are another each picture). */ pack: Float32Array | null; /** How far each goes (none: they are where they are now). */ moves: Moves | null; count: number; x: Float32Array; y: Float32Array; z: Float32Array; full: Float32Array; reach: Float32Array; luck: Uint8Array; /** The boxes they are in (`block-bins.ts`); none: in no order. */ from: Int32Array | null };

/** The farthest any galaxy reaches (`block-life.ts` `reachAt`). */
const REACHES = HALF_CUT * (1 + SOFT);

/** The light falling with the distance, read from a table (a picture asks for it some hundred thousand times). */
const FAR = 0.5;
const [behind, before, let_] = [new Float32Array(FALLS + 1), new Float32Array(FALLS + 1), new Float32Array(FALLS + 1)];
for (let k = 0; k <= FALLS; k += 1) {
  const off = (k / FALLS) * FAR;
  behind[k] = off < ROOM.far ? Math.exp(-off / ROOM.behind) : 0;
  before[k] = off < ROOM.before ? 0.9 * (1 - off / ROOM.before) : 0;
  // (Never under the room's own light: what is faintly there already must not go out as the cut comes to it.)
  let_[k] = Math.max(ROOM.light, ROOM.let * Math.exp(-off / ROOM.thick));
}
const step = FALLS / FAR;
/** A thing of luck `q` shows while its light is over `q / (256 * SPARE)`; under `LEAST` nothing does. */
const [SPARE, LEAST] = [1.5, 0.02];
/** How far beyond the cut's face a thing of each luck can show at all, behind it and before it. */
const [backTo, foreTo] = [new Float32Array(256), new Float32Array(256)];
function reaches(light: number): void {
  for (const [table, to] of [[behind, backTo], [before, foreTo]] as const) {
    let k = FALLS;
    for (let q = 0; q < 256; q += 1) {
      const least = Math.max(LEAST, q / (256 * SPARE));
      while (k > 0 && !(table[k] * light > least)) k -= 1;
      to[q] = k === 0 ? 0 : ((k + 1) / FALLS) * FAR;
    }
  }
}

/** Whether a thing of luck `q`, so far beyond the cut's face, is seen with all of it let in. If not it is never seen, and keeps no cell from another. */
const everSeen = (d: number, q: number): boolean => q < let_[Math.min(FALLS, ((d < 0 ? -d : d) * step) | 0)] * (256 * SPARE);

/** What a sweep found: which thing, on which cell, how strongly. */
/** (`hitDeep`: for the sheet, how far beyond the cut's face it is: behind it above 0, before it under.) */
let [hitWho, hitCell, hitForce, hitDeep] = [new Int32Array(0), new Int32Array(0), new Float32Array(0), new Float32Array(0)];
function roomFor(n: number): void {
  const [who, cell, force, deep] = [hitWho, hitCell, hitForce, hitDeep];
  hitWho = new Int32Array(n);
  hitCell = new Int32Array(n);
  hitForce = new Float32Array(n);
  hitDeep = new Float32Array(n);
  hitWho.set(who);
  hitCell.set(cell);
  hitForce.set(force);
  hitDeep.set(deep);
}

/** One thing at (v, w) of a cut: whether it shows there, and on which cells. `n`: how many are found so far; says how many are now. */
function show(lens: Lens, i: number, x: number, v: number, w: number, full: number, reach: number, q: number, counts: boolean, n: number): number {
  const { open, thicker, cells, x0, y0, bw, bh, ws, only } = lens;
  const off = w < 0 ? -w : w;
  const face = full + thicker;
  const end = reach + thicker;
  const on = off <= face ? 1 : off >= end ? 0 : (end - off) / (end - face);
  if (counts && on > 0 && !only && v >= -H / 2 && v < H / 2) {
    PUT.is += 1;
    PUT.light += on;
  }
  // (Let in with more: the middle cut keeps its light, and the rest falls away from it both ways.)
  const rests = off > full ? let_[Math.min(FALLS, ((off - full) * step) | 0)] : 1;
  const cut = thicker > 0 ? on * rests : on;
  const lit = open > 0 && off > face ? Math.min(rests, lens.light * (w > 0 ? behind : before)[Math.min(FALLS, ((off - face) * step) | 0)]) : 0;
  // (`only`: the chart has the cut itself already, but not the strips beside it.)
  const all = lit > cut ? lit : cut;
  const most = lens.sheet ? (off <= SHEET.depth ? 1 : 0) : only && !lens.strips ? lit : all;
  if (most <= LEAST || (most < 1 && q >= most * (256 * SPARE))) return n;
  let fy = lens.middle + v * cells;
  let fx = x * cells - lens.ox;
  let wide = ws;
  if (off > full) {
    // (By how far beyond the cut's face it is: what is on the cut is where the map has it.)
    const p = 1 / (1 + (w > 0 ? off - full : full - off) / ROOM.eye);
    fy = (fy - bh / 2) * p + bh / 2;
    fx = (fx - bw / 2) * p + bw / 2;
    wide = ws * p;
  }
  fy += y0;
  if (!(fy >= 0 && fy < lens.h)) return n;
  const row = Math.floor(fy);
  const beside = row < y0 || row >= y0 + bh;
  if (on < 1) PUT.room += 1;
  // (Every width of it that the window has room for: farther off there is room for more than one.)
  fx += x0;
  fx -= Math.floor(fx / wide) * wide;
  for (; fx < lens.w; fx += wide) {
    const col = Math.floor(fx);
    // (On the cut, the map has it: the sheet needs it only for the strips.)
    if (lens.sheet && off < reach && !beside && col >= x0 && col < x0 + bw) continue;
    const light = lens.sheet ? 1 : only && !beside && col >= x0 && col < x0 + bw ? lit : all;
    if (light <= LEAST || (light < 1 && q >= light * (256 * SPARE))) continue;
    if (n === hitWho.length) roomFor(Math.max(65536, n * 2));
    hitWho[n] = i;
    hitCell[n] = row * lens.w + col;
    hitForce[n] = light;
    hitDeep[n] = off < reach ? 0 : w > 0 ? off - full : full - off;
    n += 1;
  }
  return n;
}

/** The moves of things that have none. */
let NONE: Moves = { x: new Float32Array(0), y: new Float32Array(0), z: new Float32Array(0) };
function noMoves(n: number): Moves {
  if (NONE.x.length < n) NONE = { x: new Float32Array(n), y: new Float32Array(n), z: new Float32Array(n) };
  return NONE;
}

/**
 * `show` for all the things from `first` to `last` of a kind, as a picture of the turning room needs them: the very same cells and strengths, without a call for
 * each. `py`, `pz`: what is added to where each is (its box's middle, in this copy), `oy`, `oz`: taken off; `until`: the last luck that shows.
 */
function showMany(lens: Lens, pack: Float32Array, first: number, last: number, oy: number, py: number, oz: number, pz: number, until: number, n: number, xo = 0, px = 0): number {
  const { round, cb, sb, across, c, s, open, thicker, cells, x0, y0, bw, bh, ws, w: wide0, h, light, middle, ox } = lens;
  const { at } = lens;
  const halfW = bw / 2;
  const halfH = bh / 2;
  // (What does not change from one to the next is fetched once; and there is room for each in every width of the window.)
  const most4 = n + (last - first) * (2 + Math.ceil((2 * wide0) / ws));
  if (most4 > hitWho.length) roomFor(Math.max(65536, most4 * 2));
  const [who, cell, force] = [hitWho, hitCell, hitForce];
  const [fromBehind, fromBefore, lets] = [behind, before, let_];
  const [toBack, toFore] = [backTo, foreTo];
  const eye = ROOM.eye;
  const lucks = 256 * SPARE;
  const more = thicker > 0;
  const opened = open > 0;
  for (let i = first, k = first * PACK; i < last; i += 1, k += PACK) {
    const q = pack[k + 8];
    if (q >= until) break;
    const qy = py + (pack[k + 1] + at * pack[k + 4] - oy);
    let qz = pz + (pack[k + 2] + at * pack[k + 5] - oz);
    let aside = 0;
    if (round) {
      const qx = px + (pack[k] + at * pack[k + 3] - xo);
      aside = qx * cb + qz * sb;
      qz = qz * cb - qx * sb;
    }
    const w = qz * c - qy * s;
    const off = w < 0 ? -w : w;
    const own = pack[k + 6];
    const goes = pack[k + 7];
    const far = own + (w > 0 ? toBack[q] : toFore[q]);
    if (!(off < (far > goes ? far : goes) + thicker)) continue;
    const face = own + thicker;
    const end = goes + thicker;
    let most = off <= face ? 1 : off >= end ? 0 : (end - off) / (end - face);
    const past = off - own;
    if (past > 0) {
      if (more || opened) {
        const rests = lets[past * step < FALLS ? (past * step) | 0 : FALLS];
        if (more) most *= rests;
        if (opened && off > face) {
          const on = (off - face) * step;
          let lit = light * (w > 0 ? fromBehind : fromBefore)[on < FALLS ? on | 0 : FALLS];
          if (rests < lit) lit = rests;
          if (lit > most) most = lit;
        }
      }
    }
    if (most <= LEAST || (most < 1 && q >= most * lucks)) continue;
    let fy = middle + (qy * c + qz * s) * cells;
    let fx = round ? across + aside * cells : (pack[k] + at * pack[k + 3]) * cells - ox;
    let wide = ws;
    if (past > 0) {
      const p = 1 / (1 + (w > 0 ? past : -past) / eye);
      fy = (fy - halfH) * p + halfH;
      fx = (fx - halfW) * p + halfW;
      wide = ws * p;
    }
    fy += y0;
    if (!(fy >= 0 && fy < h)) continue;
    const row = (fy | 0) * wide0;
    fx += x0;
    if (round) {
      if (!(fx >= 0 && fx < wide0)) continue;
      who[n] = i;
      cell[n] = row + (fx | 0);
      force[n] = most;
      n += 1;
      continue;
    }
    fx -= Math.floor(fx / wide) * wide;
    for (; fx < wide0; fx += wide) {
      who[n] = i;
      cell[n] = row + (fx | 0);
      force[n] = most;
      n += 1;
    }
  }
  return n;
}

/** What was found painted into the room: of two on a cell the stronger, of two alike the first. `mixed`: each thing's ink, asked of `inkOne` where it is not yet known (0). `tint`: of grains, whose strength goes by it (`STRONG`), all of it times `by`. */
function paintFound(n: number, { best, ink: inks }: Room, mixed: Uint32Array, inkOne: (i: number) => number, tint: Uint8Array | null, by: number, floor: number): void {
  const r = floor & 255;
  const g = (floor >>> 8) & 255;
  const b = (floor >>> 16) & 255;
  const [who, cells, forces] = [hitWho, hitCell, hitForce];
  for (let h = 0; h < n; h += 1) {
    const i = who[h];
    const cell = cells[h];
    const force = tint === null ? forces[h] : Math.fround(forces[h] * by * STRONG[tint[i]]);
    if (force <= best[cell]) continue;
    best[cell] = force;
    let v = mixed[i];
    if (v === 0) mixed[i] = v = inkOne(i);
    inks[cell] = force >= 1 ? v : (0xff000000 | ((b + (((v >>> 16) & 255) - b) * force + 0.5) << 16) | ((g + (((v >>> 8) & 255) - g) * force + 0.5) << 8) | (r + ((v & 255) - r) * force + 0.5)) >>> 0;
  }
}

/** Half of what a box of these sizes takes up as it is looked at: aside, down and deep. */
function halvesOf({ c, s, cb, sb }: Pick<Lens, 'c' | 's' | 'cb' | 'sb'>, x: number, y: number, z: number): [number, number, number] {
  const [aside, away] = [(Math.abs(cb) * x + Math.abs(sb) * z) / 2, (Math.abs(sb) * x + Math.abs(cb) * z) / 2];
  return [aside, (Math.abs(c) * y) / 2 + Math.abs(s) * away, Math.abs(c) * away + (Math.abs(s) * y) / 2];
}
/** Where a place so far from the middle is, as it is looked at: aside, down and deep. */
function turnedTo({ c, s, cb, sb }: Pick<Lens, 'c' | 's' | 'cb' | 'sb'>, x: number, y: number, z: number): [number, number, number] {
  const away = z * cb - x * sb;
  return [x * cb + z * sb, y * c + away * s, away * c - y * s];
}
/** How far the window goes from the chart's middle, either way across. */
const wideOf = ({ x0, bw, w, cells }: Pick<Lens, 'x0' | 'bw' | 'w' | 'cells'>): number => Math.max(x0 + bw / 2, w - x0 - bw / 2) / cells;
/** The copies of the block that a picture can see any of, each by how far off it stands, down, deep and across: the block is a square end on, turned by the cut's own angle. */
function copiesOf(lens: Omit<Lens, 'copies'>): [number, number, number][] {
  const { round, c, s, open, thicker, sheet, y0, bh, h, cells } = lens;
  const far = sheet ? SHEET.depth : REACHES + thicker + (open > 0 ? ROOM.far : 0);
  const fore = sheet ? SHEET.depth : REACHES + thicker + (open > 0 ? ROOM.before : 0);
  const tall = (Math.max(y0 + bh / 2, h - y0 - bh / 2) / cells + 0.01) * (1 + far / ROOM.eye);
  const corner = Math.hypot(H, D) / 2;
  const most = Math.ceil((Math.hypot(tall, Math.max(far, fore)) + corner) / Math.min(H, D));
  const out: [number, number, number][] = [];
  if (round) {
    const wide = (wideOf(lens) + 0.01) * (1 + far / ROOM.eye);
    const half = halvesOf(lens, W, H, D);
    const all = Math.ceil((Math.hypot(wide, tall, Math.max(far, fore)) + Math.hypot(W, H, D) / 2) / Math.min(H, D));
    for (let i = -all; i <= all; i += 1) for (let j = -all; j <= all; j += 1) for (let k = -all; k <= all; k += 1) {
      const [u, v, w] = turnedTo(lens, i * W, j * H, k * D);
      // (The middle is never more than half a block from the thing nearest it: so each is as near as that to its copy's place.)
      if (Math.abs(u) < wide + half[0] && Math.abs(v) < tall + half[1] && w < far + half[2] && w > -fore - half[2]) out.push([j * H, k * D, i * W]);
    }
    return out;
  }
  for (let j = -most; j <= most; j += 1) {
    for (let k = -most; k <= most; k += 1) {
      const [dy, dz] = [j * H, k * D];
      const [v, w] = [dy * c + dz * s, dz * c - dy * s];
      if (Math.abs(v) < tall + corner && w < far + corner && w > -fore - corner) out.push([dy, dz, 0]);
    }
  }
  return out;
}

/** The map's own that may be seen in a picture, packed; and which each is. */
let NEAR = { pack: new Float32Array(0), who: new Int32Array(0), v: new Float64Array(0), w: new Float64Array(0), y: new Float32Array(0), z: new Float32Array(0) };
/** Every copy round the block of every thing of a kind that shows in the picture, into the list of what was found; says how many that are. (`quick`: as the turning room needs them. The careful way, one at a time, makes the sheet, and counts for the checks.) */
function sweep(lens: Lens, swarm: Swarm, counts: boolean, part = 0, parts = 1, quick = false): number {
  if (swarm.from !== null) return sweepBoxes(lens, swarm, swarm.from, counts, part, parts, quick);
  if (lens.round) return sweepRound(lens, swarm);
  const { count, x, y, z, full, reach, luck, moves } = swarm;
  const { c, s, thicker, copies } = lens;
  const { x: mx, y: my, z: mz } = moves ?? noMoves(count);
  const at = moves === null ? 0 : lens.at;
  let n = 0;
  if (quick && moves === null) {
    // (First which of them may be seen at all in each copy: most are in none but one or two. Those are looked at as all the others are.)
    if (NEAR.pack.length < count * PACK * 4) NEAR = { pack: new Float32Array(count * PACK * 4), who: new Int32Array(count * 4), v: new Float64Array(count), w: new Float64Array(count), y: new Float32Array(count), z: new Float32Array(count) };
    const { pack, who, v: vs, w: ws, y: wrapY, z: wrapZ } = NEAR;
    // (Between what heights and depths they all lie: a copy that is wholly out of sight is passed over.)
    const least = [Infinity, -Infinity, Infinity, -Infinity];
    for (let i = 0; i < count; i += 1) {
      wrapY[i] = -H * Math.round((y[i] - lens.y) / H);
      wrapZ[i] = -D * Math.round((z[i] - lens.z) / D);
      const dy = y[i] + wrapY[i] - lens.y;
      const dz = z[i] + wrapZ[i] - lens.z;
      const [v, w] = [dy * c + dz * s, dz * c - dy * s];
      vs[i] = v;
      ws[i] = w;
      if (v < least[0]) least[0] = v;
      if (v > least[1]) least[1] = v;
      if (w < least[2]) least[2] = w;
      if (w > least[3]) least[3] = w;
    }
    const goes = REACHES + thicker + 1e-6;
    const [back, fore] = lens.open > 0 ? [goes + ROOM.far, goes + ROOM.before] : [goes, goes];
    const tall = Math.max(lens.y0 + lens.bh / 2, lens.h - lens.y0 - lens.bh / 2) / lens.cells + 2 / lens.cells;
    let many = 0;
    for (const [oy, oz] of copies) {
      const [v0, w0] = [oy * c + oz * s, oz * c - oy * s];
      if (w0 + least[3] < -fore || w0 + least[2] > back) continue;
      const edge = tall * (1 + Math.max(0, w0 + least[3]) / ROOM.eye);
      if (v0 + least[1] < -edge || v0 + least[0] > edge) continue;
      for (let i = 0; i < count; i += 1) {
        const w = w0 + ws[i];
        // (Written so that one with no place, taken by its hole, is passed over too.)
        if (!(w < back && w > -fore)) continue;
        const v = v0 + vs[i];
        if ((v < 0 ? -v : v) / (1 + (w > 0 ? w : 0) / ROOM.eye) > tall || (many + 1) * PACK > pack.length) continue;
        const k = many * PACK;
        pack[k] = x[i];
        pack[k + 1] = y[i];
        pack[k + 2] = z[i];
        pack[k + 3] = 0;
        // (Whole halves: nothing is lost by adding them here.)
        pack[k + 4] = wrapY[i] + oy;
        pack[k + 5] = wrapZ[i] + oz;
        pack[k + 6] = full[i];
        pack[k + 7] = reach[i];
        pack[k + 8] = luck[i];
        who[many] = i;
        many += 1;
      }
    }
    n = showMany({ ...lens, at: 1 }, pack, 0, many, lens.y, 0, lens.z, 0, 256, 0);
    for (let k = 0; k < n; k += 1) hitWho[k] = who[hitWho[k]];
    return n;
  }
  for (let k = 0; k < copies.length; k += 1) {
    for (let i = Math.floor((count * part) / parts); i < Math.floor((count * (part + 1)) / parts); i += 1) {
      const q = luck[i];
      const back = lens.sheet ? SHEET.depth : Math.max(reach[i], full[i] + backTo[q]) + thicker;
      const fore = lens.sheet ? -SHEET.depth : -Math.max(reach[i], full[i] + foreTo[q]) - thicker;
      const py = near(y[i] + at * my[i] - lens.y, H) + copies[k][0];
      const pz = near(z[i] + at * mz[i] - lens.z, D) + copies[k][1];
      const w = pz * c - py * s;
      if (w < back && w > fore) n = show(lens, i, x[i] + at * mx[i], py * c + pz * s, w, full[i], reach[i], q, counts, n);
    }
  }
  return n;
}

/** The same for things in no order, gone round: each looked for in every copy that is in sight. */
function sweepRound(lens: Lens, { count, x, y, z, full, reach, luck, moves }: Swarm): number {
  const { x: mx, y: my, z: mz } = moves ?? noMoves(count);
  const at = moves === null ? 0 : lens.at;
  const goes = REACHES + lens.thicker + 1e-6;
  const [back, fore] = lens.open > 0 ? [goes + ROOM.far, goes + ROOM.before] : [goes, goes];
  const tall = Math.max(lens.y0 + lens.bh / 2, lens.h - lens.y0 - lens.bh / 2) / lens.cells + 2 / lens.cells;
  const wide = wideOf(lens) + 2 / lens.cells;
  if (NEAR.pack.length < count * PACK * 4) NEAR = { pack: new Float32Array(count * PACK * 4), who: new Int32Array(count * 4), v: new Float64Array(count), w: new Float64Array(count), y: new Float32Array(count), z: new Float32Array(count) };
  const { pack, who } = NEAR;
  let many = 0;
  for (let i = 0; i < count; i += 1) {
    const [px, py, pz] = [x[i] + at * mx[i], y[i] + at * my[i], z[i] + at * mz[i]];
    const [wx, wy, wz] = [-W * Math.round((px - lens.x) / W), -H * Math.round((py - lens.y) / H), -D * Math.round((pz - lens.z) / D)];
    const [u0, v0, w0] = turnedTo(lens, px + wx - lens.x, py + wy - lens.y, pz + wz - lens.z);
    for (const [oy, oz, ox] of lens.copies) {
      const [du, dv, dw] = turnedTo(lens, ox, oy, oz);
      const w = w0 + dw;
      // (Written so that one with no place, taken by its hole, is passed over too.)
      if (!(w < back && w > -fore)) continue;
      const far = 1 + (w > 0 ? w : 0) / ROOM.eye;
      if (Math.abs(v0 + dv) / far > tall || Math.abs(u0 + du) / far > wide || (many + 1) * PACK > pack.length) continue;
      pack.set([px, py, pz, wx + ox, wy + oy, wz + oz, full[i], reach[i], luck[i]], many * PACK);
      who[many] = i;
      many += 1;
    }
  }
  const n = showMany({ ...lens, at: 1 }, pack, 0, many, lens.y, 0, lens.z, 0, 256, 0, lens.x, 0);
  for (let k = 0; k < n; k += 1) hitWho[k] = who[hitWho[k]];
  return n;
}

/** The same for things in boxes: a box out of sight is passed over, and one far off is looked into only as far as its light goes. */
function sweepBoxes(lens: Lens, swarm: Swarm, from: Int32Array, counts: boolean, part: number, parts: number, quick: boolean, note = false): number {
  const { x, y, z, full, reach, luck, moves } = swarm;
  const { x: mx, y: my, z: mz } = moves ?? noMoves(x.length);
  const at = moves === null ? 0 : lens.at;
  const { round, c, s, open, thicker, cells, copies } = lens;
  const pack = swarm.pack as Float32Array;
  const [sizeX, sizeY, sizeZ] = [W / BINS.x, H / BINS.y, D / BINS.z];
  // (From a box's middle to its corner; the farthest any thing's face is.)
  // (And a little more: some have gone out of their box since it was sorted.)
  const half = halvesOf(lens, sizeX, sizeY, sizeZ).map((v) => v + 0.003);
  const flat = Math.hypot(sizeY, sizeZ) / 2 + 0.003;
  const [corner, foot] = round ? [half[2], half[1]] : [flat, flat];
  const wide = wideOf(lens) + 2 / cells;
  const most = REACHES * (1 - EDGE);
  // (How far the window goes from the chart's middle, up or down.)
  const tall = Math.max(lens.y0 + lens.bh / 2, lens.h - lens.y0 - lens.bh / 2) / cells + 2 / cells;
  let n = 0;
  const boxes = from.length - 1;
  for (let box = Math.floor((boxes * part) / parts); box < Math.floor((boxes * (part + 1)) / parts); box += 1) {
    const [first, last] = [from[box], from[box + 1]];
    if (first === last) continue;
    const row = Math.floor(box / BINS.x);
    const xc = ((box % BINS.x) + 0.5) * sizeX;
    const yc = ((row % BINS.y) + 0.5) * sizeY;
    const zc = (Math.floor(row / BINS.y) + 0.5) * sizeZ - D / 2;
    const dx = near(xc - lens.x, W);
    const dy = near(yc - lens.y, H);
    const dz = near(zc - lens.z, D);
    for (let k = 0; k < copies.length; k += 1) {
      const py = dy + copies[k][0];
      const pz = dz + copies[k][1];
      const px = dx + copies[k][2];
      const [aside, down, deep] = round ? turnedTo(lens, px, py, pz) : [0, 0, 0];
      const w = round ? deep : pz * c - py * s;
      const least = Math.abs(w) - corner;
      // The strongest light anything in the box can have here, and so the last luck that shows.
      let light = least < REACHES + thicker && (!lens.only || lens.strips) ? 1 : 0;
      if (light === 1 && thicker > 0 && least > most) light = let_[Math.min(FALLS, ((least - most) * step) | 0)];
      if (open > 0) light = Math.max(light, lens.light * (w > 0 ? behind : before)[Math.min(FALLS, Math.max(0, ((least - most - thicker) * step) | 0))]);
      if (PUT.all && counts && least < REACHES + thicker) light = 1;
      if (lens.sheet) light = least < SHEET.depth ? 1 : 0;
      if (light <= LEAST) continue;
      const v = round ? down : py * c + pz * s;
      if ((Math.abs(v) - foot) / (1 + Math.max(0, w + corner) / ROOM.eye) > tall && !PUT.all) continue;
      if (round && (Math.abs(aside) - half[0]) / (1 + Math.max(0, w + corner) / ROOM.eye) > wide) continue;
      const until = light >= 1 ? 256 : light * (256 * SPARE);
      if (note) {
        addRun(yc, py, zc, pz, until, first, last, xc, px);
        continue;
      }
      if (quick || round) {
        n = showMany(lens, pack, first, last, yc, py, zc, pz, until, n, xc, px);
        continue;
      }
      for (let i = first; i < last; i += 1) {
        const q = luck[i];
        if (q >= until) break;
        const qy = py + (y[i] + at * my[i] - yc);
        const qz = pz + (z[i] + at * mz[i] - zc);
        const here = qz * c - qy * s;
        if (lens.sheet || (here < Math.max(reach[i], full[i] + backTo[q]) + thicker && here > -Math.max(reach[i], full[i] + foreTo[q]) - thicker)) n = show(lens, i, x[i] + at * mx[i], qy * c + qz * s, here, full[i], reach[i], q, counts, n);
      }
    }
  }
  return n;
}

const dwarfLut = new Uint32Array(INKS.left * INKS.burn);
const plainDwarf: Dwarfs = { is: new Uint8Array(1), seed: new Int32Array(1), phase: new Float32Array(1) };
/** The dust's dyes, as the laid threads have them: mostly blue, some rose. */
const GRAINS: readonly Parameters<typeof dye>[1][] = ['light-blue', 'royal-blue', 'orchid', 'royal-blue', 'orchid', 'light-blue', 'royal-blue', 'royal-blue'];

/** What a list of places is as a swarm, kept with it: what does not change from picture to picture. */
const SWARMS = new WeakMap<object, Swarm>();
function swarmOf(of: object, make: () => Swarm): Swarm {
  let had = SWARMS.get(of);
  if (had === undefined) SWARMS.set(of, (had = make()));
  return had;
}

/** Where a cut lies on the chart, in cells: how far along it the chart begins, across (`ox`) and down (`oy`), and where its own middle is, whole cells and all as WHOLE lays them. `ws`, `hs`: how wide and tall the universe is there. */
type Seat = { ox: number; oy: number; middle: number; ws: number; hs: number };
export function seatAt(cosmos: CyclicalState, x: number, y: number, { bw, bh, cells }: Chart): Seat {
  const k = spreadAt(cosmos.rails.f);
  // (THE DRAWING OUT is the map's: the room goes round as always, and has everything where it truly stands.)
  const view = goingRound(() => viewAt(bw, bh, { x, y, z: 1 / k }, k));
  const middle = fold(y * cells - view.oy - bh / 2 + view.hs / 2, view.hs) - view.hs / 2 + bh / 2;
  return { ox: view.ox, oy: y * cells - middle, ws: view.ws, hs: view.hs, middle };
}
/** Whether one has gone round at all: to be back where one began is as not to have gone. */
const gone = (b = 0): boolean => Math.abs(near(b, 2 * Math.PI)) > 1e-9;
/** The lens for a look at the universe, in this window. */
function lensOf(cosmos: CyclicalState, look: Look, chart: Chart, { w, h }: EngineEnv, sheet = false): Lens {
  const { x0, y0, bw, bh, cells } = chart;
  const { ox, ws, middle } = seatAt(cosmos, look.x, look.y, chart);
  const seen: Omit<Lens, 'copies'> = {
    at: look.at, c: Math.cos(look.a), s: Math.sin(look.a), round: gone(look.b), cb: Math.cos(look.b ?? 0), sb: Math.sin(look.b ?? 0), x: look.x, across: near(look.x * cells - ox - bw / 2, ws) + bw / 2, y: look.y, z: look.z, open: look.open, thicker: sheet ? 0 : look.thicker, light: sheet ? ROOM.light : look.open * (ROOM.light + ROOM.moving * look.moving),
    cells, ox, ws, middle, x0, y0, bw, bh, w, h, only: look.only, sheet, strips: x0 > 0 || y0 > 0 || x0 + bw < w || y0 + bh < h,
  };
  return { ...seen, copies: copiesOf(seen) };
}
/** All grains are at full light, and show, as far off as one another: one list for all of them. */
const GRAINS_ALL = [GRAIN.full, GRAIN.reach].map((far) => ({ far, list: new Float32Array(0) }));
function grainsAll(count: number, which: number): Float32Array {
  const all = GRAINS_ALL[which];
  if (all.list.length < count) all.list = new Float32Array(Math.ceil(count * 1.2)).fill(all.far);
  return all.list;
}
/** The dust as a swarm; the universe's own galaxies, each at its depth now; the block's. */
const dustSwarm = (dust: RoomDust): Swarm =>
  swarmOf(dust, () => {
    const count = dust.tint.length;
    return { moves: dust.moves ?? null, count, x: dust.x, y: dust.y, z: dust.z, full: grainsAll(count, 0), reach: grainsAll(count, 1), luck: dust.order.luck, pack: dust.pack ?? packed(count, dust.x, dust.y, dust.z, dust.moves ?? null, () => GRAIN.full, () => GRAIN.reach, dust.order.luck), from: dust.order.from };
  });
function ownSwarm({ rails: seen, cycle }: CyclicalState): Swarm {
  const rails = trueRails(seen);
  const { depth, reach, full } = standsOf(cycle);
  const own = swarmOf(cycle, () => ({ pack: null, moves: null, count: depth.length, x: rails.matterX, y: rails.matterY, z: new Float32Array(depth.length), full, reach, luck: Uint8Array.from(depth, (_, i) => Math.imul(i, 0x9e3779b1) >>> 24), from: null }));
  // (One falling into its hole goes to its hole's depth.)
  for (let i = 0; i < own.count; i += 1) {
    const left = cycle.swallow[i] - rails.t;
    own.z[i] = rails.matterIn[i] === 1 ? NaN : left < FALL && cycle.by[i] === BY_HOLE ? depth[i] * clamp01(left / FALL) : depth[i];
  }
  return { ...own, x: rails.matterX, y: rails.matterY };
}
const blockSwarm = (places: BlockPlaces, order: Order): Swarm =>
  swarmOf(places, () => ({ moves: places.moves ?? null, count: places.count, x: places.x, y: places.y, z: places.z, full: places.full ?? places.reach.map(fullOf), reach: places.reach, luck: order.luck, pack: places.pack ?? packed(places.count, places.x, places.y, places.z, places.moves ?? null, (i) => fullOf(places.reach[i]), (i) => places.reach[i], order.luck), from: order.from }));
/** The dwarfs' inks, for the block's galaxies. */
function dwarfInks(matterLut: Uint32Array): void {
  for (let t = 0; t < dwarfLut.length; t += 1) dwarfLut[t] = dwarfInk(matterLut[t], plainDwarf, 0, (t >> 3) / (INKS.left - 1), (t & 7) / (INKS.burn - 1), 0, 0, true);
}

/** The map's own, for one picture: they burn on from one to the next. */
let OWN_INKS = new Uint32Array(0);
/** Each thing's ink as already mixed, kept while what it is mixed from is the same (`of`: the inks and the ground). */
type Mixed = { inks: Uint32Array; of: Uint32Array; /** So many of them are mixed for certain, from the first on. */ upTo: number };
const MIXED = new WeakMap<object, Mixed>();
function mixedOf(key: object, count: number, from: ArrayLike<number>, floor: number): Mixed {
  let had = MIXED.get(key);
  let same = had !== undefined && had.of.length === from.length + 1 && had.of[from.length] === floor;
  for (let k = 0; same && k < from.length; k += 1) same = (had as Mixed).of[k] === from[k];
  if (!same || had === undefined) {
    had = { inks: new Uint32Array(count), of: Uint32Array.from({ length: from.length + 1 }, (_, k) => (k === from.length ? floor : from[k])), upTo: 0 };
    MIXED.set(key, had);
  }
  return had;
}
/** How strong a grain is besides, by its tint. */
const STRONG = Float64Array.from({ length: 256 }, (_, tint) => 0.45 + 0.55 * (tint / 255));
/** An answer as the kernel takes it: the galaxies and the grains, with their inks mixed up to `share` of them (all: 1). */
function kindsOf(places: BlockPlaces, order: Order, dust: RoomDust | null, matterLut: Uint32Array, dyes: readonly number[], floor: number, share = 1): [Kind, Kind | null] {
  const mixed = mixedOf(places, places.count, matterLut, floor);
  // (One or two more than its share: the kernel counts its parts for itself.)
  const to = share >= 1 ? places.count : Math.min(places.count, Math.ceil(places.count * share) + 2);
  for (; mixed.upTo < to; mixed.upTo += 1) if (mixed.inks[mixed.upTo] === 0) mixed.inks[mixed.upTo] = blockInk(places, mixed.upTo, matterLut, floor);
  const galaxies: Kind = { count: places.count, pack: blockSwarm(places, order).pack as Float32Array, inks: mixed.inks, tint: null };
  if (dust === null) return [galaxies, null];
  const grains = mixedOf(dust, dust.tint.length, dyes, 0);
  for (; grains.upTo < dust.tint.length; grains.upTo += 1) grains.inks[grains.upTo] = dyes[dust.tint[grains.upTo] & 7];
  return [galaxies, { count: dust.tint.length, pack: dustSwarm(dust).pack as Float32Array, inks: grains.inks, tint: dust.tint }];
}
/** An answer that waits for its moment made ready, a part of so many: its inks mixed, and all of it brought to the kernel. When it comes nothing of that is left to do. */
export function makeReady(places: BlockPlaces, order: Order, dust: RoomDust | null, cosmos: CyclicalState, palette: Palette, env: EngineEnv, part: number, parts: number): void {
  const ground = env.ground ?? 0;
  const floor = ground === 0 ? pixel(0, 0, 0) : ground;
  webColours(cosmos, palette, ground);
  dwarfInks(cosmos.matterLut);
  const [galaxies, grains] = kindsOf(places, order, dust, cosmos.matterLut, GRAINS.map((name) => dye(palette, name)), floor, (part + 1) / parts);
  bringPart(places, galaxies, parts);
  if (dust !== null && grains !== null) bringPart(dust, grains, parts);
}
/** A galaxy of the block's ink, its light against the ground. (`dwarfInks` first.) */
function blockInk(places: BlockPlaces, i: number, matterLut: Uint32Array, floor: number): number {
  const plain = (places.kind[i] === 0 ? dwarfLut : matterLut)[places.ink[i]];
  return places.light[i] === 255 ? plain : mix(floor, plain, places.light[i] / 255);
}

/** The room painted by the kernel (`block-turned.ts`), all but the map's own galaxies, whose inks are other ones each picture; false: it can't, and nothing is lost. */
function turnRoom(room: Room, lens: Lens, things: Things, own: Swarm, dwarfs: Dwarfs, palette: Palette, floor: number): boolean {
  const { cosmos, dust } = things;
  const [places, order] = [things.places as BlockPlaces, things.order as Order];
  if (order.from === null || (dust !== null && dust.order.from === null)) return false;
  const cells = lens.w * lens.h;
  const turned = roomTurned(cells, Math.max(places.count, dust?.tint.length ?? 0), STRONG, { behind, before, lets: let_, back: backTo, fore: foreTo });
  if (turned === null) return false;
  const [galaxies, grains] = kindsOf(places, order, dust, cosmos.matterLut, GRAINS.map((name) => dye(palette, name)), floor);
  const { round, cb, sb, across, c, s, at, open, thicker, cells: scale, x0, y0, bw, bh, ws, light, middle, ox, w, h } = lens;
  const through = [c, s, at, open, thicker, scale, x0, y0, bw, bh, ws, light, middle, ox, ROOM.eye, step, LEAST, 256 * SPARE, w, h, round ? 1 : 0, cb, sb, across];
  const kind = (of: object, swarm: Swarm, its: Kind, by: number): boolean => {
    startRuns();
    sweepBoxes(lens, swarm, swarm.from as Int32Array, false, 0, 1, true, true);
    return turnRuns(of, its, through, by, floor);
  };
  if (dust !== null && grains !== null && open > 0 && !kind(dust, dustSwarm(dust), grains, ROOM.dust * open)) return false;
  paintFound(sweep(lens, own, true, 0, 1, true), { ...turned, w, h }, OWN_INKS, (i) => inkOf(cosmos, i, null, 0, dwarfs), null, 1, floor);
  if (!kind(places, blockSwarm(places, order), galaxies, 1)) {
    // (Too much for it: the plain way starts afresh.)
    OWN_INKS.fill(0);
    return false;
  }
  room.best.set(turned.best);
  room.ink.set(turned.ink);
  return true;
}

/** The room painted into `room`, for a look at it. */
export function paintRoom(room: Room, things: Things, look: Look, chart: Chart, palette: Palette, env: EngineEnv): void {
  const { cosmos, places, order, dust } = things;
  const { w, h } = env;
  if (room.best.length !== w * h) Object.assign(room, { best: new Float32Array(w * h), ink: new Uint32Array(w * h), w, h });
  else {
    room.best.fill(0);
    room.ink.fill(0);
  }
  PUT.is = PUT.light = PUT.room = 0;
  const lens = lensOf(cosmos, look, chart, env);
  reaches(lens.light);
  const ground = env.ground ?? 0;
  const floor = ground === 0 ? pixel(0, 0, 0) : ground;
  webColours(cosmos, palette, ground);
  // (The careful way counts for the checks.)
  const quick = !look.only && !PUT.all;

  const { matterLut } = cosmos;
  dwarfInks(matterLut);
  const dwarfs = dwarfsOf(cosmos.cycle);
  const own = ownSwarm(cosmos);
  if (OWN_INKS.length < own.count) OWN_INKS = new Uint32Array(own.count);
  OWN_INKS.fill(0);
  if (quick && places !== null && order !== null && turnRoom(room, lens, things, own, dwarfs, palette, floor)) return;

  // The dust of the threads first: any galaxy is stronger.
  if (dust !== null && look.open > 0) {
    const dyes = GRAINS.map((name) => dye(palette, name));
    paintFound(sweep(lens, dustSwarm(dust), false, 0, 1, quick), room, mixedOf(dust, dust.tint.length, dyes, 0).inks, (i) => dyes[dust.tint[i] & 7], dust.tint, ROOM.dust * look.open, floor);
  }
  // The map's own, in the very ink the map has for each.
  paintFound(sweep(lens, own, true, 0, 1, quick), room, OWN_INKS, (i) => inkOf(cosmos, i, null, 0, dwarfs), null, 1, floor);
  // The block's.
  if (places === null || order === null) return;
  const inkOfBlock = (i: number): number => blockInk(places, i, matterLut, floor);
  paintFound(sweep(lens, blockSwarm(places, order), true, 0, 1, quick), room, mixedOf(places, places.count, matterLut, floor).inks, inkOfBlock, null, 1, floor);
}

/** For each cell: how far beyond the cut's face its one thing is (behind it above 0, before it under; Infinity: nothing), its luck, its ink, its strength (0 to 255), by how much let in it can first be seen, and that thing's own moment in the two seconds (0 to 255). */
type Layer = { deep: Float32Array; first: Float32Array; ink: Uint32Array; luck: Uint8Array; much: Uint8Array; when: Uint8Array };
const newLayer = (n: number): Layer => ({ deep: new Float32Array(n).fill(Infinity), first: new Float32Array(n).fill(Infinity), ink: new Uint32Array(n), luck: new Uint8Array(n), much: new Uint8Array(n), when: new Uint8Array(n) });
/**
 * All that lies off the first cut, as a list: where each is across and down (cells, unmoved), how its distance draws it together, how far all that goes till
 * `to`, its `rank` (which of two on a cell has it: the one that can be seen by less let in), and the rest as in a layer. The map can be slid, and near and far
 * then go by different ways: what stood behind another comes out. So it is all kept, and laid anew for each place: that is quick, for nothing about any of them
 * has to be worked out again, and they stand in `SIXTHS`, by their own moments, and in each from the top of the universe to its foot (`from`: where each of the
 * `ROWS` of each sixth begins): so what is laid one after another lies side by side in the picture, and the machine need not wait for its memory at each.
 * Each is `WORDS` numbers side by side in `of` (`bits`: the same memory, as whole numbers).
 */
type List = { count: number; /** How many cells the universe is high. */ tall: number; f: number; to: number; of: Float32Array; bits: Uint32Array; from: Int32Array };
const newList = (n: number): List => {
  const of = new Float32Array(n * WORDS);
  return { count: 0, tall: 1, f: 0, to: 0, of, bits: new Uint32Array(of.buffer), from: new Int32Array(SIXTHS * ROWS + 1) };
};
/** X, Y, how it is drawn together, how far these three go, its rank, how deep; its ink, and its luck, strength and moment (a byte each). */
const WORDS = 10;
/** The universe's height in so many rows; and the things in sixths, by their own moments (`when`). */
const ROWS = 160;
const binOf = (when: number, y: number, tall: number): number => (when % SIXTHS) * ROWS + Math.min(ROWS - 1, Math.max(0, ((y / tall) * ROWS) | 0));

/** The cells going over from one sheet to the next: which, in the order of their moments (`from`: where each of the 256 moments begins), how many moments are done, and from when to when. */
type Over = { on: boolean; cells: Int32Array; from: Int32Array; done: number; start: number; end: number };

/** How far on its way a thing heard of at `f` is `now`, if it goes on to `to` (a little past it, when the next answer is late). */
export const onWay = (now: number, f: number, to: number): number => (to > f ? Math.min(2, Math.max(0, (now - f) / (to - f))) : 0);

/**
 * ONE SHEET FOR EVERY THICKNESS: what lies off the cut, for one place and angle. `is`: as it is shown; `goal`: what it is going over to (`over`); `stars`, `mist`:
 * the next one, in the making; `part`: how far; `ready`: whether `is` is of the place and angle asked for now. `laid`: its colours with so much let in, kept
 * while that is the same (`laidOf`), and what they were mixed by (`dyes`). Of the first cut: `list` as last made, `next` in the making, `seat` where the cut
 * lay when it was laid, `wants`: the goal is still to be laid.
 */
export type Sheet = { w: number; h: number; is: Layer; goal: Layer; stars: Layer; mist: Layer; part: number; ready: boolean; laid: Uint32Array; laidOf: string; dyes: Dyes; over: Over; list: List; /** As found, and in order. */ found: List; next: List; /** While it is slid: what was found to be seen, by sixths, and which is next. */ slid: Slid | null; sliding: boolean; sixth: number; /** The hand has let go: how much of it is laid since. */ resting: number; seat: Seat | null; /** It was just laid, or set going over: enough for one picture. */ busy: boolean; /** Of colours that change little by little half the cells are done a picture: which half is next, and what the last was done for. */ half: number; halfOf: string; wants: boolean; /** ... and how many sixths of it are laid, for where on their way (`goalOn`). */ laidGoal: number; goalOn: number; /** By how much let in the last of those laid can be seen. */ upTo: number };
export const newSheet = (): Sheet => ({
  w: 0, h: 0, is: newLayer(0), goal: newLayer(0), stars: newLayer(0), mist: newLayer(0), part: 0, ready: false, laid: new Uint32Array(0), laidOf: '', dyes: { lights: new Float32Array(2 * DEPTHS + 1), thicker: 0, open: 0, floor: 0, strips: false },
  over: { on: false, cells: new Int32Array(0), from: new Int32Array(257), done: 0, start: 0, end: 0 }, list: newList(0), found: newList(0), next: newList(0), slid: null, sliding: false, sixth: 0, resting: 0, seat: null, laidGoal: 0, goalOn: 1, busy: false, half: 0, halfOf: '', wants: false, upTo: 0,
});

/** From `now` on the sheet goes over to its goal, cell by cell, in `span`. */
function goOver(sheet: Sheet, now: number, span: number): void {
  const { is, goal, over } = sheet;
  const size = is.deep.length;
  if (over.cells.length < size) over.cells = new Int32Array(size);
  const { from, cells } = over;
  from.fill(0);
  // (By what comes there; where nothing does, by what goes. So a thing that crosses into the next cell goes out here and up there in the same picture.)
  for (let i = 0; i < size; i += 1) if (goal.deep[i] !== Infinity) from[goal.when[i] + 1] += 1;
  else if (is.deep[i] !== Infinity) from[is.when[i] + 1] += 1;
  for (let k = 0; k < 256; k += 1) from[k + 1] += from[k];
  const at = from.slice();
  for (let i = 0; i < size; i += 1) if (goal.deep[i] !== Infinity) cells[at[goal.when[i]]++] = i;
  else if (is.deep[i] !== Infinity) cells[at[is.when[i]]++] = i;
  Object.assign(over, { on: true, done: 0, start: now, end: now + span });
}
/** Those whose moment has come since the last picture. */
function goOn(sheet: Sheet, now: number): void {
  const { is, goal, over, laid } = sheet;
  if (!over.on) return;
  const until = now >= over.end ? 256 : Math.max(0, Math.floor(((now - over.start) / (over.end - over.start)) * 256));
  for (let k = over.from[over.done]; k < over.from[Math.max(over.done, until)]; k += 1) {
    const i = over.cells[k];
    is.deep[i] = goal.deep[i];
    is.first[i] = goal.first[i];
    is.ink[i] = goal.ink[i];
    is.luck[i] = goal.luck[i];
    is.much[i] = goal.much[i];
    is.when[i] = goal.when[i];
    if (sheet.laidOf !== '') laid[i] = dyeCell(is, i, sheet.dyes);
  }
  over.done = Math.max(over.done, until);
  over.on = over.done < 256;
}
const WHEN = 0x85ebca6b;
const whenOf = (id: number): number => Math.imul(id, WHEN) >>> 24;

/** Everything found by the last sweep, each on its cell unless something is there that comes first. */
function settle(n: number, { deep, first, ink, luck, much, when }: Layer, lucks: Uint8Array, inkOfOne: (i: number) => number, muchOfOne: (i: number) => number, whenOfOne: (i: number) => number): void {
  for (let h = 0; h < n; h += 1) {
    const i = hitWho[h];
    const cell = hitCell[h];
    const d = hitDeep[h];
    const q = lucks[i];
    if (!everSeen(d, q)) continue;
    const comes = d > 0 ? Math.max(0, d - backTo[q]) : Math.max(0, -d - foreTo[q]);
    // (Two that can be seen from the start: the nearer to the cut.)
    if (comes > first[cell] || (comes === first[cell] && Math.abs(d) >= Math.abs(deep[cell]))) continue;
    first[cell] = comes;
    deep[cell] = d;
    ink[cell] = inkOfOne(i);
    luck[cell] = q;
    much[cell] = muchOfOne(i);
    when[cell] = whenOfOne(i);
  }
}

/**
 * Makes the next sheet a part further, for the end of the answer's moves (`look.at` 1); or all of it at once, for now (`whole`). Once it is done, and the last
 * one has gone over, it is the new goal, and then it says so. `first`: of the first cut, off which none of the map's own stand. `things`: the same from the
 * first part to the last.
 */
export function growSheet(sheet: Sheet, things: Things, look: Look, chart: Chart, palette: Palette, env: EngineEnv, whole: boolean, first: boolean): boolean {
  const { cosmos, places, order, dust } = things;
  if (places === null || order === null) return false;
  const now = cosmos.rails.f;
  const size = env.w * env.h;
  if (sheet.w !== env.w || sheet.h !== env.h) Object.assign(sheet, { w: env.w, h: env.h, is: newLayer(size), goal: newLayer(size), stars: newLayer(size), mist: newLayer(size), part: 0, ready: false, laid: new Uint32Array(size), laidOf: '', seat: null });
  if (whole || !sheet.ready) sheet.over.on = sheet.wants = false;
  if (whole) sheet.part = 0;
  // (Made, and waiting for the last one to have gone over.)
  const parts = first ? SHEET.parts + SHEET.sorts : SHEET.parts;
  if (sheet.part === parts) return !sheet.over.on && !sheet.wants && sheet.resting === 0 && takeNext(sheet, things, now, false, first);
  reaches(ROOM.light);
  const ground = env.ground ?? 0;
  const floor = ground === 0 ? pixel(0, 0, 0) : ground;
  webColours(cosmos, palette, ground);
  dwarfInks(cosmos.matterLut);
  const dyes = GRAINS.map((name) => dye(palette, name));
  const inkOfBlock = (i: number): number => {
    const plain = (places.kind[i] === 0 ? dwarfLut : cosmos.matterLut)[places.ink[i]];
    return places.light[i] === 255 ? plain : mix(floor, plain, places.light[i] / 255);
  };
  const muchOfDust = (tint: number): number => Math.round(255 * ROOM.dust * (0.45 + 0.55 * (tint / 255)));
  const block = blockSwarm(places, order);
  const grains = dust === null ? null : dustSwarm(dust);
  const whenOfBlock = (i: number): number => whenOf(places.cell[i]);
  const whenOfDust = (i: number): number => whenOf((dust as RoomDust).tint[i] * 256 + (dust as RoomDust).order.luck[i]);
  const lens = first ? null : lensOf(cosmos, { ...look, at: whole ? onWay(now, things.f, things.to) : 1 }, chart, env, true);
  const dwarfs = first ? null : dwarfsOf(cosmos.cycle);
  if (sheet.part === 0 && first) emptyList(sheet, block.count + (grains?.count ?? 0), things, H * chart.cells);
  do {
    if (lens === null && sheet.part >= SHEET.parts) sortList(sheet, sheet.part - SHEET.parts);
    else if (lens === null) {
      growList(sheet, block, 0, chart.cells, inkOfBlock, () => 255, whenOfBlock);
      // (A grain keeps a cell from a galaxy that comes much later.)
      if (dust !== null && grains !== null) growList(sheet, grains, SHEET.mist, chart.cells, (i) => dyes[dust.tint[i] & 7], (i) => muchOfDust(dust.tint[i]), whenOfDust);
    } else {
      if (sheet.part === 0) for (const layer of [sheet.stars, sheet.mist]) {
        layer.deep.fill(Infinity);
        layer.first.fill(Infinity);
      }
      const own = ownSwarm(cosmos);
      settle(sweep(lens, own, false, sheet.part, SHEET.parts), sheet.stars, own.luck, (i) => inkOf(cosmos, i, null, 0, dwarfs), () => 255, whenOf);
      settle(sweep(lens, block, false, sheet.part, SHEET.parts), sheet.stars, block.luck, inkOfBlock, () => 255, whenOfBlock);
      if (dust !== null && grains !== null) settle(sweep(lens, grains, false, sheet.part, SHEET.parts), sheet.mist, dust.order.luck, (i) => dyes[dust.tint[i] & 7], (i) => muchOfDust(dust.tint[i]), whenOfDust);
    }
    sheet.part += 1;
  } while (whole && sheet.part < parts);
  if (sheet.part < parts) return false;
  if (!first) {
    // The two laid together: a cell is one thing's for good, whatever is let in.
    const { stars, mist } = sheet;
    for (let i = 0; i < size; i += 1) {
      if (!(mist.first[i] + SHEET.mist < stars.first[i])) continue;
      stars.deep[i] = mist.deep[i];
      stars.first[i] = mist.first[i];
      stars.ink[i] = mist.ink[i];
      stars.luck[i] = mist.luck[i];
      stars.much[i] = mist.much[i];
      stars.when[i] = mist.when[i];
    }
  }
  return !sheet.over.on && !sheet.wants && sheet.resting === 0 && takeNext(sheet, things, now, whole || !sheet.ready, first);
}
/** The sheet just made is what is shown, at once, or what it goes over to. */
function takeNext(sheet: Sheet, things: Things, now: number, atOnce: boolean, first: boolean): boolean {
  sheet.part = 0;
  if (first) Object.assign(sheet, { list: sheet.next, next: sheet.list, ready: true }, atOnce ? { seat: null } : { wants: true, laidGoal: 0 });
  else if (atOnce) Object.assign(sheet, { is: sheet.stars, stars: sheet.is, ready: true, laidOf: '' });
  else {
    Object.assign(sheet, { goal: sheet.stars, stars: sheet.goal });
    goOver(sheet, now, things.to - things.f);
  }
  return true;
}

function emptyList(sheet: Sheet, most: number, { f, to }: Things, tall: number): void {
  if (sheet.found.of.length < most * WORDS) Object.assign(sheet, { found: newList(Math.ceil(most * 1.1)) });
  if (sheet.next.of.length < sheet.found.of.length) sheet.next = newList(sheet.found.of.length / WORDS);
  Object.assign(sheet.found, { count: 0, tall, f, to });
  sheet.found.from.fill(0);
}
/** A part of the next list. */
function growList({ found, part }: Sheet, { count, x, y, z, full, reach, luck, moves }: Swarm, behindStars: number, cells: number, inkOfOne: (i: number) => number, muchOfOne: (i: number) => number, whenOfOne: (i: number) => number): void {
  const { x: mx, y: my, z: mz } = moves ?? noMoves(count);
  const { of, bits, from } = found;
  for (let i = Math.floor((count * part) / SHEET.parts); i < Math.floor((count * (part + 1)) / SHEET.parts); i += 1) {
    const w = near(z[i], D);
    const off = w < 0 ? -w : w;
    // (What is on the cut the map has.)
    if (off < reach[i] || off > SHEET.depth || (found.count + 1) * WORDS > of.length) continue;
    const d = w > 0 ? off - full[i] : full[i] - off;
    const q = luck[i];
    if (!everSeen(d, q)) continue;
    const at = found.count * WORDS;
    found.count += 1;
    const p = 1 / (1 + d / ROOM.eye);
    const rank = Math.fround(Math.max(0, d > 0 ? d - backTo[q] : -d - foreTo[q]) + behindStars + Math.abs(d) * 1e-4);
    of[at] = x[i] * cells;
    of[at + 1] = y[i] * cells;
    of[at + 2] = p;
    of[at + 3] = mx[i] * cells;
    of[at + 4] = my[i] * cells;
    of[at + 5] = 1 / (1 + (d + mz[i]) / ROOM.eye) - p;
    of[at + 6] = rank;
    of[at + 7] = d;
    bits[at + 8] = inkOfOne(i);
    bits[at + 9] = q | (muchOfOne(i) << 8) | (whenOfOne(i) << 16);
    from[binOf(whenOfOne(i), of[at + 1], found.tall) + 1] += 1;
  }
}
/** What was found put in order, a part of it. */
function sortList({ found, next }: Sheet, part: number): void {
  if (part === 0) {
    Object.assign(next, { count: found.count, tall: found.tall, f: found.f, to: found.to });
    for (let k = 0; k < SIXTHS * ROWS; k += 1) found.from[k + 1] += found.from[k];
    next.from.set(found.from);
  }
  // (`found.from` runs on as they are put; `next.from` stays.)
  const { bits, of, from } = found;
  const { bits: out } = next;
  for (let i = Math.floor((found.count * part) / SHEET.sorts); i < Math.floor((found.count * (part + 1)) / SHEET.sorts); i += 1) {
    const at = i * WORDS;
    const bin = binOf((bits[at + 9] >>> 16) & 255, of[at + 1], found.tall);
    const to = from[bin] * WORDS;
    from[bin] += 1;
    for (let k = 0; k < WORDS; k += 1) out[to + k] = bits[at + k];
  }
}

/** The list laid on the cells of `layer`, for where the first cut lies now, each thing `on` so far on its way. It goes round: whatever leaves at a side comes in at the other, as near or as far as it is. */
function layList({ list, w, h }: Sheet, { deep, first, ink, luck, much, when }: Layer, seat: Seat, { x0, y0, bw, bh }: Chart, on: number, sixth = -1): void {
  // (All of it, or a sixth: the first of them wipes what was there.)
  if (sixth <= 0) {
    first.fill(Infinity);
    deep.fill(Infinity);
  }
  const [cx, cy] = [bw / 2 + x0, bh / 2 + y0];
  const [ax, ay] = [seat.ox + bw / 2, seat.oy + bh / 2];
  const { of, bits } = list;
  const [start, end] = sixth < 0 ? [0, list.count] : [list.from[sixth * ROWS], list.from[(sixth + 1) * ROWS]];
  for (let i = start * WORDS; i < end * WORDS; i += WORDS) {
    const rank = of[i + 6];
    const p = of[i + 2] + on * of[i + 5];
    const wide = seat.ws * p;
    const tall = seat.hs * p;
    let fy = (of[i + 1] + on * of[i + 4] - ay) * p + cy;
    fy -= Math.floor(fy / tall) * tall;
    let from = (of[i] + on * of[i + 3] - ax) * p + cx;
    from -= Math.floor(from / wide) * wide;
    for (; fy < h; fy += tall) {
      const row = (fy | 0) * w;
      for (let fx = from; fx < w; fx += wide) {
        const at = row + (fx | 0);
        if (rank >= first[at]) continue;
        const rest = bits[i + 9];
        first[at] = rank;
        deep[at] = of[i + 7];
        ink[at] = bits[i + 8];
        luck[at] = rest & 255;
        much[at] = (rest >>> 8) & 255;
        when[at] = (rest >>> 16) & 255;
      }
    }
  }
}
/**
 * WHILE THE MAP IS SLID it is another picture each time, and what costs is not to place the things but to find which can be seen, and in what colour. That hardly
 * changes from one picture to the next. So it is found anew for a sixth of them in each picture (`findSixth`), and all that were found are placed anew, each
 * exactly where it is (`placeFound`): near ones go by faster than far ones.
 */
function findSixth({ list, dyes: { lights, open, floor } }: Sheet, slid: Slid, sixth: number, upTo: number, on: number): void {
  const { of, bits, from } = list;
  const [first, end] = [from[sixth * ROWS], from[(sixth + 1) * ROWS]];
  const { x, y, p, rank: ranks, ink } = slid.found[sixth];
  const r = floor & 255;
  const g = (floor >>> 8) & 255;
  const b = (floor >>> 16) & 255;
  const lucks = 256 * SPARE;
  let at = 0;
  for (let i = first * WORDS; i < end * WORDS; i += WORDS) {
    const rank = of[i + 6];
    if (rank > upTo) continue;
    const rest = bits[i + 9];
    const light = lights[(of[i + 7] * byDepth + DEPTHS + 0.5) | 0];
    // (Not seen yet at this depth. A galaxy keeps the grains of dust from its cell even so, once the hand rests; while it slides that is not asked: some four cells in a thousand.)
    if (light <= LEAST || (light < 1 && (rest & 255) >= light * lucks)) continue;
    const much = (rest >>> 8) & 255;
    const v = bits[i + 8];
    const part = much === 255 ? light : light * open * (much / 255);
    x[at] = of[i] + on * of[i + 3];
    y[at] = of[i + 1] + on * of[i + 4];
    p[at] = of[i + 2] + on * of[i + 5];
    ranks[at] = rank;
    ink[at] = (0xff000000 | ((b + (((v >>> 16) & 255) - b) * part + 0.5) << 16) | ((g + (((v >>> 8) & 255) - g) * part + 0.5) << 8) | (r + ((v & 255) - r) * part + 0.5)) >>> 0;
    at += 1;
  }
  slid.found[sixth].count = at;
}

/** The light of a thing so far beyond the cut's face (`d`, either way), with so much let in on either side: it only ever rises as more is. */
function lightAt(d: number, thicker: number, open: number): number {
  const far = d < 0 ? -d : d;
  if (far === 0) return 1;
  const rests = let_[Math.min(FALLS, (far * step) | 0)];
  const soft = EDGE * HALF_CUT;
  const on = thicker >= far ? 1 : thicker > far - soft && thicker > 0 ? 1 - (far - thicker) / soft : 0;
  const beyond = far - thicker;
  const lit = beyond > 0 ? open * ROOM.light * (d > 0 ? behind : before)[Math.min(FALLS, (beyond * step) | 0)] : 0;
  return Math.max(on * rests, Math.min(rests, lit));
}
/** What a sheet's colours are mixed by: `lightAt` for every depth it has, how far the room is open, the ground, and whether there are strips beside the chart. */
type Dyes = { lights: Float32Array; thicker: number; open: number; floor: number; strips: boolean };
const DEPTHS = 2048;

/** Past the chart's edges the block goes on, in place of the chart going round: that is taken away first. */
export function clearStrips({ x0, y0, bw, bh }: Chart, pixels: Uint32Array, { w, h }: EngineEnv): void {
  if (x0 <= 0 && y0 <= 0 && x0 + bw >= w && y0 + bh >= h) return;
  for (let y = 0; y < h; y += 1) {
    if (y < y0 || y >= y0 + bh) {
      pixels.fill(0, y * w, (y + 1) * w);
      continue;
    }
    if (x0 > 0) pixels.fill(0, y * w, y * w + x0);
    if (x0 + bw < w) pixels.fill(0, y * w + x0 + bw, (y + 1) * w);
  }
}

/** What the sheet's colours are mixed by with so much let in. */
function setDyes({ dyes }: Sheet, thicker: number, open: number, ground: number, strips: boolean): void {
  Object.assign(dyes, { thicker, open, floor: ground === 0 ? pixel(0, 0, 0) : ground, strips });
  for (let k = -DEPTHS; k <= DEPTHS; k += 1) dyes.lights[k + DEPTHS] = lightAt((k / DEPTHS) * SHEET.depth, thicker, open);
}
/** The sheet's colours: all, or every second one from `from` on. */
function dyeSheet({ is, laid, dyes }: Sheet, from = 0, by = 1): void {
  const { deep } = is;
  for (let i = from; i < laid.length; i += by) laid[i] = deep[i] === Infinity ? 0 : dyeCell(is, i, dyes);
}
const byDepth = DEPTHS / SHEET.depth;
function dyeCell({ deep, ink, luck, much }: Layer, i: number, { lights, open, floor, strips }: Dyes): number {
  const d = deep[i];
  // (On the cut itself: the map has it, but not in a strip.)
  if (d === Infinity || (d === 0 && !strips)) return 0;
  const light = lights[(d * byDepth + DEPTHS + 0.5) | 0];
  if (light <= LEAST || (light < 1 && luck[i] >= light * (256 * SPARE))) return 0;
  const part = much[i] === 255 ? light : light * open * (much[i] / 255);
  const v = ink[i];
  const r = floor & 255;
  const g = (floor >>> 8) & 255;
  const b = (floor >>> 16) & 255;
  return (0xff000000 | ((b + (((v >>> 16) & 255) - b) * part + 0.5) << 16) | ((g + (((v >>> 8) & 255) - g) * part + 0.5) << 8) | (r + ((v & 255) - r) * part + 0.5)) >>> 0;
}

/**
 * HOW MUCH DEPTH A PICTURE BEARS, read in the picture itself (Luke, 2026-12-24, of what letting more in brings: "much more structure depth and beauty"; and
 * not by a button, nor too much of it). The map alone says which places are threads, its brightest quarter, and which are hollows, its darkest. As more is let in
 * both gain light: first the threads far more, for behind a thread there is often more of it; then both alike, and the hollows only go grey. So
 *   `turn`: as long as another cut still takes threads and hollows farther apart. While it turns, depth is what one looks at.
 *   `rest`: as long as it does so and the hollows stay black as well: that distance, times how much darker than a thread a hollow still is. (By their light: many faint
 *           specks are less than a few bright ones.)
 * Where it is crowded both come out lower by themselves. In thicknesses, as `laySheet` has them. `map`: the picture before anything is laid under it.
 */
export type Bears = { rest: number; turn: number };
export const MEASURE = { tile: 12, /** Thicknesses tried: so many to a cut. */ tries: 4, depths: 96, lucks: 16, /** Another cut must bring so much more (a share), or it is enough; `ahead`: or two must bring twice that, or three: a small dip is no end. */ pays: 0.01, ahead: 3 };
/** The reading of it, a little in every picture (it is asked for once in two seconds, and all at once it would be the longest picture of them): `row`, `step`: how far; `bears`: what came out, once it is done. */
export type DepthRead = { row: number; step: number; tiles: Float64Array; side: Int8Array | null; light: [number, number]; bright: Float64Array; curve: { thicker: number; apart: number; black: number }[]; bears: Bears | null };
const READ = { /** Rows of tiles in a picture. */ rows: 3, /** Thicknesses in a picture. */ steps: 6 };
export function readDepth(had: DepthRead | null, { is: { deep, ink, luck, much } }: Sheet, map: Uint32Array, env: EngineEnv, most: number, whole: boolean): DepthRead {
  const { w, h } = env;
  const { tile, tries, depths, lucks } = MEASURE;
  const steps = Math.round(most / HALF_CUT) * tries + 1;
  const [cols, rows] = [Math.floor(w / tile), Math.floor(h / tile)];
  const floor = lightOf(env.ground === undefined || env.ground === 0 ? pixel(0, 0, 0) : env.ground);
  const read: DepthRead = had ?? { row: 0, step: 0, tiles: new Float64Array(cols * rows), side: null, light: [0, 0], bright: new Float64Array(2 * (2 * depths + 1) * lucks), curve: [], bears: null };
  const { tiles, light, bright, curve } = read;
  do {
    if (read.row < rows) {
      // First: how much light the map has in each tile.
      const end = Math.min(rows, read.row + READ.rows);
      for (; read.row < end; read.row += 1) for (let y = read.row * tile; y < (read.row + 1) * tile; y += 1) for (let x = 0, i = y * w; x < cols * tile; x += 1, i += 1) if (map[i] !== 0) tiles[read.row * cols + ((x / tile) | 0)] += Math.max(0, lightOf(map[i]) - floor);
    } else if (read.side === null) {
      read.side = sidesOf(tiles, cols, rows);
      if (read.side === null) read.bears = { rest: 0, turn: 0 };
    } else if (read.row < 2 * rows) {
      // Then what each side has by the map, and what could be let in there, by its depth and its luck.
      const { side } = read;
      const end = Math.min(2 * rows, read.row + READ.rows);
      for (; read.row < end; read.row += 1) {
        const its = read.row - rows;
        for (let y = its * tile; y < (its + 1) * tile; y += 1) for (let x = 0, i = y * w; x < cols * tile; x += 1, i += 1) {
          const s: number = side[its * cols + ((x / tile) | 0)];
          if (s < 0) continue;
          if (map[i] !== 0) light[s] += Math.max(0, lightOf(map[i]) - floor);
          else if (deep[i] !== Infinity && deep[i] !== 0) {
            const at = (s * (2 * depths + 1) + Math.round((deep[i] / SHEET.depth) * depths) + depths) * lucks + ((luck[i] * lucks) >> 8);
            bright[at] += Math.max(0, lightOf(ink[i]) - floor) * (much[i] / 255);
          }
        }
      }
    } else if (read.step < steps) {
      // Then how both would stand with so much let in, for every thickness.
      const cells = ((cols * rows) >> 2) * tile * tile;
      for (const end = Math.min(steps, read.step + READ.steps); read.step < end; read.step += 1) {
        const thicker = (most * read.step) / (steps - 1);
        const sum = [light[0], light[1]];
        if (read.step > 0) for (let d = -depths; d <= depths; d += 1) {
          const shown = lightAt((d / depths) * SHEET.depth, thicker, 1);
          if (d === 0 || shown <= LEAST) continue;
          for (let q = 0; q < lucks; q += 1) {
            if (shown < 1 && (q + 0.5) * (256 / lucks) >= shown * (256 * SPARE)) break;
            for (let s = 0; s < 2; s += 1) sum[s] += bright[(s * (2 * depths + 1) + d + depths) * lucks + q] * shown;
          }
        }
        const apart = (sum[1] - sum[0]) / cells;
        curve.push({ thicker, apart, black: (apart * apart) / Math.max(1e-6, sum[1] / cells) });
      }
    } else {
      const turn = topOf(curve, (one) => one.apart);
      read.bears = { rest: Math.min(turn, topOf(curve, (one) => one.black)), turn };
    }
  } while (whole && read.bears === null);
  return read;
}
/** Which tiles are threads (1), the brightest quarter, and which hollows (0), the darkest; the rest neither (-1). None: there are too few of them. */
function sidesOf(tiles: Float64Array, cols: number, rows: number): Int8Array | null {
  // (Softened over their neighbours: a thread is more than a tile.)
  const soft = tiles.map((_, i) => {
    let [sum, by] = [0, 0];
    for (let dy = -1; dy <= 1; dy += 1) for (let dx = -1; dx <= 1; dx += 1) {
      const [x, y] = [(i % cols) + dx, Math.floor(i / cols) + dy];
      if (x < 0 || y < 0 || x >= cols || y >= rows) continue;
      const share = dx === 0 && dy === 0 ? 2 : 1;
      sum += tiles[y * cols + x] * share;
      by += share;
    }
    return sum / by;
  });
  const order = Array.from(soft.keys()).sort((a, b) => soft[a] - soft[b]);
  const quarter = order.length >> 2;
  if (quarter === 0) return null;
  const side = new Int8Array(cols * rows).fill(-1);
  for (let k = 0; k < quarter; k += 1) {
    side[order[k]] = 0;
    side[order[order.length - 1 - k]] = 1;
  }
  return side;
}
/** The least thickness from which another cut no longer pays. (The first such place, not the best of all: late in the hour it creeps on upwards for ever, by next to nothing.) */
function topOf(curve: DepthRead['curve'], of: (one: DepthRead['curve'][number]) => number): number {
  const { tries, pays, ahead } = MEASURE;
  const goesOn = (k: number): boolean => {
    for (let j = 1; j <= ahead && k + j * tries < curve.length; j += 1) if (of(curve[k + j * tries]) > of(curve[k]) * (1 + j * pays)) return true;
    return false;
  };
  let k = 0;
  while (goesOn(k)) k += 1;
  return curve[k].thicker;
}
/** Whether every cell of the sheet has what it is to have, now that it is made. (`first`: of the first cut it is laid by the picture after, and not all while the map is slid.) */
export const sheetLaid = (sheet: Sheet, first: boolean): boolean => sheet.ready && (!first || (sheet.seat !== null && sheet.upTo === Infinity));
const lightOf = (p: number): number => 0.3 * (p & 255) + 0.59 * ((p >>> 8) & 255) + 0.11 * ((p >>> 16) & 255);

/** The sheet laid under the map, with so much let in: only where there is nothing. `strips`: past the chart's edges what lies on the cut itself is the sheet's as well. `seat`: where the cut lies now. */
export function laySheet(sheet: Sheet, seat: Seat, thicker: number, open: number, pixels: Uint32Array, env: EngineEnv, chart: Chart, strips: boolean, now: number): void {
  if (!sheet.ready || sheet.w !== env.w || sheet.h !== env.h) return;
  const ground = env.ground ?? 0;
  const of = `${thicker} ${open} ${ground} ${strips}`;
  sheet.busy = false;
  // (Of the first cut, slid since or made anew: laid for where it is now. Less than a hundredth of a cell is the sums' own rounding.)
  if (!strips) {
    const moved = sheet.seat !== null && (Math.abs(sheet.seat.ox - seat.ox) > 0.01 || Math.abs(sheet.seat.oy - seat.oy) > 0.01);
    const { list, is } = sheet;
    const on = onWay(now, list.f, list.to);
    if (moved) {
      // (Slid: each is laid where it is at this moment. Once the hand rests, all of them, and the goal in the next picture.)
      Object.assign(sheet, { seat, laidOf: '', upTo: 0, wants: false, resting: 0 });
      sheet.over.on = false;
      // (Nothing is let in.)
      if (thicker <= 0 && open <= 0) {
        sheet.sliding = false;
        return;
      }
      if (sheet.halfOf !== of) setDyes(sheet, thicker, open, ground, strips);
      sheet.halfOf = of;
      // (A grain of dust is seen by `SHEET.mist` less than its rank says, and whatever comes before it can keep it from its cell; the edge of what is let in is soft.)
      const upTo = thicker + SHEET.mist + EDGE * HALF_CUT;
      // (All of them in the first picture of a slide, or where there was no room for them.)
      let most = 0;
      for (let k = 0; k < SIXTHS; k += 1) most = Math.max(most, list.from[(k + 1) * ROWS] - list.from[k * ROWS]);
      const { slid } = sheet;
      const fits = slid !== null && slid.each >= most && slid.cells === env.w * env.h && stillMine(slid);
      const room = fits ? slid : newSlid(Math.ceil(most * 1.15), env.w * env.h);
      if (!sheet.sliding || !fits) for (let k = 0; k < SIXTHS; k += 1) findSixth(sheet, room, k, upTo, on);
      else findSixth(sheet, room, sheet.sixth, upTo, on);
      Object.assign(sheet, { slid: room, sliding: true, sixth: (sheet.sixth + 1) % SIXTHS });
      const { x0, y0, bw, bh } = chart;
      return placeFound(room, pixels, { w: env.w, h: env.h, ws: seat.ws, hs: seat.hs, ax: seat.ox + bw / 2, ay: seat.oy + bh / 2, cx: bw / 2 + x0, cy: bh / 2 + y0 });
    }
    if (sheet.sliding && sheet.slid !== null && stillMine(sheet.slid) && sheet.seat !== null && sheet.upTo !== Infinity && env.still !== true) {
      // (The hand has just let go. All of it in one picture would be the longest of them: it is laid in sixths, then coloured, and till then what was found is placed as before.)
      const { x0, y0, bw, bh } = chart;
      if (sheet.resting === 0) sheet.goalOn = on;
      if (sheet.resting < SIXTHS) layList(sheet, is, seat, chart, sheet.goalOn, sheet.resting);
      else {
        setDyes(sheet, thicker, open, ground, strips);
        dyeSheet(sheet);
        Object.assign(sheet, { laidOf: of, halfOf: of, upTo: Infinity, wants: true, laidGoal: 0, sliding: false, busy: true });
      }
      sheet.resting = sheet.sliding ? sheet.resting + 1 : 0;
      return placeFound(sheet.slid, pixels, { w: env.w, h: env.h, ws: seat.ws, hs: seat.hs, ax: seat.ox + bw / 2, ay: seat.oy + bh / 2, cx: bw / 2 + x0, cy: bh / 2 + y0 });
    }
    sheet.sliding = false;
    if (sheet.seat === null || sheet.upTo !== Infinity) {
      layList(sheet, is, seat, chart, on);
      Object.assign(sheet, { seat, laidOf: '', upTo: Infinity, wants: true, laidGoal: 0, busy: true });
      sheet.over.on = false;
    } else if (sheet.wants && !sheet.over.on) {
      // (In six pictures the goal is laid, in the next it is set going.)
      if (sheet.laidGoal === SIXTHS) {
        goOver(sheet, now, list.to - list.f);
        Object.assign(sheet, { wants: false, laidGoal: 0, busy: true });
      } else {
        if (sheet.laidGoal === 0) sheet.goalOn = Math.max(1, on);
        layList(sheet, sheet.goal, seat, chart, sheet.goalOn, sheet.laidGoal);
        Object.assign(sheet, { laidGoal: sheet.laidGoal + 1, busy: true });
      }
    }
  }
  goOn(sheet, now);
  const { laid, dyes } = sheet;
  if (of !== sheet.laidOf) {
    // (Depth that comes little by little: half the cells in one picture, the others in the next.)
    const little = thicker > 0 && sheet.laidOf !== '' && Math.abs(thicker - dyes.thicker) < 0.06 * HALF_CUT && dyes.strips === strips && dyes.floor === (ground === 0 ? pixel(0, 0, 0) : ground);
    if (!little || sheet.halfOf !== of) setDyes(sheet, thicker, open, ground, strips);
    if (little) dyeSheet(sheet, sheet.half, 2);
    else dyeSheet(sheet);
    Object.assign(sheet, { laidOf: !little || sheet.halfOf === of ? of : 'half', half: 1 - sheet.half, halfOf: of });
  }
  for (let i = 0; i < laid.length; i += 1) if (pixels[i] === 0) pixels[i] = laid[i];
}

/** The room as painted, onto the window: `part` of the way from what is there to it (0 to 1). Nothing else is drawn on it: no line where it turns, for it is a room and no sheet on a rod (the coordinator, 2026-12-25). */
export function layRoom({ ink: inks }: Room, pixels: Uint32Array, env: EngineEnv, part: number): void {
  if (part >= 1) return pixels.set(inks);
  const floor = env.ground === undefined || env.ground === 0 ? pixel(0, 0, 0) : env.ground;
  for (let i = 0; i < pixels.length; i += 1) if (inks[i] !== pixels[i]) pixels[i] = mix(pixels[i] === 0 ? floor : pixels[i], inks[i] === 0 ? floor : inks[i], part);
}

/** The black holes, as small and as quiet as the map has them: one on the cut whole; one off it less and less, the farther it is, to nothing at half the usual gap. */
export function layHoles(things: Things, look: Look, chart: Chart, pixels: Uint32Array, env: EngineEnv): void {
  const { cosmos, places, spacing } = things;
  const { cycle } = cosmos;
  const rails = trueRails(cosmos.rails);
  const { x0, y0, bw, bh, cells } = chart;
  const [c, s] = [Math.cos(look.a), Math.sin(look.a)];
  const k = spreadAt(rails.f);
  const view = goingRound(() => viewAt(bw, bh, { x: look.x, y: look.y, z: 1 / k }, k));
  const middle = fold(look.y * cells - view.oy - bh / 2 + view.hs / 2, view.hs) - view.hs / 2 + bh / 2;
  const floor = env.ground === undefined || env.ground === 0 ? pixel(0, 0, 0) : env.ground;
  const goes = look.rings ? spacing / 2 : HALF_CUT;
  const turn = { c, s, cb: Math.cos(look.b ?? 0), sb: Math.sin(look.b ?? 0) };
  const round = gone(look.b);
  const across = near(look.x * cells - view.ox - bw / 2, view.ws) + bw / 2;
  // (As more is let in they give way to what stands before them.)
  const clear = 1 - ease(look.thicker / (HALF_CUT * 3));
  const tall = Math.max(H / 2, Math.max(y0 + bh / 2, env.h - y0 - bh / 2) / cells);
  const { at } = look;
  const go = places?.holeMoves ?? null;
  const hole = (x: number, y: number, z: number, mass: number, there: number): void => {
    if (!(mass > 0) || !(there > 0)) return;
    if (round) {
      // (Each of its copies by itself: across, they no longer stand in a row.)
      const from = [near(x - look.x, W), near(y - look.y, H), near(z - look.z, D)];
      for (let i = -1; i <= 1; i += 1) for (let j = -1; j <= 1; j += 1) for (let l = -1; l <= 1; l += 1) {
        const [u, v, w] = turnedTo(turn, from[0] + i * W, from[1] + j * H, from[2] + l * D);
        const shown = there * clear * (1 - ease(Math.max(0, Math.abs(w) - HALF_CUT - look.thicker) / goes));
        if (!(shown > 0.05)) continue;
        const p = 1 / (1 + (Math.max(0, Math.abs(w) - HALF_CUT) * Math.sign(w)) / ROOM.eye);
        const r = discOf(mass, cells / k, bh) * p * shown;
        const [cx, cy] = [x0 + (across + u * cells - bw / 2) * p + bw / 2, y0 + (middle + v * cells - bh / 2) * p + bh / 2];
        if (r > 0.3 && cx > -4 * r && cx < env.w + 4 * r && cy > -4 * r && cy < env.h + 4 * r) drawHole(cosmos, pixels, env.w, env.h, cx, cy, r, 0, 0, floor, false, shown);
      }
      return;
    }
    const [dy, dz] = [near(y - look.y, H), near(z - look.z, D)];
    let [v, w] = [0, Infinity];
    for (const py of [dy, dy - Math.sign(dy) * H]) for (const pz of [dz, dz - Math.sign(dz) * D]) {
      const [vv, ww] = [py * c + pz * s, pz * c - py * s];
      if (Math.abs(vv) <= tall && Math.abs(ww) < Math.abs(w)) [v, w] = [vv, ww];
    }
    const off = Math.max(0, Math.abs(w) - HALF_CUT - look.thicker);
    const shown = there * clear * (1 - ease(off / goes));
    if (!(shown > 0.05) || (look.only && off === 0 && Math.abs(v) <= H / 2)) return;
    // (As the galaxies: by how far beyond the cut's face it is.)
    const p = 1 / (1 + (Math.max(0, Math.abs(w) - HALF_CUT) * Math.sign(w)) / ROOM.eye);
    const cy = y0 + (middle + v * cells - bh / 2) * p + bh / 2;
    const cx = x0 + (x * cells - view.ox - bw / 2) * p + bw / 2;
    const r = discOf(mass, cells / k, bh) * p * shown;
    if (!(r > 0.3)) return;
    // (Whole on either side of the window, where the universe goes round.)
    const wide = view.ws * p;
    for (let at = cx - Math.ceil((cx + 4 * r) / wide) * wide; at < env.w + 4 * r; at += wide) drawHole(cosmos, pixels, env.w, env.h, at, cy, r, 0, 0, floor, false, shown);
  };
  for (let n = 0; n < rails.holeX.length; n += 1) if (rails.holeMass[n] > 0) hole(rails.holeX[n], rails.holeY[n], 0, rails.holeMass[n], holeThere(cycle, rails.f, n) > 0 ? grownOf(cosmos.cycle, rails.f, n) : 0);
  if (places !== null) for (let n = 0; n < places.holes.length; n += HOLE_STRIDE) hole(places.holes[n] + (go === null ? 0 : at * go[n]), places.holes[n + 1] + (go === null ? 0 : at * go[n + 1]), places.holes[n + 2] + (go === null ? 0 : at * go[n + 2]), places.holes[n + 3], places.holes[n + 4]);
}

/** How far the room has opened with the cut turned `angle` degrees from the map, or `cuts` let in: not at all on the map. */
export function openWith(angle: number, cuts: number, offPlane: number): number {
  const turned = Math.abs(near(angle, 360));
  // (Not in the first degree: leaving the map has no jump.)
  return ease(Math.max((turned - 1) / ROOM.opens, (cuts - 1) / 1.5, Math.abs(offPlane) / HALF_CUT));
}
