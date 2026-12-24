/**
 * PIXEL MODE push 4's pure rules (SPEC-pixel-mode.md): a GIF frame in the picture's exact colours, the sprite sheet's layout and its JSON
 * (in the shape Aseprite's own sheet export writes, so tools that read those read this), the PIXEL MODE switch's size rule, and the hard
 * pixel copy of a big drawing. Written from scratch; nothing of Aseprite's code.
 */
import { CELL_IDENTITY, allCells, liftAndPlace, MAX_PIXEL_SIDE, MAX_SLOT_SIDE, type PixelMark } from './pixel';

/** The sizes a pixel project exports at: whole steps only, so every pixel is an exact square block. */
export const PIXEL_SCALES = [1, 2, 4, 8, 16] as const;

/** Under this alpha a pixel counts as clear, from it solid (as push 2's selection reads them). */
export const SOLID_FROM = 128;

export type GifFrame = { palette: number[][]; index: Uint8Array; transparentIndex: number | null };

/**
 * One GIF frame in exactly the picture's colours: every solid pixel keeps its own red, green and blue, and (when `keepClear`) every clear
 * pixel takes one see-through index. Null when there are more than 256 colours: then the caller falls back to the encoder's own reduction.
 */
export function exactGifFrame(pixels: Uint8ClampedArray | Uint8Array, keepClear: boolean): GifFrame | null {
  const count = pixels.length / 4;
  const index = new Uint8Array(count);
  const palette: number[][] = [];
  const seen = new Map<number, number>();
  let transparentIndex: number | null = null;
  for (let i = 0; i < count; i += 1) {
    const p = i * 4;
    if (keepClear && pixels[p + 3] < SOLID_FROM) {
      if (transparentIndex === null) {
        if (palette.length >= 256) return null;
        transparentIndex = palette.length;
        palette.push([0, 0, 0]);
      }
      index[i] = transparentIndex;
      continue;
    }
    const key = (pixels[p] << 16) | (pixels[p + 1] << 8) | pixels[p + 2];
    let at = seen.get(key);
    if (at === undefined) {
      if (palette.length >= 256) return null;
      at = palette.length;
      palette.push([pixels[p], pixels[p + 1], pixels[p + 2]]);
      seen.set(key, at);
    }
    index[i] = at;
  }
  // A GIF's colour table holds a power of two; the encoder pads it, so one colour still needs a second slot.
  if (palette.length < 2) palette.push([0, 0, 0]);
  return { palette, index, transparentIndex };
}

export type SheetRect = { x: number; y: number; w: number; h: number };

/** Frames laid on a sheet left to right, top to bottom, as near square as the count allows. */
export function sheetLayout(count: number, w: number, h: number): { columns: number; rows: number; width: number; height: number; rects: SheetRect[] } {
  const n = Math.max(1, count);
  const columns = Math.ceil(Math.sqrt(n));
  const rows = Math.ceil(n / columns);
  const rects: SheetRect[] = [];
  for (let i = 0; i < n; i += 1) rects.push({ x: (i % columns) * w, y: Math.floor(i / columns) * h, w, h });
  return { columns, rows, width: columns * w, height: rows * h, rects };
}

/**
 * The sheet's JSON, in the "hash" shape Aseprite's sheet export writes: one entry per frame with where it sits on the sheet and how long it
 * shows (milliseconds), and a `meta` block naming the picture. Nothing is trimmed or turned.
 */
export function sheetJson(base: string, image: string, rects: SheetRect[], durations: number[], sheet: { width: number; height: number }, scale: number): string {
  const frames: Record<string, unknown> = {};
  rects.forEach((rect, i) => {
    frames[`${base} ${i}.png`] = {
      frame: { x: rect.x, y: rect.y, w: rect.w, h: rect.h },
      rotated: false,
      trimmed: false,
      spriteSourceSize: { x: 0, y: 0, w: rect.w, h: rect.h },
      sourceSize: { w: rect.w, h: rect.h },
      duration: durations[i] ?? 100,
    };
  });
  return JSON.stringify(
    {
      frames,
      meta: { app: 'debaser.site ANIMATE', version: '1', image, format: 'RGBA8888', size: { w: sheet.width, h: sheet.height }, scale: String(scale), frameTags: [], layers: [], slices: [] },
    },
    null,
    1,
  );
}

/** How long each run of frames shows, in whole milliseconds; the running total is kept true, as the GIF's delays are. */
export function runDurations(counts: number[], fps: number): number[] {
  const out: number[] = [];
  let sum = 0;
  let shown = 0;
  for (const count of counts) {
    sum += count;
    const until = Math.round((sum * 1000) / fps);
    out.push(until - shown);
    shown = until;
  }
  return out;
}

/** The PIXEL MODE switch on a drawing (SPEC, "The pixel switch on a big drawing"): small just switches, middling asks, huge only copies. */
export function switchRule(width: number, height: number): 'switch' | 'ask' | 'copy' {
  const side = Math.max(width, height);
  if (side <= MAX_PIXEL_SIDE) return 'switch';
  if (side <= MAX_SLOT_SIDE) return 'ask';
  return 'copy';
}

/** The sizes MAKE A PIXEL COPY offers. */
export const COPY_DIVISORS = [2, 4, 8] as const;

export function copySize(width: number, height: number, divisor: number): { width: number; height: number } {
  return { width: Math.max(1, Math.floor(width / divisor)), height: Math.max(1, Math.floor(height / divisor)) };
}

/**
 * A drawing made smaller with hard edges: each new pixel takes the one old pixel at the middle of its block (nothing averaged, so no new
 * colours), and is fully solid or fully clear.
 */
export function shrinkHard(bytes: Uint8ClampedArray | Uint8Array, width: number, height: number, divisor: number): { bytes: Uint8ClampedArray; width: number; height: number } {
  const size = copySize(width, height, divisor);
  const out = new Uint8ClampedArray(size.width * size.height * 4);
  const middle = Math.floor(divisor / 2);
  for (let y = 0; y < size.height; y += 1) {
    const sy = Math.min(height - 1, y * divisor + middle);
    for (let x = 0; x < size.width; x += 1) {
      const sx = Math.min(width - 1, x * divisor + middle);
      const s = (sy * width + sx) * 4;
      const d = (y * size.width + x) * 4;
      if (bytes[s + 3] < SOLID_FROM) continue;
      out[d] = bytes[s];
      out[d + 1] = bytes[s + 1];
      out[d + 2] = bytes[s + 2];
      out[d + 3] = 255;
    }
  }
  return { ...size, bytes: out };
}

/** A whole plane as pixel marks, one per colour, onto a blank plane: what the pixel copy keeps, so its drawings are ordinary pixel work. */
export function planeMarks(bytes: Uint8ClampedArray | Uint8Array, width: number, height: number): PixelMark[] {
  return liftAndPlace(bytes, width, height, allCells(width, height), CELL_IDENTITY).filter((mark) => mark.erase !== true);
}
