import { D } from './block-fields';
import { H, W } from './rails';

/**
 * CYCLICAL OMEGA's block (`block.ts`), things in order for the room (`block-room.ts`): sorted into boxes, `y` by `z`
 * of them and `x` across, and in each box by luck, the ones that show longest as the light falls first. So a picture looks into the boxes it can see, and in
 * each only as far as its light goes. Done on the helper thread, once an answer.
 */
/** (`x`: turned round, one looks along the universe's width, and a box of all of it would be looked into for little.) */
export const BINS = { x: 4, y: 32, z: 32 };
/** Where each box's things begin, one more at the end; and each thing's luck, 0 to 255. */
export type Order = { from: Int32Array; luck: Uint8Array };

/** The order for things at (x, y, z), z from -D/2 to D/2: which thing is where in it, and the order itself. */
export function orderOf(count: number, x: Float32Array, y: Float32Array, z: Float32Array, luckAt: (i: number) => number): { which: Int32Array; order: Order } {
  const boxes = BINS.x * BINS.y * BINS.z;
  const start = new Int32Array(boxes * 256 + 1);
  const key = new Int32Array(count);
  for (let i = 0; i < count; i += 1) {
    const bx = Math.min(BINS.x - 1, Math.max(0, Math.floor((x[i] / W) * BINS.x)));
    const by = Math.min(BINS.y - 1, Math.max(0, Math.floor((y[i] / H) * BINS.y)));
    const bz = Math.min(BINS.z - 1, Math.max(0, Math.floor((z[i] / D + 0.5) * BINS.z)));
    key[i] = ((bz * BINS.y + by) * BINS.x + bx) * 256 + luckAt(i);
    start[key[i] + 1] += 1;
  }
  for (let k = 0; k < boxes * 256; k += 1) start[k + 1] += start[k];
  const from = Int32Array.from({ length: boxes + 1 }, (_, box) => start[box * 256]);
  const which = new Int32Array(count);
  const luck = new Uint8Array(count);
  for (let i = 0; i < count; i += 1) {
    const at = start[key[i]]++;
    which[at] = i;
    luck[at] = key[i] & 255;
  }
  return { which, order: { from, luck } };
}

/**
 * All the turning room asks of a thing, side by side (`PACK` numbers each): where it is, how far it goes till the next answer, how far from a cut it is still at
 * full light and shows at all, and its luck. A box is looked into in one go so, and not in nine lists at once.
 */
export const PACK = 9;
export function packed(count: number, x: ArrayLike<number>, y: ArrayLike<number>, z: ArrayLike<number>, moves: { x: ArrayLike<number>; y: ArrayLike<number>; z: ArrayLike<number> } | null, full: (i: number) => number, reach: (i: number) => number, luck: Uint8Array): Float32Array {
  const out = new Float32Array(count * PACK);
  for (let i = 0, at = 0; i < count; i += 1, at += PACK) {
    out[at] = x[i];
    out[at + 1] = y[i];
    out[at + 2] = z[i];
    if (moves !== null) {
      out[at + 3] = moves.x[i];
      out[at + 4] = moves.y[i];
      out[at + 5] = moves.z[i];
    }
    out[at + 6] = full(i);
    out[at + 7] = reach(i);
    out[at + 8] = luck[i];
  }
  return out;
}

/** A list put in that order. */
export function inOrder<T extends Float32Array | Uint8Array | Int32Array>(list: T, which: Int32Array): T {
  const out = new (list.constructor as new (length: number) => T)(which.length);
  for (let i = 0; i < which.length; i += 1) out[i] = list[which[i]];
  return out;
}
