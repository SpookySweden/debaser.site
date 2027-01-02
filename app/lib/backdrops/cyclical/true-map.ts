/**
 * THE TRUE MAP (2 January 2027): the map's own galaxies, holes and unseen matter, each where gravity alone has brought it, and not where the map's one-step law and its dice put it. Off: every picture is as it was, to the cell. An address
 * with `?truemap=1` turns it on for that tab, for OMEGA alone; and then only for a cycle whose table is here as the cycle is made (`putTable`): without one it has today's places, all of it.
 *
 * A table is made once a cycle, the same for everybody (`Temp/TRUE-WEB/make.cjs`): the map's own sheet of matter, GW by GH pieces of it, and how far each has gone at eight moments. What began between four pieces goes between them: that is
 * all that is made up here. So nobody's place is dealt, and a knot's crowd is whoever fell there.
 *
 * WHEN a galaxy lights, how long it burns and what kind it is do not change (`rails.ts` still reads them from the ripples). Whose it is and when it is taken follow from where it stands.
 *
 * PORTABLE: pure, seeded, no clock. Nothing is read from the rails here (they read this).
 */
export const TRUE_MAP = {
  on: false as boolean,
  /**
   * TAMED: how a hole's taking goes by how near a thing ends (as `GENTLE.nears`, which was tuned to dealt places). In the true places far more stands close about the holes: by the same number they would have taken
   * some 31 in 100 galaxies by 30:00, against 3 to 5 on today's map. Set (on universes 640, 648, 656 and 664) so that it stays as today until somebody decides otherwise.
   */
  nears: 0.2,
  /** The heights (`lift.ts`) from the table too, as they are half way through the hour (`HEIGHTS_AT`). Off: the map keeps the heights it has, by its own law: some times steeper than gravity's. */
  heights: false as boolean,
};
export const trueMapAsked = (search: string): boolean => new URLSearchParams(search).get('truemap') === '1';

/** One cycle's table: the eight growths (`web-cloth.ts`'s, twice the map's own `movesAt`), and for each the sheet: three whole numbers a piece (x, y, height), UNIT to a map's width. */
export type TrueTable = { readonly n: number; readonly cols: number; readonly rows: number; readonly grow: Float32Array; readonly sheet: Int16Array };
const UNIT = 65536;
const MOMENTS = 8;
/** The table's growth against the map's own (`GROW` in the web in depth). */
const GROW = 2;
const TABLES = new Map<number, TrueTable>();

/** A table's file, or null if it is none (the same bytes `pack` in `make.cjs` writes). */
export function readTable(file: ArrayBuffer): TrueTable | null {
  if (file.byteLength < 64) return null;
  const head = new DataView(file);
  if (head.getUint32(0) !== 0x544d4150 || head.getUint32(4, true) !== 1 || head.getUint16(16, true) !== MOMENTS) return null;
  const [cols, rows] = [head.getUint16(12, true), head.getUint16(14, true)];
  const size = cols * rows * 3;
  if (size === 0 || file.byteLength !== 64 + size * MOMENTS * 2) return null;
  const bytes = new Uint8Array(file, 64);
  const sheet = new Int16Array(size * MOMENTS);
  for (let c = 0, o = 0; c < 3; c += 1) for (let k = 0; k < MOMENTS; k += 1) for (let i = k * size + c; i < (k + 1) * size; i += 3, o += 1) {
    const z = bytes[o] | (bytes[o + sheet.length] << 8);
    // (Each moment is what it differs from the one before; the whole numbers go round at 16 bits, as they did when it was written.)
    sheet[i] = ((z >>> 1) ^ -(z & 1)) + (k === 0 ? 0 : sheet[i - size]);
  }
  return { n: head.getUint32(8, true), cols, rows, grow: Float32Array.from({ length: MOMENTS }, (_, k) => head.getFloat32(20 + k * 4, true)), sheet };
}

/** Keeps a table for when its cycle is made; the last few only. False: it is no table. */
export function putTable(file: ArrayBuffer): boolean {
  const table = readTable(file);
  if (table === null) return false;
  TABLES.set(table.n, table);
  while (TABLES.size > 4) TABLES.delete(TABLES.keys().next().value as number);
  return true;
}
/** The table cycle `n` of universe `u` goes by, or null: today's places. (Only the one universe everybody has, made the usual way, has any.) */
export const tableOf = (u: number, n: number, spread: number): TrueTable | null => (TRUE_MAP.on && u === 0 && spread === 0.5 ? (TABLES.get(n) ?? null) : null);

/** Where a growth of the map (`movesAt`) lies among the table's moments: 0 at the first, 7 at the last, -1 where nothing has moved yet. */
export function momentOf(table: TrueTable, moves: number): number {
  const { grow } = table;
  const g = moves * GROW;
  if (g <= grow[0]) return g / grow[0] - 1;
  let k = 1;
  while (k < MOMENTS - 1 && g > grow[k]) k += 1;
  return Math.min(MOMENTS - 1, k - 1 + (g - grow[k - 1]) / (grow[k] - grow[k - 1]));
}

/** How far each of many starting places has gone at every moment: x and y in turn, a moment after another. */
export function waysOf(table: TrueTable, qx: ArrayLike<number>, qy: ArrayLike<number>, width: number): Int16Array {
  const { cols, rows, sheet } = table;
  const n = qx.length;
  const size = cols * rows * 3;
  const out = new Int16Array(n * 2 * MOMENTS);
  for (let i = 0; i < n; i += 1) {
    const u = (qx[i] / width) * cols - 0.5;
    const v = (qy[i] / width) * cols - 0.5;
    const [x, y] = [Math.floor(u), Math.floor(v)];
    const [fx, fy] = [u - x, v - y];
    const [xa, xb] = [(x + cols) % cols, (x + 1 + cols) % cols];
    const [ya, yb] = [((y + rows) % rows) * cols, ((y + 1 + rows) % rows) * cols];
    const [a, b, c, d] = [(ya + xa) * 3, (ya + xb) * 3, (yb + xa) * 3, (yb + xb) * 3];
    for (let k = 0, from = 0, o = i * 2; k < MOMENTS; k += 1, from += size, o += n * 2) for (let e = 0; e < 2; e += 1) {
      const p = from + e;
      out[o + e] = Math.round((sheet[p + a] * (1 - fx) + sheet[p + b] * fx) * (1 - fy) + (sheet[p + c] * (1 - fx) + sheet[p + d] * fx) * fy);
    }
  }
  return out;
}

/** How far number `at` of `ways` (x of the `i`th of `n` is `i * 2`, its y one on) has gone at `moment`, in map widths. */
export function goneAt(ways: Int16Array, n: number, at: number, moment: number): number {
  const k = Math.floor(moment);
  const from = k < 0 ? 0 : ways[k * n * 2 + at];
  return (k >= MOMENTS - 1 ? from : from + (ways[(k + 1) * n * 2 + at] - from) * (moment - k)) / UNIT;
}

/** How high each of many starting places has come to lie over the sheet's middle at `moment`, in map widths. */
export function heightsOf(table: TrueTable, qx: ArrayLike<number>, qy: ArrayLike<number>, width: number, moment: number): Float32Array {
  const { cols, rows, sheet } = table;
  const size = cols * rows * 3;
  const k = Math.max(0, Math.min(MOMENTS - 2, Math.floor(moment)));
  const part = Math.min(1, moment - k);
  return Float32Array.from({ length: qx.length }, (_, i) => {
    const p = (Math.min(rows - 1, Math.floor((qy[i] / width) * cols)) * cols + Math.min(cols - 1, Math.floor((qx[i] / width) * cols))) * 3 + 2 + k * size;
    return (sheet[p] + (sheet[p + size] - sheet[p]) * part) / UNIT;
  });
}
