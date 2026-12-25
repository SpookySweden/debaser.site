/**
 * THE WINDOWS' HELPER THREAD, the page's side. The rows of the finer levels (`skin.ts`) cost some tenth of a millisecond each, up to eighty a picture while one rolls in, all in bursts: for the
 * world one follows they are made in a thread (`rows-hand.ts`), and the page only lays them in its own windows: a picture later than it asked, and never half a window's hop. Where there is no
 * thread, or the picture hangs still by wish, the page makes them itself as ever (`tend`).
 */
import type { RowsAsked, RowsMade, RowsWorld } from './rows-hand';
import { ROW_BYTES } from './rows-hand';
import { type Skin, type SunLine, WINDOW, newLevel, tend } from './skin';
import { streets } from './streets';

/** Where the thread is started from (`rows-boot.ts` fills it in; a tool puts its own there). */
export const rowsThread: { start: (() => Worker) | null } = { start: null };
/** How many rows the thread makes at one asking: as many as it can in a picture. */
const AT_ONCE = 96;
const IDLE_MS = 60_000;
let worker: Worker | null = null, fetching = false, failed = 0, idle: ReturnType<typeof setTimeout> | null = null;
/** Whose windows it keeps, and which number that world has; whether it was asked and hasn't answered; what came and isn't laid yet; the buffer that goes back and forth. */
let serves: Skin | null = null, world = 0, asked = false, came: RowsMade | null = null, room: ArrayBuffer | null = null;

function stop(): void {
  if (worker !== null) { worker.onmessage = null; worker.onerror = (e: ErrorEvent) => e.preventDefault?.(); worker.terminate(); }
  worker = null; serves = null; asked = false; came = null; room = null;
  if (idle !== null) clearTimeout(idle);
  idle = null;
}
/** Ends it (the checks). */
export const endRows = (): void => { stop(); failed = 0; };
/** (Not asked for a minute, it goes; the windows stay, and are made anew when it is wanted again.) */
let last = 0;
function rest(): void {
  idle = setTimeout(() => (performance.now() - last > IDLE_MS ? stop() : rest()), IDLE_MS);
  (idle as { unref?: () => void }).unref?.();
}
function lost(): void { failed += 1; stop(); }

/** Tells the thread of the world one comes to, before anything is asked of it. */
export function wakeRows(skin: Skin): void {
  if (serves === skin || failed >= 2) return;
  if (rowsThread.start === null) {
    if (typeof Worker === 'undefined' || fetching) return;
    fetching = true;
    void import('./rows-boot').catch(() => void (failed = 2));
    return;
  }
  try {
    if (worker === null) {
      worker = rowsThread.start();
      worker.onmessage = (e: MessageEvent<RowsMade>) => { asked = false; if (e.data.world !== world) return; if (e.data.room === null) return lost(); came = e.data; };
      worker.onerror = (e: ErrorEvent) => { e.preventDefault?.(); lost(); };
      rest();
    }
    world += 1; serves = skin; came = null; last = performance.now();
    // (What the page made of it itself is of another window: the thread begins with none.)
    skin.levels.length = 1;
    worker.postMessage({ world, air: skin.air, curls: skin.curls, whole: skin.levels[0].cells, streets: streets() } satisfies RowsWorld);
  } catch { lost(); }
}
/** The windows brought round the place under the camera (`tend`): by the thread, if it keeps this world's. Says how many rows were laid or made. */
export function tendRows(skin: Skin, x: number, y: number, want: number, rows: number, sun: SunLine, still: boolean): number {
  if (serves !== skin || worker === null) return tend(skin, x, y, want, rows, sun);
  if (still) { stop(); skin.levels.length = 1; return tend(skin, x, y, want, rows, sun); }
  let laid = 0;
  if (came !== null) { laid = lay(skin, came); room = came.room; came = null; }
  if (!asked && want > 0) {
    asked = true; last = performance.now();
    const said: RowsAsked = { world, x, y, want, rows: AT_ONCE, sun: { x: sun.x, y: sun.y, falls: sun.falls, far: sun.far, key: sun.key }, room };
    try { worker.postMessage(said, room === null ? [] : [room]); } catch { lost(); }
    room = null;
  }
  return laid;
}
function lay(skin: Skin, made: RowsMade): number {
  const from = new Uint8Array(made.room as ArrayBuffer);
  let at = 0;
  for (const { l, x, y, done, stands, rows } of made.levels) {
    const level = (skin.levels[l] ??= newLevel(l));
    level.x = x; level.y = y; level.done = done;
    if (stands !== null) level.stands.set(stands);
    for (const r of rows) {
      const q = r * WINDOW;
      level.cells.set(from.subarray(at, at + WINDOW * 4), q * 4); level.tops.set(from.subarray(at + WINDOW * 4, at + WINDOW * 5), q); level.high.set(from.subarray(at + WINDOW * 5, at + WINDOW * 6), q); level.lit.set(from.subarray(at + WINDOW * 6, at + ROW_BYTES), q);
      level.fresh[r] = 1; at += ROW_BYTES;
    }
  }
  return at / ROW_BYTES;
}
