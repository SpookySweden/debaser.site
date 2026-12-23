/**
 * Reading an Aseprite file (`.aseprite`, `.ase`) into an ANIMATE project. Pure: no canvas, no DOM (the browser's own `DecompressionStream`
 * unpacks the pictures), so `Temp/check-animate-aseprite.cjs` can hold it to account.
 *
 * Written from the file format's published description (aseprite's `docs/ase-file-specs.md`); no code of Aseprite's or of any other reader
 * is in it. The file is a stranger's: every size, count and length in it is checked against what is really there, and against the limits
 * below, before it is believed. What ANIMATE can't hold is said in `notes`, never dropped in silence.
 */
import { MAX_PIXEL_SIDE, type PixelMark } from './pixel';
import { blankNode, createPixelProject, PIXEL_FPS } from './project';
import type { BlendMode, Cel, Drawing, LayerNode, PixelOp, Project, Swatch } from './types';

export const ASE_LIMITS = {
  /** The file itself. */
  fileBytes: 64 * 1024 * 1024,
  /** Each side of the canvas. */
  side: 4096,
  /** Each side of one layer's picture, which may hang off the canvas. */
  celSide: 8192,
  frames: 1000,
  layers: 256,
  cels: 4000,
  /** All the pictures together, unpacked. */
  unpackedBytes: 256 * 1024 * 1024,
  /** The drawing as ANIMATE keeps it: one mark a colour a drawing, and the numbers in their rows. */
  marks: 100_000,
  runNumbers: 3_000_000,
  /** How long the shot may come out, in ANIMATE's frames. */
  timeline: 20_000,
} as const;

/** Why a file was not opened, in words for the screen. */
export class AsepriteRefusal extends Error {}

const damaged = () => new AsepriteRefusal('THAT ASEPRITE FILE IS DAMAGED OR CUT SHORT. NOTHING WAS OPENED.');
const tooBig = (what: string) => new AsepriteRefusal(`TOO BIG TO OPEN: ${what}. NOTHING WAS OPENED.`);

/** Aseprite's blend modes by number; the ones ANIMATE has. */
const BLEND_NAMES = ['NORMAL', 'MULTIPLY', 'SCREEN', 'OVERLAY', 'DARKEN', 'LIGHTEN', 'COLOR DODGE', 'COLOR BURN', 'HARD LIGHT', 'SOFT LIGHT', 'DIFFERENCE', 'EXCLUSION', 'HUE', 'SATURATION', 'COLOR', 'LUMINOSITY', 'ADDITION', 'SUBTRACT', 'DIVIDE'];
const BLENDS: Record<number, BlendMode> = { 0: 'normal', 1: 'multiply', 2: 'screen', 3: 'overlay', 16: 'add' };

/** A file that starts like an Aseprite one (the magic number after the size). */
export function looksLikeAseprite(head: Uint8Array): boolean {
  return head.length >= 6 && head[4] === 0xe0 && head[5] === 0xa5;
}

/** A walk along the file that can't step outside the piece it was given. */
class Reader {
  private view: DataView;
  at = 0;
  constructor(private bytes: Uint8Array) {
    this.view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  }
  get left(): number {
    return this.bytes.length - this.at;
  }
  private step(n: number): number {
    if (n < 0 || n > this.left) throw damaged();
    const from = this.at;
    this.at += n;
    return from;
  }
  u8(): number {
    return this.view.getUint8(this.step(1));
  }
  u16(): number {
    return this.view.getUint16(this.step(2), true);
  }
  i16(): number {
    return this.view.getInt16(this.step(2), true);
  }
  u32(): number {
    return this.view.getUint32(this.step(4), true);
  }
  skip(n: number): void {
    this.step(n);
  }
  take(n: number): Uint8Array {
    const from = this.step(n);
    return this.bytes.subarray(from, from + n);
  }
  text(): string {
    return new TextDecoder().decode(this.take(this.u16()));
  }
}

type Layer = { flags: number; type: number; level: number; blend: number; opacity: number; name: string };
type Picture = { x: number; y: number; w: number; h: number; pixels: Uint8Array };
type Rgba = [number, number, number, number];
/** `colours` is the palette as it stood at that frame (indexed files read their pixels through it). */
type FileCel = { opacity: number; picture: Picture | null; link: number | null; colours: (Rgba | undefined)[] };

export type AseSprite = {
  width: number;
  height: number;
  depth: 32 | 16 | 8;
  clearIndex: number;
  layers: Layer[];
  /** Each frame: its time in milliseconds, and its cels by layer number. */
  frames: { duration: number; cels: Map<number, FileCel> }[];
  palette: { colour: Rgba; name: string }[];
  notes: string[];
};

/** Zlib unpacked, stopping the moment it gives more than the size the file promised. */
async function unpack(data: Uint8Array, expected: number): Promise<Uint8Array> {
  const out = new Uint8Array(expected);
  let at = 0;
  try {
    const stream = new Blob([data as Uint8Array<ArrayBuffer>]).stream().pipeThrough(new DecompressionStream('deflate'));
    const reader = stream.getReader();
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (at + value.length > expected) {
        void reader.cancel().catch(() => undefined);
        throw damaged();
      }
      out.set(value, at);
      at += value.length;
    }
  } catch {
    throw damaged();
  }
  if (at !== expected) throw damaged();
  return out;
}

export async function readAseprite(bytes: Uint8Array): Promise<AseSprite> {
  if (bytes.length > ASE_LIMITS.fileBytes) throw tooBig('THE FILE IS OVER 64 MB');
  if (!looksLikeAseprite(bytes)) throw new AsepriteRefusal('THAT IS NOT AN ASEPRITE FILE. NOTHING WAS OPENED.');
  const file = new Reader(bytes);
  const size = file.u32();
  if (size > bytes.length || size < 128) throw damaged();
  file.u16();
  const frameCount = file.u16();
  const width = file.u16();
  const height = file.u16();
  const depth = file.u16();
  const headerFlags = file.u32();
  const speed = file.u16();
  file.skip(8);
  const clearIndex = file.u8();
  file.skip(5);
  const pixelWide = file.u8();
  const pixelTall = file.u8();
  file.skip(128 - file.at);
  if (depth !== 32 && depth !== 16 && depth !== 8) throw damaged();
  if (width < 1 || height < 1 || frameCount < 1) throw damaged();
  if (width > ASE_LIMITS.side || height > ASE_LIMITS.side) throw tooBig(`THE CANVAS IS ${width} x ${height}, AND ${ASE_LIMITS.side} A SIDE IS THE MOST`);
  if (frameCount > ASE_LIMITS.frames) throw tooBig(`${frameCount} FRAMES, AND ${ASE_LIMITS.frames} IS THE MOST`);
  const bpp = depth / 8;

  const notes = new Set<string>();
  if (pixelWide > 0 && pixelTall > 0 && pixelWide !== pixelTall) notes.add(`PIXELS ${pixelWide}:${pixelTall}: ANIMATE SHOWS THEM SQUARE`);
  const layers: Layer[] = [];
  const frames: AseSprite['frames'] = [];
  const colours: (Rgba | undefined)[] = [];
  const names: (string | undefined)[] = [];
  let palette: AseSprite['palette'] = [];
  let oldPalette: { index: number; colour: Rgba }[] = [];
  let newPalette = false;
  let cels = 0;
  let unpacked = 0;
  let tagData = 0;
  // The palette as it stands, copied only when a frame changes it (a thousand frames share one copy).
  let now: (Rgba | undefined)[] | null = null;

  for (let f = 0; f < frameCount; f += 1) {
    const frameStart = file.at;
    const frameBytes = file.u32();
    if (file.u16() !== 0xf1fa || frameBytes < 16 || frameBytes - 6 > file.left) throw damaged();
    const oldCount = file.u16();
    const duration = file.u16();
    file.skip(2);
    const newCount = file.u32();
    const chunkCount = newCount !== 0 ? newCount : oldCount;
    const frame = new Reader(bytes.subarray(file.at, frameStart + frameBytes));
    file.skip(frameStart + frameBytes - file.at);
    if (chunkCount > frame.left / 6) throw damaged();
    const inFrame = new Map<number, FileCel>();
    const waiting: { layer: number; x: number; y: number; w: number; h: number; packed: Uint8Array; compressed: boolean; cel: FileCel }[] = [];
    let changed = false;

    for (let c = 0; c < chunkCount; c += 1) {
      const chunkSize = frame.u32();
      const type = frame.u16();
      if (chunkSize < 6) throw damaged();
      const chunk = new Reader(frame.take(chunkSize - 6));
      if (type === 0x2004) {
        if (layers.length >= ASE_LIMITS.layers) throw tooBig(`MORE THAN ${ASE_LIMITS.layers} LAYERS`);
        const flags = chunk.u16();
        const kind = chunk.u16();
        const level = chunk.u16();
        chunk.skip(4);
        const blend = chunk.u16();
        const opacity = chunk.u8();
        chunk.skip(3);
        const name = chunk.text();
        const group = kind === 1;
        // The header says whether these two mean anything (groups have a flag of their own).
        const blendValid = !group || (headerFlags & 2) !== 0;
        const opacityValid = group ? (headerFlags & 2) !== 0 : (headerFlags & 1) !== 0;
        layers.push({ flags, type: kind, level, blend: blendValid ? blend : 0, opacity: opacityValid ? opacity : 255, name });
      } else if (type === 0x2005) {
        cels += 1;
        if (cels > ASE_LIMITS.cels) throw tooBig(`MORE THAN ${ASE_LIMITS.cels} DRAWINGS`);
        const layer = chunk.u16();
        const x = chunk.i16();
        const y = chunk.i16();
        const opacity = chunk.u8();
        const kind = chunk.u16();
        const z = chunk.i16();
        chunk.skip(5);
        if (layer >= layers.length || layers[layer].type === 1 || inFrame.has(layer)) throw damaged();
        if (z !== 0) notes.add('SOME DRAWINGS CHANGE THE ORDER OF LAYERS FOR ONE FRAME: ANIMATE KEEPS THE LAYERS’ OWN ORDER');
        const cel: FileCel = { opacity, picture: null, link: null, colours: [] };
        if (kind === 1) {
          cel.link = chunk.u16();
          if (cel.link >= frameCount) throw damaged();
        } else if (kind === 0 || kind === 2) {
          const w = chunk.u16();
          const h = chunk.u16();
          if (w > ASE_LIMITS.celSide || h > ASE_LIMITS.celSide) throw tooBig(`A LAYER’S PICTURE IS ${w} x ${h}`);
          unpacked += w * h * bpp;
          if (unpacked > ASE_LIMITS.unpackedBytes) throw tooBig('UNPACKED, ITS PICTURES ARE OVER 256 MB');
          const packed = chunk.take(chunk.left);
          if (kind === 0 && packed.length !== w * h * bpp) throw damaged();
          waiting.push({ layer, x, y, w, h, packed, compressed: kind === 2, cel });
        } else if (kind !== 3) {
          notes.add('A DRAWING OF A KIND THIS DOESN’T KNOW WAS LEFT OUT');
        }
        inFrame.set(layer, cel);
      } else if (type === 0x2019) {
        const total = chunk.u32();
        const from = chunk.u32();
        const to = chunk.u32();
        chunk.skip(8);
        if (total > 65536 || to >= total || from > to) throw damaged();
        for (let i = from; i <= to; i += 1) {
          const flags = chunk.u16();
          colours[i] = [chunk.u8(), chunk.u8(), chunk.u8(), chunk.u8()];
          names[i] = (flags & 1) !== 0 ? chunk.text() : undefined;
        }
        colours.length = total;
        newPalette = true;
        changed = true;
      } else if (type === 0x0004 || type === 0x0011) {
        // The older palette, kept by Aseprite beside the new one: used only if the file has no new one.
        const packets = chunk.u16();
        let index = 0;
        const found: typeof oldPalette = [];
        for (let p = 0; p < packets; p += 1) {
          index += chunk.u8();
          const count = chunk.u8() || 256;
          for (let i = 0; i < count; i += 1, index += 1) {
            // 0x0011's colours run 0 to 63.
            const read = () => (type === 0x0011 ? Math.round((Math.min(63, chunk.u8()) * 255) / 63) : chunk.u8());
            const colour: Rgba = [read(), read(), read(), 255];
            if (index < 65536) found.push({ index, colour });
          }
          if (found.length > 65536) throw damaged();
        }
        oldPalette = found;
      } else if (type === 0x2018) {
        const count = chunk.u16();
        if (count > 0) notes.add(`${count} FRAME TAG${count === 1 ? '' : 'S'} (NAMED STRETCHES OF FRAMES) LEFT OUT`);
        tagData = count;
      } else if (type === 0x2022) {
        notes.add('SLICES (NAMED BOXES ON THE CANVAS) LEFT OUT');
      } else if (type === 0x2020) {
        // The notes that follow the tags are only their colours, already said with the tags.
        if (tagData > 0) tagData -= 1;
        else if ((chunk.u32() & 7) !== 0) notes.add('TEXT AND COLOUR NOTES ON LAYERS OR DRAWINGS LEFT OUT');
      } else if (type === 0x2007) {
        const kind = chunk.u16();
        const flags = chunk.u16();
        if (kind === 2 || (flags & 1) !== 0) notes.add('ITS OWN COLOUR PROFILE LEFT OUT: COLOURS MAY LOOK A LITTLE DIFFERENT');
      } else if (type === 0x2006) {
        if ((chunk.u32() & 1) !== 0) notes.add('SCALED REFERENCE PICTURES OPEN AT THEIR OWN SIZE');
      } else if (type === 0x2008) {
        notes.add('LINKS TO OTHER FILES LEFT OUT');
      } else if (type !== 0x2023 && type !== 0x2016 && type !== 0x2017) {
        notes.add('SOMETHING NEWER THAN THIS READER KNOWS WAS LEFT OUT');
      }
    }

    if (!newPalette) for (const { index, colour } of oldPalette) colours[index] = colour;
    if (f === 0) palette = colours.map((colour, i) => (colour === undefined ? null : { colour, name: names[i] ?? '' })).filter((entry) => entry !== null);
    else if (changed) notes.add('THE PALETTE CHANGES PARTWAY: THE STRIP HOLDS THE FIRST ONE (THE DRAWINGS KEEP THEIR COLOURS)');

    if (now === null || changed || !newPalette) now = colours.slice();
    for (const item of waiting) {
      const pixels = item.compressed ? await unpack(item.packed, item.w * item.h * bpp) : item.packed;
      item.cel.picture = { x: item.x, y: item.y, w: item.w, h: item.h, pixels };
      item.cel.colours = now;
    }
    frames.push({ duration: duration || speed || 100, cels: inFrame });
  }
  if (layers.length === 0) throw damaged();
  return { width, height, depth, clearIndex, layers, frames, palette, notes: [...notes] };
}

/** The rates tried: every one up to 30, and the usual faster ones (an odd rate like 51 helps nobody). */
const RATES = [...Array.from({ length: 30 }, (_, i) => i + 1), 40, 48, 50, 60];

/**
 * The one frame rate that holds these frame times best (the lowest of equals), and how many frames each is held. ANIMATE's shots run
 * at one rate, so a frame's own time becomes a hold of whole frames.
 */
export function pickRate(durations: number[]): { fps: number; holds: number[]; exact: boolean } {
  let best: { fps: number; holds: number[]; error: number } | null = null;
  for (const fps of RATES) {
    const holds = durations.map((ms) => Math.max(1, Math.round((ms * fps) / 1000)));
    if (holds.reduce((a, b) => a + b, 0) > ASE_LIMITS.timeline) continue;
    const error = holds.reduce((sum, hold, i) => sum + Math.abs((hold * 1000) / fps - durations[i]), 0);
    if (best === null || error < best.error - 1e-6) best = { fps, holds, error };
  }
  if (best === null) throw tooBig('THE ANIMATION RUNS TOO LONG');
  const { fps, holds } = best;
  return { fps, holds, exact: holds.every((hold, i) => Math.abs((hold * 1000) / fps - durations[i]) < 1) };
}

const hex = (value: number) => `#${value.toString(16).padStart(6, '0')}`;

/** What the conversion counts up, to say afterwards. */
type Tally = { half: number; off: number; missing: number; marks: number; numbers: number };

/** One picture as ANIMATE's pixel marks: a mark a colour, in row runs. Whole pixels only, solid from alpha 128, clipped to the canvas. */
function marksOf(sprite: AseSprite, cel: FileCel, background: boolean, tally: Tally): PixelMark[] {
  const picture = cel.picture;
  if (picture === null) return [];
  const { x: left, y: top, w, h, pixels } = picture;
  const byColour = new Map<number, number[]>();
  for (let row = 0; row < h; row += 1) {
    const y = top + row;
    for (let column = 0; column < w; column += 1) {
      const x = left + column;
      const i = row * w + column;
      let rgb: number;
      let alpha: number;
      if (sprite.depth === 32) {
        rgb = (pixels[i * 4] << 16) | (pixels[i * 4 + 1] << 8) | pixels[i * 4 + 2];
        alpha = pixels[i * 4 + 3];
      } else if (sprite.depth === 16) {
        rgb = pixels[i * 2] * 0x010101;
        alpha = pixels[i * 2 + 1];
      } else {
        const index = pixels[i];
        // The see-through index is a real colour on a BACKGROUND layer.
        if (index === sprite.clearIndex && !background) continue;
        const colour = cel.colours[index];
        if (colour === undefined) {
          tally.missing += 1;
          continue;
        }
        rgb = (colour[0] << 16) | (colour[1] << 8) | colour[2];
        alpha = colour[3];
      }
      if (alpha === 0) continue;
      if (x < 0 || y < 0 || x >= sprite.width || y >= sprite.height) {
        tally.off += 1;
        continue;
      }
      if (alpha !== 255) tally.half += 1;
      if (alpha < 128) continue;
      let runs = byColour.get(rgb);
      if (runs === undefined) {
        runs = [];
        byColour.set(rgb, runs);
        tally.marks += 1;
        if (tally.marks > ASE_LIMITS.marks) throw tooBig('TOO MANY COLOURS FOR A PIXEL DRAWING');
      }
      const n = runs.length;
      if (n > 0 && runs[n - 3] === y && runs[n - 1] === x - 1) runs[n - 1] = x;
      else {
        runs.push(y, x, x);
        tally.numbers += 3;
        if (tally.numbers > ASE_LIMITS.runNumbers) throw tooBig('TOO DETAILED FOR A PIXEL DRAWING');
      }
    }
  }
  return [...byColour.entries()].sort((a, b) => a[0] - b[0]).map(([rgb, runs]) => ({ colour: hex(rgb), runs }));
}

/** A linked drawing followed back to the frame that holds the picture. A link to nothing, or round in a circle, is damage. */
function sourceOf(sprite: AseSprite, layer: number, frame: number): number {
  const seen = new Set<number>();
  let at = frame;
  for (;;) {
    const cel = sprite.frames[at]?.cels.get(layer);
    if (cel === undefined || seen.has(at)) throw damaged();
    if (cel.link === null) return at;
    seen.add(at);
    at = cel.link;
  }
}

function swatches(sprite: AseSprite, notes: Set<string>): Swatch[] {
  const out: Swatch[] = [];
  const used = new Set<string>();
  let halfClear = false;
  let beyond = 0;
  sprite.palette.forEach(({ colour: [r, g, b, a], name }, i) => {
    if (a === 0 || (sprite.depth === 8 && i === sprite.clearIndex)) return;
    if (a !== 255) halfClear = true;
    // Past the strip's 256 they are only counted: naming tens of thousands of alike colours would hang the page.
    if (out.length === 256) {
      beyond += 1;
      return;
    }
    const colour = hex((r << 16) | (g << 8) | b);
    const wanted = name.trim().slice(0, 40) || colour.toUpperCase();
    let unique = wanted;
    for (let n = 2; used.has(unique); n += 1) unique = `${wanted} ${n}`;
    used.add(unique);
    out.push({ name: unique, colour });
  });
  if (halfClear) notes.add('SEE-THROUGH PALETTE COLOURS ARE SOLID IN THE STRIP');
  if (beyond > 0) notes.add(`THE PALETTE HAS ${256 + beyond} COLOURS: THE FIRST 256 ARE IN THE STRIP`);
  return out;
}

/** The sprite as a new ANIMATE project. Up to 512 a side it is a pixel project; bigger, the caller asks what a big drawing is asked. */
export function asepriteProject(sprite: AseSprite, id: string, name: string): { project: Project; notes: string[] } {
  const notes = new Set(sprite.notes);
  const base = createPixelProject(id, name.slice(0, 60) || 'UNTITLED', sprite.width, sprite.height);
  const tally: Tally = { half: 0, off: 0, missing: 0, marks: 0, numbers: 0 };
  const rate = pickRate(sprite.frames.map((frame) => frame.duration));
  if (new Set(sprite.frames.map((frame) => frame.duration)).size > 1 || !rate.exact) {
    notes.add(
      rate.exact
        ? `FRAME TIMES DIFFER: ANIMATE RUNS AT ONE SPEED (${rate.fps} FPS), SO LONGER FRAMES ARE HELD LONGER. THE TIMES ARE EXACT`
        : `FRAME TIMES ARE NOT EXACT: ANIMATE RUNS AT ONE SPEED (${rate.fps} FPS), SO EACH FRAME IS HELD FOR THE NEAREST NUMBER OF FRAMES`,
    );
  }
  const starts: number[] = [];
  let total = 0;
  for (const hold of rate.holds) {
    starts.push(total);
    total += hold;
  }

  let nextId = 1;
  const fresh = (prefix: string) => `${prefix}_${nextId++}`;
  const drawings: Record<string, Drawing> = {};
  const nodes: (LayerNode | null)[] = [];
  const groups: LayerNode[] = [];
  let ops = 0;

  sprite.layers.forEach((layer, index) => {
    if (layer.level > groups.length || layer.level > 32) throw damaged();
    groups.length = layer.level;
    const parent = groups[layer.level - 1]?.id ?? null;
    const group = layer.type === 1;
    const label = layer.name.slice(0, 60) || (group ? 'FOLDER' : `LAYER ${index + 1}`);
    if (!group && layer.type !== 0) {
      notes.add(layer.type === 2 ? `TILEMAP LAYER “${label}” LEFT OUT` : `LAYER “${label}” IS OF A KIND THIS DOESN’T KNOW: LEFT OUT`);
      nodes.push(null);
      return;
    }
    const node = blankNode(fresh('n'), group ? 'folder' : 'layer', label, parent);
    node.visible = (layer.flags & 1) !== 0;
    node.locked = (layer.flags & 2) === 0;
    node.collapsed = group && (layer.flags & 32) !== 0;
    node.opacity = layer.opacity / 255;
    const blend = BLENDS[layer.blend];
    if (blend === undefined) notes.add(`BLEND MODE ${BLEND_NAMES[layer.blend] ?? layer.blend} ON “${label}” OPENED AS NORMAL`);
    node.blend = blend ?? 'normal';
    if ((layer.flags & 64) !== 0) notes.add(`REFERENCE LAYER “${label}” OPENED AS AN ORDINARY LAYER`);
    nodes.push(node);
    if (group) {
      groups.push(node);
      return;
    }

    // ANIMATE's drawings have no see-through of their own: one value for the whole layer goes on the layer, mixed ones are said.
    const own = sprite.frames.flatMap((frame, f) => (frame.cels.has(index) ? [sprite.frames[sourceOf(sprite, index, f)].cels.get(index)!.opacity] : []));
    const uniform = new Set(own).size === 1;
    if (uniform) node.opacity *= own[0] / 255;
    else if (own.some((o) => o !== 255)) notes.add(`SOME DRAWINGS ON “${label}” ARE SEE-THROUGH BY DIFFERENT AMOUNTS: THEY OPENED SOLID`);

    const made = new Map<number, string | null>();
    const cels: Cel[] = [];
    sprite.frames.forEach((frame, f) => {
      if (!frame.cels.has(index)) return;
      const source = sourceOf(sprite, index, f);
      let drawingId = made.get(source);
      if (drawingId === undefined) {
        const cel = sprite.frames[source].cels.get(index)!;
        const marks = !uniform && cel.opacity === 0 ? [] : marksOf(sprite, cel, (layer.flags & 8) !== 0, tally);
        drawingId = marks.length === 0 ? null : fresh('d');
        if (drawingId !== null) {
          const line: PixelOp[] = marks.map((mark) => ({ kind: 'pixel', id: `ase_${ops++}`, plane: 'line', colour: mark.colour, runs: mark.runs }));
          drawings[drawingId] = { id: drawingId, planes: { line, colour: [] } };
        }
        made.set(source, drawingId);
      }
      if (drawingId === null) return;
      const last = cels[cels.length - 1];
      // A linked drawing straight after itself is one longer hold.
      if (last !== undefined && last.drawingId === drawingId && last.frame + last.length === starts[f]) last.length += rate.holds[f];
      else cels.push({ id: fresh('c'), frame: starts[f], length: rate.holds[f], drawingId, mark: 'key' });
    });
    node.cels = cels;
  });

  // ANIMATE lists top first; the file lists bottom first, a group before what is in it.
  const listed = nodes.filter((node) => node !== null);
  const ordered: LayerNode[] = [];
  const emit = (parent: string | null) => {
    for (const node of listed.filter((n) => n.parent === parent).reverse()) {
      ordered.push(node);
      if (node.kind === 'folder') emit(node.id);
    }
  };
  emit(null);
  if (!ordered.some((node) => node.kind === 'layer')) ordered.push(blankNode(fresh('n'), 'layer', 'LAYER 1'));

  if (tally.half > 0) notes.add(`${tally.half} HALF SEE-THROUGH PIXELS WERE MADE WHOLLY SOLID OR WHOLLY CLEAR`);
  if (tally.off > 0) notes.add(`${tally.off} PIXELS HANGING OFF THE CANVAS LEFT OUT`);
  if (tally.missing > 0) notes.add(`${tally.missing} PIXELS NAMED A COLOUR THE PALETTE DOESN’T HAVE: LEFT CLEAR`);
  const strip = swatches(sprite, notes);
  const project: Project = {
    ...base,
    fps: rate.fps || PIXEL_FPS,
    frames: total,
    nodes: ordered,
    drawings,
    palette: strip.length > 0 ? strip : base.palette,
    nextId,
  };
  // Over the pixel size, it opens as a drawing and the same question a big drawing gets is asked.
  if (Math.max(sprite.width, sprite.height) > MAX_PIXEL_SIDE) delete project.pixel;
  return { project, notes: [...notes] };
}
