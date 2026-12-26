/**
 * THE WINDOWS' ROWS, made by a helper thread. The rows of the finer levels (`skin.ts`) cost some tenth of a millisecond each, up to eighty a picture while one rolls in, and all in bursts: for
 * the world one follows the second of the near clouds' threads makes them (`rings.ts` `askRows`, `rows-hand.ts`), and the page only lays them in its own windows, a picture later than it asked.
 * No thread, or the picture hangs still by wish: the page makes them itself as ever (`tend`).
 */
import type { RowsMade } from './rows-hand';
import { ROW_BYTES } from './rows-hand';
import { askRows } from './rings';
import { type Skin, type SunLine, WINDOW, newLevel, tend } from './skin';

/** The switch (the checks: off, the page makes them itself), and how many rows the thread makes at an asking: as many as it can in a picture; among the clouds a few, two milliseconds' worth: a ring asked for at a sudden roll must never wait behind them (it came a picture late, and that picture was torn). */
export const ROWS = { threaded: true, far: 112, near: 14 };
/** Whose windows it keeps; whether it was asked and hasn't answered; what came and isn't laid yet; the buffer that goes back and forth. */
let serves: Skin | null = null, asked = false, came: RowsMade | null = null, room: ArrayBuffer | null = null;
/** (Null: the thread is gone, or knows no such world.) */
function take(made: RowsMade | null): void {
  asked = false;
  if (made === null || made.room === null) { if (serves !== null) serves.levels.length = 1; serves = null; came = null; room = null; } else came = made;
}
/** The windows brought round the place under the camera (`tend`). `among`: the near clouds want the threads too. Says how many rows were laid or made. */
export function tendRows(skin: Skin, x: number, y: number, want: number, rows: number, sun: SunLine, still: boolean, among: boolean): number {
  if (serves === skin ? still || !ROWS.threaded : !ROWS.threaded || still || rows < 32 || asked || (skin.levels.length > 1 && want > 0)) {
    // (Its rows would be laid over the page's own: so it is taken over whole, from where no window is wanted, and given back whole.)
    if (serves === skin) { serves = null; came = null; skin.levels.length = 1; }
    return tend(skin, x, y, want, rows, sun);
  }
  let laid = 0;
  if (serves === skin && came !== null) { laid = lay(skin, came); room = came.room; came = null; }
  if (!asked) {
    const begins = serves !== skin, { x: sx, y: sy, falls, far, key } = sun;
    if (askRows(skin, { x, y, want, rows: among ? ROWS.near : ROWS.far, sun: { x: sx, y: sy, falls, far, key }, room }, begins, take)) {
      asked = true; room = null;
      if (begins) { serves = skin; came = null; skin.levels.length = 1; }
    } else if (begins) return tend(skin, x, y, want, rows, sun);
  }
  return laid;
}
/** Nobody looks at this world any more: its windows are let go. */
export function leaveRows(skin: Skin): void { if (serves === skin) { serves = null; came = null; skin.levels.length = 1; } }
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
