/**
 * THE APPROACH, the woven cloth as files. The cloth is woven beforehand (Temp/WEB-LIVE/pack.py) and comes in tiles of 64 x 64
 * pieces at six finenesses: every dot, every 2nd, ... every 32nd. Places are whole sixteenths of a gap from the tile's middle.
 * This file reads them; `cloth-sight.ts` says which are wanted, `cloth-card.ts` and `cloth-kernel.ts` lay them.
 */

/** Pieces along a tile's side, and dots: one more. */
export const SIDE = 64;
export const DOTS = SIDE + 1;
/** What lies beside the picture is left out by patches of so many pieces a side: `PATCHES` x `PATCHES` a tile. */
export const PATCH = 16;
export const PATCHES = SIDE / PATCH;
/** The finenesses: every 2^s-th dot. From `COARSE` on they all come at once, in start.bin, and stay. */
export const FINENESSES = 6;
export const COARSE = 3;
/** Numbers a dot: x y z, root of the heat, vx vy vz, `over` (0), and the same in the coarser cloth it glides from. */
export const NUMBERS = 16;

export type ClothLevel = {
  /** 1 is the widest cloth; each next one four times finer. */
  k: number;
  rows: number;
  cols: number;
  /** Between two dots at the beginning, in map widths. */
  gap: number;
  /** What one map width is in this level's own unit. */
  unit: number;
  /** Blocks of 64 x 64 pieces, down and across. */
  blocks: [number, number];
  /** Half the width and height of the finer cloth that lies in this one's middle (map widths). */
  hole?: [number, number];
  /** Tiles of galaxies: row, column, how many, how far they reach, the middle. */
  stars?: [number, number, number, number, number, number, number][];
};

export type ClothWay = {
  /** Rows a second of the film. */
  rows: number;
  /** Half the width of the rope, in map widths. */
  R: number;
  et: [number, number, number];
  en: [number, number, number];
  lean: number;
  lens: number;
  /** middle of the rope x y z, the way it runs x y z, how far off the eye stands, look, round, how far off the goal lies, ink. */
  way: number[][];
};

export type ClothIndex = ClothWay & {
  version: number;
  block: number;
  /** One step of the packed speeds, and of the packed root of the heat. */
  vs: number;
  hs: number;
  levels: ClothLevel[];
  /** What start.bin holds: level, fineness, row, column, where it begins, how long it is. */
  start: [number, number, number, number, number, number][];
};

export type Tile = {
  /** Its middle (map widths), and one step of its places. */
  mid: [number, number, number];
  step: number;
  /** `DOTS` x `DOTS` dots, `NUMBERS` each; past the cloth's rim the last dot stands again, so nothing lies there. */
  numbers: Int16Array;
  /** A ball round each patch, its dots' places in the coarser cloth too: middle (from the tile's) and reach, in steps. */
  balls: Float32Array;
};

export type StarTile = {
  mid: [number, number, number];
  step: number;
  count: number;
  /** Ten a galaxy, the brightest first: place, place in the coarser cloth, and (unsigned) root of its luck, what it has left, its number, whether it lies under the finer cloth. */
  numbers: Int16Array;
};

export const tileName = (k: number, s: number, i: number, j: number): string => `${k}-${s}-${i}-${j}`;
export const starName = (k: number, i: number, j: number): string => `${k}-stars-${i}-${j}`;

/** Raw deflate, by the browser's own unpacker (Node has the same one). */
export async function inflate(packed: Uint8Array<ArrayBuffer>): Promise<Uint8Array> {
  const stream = new Blob([packed]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

const TILE_HEAD = 24;
/** Where each packed channel goes: x y z, heat, vx vy vz, then the same of the coarser cloth. */
const PLACE = [0, 1, 2, 3, 4, 5, 6, 8, 9, 10, 11, 12, 13, 14];

/** One tile from its bytes. */
export async function readTile(bytes: Uint8Array<ArrayBuffer>): Promise<Tile> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const rows = view.getInt16(0, true);
  const cols = view.getInt16(2, true);
  const channels = view.getInt16(4, true);
  if (rows < 1 || rows > DOTS || cols < 1 || cols > DOTS || (channels !== 7 && channels !== 14)) throw new Error('not a tile of the cloth');
  const mid: [number, number, number] = [view.getFloat32(8, true), view.getFloat32(12, true), view.getFloat32(16, true)];
  const step = view.getFloat32(20, true);
  const raw = await inflate(bytes.subarray(TILE_HEAD));
  const many = rows * cols;
  if (raw.length !== many * 2 * channels) throw new Error('a tile of the cloth is cut short');
  const numbers = new Int16Array(DOTS * DOTS * NUMBERS);
  const above = new Int32Array(cols);
  for (let c = 0; c < channels; c += 1) {
    const low = c * many * 2;
    const high = low + many;
    const to = PLACE[c];
    above.fill(0);
    for (let y = 0, at = 0; y < rows; y += 1) {
      let along = 0;
      for (let x = 0; x < cols; x += 1, at += 1) {
        const z = raw[low + at] | (raw[high + at] << 8);
        along += (z >>> 1) ^ -(z & 1);
        above[x] += along;
        numbers[(y * DOTS + x) * NUMBERS + to] = above[x];
      }
    }
  }
  if (channels === 7) for (let y = 0; y < rows; y += 1) for (let x = 0; x < cols; x += 1) { const at = (y * DOTS + x) * NUMBERS; numbers.copyWithin(at + 8, at, at + 7); }
  for (let y = 0; y < rows; y += 1) for (let x = cols; x < DOTS; x += 1) numbers.copyWithin((y * DOTS + x) * NUMBERS, (y * DOTS + cols - 1) * NUMBERS, (y * DOTS + cols) * NUMBERS);
  for (let y = rows; y < DOTS; y += 1) numbers.copyWithin(y * DOTS * NUMBERS, (rows - 1) * DOTS * NUMBERS, rows * DOTS * NUMBERS);
  return { mid, step, numbers, balls: ballsOf(numbers) };
}

function ballsOf(numbers: Int16Array): Float32Array {
  const out = new Float32Array(PATCHES * PATCHES * 4);
  for (let p = 0; p < PATCHES * PATCHES; p += 1) {
    const y0 = Math.floor(p / PATCHES) * PATCH;
    const x0 = (p % PATCHES) * PATCH;
    let far = 0;
    for (let c = 0; c < 3; c += 1) {
      let low = 32767;
      let high = -32768;
      for (let y = y0; y <= y0 + PATCH; y += 1) for (let at = (y * DOTS + x0) * NUMBERS + c, end = at + PATCH * NUMBERS; at <= end; at += NUMBERS) {
        const a = numbers[at];
        const b = numbers[at + 8];
        if (a < low) low = a;
        if (a > high) high = a;
        if (b < low) low = b;
        if (b > high) high = b;
      }
      out[p * 4 + c] = (low + high) / 2;
      far += ((high - low) / 2) ** 2;
    }
    out[p * 4 + 3] = Math.sqrt(far);
  }
  return out;
}

/** One tile of galaxies from its bytes. */
export async function readStars(bytes: Uint8Array<ArrayBuffer>): Promise<StarTile> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const count = view.getInt32(0, true);
  const mid: [number, number, number] = [view.getFloat32(8, true), view.getFloat32(12, true), view.getFloat32(16, true)];
  const step = view.getFloat32(20, true);
  const raw = await inflate(bytes.subarray(TILE_HEAD));
  if (count < 0 || raw.length !== count * 20) throw new Error('a tile of galaxies is cut short');
  const numbers = new Int16Array(count * 10);
  for (let c = 0; c < 10; c += 1) for (let n = 0, low = c * count * 2, high = low + count; n < count; n += 1) numbers[n * 10 + c] = raw[low + n] | (raw[high + n] << 8);
  return { mid, step, count, numbers };
}

/** A file read as it comes; `tell` hears after each bit how much of `whole` bytes is here, from 0 to 1, as soon as that number is known. */
export async function readAsItComes(answer: Response, whole: Promise<number>, tell: (part: number) => void): Promise<Uint8Array<ArrayBuffer>> {
  if (!answer.body) return new Uint8Array(await answer.arrayBuffer());
  let all = 0;
  void whole.then((n) => { all = n; }, () => undefined);
  const bits: Uint8Array[] = [];
  let here = 0;
  const from = answer.body.getReader();
  for (;;) {
    const { done, value } = await from.read();
    if (done) break;
    bits.push(value);
    here += value.length;
    if (all > 0) tell(Math.min(1, here / all));
  }
  const out = new Uint8Array(here);
  let at = 0;
  for (const bit of bits) { out.set(bit, at); at += bit.length; }
  return out;
}
