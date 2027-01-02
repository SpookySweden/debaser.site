import type { dye } from '../engine';
import { ease } from './cycle';
import { H, W } from './rails';
import { waysOf, type Ways } from './slide';
import { twinsByKernel, type Finder } from './twins';

/**
 * THE WEB'S THREADS, LAID (`darkmatter.ts` draws them): the light along the dark matter on the whole map. A set is a sum of two things alone, the field it is laid from and the set before it, so it comes out the same wherever it is worked out:
 * on the page, a piece a picture, or beside it, by a helper thread (`threads-helper.ts`; what that one does: `threadsHand`, below). By itself: nothing here may lead to what draws, or to what starts a thread.
 */

/** Specks on a screen of `area` cells, light against a young galaxy's, shift (cells a slope) and its most, the longest arc, sparks, the share of the voids' specks shown. */
export const HOW = { area: 640 * 360, count: 4600, light: 0.5, shift: 22, most: 8, arc: 11, sparks: 70, bare: 0.36 };
/** The light laid along the threads at the widest view, against the rest: how many times the specks, how many times as long, how much lighter, the share of the shift (so that it lies close along each thread); the share of the voids' specks left there. */
export const WIDE = { more: 4, arc: 3, tone: 0.75, shift: 0.6, bare: 0.12 };
/** How thick the goo must be against about it to start to bend what is behind it, and to bend it all it can. */
export const BENDS = { from: -0.15, full: 0.75 };

/** The far light's dyes, by their share: cool, with a few reddened by distance. */
export const FAR_DYES: readonly Parameters<typeof dye>[1][] = ['royal-blue', 'light-blue', 'royal-blue', 'orchid', 'light-blue', 'royal-blue', 'mint', 'orchid', 'light-blue', 'coral'];
/** Each dye in so many steps of light (an ink is its dye times this, and its step). */
export const TONES = 6;

/* ---------------------------------------------------------------- the goo's own density, as a field */

export const FW = 256;
export const FH = 128;
/**
 * `ridge`: how much thicker the goo is here than about (its logarithm against its own wide average): over 0 on the threads and
 * knots, under it in the voids. `gx`, `gy`: its slope. `c2`, `s2`: the way ACROSS the thread, as twice its angle, as long as
 * the thread is sure (0: no way, 1: a straight thread). `was`: the field before it, while it is still whole (its `bucket` under
 * this one's), and `since`: the moment this one took its place (-1: at once).
 */
export type Field = { bucket: number; ridge: Float32Array; gx: Float32Array; gy: Float32Array; c2: Float32Array; s2: Float32Array; outside: number; was: Field | null; since: number };
export const SIZE = FW * FH;
export const newField = (): Field => {
  const make = (): Float32Array => new Float32Array(SIZE);
  return { bucket: -1, ridge: make(), gx: make(), gy: make(), c2: make(), s2: make(), outside: 0, was: null, since: -1 };
};

/** A field's own copy (the one being laid from is not the live one: see `drawThreads`). */
export function copyField(to: Field, from: Field): void {
  to.bucket = from.bucket;
  to.ridge.set(from.ridge);
  to.gx.set(from.gx);
  to.gy.set(from.gy);
  to.c2.set(from.c2);
  to.s2.set(from.s2);
  to.outside = from.outside;
  to.was = null;
  to.since = from.since;
}

/**
 * What is felt at a place, held in one object (each number of it stays where it is, whoever writes it). By `slopeAt`: the field there, between its squares: its slope, how thick (`here`), and the way along the thread (`alongX`, `alongY`, sure by
 * `sure`). By `gather`: a point of the far light moved by what is in front of it (`bentX`, `bentY`), how hard it is bent (`pull`, 0 to 1), and the way it is drawn out (`wayX`, `wayY`, as long as `wayLong`, 0 to 1).
 * `keeps`: how much of its light a speck keeps (it stands aside for a glimpse).
 */
export const FELT = { slopeX: NaN, slopeY: NaN, here: NaN, alongX: NaN, alongY: NaN, sure: NaN, bentX: NaN, bentY: NaN, pull: NaN, wayX: NaN, wayY: NaN, wayLong: NaN, keeps: NaN };
export function slopeAt(f: Field, x: number, y: number): void {
  const px = (x / W) * FW - 0.5;
  const py = (y / H) * FH - 0.5;
  const ix = Math.floor(px);
  const iy = Math.floor(py);
  const tx = px - ix;
  const ty = py - iy;
  const xa = ix & (FW - 1);
  const xb = (ix + 1) & (FW - 1);
  const ya = (iy & (FH - 1)) * FW;
  const yb = ((iy + 1) & (FH - 1)) * FW;
  const a = ya + xa;
  const b = ya + xb;
  const c = yb + xa;
  const d = yb + xb;
  const wa = (1 - tx) * (1 - ty);
  const wb = tx * (1 - ty);
  const wc = (1 - tx) * ty;
  const wd = tx * ty;
  FELT.slopeX = f.gx[a] * wa + f.gx[b] * wb + f.gx[c] * wc + f.gx[d] * wd;
  FELT.slopeY = f.gy[a] * wa + f.gy[b] * wb + f.gy[c] * wc + f.gy[d] * wd;
  FELT.here = f.ridge[a] * wa + f.ridge[b] * wb + f.ridge[c] * wc + f.ridge[d] * wd;
  const co = f.c2[a] * wa + f.c2[b] * wb + f.c2[c] * wc + f.c2[d] * wd;
  const si = f.s2[a] * wa + f.s2[b] * wb + f.s2[c] * wc + f.s2[d] * wd;
  FELT.sure = Math.sqrt(co * co + si * si);
  // Half the angle of (co, si), a quarter turn on.
  const cosine = FELT.sure > 1e-6 ? co / FELT.sure : 1;
  FELT.alongY = Math.sqrt(Math.max(0, (1 + cosine) / 2));
  FELT.alongX = si < 0 ? Math.sqrt(Math.max(0, (1 - cosine) / 2)) : -Math.sqrt(Math.max(0, (1 - cosine) / 2));
}

/* ---------------------------------------------------------------- small numbers */

export const fold = (v: number, span: number): number => v - span * Math.floor(v / span);
export function dealt(a: number, b: number, c: number): number {
  let v = Math.imul(a ^ 0x2f8a5c31, 0x9e3779b1) ^ Math.imul(b + 0x3c6ef372, 0x85ebca6b) ^ Math.imul(c + 0x1b873593, 0xc2b2ae35);
  v = Math.imul(v ^ (v >>> 15), 0x2c1b3c6d);
  v = Math.imul(v ^ (v >>> 12), 0x297a2d39);
  return (v ^ (v >>> 15)) >>> 0;
}

/** By the threads alone, at (`ux`, `uy`) of the universe. */
export function gather(x: number, y: number, ux: number, uy: number, field: Field, most: number): void {
  slopeAt(field, ux, uy);
  const steep = Math.sqrt(FELT.slopeX * FELT.slopeX + FELT.slopeY * FELT.slopeY);
  FELT.bentX = x;
  FELT.bentY = y;
  FELT.pull = ease((FELT.here - BENDS.from) / (BENDS.full - BENDS.from));
  FELT.wayX = FELT.alongX;
  FELT.wayY = FELT.alongY;
  FELT.wayLong = FELT.sure * FELT.pull;
  if (steep > 1e-4) {
    // Gathered to the ridge, as a lens gathers: it crowds along the threads, and the voids empty.
    const size = (most * (1 - Math.exp((-steep * HOW.shift) / HOW.most))) / steep;
    FELT.bentX += FELT.slopeX * size;
    FELT.bentY += FELT.slopeY * size;
  }
}

/** How much longer arcs and shifts are at this zoom. */
export const grownBy = (z: number): number => Math.min(3, Math.max(1.5, z ** 0.35));

/* ---------------------------------------------------------------- a set of threads */

/**
 * At the widest view the galaxies, a cell each, hide most of the far light, so there the threads have more of their own: the
 * light bent right along them, close and drawn out. It lies on the thread that bends it, so it goes with the web: it is made
 * once each of the field's moments (a piece of it a frame), over the whole universe at its widest size, and drawn by looking up.
 * `x`, `y`: its cells; `ink`: which of the inks; `luck`: its place in the fading as you come in; `on`: which one is on each cell; `cell`: which of the screen's cells each is on, seen as `seenAs` (-1: none).
 */
/** `wide` by `tall`: the grid it was laid on (GL6c: drawn on it, whatever the grid the next is laid on). */
/** `ways`: how each slides from the set before (`slide.ts`); `stands`: where each is, for a set with none (the first of a sky; one laid on another grid). */
export type Laid = { ways: Ways | null; stands: Ways | null; pair: Int32Array | null; taken: Uint8Array | null; bucket: number; n: number; wide: number; tall: number; x: Int16Array; y: Int16Array; ink: Uint8Array; luck: Uint8Array; on: Int32Array; seenAs: string; cell: Int32Array };
/** Which of the far dyes it takes, by turns: fewer of the strongest blue, which so much of it would turn it all to. */
const LAID_DYES = [1, 3, 0, 4, 3, 6, 8, 2];
export const newLaid = (): Laid => ({ ways: null, stands: null, pair: null, taken: null, bucket: -1, n: 0, wide: 0, tall: 0, x: new Int16Array(0), y: new Int16Array(0), ink: new Uint8Array(0), luck: new Uint8Array(0), on: new Int32Array(0), seenAs: '', cell: new Int32Array(0) });

/**
 * NO HITCH: what a picture gives to finding the twins (`pairLaid`), in older cells looked at: so many for each there is (about 2 ms at 384 x 216), between two
 * bounds. Counted, not timed, so that the same picture is the same on every machine.
 */
export const TWINS = { each: 6, least: 330_000, most: 700_000 };
/** The twins being found: the two sets, the older's places on the newer's grid, the older by square and dye (`start`, `order`). */
type Twins = { now: Laid; was: Laid; wide: number; tall: number; pair: Int32Array; taken: Uint8Array; wx: Float64Array; wy: Float64Array; G: number; gw: number; gh: number; start: Int32Array; order: Int32Array; left: number };

/** The older cells still free, put in squares of `G`, by dye. */
function twinSquares(t: Twins, G: number): void {
  const { was, taken, wx, wy, wide, tall } = t;
  const dyes = FAR_DYES.length;
  const gw = Math.ceil(wide / G);
  const gh = Math.ceil(tall / G);
  const start = new Int32Array(gw * gh * dyes + 1);
  const at = new Int32Array(was.n);
  for (let j = 0; j < was.n; j += 1) {
    if (taken[j] !== 0) continue;
    const square = Math.max(0, Math.min(gh - 1, Math.floor(wy[j] / G))) * gw + Math.max(0, Math.min(gw - 1, Math.floor(wx[j] / G)));
    at[j] = square * dyes + ((was.ink[j] / TONES) | 0);
    start[at[j] + 1] += 1;
  }
  for (let c = 1; c < start.length; c += 1) start[c] += start[c - 1];
  const fill = start.slice(0, start.length - 1);
  const order = new Int32Array(start[start.length - 1]);
  for (let j = 0; j < was.n; j += 1) if (taken[j] === 0) order[fill[at[j]]++] = j;
  Object.assign(t, { G, gw, gh, start, order });
}

/** How many older cells the last `twinOf` looked at. */
let looked = 0;
/** The nearest free older cell to the newer cell (`X`, `Y`) in its own square and the eight round it, of its dye; -1: none. */
function twinOf(X: number, Y: number, dye: number, t: Twins): number {
  const { wide, tall, taken, wx, wy, G, gw, gh, start, order } = t;
  const gx = Math.min(gw - 1, Math.floor(X / G));
  const gy = Math.min(gh - 1, Math.floor(Y / G));
  // (The nearest there could be in the squares to each side.)
  const toLeft = X - gx * G;
  const toRight = Math.max(0, Math.min((gx + 1) * G, wide - 0.5) - X);
  const toTop = Y - gy * G;
  const toFoot = Math.max(0, Math.min((gy + 1) * G, tall - 0.5) - Y);
  let best = -1;
  let rank = -1;
  let near = G * G + 1;
  looked = 9;
  // (Its own square first; of two as near, the one that comes first reading the nine row by row: `turn`.)
  for (let n = 0; n < 9; n += 1) {
    const turn = n === 0 ? 4 : n <= 4 ? n - 1 : n;
    const oy = ((turn / 3) | 0) - 1;
    const ox = (turn % 3) - 1;
    const ex = ox < 0 ? toLeft : ox > 0 ? toRight : 0;
    const ey = oy < 0 ? toTop : oy > 0 ? toFoot : 0;
    if (ex * ex + ey * ey > near) continue;
    const c = (((gy + oy + gh) % gh) * gw + ((gx + ox + gw) % gw)) * FAR_DYES.length + dye;
    const end = start[c + 1];
    looked += end - start[c];
    for (let q = start[c]; q < end; q += 1) {
      const j = order[q];
      if (taken[j] === 1) continue;
      let dx = X - wx[j];
      let dy = Y - wy[j];
      if (dx > wide / 2) dx -= wide;
      else if (dx < -wide / 2) dx += wide;
      if (dy > tall / 2) dy -= tall;
      else if (dy < -tall / 2) dy += tall;
      const d = dx * dx + dy * dy;
      if (d < near || (d === near && turn < rank)) {
        near = d;
        best = j;
        rank = turn;
      }
    }
  }
  return best;
}
/** One bite: twins for the newer cells from `i` on, `spent` of the bite gone already; the cell it got to, and in `bitten` how much is gone. */
let bitten = 0;
function twinsFrom(t: Twins, i: number, bite: number, spent: number): number {
  const { now, pair, taken } = t;
  for (; i < now.n && spent < bite; i += 1) {
    if (pair[i] >= 0) continue;
    const best = twinOf(now.x[i], now.y[i], (now.ink[i] / TONES) | 0, t);
    spent += looked;
    if (best < 0) continue;
    pair[i] = best;
    taken[best] = 1;
    t.left -= 1;
  }
  bitten = spent;
  return i;
}

/** The squares of each round: how far a twin is looked for. */
const ROUNDS = [6, 18, 54] as const;
/** The twins found one by one. */
function plainly(now: Laid, was: Laid, wide: number, tall: number): Finder {
  // (GL6c: the one before may be on another grid: read on this one.)
  const [rx, ry] = [wide / was.wide, tall / was.tall];
  const [wx, wy] = [new Float64Array(was.n), new Float64Array(was.n)];
  for (let j = 0; j < was.n; j += 1) {
    wx[j] = (was.x[j] + 0.5) * rx - 0.5;
    wy[j] = (was.y[j] + 0.5) * ry - 0.5;
  }
  const t: Twins = { now, was, wide, tall, pair: new Int32Array(now.n).fill(-1), taken: new Uint8Array(was.n), wx, wy, G: 0, gw: 0, gh: 0, start: new Int32Array(0), order: new Int32Array(0), left: now.n };
  let gone = 0;
  return {
    squares: (G) => twinSquares(t, G),
    find(i, bite, spent) {
      const at = twinsFrom(t, i, bite, spent);
      gone = bitten;
      return at;
    },
    bitten: () => gone,
    left: () => t.left,
    done: () => ({ pair: t.pair, taken: t.taken }),
  };
}

/**
 * Which of the older set's cells each of the newer set's is the same speck as (-1: none): the nearest cell of the same dye, in
 * widening rounds (10, 30, 60 cells), each older cell taken once. So a set slides into the next rather than swapping.
 * A bite at a time (NO HITCH: it was 70 ms in one picture, and more after a while away). The older are kept by square AND dye, the square the speck is in
 * is looked at first, and a square all of which is farther than the nearest yet is left out: the same twins, for a fifth of the looking.
 */
function* pairLaid(now: Laid, was: Laid, wide: number, tall: number, finer = 1): Generator<void, void> {
  now.pair = null;
  now.taken = null;
  now.ways = null;
  if (was.bucket < 0 || was.n === 0 || now.n === 0) return;
  // (By the kernel where there is one, else one by one: the same.)
  const t = twinsByKernel(now, was, ROUNDS[0]) ?? plainly(now, was, wide, tall);
  const bite = Math.min(TWINS.most, Math.max(TWINS.least, was.n * TWINS.each)) / finer;
  let spent = was.n;
  for (const G of ROUNDS) {
    // (Putting them in squares is as much work as looking at so many.)
    t.squares(G);
    spent += was.n;
    for (let i = t.find(0, bite, spent); i < now.n; i = t.find(i, bite, 0)) yield;
    spent = t.bitten();
    if (t.left() * 50 < now.n) break;
  }
  Object.assign(now, t.done());
  now.ways = waysOf(now, was);
}

/** The rows of the web's threads on this grid. */
const rowsOf = (most: number): number => Math.max(2, Math.round(Math.sqrt(((WIDE.more * HOW.count * most) / HOW.area) * 2))) >> 1;

/**
 * NO HITCH: the next set laid and its twins in the one before it found, over as many pictures as the laying alone was given (some thirteen: it takes the old one's
 * place at the very moment it always did), or more if there is more to find (the web seen again after a while away): the old set stands till then. `finer`: how much smaller its bites
 * are (THE MAP GATHERS GENTLY: `FINER`).
 */
export function* nextThreads(out: Laid, was: Laid, field: Field, wide: number, tall: number, finer = 1): Generator<void, void> {
  const rows = rowsOf(wide * tall);
  const pictures = Math.ceil(rows / Math.ceil(rows / 12)) + 1;
  let spent = 1;
  for (const _ of layThreads(out, field, wide, tall, finer)) {
    spent += 1;
    yield _;
  }
  for (const _ of pairLaid(out, was, wide, tall, finer)) {
    spent += 1;
    yield _;
  }
  for (; spent < pictures; spent += 1) yield;
}

function* layThreads(out: Laid, field: Field, wide: number, tall: number, finer = 1): Generator<void, void> {
  const most = wide * tall;
  if (out.on.length !== most) Object.assign(out, { x: new Int16Array(most), y: new Int16Array(most), ink: new Uint8Array(most), luck: new Uint8Array(most), on: new Int32Array(most), cell: new Int32Array(most) });
  out.on.fill(0);
  out.n = 0;
  out.wide = wide;
  out.tall = tall;
  out.pair = null;
  out.taken = null;
  out.ways = null;
  out.stands = null;
  out.seenAs = '';
  out.bucket = field.bucket;
  const { on } = out;
  const longer = grownBy(1);
  const shift = HOW.most * longer * WIDE.shift;
  const cols = Math.max(2, Math.round(Math.sqrt(((WIDE.more * HOW.count * most) / HOW.area) * 2)));
  const rows = rowsOf(most);
  const [px, py] = [wide / cols, tall / rows];
  const lay = (x: number, y: number, ink: number, luck: number): void => {
    const cx = fold(Math.floor(x), wide);
    const cy = fold(Math.floor(y), tall);
    const cell = cy * wide + cx;
    let k = on[cell] - 1;
    if (k < 0) {
      k = out.n;
      out.n += 1;
      on[cell] = out.n;
      out.x[k] = cx;
      out.y[k] = cy;
    } else if (out.ink[k] % TONES >= ink % TONES) return;
    out.ink[k] = ink;
    out.luck[k] = luck;
  };
  for (let r = 0; r < rows; r += 1) {
    if (r > 0 && r % Math.ceil(rows / (6 * finer)) === 0) yield;
    for (let c = 0; c < cols; c += 1) {
      const seed = dealt(c, r, 11);
      const luck = dealt(seed, 11, 7);
      const x = (c + (seed & 1023) / 1024) * px;
      const y = (r + ((seed >>> 10) & 1023) / 1024) * py;
      gather(x, y, (x / wide) * W, (y / tall) * H, field, shift);
      const shown = Math.min(1, (-0.25 + 1.75 * FELT.pull - ((luck >>> 16) & 255) / 256) * 8);
      if (shown <= 0.12) continue;
      const u = (luck & 1023) / 1024;
      const step = Math.min(TONES - 1, Math.floor((0.2 + 0.3 * u * u + FELT.pull * (0.275 + 0.275 * u + WIDE.tone)) * shown * TONES));
      const base = LAID_DYES[(luck >>> 10) & 7] * TONES;
      const arc = Math.min(40, Math.floor(1 + HOW.arc * longer * WIDE.arc * FELT.wayLong * FELT.wayLong * (0.35 + ((luck >>> 20) & 255) / 300)));
      const [sx, sy, dx, dy] = [FELT.bentX, FELT.bentY, FELT.wayX, FELT.wayY];
      lay(sx, sy, base + step, seed >>> 24);
      for (let side = -1; side <= 1; side += 2) {
        let [ax, ay, ux, uy] = [sx, sy, dx * side, dy * side];
        const steps = side < 0 ? (arc - 1) >> 1 : arc >> 1;
        for (let q = 1; q <= steps; q += 1) {
          ax += ux;
          ay += uy;
          // From its middle out: bright, then less.
          const far = q / (steps + 1);
          lay(ax, ay, base + Math.max(0, step - (far < 0.6 ? 0 : 1)), seed >>> 24);
          // (The field's squares are three cells here: the way along it is asked every third one.)
          if (q % 3 !== 0) continue;
          slopeAt(field, (ax / wide) * W, (ay / tall) * H);
          const turn = FELT.alongX * ux + FELT.alongY * uy < 0 ? -1 : 1;
          ux = FELT.alongX * turn;
          uy = FELT.alongY * turn;
        }
      }
    }
  }
  yield;
  // Put in the screen's own order, row by row: quicker drawn.
  const [inks, lucks] = [out.ink.slice(0, out.n), out.luck.slice(0, out.n)];
  for (let cell = 0, k = 0; cell < most; cell += 1) {
    if (on[cell] === 0) continue;
    const was = on[cell] - 1;
    out.x[k] = cell % wide;
    out.y[k] = (cell / wide) | 0;
    out.ink[k] = inks[was];
    out.luck[k] = lucks[was];
    k += 1;
  }
  yield;
}

/* ---------------------------------------------------------------- what the helper thread does */

/** What is asked of it: the set to be laid from `field` after the one before, which is `was`, or the one it laid as `after` (neither: the first of a sky). */
export type ThreadsAsked = { readonly id: number; readonly field: Field; readonly was: { readonly bucket: number; readonly n: number; readonly wide: number; readonly tall: number; readonly x: Int16Array; readonly y: Int16Array; readonly ink: Uint8Array } | null; readonly after: number; readonly wide: number; readonly tall: number; readonly finer: number };
/** The set, and after how many pictures the page would have had it (`spent`); `laid` null: it has not the one before. */
export type ThreadsMade = { readonly id: number; readonly spent: number; readonly laid: Pick<Laid, 'ways' | 'pair' | 'taken' | 'bucket' | 'n' | 'wide' | 'tall' | 'x' | 'y' | 'ink' | 'luck'> | null };
export function threadsHand(): (asked: ThreadsAsked) => ThreadsMade {
  // (Its own last set, and the one it lays into: by turns, so nothing large is made anew.)
  let [last, next, known] = [newLaid(), newLaid(), 0];
  return ({ id, field, was: given, after, wide, tall, finer }) => {
    if (given === null && after !== known && after !== 0) return { id, spent: 0, laid: null };
    const was: Laid = given !== null ? { ...newLaid(), ...given } : after === 0 ? newLaid() : last;
    let spent = 0;
    for (const _ of nextThreads(next, was, field, wide, tall, finer)) spent += 1;
    [last, next, known] = [next, last, id];
    const { n, bucket, ways, pair, taken } = last;
    return { id, spent, laid: { ways, pair, taken, bucket, n, wide, tall, x: last.x.slice(0, n), y: last.y.slice(0, n), ink: last.ink.slice(0, n), luck: last.luck.slice(0, n) } };
  };
}
/** The lists of an answer that go over whole, uncopied. */
export function threadsParcels({ laid }: ThreadsMade): Transferable[] {
  if (laid === null) return [];
  return [laid.x, laid.y, laid.ink, laid.luck, laid.pair, laid.taken, ...Object.values(laid.ways ?? {})].filter((list) => ArrayBuffer.isView(list)).map((list) => list.buffer as ArrayBuffer);
}
