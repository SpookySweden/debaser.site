/**
 * THE TRUE MAP (2 January 2027): the map's own galaxies, holes and unseen matter, each where gravity alone has brought it, and not where the map's one-step law and its dice put it. Off: every picture is as it was, to the cell. An address
 * with `?truemap=1` turns it on for that tab, for OMEGA alone; and then only for a cycle whose table is here as the cycle is made (`putTable`): without one it has today's places, all of it.
 *
 * A table is made once a cycle, the same for everybody (`Temp/TRUE-WEB/make.cjs`): the map's own sheet of matter, GW by GH pieces of it, and how far each has gone at eight moments, and how high it lies half way. What began between four pieces goes between them: that is
 * all that is made up here. So nobody's place is dealt, and a knot's crowd is whoever fell there.
 *
 * WHEN a galaxy lights, how long it burns and what kind it is do not change (`rails.ts` still reads them from the ripples). Whose it is and when it is taken follow from where it stands.
 *
 * PORTABLE: pure, seeded, no clock. Nothing is read from the rails here (they read this).
 */
export const TRUE_MAP = {
  on: false as boolean,
  /** Whether the universe of this moment has its table (the page's own, for what the card WHAT IS REAL may claim). */
  here: false as boolean,
  /**
   * TAMED: how a hole's taking goes by how near a thing ends (as `GENTLE.nears`, which was tuned to dealt places). In the true places far more stands close about the holes: by the same number they would have taken
   * some 31 in 100 galaxies by 30:00, against 3 to 5 on today's map. Set (on universes 640, 648, 656 and 664) so that it stays as today until somebody decides otherwise.
   */
  nears: 0.2,
  /** The heights (`lift.ts`) from the table too, as they are half way through the hour: about a third of those the map has by its own law. Off (for a comparison): the map's own. */
  heights: true as boolean,
};
/** The universes that have a table on the site, kept for looking. */
export const KEPT: readonly number[] = [674, 678, 679];
/** Which of them the address asks for: `?truemap=1`, one of them, another every hour and the same for everybody; `?truemap=674`, that one. Null: none, and the page is as ever. */
export function trueMapAsked(search: string, real: number): number | null {
  // (THE WHOLE, `whole-words.ts`, is there for the same few universes, and the map is a sheet of it: so its address asks for the true map too.)
  const said = new URLSearchParams(search);
  const asked = said.get('truemap') ?? (said.get('whole') === '1' ? '1' : null);
  return asked === '1' ? KEPT[Math.floor(real / 3_600_000) % KEPT.length] : (KEPT.find((n) => String(n) === asked) ?? null);
}

/** One cycle's table: the eight growths (`web-cloth.ts`'s, twice the map's own `movesAt`), for each the sheet, two whole numbers a piece (x, y), UNIT to a map's width, and each piece's height at 27:00. */
export type TrueTable = { readonly n: number; readonly cols: number; readonly rows: number; readonly grow: Float32Array; readonly sheet: Int16Array; readonly high: Int16Array };
const UNIT = 65536;
const MOMENTS = 8;
/** In the file the numbers are this many times coarser (a seventeenth of a cell of the map): it packs to half. */
const COARSE = 8;
/** The place among the moments of 27:00, where `high` is read. */
const HALF_WAY = 27;
/** The table's growth against the map's own (`GROW` in the web in depth). */
const GROW = 2;
const TABLES = new Map<number, TrueTable>();

/** A table's file, or null if it is none (the same bytes `pack` in `make.cjs` writes). */
export function readTable(file: ArrayBuffer): TrueTable | null {
  if (file.byteLength < 64) return null;
  const head = new DataView(file);
  if (head.getUint32(0) !== 0x544d4150 || head.getUint32(4, true) !== 2 || head.getUint16(16, true) !== MOMENTS) return null;
  const [cols, rows] = [head.getUint16(12, true), head.getUint16(14, true)];
  const pieces = cols * rows;
  const size = pieces * 2;
  const all = size * MOMENTS + pieces;
  if (pieces === 0 || file.byteLength !== 64 + all * 2) return null;
  const bytes = new Uint8Array(file, 64);
  const at = (o: number): number => {
    const z = bytes[o] | (bytes[o + all] << 8);
    return (z >>> 1) ^ -(z & 1);
  };
  const sheet = new Int16Array(size * MOMENTS);
  let o = 0;
  // (Each moment is what it differs from the one before.)
  for (let c = 0; c < 2; c += 1) for (let k = 0; k < MOMENTS; k += 1) for (let i = k * size + c; i < (k + 1) * size; i += 2, o += 1) sheet[i] = at(o) * COARSE + (k === 0 ? 0 : sheet[i - size]);
  const high = Int16Array.from({ length: pieces }, (_, i) => at(o + i) * COARSE);
  return { n: head.getUint32(8, true), cols, rows, grow: Float32Array.from({ length: MOMENTS }, (_, k) => head.getFloat32(20 + k * 4, true)), sheet, high };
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
  const size = cols * rows * 2;
  const out = new Int16Array(n * 2 * MOMENTS);
  for (let i = 0; i < n; i += 1) {
    const u = (qx[i] / width) * cols - 0.5;
    const v = (qy[i] / width) * cols - 0.5;
    const [x, y] = [Math.floor(u), Math.floor(v)];
    const [fx, fy] = [u - x, v - y];
    const [xa, xb] = [(x + cols) % cols, (x + 1 + cols) % cols];
    const [ya, yb] = [((y + rows) % rows) * cols, ((y + 1 + rows) % rows) * cols];
    const [a, b, c, d] = [(ya + xa) * 2, (ya + xb) * 2, (yb + xa) * 2, (yb + xb) * 2];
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

/** The piece a starting place lies in. */
const pieceOf = ({ cols, rows }: TrueTable, x: number, y: number, width: number): number => Math.min(rows - 1, Math.floor((y / width) * cols)) * cols + Math.min(cols - 1, Math.floor((x / width) * cols));
/** How high each of many starting places has come to lie over the sheet's middle half way through the hour, in map widths. */
export const heightsOf = (table: TrueTable, qx: ArrayLike<number>, qy: ArrayLike<number>, width: number): Float32Array => Float32Array.from({ length: qx.length }, (_, i) => table.high[pieceOf(table, qx[i], qy[i], width)] / UNIT);

/** How thick the sheet's matter lies about each of many starting places half way through the hour, where it has come to (1: as if all were even), in squares of a 128th of the map, softened. */
export function thickOf(table: TrueTable, qx: ArrayLike<number>, qy: ArrayLike<number>, width: number, moves: (share: number) => number): Float32Array {
  const { cols, rows, sheet } = table;
  const [gw, gh] = [cols / 2, rows / 2];
  const moment = momentOf(table, moves(HALF_WAY / 60));
  const square = (x: number, y: number): number => ((Math.floor(y * gw) % gh) + gh) % gh * gw + ((Math.floor(x * gw) % gw) + gw) % gw;
  let laid = new Float32Array(gw * gh);
  for (let i = 0; i < cols * rows; i += 1) laid[square(((i % cols) + 0.5) / cols + goneAt(sheet, cols * rows, i * 2, moment), (Math.floor(i / cols) + 0.5) / cols + goneAt(sheet, cols * rows, i * 2 + 1, moment))] += 1 / 4;
  for (const [step, many] of [[1, gw], [gw, gh]]) laid = laid.map((v, i) => {
    const c = Math.floor(i / step) % many;
    return (laid[c === many - 1 ? i - (many - 1) * step : i + step] + 2 * v + laid[c === 0 ? i + (many - 1) * step : i - step]) / 4;
  });
  const ways = waysOf(table, qx, qy, width);
  return Float32Array.from({ length: qx.length }, (_, i) => laid[square(qx[i] / width + goneAt(ways, qx.length, i * 2, moment), qy[i] / width + goneAt(ways, qx.length, i * 2 + 1, moment))]);
}
