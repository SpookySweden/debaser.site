/**
 * NEBULAE, ROUND YOU: the gas right about you is not kept as a picture, it is looked at anew in each. A third to a half of what is seen from within a cloud lies nearer than a quarter of it, and a kept picture of that is wrong after a hand's breadth (measured: `Temp/nebula-near/shells.cjs`).
 *
 * - THE AIR of a cloud (`airing`, the helper, once for each age): all of it as a block of knots, each with the light its gas gives off or throws back there, in three colours, and its dust. It holds from wherever you look.
 * - A kept sky (`kept.ts`) that is OPEN leaves out a BALL of gas round the place it was looked at from (`march.ts` `BALL_ROUND`), and `layAir` fills just that ball from the air as you see it from where you ARE: a line for every 8 x 8 cells, a few steps through the ball, laid soft between the lines and
 *   scattered by dots. So no gas is ever missing or there twice, and near gas goes by as you move.
 * - GRAINS AND WISPS (`grainsIn`) have places of their own in the cloud, are there only where there is gas, and have its light.
 *
 * PURE: no clock, no browser, no chance; what decides a shape or a colour here hangs on sums and roots alone.
 */
import { newSeen, see, type Eye } from '../../seeing/layers';
import { nothing } from '../../seeing/matter';
import { airByKernel, walkedByKernel } from './laying';
import { LINES, lookedMany, tell, type Looked } from './looking';
import { expOf, look, NEARER, newTold, SKYLIT, thinly, BALL_ROUND } from './march';
import type { Volume } from './volume';

/** Knots a side of an air, and what each has: red, green, blue, dust, and how much of its light is thrown on the way it was going. */
export const KNOTS = 96;
/** ...and of the small ones that are there before it. */
export const SOFT_KNOTS = 64;
const HAS = 5;
export type Air = { readonly n: number; readonly cells: Uint16Array; /** What a whole number of each stands for. */ readonly by: Float32Array; /** How bright it is round each place in the cloud (`march.ts` `brightRound`). */ readonly bright?: Float32Array; readonly lamps: readonly { readonly x: number; readonly y: number; readonly z: number; readonly power: number }[]; /** Of a dark cloud: the more dust a line meets, the less of the galaxy's light is left on it (`march.ts` `SKYLIT`). */ readonly dark?: boolean; /** Two airs as one (`mixedAir`). */ readonly mixed?: Mixed };
/** So much of each of what `a` says and so much of `b`; all that ever come of the same two have one `place` in the kernel's memory. */
export type Mixed = { readonly a: Air; readonly b: Air; readonly p: Float32Array; readonly q: Float32Array; readonly place: object };
const WHOLE = 65535;
/** The most dust a knot has (so much that a step or two of it is a wall). */
const MOST = 120;

/** Makes a cloud's air, a row of knots at a time. (`inside` 0: as it is for one who stands before it, with no thin gas between its threads.) */
export function* airing(v: Volume, on: readonly boolean[], eye: Eye, n = KNOTS, inside = 1): Generator<void, Pick<Air, 'cells' | 'by'>, void> {
  const raw = new Float32Array(n ** 3 * HAS);
  const most = new Float32Array(HAS);
  const [told, seen, part] = [newTold(), newSeen(), nothing()];
  const step = 2 / (n - 1);
  const how = { near: 1, inside, pixel: step, cell: step, to: step, whole: true as const };
  const ways = new Float64Array(LINES * 6);
  let had: Looked | null = null;
  for (let k = 0; k < n; k += 1) {
    for (let j = 0; j < n; j += 1) {
      // (A row of knots at a time, by the kernel where there is one.)
      const [y, z] = [j * step - 1, k * step - 1];
      const knots: number[] = [];
      for (let i = 0; i < n; i += 1) if ((i * step - 1) ** 2 + y * y + z * z <= 0.94) knots.push(i);
      knots.forEach((i, nth) => ways.set([i * step - 1 - step / 2, y, z, 1, 0, 0], nth * 6));
      const looked: Looked | null = knots.length === 0 ? null : lookedMany(v, on, ways, knots.length, 0.5, 1, how, had);
      had = looked ?? had;
      for (let nth = 0; nth < knots.length; nth += 1) {
        const i = knots[nth];
        if (looked !== null) tell(looked, nth, told);
        else look(v, on, i * step - 1 - step / 2, y, z, 1, 0, 0, 0.5, told, 1, how);
        if (told.n === 0) continue;
        let [r, g, b, own, all, left] = [0, 0, 0, 0, 0, 1];
        for (let q = told.n - 1; q >= 0; q -= 1) {
          see(told.slab[q], eye, seen);
          r = r * seen.passR + seen.r;
          g = g * seen.passG + seen.g;
          b = b * seen.passB + seen.b;
          left *= seen.passG;
          all += seen.r + seen.g + seen.b;
          Object.assign(part, told.slab[q], { glow: 0 });
          see(part, eye, seen);
          own += seen.r + seen.g + seen.b;
        }
        const o = ((k * n + j) * n + i) * HAS;
        // (As the walk takes it back: `left` is one over 1 + e + e2 / 2, and what a step gives is dimmed by its own dust. No more dust than `MOST`, and then as much less light: how bright a wall is stays the same.)
        const e = Math.sqrt(2 / Math.max(1e-6, left) - 1) - 1;
        const less = Math.min(1, (MOST * step) / Math.max(1e-9, e));
        const by = less / (step * (e > 1e-3 ? (1 - left) / e : 1));
        raw[o] = r * by;
        raw[o + 1] = g * by;
        raw[o + 2] = b * by;
        raw[o + 3] = (e * less) / step;
        // (A dark one's dust throws on the galaxy's light, by how much more of it comes from one side.)
        raw[o + 4] = v.kind === 'dark' ? (v.sky === undefined ? 0 : inside * Math.min(1, Math.sqrt(v.sky[0] * v.sky[0] + v.sky[1] * v.sky[1] + v.sky[2] * v.sky[2]))) : all > 0 && thinly[0] > 0 ? (own / all) * (thinly[1] / thinly[0]) : 0;
        for (let c = 0; c < HAS; c += 1) if (raw[o + c] > most[c]) most[c] = raw[o + c];
      }
      yield;
    }
  }
  // (A small one is made even with what is about each knot: a thread met by one and missed by the next was a string of blobs.)
  if (n < KNOTS) {
    for (const apart of [HAS, n * HAS, n * n * HAS]) {
      const was = Float32Array.from(raw);
      for (let o = apart; o < raw.length - apart; o += 1) if (o % HAS !== 3) raw[o] = (was[o - apart] + 2 * was[o] + was[o + apart]) / 4;
    }
    most.fill(0);
    for (let o = 0; o < raw.length; o += 1) if (raw[o] > most[o % HAS]) most[o % HAS] = raw[o];
    yield;
  }
  const cells = new Uint16Array(raw.length);
  const by = most.map((q) => q / WHOLE);
  for (let o = 0; o < raw.length; o += 1) if (raw[o] > 0) cells[o] = Math.round(raw[o] / by[o % HAS]);
  return { cells, by };
}

/* ------------------------------------------------------------------ the page's side */

/** Two airs of one cloud as one, `share` of it the second's: knot by knot. (In tenths, and the last few are kept: it is a million sums, and a page that stands still makes none.) The kernel makes those sums where it needs them (`laying.ts` `airIn`), and the page only where somebody reads its `cells`. */
type Mix = { readonly a: Air; readonly b: Air; share: number; air: Air; cells: Uint16Array | null; /** Whose sums `cells` are. */ of: Air | null };
const mixes: Mix[] = [];
export function mixedAir(a: Air, b: Air, share_: number): Air {
  const share = Math.round(share_ * 10) / 10;
  if (share <= 0 || a.n !== b.n) return share < 0.5 ? a : b;
  if (share >= 1) return b;
  const had = mixes.find((m) => m.a === a && m.b === b);
  if (had?.share === share) return had.air;
  const by = a.by.map((v, c) => Math.max(v, b.by[c]));
  const [p, q] = [a.by.map((v, c) => (v / Math.max(1e-30, by[c])) * (1 - share)), b.by.map((v, c) => (v / Math.max(1e-30, by[c])) * share)];
  const mix: Mix = had ?? { a, b, share, air: a, cells: null, of: null };
  const air: Air = { n: a.n, get cells() { return mixedCells(mix, air); }, by, lamps: a.lamps, dark: a.dark, mixed: { a, b, p, q, place: mix } };
  Object.assign(mix, { share, air });
  if (had === undefined) {
    if (mixes.length >= 2) mixes.shift();
    mixes.push(mix);
  }
  return air;
}
function mixedCells(mix: Mix, air: Air): Uint16Array {
  if (mix.of === air && mix.cells !== null) return mix.cells;
  const { a, b, p, q } = air.mixed as Mixed;
  const [x, y] = [a.cells, b.cells];
  const cells = (mix.cells ??= new Uint16Array(x.length));
  const [p0, p1, p2, p3, p4] = p;
  const [q0, q1, q2, q3, q4] = q;
  for (let o = 0; o < cells.length; o += HAS) {
    // (Half of a block is outside its cloud.)
    if (x[o + 3] === 0 && y[o + 3] === 0 && x[o] === 0 && y[o] === 0) {
      if (cells[o] !== 0 || cells[o + 3] !== 0) cells.fill(0, o, o + HAS);
      continue;
    }
    cells[o] = x[o] * p0 + y[o] * q0;
    cells[o + 1] = x[o + 1] * p1 + y[o + 1] * q1;
    cells[o + 2] = x[o + 2] * p2 + y[o + 2] * q2;
    cells[o + 3] = x[o + 3] * p3 + y[o + 3] * q3;
    cells[o + 4] = x[o + 4] * p4 + y[o + 4] * q4;
  }
  mix.of = air;
  return cells;
}

/** The camera in the cloud's own places. */
type From = { x: number; y: number; z: number; fx: number; fy: number; fz: number; rx: number; ry: number; rz: number; ux: number; uy: number; uz: number; focal: number };
/** Cells from one line to the next (and in the big dots of a flight, for haze has no edges), and steps along each. */
const APARTS = [8, 12] as const;
let APART: number = APARTS[0];
const STEPS = 12;
/** ...and through the whole cloud, where no kept picture of it holds (`Ball.all`). */
const STEPS_ALL = 24;
const TURNS = 4;
const throws = new Float64Array(TURNS + 1);
/** What each line came to: red, green, blue, and how much is let through. */
let lines: Float32Array = new Float32Array(0);
let across = 0;
/** ...of a picture so large: there may have been none, or a tiny one nobody sees (`warmed`). */
let walkedW = 0;
let walkedH = 0;
/** How light becomes a share of a full ink here, and back: for one eye. */
type Tones = { readonly key: string; readonly to: Float32Array; readonly from: Float32Array };
const MANY = 4096;
const FULL = 12;
/** The last few made: as one sky gives way to another there are two. */
const made: Tones[] = [];
/** `shows`: `kept.ts`'s own, so much light as a share of a full ink. */
export function tonesOf(key: string, shows: (light: number) => number): Tones {
  for (const t of made) if (t.key === key) return t;
  const to = Float32Array.from({ length: MANY + 1 }, (_, n) => shows((n / MANY) * FULL));
  const from = new Float32Array(256);
  for (let q = 0, n = 0; q < 256; q += 1) {
    while (n < MANY && to[n] < q / 255) n += 1;
    // (What is on the screen came from this much light, as a share of 255 of it.)
    from[q] = q === 0 ? 0 : ((n / MANY) * FULL) / q;
  }
  if (made.length >= 6) made.shift();
  const mine = { key, to, from };
  made.push(mine);
  return mine;
}

/** Where the whole of a cloud ends, softly (as `airing` has it, 0.97 of its size). */
const WHOLE_CLOUD = { from: 0.9, to: 0.98 };
/** Whether `lines` are those of this very ball, seen from this very place. */
const walked = { air: null as Air | null, other: null as Air | null, key: new Float64Array(22) };
const asked = new Float64Array(22);
function isWalked(q: Ball, w: number, h: number, c: From): boolean {
  asked.set([w, h, APART, c.x, c.y, c.z, c.fx, c.fy, c.fz, c.rx, c.ry, c.rz, c.ux, c.uy, c.uz, c.focal, q.all === true ? 1 : 0, q.much, q.part, q.x, q.y, q.z]);
  if (walked.air === q.air && walked.other === q.other && walked.key.every((v, n) => v === asked[n])) return true;
  Object.assign(walked, { air: q.air, other: q.other });
  walked.key.set(asked);
  return false;
}
/** Walks through the ball round (bx, by, bz) along a line for every `APART` cells: what it gives and lets through, seen from the camera. `other`: the next age's air, `part` of the lines already its. */
/** Those of its lines that were wanted when it was walked last (null: all). */
let walkedOnly: Uint8Array | null = null;
function walk(ball: Ball, w: number, h: number, c: From): void {
  walkedOnly = null;
  const { air, other, part } = ball;
  const all = ball.all === true;
  const close = closeAt(ball.much);
  const much = all ? 1 : ball.much;
  const [bx, by, bz] = all ? [0, 0, 0] : [ball.x, ball.y, ball.z];
  const reach = all ? WHOLE_CLOUD : BALL_ROUND;
  const steps = all ? STEPS_ALL : STEPS;
  across = Math.ceil(w / APART) + 1;
  walkedW = w;
  walkedH = h;
  const down = Math.ceil(h / APART) + 1;
  // (By the kernel, where there is one: the same sums, and what is told here is in the order `Temp/nebula-near/laying.c` names it.)
  const before_ = (1 - ball.much) * (1 - ball.much);
  const quick = walkedByKernel(ball, w, h, APART, across, down, steps, [c.x, c.y, c.z, c.fx, c.fy, c.fz, c.rx, c.ry, c.rz, c.ux, c.uy, c.uz, c.focal, bx, by, bz, reach.to, 1 / (reach.to - reach.from), close * close, much, NEARER.forward, SKYLIT.heart * (1 - SKYLIT.core * before_), -SKYLIT.thick * (1 + (SKYLIT.sooner - 1) * before_), SKYLIT.rim, ball.much * SKYLIT.aside]);
  if (quick !== null) {
    lines = quick;
    walkedOnly = ball.only ?? null;
    return;
  }
  if (lines.length < (across * (down + 1) + 2) * 4) lines = new Float32Array((across * (down + 1) + 2) * 4);
  const { n } = air;
  const [row, page, last, wide] = [n * HAS, n * n * HAS, n - 1.001, (n - 1) / 2];
  const near2 = close * close;
  const r2 = reach.to * reach.to;
  const [ox, oy, oz] = [c.x - bx, c.y - by, c.z - bz];
  const inner = ox * ox + oy * oy + oz * oz - r2;
  const g = NEARER.forward;
  const span = 1 / (reach.to - reach.from);
  for (let j = 0, o = 0; j < down; j += 1) {
    for (let i = 0; i < across; i += 1, o += 4) {
      const a = (i * APART - w / 2) / c.focal;
      const b = (h / 2 - j * APART) / c.focal;
      const q = 1 / Math.sqrt(1 + a * a + b * b);
      const dx = (c.fx + c.rx * a + c.ux * b) * q;
      const dy = (c.fy + c.ry * a + c.uy * b) * q;
      const dz = (c.fz + c.rz * a + c.uz * b) * q;
      lines[o] = lines[o + 1] = lines[o + 2] = 0;
      lines[o + 3] = 1;
      const mid = -(ox * dx + oy * dy + oz * dz);
      const root = mid * mid - inner;
      if (root <= 0) continue;
      const half = Math.sqrt(root);
      const first = mid - half > 0 ? mid - half : 0;
      const long = mid + half - first;
      if (long <= 0) continue;
      const mine = other !== null && ((i * 7 + j * 11) & 15) < part * 16 ? other : air;
      const { cells, by: unit, lamps } = mine;
      const u0 = unit[0];
      const u1 = unit[1];
      const u2 = unit[2];
      const u3 = unit[3];
      const u4 = unit[4];
      // (How strongly the haze throws on toward the eye along this line: worked out at `TURNS` places of it, and evenly between.)
      for (let turn = 0; turn < TURNS; turn += 1) {
        const s = first + (long * (turn + 0.35)) / TURNS;
        const x = c.x + dx * s;
        const y = c.y + dy * s;
        const z = c.z + dz * s;
        let sum = 0;
        let weight = 1e-9;
        for (let k = 0; k < lamps.length; k += 1) {
          const l = lamps[k];
          const p = l.x - x;
          const r = l.y - y;
          const t = l.z - z;
          const far = p * p + r * r + t * t + 1e-6;
          const own = l.power / (far + 0.06);
          const under = 1 + g * g - (2 * g * (p * dx + r * dy + t * dz)) / Math.sqrt(far);
          sum += (own * (1 - g * g)) / (under * Math.sqrt(under));
          weight += own;
        }
        throws[turn] = sum / weight;
      }
      throws[TURNS] = throws[TURNS - 1];
      let red = 0;
      let green = 0;
      let blue = 0;
      let pass = 1;
      let dust = 0;
      let was = 0;
      // (From without they are all as long as each other.)
      const even = first < 0.3 ? 0.4 + 2 * first : 1;
      for (let k = 1; k <= steps; k += 1) {
        // (Short steps before the eye, longer ones farther on.)
        const share = k / steps;
        const to = share * (even + (1 - even) * share);
        const s = first + long * (was + to) * 0.5;
        const ds = long * (to - was);
        let along = (was + to) * 0.5 * TURNS - 0.35;
        along = along < 0 ? 0 : along;
        const t0 = throws[along | 0];
        const t1 = throws[(along | 0) + 1];
        along -= along | 0;
        was = to;
        const px = c.x + dx * s;
        const py = c.y + dy * s;
        const pz = c.z + dz * s;
        const from = Math.sqrt((px - bx) * (px - bx) + (py - by) * (py - by) + (pz - bz) * (pz - bz));
        let edge = (reach.to - from) * span;
        edge = edge <= 0 ? 0 : edge >= 1 ? 1 : edge * edge * (3 - 2 * edge);
        if (edge <= 0) continue;
        let x = (px + 1) * wide;
        let y = (py + 1) * wide;
        let z = (pz + 1) * wide;
        if (x < 0 || y < 0 || z < 0 || x > last || y > last || z > last) continue;
        const ix = x | 0;
        const iy = y | 0;
        const iz = z | 0;
        x -= ix;
        y -= iy;
        z -= iz;
        const p = iz * page + iy * row + ix * HAS;
        const w1 = (1 - x) * (1 - y);
        const w2 = x * (1 - y);
        const w3 = (1 - x) * y;
        const w4 = x * y;
        const v = 1 - z;
        const p2 = p + page;
        const stops = ((cells[p + 3] * w1 + cells[p + 8] * w2 + cells[p + row + 3] * w3 + cells[p + row + 8] * w4) * v + (cells[p2 + 3] * w1 + cells[p2 + 8] * w2 + cells[p2 + row + 3] * w3 + cells[p2 + row + 8] * w4) * z) * u3;
        const counts = ((s * s) / (s * s + near2)) * ds * edge * much;
        const thrown = ((cells[p + 4] * w1 + cells[p + 9] * w2 + cells[p + row + 4] * w3 + cells[p + row + 9] * w4) * v + (cells[p2 + 4] * w1 + cells[p2 + 9] * w2 + cells[p2 + row + 4] * w3 + cells[p2 + row + 9] * w4) * z) * u4;
        const e = stops * counts;
        dust += e;
        const lets = 1 / (1 + e + e * e * 0.5);
        // (What a step gives is dimmed by its own dust: of a wall only its skin is seen.)
        const by_ = pass * counts * (1 + thrown * (t0 + (t1 - t0) * along - 1)) * (e > 1e-3 ? (1 - lets) / e : 1);
        red += ((cells[p] * w1 + cells[p + 5] * w2 + cells[p + row] * w3 + cells[p + row + 5] * w4) * v + (cells[p2] * w1 + cells[p2 + 5] * w2 + cells[p2 + row] * w3 + cells[p2 + row + 5] * w4) * z) * u0 * by_;
        green += ((cells[p + 1] * w1 + cells[p + 6] * w2 + cells[p + row + 1] * w3 + cells[p + row + 6] * w4) * v + (cells[p2 + 1] * w1 + cells[p2 + 6] * w2 + cells[p2 + row + 1] * w3 + cells[p2 + row + 6] * w4) * z) * u1 * by_;
        blue += ((cells[p + 2] * w1 + cells[p + 7] * w2 + cells[p + row + 2] * w3 + cells[p + row + 7] * w4) * v + (cells[p2 + 2] * w1 + cells[p2 + 7] * w2 + cells[p2 + row + 2] * w3 + cells[p2 + row + 7] * w4) * z) * u2 * by_;
        pass *= lets;
        if (pass < 0.01) break;
      }
      if (air.dark === true && dust > 0) {
        const before = (1 - ball.much) * (1 - ball.much);
        const heart = SKYLIT.heart * (1 - SKYLIT.core * before);
        const left = heart + (1 - heart) * expOf(-SKYLIT.thick * (1 + (SKYLIT.sooner - 1) * before) * Math.max(0, dust / 0.921 - SKYLIT.rim));
        // (What is thrown aside is bluer than what comes straight on.)
        const aside = ball.much * SKYLIT.aside * Math.max(0, 1 - throws[0]);
        red *= left * (1 - 0.45 * aside);
        green *= left;
        blue *= left * (1 + 0.7 * aside);
      }
      lines[o] = red;
      lines[o + 1] = green;
      lines[o + 2] = blue;
      lines[o + 3] = pass;
    }
  }
}

/** An open sky's ball: whose air, round where (the cloud's own places), how much of it (`march.ts` `insideAt` there), and the next age's. */
export type Ball = { readonly air: Air; readonly other: Air | null; readonly part: number; readonly x: number; readonly y: number; readonly z: number; readonly much: number; /** All of the cloud, and no ball: there is no kept sky behind it. */ readonly all?: boolean; /** Only these of its lines are wanted (one for every `LINES_APART` cells across and down, 1 where it is): what the others say nobody looks at. */ readonly only?: Uint8Array };
/** How many cells lie between two lines through all of a cloud. */
export const LINES_APART = APARTS[1];
export type AirLaid = { readonly tones: Tones; readonly ground: number; readonly light: number; readonly hides: number; /** Which cells (their own of `scatter`, 0 to 256). */ readonly least: number; readonly most: number; readonly big: 0 | 1; readonly levels: number; /** 64 by 64 numbers from 0 to 255, no two alike side by side (`kept.ts` `WHICH`). */ readonly scatter: Uint8Array; readonly veil: number; readonly reds: number };
/**
 * The ball's gas over a kept sky, both still light and no ink (`stack`: three times eight bits and what is hidden behind it, as `kept.ts` stacks its depths), made into the page's tones on `sheet`, on every `every`th row from `first` on. `ball` null: the sky alone.
 */
export function layAir(sheet: Int32Array, stack: Int32Array, w: number, h: number, c: From, ball: Ball | null, first: number, every: number, how: AirLaid): void {
  const { ground, big, light, levels, scatter, veil, reds, least, most: end_ } = how;
  if (ball !== null) APART = APARTS[ball.all === true ? 1 : big];
  // (A picture gone over in several goes looks through it once.)
  if (ball !== null && (!isWalked(ball, w, h, c) || (walkedOnly !== null && walkedOnly !== ball.only))) walk(ball, w, h, c);
  const airy = ball !== null;
  // (Of all of a cloud there is nothing on the stack.)
  if (airByKernel(sheet, ball?.all === true ? null : stack, w, h, airy ? lines : null, across, APART, first, every, how, MANY / FULL)) return;
  const { to, from } = how.tones;
  const pageR = ground & 255;
  const pageG = (ground >>> 8) & 255;
  const pageB = (ground >>> 16) & 255;
  const wide = across * 4;
  const unit = MANY / FULL;
  const gap = APART;
  const one = 1 / gap;
  const far = lines;
  const hides = how.hides;
  const both = veil | reds;
  // (In big dots two cells side by side are one, and are worked out once.)
  const pair = big === 1 ? 2 : 1;
  for (let j = first; j < h; j += every) {
    const y = (j / gap) | 0;
    const f = (j - y * gap) * one;
    const noise = ((j >> big) & 63) << 6;
    let at = j * w;
    for (let i0 = 0, k = y * wide; i0 < w; i0 += gap, k += 4) {
      let r = 0;
      let g = 0;
      let b = 0;
      let p = 1;
      let dr = 0;
      let dg = 0;
      let db = 0;
      let dp = 0;
      if (airy) {
        const m = k + wide;
        r = far[k] + (far[m] - far[k]) * f;
        g = far[k + 1] + (far[m + 1] - far[k + 1]) * f;
        b = far[k + 2] + (far[m + 2] - far[k + 2]) * f;
        p = far[k + 3] + (far[m + 3] - far[k + 3]) * f;
        dr = (far[k + 4] + (far[m + 4] - far[k + 4]) * f - r) * one;
        dg = (far[k + 5] + (far[m + 5] - far[k + 5]) * f - g) * one;
        db = (far[k + 6] + (far[m + 6] - far[k + 6]) * f - b) * one;
        dp = (far[k + 7] + (far[m + 7] - far[k + 7]) * f - p) * one;
      }
      const end = i0 + gap < w ? i0 + gap : w;
      for (let i = i0; i < end; i += pair, at += pair, r += dr * pair, g += dg * pair, b += db * pair, p += dp * pair) {
        const luck = scatter[noise + ((i >> big) & 63)];
        if (luck < least || luck >= end_) continue;
        const kept = stack[at];
        let x = r;
        let y2 = g;
        let z = b;
        const q0 = kept & 255;
        const q1 = (kept >>> 8) & 255;
        const q2 = (kept >>> 16) & 255;
        const top = q0 > q1 ? (q0 > q2 ? q0 : q2) : q1 > q2 ? q1 : q2;
        if (top > 0) {
          // (Dust takes the blue out of what comes through it, and leaves the red.)
          const back = from[top] * p;
          const gone = 0.3 * (1 - p);
          x += q0 * back * (1 + gone);
          y2 += q1 * back;
          z += q2 * back * (1 - gone);
        }
        const most = x > y2 ? (x > z ? x : z) : y2 > z ? y2 : z;
        const n = (most * unit) | 0;
        const level = most <= 0 ? 0 : (to[n > MANY ? MANY : n] * levels + luck / 256) | 0;
        const left = p * (1 - (kept >>> 24) / 255);
        const stops = (1 - left) * hides * 255;
        const marks = (luck < stops ? veil : 0) | (luck < 2 * stops ? reds : 0);
        const was = sheet[at];
        if (level <= 0 && stops < 2) continue;
        let a0 = pageR;
        let a1 = pageG;
        let a2 = pageB;
        if (level > 0) {
          const share = (level < levels ? level : levels) / levels;
          const by = (255 * share) / most;
          const rest = 1 - share;
          const e0 = pageR * rest + x * by - pageR;
          const e1 = pageG * rest + y2 * by - pageG;
          const e2 = pageB * rest + z * by - pageB;
          a0 += e0 > 0 ? e0 * light : 0;
          a1 += e1 > 0 ? e1 * light : 0;
          a2 += e2 > 0 ? e2 * light : 0;
        }
        if ((was & 0xffffff) !== 0) {
          // (Another cloud behind it.)
          const keeps = 1 - stops / 255;
          a0 += ((was & 255) - pageR) * keeps;
          a1 += (((was >>> 8) & 255) - pageG) * keeps;
          a2 += (((was >>> 16) & 255) - pageB) * keeps;
          a0 = a0 < 0 ? 0 : a0 > 255 ? 255 : a0;
          a1 = a1 < 0 ? 0 : a1 > 255 ? 255 : a1;
          a2 = a2 < 0 ? 0 : a2 > 255 ? 255 : a2;
        } else if (level <= 0) {
          sheet[at] = (was & both) | marks;
          if (pair === 2 && i + 1 < end) sheet[at + 1] = sheet[at];
          continue;
        }
        sheet[at] = (a0 | 0) | ((a1 | 0) << 8) | ((a2 | 0) << 16) | (was & both) | marks;
        if (pair === 2 && i + 1 < end) sheet[at + 1] = sheet[at];
      }
    }
  }
}
/**
 * The first open sky must not come with a jolt: a browser makes its quick version of these sums only once they have been done many times (the first picture took ten times as long as the next, 2026-12-25). So while that sky is still being made they are done on a picture of `TINY` cells nobody sees, once a picture, `TIMES` times.
 */
const TINY = [96, 48] as const;
export const TIMES = 90;
const small = { sheet: new Int32Array(TINY[0] * TINY[1]), stack: new Int32Array(TINY[0] * TINY[1]), px: new Uint32Array(TINY[0] * TINY[1]) };
/** ...and two small airs, that the mixing of two is warm as well. */
const tiny = [7919, 104729].map((odd): Air => ({ n: 16, cells: Uint16Array.from({ length: 16 ** 3 * HAS }, (_, o) => (o * odd) & 0x7fff), by: new Float32Array(HAS).fill(3e-5), lamps: [{ x: 0.2, y: 0.1, z: 0, power: 1 }] }));
export function warmed(air: Air, time: number, scatter: Uint8Array): void {
  const a = time * 0.07;
  const s = Math.sqrt(Math.max(0, 1 - (a % 1) * (a % 1)));
  const c = { x: 0.1, y: 0.05, z: 0.1, fx: a % 1, fy: 0, fz: s, rx: s, ry: 0, rz: -(a % 1), ux: 0, uy: 1, uz: 0, focal: 60 };
  for (let k = 0; k < small.stack.length; k += 1) small.stack[k] = ((k * 7919) & 0xffffff) | ((k & 127) << 24);
  small.sheet.fill(time & 1 ? 0x203040 : 0);
  const how: AirLaid = { tones: tonesOf('warm', (l) => Math.min(1, l / 6)), ground: 0x050703, light: 1, hides: 1, least: 0, most: 256, big: 0, levels: 16, scatter, veil: 0x01000000, reds: 0x02000000 };
  layAir(small.sheet, small.stack, TINY[0], TINY[1], c, { air, other: null, part: 0, x: 0.1, y: 0.05, z: 0.12, much: 1 }, 0, 1, how);
  layAir(small.sheet, small.stack, TINY[0], TINY[1], c, { air: mixedAir(tiny[0], tiny[1], 0.1 + (time % 8) / 10), other: null, part: 0, x: 0, y: 0, z: 0, much: 1, all: true }, 0, 16, how);
  grainsIn(small.px, TINY[0], TINY[1], c, air, 1, 1, 0x050703);
}
/** From where on near gas counts for one so deep in it (`march.ts` `NEAR` far out, `NEARER.close` all the way in). */
const closeAt = (much: number): number => 0.62 + (NEARER.close - 0.62) * much;
/** How much of what is behind the ball last walked through comes through it at a place of the screen (1: all). */
export function throughAir(w: number, h: number, sx: number, sy: number): number {
  if (w !== walkedW || h !== walkedH || sx < 0 || sy < 0 || sx >= w || sy >= h) return 1;
  return lines[(Math.round(sy / APART) * across + Math.round(sx / APART)) * 4 + 3];
}

/** Lets go of every air and all that was looked up in one: no cloud is near (`live.ts` `FAR_OFF`). */
export function forgetAirs(): void {
  mixes.length = 0;
  Object.assign(walked, { air: null, other: null });
  lines = new Float32Array(0);
  [walkedW, walkedH] = [0, 0];
  Object.assign(near, { air: null, at: new Uint16Array(0), list: [], looked: 0 });
}

/* ------------------------------------------------------------------ grains and wisps */

const hash = (a: number, b: number, c: number, k: number): number => {
  let q = (Math.imul(a, 374761393) + Math.imul(b, 668265263) + Math.imul(c, 2147483647) + Math.imul(k, 1274126177)) | 0;
  q = Math.imul(q ^ (q >>> 13), 1274126177);
  return ((q ^ (q >>> 16)) >>> 0) / 4294967296;
};
/** The cloud is parted in cubes so wide (its own sizes), and in `share` of them hangs one; seen up to so many cubes off; of all, so many are wisps, of no more than so many dots each. `light`: how bright one is (of 255, on top of what it hangs before), in the faintest gas and so much more in the brightest: till 2026-12-25 that was 130, and in bright even haze they stood as pale specks in swirls, where the truth is smooth. */
const GRAINS = { wide: 0.03, share: 0.4, far: 12, wisps: 0.4, dots: 130, light: [26, 40] };
const smooth = (a: number, b: number, x: number): number => {
  const t = x <= a ? 0 : x >= b ? 1 : (x - a) / (b - a);
  return t * t * (3 - 2 * t);
};
/**
 * What hangs in one of those cubes: where, and its own part of the way it fades in; how bright each colour is and how thick the dust there, which are the air's, and looked up anew when another has come (`of`: in which `near.airs` that was; `there`: whether there is gas enough); and a wisp's dots.
 * WHERE IT IS AND ITS SHAPE ARE THE CUBE'S OWN, whatever air there is: all of it was made anew with every new air, some thousand wisps in one picture, 13 to 20 ms.
 */
type Hangs = { readonly x: number; readonly y: number; readonly z: number; readonly own: number; of: number; there: boolean; r: number; g: number; b: number; most: number; dust: number; readonly wisp: Wisp | null };
/** A wisp: its dots off its middle, `made` numbers of them so far, `asked` the next to be tried: only so many are made as it is ever large enough to show (from afar five). `spread`: no dot of it is farther off its middle. */
type Wisp = { dots: Float32Array; made: number; asked: number; readonly shape: readonly number[]; readonly wide: number; readonly spread: number };
/** What is known of the cubes: `at`, for each its place in `list` and two more (1: nothing hangs in it, 0: not looked at yet); so many looked at; and how many airs there have been. */
const near = { air: null as Air | null, airs: 0, at: new Uint16Array(0), list: [] as Hangs[], looked: 0 };
/** The most cubes kept in mind. */
const MINDS = 60_000;
/** Cubes a side of all there may be anything in (an air goes from -1 to 1, and half a knot more), and the middle one. */
const SIDE = 80;
const MID = SIDE / 2;
function hangsIn(a: number, b: number, d: number): Hangs | null {
  const { wide, share, wisps } = GRAINS;
  if (hash(a, b, d, 1) > share) return null;
  return { x: (a + hash(a, b, d, 2)) * wide, y: (b + hash(a, b, d, 3)) * wide, z: (d + hash(a, b, d, 4)) * wide, own: hash(a, b, d, 6), of: -1, there: false, r: 0, g: 0, b: 0, most: 0, dust: 0, wisp: hash(a, b, d, 5) >= wisps ? null : wispIn(a, b, d) };
}
/** Its light, by the air there is now. */
function litBy(it: Hangs, { n, cells, by }: Air, of: number): void {
  it.of = of;
  it.there = false;
  const gx = Math.round(((it.x + 1) * (n - 1)) / 2);
  const gy = Math.round(((it.y + 1) * (n - 1)) / 2);
  const gz = Math.round(((it.z + 1) * (n - 1)) / 2);
  if (gx < 0 || gy < 0 || gz < 0 || gx >= n || gy >= n || gz >= n) return;
  const o = ((gz * n + gy) * n + gx) * HAS;
  const r = cells[o] * by[0];
  const g = cells[o + 1] * by[1];
  const b = cells[o + 2] * by[2];
  const top = Math.max(r, g, b);
  if (top * 0.0035 < 0.0006) return;
  const most = (GRAINS.light[0] + GRAINS.light[1] * Math.min(1, Math.sqrt(top * 0.0035) * 3.2)) / top;
  Object.assign(it, { there: true, r: r * most, g: g * most, b: b * most, most: top * most, dust: cells[o + 3] * by[3] });
}
/** (A streamer of thin gas, dense along its middle and thinning to nothing on every side: dots, no line.) */
function wispIn(a: number, b: number, d: number): Wisp {
  let [vx, vy, vz] = [hash(a, b, d, 7) - 0.5, hash(a, b, d, 8) - 0.5, hash(a, b, d, 9) - 0.5];
  const unit = 1 / Math.sqrt(vx * vx + vy * vy + vz * vz + 1e-9);
  [vx, vy, vz] = [vx * unit, vy * unit, vz * unit];
  const flat = 1 / Math.sqrt(vx * vx + vy * vy + 0.09);
  const [mx, my, mz] = [vy * flat, -vx * flat, 0.3 * flat];
  const [long, broad, bow] = [0.03 + 0.05 * hash(a, b, d, 10), 0.0022 + 0.004 * hash(a, b, d, 14), hash(a, b, d, 11) - 0.5];
  // (The farthest a dot can be: half its length along, and across it its breadth both ways and its bow. Some more than any is.)
  return { dots: new Float32Array(15), made: 0, asked: 0, shape: [a, b, d, vx, vy, vz, mx, my, mz, long, broad, bow], wide: long * broad * 0.16, spread: 0.64 * long + 3.3 * broad };
}
/** Makes its dots till there are so many numbers of them, or no more to be tried; says how many there are of those. */
function dotsOf(it: Wisp, wanted: number): number {
  if (it.made >= wanted) return wanted;
  if (it.dots.length < wanted) {
    const more = new Float32Array(Math.min(3 * GRAINS.dots, Math.max(wanted, 2 * it.dots.length)));
    more.set(it.dots);
    it.dots = more;
  }
  const [a, b, d, vx, vy, vz, mx, my, mz, long, broad, bow] = it.shape;
  for (; it.asked < GRAINS.dots && it.made < wanted; it.asked += 1) {
    const q = it.asked;
    const e = hash(a + q, b, d, 15) - 0.5;
    if (hash(a + q, b, d, 12) > (1 - 4 * e * e) * 0.95) continue;
    const r1 = (hash(a, b + q, d, 16) + hash(a, b, d + q, 17) - 1) * broad * 1.6 + (e * e - 0.08) * 1.6 * bow * long;
    const r2 = (hash(a + q, b, d + q, 19) + hash(a, b + q, d + q, 20) - 1) * broad * 1.6;
    it.dots[it.made] = vx * e * long + mx * r1 + (my * vz - mz * vy) * r2;
    it.dots[it.made + 1] = vy * e * long + my * r1 + (mz * vx - mx * vz) * r2;
    it.dots[it.made + 2] = vz * e * long + mz * r1 + (mx * vy - my * vx) * r2;
    it.made += 3;
  }
  return Math.min(wanted, it.made);
}
/** (No light is more than full.) */
const toned = (v: number): number => (v > 255 ? 255 : v | 0);
/** The grains and wisps near one who stands in a cloud, drawn into the picture itself: light added to what is there. Each fades in and out as it comes and goes. `much`: how far inside; `light`: how bright the cloud is laid. */
export function grainsIn(pixels: Uint32Array, w: number, h: number, c: From, air: Air, much: number, light: number, ground: number): number {
  const { wide, far } = GRAINS;
  if (near.air !== air) {
    near.air = air;
    near.airs += 1;
  }
  if (near.at.length === 0 || near.looked > MINDS) {
    if (near.at.length === 0) near.at = new Uint16Array(SIDE ** 3);
    else near.at.fill(0);
    near.list = [];
    near.looked = 0;
  }
  const { at: places, list, airs } = near;
  const { fx, fy, fz, rx, ry, rz, ux, uy, uz, focal } = c;
  const ci = Math.floor(c.x / wide);
  const cj = Math.floor(c.y / wide);
  const ck = Math.floor(c.z / wide);
  const reach = wide * far;
  let count = 0;
  const [middle, level] = [w / 2, h / 2];
  const bare = ground & 0xffffff;
  const [right, foot] = [w - 0.5, h - 0.5];
  /** (At the nearest cell, as `Math.round` has it. Red and blue at once, and green: a colour that runs over is full. And as few forks as can be: which way the next dot goes nobody can guess, and that took longer than the sums.) */
  const add = (x: number, y: number, rb: number, g: number): void => {
    if (!(x >= -0.5 && y >= -0.5 && x < right && y < foot)) return;
    const at = (y < 0.5 ? 0 : (y + 0.5) | 0) * w + (x < 0.5 ? 0 : (x + 0.5) | 0);
    const had = pixels[at] & 0xffffff;
    const was = had | (bare & ((had - 1) >> 31));
    const p = (was & 0xff00ff) + rb;
    const q = (was & 0xff00) + g;
    const [over, full] = [p & 0x1000100, q & 0x10000];
    pixels[at] = 0xff000000 | ((p | (over - (over >>> 8))) & 0xff00ff) | ((q | (full - (full >>> 8))) & 0xff00);
  };
  const half = w / 2 / focal;
  const up = h / 2 / focal;
  /** The four sides of the screen, a cell or more past its edge: the ways out through them, each with its own length. */
  const sides = [rx, ry, rz, middle, -rx, -ry, -rz, middle, ux, uy, uz, level, -ux, -uy, -uz, level];
  for (let q = 0; q < 16; q += 4) {
    const edge = sides[q + 3] + 1;
    sides[q] = sides[q] * focal - fx * edge;
    sides[q + 1] = sides[q + 1] * focal - fy * edge;
    sides[q + 2] = sides[q + 2] * focal - fz * edge;
    sides[q + 3] = Math.sqrt(sides[q] ** 2 + sides[q + 1] ** 2 + sides[q + 2] ** 2);
  }
  const past = (x: number, y: number, z: number, spread: number): boolean => {
    for (let q = 0; q < 16; q += 4) if (x * sides[q] + y * sides[q + 1] + z * sides[q + 2] > spread * sides[q + 3]) return true;
    return false;
  };
  // (Row by row of cubes: only the run of each that can be on the screen, and in the cloud's own block.)
  for (let k = Math.max(-far, -MID - ck); k <= far && ck + k < MID; k += 1) for (let j = Math.max(-far, -MID - cj); j <= far && cj + j < MID; j += 1) {
    const qy = (cj + j + 0.5) * wide - c.y;
    const qz = (ck + k + 0.5) * wide - c.z;
    const left = far * far - k * k - j * j;
    if (left < 0) continue;
    const most = Math.ceil(Math.sqrt(left));
    const f0 = qy * fy + qz * fz;
    const r0 = qy * ry + qz * rz;
    const u0 = qy * uy + qz * uz;
    const row = ((ck + k + MID) * SIDE + cj + j + MID) * SIDE + ci + MID;
    for (let i = Math.max(-most, -MID - ci); i <= most && ci + i < MID; i += 1) {
      const qx = (ci + i + 0.5) * wide - c.x;
      const ahead = qx * fx + f0;
      if (ahead < -0.02) continue;
      const side = qx * rx + r0;
      const lift = qx * ux + u0;
      const room = (ahead + 0.03) * half + 0.05;
      if (side > room || side < -room) continue;
      const tall = (ahead + 0.03) * up + 0.05;
      if (lift > tall || lift < -tall) continue;
      let place = places[row + i];
      if (place === 0) {
        const hangs = hangsIn(ci + i, cj + j, ck + k);
        near.looked += 1;
        places[row + i] = place = hangs === null ? 1 : list.push(hangs) + 1;
      }
      if (place === 1) continue;
      const it = list[place - 2];
      if (it.of !== airs) litBy(it, air, airs);
      if (!it.there) continue;
      const px = it.x - c.x;
      const py = it.y - c.y;
      const pz = it.z - c.z;
      const deep = px * fx + py * fy + pz * fz;
      const off = Math.sqrt(px * px + py * py + pz * pz);
      if (deep < 0.006 || off > reach) continue;
      // (Each comes in by itself as it draws near, and is dimmed by the dust before it.)
      const bright = (much * light * smooth(0.006, 0.03, deep) * (1 - smooth(reach * (0.45 + 0.35 * it.own), reach, off))) / (1 + it.dust * off * 0.6);
      if (bright * it.most < 5) continue;
      count += 1;
      const by = focal / deep;
      const { wisp } = it;
      if (wisp === null) {
        const sx = Math.round(middle + (px * rx + py * ry + pz * rz) * by);
        const sy = Math.round(level - (px * ux + py * uy + pz * uz) * by);
        const two = off < 0.05 ? 2 : 1;
        const [r, g, b] = [toned(it.r * bright), toned(it.g * bright), toned(it.b * bright)];
        for (let q = 0; q < two; q += 1) for (let s = 0; s < two; s += 1) add(sx + q, sy + s, r | (b << 16), g << 8);
        continue;
      }
      // (All of it past one side of the screen: more than a quarter of all dots were worked out for nothing.)
      if (past(px, py, pz, wisp.spread)) continue;
      const steps = dotsOf(wisp, Math.min(3 * GRAINS.dots, 3 * Math.max(5, Math.round(wisp.wide * by * by))));
      const { dots } = wisp;
      const dim = bright * 0.42;
      const rb = toned(it.r * dim) | (toned(it.b * dim) << 16);
      const g = toned(it.g * dim) << 8;
      for (let q = 0; q < steps; q += 3) {
        const ex = px + dots[q];
        const ey = py + dots[q + 1];
        const ez = pz + dots[q + 2];
        const depth = ex * fx + ey * fy + ez * fz;
        if (depth < 0.004) continue;
        const larger = focal / depth;
        add(middle + (ex * rx + ey * ry + ez * rz) * larger, level - (ex * ux + ey * uy + ez * uz) * larger, rb, g);
      }
    }
  }
  return count;
}
