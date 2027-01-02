/**
 * NEBULAE, THE HELPER THREAD (the shape of `../terrain/bake-thread.ts`): clouds are made, lit and looked at on a thread of their own, and
 * the page is handed finished pictures (`./kept.ts`). A cloud is a pure function of what is asked, so every machine makes the same one.
 *
 *   - `deal`: which clouds a galaxy will ever have, where and when (`cyclical/nebula-deal.ts`): once a galaxy;
 *   - `make`: a cloud's block, a piece at a time between other work, so a long one keeps no picture waiting;
 *   - `hush`: nothing is made meanwhile (you are flying);
 *   - `look`: a picture of one cloud or of several together, whose blocks are there (or small ones, made on the spot), at an age, from a place: done at once.
 *
 * The helper keeps the blocks, the last used last, up to `KEEP` bytes; one asked for again after that is made again. Messages and
 * handed-over buffers only (no shared memory). The line that starts the thread is in `boot.ts`, which Node never loads.
 */
import { fieldFor, type Field } from '../../cyclical/field';
import { standInGas } from '../../cyclical/gas-there';
import { livesOf, type Book } from '../../cyclical/book';
import type { Fate } from '../../cyclical/fate';
import { allOf, type DealSun, type Standing } from '../../cyclical/nebula-deal';
import { gasByBook } from '../../cyclical/purse';
import type { SunLife } from '../../cyclical/sun-lives';
import type { Kind } from '../../cyclical/layout';
import type { Making } from './makers';
import { makeNebula } from './makers';
import { AIR, brightBySlices, brightRound, grainBySlices } from './march';
import { lightVolume, type Lamp, type NebulaKind, type Volume } from './volume';
import { airing, KNOTS, SOFT_KNOTS } from './air';
import { eyeWithin, joined, paint, paintDeep, firesIn, wearOf, type Fires, type Law, type Seen, type Frame, type Inks, type Tile, smoothed } from './kept';

/** One cloud's block, by name and by how fine it is. */
export type Block = { readonly name: string; readonly side: number; readonly making: Making };
/** One cloud of a look: its block, its age, which of its suns burn, and where it is looked at from (in its own places). */
export type Part = { block: Block; age: number; on: boolean[]; x: number; y: number; z: number; size?: number; /** Lamps that shine on it for a while (`volume.ts` guests). */ guests?: readonly Lamp[]; /** How strong those are at a later hour, as a share of now: its picture then is wanted too (`kept.ts` `Tile.later`). Only where nothing else in it changes; not told of where a hot sun of its own burns, for whose glow is whose can't be said there. */ later?: number };
/** A galaxy as the deal needs it, in plain numbers: which map its gas is, its suns, and their lives. */
export type Galaxy = { readonly field: Pick<Field, 'kind' | 'seed' | 'radius' | 'stage'>; readonly suns: readonly DealSun[]; readonly from: number; readonly to: number; readonly lives: readonly (readonly SunLife[])[]; readonly seed: number; /** Its suns' whole book, where they live by one: its gas is spent as they are born, and its clouds are its crowds' (`cyclical/purse.ts`). */ readonly told?: { readonly book: Book; readonly fate: Fate } };
export type ToHelper =
  | { type: 'deal'; id: number; galaxy: Galaxy }
  | { type: 'make'; id: number; block: Block }
  | { type: 'hush'; on: boolean }
  /** The patient looks are not wanted any more: you have set off. */
  | { type: 'drop' }
  /** (`patient`: made a piece at a time between other work, and dropped when asked: a fine sky round you is six seconds' work on a small machine.) */
  | { type: 'look'; id: number; parts: Part[]; frames: Frame[]; inks: Inks; long: number; patient?: boolean; /** Which ways of being met it is to know (left out: a thing in the sky and no more), and whether it is one cloud before you, to be kept in depths. */ law?: Law; deep?: boolean; /** One made ahead for the way in (`live.ts` `STAGES`); `quick`: the walls alone, coarsely (`WALLS`); `gives`: made a piece at a time, so one of those need not wait for it, and never dropped. */ stage?: boolean; quick?: boolean; gives?: boolean; /** Of one there already, only these of its dots, each as many (`kept.ts` `Fires`). */ fires?: Fires; /** ...or, of one made ahead and so many times as wide as the screen (`spare`), where its fine fire is, no more than such a share of what the screen takes in. */ burns?: { readonly most: number; readonly spare: number }; /** No picture, but the air of its one cloud (`air.ts`): answered as one tile, `under` its cells and `near` what they stand for; `soft`: two small ones, there sooner, as it is from within and from before it. */ air?: boolean | 'soft' };
export type FromHelper = { type: 'dealt'; id: number; all: Standing[] } | { type: 'made'; id: number } | { type: 'seen'; id: number; tiles: Tile[] } | /** Still at a look: one round you, among several clouds, is many seconds' work on a small machine. */ { type: 'busy' } | { type: 'failed'; why?: string };

/** The most bytes of blocks kept: the finest of the few clouds that matter most (some 15 million each), and the small ones of the rest. (With less, one was let go and made again on the spot in the middle of a roll: four seconds on a small machine.) */
const KEEP = 100e6;
/** How long it may be at a look without a word (ms). */
const BUSY_MS = 2000;
/** How long a piece of making goes on before the messages are looked at again (ms). */
const PIECE = 12;
/** ...and of a patient look: somebody stands there waiting for it. */
const PATIENT = 40;
/** ...and at one made ahead, that only gives way to a quick one. */
const GIVING = 80;

/** Whether a quick picture's dots run into each other (OFF since round 7: a soft picture is worse than a coarse one). */
export const SMOOTH = { on: false };
type Kept = { block: Volume; bytes: number; lit: string };

/**
 * The kinds as this file writes them. A word that came by message is a copy, and V8 in Node 22 (not in 24; 2026-12-22) can get `kind === 'spiral'` wrong for a copy
 * in code it has made fast: a spiral's gas was asked as a dwarf's, and the deal failed. So a kind is looked up here before anything is asked with it.
 */
const KINDS = new Map<string, Kind | NebulaKind>((['dwarf', 'spiral', 'giant', 'birth', 'dark', 'reflection', 'planetary', 'remnant'] as const).map((word) => [word, word]));
const ownWord = <T extends Kind | NebulaKind>(word: T): T => (KINDS.get(word) as T | undefined) ?? word;

/**
 * The helper's hand: `take` a message, `more` (is there making left?) and `on` with it for a while. `say` posts an answer. (`slices`: it is the page's own hand, and nothing but the deal is done in one go: every look goes on a piece at a time.)
 */
export function makeHelper(say: (msg: FromHelper, transfer: ArrayBuffer[]) => void, now: () => number, slices = false): { take(msg: ToHelper): void; more(): boolean; goOn(ms?: number): void } {
  const kept = new Map<string, Kept>();
  const nameOf = (b: Block): string => `${b.name}/${b.side}`;
  let hushed = false;
  const line: { id: number; block: Block; work: Generator<void, Volume, void> | null }[] = [];
  const patient: { id: number; drops: boolean; gives?: boolean; work: Generator<void, Tile[], void> }[] = [];
  let word = now();
  /** A word now and then, or the page would take so long a silence for a helper that has failed, for good. */
  const still = (): void => {
    if (now() - word <= BUSY_MS) return;
    word = now();
    say({ type: 'busy' }, []);
  };
  /** (`wanted`: what the look in hand needs. Those are never let go, or many fine clouds in one look would each be made anew every time.) */
  const put = (name: string, block: Volume, wanted?: ReadonlySet<string>): Kept => {
    const made = { block, bytes: block.cells.byteLength + block.straight.byteLength + block.lit.byteLength + block.torn.byteLength + 2 * block.bare.byteLength + block.hard.byteLength + block.falls.byteLength + block.ways.byteLength + AIR * 4 * block.m ** 3, lit: '' };
    kept.set(name, made);
    let all = 0;
    for (const k of kept.values()) all += k.bytes;
    for (const [old, k] of kept) {
      if (all <= KEEP || old === name) break;
      if (wanted?.has(old) === true) continue;
      kept.delete(old);
      all -= k.bytes;
    }
    return made;
  };
  /** A piece of work to its end, with a word now and then. */
  function toEnd<T>(work: Generator<void, T, void>): T {
    for (;;) {
      const step = work.next();
      if (step.done === true) return step.value;
      still();
    }
  }
  const making = (b: Block): Generator<void, Volume, void> => makeNebula({ ...b.making, kind: ownWord(b.making.kind), side: b.side });
  const answer = (id: number, tiles: Tile[]): void => say({ type: 'seen', id, tiles }, tiles.flatMap((t) => [t.under.buffer as ArrayBuffer, t.over.buffer as ArrayBuffer, t.near.buffer as ArrayBuffer, ...(t.levels ?? []).flatMap((l, n) => (n === 0 ? [l.steep.buffer as ArrayBuffer] : [l.near.buffer as ArrayBuffer, l.steep.buffer as ArrayBuffer])), ...(t.later === undefined ? [] : [t.later.under.buffer as ArrayBuffer, t.later.over.buffer as ArrayBuffer])]));
  /** The blocks of a look, there and lit. (Of one look at a time to its end: two lightings would write over each other.) */
  function* readied(msg: Extract<ToHelper, { type: 'look' }>): Generator<void, Seen[], void> {
    yield* grainBySlices();
    still();
    const wanted = new Set(msg.parts.map((p) => nameOf(p.block)));
    const all: Seen[] = [];
    for (const { block, age, on, x, y, z, size, guests, later } of msg.parts) {
      const name = nameOf(block);
      const mine = kept.get(name) ?? put(name, yield* making(block), wanted);
      // (Asked for: to the end of the line of those that may go.)
      kept.delete(name);
      kept.set(name, mine);
      const lit = `${age}/${on.map(Number).join('')}${(guests ?? []).map((g) => `/${g.x},${g.y},${g.z},${g.heat},${g.power}`).join('')}`;
      if (mine.lit !== lit) {
        // (Dropped half way, it is lit for no age.)
        mine.lit = '';
        yield* lightVolume(mine.block, age, (k) => on[k], guests);
        mine.lit = lit;
      }
      // (How far an eye closes there: looked up afterwards.)
      if (mine.block.kind === 'birth' && (msg.law?.inside === true || (msg.air !== undefined && msg.air !== false))) yield* brightBySlices(mine.block, on);
      still();
      all.push({ v: mine.block, on, x, y, z, size, ...(later === undefined || mine.block.strong.some((k) => on[k]) ? {} : { later }) });
    }
    return all;
  }
  const readyFor = (msg: Extract<ToHelper, { type: 'look' }>): Seen[] => toEnd(readied(msg));
  let lookedLast = 0;
  /** One frame of a look: one picture of it, or one for each of its depths. */
  function* painted(parts: Seen[], f: Frame, { inks, long, law, deep, fires, burns, quick }: Extract<ToHelper, { type: 'look' }>): Generator<void, Tile[], void> {
    if (deep === true) {
      const made = yield* paintDeep(parts[parts.length - 1], f, inks, long, law, parts.slice(0, -1), fires);
      const tiles = quick === true && SMOOTH.on ? smoothed(made, 2) : made;
      return burns === undefined ? tiles : [{ ...tiles[0], burns: firesIn(tiles, burns.most, burns.spare) }, ...tiles.slice(1)];
    }
    return [yield* paint(parts, f, inks, long, law)];
  }
  /** ...and with it how worn it will be from so far off, for the page asks that of it in the first picture it is there (`kept.ts` `wornBy`). Only of what is met by the law. */
  const withWear = (tiles: Tile[], { law, fires, parts }: Extract<ToHelper, { type: 'look' }>): Tile[] => {
    const size = parts[parts.length - 1]?.size ?? 1;
    return law === undefined || fires !== undefined || tiles.length === 0 ? tiles : [{ ...tiles[0], worn: { size, by: wearOf(tiles, size) } }, ...tiles.slice(1)];
  };
  /** A patient look, row by row. (Another look in between may have lit the same block for another age: then it is lit again before the next row.) */
  function* patiently(msg: Extract<ToHelper, { type: 'look' }>): Generator<void, Tile[], void> {
    let parts = slices ? yield* readied(msg) : readyFor(msg);
    let mine = lookedLast;
    if (msg.air !== undefined && msg.air !== false) {
      const airs: Tile[] = [];
      for (const inside of msg.air === 'soft' ? [1, 0] : [1]) {
        const work = airing(parts[0].v, parts[0].on, eyeWithin(msg.inks.eye), slices ? KNOTS / 2 : msg.air === 'soft' ? SOFT_KNOTS : KNOTS, inside);
        for (;;) {
          const step = work.next();
          if (step.done === true) {
            airs.push({ nx: 0, ny: 0, nz: 1, rx: 1, ry: 0, rz: 0, ux: 0, uy: 1, uz: 0, plane: 0, left: 0, low: 0, wide: 0, high: 0, w: 0, h: 0, kw: 0, kh: 0, under: new Int32Array(step.value.cells.buffer as ArrayBuffer), over: new Int32Array(0), near: parts[0].v.kind === 'birth' ? Float32Array.from([...step.value.by, ...brightRound(parts[0].v, parts[0].on)]) : step.value.by });
            break;
          }
          yield;
          still();
          if (lookedLast !== mine) {
            readyFor(msg);
            mine = lookedLast;
          }
        }
      }
      return airs;
    }
    const tiles: Tile[] = [];
    for (const f of msg.frames) {
      const work = painted(parts, f, msg);
      for (;;) {
        const step = work.next();
        if (step.done === true) {
          tiles.push(...step.value);
          break;
        }
        yield;
        still();
        if (lookedLast !== mine) {
          parts = readyFor(msg);
          mine = lookedLast;
        }
      }
    }
    return withWear(joined(tiles), msg);
  }
  /** Goes on with a patient look, or else the making, for so long (ms). */
  const goOn = (ms: number): void => {
    const first = patient[0];
    const until = now() + (first === undefined || slices ? ms : Math.max(ms, first.drops ? PATIENT : GIVING));
    if (first !== undefined) {
      for (;;) {
        const step = first.work.next();
        if (step.done === true) {
          patient.shift();
          answer(first.id, step.value);
          break;
        }
        if (now() >= until) return;
      }
    }
    const job = line[0];
    if (job === undefined || hushed) return;
    if (!kept.has(nameOf(job.block))) {
      job.work ??= making(job.block);
      for (;;) {
        const step = job.work.next();
        if (step.done === true) {
          put(nameOf(job.block), step.value);
          break;
        }
        if (now() >= until) return;
      }
    }
    line.shift();
    say({ type: 'made', id: job.id }, []);
  };
  return {
    more: () => patient.length > 0 || (line.length > 0 && !hushed),
    goOn: (ms = PIECE) => goOn(ms),
    take(msg) {
      if (msg.type === 'hush') {
        hushed = msg.on;
        return;
      }
      if (msg.type === 'drop') {
        for (let k = patient.length - 1; k >= 0; k -= 1) if (patient[k].drops) patient.splice(k, 1);
        return;
      }
      if (msg.type === 'look' && (slices || msg.patient === true || msg.gives === true)) {
        // (The fine fire of what one looks at goes before a sky that is six seconds' work.)
        const work = { id: msg.id, drops: msg.patient === true, gives: msg.gives === true, work: patiently(msg) };
        // (And so does all that only gives way to a quick one of where the wheel will stop, one after another.)
        // (The next picture before the rest of the fine fire of this one.)
        if (msg.fires !== undefined || msg.gives === true) {
          let at = patient.length;
          while (at > 0 && !patient[at - 1].gives) at -= 1;
          patient.splice(at, 0, work);
        } else patient.push(work);
        return;
      }
      if (msg.type === 'make') {
        line.push({ id: msg.id, block: msg.block, work: null });
        return;
      }
      if (msg.type === 'deal') {
        const { field, suns, from, to, lives: each, seed, told } = msg.galaxy;
        if (told !== undefined) {
          const byBook = livesOf(told.book);
          say({ type: 'dealt', id: msg.id, all: allOf(suns, gasByBook(told.book, suns, told.fate, fieldFor(ownWord(field.kind), field.seed, field.radius, field.stage)), seed, byBook) }, []);
          return;
        }
        const lives = { from, to, of: (k: number) => each[k] };
        say({ type: 'dealt', id: msg.id, all: allOf(suns, standInGas(fieldFor(ownWord(field.kind), field.seed, field.radius, field.stage), lives, suns.length), seed, lives) }, []);
        return;
      }
      if (msg.air !== undefined && msg.air !== false) {
        lookedLast = msg.id;
        answer(msg.id, toEnd(patiently(msg)));
        return;
      }
      const parts = readyFor(msg);
      lookedLast = msg.id;
      const began = now();
      const tiles = joined(msg.frames.flatMap((f) => {
        const some = toEnd(painted(parts, f, msg));
        still();
        return some;
      }));
      answer(msg.id, withWear(tiles, msg));
      // (What is being made gets half as long again: with looks asked one after another it would else never be done, and the looks stay rough.)
      goOn(Math.min(400, (now() - began) * 0.5));
    },
  };
}

/* ------------------------------------------------------------------ the page's side */

/** How much is asked of whoever makes the pictures: so much of the dots each way, blocks no finer than this, and (`still`) no picture of the next moment. */
export type Less = { readonly dots: number; readonly side: number; readonly still: boolean };
/** All of it; and less each time a helper was silent, or was long at one picture. */
const LESS: readonly Less[] = [
  { dots: 1, side: Infinity, still: false },
  { dots: 0.6, side: 56, still: false },
  { dots: 0.36, side: 32, still: false },
];
/** What the page asks of its own hand. */
const OWN: Less = { dots: 0.25, side: 32, still: true };

/** The page's end: what it asks and hears. */
export type Helper = {
  /** Goes on with it, once a picture. False for good once not even the page's own hand can make a cloud: the old ones are drawn instead. */
  alive(): boolean;
  /** Whether it can be asked now (not in the pause after a silence: what is asked then is answered with nothing). */
  ready(): boolean;
  less(): Less;
  /** How many times all it had made was lost with it. */
  losses(): number;
  /** Looks asked and not answered yet; makings the same. */
  looks(): number;
  makes(): number;
  /** (`null`: it was dropped, or lost with its helper: to be asked again.) */
  look(ask: Omit<Extract<ToHelper, { type: 'look' }>, 'type' | 'id'>, then: (tiles: Tile[] | null) => void): void;
  /** Drops the patient looks. */
  drop(): void;
  /** (Never answered if its helper is lost meanwhile.) */
  make(block: Block, then: () => void): void;
  /** (Asked again by itself till it is answered.) */
  deal(galaxy: Galaxy, then: (all: Standing[]) => void): void;
  /** Lets the making rest, or go on. (Only told to a helper that is there.) */
  hush(on: boolean): void;
  /** Ends it now; it starts again by itself when next asked. */
  end(): void;
};

/** A helper nobody has asked anything for this long is ended (its memory goes back): the galaxy was left, or its tab is hidden. */
const IDLE_MS = 60_000;
/**
 * A SLOW HELPER IS NOT A DEAD ONE. One that has had something out this long without a word (of the time the page was awake) is ended, and after a pause another is started and asked for less, with twice the patience; after `TRIES`
 * the page makes small still pictures itself, `SLICE` of each of its own, and tries a helper again after a while, and again, the whole visit long. (Till 2026-12-24 the first silence was the end of it: the old clouds till you left.)
 */
const SILENT_MS = 20_000;
const PAUSE_MS = 2000;
const TRIES = 3;
const SLICE = 2;
const OWN_MS = 60_000;
const OWN_MOST = 480_000;
/** A look that took longer than this and was not a patient one: less is asked from now on; so many in a row quicker than `EASY_MS`, and more again. */
const LONG_MS = 8000;
const EASY_MS = 1500;
const EASY = 8;

export function createHelper(start: () => Worker, options: { now?: () => number; idleMs?: number; silentMs?: number; told?: (why: string) => void } = {}): Helper {
  const now = options.now ?? (() => performance.now());
  const idleMs = options.idleMs ?? IDLE_MS;
  const silentMs = options.silentMs ?? SILENT_MS;
  let worker: Worker | null = null;
  /** The page's own hand, while it is the one that makes them; and whether, and till when, it is. */
  let hand: ReturnType<typeof makeHelper> | null = null;
  let byHand = false;
  let handTill = 0;
  let handFor = OWN_MS;
  let handFails = 0;
  let failed = false;
  let level = 0;
  let misses = 0;
  let easy = 0;
  let losses = 0;
  let next = 0;
  /** How long nothing was heard while something was out and the page awake; when an answer last came; and till when it pauses (0: it does not). */
  let quiet = 0;
  let heard = 0;
  let wakes = 0;
  let asked = 0;
  let resting = false;
  const looks = new Map<number, { then: (tiles: Tile[] | null) => void; at: number; patient: boolean }>();
  const makes = new Map<number, () => void>();
  const deals = new Map<number, { msg: ToHelper; then: (all: Standing[]) => void }>();
  let timer: ReturnType<typeof setTimeout> | null = null;
  const nothingOut = (): boolean => looks.size + makes.size + deals.size === 0;
  function stop(): void {
    if (worker !== null) {
      worker.onmessage = null;
      // (Only taken, never acted on: an error it raised before this must not climb to the page, which would start the sky again.)
      worker.onerror = (e: ErrorEvent) => e.preventDefault?.();
      worker.onmessageerror = null;
      worker.terminate();
    }
    worker = null;
    hand = null;
  }
  function end(): void {
    if (timer !== null) clearTimeout(timer);
    timer = null;
    stop();
    looks.clear();
    makes.clear();
    deals.clear();
  }
  /** Ends it when nobody has asked for a while; never with an answer still out (a machine that slept wakes with this first, and what was asked would be lost for good), but for a making it was told to let rest: the sky was left in a flight, and nobody will say go on. */
  function idle(): void {
    if (looks.size + deals.size + (resting ? 0 : makes.size) === 0) end();
    else rest();
  }
  function rest(): void {
    if (timer !== null) clearTimeout(timer);
    timer = setTimeout(idle, idleMs);
    (timer as { unref?: () => void }).unref?.();
  }
  /** All it had made is gone with it: its looks are answered with nothing (whoever wants them asks again, for as much as is asked for now), its makings forgotten, its deals kept. */
  function anew(pause: number): void {
    stop();
    losses += 1;
    quiet = 0;
    easy = 0;
    wakes = now() + pause;
    const gone = [...looks.values()];
    looks.clear();
    makes.clear();
    for (const { then } of gone) then(null);
  }
  function lost(why: string): void {
    const said = `${why}, with ${looks.size} looks, ${makes.size} makings, ${deals.size} deals out`;
    if (byHand) {
      handFails += 1;
      if (handFails >= TRIES) {
        options.told?.(`given up: the page's own hand: ${said}`);
        const gone = [...looks.values()];
        end();
        failed = true;
        for (const { then } of gone) then(null);
        return;
      }
      options.told?.(`the page's own hand once more: ${said}`);
      return anew(PAUSE_MS);
    }
    misses += 1;
    level = Math.min(LESS.length - 1, level + 1);
    if (misses >= TRIES) {
      byHand = true;
      handTill = now() + handFor;
      handFor = Math.min(OWN_MOST, handFor * 2);
      options.told?.(`the page's own hand: ${said}`);
      return anew(0);
    }
    options.told?.(`another one, asked for less (${misses}): ${said}`);
    anew(PAUSE_MS * 2 ** (misses - 1));
  }
  function hear(said: FromHelper): void {
    quiet = 0;
    if (said.type === 'failed') return lost(`it says: ${said.why ?? 'failed'}`);
    if (said.type === 'busy') return;
    const at = now();
    if (byHand) handFails = 0;
    else {
      misses = 0;
      handFor = OWN_MS;
    }
    if (said.type === 'dealt') {
      const deal = deals.get(said.id);
      deals.delete(said.id);
      heard = at;
      deal?.then(said.all);
    } else if (said.type === 'made') {
      const then = makes.get(said.id);
      makes.delete(said.id);
      heard = at;
      then?.();
    } else {
      const look = looks.get(said.id);
      looks.delete(said.id);
      if (look !== undefined && !look.patient && !byHand) {
        const long = at - Math.max(look.at, heard);
        easy = long < EASY_MS ? easy + 1 : 0;
        if (long > LONG_MS) level = Math.min(LESS.length - 1, level + 1);
        else if (easy >= EASY && level > 0) {
          level -= 1;
          easy = 0;
        }
      }
      heard = at;
      look?.then(said.tiles);
    }
  }
  /** Tells it something; false: it could not be told (it is in its pause, or was lost over it). */
  function post(msg: ToHelper): boolean {
    if (failed || wakes > 0) return false;
    rest();
    if (nothingOut()) quiet = 0;
    try {
      if (byHand) {
        hand ??= makeHelper(hear, now, true);
        hand.take(msg);
        return true;
      }
      if (worker === null) {
        worker = start();
        worker.onmessage = (e: MessageEvent<FromHelper>) => hear(e.data);
        worker.onerror = (e: ErrorEvent) => {
          e.preventDefault?.();
          lost(`error: ${e.message || 'with no words'}`);
        };
        worker.onmessageerror = () => lost('a message it could not read');
        if (resting) worker.postMessage({ type: 'hush', on: true } satisfies ToHelper);
      }
      worker.postMessage(msg);
      return true;
    } catch (e) {
      lost(`not started, or not asked: ${String(e)}`);
      return false;
    }
  }
  /** The page's own hand goes on, for no longer than `SLICE`; and gives way to a helper again when its time is over and nothing is out. */
  function goOn(at: number): void {
    if (at > handTill && nothingOut()) {
      byHand = false;
      // (One silence, and it is the page's turn again.)
      misses = TRIES - 1;
      options.told?.('a helper again, after the page\'s own hand');
      return anew(0);
    }
    if (hand === null || !hand.more()) return;
    try {
      hand.goOn(SLICE);
    } catch (e) {
      lost(e instanceof Error ? e.message : String(e));
    }
  }
  return {
    alive() {
      const at = now();
      // (A long sleep of the tab is no silence.)
      const awake = Math.max(0, Math.min(1000, at - asked));
      asked = at;
      if (failed) return false;
      if (wakes > 0) {
        if (at < wakes) return true;
        wakes = 0;
        for (const { msg } of [...deals.values()]) if (!post(msg)) return !failed;
      }
      if (byHand) goOn(at);
      // (Told to rest with only making left: its silence is no fault.)
      else if (nothingOut() || (resting && looks.size + deals.size === 0)) quiet = 0;
      else {
        quiet += awake;
        // (Where each galaxy's clouds stand is worked out in one go: with that out, twice as patient each time.)
        if (quiet > silentMs * (deals.size > 0 ? 2 ** Math.min(misses, TRIES - 1) : 1)) lost('silent');
      }
      return !failed;
    },
    ready: () => !failed && wakes === 0,
    less: () => (byHand ? OWN : LESS[level]),
    losses: () => losses,
    looks: () => looks.size,
    makes: () => makes.size,
    look(ask, then) {
      const id = (next += 1);
      if (!post({ type: 'look', id, ...ask })) return then(null);
      looks.set(id, { then, at: now(), patient: ask.patient === true });
    },
    drop() {
      const gone = [...looks].filter(([, look]) => look.patient);
      if (gone.length === 0) return;
      for (const [id] of gone) looks.delete(id);
      post({ type: 'drop' });
      for (const [, { then }] of gone) then(null);
    },
    make(block, then) {
      const id = (next += 1);
      if (post({ type: 'make', id, block })) makes.set(id, then);
    },
    deal(galaxy, then) {
      const id = (next += 1);
      const msg: ToHelper = { type: 'deal', id, galaxy };
      const first = nothingOut();
      deals.set(id, { msg, then });
      if (first) quiet = 0;
      post(msg);
    },
    hush(on) {
      resting = on;
      if (worker !== null || hand !== null) post({ type: 'hush', on });
    },
    end,
  };
}

/** Where the thread is started from (`boot.ts` fills it in, and only a browser loads that). */
export const nebulaThread: { start: (() => Worker) | null } = { start: null };
