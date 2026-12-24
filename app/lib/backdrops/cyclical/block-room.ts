import { dye, mix, pixel, type EngineEnv, type Palette } from '../engine';
import { BINS, type Order } from './block-bins';
import { D } from './block-fields';
import { EDGE, HALF_CUT, HOLE_STRIDE, INKS, SOFT, standOf, type BlockPlaces } from './block-life';
import type { RoomDust } from './block-thread';
import { spreadAt } from './cosmology';
import { trueRails } from './drawing-out';
import { goingRound } from './sheet';
import { ease } from './cycle';
import { BY_HOLE } from './drawing-in';
import { dwarfInk, dwarfsOf, type Dwarfs } from './dwarfs';
import { FALL, H, type Cycle } from './rails';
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
 */

/** `eye`: how far before the cut one stands (widths). `behind`: how fast light falls off behind it. `before`: how far before it anything shows. `light`: the room's at rest, and more while it turns. `dust`: a thread's grain, against a galaxy. `let`, `thick`: with more let in, how much light what lies just off the middle cut has, and how fast that falls. */
export const ROOM = { eye: 0.85, behind: 0.085, far: 0.3, before: 0.11, light: 0.24, moving: 0.16, dust: 0.85, let: 0.6, thick: 0.1, opens: 14 };

/** What the room is painted for. `a`: radians. `open`, `moving`: 0 to 1. `only`: what lies off the cut alone (the cut itself is drawn as a map). */
export type Look = { a: number; x: number; y: number; z: number; thicker: number; open: number; moving: number; rings: boolean; only: boolean; pivot: number };
/** What there is to paint: the universe's own galaxies as they run, and the block's as last heard. */
export type Things = { cosmos: CyclicalState; places: BlockPlaces | null; order: Order | null; dust: RoomDust | null; spacing: number };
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
/** A picture of the room, in the window's cells: each cell's strongest, and its ink. */
export type Room = { best: Float32Array; ink: Uint32Array; w: number; h: number };
export const newRoom = (): Room => ({ best: new Float32Array(0), ink: new Uint32Array(0), w: 0, h: 0 });

/** The lens of one picture. */
type Lens = { c: number; s: number; y: number; z: number; open: number; thicker: number; light: number; cells: number; ox: number; ws: number; middle: number; x0: number; y0: number; bw: number; bh: number; w: number; h: number; only: boolean; /** The chart leaves strips of the window free. */ strips: boolean; /** Which copies of the block round this one can be seen: how far each is, down and deep. */ copies: [number, number][] };
/** One kind of thing in the block: where each is, how far from a cut it is still at full light and shows at all, and its luck (0 to 255): which are left out as the light falls. */
type Swarm = { count: number; x: Float32Array; y: Float32Array; z: Float32Array; full: Float32Array; reach: Float32Array; luck: Uint8Array; /** The boxes they are in (`block-bins.ts`); none: in no order. */ from: Int32Array | null };

/** The farthest any galaxy reaches (`block-life.ts` `reachAt`). */
const REACHES = HALF_CUT * (1 + SOFT);

/** The light falling with the distance, read from a table (a picture asks for it some hundred thousand times). */
const FALLS = 1024;
const FAR = 0.5;
const [behind, before, let_] = [new Float32Array(FALLS + 1), new Float32Array(FALLS + 1), new Float32Array(FALLS + 1)];
for (let k = 0; k <= FALLS; k += 1) {
  const off = (k / FALLS) * FAR;
  behind[k] = off < ROOM.far ? Math.exp(-off / ROOM.behind) : 0;
  before[k] = off < ROOM.before ? 0.9 * (1 - off / ROOM.before) : 0;
  let_[k] = ROOM.let * Math.exp(-off / ROOM.thick);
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

/** What a sweep found: which thing, on which cell, how strongly. */
let [hitWho, hitCell, hitForce] = [new Int32Array(0), new Int32Array(0), new Float32Array(0)];
function roomFor(n: number): void {
  const [who, cell, force] = [hitWho, hitCell, hitForce];
  hitWho = new Int32Array(n);
  hitCell = new Int32Array(n);
  hitForce = new Float32Array(n);
  hitWho.set(who);
  hitCell.set(cell);
  hitForce.set(force);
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
  const cut = thicker > 0 && off > full ? on * let_[((off - full) * step) | 0] : on;
  const lit = open > 0 && off > face ? lens.light * (w > 0 ? behind : before)[((off - face) * step) | 0] : 0;
  // (`only`: the chart has the cut itself already, but not the strips beside it.)
  const all = lit > cut ? lit : cut;
  const most = only && !lens.strips ? lit : all;
  if (most <= LEAST || (most < 1 && q >= most * (256 * SPARE))) return n;
  let fy = lens.middle + v * cells;
  let fx = x * cells - lens.ox;
  let wide = ws;
  if (open !== 0) {
    const p = 1 / (1 + (open / ROOM.eye) * w);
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
    const light = only && !beside && col >= x0 && col < x0 + bw ? lit : all;
    if (light <= LEAST || (light < 1 && q >= light * (256 * SPARE))) continue;
    if (n === hitWho.length) roomFor(Math.max(65536, n * 2));
    hitWho[n] = i;
    hitCell[n] = row * lens.w + col;
    hitForce[n] = light;
    n += 1;
  }
  return n;
}

/** The copies of the block that a picture can see any of: the block is a square end on, turned by the cut's own angle. */
function copiesOf({ c, s, open, thicker, y0, bh, h, cells }: Omit<Lens, 'copies'>): [number, number][] {
  const far = REACHES + thicker + (open > 0 ? ROOM.far : 0);
  const fore = REACHES + thicker + (open > 0 ? ROOM.before : 0);
  const tall = (Math.max(y0 + bh / 2, h - y0 - bh / 2) / cells + 0.01) * (1 + (open / ROOM.eye) * far);
  const corner = Math.hypot(H, D) / 2;
  const most = Math.ceil((Math.hypot(tall, Math.max(far, fore)) + corner) / Math.min(H, D));
  const out: [number, number][] = [];
  for (let j = -most; j <= most; j += 1) {
    for (let k = -most; k <= most; k += 1) {
      const [dy, dz] = [j * H, k * D];
      const [v, w] = [dy * c + dz * s, dz * c - dy * s];
      if (Math.abs(v) < tall + corner && w < far + corner && w > -fore - corner) out.push([dy, dz]);
    }
  }
  return out;
}

/** Every copy round the block of every thing of a kind that shows in the picture; says how many there are. */
function sweep(lens: Lens, swarm: Swarm, counts: boolean): number {
  if (swarm.from !== null) return sweepBoxes(lens, swarm, swarm.from, counts);
  const { count, x, y, z, full, reach, luck } = swarm;
  const { c, s, thicker, copies } = lens;
  let n = 0;
  for (let i = 0; i < count; i += 1) {
    const dy = near(y[i] - lens.y, H);
    const dz = near(z[i] - lens.z, D);
    const q = luck[i];
    const back = Math.max(reach[i], full[i] + backTo[q]) + thicker;
    const fore = -Math.max(reach[i], full[i] + foreTo[q]) - thicker;
    for (let k = 0; k < copies.length; k += 1) {
      const py = dy + copies[k][0];
      const pz = dz + copies[k][1];
      const w = pz * c - py * s;
      if (w < back && w > fore) n = show(lens, i, x[i], py * c + pz * s, w, full[i], reach[i], q, counts, n);
    }
  }
  return n;
}

/** The same for things in boxes: a box out of sight is passed over, and one far off is looked into only as far as its light goes. */
function sweepBoxes(lens: Lens, { x, y, z, full, reach, luck }: Swarm, from: Int32Array, counts: boolean): number {
  const { c, s, open, thicker, cells, copies } = lens;
  const [sizeY, sizeZ] = [H / BINS.y, D / BINS.z];
  // (From a box's middle to its corner; the farthest any thing's face is.)
  const corner = Math.hypot(sizeY, sizeZ) / 2;
  const most = REACHES * (1 - EDGE);
  // (How far the window goes from the chart's middle, up or down.)
  const tall = Math.max(lens.y0 + lens.bh / 2, lens.h - lens.y0 - lens.bh / 2) / cells + 2 / cells;
  let n = 0;
  for (let box = 0; box + 1 < from.length; box += 1) {
    const [first, last] = [from[box], from[box + 1]];
    if (first === last) continue;
    const yc = ((box % BINS.y) + 0.5) * sizeY;
    const zc = (Math.floor(box / BINS.y) + 0.5) * sizeZ - D / 2;
    const dy = near(yc - lens.y, H);
    const dz = near(zc - lens.z, D);
    for (let k = 0; k < copies.length; k += 1) {
      const py = dy + copies[k][0];
      const pz = dz + copies[k][1];
      const w = pz * c - py * s;
      const least = Math.abs(w) - corner;
      // The strongest light anything in the box can have here, and so the last luck that shows.
      let light = least < REACHES + thicker && (!lens.only || lens.strips) ? 1 : 0;
      if (light === 1 && thicker > 0 && least > most) light = let_[Math.min(FALLS, ((least - most) * step) | 0)];
      if (open > 0) light = Math.max(light, lens.light * (w > 0 ? behind : before)[Math.min(FALLS, Math.max(0, ((least - most - thicker) * step) | 0))]);
      if (PUT.all && counts && least < REACHES + thicker) light = 1;
      if (light <= LEAST) continue;
      const v = py * c + pz * s;
      if ((Math.abs(v) - corner) / (1 + (open / ROOM.eye) * (w + corner)) > tall && !PUT.all) continue;
      const until = light >= 1 ? 256 : light * (256 * SPARE);
      for (let i = first; i < last; i += 1) {
        const q = luck[i];
        if (q >= until) break;
        const qy = py + (y[i] - yc);
        const qz = pz + (z[i] - zc);
        const here = qz * c - qy * s;
        if (here < Math.max(reach[i], full[i] + backTo[q]) + thicker && here > -Math.max(reach[i], full[i] + foreTo[q]) - thicker) n = show(lens, i, x[i], qy * c + qz * s, here, full[i], reach[i], q, counts, n);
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

/** The room painted into `room`, for a look at it. */
export function paintRoom(room: Room, things: Things, look: Look, chart: Chart, palette: Palette, env: EngineEnv): void {
  const { cosmos, places, order, dust } = things;
  // (THE DRAWING OUT is the map's: the room has everything where it truly stands.)
  const { cycle } = cosmos;
  const rails = trueRails(cosmos.rails);
  const { x0, y0, bw, bh, cells } = chart;
  const { w, h } = env;
  const k = spreadAt(rails.f);
  if (room.best.length !== w * h) Object.assign(room, { best: new Float32Array(w * h), ink: new Uint32Array(w * h), w, h });
  else room.best.fill(0);
  PUT.is = PUT.light = PUT.room = 0;
  const view = goingRound(() => viewAt(bw, bh, { x: look.x, y: look.y, z: 1 / k }, k));
  // (Where the cut's own middle is on the chart, whole cells and all as WHOLE lays them.)
  const middle = fold(look.y * cells - view.oy - bh / 2 + view.hs / 2, view.hs) - view.hs / 2 + bh / 2;
  const seen: Omit<Lens, 'copies'> = {
    c: Math.cos(look.a), s: Math.sin(look.a), y: look.y, z: look.z, open: look.open, thicker: look.thicker, light: look.open * (ROOM.light + ROOM.moving * look.moving),
    cells, ox: view.ox, ws: view.ws, middle, x0, y0, bw, bh, w, h, only: look.only, strips: x0 > 0 || y0 > 0 || x0 + bw < w || y0 + bh < h,
  };
  const lens: Lens = { ...seen, copies: copiesOf(seen) };
  reaches(lens.light);
  const ground = env.ground ?? 0;
  const floor = ground === 0 ? pixel(0, 0, 0) : ground;
  webColours(cosmos, palette, ground);
  const { best, ink: inks } = room;

  // The dust of the threads first: any galaxy is stronger.
  if (dust !== null && look.open > 0) {
    const swarm = swarmOf(dust, () => {
      const count = dust.tint.length;
      return { count, x: dust.x, y: dust.y, z: dust.z, full: new Float32Array(count).fill(HALF_CUT * 0.7), reach: new Float32Array(count).fill(HALF_CUT), luck: dust.order.luck, from: dust.order.from };
    });
    const dyes = GRAINS.map((name) => dye(palette, name));
    const n = sweep(lens, swarm, false);
    for (let h = 0; h < n; h += 1) {
      const own = dust.tint[hitWho[h]];
      const force = hitForce[h] * ROOM.dust * look.open * (0.45 + 0.55 * (own / 255));
      const cell = hitCell[h];
      if (force <= best[cell]) continue;
      best[cell] = force;
      inks[cell] = dyes[own & 7];
    }
  }
  // The map's own, in the very ink the map has for each; one falling into its hole goes to its hole's depth.
  const { depth, reach, full } = standsOf(cycle);
  const own = swarmOf(cycle, () => ({ count: depth.length, x: rails.matterX, y: rails.matterY, z: new Float32Array(depth.length), full, reach, luck: Uint8Array.from(depth, (_, i) => Math.imul(i, 0x9e3779b1) >>> 24), from: null }));
  for (let i = 0; i < own.count; i += 1) {
    const left = cycle.swallow[i] - rails.t;
    own.z[i] = rails.matterIn[i] === 1 ? NaN : left < FALL && cycle.by[i] === BY_HOLE ? depth[i] * clamp01(left / FALL) : depth[i];
  }
  const dwarfs = dwarfsOf(cycle);
  let n = sweep(lens, { ...own, x: rails.matterX, y: rails.matterY }, true);
  for (let h = 0; h < n; h += 1) {
    const cell = hitCell[h];
    if (hitForce[h] <= best[cell]) continue;
    best[cell] = hitForce[h];
    inks[cell] = inkOf(cosmos, hitWho[h], null, 0, dwarfs);
  }
  // The block's.
  if (places === null || order === null) return;
  const { matterLut } = cosmos;
  for (let t = 0; t < dwarfLut.length; t += 1) dwarfLut[t] = dwarfInk(matterLut[t], plainDwarf, 0, (t >> 3) / (INKS.left - 1), (t & 7) / (INKS.burn - 1), 0, 0, true);
  n = sweep(lens, swarmOf(places, () => ({ count: places.count, x: places.x, y: places.y, z: places.z, full: places.reach.map((far) => far * (1 - EDGE)), reach: places.reach, luck: order.luck, from: order.from })), true);
  for (let h = 0; h < n; h += 1) {
    const cell = hitCell[h];
    if (hitForce[h] <= best[cell]) continue;
    const i = hitWho[h];
    const plain = (places.kind[i] === 0 ? dwarfLut : matterLut)[places.ink[i]];
    best[cell] = hitForce[h];
    inks[cell] = places.light[i] === 255 ? plain : mix(floor, plain, places.light[i] / 255);
  }
}

/**
 * The room as painted, onto the window: `part` of the way from what is there to it (0 to 1). `under`: on the chart only where there is nothing
 * yet, and all of the strips beside it.
 */
export function layRoom(room: Room, look: Look, chart: Chart, pixels: Uint32Array, palette: Palette, env: EngineEnv, part: number, under = false): void {
  const { w, h } = env;
  const { x0, y0, bw, bh } = chart;
  const { best, ink: inks } = room;
  const floor = env.ground === undefined || env.ground === 0 ? pixel(0, 0, 0) : env.ground;
  const line = dye(palette, 'moon-ink');
  for (let y = 0, i = 0; y < h; y += 1) {
    const beside = y < y0 || y >= y0 + bh;
    const pivot = y - y0 === look.pivot;
    for (let x = 0; x < w; x += 1, i += 1) {
      if (under && pixels[i] !== 0 && !beside && x >= x0 && x < x0 + bw) continue;
      const force = best[i];
      let colour = force === 0 ? 0 : force >= 1 ? inks[i] : mix(floor, inks[i], force);
      if (pivot && x % 6 < 2) colour = mix(colour === 0 ? floor : colour, line, 0.5 * look.moving);
      if (part >= 1) pixels[i] = colour;
      else if (colour !== pixels[i]) pixels[i] = mix(pixels[i] === 0 ? floor : pixels[i], colour === 0 ? floor : colour, part);
    }
  }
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
  // (As more is let in they give way to what stands before them.)
  const clear = 1 - ease(look.thicker / (HALF_CUT * 3));
  const tall = Math.max(H / 2, Math.max(y0 + bh / 2, env.h - y0 - bh / 2) / cells);
  const hole = (x: number, y: number, z: number, mass: number, there: number): void => {
    if (!(mass > 0) || !(there > 0)) return;
    const [dy, dz] = [near(y - look.y, H), near(z - look.z, D)];
    let [v, w] = [0, Infinity];
    for (const py of [dy, dy - Math.sign(dy) * H]) for (const pz of [dz, dz - Math.sign(dz) * D]) {
      const [vv, ww] = [py * c + pz * s, pz * c - py * s];
      if (Math.abs(vv) <= tall && Math.abs(ww) < Math.abs(w)) [v, w] = [vv, ww];
    }
    const off = Math.max(0, Math.abs(w) - HALF_CUT - look.thicker);
    const shown = there * clear * (1 - ease(off / goes));
    if (!(shown > 0.05) || (look.only && off === 0 && Math.abs(v) <= H / 2)) return;
    const p = 1 / (1 + (look.open * w) / ROOM.eye);
    const cy = y0 + (middle + v * cells - bh / 2) * p + bh / 2;
    const cx = x0 + (x * cells - view.ox - bw / 2) * p + bw / 2;
    const r = discOf(mass, cells / k, bh) * p * shown;
    if (!(r > 0.3)) return;
    // (Whole on either side of the window, where the universe goes round.)
    const wide = view.ws * p;
    for (let at = cx - Math.ceil((cx + 4 * r) / wide) * wide; at < env.w + 4 * r; at += wide) drawHole(cosmos, pixels, env.w, env.h, at, cy, r, 0, 0, floor, false, shown);
  };
  for (let n = 0; n < rails.holeX.length; n += 1) if (rails.holeMass[n] > 0) hole(rails.holeX[n], rails.holeY[n], 0, rails.holeMass[n], holeThere(cycle, rails.f, n) > 0 ? grownOf(cosmos.cycle, rails.f, n) : 0);
  if (places !== null) for (let n = 0; n < places.holes.length; n += HOLE_STRIDE) hole(places.holes[n], places.holes[n + 1], places.holes[n + 2], places.holes[n + 3], places.holes[n + 4]);
}

/** How far the room has opened with the cut turned `angle` degrees from the map, or `cuts` let in: not at all on the map. */
export function openWith(angle: number, cuts: number, offPlane: number): number {
  const turned = Math.abs(near(angle, 360));
  // (Not in the first degree: leaving the map has no jump.)
  return ease(Math.max((turned - 1) / ROOM.opens, (cuts - 1) / 1.5, Math.abs(offPlane) / HALF_CUT));
}
