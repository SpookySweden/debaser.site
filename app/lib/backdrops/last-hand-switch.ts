/**
 * LAST HAND's switch, and all of it that is there while it is off (`./last-hand.ts` holds the rest and is not fetched until
 * it is on). On: the background's finished picture goes over the graphics card on its way to the canvas, and no cell of it
 * changes. Until the file has come, and wherever the card can't or won't, the answer is false and the picture is put on the
 * canvas as it always was.
 */
export const LAST_HAND = { on: false as boolean };

let show: typeof import('./last-hand').show | null = null;
let asked = false;

/** True when the card has laid the picture on the canvas; false: put it there the old way. */
export function byCard(context: OffscreenCanvasRenderingContext2D, image: ImageData): boolean {
  if (!LAST_HAND.on) return false;
  if (!asked) {
    asked = true;
    import('./last-hand').then(
      (its) => {
        show = its.show;
      },
      () => undefined, // (a file that fails to load: the old way, for as long as this thread lives)
    );
  }
  return show !== null && show(context, image);
}
