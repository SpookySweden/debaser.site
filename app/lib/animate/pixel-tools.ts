/**
 * PIXEL MODE's tools on the stage (SPEC-pixel-mode.md, push 1): PENCIL, ERASER, BUCKET, LINE, BOX and OVAL lay whole pixels, each press one
 * undo step. The cells come from `pixel.ts`; what lands is a PixelOp (its exact row runs) painted by `paintPixelOp`, so a replay or a
 * reload gives the same pixels. The tools register like the selection and the bucket do (`toolHandlers`).
 */
import { getEngine, type AnimateEngine } from './engine';
import { copyRect, type PlanePatch } from './history';
import { paintPixelOp } from './paint';
import { bucketCells, boxCells, CellSet, constrainLine, lineCells, ovalCells, runsBounds, spanBox, stampPath, strokeCells, cellsToRuns, type Cell, type PixelMark } from './pixel';
import { planeKey } from './planes';
import { toolHandlers } from './pointer';
import { addDrawing, addOp, findNode } from './project';
import { isFigure } from './tags';
import { useStudio, type PixelToolId } from './store';
import type { LayerNode, PixelOp, PlaneName } from './types';

export type Target = { node: LayerNode; plane: PlaneName };

/** The layer and plane a pixel tool works on, or null (with the reason said) when it can't. */
export function targetFor(engine: AnimateEngine, needsDrawing: boolean): Target | null {
  const state = useStudio.getState();
  if (state.playing) return null;
  if (engine.isBusy()) {
    engine.notify(state.exportProgress !== null ? 'EXPORTING. STOP IT TO DRAW.' : 'ONE MOMENT');
    return null;
  }
  const node = findNode(state.project, state.layerId);
  const plane: PlaneName = node !== null && isFigure(state.project, node) ? state.plane : 'line';
  const refused = engine.refusal(node, plane);
  if (refused !== null || node === null) {
    engine.notify(refused ?? 'PICK A LAYER', true);
    return null;
  }
  if (engine.celForDrawing(node) === null && needsDrawing) {
    engine.notify('NOTHING HERE');
    return null;
  }
  return { node, plane };
}

let opCount = 0;
const opId = () => `x_${Date.now().toString(36)}${(opCount++).toString(36)}`;

/** Lay a pixel mark as one undo step: a new drawing on this frame if there is none, the picture painted, its before and after kept. */
function commit(engine: AnimateEngine, target: Target, label: string, runs: number[], colour: string, erase: boolean): void {
  commitMarks(engine, target, label, [{ colour, runs, ...(erase ? { erase: true as const } : {}) }]);
}

/** Several pixel marks as one undo step (a selection moved, flipped, pasted or deleted), laid in order. */
export function commitMarks(engine: AnimateEngine, target: Target, label: string, marks: PixelMark[], landed?: () => void): void {
  let bounds: { x: number; y: number; w: number; h: number } | null = null;
  for (const mark of marks) {
    const b = runsBounds(mark.runs);
    if (b === null) continue;
    if (bounds === null) bounds = b;
    else {
      const x = Math.min(bounds.x, b.x);
      const y = Math.min(bounds.y, b.y);
      bounds = { x, y, w: Math.max(bounds.x + bounds.w, b.x + b.w) - x, h: Math.max(bounds.y + bounds.h, b.y + b.h) - y };
    }
  }
  if (bounds === null) return;
  const rect = bounds;
  const before = engine.project;
  const node = findNode(before, target.node.id);
  if (node === null) return;
  let after = before;
  let cel = engine.celForDrawing(node);
  if (cel === null) {
    const made = addDrawing(after, node.id, engine.frame, useStudio.getState().settings.defaultHold);
    after = made.project;
    cel = made.cel;
  }
  const ops: PixelOp[] = marks.map((mark) => ({ kind: 'pixel', id: opId(), plane: target.plane, colour: mark.colour, runs: mark.runs, ...(mark.erase ? { erase: true } : {}) }));
  const key = planeKey(cel.drawingId, target.plane);
  const drawingId = cel.drawingId;
  const generation = engine.swapCount;
  const land = (canvas: OffscreenCanvas) => {
    const ctx = canvas.getContext('2d');
    if (ctx === null) return;
    const copyBefore = copyRect(canvas, rect);
    for (const op of ops) paintPixelOp(ctx, op);
    const patches: PlanePatch[] = [{ key, rect, before: copyBefore, after: copyRect(canvas, rect) }];
    engine.planes.markDirty(key);
    let next = after;
    for (const op of ops) next = addOp(next, drawingId, target.plane, op);
    engine.pushStep(label, before, next, patches);
    engine.paintNow();
    engine.afterStroke(node.id, drawingId, target.plane);
    landed?.();
  };
  const canvas = engine.planes.openNow(key);
  if (canvas !== null) {
    land(canvas);
    return;
  }
  void engine.planes.open(key).then((opened) => {
    if (generation === engine.swapCount) land(opened);
  });
}

/** The plane's picture as RGBA bytes, for the bucket. A frame with no drawing yet is all clear. */
export function planeBytes(engine: AnimateEngine, node: LayerNode, plane: PlaneName): Uint8ClampedArray | null {
  const { width, height } = engine.project;
  const cel = engine.celForDrawing(node);
  if (cel === null) return new Uint8ClampedArray(width * height * 4);
  const canvas = engine.planes.openNow(planeKey(cel.drawingId, plane));
  if (canvas === null) return null;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  return ctx === null ? null : ctx.getImageData(0, 0, width, height).data;
}

type Drag = {
  target: Target;
  tool: PixelToolId;
  colour: string;
  /** Pen positions in drawing pixels, for PENCIL and ERASER. */
  points: { x: number; y: number }[];
  start: Cell;
  end: Cell;
  shift: boolean;
  /** ERASER: a working copy of the plane shown in its place, so what it uncovers is really there. */
  working: { key: string; base: OffscreenCanvas; canvas: OffscreenCanvas } | null;
};

let drag: Drag | null = null;

/** The cells the drag would lay now. */
function dragCells(engine: AnimateEngine, d: Drag): CellSet {
  const { width, height } = engine.project;
  const t = useStudio.getState().settings.pixelTools;
  if (d.tool === 'pxpencil' || d.tool === 'pxeraser') return strokeCells(d.points, { size: t.size, shape: t.shape, perfect: t.perfect }, width, height);
  const [x0, y0] = d.start;
  let [x1, y1] = d.end;
  const set = new CellSet(width, height);
  if (d.tool === 'pxline') {
    if (d.shift) [x1, y1] = constrainLine(x0, y0, x1, y1);
    // A line is drawn with the brush, so a size-3 line is three pixels thick.
    return stampPath(lineCells(x0, y0, x1, y1), t.size, t.shape, width, height);
  }
  const [bx0, by0, bx1, by1] = spanBox(x0, y0, x1, y1, d.shift);
  set.addAll(d.tool === 'pxbox' ? boxCells(bx0, by0, bx1, by1, t.filled) : ovalCells(bx0, by0, bx1, by1, t.filled));
  return set;
}

function showDrag(engine: AnimateEngine, d: Drag): void {
  const runs = cellsToRuns(dragCells(engine, d));
  if (d.working === null) {
    engine.drawLiveRuns(runs, d.colour);
    return;
  }
  const ctx = d.working.canvas.getContext('2d');
  if (ctx === null) return;
  ctx.clearRect(0, 0, d.working.canvas.width, d.working.canvas.height);
  ctx.drawImage(d.working.base, 0, 0);
  paintPixelOp(ctx, { kind: 'pixel', id: 'live', plane: d.target.plane, colour: d.colour, runs, erase: true });
  engine.previewOverrides = new Map([[d.working.key, d.working.canvas]]);
  engine.paintNow();
}

function endDrag(engine: AnimateEngine): void {
  if (drag?.working != null) {
    engine.previewOverrides = null;
    engine.paintNow();
  } else {
    engine.drawLiveRuns(null, '');
  }
  drag = null;
}

const cellOf = (x: number, y: number): Cell => [Math.floor(x), Math.floor(y)];

function dragHandlers(tool: PixelToolId) {
  const label = ({ pxpencil: 'PENCIL', pxeraser: 'ERASE', bucket: 'BUCKET', pxline: 'LINE', pxbox: 'BOX', pxoval: 'OVAL' } as Record<string, string>)[tool] ?? tool.toUpperCase();
  return {
    penDown: (x: number, y: number, event: PointerEvent): boolean => {
      const engine = getEngine();
      const erase = tool === 'pxeraser';
      const target = targetFor(engine, erase);
      if (target === null) return false;
      let working: Drag['working'] = null;
      if (erase) {
        const cel = engine.celForDrawing(target.node);
        if (cel === null) return false;
        const key = planeKey(cel.drawingId, target.plane);
        const base = engine.planes.openNow(key);
        if (base === null) {
          engine.notify('ONE MOMENT');
          return false;
        }
        working = { key, base, canvas: new OffscreenCanvas(base.width, base.height) };
      }
      drag = { target, tool, colour: useStudio.getState().colour, points: [{ x, y }], start: cellOf(x, y), end: cellOf(x, y), shift: event.shiftKey, working };
      showDrag(engine, drag);
      return true;
    },
    penMove: (x: number, y: number, event: PointerEvent): void => {
      if (drag === null) return;
      const engine = getEngine();
      // Every point the pen made since the last screen update, so a fast stroke keeps its shape.
      const coalesced = typeof event.getCoalescedEvents === 'function' ? event.getCoalescedEvents() : [];
      if (coalesced.length > 1 && engine.stage !== null) {
        const rect = engine.stage.root.getBoundingClientRect();
        for (const e of coalesced) drag.points.push(engine.toSheet(e.clientX - rect.left, e.clientY - rect.top));
      } else {
        drag.points.push({ x, y });
      }
      drag.end = cellOf(x, y);
      drag.shift = event.shiftKey;
      showDrag(engine, drag);
    },
    penUp: (): void => {
      if (drag === null) return;
      const engine = getEngine();
      const d = drag;
      const runs = cellsToRuns(dragCells(engine, d));
      endDrag(engine);
      commit(engine, d.target, label, runs, d.colour, d.tool === 'pxeraser');
    },
    penCancel: (): void => {
      if (drag !== null) endDrag(getEngine());
    },
  };
}

/** BUCKET: one press fills the pixels it reaches, TOUCHING or EVERY, within its TOLERANCE. */
const bucketHandlers = {
  penDown: (x: number, y: number): boolean => {
    const engine = getEngine();
    const target = targetFor(engine, false);
    if (target === null) return false;
    const { width, height } = engine.project;
    const [cx, cy] = cellOf(x, y);
    if (cx < 0 || cy < 0 || cx >= width || cy >= height) return false;
    const bytes = planeBytes(engine, target.node, target.plane);
    if (bytes === null) {
      engine.notify('ONE MOMENT');
      return false;
    }
    const t = useStudio.getState().settings.pixelTools;
    const runs = cellsToRuns(bucketCells(bytes, width, height, cx, cy, t.tolerance, !t.every));
    commit(engine, target, 'BUCKET', runs, useStudio.getState().colour, false);
    return false;
  },
};

let installed = false;

/** Put the pixel tools on the stage: called once when the studio opens. */
export function installPixelTools(): void {
  if (installed) return;
  installed = true;
  for (const tool of ['pxpencil', 'pxeraser', 'pxline', 'pxbox', 'pxoval'] as const) toolHandlers.set(tool, dragHandlers(tool));
  toolHandlers.set('bucket', bucketHandlers);
  // A new project, or one opened: a drag in the hand belongs to the old one.
  getEngine().onProjectSwap.push(() => {
    if (drag !== null) endDrag(getEngine());
  });
}
