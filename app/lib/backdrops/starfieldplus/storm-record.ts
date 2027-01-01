/**
 * THE SAME STORM FOR EVERYBODY (ONE TIME, `world-pace.ts`: behind its switch). `storms.ts` watches a world's storms from when a reader comes, and `inside.ts` adds up the wind from then
 * on, so two readers in one storm never saw the same one. Here a storm's whole past is worked out from the weather, from the start of the cycle, and never from anybody's coming: what a
 * storm is at a step of the weather is a plain function of that step, as the clouds are.
 *
 * - A CHAPTER for each of the weather's runs (`climate.ts` RUN): the run gone through from its own beginning and watched step by step by `storms.ts`' own eye, with nobody riding.
 * - THE HAND-OVER, as the next run begins to come in over the last: a storm of the next that stands where one of the last does IS that storm. It keeps its name, its birth and its wind.
 * - THE WIND is that at the storm's own middle, added up a step at a time, for both ways a grid is laid on a world (TERRAIN's globe, the plain disc: `storms.ts` onGround).
 * - SHOWN evenly between the last two steps, by the clock (so a step behind the weather's own grid); while two runs are mixed, by the weather's own shares.
 * Until a world's past is known there is no storm in the list at all: no name, no ring, no cloud, no word.
 *
 * Your own stay: what you ride, and your coming in. A world an EDIT has changed goes on from where it is, as its weather does.
 */
import { ready, newRun, offsetOf, RUN, stepClimate, tickAt, CLIMATE_DT, LAT, LON, type Climate, type Conditions, type Weather } from './climate';
import { windAt } from './inside';
import { GRACE, LASTS, makeStorms, onGround, STORMS, watch, type Storm, type Storms } from './storms';
import { eyeSky, isEyeBody } from './terrain/eye';
import { turnBody } from './turns';
import type { StarSystem } from './universe';
import { DAY_SCALE, WORLD_PACE } from './world-pace';

/** Real seconds in one step of the weather, at TIME 1. */
export const STEP_S = (CLIMATE_DT * DAY_SCALE) / WORLD_PACE;
/** Steps of a past worked out in one step of the sky, while it is not all there yet (some 0.08 ms each): few where a picture is dear, on the flight there and near the ground, most in orbit. */
export const PAST = { flight: 2, orbit: 8, low: 4 };
/** A chapter that is a multiple of this begins anew and is handed nothing (a cycle of an hour has five, 0 to 4: none of its storms is ever cut short). */
const ANEW = 6;
/** A storm of the next run this near one of the last (radians) is that one. */
const SAME = 0.2;
/** Real seconds for a storm to come in and to go, for everybody. */
const COMES = 1.2;
const GOES = 4;
const GONE = Math.ceil(GOES / STEP_S) + 1;

/** Who a storm is: one from its birth to its end, through every run. */
type Who = { name: string; born: number; dice: number; /** Where it was born, in the world's own frame, both ways. */ home: number[] };
/** What the list's storms carry of it (`Storm.law`): whose it is, its dice, its birthplace, its wind (three numbers for the globe, then three for the disc). */
export type Law = { who: Who; dice: number; home: readonly number[]; way: ArrayLike<number>; blown: ArrayLike<number> };
/** A storm at a step: its middle counted from under the sun (unit vector), its size and strength, how much of it shows; the wind's way and what it has blown (globe, then disc). */
type Row = { who: Who; over: boolean; /** The one it ran into. */ into: Who | null; at: Float64Array };
const [SIZE, TOP, LIGHT, WAY, BLOWN, WIDE] = [3, 4, 5, 6, 12, 18];

type Chapter = { n: number; head: Climate; eye: Storms; /** What is carried of each storm being watched. */ own: Map<Storm, { who: Who; way: number[]; blown: number[]; ended: number; into: Who | null }>; going: Storm[]; rows: Map<number, Row[]> };
export type Book = { key: number; c: Conditions; offset: number; eyed: boolean; chapters: Map<number, Chapter>; /** How far it shows since it is known to this reader, 0 to 1. */ known: number };

const makeChapter = (book: Book, n: number): Chapter => ({ n, head: newRun(book.c, n, book.offset).head, eye: Object.assign(makeStorms(), { key: book.key }), own: new Map(), going: [], rows: new Map() });
/** The step at which chapter `n` takes over from the one before: as the weather begins to mix the two. */
const handed = (n: number): number => n * RUN.serves - RUN.mix;

const wind = new Float64Array(3);
/** A storm's place in the world's own frame, on the globe (0) or the disc (1). */
function placed(s: { x: number; y: number; z: number }, grid: Pick<Climate, 'sunAt'>, way: number): [number, number, number] {
  const at = onGround(s.x, s.y, s.z, grid, Math.cos(grid.sunAt), Math.sin(grid.sunAt), way === 0);
  return [at.x, at.y, at.z];
}

/** One step of a chapter: its weather, its storms, their wind. */
function step(book: Book, ch: Chapter): void {
  const { head, eye, own } = ch;
  stepClimate(head, book.c, book.offset);
  const tick = head.tick;
  watch(eye, book.eyed ? { tick, storm: eyeSky({ cloud: head.cloud, storm: head.storm, rows: LAT, cols: LON, sunAt: head.sunAt }).storm } : head);
  eye.tick = tick;
  // (One that is over too: its cloud blows on while it goes.)
  for (const s of [...eye.list, ...ch.going]) {
    let mine = own.get(s);
    if (mine === undefined) own.set(s, (mine = { who: { name: s.name, born: tick, dice: [...s.name].reduce((a, l) => a * 31 + l.charCodeAt(0), tick) % 100_003, home: [...placed(s, head, 0), ...placed(s, head, 1)] }, way: [0, 0, 0, 0, 0, 0], blown: [0, 0, 0, 0, 0, 0], ended: NaN, into: null }));
    for (const g of [0, 1]) {
      const [x, y, z] = placed(s, head, g);
      windAt(head, x, y, z, Math.cos(head.sunAt), Math.sin(head.sunAt), g === 0, wind);
      const speed = Math.hypot(wind[0], wind[1], wind[2]);
      if (speed <= 1e-4) continue;
      const first = mine.way[g * 3] === 0 && mine.way[g * 3 + 1] === 0 && mine.way[g * 3 + 2] === 0;
      const ease = first ? 1 : 1 - Math.exp(-0.5 * STEP_S);
      for (let n = 0; n < 3; n += 1) {
        const i = g * 3 + n;
        mine.way[i] += (wind[n] / speed - mine.way[i]) * ease;
        // (As fast as in the thick of it, `inside.ts`.)
        mine.blown[i] += mine.way[i] * STEP_S * (0.7 + 0.5 * Math.min(1, speed / 0.3));
      }
    }
  }
  const live = eye.list.filter((s) => !s.over);
  for (const s of eye.list) {
    if (!s.over) continue;
    const mine = own.get(s);
    if (mine === undefined) continue;
    mine.ended = tick;
    // (Not died away: run together with another.)
    if (s.weak < GRACE) mine.into = live.reduce<[Who | null, number]>((best, one) => { const near = one.x * s.x + one.y * s.y + one.z * s.z; return near > best[1] ? [own.get(one)?.who ?? null, near] : best; }, [null, Math.cos(0.5)])[0];
    ch.going.push(s);
  }
  eye.list = live;
  ch.going = ch.going.filter((s) => { const keep = tick - (own.get(s)?.ended ?? -Infinity) <= GONE; if (!keep) own.delete(s); return keep; });
  if (tick >= handed(ch.n) && tick < handed(ch.n) + RUN.mix) inherit(book, ch);
  if (tick < handed(ch.n)) return;
  const [c, d] = [Math.cos(head.sunAt), Math.sin(head.sunAt)];
  const rows: Row[] = [];
  for (const s of [...eye.list, ...ch.going]) {
    const mine = own.get(s);
    if (mine === undefined) continue;
    const at = new Float64Array(WIDE);
    at.set([s.x * c + s.z * d, s.y, s.z * c - s.x * d, s.size, s.top, Math.min(1, Math.max(0, ((tick - mine.who.born - LASTS) * STEP_S) / COMES)) * (Number.isNaN(mine.ended) ? 1 : Math.max(0, 1 - ((tick - mine.ended) * STEP_S) / GOES))]);
    at.set(mine.way, WAY);
    at.set(mine.blown, BLOWN);
    rows.push({ who: mine.who, over: !Number.isNaN(mine.ended), into: mine.into, at });
  }
  ch.rows.set(tick, rows);
}

/** The hand-over, and for as long as the two runs are mixed: each storm of the new run that stands where one of the last does takes up its past, be it too young yet to have been named. */
function inherit(book: Book, ch: Chapter): void {
  if (ch.n % ANEW === 0) return;
  const known = new Set([...ch.own.values()].map((mine) => mine.who));
  const before = (book.chapters.get(ch.n - 1)?.rows.get(ch.head.tick) ?? []).filter((row) => !row.over && !known.has(row.who));
  if (before.length === 0) return;
  const [c, d] = [Math.cos(ch.head.sunAt), Math.sin(ch.head.sunAt)];
  // (Not one that is an old one already, nor, once the mixing has begun, one that is in sight: its cloud would leap.)
  const late = ch.head.tick > handed(ch.n);
  const last = new Set((book.chapters.get(ch.n - 1)?.rows.get(ch.head.tick) ?? []).map((row) => row.who));
  const taken = new Set<Storm>(ch.eye.list.filter((s) => { const who = ch.own.get(s)?.who; return who === undefined || last.has(who) || (late && ch.head.tick - who.born >= LASTS); }));
  for (const row of before) {
    const [x, y, z] = [row.at[0] * c - row.at[2] * d, row.at[1], row.at[2] * c + row.at[0] * d];
    let [best, near] = [null as Storm | null, Math.cos(SAME)];
    for (const s of ch.eye.list) if (!taken.has(s) && s.x * x + s.y * y + s.z * z > near) [best, near] = [s, s.x * x + s.y * y + s.z * z];
    const mine = best === null ? undefined : ch.own.get(best);
    if (best === null || mine === undefined) continue;
    taken.add(best);
    mine.who = row.who;
    mine.way = [...row.at.subarray(WAY, WAY + 6)];
    mine.blown = [...row.at.subarray(BLOWN, BLOWN + 6)];
    best.name = row.who.name;
  }
}

/** Works the book on toward having step `tick`, in at most `most` steps. True once it is there. */
function write(book: Book, tick: number, most: number): boolean {
  const n = Math.floor(tick / RUN.serves);
  // (Into the next run's time of coming in: that one too.)
  const last = tick >= handed(n + 1) ? n + 1 : n;
  // (Where a new beginning comes in over the last run, that one's past is wanted too.)
  const first = Math.floor((last % ANEW === 0 && last > n ? n : last) / ANEW) * ANEW;
  let left = most;
  for (let k = first; k <= last; k += 1) {
    // (Of an older run all that it is mixed with the next.)
    const to = k < n ? handed(k + 1) + RUN.mix - 1 : tick;
    let ch = book.chapters.get(k);
    if (ch?.rows.has(to)) continue;
    // (Time has gone back over what is no longer kept: from its beginning again.)
    if (ch !== undefined && ch.head.tick >= to) ch = undefined;
    if (ch === undefined) book.chapters.set(k, (ch = makeChapter(book, k)));
    while (ch.head.tick < to) {
      if (left <= 0) return false;
      step(book, ch);
      left -= 1;
    }
  }
  // (Kept whole: this stretch and the one before it, for time run back; of the older ones, the hand-over.)
  for (const [k, ch] of book.chapters) if (k > n + 1) book.chapters.delete(k); else if (k < n - 1 && ch.rows.size > RUN.mix) for (const t of ch.rows.keys()) if (t < handed(k + 1)) ch.rows.delete(t);
  // (The next run got ready in its own time, so that its storms are there when it comes in.)
  const coming = book.chapters.get(n + 1);
  if (last === n && tick > (n + 1) * RUN.serves - RUN.warm) {
    const next = coming ?? makeChapter(book, n + 1);
    if (coming === undefined) book.chapters.set(n + 1, next);
    for (; left > 0 && next.head.tick < Math.min(tick, handed(n + 1) - 1); left -= 1) step(book, next);
  }
  return true;
}

/** The storms as they stand at a step, two runs mixed where the weather mixes them; null: not known. */
function standing(book: Book, tick: number): Map<Who, Row> | null {
  const n = Math.floor(tick / RUN.serves);
  const a = book.chapters.get(n)?.rows.get(tick);
  if (a === undefined) return null;
  const out = new Map(a.map((row) => [row.who, row]));
  const u = (tick - handed(n + 1)) / RUN.mix;
  if (u < 0) return out;
  const b = book.chapters.get(n + 1)?.rows.get(tick);
  if (b === undefined) return null;
  const w = u * u * (3 - 2 * u);
  const faint = (row: Row, by: number): Row => { const at = row.at.slice(); at[LIGHT] *= by; return { ...row, at }; };
  for (const row of a) out.set(row.who, faint(row, 1 - w));
  for (const row of b) {
    const was = a.find((one) => one.who === row.who);
    if (was === undefined) {
      out.set(row.who, faint(row, w));
      continue;
    }
    // (Each by how much of it shows: one run may have let it die, or not have it yet, while the other still has it, and it never leaps from the one to the other.)
    const [p, q] = [(1 - w) * was.at[LIGHT], w * row.at[LIGHT]];
    const by = p + q > 1e-9 ? q / (p + q) : w < 0.5 ? 0 : 1;
    const at = was.at.map((v, i) => v + (row.at[i] - v) * by);
    at[LIGHT] = p + q;
    const more = by < 0.5 ? was : row;
    out.set(row.who, { who: row.who, over: more.over, into: more.into, at });
  }
  return out;
}

type Follows = { system: number; planet: number; arrive: number; terrain?: object | null };

/** `storms.ts` stepStorms with the switch on: a step of the sky (a sixtieth of a second). */
export function stepRecord(storms: Storms, weather: Weather, visit: Follows | null, clock: number, systems: readonly StarSystem[]): void {
  const key = STORMS.on && visit !== null && visit.planet >= 0 ? visit.system * 16 + visit.planet : -1;
  if (key !== storms.key) Object.assign(storms, makeStorms(), { key, told: storms.told, cell: storms.cell });
  storms.drawn = false;
  if (key < 0 || visit === null) return;
  const grid = weather.grids.get(key);
  const runs = weather.runs?.get(key);
  // (No air, or the weather off: nothing stands there.)
  if (grid === undefined && runs === undefined) {
    storms.book = null;
    return show(storms, new Map(), 0);
  }
  if (runs === undefined || runs.length === 0) return;
  const c = runs[runs.length - 1].c;
  const book = (storms.book ??= { key, c, offset: offsetOf(visit.planet), eyed: isEyeBody(turnBody(systems, visit.system, visit.planet)), chapters: new Map(), known: 0 });
  book.c = c;
  const tick = tickAt(clock, book.offset);
  // (The cycle's own first step has none before it.)
  const before = Math.max(0, tick - 1);
  const most = visit.arrive < 1 ? PAST.flight : visit.terrain ? PAST.low : PAST.orbit;
  const there = write(book, before, most) && write(book, Math.max(0, tick), most);
  if (visit.arrive < 1) return;
  // (A past that has to be worked out again, time run far back: what was there goes, and comes again when it is known.)
  const [a, b] = there ? [standing(book, before), standing(book, Math.max(0, tick))] : [null, null];
  if (a === null || b === null) {
    book.known = Math.max(0, book.known - 1 / 60 / COMES);
    for (const s of storms.list) s.light = Math.min(s.light, book.known);
    storms.list = storms.list.filter((s) => s.light > 0);
  }
  if (a === null || b === null || grid === undefined || !ready(grid, clock, visit.planet)) return;
  book.known = Math.min(1, book.known + 1 / 60 / COMES);
  const part = Math.min(1, Math.max(0, (clock + book.offset) / CLIMATE_DT - tick));
  const now = new Map<Who, Row>();
  for (const [who, row] of b) { const was = a.get(who); const at = was === undefined ? row.at.slice() : was.at.map((v, i) => v + (row.at[i] - v) * part); if (was === undefined) at[LIGHT] *= part; now.set(who, { ...row, at }); }
  for (const [who, row] of a) if (!b.has(who)) { const at = row.at.slice(); at[LIGHT] *= 1 - part; now.set(who, { ...row, at }); }
  show(storms, now, book.known, grid, tick);
}

/** The list the rings, the names, the ride and the cloud read, each storm the same object for as long as it stands. */
function show(storms: Storms, now: Map<Who, Row>, known: number, grid?: Climate, tick = NaN): void {
  const old = new Map(storms.list.map((s) => [s.law?.who, s]));
  const [c, d] = grid === undefined ? [1, 0] : [Math.cos(grid.sunAt), Math.sin(grid.sunAt)];
  const list: Storm[] = [];
  for (const [who, row] of now) {
    const { at } = row;
    if (at[LIGHT] <= 0) continue;
    const l = Math.hypot(at[0], at[1], at[2]) || 1;
    const s = old.get(who) ?? { name: who.name, x: 0, y: 0, z: 0, size: 0, top: 0, seen: 0, weak: 0, over: false, ridden: false, light: 0 };
    // (Back on the weather's grid, as it is laid now.)
    Object.assign(s, { x: (at[0] * c - at[2] * d) / l, y: at[1] / l, z: (at[2] * c + at[0] * d) / l, size: at[SIZE], top: at[TOP], light: at[LIGHT] * known, seen: tick - who.born, over: row.over, law: { who, dice: who.dice, home: who.home, way: at.subarray(WAY, WAY + 6), blown: at.subarray(BLOWN, BLOWN + 6) } });
    list.push(s);
  }
  storms.list = list;
  storms.tick = tick;
  const ride = storms.ride;
  if (ride === null) return;
  // A storm that has run into another: the ride goes on with that one. One gone altogether: the ride lets go of itself (`storms.ts` holdOf).
  const into = now.get(ride.storm.law?.who as Who)?.into;
  const next = into === undefined || into === null ? undefined : list.find((s) => s.law?.who === into && !s.over);
  if (next !== undefined) {
    ride.storm.ridden = false;
    next.ridden = true;
    ride.storm = next;
  } else if (!list.includes(ride.storm)) ride.storm.over = true;
}
