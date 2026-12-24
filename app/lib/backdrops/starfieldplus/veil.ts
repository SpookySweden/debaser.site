/**
 * UNDER A STORM'S THICK CLOUD (`inside.ts`): the squares of the picture, `SIDE` cells wide, through which so little of a gas giant's disc is left that a row of it says all.
 * The storm says which they were in the picture before; the disc then draws the first row of each and leaves the rest, and `fill` copies that row down.
 * A file of its own, needing none: `closeup.ts` and `ground.ts` read it, `inside.ts` writes it.
 */
export const SIDE = 8;
export type Veil = { cols: number; mask: Uint8Array };
/** The mask, whose it is, the size of the picture it is for, the sky's clock as it was made. */
export const VEIL = { is: { cols: 0, mask: new Uint8Array(0) } as Veil, of: null as object | null, w: 0, h: 0, at: NaN, any: false };

/** The mask of the picture just before, if that was this sky's. */
export const veilOf = (of: object, w: number, h: number, clock: number): Veil | null => (VEIL.any && VEIL.of === of && VEIL.w === w && VEIL.h === h && Math.abs(clock - VEIL.at) < 0.1 ? VEIL.is : null);

/** Whether the cell is under it. (Past the last whole square, where the picture is no multiple of `SIDE` wide, none is.) */
export const under = (veil: Veil, x: number, y: number): boolean => (x >> 3) < veil.cols && veil.mask[(y >> 3) * veil.cols + (x >> 3)] === 1;

/** The first row of each square copied down over the rest of it. */
export function fill(veil: Veil, pixels: Uint32Array, w: number): void {
  const { mask, cols } = veil;
  for (let b = 0; b < mask.length; b += 1) {
    if (mask[b] !== 1) continue;
    const from = ((b / cols) | 0) * SIDE * w + (b % cols) * SIDE;
    for (let y = 1; y < SIDE; y += 1) for (let x = 0, o = from + y * w; x < SIDE; x += 1, o += 1) pixels[o] = pixels[from + x];
  }
}
