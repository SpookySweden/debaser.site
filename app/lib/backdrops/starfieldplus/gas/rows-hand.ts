/**
 * What the helper thread of the windows does (`rows.worker.ts`): it has the world's air for itself and keeps its windows (`skin.ts` `tend`) round the place it is told, some rows a picture; what
 * was made or lit anew is said back, and the page lays it in its own. By itself, as `hand.ts` is: a file the worker loads must never lead to the one that starts it (`rows.ts` does, by `rows-boot.ts`).
 */
import type { Curls } from './curls';
import type { GasAir } from './grow';
import { type Skin, type SunLine, WINDOW, makeSkin, tend } from './skin';
import { type Streets, putStreets } from './streets';

/** A world, told once. */
export type RowsWorld = { readonly world: number; readonly air: GasAir; readonly curls: Curls; readonly whole: Uint8Array; readonly streets: Streets };
/** The place under the camera (the map's squares), how fine, how many rows at most, the sun's line; `room`: a buffer to say it in, if there is one. */
export type RowsAsked = { readonly world: number; readonly x: number; readonly y: number; readonly want: number; readonly rows: number; readonly sun: SunLine; readonly room: ArrayBuffer | null };
/** One level: its corner, whether it is whole, what stands where, and which of its rows are said anew, one behind the other in the room. */
export type RowsLevel = { readonly l: number; readonly x: number; readonly y: number; readonly done: boolean; readonly stands: Uint8Array | null; readonly rows: Int16Array };
/** (`room` null: it knows no such world.) */
export type RowsMade = { readonly world: number; readonly levels: readonly RowsLevel[]; readonly room: ArrayBuffer | null; readonly ms: number };

/** A row in the room: its squares' four numbers, their tones, their heights, their light. */
export const ROW_BYTES = WINDOW * 7;
export function rowsHand(say: (made: RowsMade) => void): (said: RowsWorld | RowsAsked) => void {
  let skin: Skin | null = null, known = -1;
  return (said) => {
    if ('air' in said) { putStreets(said.streets); skin = makeSkin(said.air, said.curls, said.whole); known = said.world; return; }
    if (skin === null || known !== said.world) return say({ world: said.world, levels: [], room: null, ms: 0 });
    const from = performance.now();
    tend(skin, said.x, said.y, said.want, said.rows, { ...said.sun });
    const levels: RowsLevel[] = [];
    let many = 0;
    for (const [l, level] of skin.levels.entries()) {
      if (l === 0 || level === undefined) continue;
      const rows: number[] = [];
      for (let r = 0; r < WINDOW; r += 1) if (level.fresh[r] !== 0) { rows.push(r); level.fresh[r] = 0; }
      many += rows.length;
      levels.push({ l, x: level.x, y: level.y, done: level.done, stands: rows.length > 0 ? level.stands : null, rows: Int16Array.from(rows) });
    }
    const room = said.room !== null && said.room.byteLength >= many * ROW_BYTES ? said.room : new ArrayBuffer(Math.max(64, many) * ROW_BYTES), into = new Uint8Array(room);
    let at = 0;
    for (const { l, rows } of levels) {
      const { cells, tops, high, lit } = skin.levels[l];
      for (const r of rows) {
        const q = r * WINDOW;
        into.set(cells.subarray(q * 4, (q + WINDOW) * 4), at); into.set(tops.subarray(q, q + WINDOW), at + WINDOW * 4); into.set(high.subarray(q, q + WINDOW), at + WINDOW * 5); into.set(lit.subarray(q, q + WINDOW), at + WINDOW * 6);
        at += ROW_BYTES;
      }
    }
    say({ world: known, levels, room, ms: performance.now() - from });
  };
}
