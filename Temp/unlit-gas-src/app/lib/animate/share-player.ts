/**
 * The SHARE LINK player's drawing (push 5 stage D): a shared version read through the visitor's door and drawn frame by frame with the
 * studio's own `composite`, so a shared drawing looks exactly as it does in ANIMATE's exports. No engine, no storage: nothing of a visitor's
 * is saved, and nothing is sent anywhere but the reads the link allows.
 */
import { GIFEncoder, applyPalette, quantize } from 'gifenc';
import { composite } from './composite';
import { exactGifFrame } from './pixel-export';
import type { AnimateShareVisitor, ShareOpen } from './server-repository';
import { readVersionParts } from './server-sync';
import type { Project } from './types';

export type SharedDrawing = { open: ShareOpen; project: Project; planes: Map<string, OffscreenCanvas> };
export type SharedResult = { kind: 'off' } | { kind: 'busy' } | { kind: 'broken'; why: string } | { kind: 'ready'; drawing: SharedDrawing };

export async function loadSharedDrawing(visitor: AnimateShareVisitor, token: string): Promise<SharedResult> {
  const open = await visitor.open(token);
  if (open === null) return { kind: 'off' };
  if (open === 'busy') return { kind: 'busy' };
  const parts = await readVersionParts((path) => visitor.readFile(path), open.manifest);
  if (!parts.ok) return { kind: 'broken', why: parts.why };
  const planes = new Map<string, OffscreenCanvas>();
  for (const [key, bytes] of parts.value.planes) {
    try {
      const bitmap = await createImageBitmap(new Blob([bytes as BlobPart], { type: 'image/png' }));
      const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
      canvas.getContext('2d')?.drawImage(bitmap, 0, 0);
      bitmap.close();
      planes.set(key, canvas);
    } catch {
      // A plane that won't decode is left out, as a missing picture is in the studio.
    }
  }
  return { kind: 'ready', drawing: { open, project: parts.value.project, planes } };
}

export function sharedFrameCount(drawing: SharedDrawing): number {
  return Math.max(1, drawing.project.frames);
}

/**
 * The scale on the page: as many whole times as fit the room (2x, 3x: hard-edged, never blurred). One too big for the room shrinks to it,
 * except a pixel drawing, which stays 1x and scrolls.
 */
export function sharedFit(drawing: SharedDrawing, across: number, down: number): number {
  const { width, height } = drawing.project;
  const room = Math.min(across / width, down / height);
  if (room >= 1) return Math.floor(room);
  return drawing.project.pixel !== undefined ? 1 : Math.max(0.05, room);
}

/** The scale a download is made at: a pixel drawing grows by whole steps (never blurred), anything else to fit `fit` pixels across. */
export function sharedScale(drawing: SharedDrawing, fit: number): number {
  const { width, height } = drawing.project;
  const room = Math.max(1, fit) / Math.max(width, height);
  if (drawing.project.pixel !== undefined) return Math.max(1, Math.floor(room));
  return Math.min(1, room);
}

/**
 * DOWNLOAD GIF (only when the owner allows it): every frame at `scale`, as the studio's GIF export makes it (a pixel drawing's colours
 * kept exactly when there are 256 or fewer). Built on the page, on a click; small drawings only make sense here, which a share is.
 */
export function sharedGif(drawing: SharedDrawing, scale: number): Blob {
  const encoder = GIFEncoder();
  const delay = Math.round(1000 / Math.max(1, drawing.project.fps));
  for (let frame = 0; frame < sharedFrameCount(drawing); frame += 1) {
    const sheet = drawSharedFrame(drawing, frame, scale);
    const pixels = sheet.getContext('2d')?.getImageData(0, 0, sheet.width, sheet.height).data;
    if (pixels === undefined) continue;
    const exact = exactGifFrame(pixels, false);
    if (exact !== null) {
      encoder.writeFrame(exact.index, sheet.width, sheet.height, { palette: exact.palette, delay });
    } else {
      const palette = quantize(pixels, 256);
      encoder.writeFrame(applyPalette(pixels, palette), sheet.width, sheet.height, { palette, delay });
    }
  }
  encoder.finish();
  return new Blob([encoder.bytes().slice() as BlobPart], { type: 'image/gif' });
}

/** One frame's finished look, at `scale`. */
export function drawSharedFrame(drawing: SharedDrawing, frame: number, scale: number): OffscreenCanvas {
  const { project } = drawing;
  const w = Math.max(1, Math.round(project.width * scale));
  const h = Math.max(1, Math.round(project.height * scale));
  const sheet = new OffscreenCanvas(w, h);
  const ctx = sheet.getContext('2d');
  if (ctx === null) return sheet;
  ctx.scale(w / project.width, h / project.height);
  if (project.pixel !== undefined) ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = project.background;
  ctx.fillRect(0, 0, project.width, project.height);
  composite(ctx, { project, frame, planes: (key) => drawing.planes.get(key) ?? null, exporting: true });
  return sheet;
}
