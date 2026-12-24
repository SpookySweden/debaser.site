/**
 * Building a GIF away from the pen and the page: finding each frame's colours is the slow part. gifenc (MIT) does the encoding. A frame
 * with 256 colours or fewer keeps them exactly (PIXEL MODE push 4); only a busier one is reduced by gifenc's quantize.
 */
import { GIFEncoder, applyPalette, quantize } from 'gifenc';
import { exactGifFrame } from './pixel-export';

type Message =
  | { type: 'begin'; width: number; height: number; keepClear?: boolean }
  | { type: 'frame'; pixels: ArrayBuffer; delay: number }
  | { type: 'finish' };

let encoder: ReturnType<typeof GIFEncoder> | null = null;
let width = 0;
let height = 0;
let keepClear = false;

self.onmessage = (event: MessageEvent<Message>) => {
  const message = event.data;
  try {
    if (message.type === 'begin') {
      encoder = GIFEncoder();
      width = message.width;
      height = message.height;
      keepClear = message.keepClear === true;
      self.postMessage({ type: 'ready' });
    } else if (message.type === 'frame' && encoder !== null) {
      const pixels = new Uint8ClampedArray(message.pixels);
      const exact = exactGifFrame(pixels, keepClear);
      if (exact !== null) {
        // See-through frames are cleared before the next is shown, or the last frame's pixels would show through its clear ones.
        const clear = exact.transparentIndex !== null;
        encoder.writeFrame(exact.index, width, height, { palette: exact.palette, delay: message.delay, transparent: clear, transparentIndex: exact.transparentIndex ?? 0, dispose: keepClear ? 2 : -1 });
      } else {
        // Over 256 colours gifenc reduces them. See-through, it reduces with alpha too (clear or solid), so the clear pixels keep one
        // see-through entry instead of turning black.
        const format = keepClear ? 'rgba4444' : 'rgb565';
        const palette = quantize(pixels, 256, keepClear ? { format, oneBitAlpha: true } : undefined);
        const index = applyPalette(pixels, palette, format);
        const clearAt = keepClear ? palette.findIndex((entry) => entry[3] === 0) : -1;
        encoder.writeFrame(index, width, height, { palette, delay: message.delay, transparent: clearAt >= 0, transparentIndex: Math.max(0, clearAt), dispose: keepClear ? 2 : -1 });
      }
      self.postMessage({ type: 'wrote' });
    } else if (message.type === 'finish' && encoder !== null) {
      encoder.finish();
      const bytes: Uint8Array = encoder.bytes();
      const copy = bytes.slice();
      self.postMessage({ type: 'done', bytes: copy }, { transfer: [copy.buffer] });
      encoder = null;
    }
  } catch (error) {
    self.postMessage({ type: 'error', error: String(error) });
  }
};
