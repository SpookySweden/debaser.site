/**
 * NEBULAE, LIVE: the clouds that stand in the galaxy you are in, on the page. Nothing here waits. A helper thread (`./helper.ts`) makes the
 * clouds and looks at them; this asks it for what is wanted most, and each picture only looks up what has come (`./kept.ts`).
 *
 * WHAT YOU SEE, AND WHEN. A cloud with no picture yet is not drawn (never a wrong one); its first is a coarse one, asked for at once, and
 * comes up over `RISE` seconds. Finer ones then take its place, a few cells at a time (`SWAP`), and so does one looked at from where you are
 * now as you move. Till it comes the last one stays, turned and stretched to where the cloud is.
 *
 * HOW IT CHANGES WHILE YOU WATCH. A cloud's life is cut into `AGES` steps, each about as far as the front is thick, so two next to each
 * other differ by no more than its own edge. The page has the picture of the step it is at and of the next, and as the time between them
 * goes by, more of the cells show the second: each cell changes once a step, at its own moment. Which cells, and when, comes from the
 * universe's clock alone: the same for everyone. A machine too slow for every step takes longer ones, and is right again at the end of each.
 *
 * WHERE THERE IS NO HELPER (or it has failed) `drawNebulae` says no, and the galaxy's own old clouds are drawn. A HIDDEN TAB draws
 * nothing, so asks nothing; after a minute the helper ends and gives its memory back. MOTION OFF: the picture stands still, and one four
 * steps on takes its place now and then.
 */
import type { Eye } from '../../seeing/layers';
import type { Camera } from '../universe';
import { createHelper, nebulaThread, type Block, type Helper } from './helper';
import { BALL, lay, outside, TILE_REACH, turnInto, within, type From, type Frame, type Tile } from './kept';
import type { Making } from './makers';

/** THE SWITCH: star-birth, dark and blue clouds in place of the galaxy's old coloured gas. Off for visitors till SEEING's and NIGHT SKY's pushes are in. */
export const NEBULAE = { on: true };

/** A cloud that stands somewhere: what it is made of, where, how big, and how old (as the front goes: the share of its gas gone). */
export type Stood = {
  readonly name: string;
  readonly making: Making;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly size: number;
  readonly age: number;
  /** Which of its suns burn. */
  readonly on: readonly boolean[];
  /** How it is made, in a word: another one, and it is made again. */
  readonly made: string;
};
/** What a galaxy has standing now (null: not known yet); asked for every picture (`cyclical/nebula-hookup.ts` hands it in). */
export type Source = (helper: Helper) => readonly Stood[] | null;
const SOURCES = new WeakMap<object, Source>();
export const standNebulae = (sky: object, source: Source): void => void SOURCES.set(sky, source);

/** The steps a life is cut into. */
export const AGES = 48;
/** Seconds a cloud's first picture comes up in, and a newer one takes the last one's place in. */
const RISE = 1.6;
const SWAP = 0.7;
/** How fine a cloud is worked out, by how many cells it is from its middle to its edge. */
const SIDES = [{ side: 32, to: 24 }, { side: 56, to: 64 }, { side: 96, to: Infinity }] as const;
/** Smaller than this (cells) it is not drawn at all. */
const SPECK = 1.6;
/** From within (this many of its sizes from its middle) it is seen all round. */
const ROUND = 1.32;
/** The most dots across a tile. */
const MOST = { outside: 320, within: 150 };
/** How far out of place (cells) a picture may be before one from here is asked for; and so far that a rough one now is better than a fine one later. */
const OUT = { fine: 1.4, round: 4, rough: 9 };
/** Asked and not answered, at the most: one being looked at, one to go on with. */
const ASKED = 2;
/** Seconds a cloud out of sight keeps its picture. */
const FORGET = 20;

/** A picture kept: from where, at what age, how fine, in which inks, with which suns. */
type Shot = { tiles: Tile[]; /** The frames it is in (the same as another's: the two are looked up as one). */ frames: readonly Frame[]; x: number; y: number; z: number; age: number; side: number; dots: number; inks: string; on: string; made: string; round: boolean };
/** What is shown: a picture, the next age's, and how far from the one to the other. */
type Pair = { a: Shot; b: Shot | null; part: number; /** How far `a`'s own dots have been turned into `b`'s (the two in the same frames: then only `a` is looked up). */ turned: number };
type Cloud = {
  stood: Stood;
  /** Standing still (it goes out once it doesn't). */
  here: boolean;
  shown: Pair | null;
  old: Pair | null;
  /** One that came while another was taking its place: next. */
  waits: Shot | null;
  /** How far the shown pair has taken the old one's place, and how far up the cloud has come: 0 to 1. */
  swapped: number;
  risen: number;
  /** The finest block the helper has made; one being made; a look being waited for. */
  side: number;
  making: boolean;
  asked: boolean;
  /** How far out of place its picture is (cells), and how fast that grows (cells a second); its steps a second. */
  out: number;
  drift: number;
  pace: number;
  stepWas: number;
  seenAt: number;
  /** This picture's own sums. */
  e: From;
  off: number;
  cells: number;
  ahead: boolean;
};
type Held = { sky: object; clouds: Map<string, Cloud>; at: number };

export type Looking = {
  eye: Eye;
  /** A word for the eye, the ground and the brightness: a new one, and every picture is made again in its inks. */
  inks: string;
  ground: number;
  expose: number;
  /** Seconds that go by whether or not the universe's do. */
  now: number;
  still: boolean;
  /** How many times farther off a thing this far away is drawn (NIGHT SKY's law; 1: where it is). */
  away?: (off: number) => number;
};

let helper: Helper | null = null;
let held: Held | null = null;
/** What the last picture did (the checks and the timings read it). */
export const NEBULAE_SEEN = { clouds: 0, drawn: 0, cells: 0, bytes: 0, looks: 0, waited: 0 };

/** The helper, started the first time it is wanted (its own file is only then fetched); null: on its way; false: none here. */
let fetching = false;
let missing = false;
function helperNow(): Helper | null | false {
  if (helper !== null) return helper;
  if (missing) return false;
  if (nebulaThread.start !== null) return (helper = createHelper(() => (nebulaThread.start as () => Worker)()));
  if (typeof Worker === 'undefined') return false;
  if (!fetching) {
    fetching = true;
    // (A file that fails to load: the old clouds stay.)
    void import('./boot').catch(() => {
      missing = true;
    });
  }
  return null;
}
/** Forgets everything and ends the helper (the checks; a sky let go is forgotten by itself). */
export function endNebulae(): void {
  helper?.end();
  helper = null;
  held = null;
}

const newCloud = (stood: Stood, now: number): Cloud => ({ stood, here: true, shown: null, old: null, waits: null, swapped: 1, risen: 0, side: 0, making: false, asked: false, out: 0, drift: 0, pace: 0, stepWas: Number.NaN, seenAt: now, e: { x: 0, y: 0, z: 0, fx: 0, fy: 0, fz: 1, rx: 1, ry: 0, rz: 0, ux: 0, uy: 1, uz: 0, focal: 1 }, off: 0, cells: 0, ahead: false });

/** How far (cells) a picture made elsewhere is out of place at the most, seen from here. */
function outOf(shot: Shot, c: Cloud, focal: number): number {
  const [dx, dy, dz] = [c.e.x - shot.x, c.e.y - shot.y, c.e.z - shot.z];
  const moved = Math.sqrt(dx * dx + dy * dy + dz * dz);
  // From within, its near walls are about a third of the block off. From outside the tile turns with you; what is out is its depth before and behind that plane.
  if (shot.round || c.off < ROUND) return (moved / 0.35) * focal;
  const turned = Math.sqrt(Math.max(0, moved * moved - (c.off - Math.hypot(shot.x, shot.y, shot.z)) ** 2)) / c.off;
  const nearer = Math.abs(Math.log(c.off / Math.hypot(shot.x, shot.y, shot.z)));
  return (0.6 * turned + (0.35 * nearer) / c.off) * c.cells;
}

/** A picture takes the shown one's place (after the one now doing so, if there is one: nothing jumps). */
const newer = (c: Cloud, shot: Shot): void => {
  if (c.shown !== null && c.swapped < 1) {
    c.waits = shot;
    return;
  }
  if (c.shown !== null) {
    c.old = c.shown;
    c.swapped = 0;
  }
  c.shown = { a: shot, b: null, part: 0, turned: 0 };
};

/**
 * Draws the sky's clouds over what lies behind them, the farthest first. False: there are none to draw here (switched off, no source, no
 * helper), and the caller draws the galaxy's old ones.
 */
export function drawNebulae(sky: object, pixels: Uint32Array, w: number, h: number, camera: Camera, how: Looking): boolean {
  if (!NEBULAE.on) return false;
  const source = SOURCES.get(sky);
  if (source === undefined) return false;
  const thread = helperNow();
  if (thread === false || (thread !== null && !thread.alive())) return false;
  // (On its way: nothing yet, and never the old clouds for a moment.)
  if (thread === null) return true;
  if (held === null || held.sky !== sky) held = { sky, clouds: new Map(), at: how.now };
  const { clouds } = held;
  // (A tab that slept: no time went by.)
  const dt = Math.max(0, Math.min(0.1, how.now - held.at));
  held.at = how.now;
  for (const c of clouds.values()) c.here = false;
  for (const stood of source(thread) ?? []) {
    const c = clouds.get(stood.name);
    if (c === undefined) clouds.set(stood.name, newCloud(stood, how.now));
    else {
      if (c.stood.made !== stood.made) c.side = 0;
      c.stood = stood;
      c.here = true;
    }
  }
  const { focal } = camera;
  const cone = Math.atan(Math.hypot(w, h) / 2 / focal);
  const order: Cloud[] = [];
  let bytes = 0;
  for (const [name, c] of clouds) {
    const { stood } = c;
    let [x, y, z] = [stood.x - camera.x, stood.y - camera.y, stood.z - camera.z];
    const off = Math.sqrt(x * x + y * y + z * z);
    // (One you are in, or beside, stays where it is; farther ones draw off as everything does.)
    const by = how.away === undefined ? 1 : how.away(off) ** Math.max(0, Math.min(1, (off / stood.size - 1) / 1.2));
    [x, y, z] = [x * by, y * by, z * by];
    Object.assign(c.e, { x: -x / stood.size, y: -y / stood.size, z: -z / stood.size, fx: camera.fx, fy: camera.fy, fz: camera.fz, rx: camera.rx, ry: camera.ry, rz: camera.rz, ux: camera.ux, uy: camera.uy, uz: camera.uz, focal });
    c.off = (off * by) / stood.size;
    c.cells = c.off <= ROUND ? focal * 1.2 : focal / Math.sqrt(c.off * c.off - 1);
    const wide = c.off <= 1.02 ? Math.PI : Math.asin(1 / c.off);
    c.ahead = Math.acos(Math.max(-1, Math.min(1, (x * camera.fx + y * camera.fy + z * camera.fz) / Math.max(1e-9, off * by)))) < cone + wide;
    if (c.ahead) c.seenAt = how.now;
    // The age between two pictures.
    const step = stood.age * AGES;
    if (dt > 0) {
      const pace = Number.isNaN(c.stepWas) ? 0 : (step - c.stepWas) / dt;
      c.pace += (Math.max(-4, Math.min(4, pace)) - c.pace) * Math.min(1, dt * 2);
      c.stepWas = step;
    }
    const pair = c.shown;
    if (pair !== null) {
      const { a, b } = pair;
      if (b !== null) {
        const want = Math.max(0, Math.min(1, (step - a.age) / (b.age - a.age)));
        if (how.still) {
          if (want >= 1) newer(c, b);
        } else {
          // (Time turned round: what it has turned into so far is where it goes back from.)
          if (want < pair.part - 0.02 || (want === 0 && c.pace !== 0 && c.pace > 0 !== b.age > a.age)) c.shown = { a: { ...a, age: a.age + (b.age - a.age) * pair.part }, b: null, part: 0, turned: 0 };
          else pair.part = Math.max(pair.part, Math.min(pair.part + dt / SWAP, want));
          if (pair.part >= 1) c.shown = { a: b, b: null, part: 0, turned: 0 };
        }
      }
      const out = outOf(c.shown?.a ?? a, c, focal);
      if (dt > 0) c.drift += (Math.max(0, (out - c.out) / dt) - c.drift) * Math.min(1, dt * 3);
      c.out = out;
      if (c.old !== null && (c.swapped = Math.min(1, c.swapped + (dt / SWAP) * (1 + Math.min(4, c.drift / OUT.rough)))) >= 1) {
        c.old = null;
        const { waits } = c;
        c.waits = null;
        if (waits !== null) newer(c, waits);
      }
      c.risen = Math.max(0, Math.min(1, c.risen + ((c.here && c.cells > SPECK ? 1 : -1) * dt) / RISE));
    }
    if (!c.here && c.risen <= 0) {
      clouds.delete(name);
      continue;
    }
    if (how.now - c.seenAt > FORGET && c.shown !== null && c.off > ROUND) Object.assign(c, { shown: null, old: null, waits: null, swapped: 1, risen: 0 });
    for (const p of [c.shown, c.old]) for (const s of [p?.a, p?.b]) for (const t of s?.tiles ?? []) bytes += t.under.byteLength * 2;
    order.push(c);
  }
  order.sort((p, q) => q.off * q.stood.size - p.off * p.stood.size);
  let [drawn, cells] = [0, 0];
  for (const c of order) {
    if (!c.ahead || c.shown === null || c.risen <= 0) continue;
    drawn += 1;
    const most = 256 * c.risen;
    const between = c.old === null ? most : most * c.swapped;
    cells += layPair(pixels, w, h, c, c.shown, 0, between);
    if (c.old !== null) cells += layPair(pixels, w, h, c, c.old, between, most);
  }
  ask(order, thread, how, cone);
  Object.assign(NEBULAE_SEEN, { clouds: order.length, drawn, cells, bytes, waited: order.filter((c) => c.ahead && c.cells > SPECK && c.shown === null).length });
  tell(order);
  return true;
}

/** The drive's window (as STARFIELDPLUS's `__debaserDriveSeen`): what the last picture did, and where the largest cloud lies (radians to the right, and up). Nothing without the drive. */
function tell(order: readonly Cloud[]): void {
  const seen = (globalThis as Record<string, unknown>).__debaserDriveSeen as Record<string, unknown> | undefined;
  if (seen === undefined) return;
  const most = order.reduce<Cloud | null>((best, c) => (c.stood.making.kind !== 'dark' && c.here && (best === null || c.cells > best.cells) ? c : best), null);
  const e = most?.e;
  seen.nebulae = { ...NEBULAE_SEEN, most: most === null || e === undefined ? null : { name: most.stood.name, age: most.stood.age, off: most.off, cells: most.cells, side: most.shown?.a.side ?? 0, dots: most.shown?.a.dots ?? 0, out: most.out, drift: most.drift, took, right: Math.atan2(-(e.x * e.rx + e.y * e.ry + e.z * e.rz), -(e.x * e.fx + e.y * e.fy + e.z * e.fz)), up: Math.asin(Math.max(-1, Math.min(1, -e.y / Math.max(1e-6, most.off)))) - Math.asin(e.fy) } };
}

function layPair(pixels: Uint32Array, w: number, h: number, c: Cloud, p: Pair, least: number, most: number): number {
  const at = p.b === null ? least : least + (most - least) * p.part;
  if (p.b !== null && p.b.frames === p.a.frames) {
    p.a.tiles.forEach((t, n) => turnInto(t, (p.b as Shot).tiles[n], Math.floor(p.turned * t.over.length), Math.floor(p.part * t.over.length)));
    p.turned = p.part;
    return lay(pixels, w, h, c.e, p.a.tiles, p.a.x, p.a.y, p.a.z, least, most);
  }
  const first = lay(pixels, w, h, c.e, p.a.tiles, p.a.x, p.a.y, p.a.z, at, most);
  return p.b === null ? first : first + lay(pixels, w, h, c.e, p.b.tiles, p.b.x, p.b.y, p.b.z, least, at);
}

/** Asks for what is wanted most: a cloud with no picture before all, then one out of place, then the next age, then a finer one; the larger first. */
function ask(order: readonly Cloud[], thread: Helper, how: Looking, cone: number): void {
  // What is finer to be made, one at a time.
  if (thread.makes() === 0) {
    let best: Cloud | null = null;
    for (const c of order) if (c.here && c.ahead && c.shown !== null && c.side < sideFor(c.cells) && (best === null || c.cells > best.cells)) best = c;
    if (best !== null) {
      const c = best;
      const side = sideFor(c.cells);
      thread.make(blockOf(c, side), () => {
        c.side = Math.max(c.side, side);
      });
    }
  }
  while (thread.looks() < ASKED) {
    let best: Cloud | null = null;
    let [most, why] = [0, 0];
    for (const c of order) {
      if (c.asked || c.waits !== null || !c.here || c.cells <= SPECK) continue;
      const [need, for_] = needOf(c, how, cone);
      if (need * c.cells > most) [best, most, why] = [c, need * c.cells, for_];
    }
    if (best === null || !lookAt(best, thread, how, cone, why)) return;
  }
}
const sideFor = (cells: number): number => (SIDES.find((s) => cells <= s.to) ?? SIDES[2]).side;
const blockOf = (c: Cloud, side: number): Block => ({ name: `${c.stood.name} ${c.stood.made}`, side, making: c.stood.making });
const onOf = (c: Cloud): string => c.stood.on.map(Number).join('');

/** NEXT: the next age's picture. Others: one of now. */
const NEXT = 1;
function needOf(c: Cloud, how: Looking, cone: number): [number, number] {
  const p = c.shown;
  if (p === null) return [c.ahead ? 1e5 : 1, 0];
  if (!c.ahead) return [0, 0];
  const { a } = p;
  if (a.inks !== how.inks || a.on !== onOf(c) || a.made !== c.stood.made || c.out > OUT.rough) return [60, 0];
  // (From within: a part you have turned to that was only roughly looked at.)
  if (a.round !== c.off < ROUND || (a.round && a.tiles.some((t) => t.w < a.dots * 0.6 && facing(t, c, cone)))) return [40, 0];
  // (Between one age and the next, so the two of a pair are always seen from one place and are looked up as one.)
  if (c.out > (a.round ? OUT.round : OUT.fine) && p.b === null && c.swapped >= 1) return [30, 0];
  // The next age, before it is wanted: so far ahead as a look takes to come.
  const step = c.stood.age * AGES;
  if (p.b === null && (c.pace < 0 ? a.age > 0 : a.age < AGES) && (Math.abs(step - a.age) > 0.35 || Math.abs(c.pace) > 0.02) && c.swapped >= 1) return [20, NEXT];
  if (c.side > a.side || (c.drift < 2 && a.dots < dotsFor(c, how, false) * 0.8)) return [10, 0];
  return [0, 0];
}
/** Whether any of a tile round you is on the screen. */
function facing(t: Frame, c: Cloud, cone: number): boolean {
  const [a, b] = [t.left + 0.5, t.low + 0.5];
  const x = t.nx + t.rx * a + t.ux * b;
  const y = t.ny + t.ry * a + t.uy * b;
  const z = t.nz + t.rz * a + t.uz * b;
  return (x * c.e.fx + y * c.e.fy + z * c.e.fz) / Math.sqrt(1.5) > Math.cos(Math.min(Math.PI, cone + TILE_REACH * 0.8));
}
/** Dots across a tile, for a fine picture of it from here. */
function dotsFor(c: Cloud, how: Looking, rough: boolean): number {
  const { focal } = c.e;
  if (c.off < ROUND) return Math.round(Math.min(MOST.within, focal * 0.6) * (rough ? 0.4 : 1));
  const half = BALL / Math.sqrt(c.off * c.off - BALL * BALL);
  const all = 2 * half * focal;
  return Math.max(6, Math.round(rough ? Math.min(90, all * 0.5) : Math.min(MOST.outside, all)));
}
function lookAt(c: Cloud, thread: Helper, how: Looking, cone: number, why: number): boolean {
  // (The next age is looked at from where this one was, in the very same frames.)
  const like = why === NEXT && c.shown !== null && c.shown.a.dots >= 0.8 * dotsFor(c, how, false) ? c.shown.a : null;
  const { x, y, z } = like ?? c.e;
  // A rough one where it must come at once: the first, and as you fly by.
  const rough = c.shown === null ? c.cells > 20 : c.drift > OUT.rough || c.out > OUT.rough;
  const side = c.shown === null && c.side === 0 ? SIDES[0].side : Math.min(Math.max(c.side, SIDES[0].side), sideFor(c.cells));
  const step = c.stood.age * AGES;
  let age = step;
  if (why === NEXT && c.shown !== null) {
    // (A slow machine: as many steps on as it takes to be made in time.)
    const ahead = Math.max(1, Math.min(8, Math.ceil(Math.abs(c.pace) * took * 1.5)));
    const first = c.pace < 0 ? Math.ceil(step) - ahead : Math.floor(step) + ahead;
    age = how.still ? c.shown.a.age + (c.pace < 0 ? -4 : 4) : first === c.shown.a.age ? first + Math.sign(c.pace || 1) : first;
  }
  age = Math.max(0, Math.min(AGES, age));
  const dots = like?.dots ?? dotsFor(c, how, rough);
  const round = like?.round ?? c.off < ROUND;
  const frames: readonly Frame[] = like !== null
    ? like.frames
    : round
    ? within((dx, dy, dz) => (dx * c.e.fx + dy * c.e.fy + dz * c.e.fz > Math.cos(Math.min(Math.PI, cone + TILE_REACH * 0.8)) ? dots : Math.max(8, Math.round(dots * 0.3))))
    : [outside(x, y, z, dots)];
  const shot: Shot = { tiles: [], frames, x, y, z, age, side, dots, inks: how.inks, on: onOf(c), made: c.stood.made, round };
  c.asked = true;
  const from = how.now;
  const mine = held;
  thread.look({ block: blockOf(c, side), age: age / AGES, on: [...c.stood.on], x, y, z, frames: [...frames], inks: { eye: how.eye, ground: how.ground, expose: how.expose } }, (tiles) => {
    c.asked = false;
    c.side = Math.max(c.side, side);
    NEBULAE_SEEN.looks += 1;
    if (held !== null && held === mine) took += (Math.min(6, held.at - from) - took) * 0.3;
    shot.tiles = tiles;
    if (why === NEXT && c.shown !== null && c.shown.b === null && c.shown.a.age !== shot.age) Object.assign(c.shown, { b: shot, part: 0, turned: 0 });
    else newer(c, shot);
  });
  return thread.alive();
}
/** Seconds a look takes to come, lately. */
let took = 0.5;
