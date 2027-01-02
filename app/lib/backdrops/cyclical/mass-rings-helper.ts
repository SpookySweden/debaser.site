/**
 * The ending's second helper thread: while one picture is drawn the rings of ONE BLACK HOLE on the next are worked out there (`mass-rings-hand.ts`), as the first makes its dust (`mass-dust-helper.ts`). One picture is asked for at a time; what is
 * ready is taken, and where nothing is, or not of near enough a moment, the picture works its rings out itself (`one-hole-map.ts`, `drawBodies`), as everywhere there is no thread. The line that starts it is in `mass-rings-boot.ts`.
 */
import type { RingsAsked, RingsMade } from './mass-rings-hand';
import { type BendMade, DOTS, type Later } from './one-hole';
import type { TrueTable } from './true-map';

/** Where the thread is started from (`mass-rings-boot.ts` fills it in; a check puts its own there); the switch. */
export const ringsThread: { start: (() => Worker) | null; on: boolean } = { start: null, on: true };
/** Asked for nothing this long, it is ended (its memory goes back); it starts again by itself. */
const IDLE_MS = 20_000;
/** No answer after so many pictures: it is lost. (Its first takes long: it makes the whole cycle, and finds out who meets whom.) */
const PATIENCE = 900;
let worker: Worker | null = null;
let fetching = false;
let failed = 0;
let idle: ReturnType<typeof setTimeout> | null = null;
let busy = false;
let waited = 0;
let ids = 0;
type Of = { readonly whose: object; readonly key: string; readonly f: number };
let asked: (Of & { id: number }) | null = null;
let made: (Of & { rings: RingsMade; at: Map<number, number> }) | null = null;
/** THE TRUE MAP's table this thread was given last: it is not sent again. */
let given: TrueTable | null = null;
/** The lists of the bend of a picture that is over: they go back with the next question, so that no new megabyte is made for each. */
let spare: Pick<BendMade, 'of' | 'how'> | null = null;

function stop(): void {
  if (worker !== null) {
    worker.onmessage = null;
    worker.onerror = (e: ErrorEvent) => e.preventDefault?.();
    worker.terminate();
  }
  worker = null;
  if (idle !== null) clearTimeout(idle);
  [idle, asked, made, given, spare] = [null, null, null, null, null];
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
function heard({ data }: MessageEvent<RingsMade>): void {
  if (asked === null || asked.id !== data.id) return;
  const { whose, key, f } = asked;
  asked = null;
  if (data.of === null) {
    // (Another cycle came of the same numbers, or none: it is not to be asked again.)
    failed = 2;
    return stop();
  }
  const at = new Map<number, number>();
  for (let k = 0; k < data.of.length; k += 3) at.set(data.of[k], k);
  if (made?.rings.bend != null) spare = made.rings.bend;
  made = { whose, key, f, rings: data, at };
}
/** Whether it would take another one now: only then need it be worked out what to ask. */
export function ringsFree(): boolean {
  if (!ringsThread.on || failed >= 2) return false;
  if (ringsThread.start === null) {
    if (typeof Worker === 'undefined' || fetching) return false;
    fetching = true;
    void import('./mass-rings-boot').catch(() => void (failed = 2));
    return false;
  }
  if (asked === null) return true;
  waited += 1;
  if (waited > PATIENCE) lost();
  return false;
}
/** Asks for the rings on `whose` map as they will be at `what.f`. `table`: the one its cycle was made by (null: none). */
export function askRings(whose: object, key: string, what: Omit<RingsAsked, 'id' | 'byTable' | 'table' | 'spare'>, table: TrueTable | null): void {
  try {
    if (worker === null) {
      worker = (ringsThread.start as () => Worker)();
      worker.onmessage = heard;
      worker.onerror = (e: ErrorEvent) => {
        e.preventDefault?.();
        lost();
      };
    }
    ids += 1;
    asked = { id: ids, whose, key, f: what.f };
    waited = 0;
    busy = true;
    worker.postMessage({ ...what, id: ids, byTable: table !== null, ...(table === null || table === given ? {} : { table }), ...(spare === null ? {} : { spare: { of: spare.of, how: spare.how } }) } satisfies RingsAsked, spare === null ? [] : ([spare.of.buffer, spare.how.buffer] as ArrayBuffer[]));
    spare = null;
    if (table !== null) given = table;
    rest();
  } catch {
    lost();
  }
}
/** Lays the dots of body `id`'s ring into `DOTS` (which are empty), and gives what the inks left open are made of; null: it is not among them. */
export type RingsReady = (id: number) => Later | null;
/** The rings made for `whose` map, if they are of this look (`key`), of a moment no more than `within` before `f` and `ahead` after it, and of a later one than `after`, the last that was shown: nothing stands still or goes back. */
export function ringsReady(whose: object, key: string, f: number, within: number, ahead: number, after: number): RingsReady | null {
  if (made === null || made.whose !== whose || made.key !== key || f - made.f > within || made.f - f > ahead || made.f <= after) return null;
  const { rings, at } = made;
  return (id) => {
    const k = at.get(id);
    if (k === undefined || rings.of === null) return null;
    const [from, many] = [rings.of[k + 1], rings.of[k + 2]];
    if (many > DOTS.x.length) Object.assign(DOTS, { x: new Float64Array(many), y: new Float64Array(many), z: new Float32Array(many), light: new Float32Array(many), ink: new Uint32Array(many), who: new Int32Array(many) });
    DOTS.x.set(rings.x.subarray(from, from + many));
    DOTS.y.set(rings.y.subarray(from, from + many));
    DOTS.z.set(rings.z.subarray(from, from + many));
    DOTS.light.set(rings.light.subarray(from, from + many));
    DOTS.ink.set(rings.ink.subarray(from, from + many));
    DOTS.n = many;
    return rings;
  };
}
/** How the picture of that same moment is bent (`bendRound`). */
export const ringsBend = (): BendMade | null => made?.rings.bend ?? null;
/** The moment they are of. */
export const ringsMoment = (): number => made?.f ?? -1;
/** Ends the helper (the checks). */
export function endRings(): void {
  stop();
  failed = 0;
  fetching = false;
}
