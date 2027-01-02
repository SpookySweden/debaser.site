/**
 * THE WHOLE ROAD, the door between OMEGA's picture and the card's (`whole-card.ts`). OMEGA's canvas stays the plain one it is; the card draws on a hidden one of its own in the same thread, and the thread lays that on the visible one
 * (`backdrop.worker.ts`), as `last-hand.ts` does. This file is all of it that is there until the road is asked for, and it asks for nothing by itself.
 */
type Shown = { /** What the card has just drawn, for the thread to lay down; `as it was`: nothing new this time, leave what is there. */ picture: OffscreenCanvas | 'as it was' | null };
export const HAND: Shown = { picture: null };

/** True: the picture is on the canvas (or stays there), and nothing else is to be put over it. */
export function laidByHand(context: OffscreenCanvasRenderingContext2D): boolean {
  const { picture } = HAND;
  if (picture === null) return false;
  HAND.picture = null;
  if (picture === 'as it was') return true;
  context.globalCompositeOperation = 'copy';
  context.imageSmoothingEnabled = false;
  context.drawImage(picture, 0, 0);
  context.globalCompositeOperation = 'source-over';
  return true;
}
