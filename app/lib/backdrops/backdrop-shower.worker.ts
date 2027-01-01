import { makeShower, type Finished } from './in-hand';

/**
 * ONE PICTURE IN HAND (`./in-hand.ts`): the thread that holds the sky's canvas and only shows. The one that works the pictures out (`./backdrop.worker.ts`) hears nothing while it does, so it could not show a finished one in time.
 * Finished pictures come by the port; each is put on the canvas in its slot, and then the page is told what goes with it, and its room goes back to be drawn in again.
 */
export type Shown = Finished & { readonly type: 'picture'; readonly buffer: ArrayBuffer; readonly w: number; readonly h: number; /** What the page is told once it is on the screen (`FromBackdropThread`'s `drawn`). */ readonly told: unknown };
export type ToShower = { type: 'canvas'; canvas: OffscreenCanvas; port: MessagePort } | { type: 'size'; w: number; h: number } | Shown;

let canvas: OffscreenCanvas | null = null;
let context: OffscreenCanvasRenderingContext2D | null = null;
let port: MessagePort | null = null;
let beating = false;

const back = ({ buffer }: Shown): void => port?.postMessage({ type: 'back', buffer }, [buffer]);
const shower = makeShower<Shown>((picture) => {
  // (Of a size the canvas has no more: it is let go.)
  if (context === null || canvas === null || picture.w !== canvas.width || picture.h !== canvas.height) return back(picture);
  context.putImageData(new ImageData(new Uint8ClampedArray(picture.buffer), picture.w, picture.h), 0, 0);
  self.postMessage(picture.told);
  back(picture);
}, back);

/** Beats are counted while pictures come (one that comes just after its beat must be known for that), and half a second after the last. */
let came = 0;
function beats(): void {
  if (beating || (shower.waiting === 0 && Date.now() - came > 500)) return;
  beating = true;
  self.requestAnimationFrame(() => {
    beating = false;
    shower.beat(Date.now());
    beats();
  });
}

function hear(message: ToShower): void {
  if (message.type === 'canvas') {
    canvas = message.canvas;
    context = canvas.getContext('2d');
    port = message.port;
    port.onmessage = (event: MessageEvent<ToShower>) => hear(event.data);
    return;
  }
  if (message.type === 'size') {
    if (canvas === null || context === null) return;
    shower.clear();
    // Sizing it empties it, so what is there is put back, stretched, until the next picture comes.
    const last = new OffscreenCanvas(canvas.width, canvas.height);
    last.getContext('2d')?.drawImage(canvas, 0, 0);
    canvas.width = message.w;
    canvas.height = message.h;
    context.imageSmoothingEnabled = false;
    context.drawImage(last, 0, 0, message.w, message.h);
    return;
  }
  came = Date.now();
  shower.came(message, came);
  beats();
}
self.onmessage = (event: MessageEvent<ToShower>) => hear(event.data);
