/**
 * PIXEL MODE's OUTLINE, REPLACE COLOUR and HUE, LIGHTNESS. The sums are in `pixel.ts`; here they land on the stage as ordinary pixel marks,
 * one undo step each (REPLACE COLOUR over every frame of a layer too). A selection keeps them inside it, and a locked layer refuses as the
 * pencil does.
 */
import { create } from 'zustand';
import { addPixelActions } from './actions';
import { getEngine, type AnimateEngine } from './engine';
import { copyRect, type PlanePatch } from './history';
import { paintPixelOp } from './paint';
import { CellSet, cellsToRuns, outlineCells, pixelHex, replaceMarks, runsBounds, shiftMarks, type ColourShift, type PixelMark } from './pixel';
import { pixelSelection } from './pixel-select';
import { commitMarks, planeBytes, targetFor } from './pixel-tools';
import { planeKey } from './planes';
import { addOp, findNode } from './project';
import { updateSettings, useStudio } from './store';
import type { PixelOp, Project } from './types';

type Effects = {
  /** REPLACE COLOUR's choices. `under` is the colour the pen was over when the panel was opened. */
  from: string;
  to: string;
  under: string | null;
  everyFrame: boolean;
  swatchToo: boolean;
  /** HUE, LIGHTNESS's three numbers. */
  shift: ColourShift;
};

const NO_SHIFT: ColourShift = { hue: 0, strength: 0, lightness: 0 };

export const useEffects = create<Effects>(() => ({ from: '#000000', to: '#ffffff', under: null, everyFrame: false, swatchToo: false, shift: NO_SHIFT }));

// ── OUTLINE ────────────────────────────────────────────────────────────────────────────────

export function outline(): void {
  const engine = getEngine();
  const target = targetFor(engine, false);
  if (target === null) return;
  const bytes = planeBytes(engine, target.node, target.plane);
  if (bytes === null) {
    engine.notify('ONE MOMENT');
    return;
  }
  const { width, height } = engine.project;
  const selection = pixelSelection();
  const drawn = selection === null ? bytes.some((v, i) => i % 4 === 3 && v >= 128) : [...selection.indexes].some((i) => bytes[i * 4 + 3] >= 128);
  if (!drawn) {
    engine.notify(selection === null ? 'NOTHING TO OUTLINE: THIS DRAWING IS EMPTY' : 'NOTHING TO OUTLINE IN THE SELECTION');
    return;
  }
  const t = useStudio.getState().settings.pixelTools;
  const cells = outlineCells(bytes, width, height, selection, { inside: t.outlineInside, joined: t.outlineJoined, tiled: engine.project.pixel?.tiled === true });
  if (cells.size === 0) {
    engine.notify('NO ROOM FOR A LINE THERE');
    return;
  }
  commitMarks(engine, target, 'OUTLINE', [{ colour: useStudio.getState().colour, runs: cellsToRuns(cells) }]);
}

function toggleOutline(which: 'outlineInside' | 'outlineJoined'): void {
  const { pixelTools } = useStudio.getState().settings;
  updateSettings({ pixelTools: { ...pixelTools, [which]: !pixelTools[which] } });
}

// ── REPLACE COLOUR ─────────────────────────────────────────────────────────────────────────

/** The colour of the pixel under the pen on the plane being drawn on, or null. */
function underThePen(engine: AnimateEngine): string | null {
  const { layerId, plane } = useStudio.getState();
  const node = findNode(engine.project, layerId);
  if (engine.hover === null || node === null) return null;
  const x = Math.floor(engine.hover.x);
  const y = Math.floor(engine.hover.y);
  const { width, height } = engine.project;
  if (x < 0 || y < 0 || x >= width || y >= height) return null;
  const bytes = planeBytes(engine, node, plane);
  return bytes === null ? null : pixelHex(bytes, width, x, y);
}

export function openReplace(): void {
  const engine = getEngine();
  if (useStudio.getState().panel === 'replace') {
    useStudio.setState({ panel: 'none' });
    return;
  }
  if (targetFor(engine, true) === null) return;
  const under = underThePen(engine);
  const { colour, colour2 } = useStudio.getState();
  useEffects.setState({ under, from: under ?? colour.toLowerCase(), to: colour2.toLowerCase() });
  useStudio.setState({ panel: 'replace', popup: null });
}

/** APPLY: every pixel of FROM becomes TO, on this drawing or on every drawing of this layer, in one undo step. */
export async function applyReplace(): Promise<void> {
  const engine = getEngine();
  const target = targetFor(engine, true);
  if (target === null) return;
  const { from, to, everyFrame, swatchToo } = useEffects.getState();
  if (from.toLowerCase() === to.toLowerCase()) {
    engine.notify('THOSE ARE THE SAME COLOUR');
    return;
  }
  const here = engine.celForDrawing(target.node);
  if (here === null) return;
  const ids = everyFrame ? [...new Set(target.node.cels.map((cel) => cel.drawingId))] : [here.drawingId];
  const generation = engine.swapCount;
  const before = engine.project;
  const pictures: { id: string; key: string; canvas: OffscreenCanvas }[] = [];
  for (const id of ids) {
    const key = planeKey(id, target.plane);
    // A drawing with nothing on this plane has nothing to replace.
    if ((before.drawings[id]?.planes[target.plane].length ?? 0) === 0) continue;
    pictures.push({ id, key, canvas: await engine.planes.open(key) });
  }
  // Waiting on storage: if anything changed meanwhile, do nothing rather than lay it on something else.
  if (generation !== engine.swapCount || engine.project !== before || engine.isBusy()) {
    engine.notify('ONE MOMENT, THEN APPLY AGAIN');
    return;
  }
  const { width, height } = before;
  const selection = pixelSelection();
  const patches: PlanePatch[] = [];
  let after: Project = before;
  let count = 0;
  const changed: string[] = [];
  for (const { id, key, canvas } of pictures) {
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (ctx === null) continue;
    const found = replaceMarks(ctx.getImageData(0, 0, width, height).data, width, height, selection, from, to);
    if (found.count === 0) continue;
    const bounds = runsBounds(found.marks.flatMap((mark) => mark.runs));
    if (bounds === null) continue;
    const ops = opsFor(found.marks, target.plane);
    if (engine.planes.peek(key) !== canvas) engine.planes.adopt(key, canvas);
    engine.planes.markDirty(key);
    const copyBefore = copyRect(canvas, bounds);
    for (const op of ops) paintPixelOp(ctx, op);
    patches.push({ key, rect: bounds, before: copyBefore, after: copyRect(canvas, bounds) });
    for (const op of ops) after = addOp(after, id, target.plane, op);
    count += found.count;
    changed.push(id);
  }
  if (count === 0) {
    engine.notify('NO PIXEL HAS THAT COLOUR');
    return;
  }
  if (swatchToo) after = { ...after, palette: after.palette.map((s) => (s.colour.toLowerCase() === from.toLowerCase() ? { ...s, colour: to.toLowerCase() } : s)) };
  engine.pushStep('REPLACE COLOUR', before, after, patches);
  engine.paintNow();
  for (const id of changed) engine.afterStroke(target.node.id, id, target.plane);
  useStudio.setState({ panel: 'none' });
  engine.notify(`${count} PIXEL${count === 1 ? '' : 'S'} CHANGED${changed.length > 1 ? ` ON ${changed.length} DRAWINGS` : ''}`);
}

let opCount = 0;
function opsFor(marks: PixelMark[], plane: PixelOp['plane']): PixelOp[] {
  return marks.map((mark) => ({ kind: 'pixel', id: `fx_${Date.now().toString(36)}${(opCount++).toString(36)}`, plane, colour: mark.colour, runs: mark.runs }));
}

// ── HUE, LIGHTNESS ─────────────────────────────────────────────────────────────────────────

/** The preview standing in the stage's picture, so it can be taken away again without touching anyone else's. */
let preview: Map<string, OffscreenCanvas> | null = null;
let previewSelection: CellSet | null = null;

export function stopPreview(): void {
  const engine = getEngine();
  if (preview === null) return;
  if (engine.previewOverrides === preview) engine.previewOverrides = null;
  preview = null;
  engine.invalidate();
}

/** Shows what APPLY would do, on the sheet, leaving the drawing itself alone. */
export function showPreview(): void {
  const engine = getEngine();
  const { panel, layerId, plane, playing } = useStudio.getState();
  const node = findNode(engine.project, layerId);
  const cel = node === null ? null : engine.celForDrawing(node);
  if (panel !== 'hue' || playing || node === null || cel === null || engine.refusal(node, plane) !== null) {
    stopPreview();
    return;
  }
  const key = planeKey(cel.drawingId, plane);
  const base = engine.planes.openNow(key);
  const bytes = planeBytes(engine, node, plane);
  if (base === null || bytes === null) {
    // The picture is still coming from storage: show it as it is, and the preview when it arrives.
    stopPreview();
    void engine.planes.open(key).then(showPreview);
    return;
  }
  const { width, height } = engine.project;
  previewSelection = pixelSelection();
  const canvas = new OffscreenCanvas(width, height);
  const ctx = canvas.getContext('2d');
  if (ctx === null) return;
  ctx.drawImage(base, 0, 0);
  for (const op of opsFor(shiftMarks(bytes, width, height, previewSelection, useEffects.getState().shift).marks, plane)) paintPixelOp(ctx, op);
  preview = new Map([[key, canvas]]);
  engine.previewOverrides = preview;
  engine.paintNow();
}

export function setShift(change: Partial<ColourShift>): void {
  const limit = (v: number, most: number) => (Number.isFinite(v) ? Math.max(-most, Math.min(most, Math.round(v))) : 0);
  const next = { ...useEffects.getState().shift, ...change };
  useEffects.setState({ shift: { hue: limit(next.hue, 180), strength: limit(next.strength, 100), lightness: limit(next.lightness, 100) } });
  showPreview();
}

export function openHue(): void {
  const engine = getEngine();
  if (useStudio.getState().panel === 'hue') {
    useStudio.setState({ panel: 'none' });
    return;
  }
  if (targetFor(engine, true) === null) return;
  useEffects.setState({ shift: NO_SHIFT });
  useStudio.setState({ panel: 'hue', popup: null });
}

/** APPLY: the shift laid as one undo step. */
export function applyShift(): void {
  const engine = getEngine();
  stopPreview();
  const target = targetFor(engine, true);
  if (target === null) return;
  const bytes = planeBytes(engine, target.node, target.plane);
  if (bytes === null) {
    engine.notify('ONE MOMENT');
    return;
  }
  const { width, height } = engine.project;
  const found = shiftMarks(bytes, width, height, pixelSelection(), useEffects.getState().shift);
  useStudio.setState({ panel: 'none' });
  if (found.count === 0) {
    engine.notify('NOTHING CHANGED');
    return;
  }
  commitMarks(engine, target, 'HUE, LIGHTNESS', found.marks, () => engine.notify(`${found.count} PIXEL${found.count === 1 ? '' : 'S'} CHANGED`));
}

// ── the keys ───────────────────────────────────────────────────────────────────────────────

let installed = false;

/** Called once when the studio opens, after the selection. */
export function installPixelEffects(): void {
  if (installed) return;
  installed = true;
  const engine = getEngine();
  const px = (run: () => void) => () => {
    if (engine.isPixel) run();
  };
  addPixelActions([
    { id: 'px.outline', label: 'OUTLINE', group: 'PIXEL EFFECTS', key: 'shift+p', run: px(outline) },
    {
      id: 'px.outline.side',
      get label() {
        return `OUTLINE GOES: ${useStudio.getState().settings.pixelTools.outlineInside ? 'INSIDE' : 'OUTSIDE'}`;
      },
      group: 'PIXEL EFFECTS',
      key: '',
      run: px(() => toggleOutline('outlineInside')),
    },
    {
      id: 'px.outline.corners',
      get label() {
        return `OUTLINE CORNERS: ${useStudio.getState().settings.pixelTools.outlineJoined ? 'JOINED' : 'OPEN'}`;
      },
      group: 'PIXEL EFFECTS',
      key: '',
      run: px(() => toggleOutline('outlineJoined')),
    },
    { id: 'px.replace', label: 'REPLACE COLOUR', group: 'PIXEL EFFECTS', key: 'shift+c', run: px(openReplace) },
    { id: 'px.hue', label: 'HUE, LIGHTNESS', group: 'PIXEL EFFECTS', key: 'ctrl+u', run: px(openHue) },
  ]);
  // The preview follows the drawing it stands in for, and goes with its panel.
  useStudio.subscribe((state, previous) => {
    if (previous.panel === 'hue' && state.panel !== 'hue') stopPreview();
    else if (state.panel === 'hue' && (previous.panel !== 'hue' || state.project !== previous.project || state.frame !== previous.frame || state.layerId !== previous.layerId || state.playing !== previous.playing)) showPreview();
  });
  // A new selection while the panel is open moves the preview with it (the selection isn't in the store).
  engine.uiPainters.push(() => {
    if (useStudio.getState().panel === 'hue' && pixelSelection() !== previewSelection) {
      previewSelection = pixelSelection();
      queueMicrotask(showPreview);
    }
  });
  engine.onProjectSwap.push(() => {
    stopPreview();
    const { panel } = useStudio.getState();
    if (panel === 'hue' || panel === 'replace') useStudio.setState({ panel: 'none' });
  });
}
