/**
 * THE MAP AT REST (1 January 2027): the next set of the web's threads is laid beside the page, by a helper thread (`threads.worker.ts`), and taken at the very picture the page would have had it done itself: the same cells, and none of the
 * pictures in between is dearer than another. Where there is no thread, or one that fails or falls silent, and for the first set of a sky, the page lays it, a piece a picture (`threads-hand.ts`, `nextThreads`). If an answer comes later
 * than that picture the set before stands till it does. The line that starts the thread is in `threads-boot.ts`.
 */
import { nextThreads, type Field, type Laid, type ThreadsAsked, type ThreadsMade } from './threads-hand';

/** Where the thread is started from (`threads-boot.ts` fills it in; a check puts its own there); the switch. */
export const threadsThread: { start: (() => Worker) | null; on: boolean } = { start: null, on: true };
/** Asked for nothing this long, it is ended (its memory goes back); it starts again by itself. */
const IDLE_MS = 20_000;
/** No answer after so many pictures (it is due after some 24): it is lost, and the page lays that set itself. */
const PATIENCE = 150;
/** What is asked, and what came of it. */
type Ask = { readonly id: number; made: ThreadsMade | null; lost: boolean };
let worker: Worker | null = null;
let fetching = false;
let failed = 0;
let idle: ReturnType<typeof setTimeout> | null = null;
let busy = false;
let ids = 0;
/** The one it is at now. */
let asked: Ask | null = null;
/** The set it has (the last it laid), by our own copy's list of places: it need not be sent that one. */
let has: { id: number; x: Int16Array } | null = null;
/** The first set of a sky, asked for before there was a thread. */
let first: Omit<ThreadsAsked, 'id'> & { id: number } | null = null;

function stop(): void {
  if (worker !== null) {
    worker.onmessage = null;
    worker.onerror = (e: ErrorEvent) => e.preventDefault?.();
    worker.terminate();
  }
  worker = null;
  if (idle !== null) clearTimeout(idle);
  if (asked !== null) asked.lost = true;
  [idle, asked, has, first] = [null, null, null, null];
}
function lost(): void {
  failed += 1;
  stop();
}
function rest(): void {
  if (idle !== null) return;
  idle = setTimeout(() => {
    idle = null;
    if (!busy) stop();
    else {
      busy = false;
      rest();
    }
  }, IDLE_MS);
  (idle as { unref?: () => void }).unref?.();
}
function heard({ data }: MessageEvent<ThreadsMade>): void {
  if (asked === null || asked.id !== data.id) return;
  const ask = asked;
  asked = null;
  if (data.laid === null) {
    // (It has not the set this one was to go on from: the page lays it, and sends its own the next time.)
    has = null;
    ask.lost = true;
  } else ask.made = data;
}
function send(what: ThreadsAsked, parcels: Transferable[]): Ask | null {
  try {
    if (worker === null) {
      worker = (threadsThread.start as () => Worker)();
      worker.onmessage = heard;
      worker.onerror = (e: ErrorEvent) => {
        e.preventDefault?.();
        lost();
      };
    }
    asked = { id: what.id, made: null, lost: false };
    busy = true;
    worker.postMessage(what, parcels);
    rest();
    return asked;
  } catch {
    lost();
    return null;
  }
}
/** Whether there is a thread, or one can be had; the first time it is sent for. */
function there(): boolean {
  if (!threadsThread.on || failed >= 2) return false;
  if (threadsThread.start !== null) return true;
  if (typeof Worker === 'undefined' || fetching) return false;
  fetching = true;
  void import('./threads-boot').then(
    () => {
      if (first !== null && asked === null) send(first, []);
      first = null;
    },
    () => void (failed = 2),
  );
  return false;
}
/** What it lays a set from (the page keeps its own: should the answer not come, it lays the set from that). */
const fieldOf = (field: Field): Field => ({ bucket: field.bucket, ridge: field.ridge, gx: field.gx, gy: field.gy, c2: field.c2, s2: field.s2, outside: field.outside, was: null, since: field.since });
/** The page lays it itself. */
function* byPage(out: Laid, was: Laid, field: Field, wide: number, tall: number, finer: number): Generator<void, void> {
  // (Into lists it may have known.)
  if (has !== null && has.x === out.x) has = null;
  yield* nextThreads(out, was, field, wide, tall, finer);
}

/** `nextThreads`, by the helper where there is one. */
export function* threadsBeside(out: Laid, was: Laid, field: Field, wide: number, tall: number, finer = 1): Generator<void, void> {
  if (was.bucket < 0) {
    // The first of a sky is laid at once, by the page; the helper lays it too, and so has it, and has done one before the first it is waited for.
    const id = (ids += 1);
    const what = { id, field: fieldOf(field), was: null, after: 0, wide, tall, finer };
    const ready = there();
    const begun = ready && asked === null && send(what, []) !== null;
    yield* byPage(out, was, field, wide, tall, finer);
    if (begun) has = { id, x: out.x };
    else if (!ready && fetching && threadsThread.start === null && failed === 0) {
      first = what;
      has = { id, x: out.x };
    }
    return;
  }
  // (It is at another: the page lays this one.)
  if (!there() || asked !== null) return yield* byPage(out, was, field, wide, tall, finer);
  const known = has !== null && has.x === was.x && first === null;
  const old = known ? null : { bucket: was.bucket, n: was.n, wide: was.wide, tall: was.tall, x: was.x.slice(0, was.n), y: was.y.slice(0, was.n), ink: was.ink.slice(0, was.n) };
  const ask = send({ id: (ids += 1), field: fieldOf(field), was: old, after: known && has !== null ? has.id : 0, wide, tall, finer }, old === null ? [] : [old.x.buffer, old.y.buffer, old.ink.buffer]);
  for (let spent = 0; ask !== null; spent += 1) {
    if (ask.lost) break;
    if (ask.made !== null && ask.made.laid !== null && spent >= ask.made.spent) {
      // (`on` of no length: whoever lays into these lists next makes its own.)
      Object.assign(out, ask.made.laid, { stands: null, on: new Int32Array(0), seenAs: '', cell: new Int32Array(ask.made.laid.n) });
      has = { id: ask.id, x: out.x };
      return;
    }
    if (spent >= PATIENCE && ask === asked) {
      lost();
      break;
    }
    yield;
  }
  yield* byPage(out, was, field, wide, tall, finer);
}
/** Ends the helper (the checks). */
export function endThreads(): void {
  stop();
  failed = 0;
  fetching = false;
}
