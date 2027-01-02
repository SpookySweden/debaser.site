/**
 * THE WHOLE ROAD, the door between OMEGA's picture and the card's (`whole-card.ts`). OMEGA's canvas stays the plain one it is. The card's finished picture is read back from it, and laid on that canvas as plain cells, as every other picture of the sky
 * is (`putImageData`): laid there through a canvas of the card's own it came out black (2 January 2027, on a real card and in software, ten ways of doing it: `Temp/WHOLE-UNIVERSE/laid.cjs`; `lands.cjs` proves that it lands).
 * This file is all of it that is there until the road is asked for, and it asks for nothing by itself.
 */
type Hand = { /** This step's picture is the card's: what stands stays, and the new one is laid the moment it is there. */ mine: boolean; /** Where the card's pictures go: nowhere, once somebody else draws. */ onto: OffscreenCanvasRenderingContext2D | null; /** How many have been laid: a ride on a real machine reads how fast they come. */ laid: number; /** How much of the last one is burnt out to white (a share). */ glare: number; /** How long after the one before it each of the last ones came, in ms (`GAPS` of them, round and round). */ gaps: Float32Array; last: number };
const GAPS = 180;
export const HAND: Hand = { mine: false, onto: null, laid: 0, glare: 0, gaps: new Float32Array(GAPS), last: 0 };

/** True: the picture is the card's, and nothing else is to be put over it. */
export function laidByHand(context: OffscreenCanvasRenderingContext2D): boolean {
  const { mine } = HAND;
  Object.assign(HAND, { mine: false, onto: mine ? context : null });
  return mine;
}
/** The card's picture is there, a word a cell. */
export function landed(cells: Uint32Array<ArrayBuffer>, w: number, h: number): void {
  const { onto } = HAND;
  // (The window may have been made another size meanwhile.)
  if (onto === null || onto.canvas.width !== w || onto.canvas.height !== h) return;
  onto.putImageData(new ImageData(new Uint8ClampedArray(cells.buffer, cells.byteOffset, cells.byteLength), w, h), 0, 0);
  const now = performance.now();
  HAND.gaps[HAND.laid % GAPS] = now - HAND.last;
  HAND.last = now;
  HAND.laid += 1;
  let white = 0;
  // (Every seventh is enough, and seven goes into no window's width the whole way down.)
  for (let i = 0; i < cells.length; i += 7) white += ((cells[i] >>> 16) & 255) > 200 && (cells[i] & 255) > 200 ? 1 : 0;
  HAND.glare = (white * 7) / cells.length;
}
