/**
 * THE DRAWING OUT's helper thread: while one picture is drawn the dust of the next is made there (`mass-dust-hand.ts`), for the moment that one will be of. It is asked for one at a time; what is ready is taken, and where nothing
 * is, or not of near enough a moment, the picture makes its own (`mass-draw.ts`, `dustOf`), as everywhere there is no thread. The line that starts the thread is in `mass-dust-boot.ts`, which Node never loads.
 */
import type { DustAsk } from './mass-dust';
import type { DustAsked, DustMade } from './mass-dust-hand';

/** Where the thread is started from (`mass-dust-boot.ts` fills it in; a check puts its own there); the switch. */
export const dustThread: { start: (() => Worker) | null; on: boolean } = { start: null, on: true };
/** Asked for nothing this long, it is ended (its memory goes back); it starts again by itself. */
const IDLE_MS = 20_000;
/** No answer after so many asks for one: it is lost. */
const PATIENCE = 240;
let worker: Worker | null = null;
let fetching = false;
let failed = 0;
let idle: ReturnType<typeof setTimeout> | null = null;
let sayNothing = 0;
let ids = 0;
/** What is being made, and what was made last: whose, of which look, of which moment. */
type Of = { readonly whose: object; readonly key: string; readonly f: number };
let asked: (Of & { id: number }) | null = null;
let made: (Of & { layer: Uint32Array }) | null = null;
/** Lists to send: they go there and come back. */
let lists: { x: Float32Array; y: Float32Array; in: Uint8Array; by: Uint8Array } | null = null;
let spare: Uint32Array | null = null;

function stop(): void {
  if (worker !== null) {
    worker.onmessage = null;
    worker.onerror = (e: ErrorEvent) => e.preventDefault?.();
    worker.terminate();
  }
  worker = null;
  if (idle !== null) clearTimeout(idle);
  [idle, asked, made, lists, spare] = [null, null, null, null, null];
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
let busy = false;
function heard({ data }: MessageEvent<DustMade>): void {
  lists = { x: data.x, y: data.y, in: data.in, by: data.by };
  if (asked === null || asked.id !== data.id) return;
  const { whose, key, f } = asked;
  asked = null;
  if (data.layer === null) return lost();
<<<<<<< HEAD
  // (It works: what went wrong before counts no more. A page left open starts one every cycle.)
  failed = 0;
=======
>>>>>>> origin/main
  // (The one before it is done with: its room is the next one's.)
  spare = made?.layer ?? null;
  made = { whose, key, f, layer: data.layer };
}
/** The dust made for `whose` map, if it is of this look (`key`) of a moment no more than `within` before `f` and `ahead` after it, and not of an earlier one than `after`, the last that was shown. It stays as it is until the next one is taken. */
export function dustReady(whose: object, key: string, f: number, within: number, ahead: number, after: number): Uint32Array | null {
  return made !== null && made.whose === whose && made.key === key && f - made.f <= within && made.f - f <= ahead && made.f >= after ? made.layer : null;
}
/** Whether it would take another one now: only then need it be worked out what to ask. */
export function dustFree(): boolean {
  if (!dustThread.on || failed >= 2) return false;
  if (dustThread.start === null) {
    if (typeof Worker === 'undefined' || fetching) return false;
    fetching = true;
    void import('./mass-dust-boot').catch(() => void (failed = 2));
    return false;
  }
  if (asked === null) return true;
  sayNothing += 1;
  if (sayNothing > PATIENCE) lost();
  return false;
}
/** Asks for the dust of `whose` map as it will be at `f`. */
export function askDust(whose: object, key: string, f: number, ask: Omit<DustAsk, 'part' | 'parts'>, full: number, tones: Uint32Array, dither: readonly number[]): void {
  try {
    if (worker === null) {
      worker = (dustThread.start as () => Worker)();
      worker.onmessage = heard;
      worker.onerror = (e: ErrorEvent) => {
        e.preventDefault?.();
        lost();
      };
    }
    const cells = ask.w * ask.h;
    const mine = lists !== null && lists.x.length === ask.n ? lists : { x: new Float32Array(ask.n), y: new Float32Array(ask.n), in: new Uint8Array(ask.n), by: new Uint8Array(ask.n) };
    lists = null;
    mine.x.set(ask.x.subarray(0, ask.n));
    mine.y.set(ask.y.subarray(0, ask.n));
    mine.in.set(ask.in.subarray(0, ask.n));
    mine.by.set(ask.by.subarray(0, ask.n));
    const layer = spare !== null && spare.length === cells ? spare : new Uint32Array(cells);
    spare = null;
    ids += 1;
    asked = { id: ids, whose, key, f };
    sayNothing = 0;
    busy = true;
    const said: DustAsked = { id: ids, ask: { ...ask, ...mine }, full, tones, dither, layer };
    worker.postMessage(said, [mine.x.buffer, mine.y.buffer, mine.in.buffer, mine.by.buffer, layer.buffer] as ArrayBuffer[]);
    rest();
  } catch {
    lost();
  }
}
/** The moment it is of. */
export const dustMoment = (): number => made?.f ?? -1;
/** Ends the helper (the checks). */
export function endDust(): void {
  stop();
  failed = 0;
  fetching = false;
}
