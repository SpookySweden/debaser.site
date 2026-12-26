/**
<<<<<<< HEAD
 * The ending's second helper thread: while one picture is drawn the rings of ONE BLACK HOLE on the next are worked out there (`mass-rings-hand.ts`), as the first makes its dust (`mass-dust-helper.ts`). Two pictures are asked for at a time, the next and the one after it; what is
 * ready is taken, and where nothing is, or not of near enough a moment, the picture works its rings out itself (`one-hole-map.ts`, `drawBodies`), as everywhere there is no thread. The line that starts it is in `mass-rings-boot.ts`.
 */
import type { RingsAsked, RingsMade } from './mass-rings-hand';
import type { BandPlan } from './mass-band';
=======
 * The ending's second helper thread: while one picture is drawn the rings of ONE BLACK HOLE on the next are worked out there (`mass-rings-hand.ts`), as the first makes its dust (`mass-dust-helper.ts`). One picture is asked for at a time; what is
 * ready is taken, and where nothing is, or not of near enough a moment, the picture works its rings out itself (`one-hole-map.ts`, `drawBodies`), as everywhere there is no thread. The line that starts it is in `mass-rings-boot.ts`.
 */
import type { RingsAsked, RingsMade } from './mass-rings-hand';
>>>>>>> origin/main
import { DOTS, type Later } from './one-hole';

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
<<<<<<< HEAD
type Made = Of & { rings: RingsMade; at: Map<number, number> };
/** What it has been asked for and not answered yet, the first first. TWO at a time: an answer is only heard between two pictures, so one that comes a moment into the next picture is of no use to that one, but to the one after it. */
const LINE = 2;
let line: (Of & { id: number })[] = [];
let made: Made[] = [];
let taken: Made | null = null;
=======
let asked: (Of & { id: number }) | null = null;
let made: (Of & { rings: RingsMade; at: Map<number, number> }) | null = null;
>>>>>>> origin/main

function stop(): void {
  if (worker !== null) {
    worker.onmessage = null;
    worker.onerror = (e: ErrorEvent) => e.preventDefault?.();
    worker.terminate();
  }
  worker = null;
  if (idle !== null) clearTimeout(idle);
<<<<<<< HEAD
  [idle, line, made, taken] = [null, [], [], null];
=======
  [idle, asked, made] = [null, null, null];
>>>>>>> origin/main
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
<<<<<<< HEAD
  const k0 = line.findIndex((one) => one.id === data.id);
  if (k0 === -1) return;
  const { whose, key, f } = line[k0];
  line = line.slice(k0 + 1);
  waited = 0;
=======
  if (asked === null || asked.id !== data.id) return;
  const { whose, key, f } = asked;
  asked = null;
>>>>>>> origin/main
  if (data.of === null) {
    // (Another cycle came of the same numbers, or none: it is not to be asked again.)
    failed = 2;
    return stop();
  }
<<<<<<< HEAD
  // (It works: what went wrong before counts no more. A page left open starts one every cycle.)
  failed = 0;
  const at = new Map<number, number>();
  for (let k = 0; k < data.of.length; k += 3) at.set(data.of[k], k);
  made = [...made.slice(-LINE), { whose, key, f, rings: data, at }];
=======
  const at = new Map<number, number>();
  for (let k = 0; k < data.of.length; k += 3) at.set(data.of[k], k);
  made = { whose, key, f, rings: data, at };
>>>>>>> origin/main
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
<<<<<<< HEAD
  if (line.length < LINE) return true;
=======
  if (asked === null) return true;
>>>>>>> origin/main
  waited += 1;
  if (waited > PATIENCE) lost();
  return false;
}
/** Asks for the rings on `whose` map as they will be at `what.f`. */
export function askRings(whose: object, key: string, what: Omit<RingsAsked, 'id'>): void {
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
<<<<<<< HEAD
    line.push({ id: ids, whose, key, f: what.f });
=======
    asked = { id: ids, whose, key, f: what.f };
    waited = 0;
>>>>>>> origin/main
    busy = true;
    worker.postMessage({ ...what, id: ids } satisfies RingsAsked);
    rest();
  } catch {
    lost();
  }
}
/** Lays the dots of body `id`'s ring into `DOTS` (which are empty), and gives what the inks left open are made of; null: it is not among them. */
<<<<<<< HEAD
export type RingsReady = ((id: number) => Later | null) & { /** The band before the edge, of the same moment. */ readonly band: BandPlan | null };
/** The rings made for `whose` map, if they are of this look (`key`), of a moment no more than `within` before `f` and `ahead` after it, and of a later one than `after`, the last that was shown: nothing stands still or goes back. */
export function ringsReady(whose: object, key: string, f: number, within: number, ahead: number, after: number): RingsReady | null {
  let best: Made | null = null;
  for (const one of made) if (one.whose === whose && one.key === key && f - one.f <= within && one.f - f <= ahead && one.f > after && (best === null || one.f > best.f)) best = one;
  if (best === null) return null;
  taken = best;
  const { f: at0 } = best;
  made = made.filter((one) => one.f > at0);
  const { rings, at } = best;
  const lays = (id: number): Later | null => {
=======
export type RingsReady = (id: number) => Later | null;
/** The rings made for `whose` map, if they are of this look (`key`), of a moment no more than `within` before `f` and `ahead` after it, and of a later one than `after`, the last that was shown: nothing stands still or goes back. */
export function ringsReady(whose: object, key: string, f: number, within: number, ahead: number, after: number): RingsReady | null {
  if (made === null || made.whose !== whose || made.key !== key || f - made.f > within || made.f - f > ahead || made.f <= after) return null;
  const { rings, at } = made;
  return (id) => {
>>>>>>> origin/main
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
<<<<<<< HEAD
  return Object.assign(lays, { band: rings.band });
}
/** The moment they are of that were taken last. */
export const ringsMoment = (): number => taken?.f ?? -1;
=======
}
/** The moment they are of. */
export const ringsMoment = (): number => made?.f ?? -1;
>>>>>>> origin/main
/** Ends the helper (the checks). */
export function endRings(): void {
  stop();
  failed = 0;
  fetching = false;
}
