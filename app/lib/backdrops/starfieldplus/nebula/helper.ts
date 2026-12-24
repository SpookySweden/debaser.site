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
import { AIR, grainTable } from './march';
import { lightVolume, type NebulaKind, type Volume } from './volume';
import { joined, paint, type Seen, type Frame, type Inks, type Tile } from './kept';

/** One cloud's block, by name and by how fine it is. */
export type Block = { readonly name: string; readonly side: number; readonly making: Making };
/** One cloud of a look: its block, its age, which of its suns burn, and where it is looked at from (in its own places). */
export type Part = { block: Block; age: number; on: boolean[]; x: number; y: number; z: number; size?: number };
/** A galaxy as the deal needs it, in plain numbers: which map its gas is, its suns, and their lives. */
export type Galaxy = { readonly field: Pick<Field, 'kind' | 'seed' | 'radius' | 'stage'>; readonly suns: readonly DealSun[]; readonly from: number; readonly to: number; readonly lives: readonly (readonly SunLife[])[]; readonly seed: number; /** Its suns' whole book, where they live by one: its gas is spent as they are born, and its clouds are its crowds' (`cyclical/purse.ts`). */ readonly told?: { readonly book: Book; readonly fate: Fate } };
export type ToHelper =
  | { type: 'deal'; id: number; galaxy: Galaxy }
  | { type: 'make'; id: number; block: Block }
  | { type: 'hush'; on: boolean }
  /** The patient looks are not wanted any more: you have set off. */
  | { type: 'drop' }
  /** (`patient`: made a piece at a time between other work, and dropped when asked: a fine sky round you is six seconds' work on a small machine.) */
  | { type: 'look'; id: number; parts: Part[]; frames: Frame[]; inks: Inks; long: number; patient?: boolean };
export type FromHelper = { type: 'dealt'; id: number; all: Standing[] } | { type: 'made'; id: number } | { type: 'seen'; id: number; tiles: Tile[] } | /** Still at a look: one round you, among several clouds, is many seconds' work on a small machine. */ { type: 'busy' } | { type: 'failed'; why?: string };

/** The most bytes of blocks kept: the finest of the few clouds that matter most (some 15 million each), and the small ones of the rest. (With less, one was let go and made again on the spot in the middle of a roll: four seconds on a small machine.) */
const KEEP = 100e6;
/** How long it may be at a look without a word (ms). */
const BUSY_MS = 2000;
/** How long a piece of making goes on before the messages are looked at again (ms). */
const PIECE = 12;
/** ...and of a patient look: somebody stands there waiting for it. */
const PATIENT = 40;

type Kept = { block: Volume; bytes: number; lit: string };

/**
 * The kinds as this file writes them. A word that came by message is a copy, and V8 in Node 22 (not in 24; 2026-12-22) can get `kind === 'spiral'` wrong for a copy
 * in code it has made fast: a spiral's gas was asked as a dwarf's, and the deal failed. So a kind is looked up here before anything is asked with it.
 */
const KINDS = new Map<string, Kind | NebulaKind>((['dwarf', 'spiral', 'giant', 'birth', 'dark', 'reflection', 'planetary', 'remnant'] as const).map((word) => [word, word]));
const ownWord = <T extends Kind | NebulaKind>(word: T): T => (KINDS.get(word) as T | undefined) ?? word;

/**
 * The helper's hand: `take` a message, `more` (is there making left?) and `on` with it for a while. `say` posts an answer.
 */
export function makeHelper(say: (msg: FromHelper, transfer: ArrayBuffer[]) => void, now: () => number): { take(msg: ToHelper): void; more(): boolean; goOn(): void } {
  const kept = new Map<string, Kept>();
  const nameOf = (b: Block): string => `${b.name}/${b.side}`;
  let hushed = false;
  const line: { id: number; block: Block; work: Generator<void, Volume, void> | null }[] = [];
  const patient: { id: number; work: Generator<void, Tile[], void> }[] = [];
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
  const answer = (id: number, tiles: Tile[]): void => say({ type: 'seen', id, tiles }, tiles.flatMap((t) => [t.under.buffer as ArrayBuffer, t.over.buffer as ArrayBuffer, t.near.buffer as ArrayBuffer]));
  /** The blocks of a look, there and lit. (In one go: two lightings would write over each other.) */
  const readyFor = (msg: Extract<ToHelper, { type: 'look' }>): Seen[] => {
    grainTable();
    still();
    const wanted = new Set(msg.parts.map((p) => nameOf(p.block)));
    return msg.parts.map(({ block, age, on, x, y, z, size }) => {
      const name = nameOf(block);
      const mine = kept.get(name) ?? put(name, toEnd(making(block)), wanted);
      // (Asked for: to the end of the line of those that may go.)
      kept.delete(name);
      kept.set(name, mine);
      const lit = `${age}/${on.map(Number).join('')}`;
      if (mine.lit !== lit) {
        toEnd(lightVolume(mine.block, age, (k) => on[k]));
        mine.lit = lit;
      }
      still();
      return { v: mine.block, on, x, y, z, size };
    });
  };
  let lookedLast = 0;
  /** A patient look, row by row. (Another look in between may have lit the same block for another age: then it is lit again before the next row.) */
  function* patiently(msg: Extract<ToHelper, { type: 'look' }>): Generator<void, Tile[], void> {
    let parts = readyFor(msg);
    let mine = lookedLast;
    const tiles: Tile[] = [];
    for (const f of msg.frames) {
      const work = paint(parts, f, msg.inks, msg.long);
      for (;;) {
        const step = work.next();
        if (step.done === true) {
          tiles.push(step.value);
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
    return joined(tiles);
  }
  /** Goes on with a patient look, or else the making, for so long (ms). */
  const goOn = (ms: number): void => {
    const first = patient[0];
    const until = now() + (first === undefined ? ms : Math.max(ms, PATIENT));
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
    goOn: () => goOn(PIECE),
    take(msg) {
      if (msg.type === 'hush') {
        hushed = msg.on;
        return;
      }
      if (msg.type === 'drop') {
        patient.length = 0;
        return;
      }
      if (msg.type === 'look' && msg.patient === true) {
        patient.push({ id: msg.id, work: patiently(msg) });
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
      const parts = readyFor(msg);
      lookedLast = msg.id;
      const began = now();
      const tiles = joined(msg.frames.map((f) => {
        const tile = toEnd(paint(parts, f, msg.inks, msg.long));
        still();
        return tile;
      }));
      answer(msg.id, tiles);
      // (What is being made gets half as long again: with looks asked one after another it would else never be done, and the looks stay rough.)
      goOn(Math.min(400, (now() - began) * 0.5));
    },
  };
}

/* ------------------------------------------------------------------ the page's side */

/** The page's end: what it asks and hears. `null` from `start`: this machine has no helpers. */
export type Helper = {
  /** Whether it can be asked at all (false for good once it has failed: today's clouds are drawn instead). */
  alive(): boolean;
  /** Looks asked and not answered yet; makings the same. */
  looks(): number;
  makes(): number;
  /** (`null`: it was dropped.) */
  look(ask: Omit<Extract<ToHelper, { type: 'look' }>, 'type' | 'id'>, then: (tiles: Tile[] | null) => void): void;
  /** Drops the patient looks. */
  drop(): void;
  make(block: Block, then: () => void): void;
  deal(galaxy: Galaxy, then: (all: Standing[]) => void): void;
  /** Lets the making rest, or go on. (Only told to a helper that is there.) */
  hush(on: boolean): void;
  /** Ends it now; it starts again by itself when next asked. */
  end(): void;
};

/** A helper nobody has asked anything for this long is ended (its memory goes back): the galaxy was left, or its tab is hidden. */
const IDLE_MS = 60_000;
/** One that has had something out this long without a word is started again, with what it was asked; the third time it is given up, as is one that says it has failed. */
const SILENT_MS = 20_000;
const STARTS = 3;

export function createHelper(start: () => Worker, options: { now?: () => number; idleMs?: number; silentMs?: number; told?: (why: string) => void } = {}): Helper {
  const now = options.now ?? (() => performance.now());
  const idleMs = options.idleMs ?? IDLE_MS;
  const silentMs = options.silentMs ?? SILENT_MS;
  let worker: Worker | null = null;
  let failed = false;
  let silences = 0;
  /** What is out, as it was asked: a helper started again is asked it again. */
  const out = new Map<number, ToHelper>();
  let next = 0;
  let heard = 0;
  /** (Judged from the last time the page itself was awake: a long sleep of the tab is no silence.) */
  let asked = 0;
  let resting = false;
  const looks = new Map<number, (tiles: Tile[] | null) => void>();
  const patient = new Set<number>();
  const makes = new Map<number, () => void>();
  const deals = new Map<number, (all: Standing[]) => void>();
  let timer: ReturnType<typeof setTimeout> | null = null;
  function end(): void {
    if (timer !== null) clearTimeout(timer);
    timer = null;
    if (worker !== null) {
      worker.onmessage = null;
      // (Only taken, never acted on: an error it raised before this must not climb to the page, which would start the sky again.)
      worker.onerror = (e: ErrorEvent) => e.preventDefault?.();
      worker.onmessageerror = null;
      worker.terminate();
    }
    worker = null;
    looks.clear();
    patient.clear();
    makes.clear();
    deals.clear();
    out.clear();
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
  function fail(why: string): void {
    options.told?.(`given up: ${why}`);
    end();
    failed = true;
  }
  /** Not a word for so long: the machine may only be slow. Another one, asked the same, and never the old clouds for the rest of a visit because of one bad half minute. */
  function again(): void {
    silences += 1;
    const why = `silent, with ${looks.size} looks, ${makes.size} makings, ${deals.size} deals out`;
    if (silences >= STARTS) return fail(why);
    options.told?.(`started again (${silences}): ${why}`);
    const kept = [...out.values()];
    if (worker !== null) {
      worker.onmessage = null;
      worker.onerror = (e: ErrorEvent) => e.preventDefault?.();
      worker.onmessageerror = null;
      worker.terminate();
    }
    worker = null;
    heard = now();
    for (const msg of kept) if (!send(msg)) return;
    if (resting) send({ type: 'hush', on: true });
  }
  function send(msg: ToHelper): boolean {
    if (failed) return false;
    try {
      if (worker === null) {
        worker = start();
        worker.onmessage = (e: MessageEvent<FromHelper>) => {
          heard = now();
          const said = e.data;
          if (said.type === 'dealt' || said.type === 'made' || said.type === 'seen') out.delete(said.id);
          if (said.type === 'failed') fail(`it says: ${said.why ?? 'failed'}`);
          else if (said.type === 'busy') return;
          else if (said.type === 'dealt') {
            const then = deals.get(said.id);
            deals.delete(said.id);
            then?.(said.all);
          } else if (said.type === 'made') {
            const then = makes.get(said.id);
            makes.delete(said.id);
            then?.();
          } else {
            const then = looks.get(said.id);
            looks.delete(said.id);
            patient.delete(said.id);
            then?.(said.tiles);
          }
        };
        worker.onerror = (e: ErrorEvent) => {
          e.preventDefault?.();
          fail(`error: ${e.message || 'with no words'}`);
        };
        worker.onmessageerror = () => fail('a message it could not read');
        heard = now();
      }
      worker.postMessage(msg);
    } catch (e) {
      fail(`not started, or not asked: ${String(e)}`);
      return false;
    }
    if (looks.size + makes.size + deals.size === 0) heard = now();
    rest();
    return true;
  }
  return {
    alive() {
      const at = now();
      if (at - asked > 1000) heard = Math.max(heard, at);
      asked = at;
      // (Told to rest with only making left: its silence is no fault.)
      if (resting && looks.size + deals.size === 0) heard = at;
      if (!failed && looks.size + makes.size + deals.size > 0 && at - heard > silentMs) again();
      return !failed;
    },
    looks: () => looks.size,
    makes: () => makes.size,
    look(ask, then) {
      const id = (next += 1);
      const msg: ToHelper = { type: 'look', id, ...ask };
      if (send(msg)) {
        looks.set(id, then);
        out.set(id, msg);
        if (ask.patient === true) patient.add(id);
      }
    },
    drop() {
      if (patient.size === 0) return;
      const gone = [...patient].map((id) => looks.get(id));
      for (const id of patient) {
        looks.delete(id);
        out.delete(id);
      }
      patient.clear();
      send({ type: 'drop' });
      for (const then of gone) then?.(null);
    },
    make(block, then) {
      const id = (next += 1);
      const msg: ToHelper = { type: 'make', id, block };
      if (send(msg)) {
        makes.set(id, then);
        out.set(id, msg);
      }
    },
    deal(galaxy, then) {
      const id = (next += 1);
      const msg: ToHelper = { type: 'deal', id, galaxy };
      if (send(msg)) {
        deals.set(id, then);
        out.set(id, msg);
      }
    },
    hush(on) {
      resting = on;
      if (worker !== null) send({ type: 'hush', on });
    },
    end,
  };
}

/** Where the thread is started from (`boot.ts` fills it in, and only a browser loads that). */
export const nebulaThread: { start: (() => Worker) | null } = { start: null };
