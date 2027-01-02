import { BEAM, cosTurn, faintest, glowOf, heated, innerAt, litOf, luck, putDot, RIM, rimAt, RING, roomAt, SAME, sameInto, shareAt, sinTurn, SMALL, smallness, strokeOne, strokeTwo, LEAST_STROKE, PIECES, thrown, wayRound, WAYS, widthOf, type Hole, type Meal } from './one-hole';
import { HOLE_STARS } from './one-hole-kernel';
import { LIGHT, WAYS_OF_LIGHT } from './one-hole-light';
import { LAPS } from './one-hole-pair';

/**
 * ONE BLACK HOLE's stars by a small kernel (`one-hole-kernel.ts`): what `starsOf` does for one galaxy, for all of a ring's in one call: the same dots, to the last bit, in the same order.
 * For a ring seen from so far that a galaxy is a few dots: nearly all of them where they cost most. (What pulls at it is asked afterwards, dot by dot.) Any other, or where there is no kernel, goes by `starsOf`.
 */
export const FAST = { on: true, last: 0 };
/** So many galaxies a call. */
const MANY = 1024;

type Kernel = { readonly memory: WebAssembly.Memory; where(k: number): number; stars(n: number, off: number): number };
type Room = { stars: Kernel['stars']; num: Float64Array; at: Float64Array; dx: Float64Array; dy: Float64Array; beam: Float64Array; lean: Float64Array; who: Int32Array; many: Float64Array; stay: Float64Array; size: Float64Array; mx: Float64Array; my: Float64Array; x: Float64Array; y: Float64Array; z: Float32Array; light: Float64Array; heat: Float64Array; pressed: Float64Array; meal: Int32Array; star: Int32Array; kind: Int32Array };
let room: Room | null | undefined;
function roomNow(): Room | null {
  if (room !== undefined) return room;
  try {
    const kernel = new WebAssembly.Instance(new WebAssembly.Module(Uint8Array.from(atob(HOLE_STARS), (c) => c.charCodeAt(0)))).exports as unknown as Kernel;
    const { buffer } = kernel.memory;
    const doubles = (k: number, n: number): Float64Array => new Float64Array(buffer, kernel.where(k), n);
    const whole = (k: number, n: number): Int32Array => new Int32Array(buffer, kernel.where(k), n);
    const out = MANY * SAME.each * 8;
    // (The stars' own lucks are kept there from now on, and what goes the plain way reads them there too: never twice.)
    sameInto(new Float32Array(buffer, kernel.where(0), SAME.ids * SAME.each * SAME.of));
    wayRound(1);
    doubles(1, WAYS.at.length).set(WAYS.at);
    doubles(21, WAYS_OF_LIGHT.direct.length).set(WAYS_OF_LIGHT.direct);
    doubles(22, WAYS_OF_LIGHT.other.length).set(WAYS_OF_LIGHT.other);
    room = {
      stars: kernel.stars, num: doubles(2, 96), at: doubles(3, MANY), dx: doubles(4, MANY), dy: doubles(5, MANY), beam: doubles(6, MANY), lean: doubles(7, MANY * 2), who: whole(8, MANY),
      x: doubles(9, out), y: doubles(10, out), z: new Float32Array(buffer, kernel.where(11), out), light: doubles(12, out), heat: doubles(13, out), pressed: doubles(14, out),
      meal: whole(15, out), star: whole(16, out), kind: whole(17, out), many: doubles(18, MANY), stay: doubles(19, MANY), size: doubles(20, MANY), mx: doubles(23, MANY), my: doubles(24, MANY),
    };
  } catch {
    // (No WebAssembly here, or not enough of it: the plain way.)
    room = null;
  }
  return room;
}

/** The galaxies of one ring, put in one by one and laid together: `begin` says whether it can be done so at all. */
let hole: Hole | null = null;
let given: Meal | null = null;
let [now, n, used] = [0, 0, 0];
/** `like`: a meal with what all of them share (how long it falls, how big, how many stars, how many stay). */
export function begin(of: Hole, like: Meal, at: number, seconds: number, w: number, h: number): boolean {
  const stay = like.stay ?? like.stars;
  if (!FAST.on || (of.shown ?? 1) < 1 || like.own === true || (like.comes ?? 1) < 1 || !(of.r > 0)) return false;
  const k = roomNow();
  if (k === null) return false;
  hole = of;
  given = like;
  now = at;
  n = 0;
  used = 0;
  const { r, plane: p } = of;
  const feast = of.feast ?? 0.7;
  k.num.set([of.x, of.y, r, p.ax, p.ay, p.az, p.bx, p.by, p.bz, (of.hx ?? 0) / r, (of.hy ?? 0) / r, at, like.fall, seconds, like.size, like.stars, stay,
    roomAt(r), Math.max(RING.away, faintest(r)), glowOf(feast), widthOf(feast), of.pull != null && of.still !== true ? 0 : w, h,
    RING.ring, RING.uneven, innerAt(r), RING.turn, RING.life, RING.longer, RING.lag, RING.thick, LIGHT.m4, LIGHT.MOST, BEAM.every * 1.2 + BEAM.far / (0.9 * BEAM.speed), like.flat, 0, 0, 0, shareAt(r), smallness(r), SMALL.dim, strokeOne(r), strokeTwo(r), LEAST_STROKE, 0, 0, 0, 0, PIECES.share, PIECES.many, PIECES.off, Math.sqrt(PIECES.lives), PIECES.apart,
    litOf(feast, of.tide), rimAt(r), RIM.least, LAPS.same, of.pair == null ? 0 : 1]);
  if (of.pair != null) k.num.set([of.pair.dx, of.pair.dy, of.pair.r, of.pair.pulls, of.pair.faces, of.pair.settles, roomAt(of.pair.r)], 58);
  return true;
}
/** One more galaxy: `many` stars, of which `stay` stay in the ring; `size` cells big as it began to fall. */
export function add(id: number, at: number, dx: number, dy: number, beam: number, many: number, stay: number, size: number, mx = 0, my = 0): void {
  const k = room as Room;
  // (Each may be a stroke of five, and once more in the rim.)
  const takes = 6 * (Math.ceil(Math.max(many, stay)) + 1);
  if (used + takes > MANY * SAME.each * 8) lay();
  used += takes;
  sameInto(null, id);
  k.who[n] = id;
  k.at[n] = at;
  k.dx[n] = dx;
  k.dy[n] = dy;
  k.beam[n] = beam;
  k.many[n] = many;
  k.stay[n] = stay;
  k.size[n] = size;
  k.mx[n] = mx;
  k.my[n] = my;
  const lean = LEANS[id];
  k.lean[n * 2] = Number.isNaN(lean) ? (LEANS[id] = cosTurn(luck(id, 77))) : lean;
  k.lean[n * 2 + 1] = Number.isNaN(LEANT[id]) ? (LEANT[id] = sinTurn(luck(id, 77))) : LEANT[id];
  n += 1;
  if (n === MANY) lay();
}
const SPOT = { x: 0, y: 0 };
const LEANS = new Float64Array(SAME.ids).fill(NaN);
const LEANT = new Float64Array(SAME.ids).fill(NaN);
/** All that were added, into `DOTS`. */
export function lay(): void {
  if (n === 0 || room == null || hole === null || given === null) return;
  const k = room;
  const many = k.stars(n, hole.off === true ? 1 : 0);
  n = 0;
  used = 0;
  FAST.last += many;
  for (let q = 0; q < many; q += 1) {
    const m = k.meal[q];
    const rim = k.kind[q] > 3;
    const kind = rim ? k.kind[q] - 4 : k.kind[q];
    given.id = k.who[m];
    if (kind === 3) {
      if (luck(given.id, k.star[q], 7) < k.beam[m]) thrown(hole, given, k.star[q], k.x[q], now);
      continue;
    }
    let light = k.light[q];
    SPOT.x = k.x[q];
    SPOT.y = k.y[q];
    if (hole.pull != null) {
      light *= hole.pull(SPOT);
      if (!(light > 0.03)) continue;
    }
    const pressed = k.pressed[q];
    let ink = 0;
    if (pressed * 3.2 < 1) ink = (typeof given.inks === 'function' ? given.inks() : given.inks)[kind];
    putDot(SPOT.x, SPOT.y, k.z[q], k.heat[q] > 0 ? heated(ink, k.heat[q], pressed) : ink, Math.min(1, light), given.id);
  }
}
/** A ring is laid, all of it: it is let go (through what pulls at it, it would keep its whole universe). */
export function done(): void {
  hole = null;
  given = null;
}
