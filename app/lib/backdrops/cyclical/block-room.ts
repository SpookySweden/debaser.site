import { dye, mix, pixel, type EngineEnv, type Palette } from '../engine';
import { BINS, type Order } from './block-bins';
import { D } from './block-fields';
import { EDGE, HALF_CUT, HOLE_STRIDE, INKS, SOFT, standOf, type BlockPlaces } from './block-life';
import type { RoomDust } from './block-thread';
import { spreadAt } from './cosmology';
import { ease } from './cycle';
import { BY_HOLE } from './drawing-in';
import { dwarfInk, dwarfsOf, type Dwarfs } from './dwarfs';
import { FALL, H, type Cycle } from './rails';
import { holeThere } from './rim-look';
import { dotsOn, faded, sightOn, standing } from './sight';
import { discOf, drawHole, grownOf, inkOf, viewAt, webColours, type CyclicalState } from './sim';

/**
 * CYCLICAL OMEGA's block (`block.ts`), THE ROOM: the block as one looks into it while the cut turns, every galaxy in the ink the map gives it.
 * What lies on the cut is in its own light. Behind it the block goes on: farther galaxies closer together, slower, fainter and fewer; before it
 * a few near ones, spread wider and faster, go by and out. With the cut turned back to the map the room closes: there `open` is 0, only the
 * cut is there, and each galaxy is in the cell the map has it in.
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
/** A picture of the room, in the chart's own cells: each cell's strongest, and its ink. */
export type Room = { best: Float32Array; ink: Uint32Array; w: number; h: number };
export const newRoom = (): Room => ({ best: new Float32Array(0), ink: new Uint32Array(0), w: 0, h: 0 });

/** The lens of one picture. */
type Lens = { c: number; s: number; y: number; z: number; open: number; thicker: number; light: number; cells: number; ox: number; ws: number; middle: number; hs: number; bw: number; bh: number; only: boolean };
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
  const { open, thicker, cells, bw, bh, ws, hs } = lens;
  const off = w < 0 ? -w : w;
  const face = full + thicker;
  const end = reach + thicker;
  const on = off <= face ? 1 : off >= end ? 0 : (end - off) / (end - face);
  const inside = v >= -H / 2 && v < H / 2;
  let light = lens.only ? 0 : on;
  if (light > 0) {
    if (counts && inside) {
      PUT.is += 1;
      PUT.light += on;
    }
    // (Let in with more: the middle cut keeps its light, and the rest falls away from it both ways.)
    if (thicker > 0 && off > full) light *= let_[((off - full) * step) | 0];
  }
  if (open > 0 && off > face) {
    const lit = lens.light * (w > 0 ? behind : before)[((off - face) * step) | 0];
    if (lit > light) light = lit;
  }
  if (light <= LEAST || (light < 1 && q >= light * (256 * SPARE))) return n;
  let fy = lens.middle + v * cells;
  if (open === 0) {
    if (!inside) return n;
    fy = fy < 0 ? fy + hs : fy >= hs ? fy - hs : fy;
  }
  let fx = x * cells - lens.ox;
  if (fx < 0) fx += ws;
  let wide = ws;
  if (open !== 0) {
    const p = 1 / (1 + (open / ROOM.eye) * w);
    fy = (fy - bh / 2) * p + bh / 2;
    fx = (fx - bw / 2) * p + bw / 2;
    wide = ws * p;
  }
  if (!(fy >= 0 && fy < bh)) return n;
  const row = Math.floor(fy) * bw;
  if (on < 1) PUT.room += 1;
  // (Farther off there is room for more than one width of it.)
  if (wide < ws) fx -= wide;
  for (; fx < bw; fx += wide) {
    if (fx < 0) continue;
    if (n === hitWho.length) roomFor(Math.max(65536, n * 2));
    hitWho[n] = i;
    hitCell[n] = row + Math.floor(fx);
    hitForce[n] = light;
    n += 1;
    if (wide >= ws) break;
  }
  return n;
}

/** Every copy round the block of every thing of a kind that shows in the picture; says how many there are. */
function sweep(lens: Lens, swarm: Swarm, counts: boolean): number {
  if (swarm.from !== null) return sweepBoxes(lens, swarm, swarm.from, counts);
  const { count, x, y, z, full, reach, luck } = swarm;
  const { c, s, thicker } = lens;
  let n = 0;
  for (let i = 0; i < count; i += 1) {
    const dy = near(y[i] - lens.y, H);
    const dz = near(z[i] - lens.z, D);
    const q = luck[i];
    const back = Math.max(reach[i], full[i] + backTo[q]) + thicker;
    const fore = -Math.max(reach[i], full[i] + foreTo[q]) - thicker;
    const stepY = dy >= 0 ? -H : H;
    const stepZ = dz >= 0 ? -D : D;
    for (let k = 0; k < 4; k += 1) {
      const py = k & 1 ? dy + stepY : dy;
      const pz = k & 2 ? dz + stepZ : dz;
      const w = pz * c - py * s;
      if (w < back && w > fore) n = show(lens, i, x[i], py * c + pz * s, w, full[i], reach[i], q, counts, n);
    }
  }
  return n;
}

/** The same for things in boxes: a box out of sight is passed over, and one far off is looked into only as far as its light goes. */
function sweepBoxes(lens: Lens, { x, y, z, full, reach, luck }: Swarm, from: Int32Array, counts: boolean): number {
  const { c, s, open, thicker, bh, cells } = lens;
  const [sizeY, sizeZ] = [H / BINS.y, D / BINS.z];
  // (From a box's middle to its corner; the farthest any thing's face and reach are.)
  const corner = Math.hypot(sizeY, sizeZ) / 2;
  const most = REACHES * (1 - EDGE);
  const tall = bh / cells / 2 + corner + 2 / cells;
  let n = 0;
  for (let box = 0; box + 1 < from.length; box += 1) {
    const [first, last] = [from[box], from[box + 1]];
    if (first === last) continue;
    const yc = ((box % BINS.y) + 0.5) * sizeY;
    const zc = (Math.floor(box / BINS.y) + 0.5) * sizeZ - D / 2;
    const dy = near(yc - lens.y, H);
    const dz = near(zc - lens.z, D);
    for (let k = 0; k < 4; k += 1) {
      const py = k & 1 ? (dy >= 0 ? dy - H : dy + H) : dy;
      const pz = k & 2 ? (dz >= 0 ? dz - D : dz + D) : dz;
      const w = pz * c - py * s;
      const least = Math.abs(w) - corner;
      // The strongest light anything in the box can have here, and so the last luck that shows.
      let light = least < REACHES + thicker && !lens.only ? 1 : 0;
      if (light === 1 && thicker > 0 && least > most) light = let_[Math.min(FALLS, ((least - most) * step) | 0)];
      if (open > 0) light = Math.max(light, lens.light * (w > 0 ? behind : before)[Math.min(FALLS, Math.max(0, ((least - most - thicker) * step) | 0))]);
      if (PUT.all && counts && least < REACHES + thicker) light = 1;
      if (light <= LEAST) continue;
      const v = py * c + pz * s;
      if (Math.abs(v) * (open === 0 ? 1 : 1 / (1 + (open / ROOM.eye) * (w + corner))) > tall + 0.01 && !PUT.all) continue;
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
  const { rails, cycle } = cosmos;
  const { bw, bh, cells } = chart;
  const k = spreadAt(rails.f);
  if (room.best.length !== bw * bh) Object.assign(room, { best: new Float32Array(bw * bh), ink: new Uint32Array(bw * bh), w: bw, h: bh });
  else room.best.fill(0);
  PUT.is = PUT.light = PUT.room = 0;
  const view = viewAt(bw, bh, { x: look.x, y: look.y, z: 1 / k }, k);
  // (Where the cut's own middle is on the chart, whole cells and all as WHOLE lays them.)
  const middle = fold(look.y * cells - view.oy - bh / 2 + view.hs / 2, view.hs) - view.hs / 2 + bh / 2;
  const lens: Lens = {
    c: Math.cos(look.a), s: Math.sin(look.a), y: look.y, z: look.z, open: look.open, thicker: look.thicker, light: look.open * (ROOM.light + ROOM.moving * look.moving),
    cells, ox: view.ox, ws: view.ws, middle, hs: view.hs, bw, bh, only: look.only,
  };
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

/** The room as painted, onto the screen: `part` of the way from what is there to it (0 to 1); `under`: only where there is nothing yet. */
export function layRoom(room: Room, look: Look, chart: Chart, pixels: Uint32Array, palette: Palette, env: EngineEnv, part: number, under = false): void {
  const { w, h } = env;
  const { x0, y0, bw, bh } = chart;
  const floor = env.ground === undefined || env.ground === 0 ? pixel(0, 0, 0) : env.ground;
  // (NO BARS: it goes out at the edge of sight as the map does, and nothing is past it.)
  const left = sightOn(w, h, chart);
  const dots = dotsOn(w, h);
  const red = dye(palette, 'deep-red');
  const ink = dye(palette, 'moon-ink');
  for (let y = 0; y < h; y += 1) {
    const by = y - y0;
    const out = by < 0 || by >= bh;
    for (let x = 0; x < w; x += 1) {
      const i = y * w + x;
      if (under && pixels[i] !== 0) continue;
      const bx = x - x0;
      let colour = 0;
      if (!out && bx >= 0 && bx < bw) {
        const j = by * bw + bx;
        const force = room.best[j];
        if (force > 0) colour = force >= 1 ? room.ink[j] : mix(floor, room.ink[j], force);
        if (by === look.pivot && x % 6 < 2) colour = mix(colour === 0 ? floor : colour, ink, 0.5 * look.moving);
        colour = faded(colour, left[i], dots[i], floor, red);
      }
      if (part >= 1) pixels[i] = colour;
      else if (colour !== pixels[i]) pixels[i] = mix(pixels[i] === 0 ? floor : pixels[i], colour === 0 ? floor : colour, part);
    }
  }
}

/** The black holes, as small and as quiet as the map has them: one on the cut whole; one off it less and less, the farther it is, to nothing at half the usual gap. */
export function layHoles(things: Things, look: Look, chart: Chart, pixels: Uint32Array, env: EngineEnv): void {
  const { cosmos, places, spacing } = things;
  const { cycle, rails } = cosmos;
  const { x0, y0, bw, bh, cells } = chart;
  const [c, s] = [Math.cos(look.a), Math.sin(look.a)];
  const k = spreadAt(rails.f);
  const view = viewAt(bw, bh, { x: look.x, y: look.y, z: 1 / k }, k);
  const middle = fold(look.y * cells - view.oy - bh / 2 + view.hs / 2, view.hs) - view.hs / 2 + bh / 2;
  const floor = env.ground === undefined || env.ground === 0 ? pixel(0, 0, 0) : env.ground;
  const goes = look.rings ? spacing / 2 : HALF_CUT;
  // (As more is let in they give way to what stands before them.)
  const clear = 1 - ease(look.thicker / (HALF_CUT * 3));
  const hole = (x: number, y: number, z: number, mass: number, there: number): void => {
    if (!(mass > 0) || !(there > 0)) return;
    const [dy, dz] = [near(y - look.y, H), near(z - look.z, D)];
    let [v, w] = [0, Infinity];
    for (const py of [dy, dy - Math.sign(dy) * H]) for (const pz of [dz, dz - Math.sign(dz) * D]) {
      const [vv, ww] = [py * c + pz * s, pz * c - py * s];
      if (Math.abs(vv) <= H / 2 && Math.abs(ww) < Math.abs(w)) [v, w] = [vv, ww];
    }
    const off = Math.max(0, Math.abs(w) - HALF_CUT - look.thicker);
    const shown = there * clear * (1 - ease(off / goes));
    if (!(shown > 0.05) || (look.only && off === 0)) return;
    const p = 1 / (1 + (look.open * w) / ROOM.eye);
    const cy = y0 + (middle + v * cells - bh / 2) * p + bh / 2;
    let fx = x * cells - view.ox;
    if (fx < 0) fx += view.ws;
    const cx = x0 + (fx - bw / 2) * p + bw / 2;
    const whole = discOf(mass, cells / k, bh) * p;
    const r = whole * shown * standing(chart, cx, cy, whole);
    if (r > 0.3) drawHole(cosmos, pixels, env.w, env.h, cx, cy, r, 0, 0, floor, false, shown);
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
