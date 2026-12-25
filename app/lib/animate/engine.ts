/**
 * The animator's engine: the sheet on screen, the live stroke, undo, saving. One per page visit's worth of browser tab, kept when the
 * person goes to another page and comes back, so their work and undo are still there.
 *
 * The screen is four canvases stacked. `below` holds the frame up to the plane being drawn on, `live` the stroke in progress, `above` the
 * rest of the frame, `ui` the marks over the drawing. A stroke only ever redraws `live`, however many layers there are, and it sits in its
 * true place in the stack (a colour stroke shows under the lines while it's being drawn).
 */
import { AsepriteRefusal, ASE_LIMITS, asepriteProject, looksLikeAseprite, readAseprite } from './aseprite-file';
import { BRUSH_SHAPES, MAX_BRUSH_SIZE, MIN_BRUSH_SIZE, Stabiliser, applyCurve, tiltPressure, type Rect } from './brushes';
import { PIXEL_AXIS, PIXEL_CHECKER, PIXEL_GRID, PIXEL_TILE_GRID, SAFE_AREA } from './colours';
import { composite } from './composite';
import { copyRect, History, restoreRect, type HistoryStep, type PlanePatch } from './history';
import { forgetFullPen, fullPenDown } from './full-screen';
import { restBackground } from './rest';
import { fillStroke, paintPixelOp, paintStroke, strokeBounds, type PaintMask } from './paint';
import { dabCells, fitZoom, GRID_FROM_ZOOM, mirrorCell, snapZoom, stepZoom, type PixelMark } from './pixel';
import { copySize, planeMarks, shrinkHard } from './pixel-export';
import { planeFile, planeKey, PlaneStore } from './planes';
import { addDrawing, addOp, celAt, createPixelProject, createProject, findNode, firstLayer, neighbourFrame } from './project';
import { lastUsedPalette } from './palette-library';
import { assetIdsOf, buildProjectFile, FILE_EXTENSION, readProjectFile, safeFileName, saveBlobAs } from './project-file';
import { askToKeepStorage, deleteProjectData, getMeta, listProjects, listFiles, loadProjectData, readFile, saveProjectData, setMeta, writeFile, deleteFile, type ProjectListing } from './storage';
import { isPixelTool, saveSettings, useStudio, type ToolId } from './store';
import { isFigure, liveBehaviours, smartsForStroke, tagBehaviours } from './tags';
import type { BrushId, Cel, Drawing, LayerNode, PixelOp, PlaneName, PlaneOp, Project, Stroke, StrokePoint } from './types';

export type StageCanvases = { root: HTMLElement; below: HTMLCanvasElement; live: HTMLCanvasElement; above: HTMLCanvasElement; ui: HTMLCanvasElement };

export type View = { zoom: number; x: number; y: number; rot: number; flip: boolean };

const MIN_ZOOM = 0.05;
const MAX_ZOOM = 32;
const VERSION_EVERY_MS = 5 * 60 * 1000;

function newProjectId(): string {
  return `p_${Date.now().toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`;
}

/** A stroke in the hand: what `live` is drawing. */
export type LiveStroke = {
  layerId: string;
  plane: PlaneName;
  stroke: Stroke;
  /** Points the browser predicts the pen will reach, drawn but never kept. */
  predicted: StrokePoint[];
  stabiliser: Stabiliser;
  /** Where the pen really is: the line trails it and catches up here when the pen lifts. */
  lastRaw: StrokePoint;
  /** This stroke, an eraser on a Figure with Protect Lines off, cuts the lines as well. */
  reachesLines: boolean;
  mask: PaintMask | null;
  /** The plane being cut live, for an eraser. */
  working: OffscreenCanvas | null;
  workingKey: string | null;
};

export class AnimateEngine {
  planes: PlaneStore;
  history = new History();
  view: View = { zoom: 1, x: 0, y: 0, rot: 0, flip: false };
  stage: StageCanvases | null = null;
  live: LiveStroke | null = null;
  hover: { x: number; y: number } | null = null;

  private needsPaint = false;
  private rafId = 0;
  private dpr = 1;
  private resizeObserver: ResizeObserver | null = null;
  private lastSaved: Project | null = null;
  private autosaveTimer: ReturnType<typeof setInterval> | null = null;
  private lastCommit = 0;
  /** Undo and anything else that has to wait for storage run one at a time. */
  private queue: Promise<void> = Promise.resolve();
  private queuedJobs = 0;
  /** Goes up with every project swap: work that was waiting on storage checks it, so it can't land in the wrong project. */
  private generation = 0;
  /** PIXEL MODE's settings (slot, symmetry, tiled...) as they were when it was switched off, so switching it back on restores them. */
  private keptPixel: { projectId: string; pixel: NonNullable<Project['pixel']> } | null = null;
  private saveJob: Promise<void> | null = null;
  private started: Promise<void> | null = null;
  /** Marks over the drawing that other modules add (selection, closures, fill preview). */
  uiPainters: ((ctx: CanvasRenderingContext2D) => void)[] = [];
  /** Told when a project is swapped in. */
  onProjectSwap: (() => void)[] = [];

  constructor() {
    const project = useStudio.getState().project;
    this.planes = this.storeFor(project);
  }

  // ── small helpers ──────────────────────────────────────────────────────────────────────

  get project(): Project {
    return useStudio.getState().project;
  }

  get frame(): number {
    return useStudio.getState().frame;
  }

  get activeLayer(): LayerNode | null {
    const state = useStudio.getState();
    return findNode(state.project, state.layerId);
  }

  notify(text: string, fault = false): void {
    useStudio.setState({ notice: { text, fault } });
  }

  private storeFor(project: Project): PlaneStore {
    return new PlaneStore(
      project.id,
      project.width,
      project.height,
      () => this.invalidate(),
      (key) => this.isPlaneStored(key),
      (key, canvas) => this.rebuildPlane(key, canvas),
    );
  }

  private isPlaneStored(key: string): boolean {
    const [drawingId, plane] = key.split('.') as [string, PlaneName];
    return (this.project.drawings[drawingId]?.planes[plane]?.length ?? 0) > 0;
  }

  /** A plane's picture is missing from storage: draw it again from what it remembers. */
  private async rebuildPlane(key: string, canvas: OffscreenCanvas): Promise<boolean> {
    const [drawingId, plane] = key.split('.') as [string, PlaneName];
    const ops = this.project.drawings[drawingId]?.planes[plane];
    if (ops === undefined || ops.length === 0) return false;
    const done = (await this.beforeRebuild?.(drawingId, plane)) ?? null;
    this.replayOps(canvas, ops);
    done?.();
    return true;
  }

  /** Set by the smart module: gets ready to replay a plane, and says how to finish. */
  beforeRebuild: ((drawingId: string, plane: PlaneName) => Promise<(() => void) | null>) | null = null;
  /** Told when nothing is waiting in the undo queue any more. */
  onIdle: (() => void) | null = null;

  /** A stroke is in the hand, or an undo is waiting on a picture: not a moment to change a plane behind them. */
  isBusy(): boolean {
    return this.live !== null || this.queuedJobs > 0 || useStudio.getState().exportProgress !== null;
  }

  get swapCount(): number {
    return this.generation;
  }

  /** Lay a list of operations onto a blank plane. Smart operations go through `maskForOp` (set by the smart module). */
  maskForOp: (op: PlaneOp) => PaintMask | null = () => null;
  /** Operations other than strokes are drawn by whoever knows how (fills: smart module; moves: selection module). */
  opPainters: Partial<Record<PlaneOp['kind'], (ctx: OffscreenCanvasRenderingContext2D, op: PlaneOp) => void>> = {};

  replayOps(canvas: OffscreenCanvas, ops: PlaneOp[]): void {
    const ctx = canvas.getContext('2d');
    if (ctx === null) return;
    for (const op of ops) {
      if (op.kind === 'stroke') {
        const bounds = strokeBounds(op, canvas.width, canvas.height);
        if (bounds !== null) paintStroke(ctx, op, bounds, this.maskForOp(op));
      } else if (op.kind === 'clear') {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      } else if (op.kind === 'pixel') {
        paintPixelOp(ctx, op);
      } else {
        this.opPainters[op.kind]?.(ctx, op);
      }
    }
  }

  /** A project's next state. Every change the person makes goes through `edit` or a stroke's commit, so every change can be undone. */
  setProject(project: Project): void {
    useStudio.setState({ project, fileDirty: true, saveState: 'waiting', canUndo: this.history.canUndo, canRedo: this.history.canRedo });
    this.invalidate();
  }

  /** A change to the project's data with no pictures involved. */
  edit(label: string, change: (project: Project) => Project): void {
    if (this.queuedJobs > 0) {
      this.inQueue(async () => this.edit(label, change));
      return;
    }
    const before = this.project;
    const after = change(before);
    if (after === before) return;
    this.history.push({ label, before, after, patches: [], frame: this.frame, layerId: useStudio.getState().layerId });
    this.setProject(after);
  }

  /** Each project a tweak was made on, with that tweak and what it became. */
  private tweaked = new WeakMap<Project, { change: (project: Project) => Project; after: Project }>();

  /**
   * A setting on the project that undo shouldn't step through (a slider's every value), still saved. The steps already held take it too, so
   * undo and redo leave it alone: `change` is also run on older and undone projects, and must do nothing where what it sets isn't there.
   */
  tweak(change: (project: Project) => Project): void {
    const before = this.project;
    const after = change(before);
    if (after === before) return;
    this.tweaked.set(before, { change, after });
    this.history.carry(change);
    this.setProject(after);
  }

  /** A change the caller has already painted: its patches and new project make one undo step. */
  pushStep(label: string, from: Project, to: Project, patches: PlanePatch[]): void {
    // A picture can take a moment to load: a setting changed between the pen lifting and this landing is kept too.
    let [before, after] = [from, to];
    for (let late = this.tweaked.get(from); late !== undefined; late = this.tweaked.get(late.after)) {
      before = late.change(before);
      after = late.change(after);
    }
    this.history.push({ label, before, after, patches, frame: this.frame, layerId: useStudio.getState().layerId });
    this.setProject(after);
  }

  // ── starting up ────────────────────────────────────────────────────────────────────────

  start(): Promise<void> {
    if (this.started !== null) return this.started;
    this.started = (async () => {
      void askToKeepStorage();
      let project: Project | null = null;
      try {
        const id = await getMeta<string>('current');
        if (id !== null) project = await loadProjectData(id);
      } catch {
        this.notify('THIS BROWSER WILL NOT KEEP YOUR WORK. SAVE TO A FILE.', true);
      }
      this.swapProject(project ?? createProject(newProjectId()));
      useStudio.setState({ ready: true, fileDirty: false });
      this.startAutosave();
    })();
    return this.started;
  }

  swapProject(project: Project, keepFrame = false): void {
    this.cancelStroke();
    this.generation += 1;
    this.history.clear();
    // The old store is simply let go: a save still running on it finishes on it.
    this.planes = this.storeFor(project);
    const layer = firstLayer(project);
    // A pixel project takes up the pixel pencil; an ordinary one puts the pixel tools down for ink.
    const { tool } = useStudio.getState();
    const pixel = project.pixel !== undefined;
    const keepsTool = tool === 'pick' || tool === 'hand' || isPixelTool(tool) === pixel;
    this.checkerTile = null;
    useStudio.setState({
      tool: keepsTool ? tool : pixel ? 'pxpencil' : 'ink',
      project,
      frame: keepFrame ? this.frame : 0,
      layerId: layer?.id ?? '',
      plane: 'line',
      canUndo: false,
      canRedo: false,
      saveState: 'saved',
      fileDirty: false,
      notice: null,
      hasSelection: false,
      selectedStrokes: 0,
      openedNotes: [],
      startOpen: false,
    });
    this.lastSaved = project;
    for (const told of this.onProjectSwap) told();
    this.fitView();
    this.invalidate();
  }

  // ── the stage ──────────────────────────────────────────────────────────────────────────

  attach(stage: StageCanvases): void {
    this.stage = stage;
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(stage.root);
    this.resize();
    this.fitView();
  }

  detach(): void {
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
    this.stage = null;
    this.penInHand = false;
    forgetFullPen();
    restBackground('pen', false);
    this.refitOwed = false;
    cancelAnimationFrame(this.rafId);
    this.needsPaint = false;
  }

  private contexts = new Map<HTMLCanvasElement, CanvasRenderingContext2D>();

  /**
   * Never asks for `desynchronized` (low latency): on Windows with a graphics card the browser lays such a canvas on the screen by itself,
   * and a see-through one under other things comes out solid black over the whole sheet (Luke, 2026-12-23: "when i drew the whole thing just
   * went black"). The browser's own screenshots don't show it; `scripts/drive-animate-black.cjs` photographs the screen.
   */
  private ctxOf(canvas: HTMLCanvasElement): CanvasRenderingContext2D | null {
    let ctx = this.contexts.get(canvas) ?? null;
    if (ctx === null) {
      ctx = canvas.getContext('2d');
      if (ctx !== null) this.contexts.set(canvas, ctx);
    }
    return ctx;
  }

  private resize(): void {
    const stage = this.stage;
    if (stage === null) return;
    const box = stage.root.getBoundingClientRect();
    this.dpr = window.devicePixelRatio || 1;
    // As the browser puts it on the screen: from the screen pixel its left edge falls on to the one its right edge does. Its width alone is up
    // to a pixel out at 80% zoom, and a canvas a pixel out is stretched to fit, which blurs every drawing pixel.
    const w = Math.max(1, Math.round(box.right * this.dpr) - Math.round(box.left * this.dpr));
    const h = Math.max(1, Math.round(box.bottom * this.dpr) - Math.round(box.top * this.dpr));
    for (const canvas of [stage.below, stage.live, stage.above, stage.ui]) {
      if (canvas.width !== w) canvas.width = w;
      if (canvas.height !== h) canvas.height = h;
    }
    if (this.penInHand || this.live !== null) {
      // Nothing moves the sheet while a mark is being drawn: it is shown again as it was, and the sheet takes its new room once the pen lifts.
      this.refitOwed = true;
      this.paintNow();
      if (this.live !== null) this.drawLive();
      else if (this.liveMarks !== null) this.drawLiveMarks(this.liveMarks);
      return;
    }
    // Until the person has moved the view themselves, the sheet stays fitted to whatever room it has (a fold-out opening, the window resized).
    if (!this.viewMoved) this.fitView();
    else if (this.isPixel) {
      // The page was zoomed with the sheet moved by hand: back onto a whole step, and whole screen pixels, about the middle.
      const zoom = snapZoom(this.view.zoom, this.dpr);
      if (Math.abs(zoom - this.view.zoom) > 1e-6) this.aroundCentre(() => (this.view.zoom = zoom));
      else this.afterViewChange();
    }
    this.paintNow();
  }

  private penInHand = false;
  private refitOwed = false;

  /** Told by the pen: a mark or a tool's drag is under way, or over. */
  setPenInHand(on: boolean): void {
    this.penInHand = on;
    if (!on) this.settleView();
    fullPenDown(on);
    restBackground('pen', on);
  }

  /** A mark or a tool's drag is under the pen now. */
  get marking(): boolean {
    return this.penInHand || this.live !== null;
  }

  /** The window changed size during a mark: the sheet takes its new room now that the mark has landed. */
  private settleView(): void {
    if (!this.refitOwed || this.penInHand || this.live !== null) return;
    this.refitOwed = false;
    this.resize();
  }

  stageSize(): { w: number; h: number } {
    const box = this.stage?.root.getBoundingClientRect();
    return { w: box?.width ?? 1, h: box?.height ?? 1 };
  }

  /** A PIXEL project (SPEC-pixel-mode.md): whole-step zoom, no smoothing, a checkerboard and a grid. */
  get isPixel(): boolean {
    return this.project.pixel !== undefined;
  }

  fitView(): void {
    const { w, h } = this.stageSize();
    const { width, height } = this.project;
    const zoom = this.isPixel ? fitZoom(w, h, width, height, this.dpr) : Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Math.min((w - 8) / width, (h - 8) / height)));
    this.view = { zoom, rot: 0, flip: false, x: 0, y: 0 };
    this.viewMoved = false;
    this.centreSheet();
    this.afterViewChange();
  }

  /** Put the sheet's middle in the stage's middle, whatever the turn. */
  private centreSheet(): void {
    const { w, h } = this.stageSize();
    const m = this.viewMatrix(false);
    const p = m.transformPoint(new DOMPoint(this.project.width / 2, this.project.height / 2));
    this.view.x += w / 2 - p.x;
    this.view.y += h / 2 - p.y;
  }

  viewMatrix(withDpr = true): DOMMatrix {
    const { zoom, x, y, rot, flip } = this.view;
    const m = new DOMMatrix();
    if (withDpr) m.scaleSelf(this.dpr, this.dpr);
    m.translateSelf(x, y);
    m.rotateSelf(rot);
    m.scaleSelf(flip ? -zoom : zoom, zoom);
    return m;
  }

  /** A point on screen (relative to the stage), in sheet pixels. */
  toSheet(px: number, py: number): { x: number; y: number } {
    const p = this.viewMatrix(false).inverse().transformPoint(new DOMPoint(px, py));
    return { x: p.x, y: p.y };
  }

  private afterViewChange(): void {
    // A pixel sheet sits on whole device pixels, so every drawing pixel is the same whole number of screen pixels wide.
    if (this.isPixel && this.view.rot === 0) {
      this.view.x = Math.round(this.view.x * this.dpr) / this.dpr;
      this.view.y = Math.round(this.view.y * this.dpr) / this.dpr;
    }
    // A pixel sheet's zoom is its step, in screen pixels a drawing pixel; a drawing's is the page's own.
    useStudio.setState({ zoomPercent: Math.round(this.view.zoom * (this.isPixel ? this.dpr : 1) * 100) });
    this.invalidate();
  }

  /** A pinch's small steps add up here until they reach the next whole zoom step. */
  private pixelZoomWanted = 0;

  /** The zoom a pixel sheet moves to: a wheel notch or a key is one whole step; a pinch steps when it has gathered enough. */
  private pixelZoom(factor: number): number {
    // Under one screen pixel a drawing pixel only for a sheet too big to fit at one: whole rows of the drawing wouldn't show.
    const { w, h } = this.stageSize();
    const lowest = Math.min(1 / this.dpr, fitZoom(w, h, this.project.width, this.project.height, this.dpr));
    return Math.max(lowest, this.pixelStep(factor));
  }

  private pixelStep(factor: number): number {
    const zoom = this.view.zoom;
    if (Math.abs(factor - 1) >= 0.1) {
      this.pixelZoomWanted = 0;
      return stepZoom(zoom, factor > 1 ? 1 : -1, this.dpr);
    }
    this.pixelZoomWanted = (this.pixelZoomWanted > 0 ? this.pixelZoomWanted : zoom) * factor;
    const up = stepZoom(zoom, 1, this.dpr);
    const down = stepZoom(zoom, -1, this.dpr);
    if (this.pixelZoomWanted >= up && up !== zoom) return up;
    if (this.pixelZoomWanted <= down && down !== zoom) return down;
    return zoom;
  }

  private viewMoved = false;

  panBy(dx: number, dy: number): void {
    this.viewMoved = true;
    this.view.x += dx;
    this.view.y += dy;
    this.afterViewChange();
  }

  zoomAt(factor: number, px?: number, py?: number): void {
    this.viewMoved = true;
    const { w, h } = this.stageSize();
    const sx = px ?? w / 2;
    const sy = py ?? h / 2;
    const held = this.toSheet(sx, sy);
    this.view.zoom = this.isPixel ? this.pixelZoom(factor) : Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, this.view.zoom * factor));
    const moved = this.viewMatrix(false).transformPoint(new DOMPoint(held.x, held.y));
    this.view.x += sx - moved.x;
    this.view.y += sy - moved.y;
    this.afterViewChange();
  }

  /** Turn or mirror the view (never the drawing) about the stage's middle. */
  private aroundCentre(change: () => void): void {
    this.viewMoved = true;
    const { w, h } = this.stageSize();
    const held = this.toSheet(w / 2, h / 2);
    change();
    const moved = this.viewMatrix(false).transformPoint(new DOMPoint(held.x, held.y));
    this.view.x += w / 2 - moved.x;
    this.view.y += h / 2 - moved.y;
    this.afterViewChange();
  }

  rotateBy(degrees: number): void {
    this.aroundCentre(() => {
      this.view.rot = (this.view.rot + degrees) % 360;
    });
  }

  flipView(): void {
    this.aroundCentre(() => {
      this.view.flip = !this.view.flip;
    });
  }

  invalidate(): void {
    if (this.stage === null || this.needsPaint) return;
    this.needsPaint = true;
    this.rafId = requestAnimationFrame(() => this.paintNow());
  }

  /** Hand this a playback picture and the stage shows it instead of building the frame. */
  playbackPicture: ImageBitmap | null = null;
  /** Working copies shown in place of planes while a selection is dragged. */
  previewOverrides: Map<string, OffscreenCanvas> | null = null;
  /** Told after a selection's move lands (the smart module re-reads the lines). */
  afterMove: (() => void) | null = null;
  onionShift: ((celId: string) => DOMMatrixReadOnly | null) | null = null;

  /** TILED (push 3): the pixel sheet is shown 3 by 3, the real one in the middle. */
  get isTiled(): boolean {
    return this.project.pixel?.tiled === true;
  }

  /** Where the copies sit round the real sheet when TILED, in sheet pixels; just the sheet otherwise. */
  tileOffsets(): [number, number][] {
    if (!this.isTiled) return [[0, 0]];
    const { width: w, height: h } = this.project;
    const out: [number, number][] = [];
    for (const dy of [-h, 0, h]) for (const dx of [-w, 0, w]) out.push([dx, dy]);
    return out;
  }

  private prepare(ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement): void {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const m = this.viewMatrix();
    ctx.setTransform(m.a, m.b, m.c, m.d, m.e, m.f);
    ctx.imageSmoothingEnabled = !this.isPixel && this.view.zoom < 2;
    ctx.beginPath();
    const { width: w, height: h } = this.project;
    if (this.isTiled) ctx.rect(-w, -h, w * 3, h * 3);
    else ctx.rect(0, 0, w, h);
    ctx.clip();
  }

  paintNow(): void {
    this.needsPaint = false;
    const stage = this.stage;
    if (stage === null) return;
    this.paintBelow();
    this.paintAbove();
    this.paintUi();
  }

  private compositeOptions(part: 'all' | 'below' | 'above') {
    const state = useStudio.getState();
    return {
      project: state.project,
      frame: state.frame,
      planes: (key: string) => this.previewOverrides?.get(key) ?? this.planes.peek(key),
      activeLayerId: state.layerId,
      showOnion: !state.playing,
      lightTable: state.lightTable,
      part,
      split: part === 'all' || this.live === null ? undefined : { layerId: this.live.layerId, plane: this.live.plane },
      override: this.live?.working != null && this.live.workingKey !== null ? { key: this.live.workingKey, canvas: this.live.working } : null,
      onionShift: this.onionShift,
    };
  }

  paintBelow(): void {
    const stage = this.stage;
    if (stage === null) return;
    const ctx = this.ctxOf(stage.below);
    if (ctx === null) return;
    ctx.save();
    this.prepare(ctx, stage.below);
    // TILED draws the sheet nine times; otherwise this runs once, at the sheet.
    for (const [dx, dy] of this.tileOffsets()) {
      ctx.save();
      ctx.translate(dx, dy);
      if (this.isPixel) this.paintChecker(ctx);
      else {
        ctx.fillStyle = this.project.background;
        ctx.fillRect(0, 0, this.project.width, this.project.height);
      }
      if (this.playbackPicture !== null) {
        ctx.drawImage(this.playbackPicture, 0, 0, this.project.width, this.project.height);
      } else {
        composite(ctx, this.compositeOptions(this.live === null ? 'all' : 'below'));
      }
      ctx.restore();
    }
    ctx.restore();
  }

  private checkerTile: { cell: number; pattern: CanvasPattern } | null = null;

  /**
   * A pixel sheet's see-through checkerboard: a repeating two-grey tile (a pattern, allowed by the art rule). Its squares are a whole
   * number of drawing pixels, about 8 screen pixels across, so they never fall between pixels.
   */
  private paintChecker(ctx: CanvasRenderingContext2D): void {
    const cell = Math.max(1, 2 ** Math.round(Math.log2(Math.max(1, 8 / this.view.zoom))));
    if (this.checkerTile?.cell !== cell) {
      const tile = document.createElement('canvas');
      tile.width = cell * 2;
      tile.height = cell * 2;
      const t = tile.getContext('2d');
      if (t === null) return;
      t.fillStyle = PIXEL_CHECKER[0];
      t.fillRect(0, 0, cell * 2, cell * 2);
      t.fillStyle = PIXEL_CHECKER[1];
      t.fillRect(cell, 0, cell, cell);
      t.fillRect(0, cell, cell, cell);
      const pattern = ctx.createPattern(tile, 'repeat');
      if (pattern === null) return;
      this.checkerTile = { cell, pattern };
    }
    ctx.fillStyle = this.checkerTile.pattern;
    ctx.fillRect(0, 0, this.project.width, this.project.height);
  }

  /** The pixel grid (one line a drawing pixel, from 4x) and the tile grid (every `tileGrid` pixels), each line exactly one screen pixel. */
  private paintPixelGrid(ctx: CanvasRenderingContext2D): void {
    const { width, height, pixel } = this.project;
    if (pixel === undefined) return;
    const thin = 1 / (this.view.zoom * this.dpr);
    // A line's middle is the middle of a screen pixel, or it would be two pale pixels wide.
    const mid = thin / 2;
    const lines = (step: number, colour: string) => {
      ctx.beginPath();
      for (let x = step; x < width; x += step) {
        ctx.moveTo(x + mid, 0);
        ctx.lineTo(x + mid, height);
      }
      for (let y = step; y < height; y += step) {
        ctx.moveTo(0, y + mid);
        ctx.lineTo(width, y + mid);
      }
      ctx.lineWidth = thin;
      ctx.strokeStyle = colour;
      ctx.stroke();
    };
    ctx.save();
    if (this.view.zoom * this.dpr >= GRID_FROM_ZOOM - 1e-6) lines(1, PIXEL_GRID);
    if (pixel.tileGrid > 0) lines(pixel.tileGrid, PIXEL_TILE_GRID);
    // TILED: the real sheet's edge, so the copies round it read as copies.
    if (pixel.tiled === true) {
      ctx.lineWidth = thin * 2;
      ctx.strokeStyle = PIXEL_TILE_GRID;
      ctx.strokeRect(0, 0, width, height);
    }
    // SYMMETRY: the mirror lines, dotted, across the sheet.
    const s = pixel.symmetry;
    if (s !== undefined) {
      const ax = (pixel.axisX2 ?? width) / 2;
      const ay = (pixel.axisY2 ?? height) / 2;
      ctx.beginPath();
      if (s === 'x' || s === 'both') {
        ctx.moveTo(ax, 0);
        ctx.lineTo(ax, height);
      }
      if (s === 'y' || s === 'both') {
        ctx.moveTo(0, ay);
        ctx.lineTo(width, ay);
      }
      ctx.lineWidth = thin * 2;
      ctx.setLineDash([thin * 4, thin * 4]);
      ctx.strokeStyle = PIXEL_AXIS;
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();
  }

  /** The pixel cursor: a box round the cells the tool would lay at the pen, white then black so it shows on any colour. */
  private paintPixelBox(ctx: CanvasRenderingContext2D, tool: ToolId): void {
    if (this.hover === null) return;
    const { pixelTools } = useStudio.getState().settings;
    const cx = Math.floor(this.hover.x);
    const cy = Math.floor(this.hover.y);
    const brushed = tool === 'pxpencil' || tool === 'pxeraser' || tool === 'pxshade';
    const cells = brushed ? dabCells(cx, cy, pixelTools.size, pixelTools.shape) : [[cx, cy] as [number, number]];
    let x0 = Infinity;
    let y0 = Infinity;
    let x1 = -Infinity;
    let y1 = -Infinity;
    for (const [x, y] of cells) {
      x0 = Math.min(x0, x);
      y0 = Math.min(y0, y);
      x1 = Math.max(x1, x + 1);
      y1 = Math.max(y1, y + 1);
    }
    const thick = (useStudio.getState().settings.cursorScale * 1.5) / this.view.zoom;
    ctx.lineWidth = thick;
    // With SYMMETRY on, a box at each twin too: where the mirrored mark will land.
    const pixel = this.project.pixel;
    const place = { symmetry: pixel?.symmetry ?? null, axisX2: pixel?.axisX2 ?? this.project.width, axisY2: pixel?.axisY2 ?? this.project.height, tiled: false };
    const corners = mirrorCell(x0, y0, place);
    const ends = mirrorCell(x1 - 1, y1 - 1, place);
    corners.forEach(([ax, ay], i) => {
      const [bx, by] = ends[i];
      const left = Math.min(ax, bx);
      const top = Math.min(ay, by);
      const w = Math.abs(bx - ax) + 1;
      const h = Math.abs(by - ay) + 1;
      ctx.strokeStyle = '#ffffff';
      ctx.strokeRect(left - thick, top - thick, w + thick * 2, h + thick * 2);
      ctx.strokeStyle = '#000000';
      ctx.strokeRect(left, top, w, h);
    });
  }

  /** A pixel tool's mark while the pen is down, drawn on `live` in sheet pixels; null wipes it. */
  drawLiveRuns(runs: number[] | null, colour: string): void {
    this.drawLiveMarks(runs === null ? null : [{ colour, runs }]);
  }

  /** The pixel marks now on `live`, to draw them again if the window changes size under them. */
  private liveMarks: PixelMark[] | null = null;

  /** Several pixel marks while the pen is down (DITHER's two colours), on every copy when TILED; null wipes them. */
  drawLiveMarks(marks: PixelMark[] | null): void {
    this.liveMarks = marks;
    const stage = this.stage;
    if (stage === null) return;
    const ctx = this.ctxOf(stage.live);
    if (ctx === null) return;
    if (marks === null) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, stage.live.width, stage.live.height);
      return;
    }
    ctx.save();
    this.prepare(ctx, stage.live);
    for (const [dx, dy] of this.tileOffsets()) {
      for (const { colour, runs } of marks) {
        ctx.fillStyle = colour;
        for (let i = 0; i + 2 < runs.length; i += 3) ctx.fillRect(runs[i + 1] + dx, runs[i] + dy, runs[i + 2] - runs[i + 1] + 1, 1);
      }
    }
    ctx.restore();
  }

  private aboveHasPaint = false;

  paintAbove(): void {
    const stage = this.stage;
    if (stage === null) return;
    const ctx = this.ctxOf(stage.above);
    if (ctx === null) return;
    if (this.live === null) {
      if (this.aboveHasPaint) {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, stage.above.width, stage.above.height);
        this.aboveHasPaint = false;
      }
      stage.above.style.visibility = 'hidden';
      return;
    }
    ctx.save();
    this.prepare(ctx, stage.above);
    composite(ctx, this.compositeOptions('above'));
    ctx.restore();
    this.aboveHasPaint = true;
    stage.above.style.visibility = 'visible';
  }

  paintUi(): void {
    const stage = this.stage;
    if (stage === null) return;
    const ctx = this.ctxOf(stage.ui);
    if (ctx === null) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, stage.ui.width, stage.ui.height);
    // Hidden during a stroke: the ring and the grid would only be in the way of the mark.
    stage.ui.style.visibility = this.live === null ? 'visible' : 'hidden';
    if (this.live !== null) return;
    const m = this.viewMatrix();
    ctx.setTransform(m.a, m.b, m.c, m.d, m.e, m.f);
    if (this.project.safeArea) this.paintSafeArea(ctx);
    if (this.isPixel) this.paintPixelGrid(ctx);
    for (const painter of this.uiPainters) {
      ctx.save();
      painter(ctx);
      ctx.restore();
    }
    this.paintRing(ctx);
  }

  /** The safe-area guide: 90% and 80% of the sheet. */
  private paintSafeArea(ctx: CanvasRenderingContext2D): void {
    const { width, height } = this.project;
    ctx.save();
    ctx.strokeStyle = SAFE_AREA;
    ctx.lineWidth = 1.5 / this.view.zoom;
    for (const share of [0.9, 0.8]) ctx.strokeRect((width * (1 - share)) / 2, (height * (1 - share)) / 2, width * share, height * share);
    ctx.restore();
  }

  private paintRing(ctx: CanvasRenderingContext2D): void {
    if (this.hover === null) return;
    const state = useStudio.getState();
    const brush = this.brushForTool(state.tool);
    const m = this.viewMatrix();
    ctx.setTransform(m.a, m.b, m.c, m.d, m.e, m.f);
    if (isPixelTool(state.tool) || (this.isPixel && state.tool === 'pick')) {
      this.paintPixelBox(ctx, state.tool);
      return;
    }
    const thick = (state.settings.cursorScale * 1.5) / this.view.zoom;
    const radius = brush !== null && !BRUSH_SHAPES[brush].press ? Math.max(2 / this.view.zoom, state.brushes[brush].size / 2) : 6 / this.view.zoom;
    ctx.beginPath();
    ctx.arc(this.hover.x, this.hover.y, radius + thick, 0, Math.PI * 2);
    ctx.lineWidth = thick;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(this.hover.x, this.hover.y, radius, 0, Math.PI * 2);
    ctx.strokeStyle = '#000000';
    ctx.stroke();
  }

  brushForTool(tool: ToolId): BrushId | null {
    return tool === 'lasso' || tool === 'rect' || tool === 'pick' || tool === 'hand' || tool === 'shift' || isPixelTool(tool) ? null : tool;
  }

  /** Told where the pen is on the stage, so the badge can sit beside it. */
  onHoverMove: ((screen: { x: number; y: number } | null) => void) | null = null;

  /** Where the pen is on the stage, or null. */
  get hoverScreen(): { x: number; y: number } | null {
    if (this.hover === null) return null;
    const p = this.viewMatrix(false).transformPoint(new DOMPoint(this.hover.x, this.hover.y));
    return { x: p.x, y: p.y };
  }

  setHover(point: { x: number; y: number } | null): void {
    this.hover = point;
    if (this.onHoverMove !== null) {
      if (point === null) {
        this.onHoverMove(null);
      } else {
        const p = this.viewMatrix(false).transformPoint(new DOMPoint(point.x, point.y));
        this.onHoverMove({ x: p.x, y: p.y });
      }
    }
    if (this.stage !== null && this.live === null) this.paintUi();
  }

  // ── strokes ────────────────────────────────────────────────────────────────────────────

  /** Why this layer can't be drawn on right now, in a few words, or null if it can. */
  refusal(node: LayerNode | null, plane: PlaneName): string | null {
    if (node === null || node.kind !== 'layer') return 'PICK A LAYER';
    let at: LayerNode | null = node;
    while (at !== null) {
      if (at.locked) return 'LAYER LOCKED';
      at = at.parent === null ? null : findNode(this.project, at.parent);
    }
    if (node.planeLocked[plane]) return `${plane.toUpperCase()} LOCKED`;
    return null;
  }

  /** The cel a stroke on this frame lands in. */
  celForDrawing(node: LayerNode): Cel | null {
    if (tagBehaviours(this.project, node)?.holdWholeShot === true) return node.cels[0] ?? null;
    return celAt(node, this.frame);
  }

  /** Can a new drawing be started here by simply drawing? */
  private mayStartDrawing(node: LayerNode): boolean {
    return tagBehaviours(this.project, node)?.autoNewDrawing !== false;
  }

  beginStroke(x: number, y: number, pressure: number, tilt: number, time: number, simulated: boolean, brushOverride: BrushId | null): boolean {
    const state = useStudio.getState();
    if (this.live !== null || state.playing) return false;
    if (this.queuedJobs > 0) {
      // An undo is waiting on a picture from storage; a stroke now would be made against what the undo is about to replace.
      this.notify('ONE MOMENT');
      return false;
    }
    if (state.exportProgress !== null) {
      // An export is reading these same pictures.
      this.notify('EXPORTING. STOP IT TO DRAW.');
      return false;
    }
    const node = findNode(state.project, state.layerId);
    const brush = brushOverride ?? this.brushForTool(state.tool);
    if (brush === null) return false;
    const figure = node !== null && isFigure(state.project, node);
    const plane: PlaneName = figure ? state.plane : 'line';
    const refused = this.refusal(node, plane);
    if (refused !== null || node === null) {
      this.notify(refused ?? 'PICK A LAYER', true);
      return false;
    }
    if (this.celForDrawing(node) === null && !this.mayStartDrawing(node)) {
      this.notify('NO DRAWING ON THIS FRAME', true);
      return false;
    }
    const settings = state.brushes[brush];
    const live = liveBehaviours(state.project, node, state.smartOn);
    const first = this.pressurePoint(x, y, pressure, tilt, simulated);
    // A tag can ask for its own steadiness (Ink's is higher), unless the person has steadied this brush more themselves.
    const tagSteady = tagBehaviours(state.project, node)?.layerDefaults.stabiliser ?? 0;
    const stabiliser = new Stabiliser(Math.max(settings.stabiliser, tagSteady));
    const stroke: Stroke = {
      kind: 'stroke',
      id: `s_${Date.now().toString(36)}${Math.floor(Math.random() * 46656).toString(36)}`,
      plane,
      brush,
      colour: state.colour,
      size: settings.size,
      opacity: settings.opacity,
      points: [stabiliser.push(first[0], first[1], first[2], time)],
      simulated: simulated || undefined,
      smartAtDrawTime: smartsForStroke(live),
    };

    const liveStroke: LiveStroke = { layerId: node.id, plane, stroke, predicted: [], stabiliser, lastRaw: first, reachesLines: figure && live !== null && !live.protectLines, mask: null, working: null, workingKey: null };
    if (BRUSH_SHAPES[brush].erases) {
      const cel = this.celForDrawing(node);
      if (cel === null) {
        this.notify('NOTHING TO ERASE HERE');
        return false;
      }
      const key = planeKey(cel.drawingId, plane);
      const canvas = this.planes.openNow(key);
      if (canvas === null) return false;
      liveStroke.workingKey = key;
      liveStroke.working = new OffscreenCanvas(canvas.width, canvas.height);
    }
    this.live = liveStroke;
    this.prepareLiveMask();
    this.paintBelow();
    this.paintAbove();
    this.paintUi();
    this.drawLive();
    return true;
  }

  /** Set by the smart module: what mask, if any, the stroke just begun is held to. */
  liveMaskFor: ((live: LiveStroke, x: number, y: number) => PaintMask | null) | null = null;
  /** Set by the smart module: a mask the stroke has to wait for as it lands, when the lines aren't read yet. */
  commitMask: ((live: LiveStroke) => Promise<PaintMask | null> | null) | null = null;

  private prepareLiveMask(): void {
    const live = this.live;
    if (live === null || this.liveMaskFor === null) return;
    const [x, y] = live.stroke.points[0];
    live.mask = this.liveMaskFor(live, x, y);
  }

  private pressurePoint(x: number, y: number, pressure: number, tilt: number, simulated: boolean): StrokePoint {
    const { settings } = useStudio.getState();
    if (simulated) return [x, y, 0.5];
    const curved = applyCurve(pressure, settings.pressure);
    const shaped = settings.tilt ? tiltPressure(curved, tilt) : curved;
    return [x, y, Math.max(0.02, shaped)];
  }

  extendStroke(points: { x: number; y: number; pressure: number; tilt: number; time: number }[], predicted: { x: number; y: number; pressure: number; tilt: number; time: number }[]): void {
    const live = this.live;
    if (live === null) return;
    const simulated = live.stroke.simulated === true;
    for (const point of points) {
      const raw = this.pressurePoint(point.x, point.y, point.pressure, point.tilt, simulated);
      live.lastRaw = raw;
      live.stroke.points.push(live.stabiliser.push(raw[0], raw[1], raw[2], point.time));
    }
    live.predicted = predicted.map((point) => this.pressurePoint(point.x, point.y, point.pressure, point.tilt, simulated));
    this.drawLive();
  }

  private drawLive(): void {
    const live = this.live;
    const stage = this.stage;
    if (live === null || stage === null) return;
    const shape = { ...live.stroke, points: live.predicted.length > 0 ? [...live.stroke.points, ...live.predicted] : live.stroke.points };

    if (live.working !== null && live.workingKey !== null) {
      // An eraser shows by cutting a working copy of the plane, so what it uncovers is really there.
      const source = this.planes.peek(live.workingKey);
      const ctx = live.working.getContext('2d');
      if (ctx === null) return;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, live.working.width, live.working.height);
      if (source !== null) ctx.drawImage(source, 0, 0);
      const bounds = strokeBounds(shape, live.working.width, live.working.height);
      if (bounds !== null) paintStroke(ctx, shape, bounds, live.mask);
      this.paintBelow();
      return;
    }

    const ctx = this.ctxOf(stage.live);
    if (ctx === null) return;
    ctx.save();
    this.prepare(ctx, stage.live);
    fillStroke(ctx, shape, { last: false });
    if (live.mask !== null) {
      ctx.globalCompositeOperation = 'destination-in';
      ctx.globalAlpha = 1;
      ctx.drawImage(live.mask.canvas, live.mask.x, live.mask.y);
    }
    ctx.restore();
  }

  private clearLiveCanvas(): void {
    const stage = this.stage;
    if (stage === null) return;
    const ctx = this.ctxOf(stage.live);
    if (ctx === null) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, stage.live.width, stage.live.height);
  }

  /** Right-click, Esc or a lost pen: the stroke is dropped as if it never happened. */
  cancelStroke(): void {
    if (this.live === null) return;
    this.live = null;
    this.paintNow();
    this.clearLiveCanvas();
    this.settleView();
  }

  endStroke(): void {
    const live = this.live;
    if (live === null) return;
    const { stroke } = live;
    // The line ends where the pen did, however far a stabiliser had it trailing.
    const end = stroke.points[stroke.points.length - 1];
    if (stroke.points.length > 1 && (end[0] !== live.lastRaw[0] || end[1] !== live.lastRaw[1])) stroke.points.push(live.lastRaw);
    this.lastCommit = performance.now();
    const before = this.project;
    const node = findNode(before, live.layerId);
    if (node === null) {
      this.cancelStroke();
      return;
    }

    let after = before;
    let cel = this.celForDrawing(node);
    if (cel === null) {
      const made = addDrawing(after, node.id, this.frame, useStudio.getState().settings.defaultHold);
      after = made.project;
      cel = made.cel;
    }
    const bounds = strokeBounds(stroke, before.width, before.height);
    const key = planeKey(cel.drawingId, live.plane);
    const generation = this.generation;
    const finish = (canvas: OffscreenCanvas) => {
      const mask = live.mask;
      const ctx = canvas.getContext('2d');
      const patches: PlanePatch[] = [];
      if (ctx !== null && bounds !== null) {
        const copyBefore = copyRect(canvas, bounds);
        paintStroke(ctx, stroke, bounds, mask);
        patches.push({ key, rect: bounds, before: copyBefore, after: copyRect(canvas, bounds) });
        this.planes.markDirty(key);
      }
      let landed = addOp(after, cel.drawingId, live.plane, stroke);
      // Protect Lines off: an eraser used on the colour goes through to the lines as well.
      const lineKey = planeKey(cel.drawingId, 'line');
      const lines = BRUSH_SHAPES[stroke.brush].erases && live.plane === 'colour' && live.reachesLines ? this.planes.peek(lineKey) : null;
      if (lines !== null && bounds !== null) {
        const lineCtx = lines.getContext('2d');
        if (lineCtx !== null) {
          const copyLines = copyRect(lines, bounds);
          const lineStroke: Stroke = { ...stroke, id: `${stroke.id}l`, plane: 'line' };
          paintStroke(lineCtx, lineStroke, bounds, null);
          patches.push({ key: lineKey, rect: bounds, before: copyLines, after: copyRect(lines, bounds) });
          this.planes.markDirty(lineKey);
          landed = addOp(landed, cel.drawingId, 'line', lineStroke);
        }
      }
      this.live = null;
      this.pushStep(stroke.brush === 'eraser' ? 'ERASE' : 'STROKE', before, landed, patches);
      // The whole frame goes back on `below` before the live stroke is wiped, so nothing flickers off between the two.
      this.paintNow();
      this.clearLiveCanvas();
      this.settleView();
      this.afterStroke(live.layerId, cel.drawingId, live.plane);
    };
    const land = () => {
      const canvas = this.planes.openNow(key);
      if (canvas !== null) {
        finish(canvas);
        return;
      }
      // The picture is still coming from storage: the stroke lands the moment it arrives, unless the person has since dropped
      // it or moved to another project.
      void this.planes.open(key).then((opened) => {
        if (generation === this.generation && this.live === live) finish(opened);
      });
    };
    const waitFor = this.commitMask?.(live) ?? null;
    if (waitFor === null) {
      land();
      return;
    }
    void waitFor.then((mask) => {
      if (generation !== this.generation || this.live !== live) return;
      live.mask = mask;
      land();
    });
  }

  /** Told after every stroke lands (the smart module re-reads the lines). */
  afterStroke: (layerId: string, drawingId: string, plane: PlaneName) => void = () => undefined;

  /** Sample the visible colour under a point of the sheet. */
  pickColour(x: number, y: number): string | null {
    const { project } = this;
    if (x < 0 || y < 0 || x >= project.width || y >= project.height) return null;
    const sample = new OffscreenCanvas(1, 1);
    const ctx = sample.getContext('2d', { willReadFrequently: true });
    if (ctx === null) return null;
    ctx.translate(-Math.floor(x), -Math.floor(y));
    // A pixel sheet is see-through: a clear pixel has no colour to give.
    if (!this.isPixel) {
      ctx.fillStyle = project.background;
      ctx.fillRect(0, 0, project.width, project.height);
    }
    composite(ctx, { ...this.compositeOptions('all'), showOnion: false, lightTable: false });
    const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
    if (this.isPixel && a === 0) return null;
    return `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
  }

  // ── undo ───────────────────────────────────────────────────────────────────────────────

  private inQueue(job: () => Promise<void>): void {
    this.queuedJobs += 1;
    const run = () => job().finally(() => {
      this.queuedJobs -= 1;
      if (this.queuedJobs === 0) this.onIdle?.();
    });
    this.queue = this.queue.then(run, run);
  }

  private async applyStep(step: HistoryStep, direction: 'undo' | 'redo', generation: number): Promise<void> {
    for (const patch of step.patches) {
      const canvas = await this.planes.open(patch.key);
      // A slow load can outlast the project it was for.
      if (generation !== this.generation) return;
      restoreRect(canvas, patch.rect, direction === 'undo' ? patch.before : patch.after);
      this.planes.markDirty(patch.key);
    }
    // Read only now: a setting changed while a picture loaded is in the step by this point.
    const target = direction === 'undo' ? step.before : step.after;
    useStudio.setState({ frame: step.frame, layerId: findNode(target, step.layerId) !== null ? step.layerId : (firstLayer(target)?.id ?? '') });
    // A pixel project's own settings (SYMMETRY's lines, TILED, the tile grid) and the PIXEL MODE switch itself are not undo steps: undoing a
    // stroke keeps them as they are.
    const next: Project = { ...target, pixel: this.project.pixel };
    if (next.pixel === undefined) delete next.pixel;
    this.setProject(next);
    this.notify(`${direction === 'undo' ? 'UNDID' : 'REDID'} ${step.label}`);
    this.afterHistory();
  }

  afterHistory: () => void = () => undefined;

  undo(): void {
    this.stepHistory('undo');
  }

  redo(): void {
    this.stepHistory('redo');
  }

  private stepHistory(direction: 'undo' | 'redo'): void {
    if (this.live !== null) return;
    const generation = this.generation;
    this.inQueue(async () => {
      if (generation !== this.generation) return;
      const step = direction === 'undo' ? this.history.takeUndo() : this.history.takeRedo();
      if (step !== null) await this.applyStep(step, direction, generation);
    });
  }

  // ── the timeline ───────────────────────────────────────────────────────────────────────

  goToFrame(frame: number): void {
    // A stroke belongs to the frame it started on.
    if (this.live !== null) return;
    const { project } = this;
    const next = Math.max(0, Math.round(frame));
    if (next === this.frame) return;
    if (next >= project.frames) this.tweak((p) => (p.frames > next ? p : { ...p, frames: next + 1 }));
    useStudio.setState({ frame: next });
    this.invalidate();
  }

  stepDrawing(direction: -1 | 1): void {
    const node = this.activeLayer;
    if (node === null) return;
    const at = neighbourFrame(node, this.frame, direction);
    if (at !== null) this.goToFrame(at);
  }

  // ── saving ─────────────────────────────────────────────────────────────────────────────

  private startAutosave(): void {
    if (this.autosaveTimer !== null) clearInterval(this.autosaveTimer);
    this.autosaveTimer = setInterval(() => {
      const seconds = useStudio.getState().settings.autosaveSeconds;
      // Only once the pen has been quiet a moment, however often the timer fires.
      if (performance.now() - this.lastCommit >= Math.min(1000, seconds * 1000)) void this.autosave();
    }, Math.max(2, useStudio.getState().settings.autosaveSeconds) * 1000);
  }

  restartAutosave(): void {
    this.startAutosave();
  }

  needsSaving(): boolean {
    return this.project !== this.lastSaved || this.planes.hasDirty();
  }

  /** Everything changed since the last autosave, into browser storage. One save at a time: asking during a save waits for it, then saves what's left. */
  autosave(): Promise<void> {
    if (this.saveJob !== null) return this.saveJob.then(() => this.autosave());
    if (this.live !== null || !this.needsSaving()) return Promise.resolve();
    this.saveJob = this.runSave().finally(() => {
      this.saveJob = null;
    });
    return this.saveJob;
  }

  private async runSave(): Promise<void> {
    const project = this.project;
    const planes = this.planes;
    const generation = this.generation;
    const previous = this.lastSaved;
    useStudio.setState({ saveState: 'saving' });
    let ok = false;
    try {
      // Pictures first, and the data only if they all landed: data with no matching picture would load as an older drawing.
      ok = await planes.flush();
      if (ok) {
        const changed = Object.values(project.drawings).filter((drawing) => previous === null || previous.drawings[drawing.id] !== drawing);
        await saveProjectData(project, changed, Date.now());
        if (generation === this.generation) {
          await setMeta('current', project.id);
          this.lastSaved = project;
          void this.keepVersion(project);
        }
      }
    } catch {
      ok = false;
    }
    if (generation !== this.generation) return;
    useStudio.setState({ saveState: ok ? (this.needsSaving() ? 'waiting' : 'saved') : 'failed' });
    if (!ok) this.notify('COULD NOT SAVE IN THIS BROWSER. SAVE TO A FILE.', true);
  }

  private lastVersion = 0;

  /** Every five minutes of work, an older version of the project, kept as a whole project file. */
  private async keepVersion(project: Project): Promise<void> {
    const keep = useStudio.getState().settings.keepVersions;
    const now = Date.now();
    if (keep <= 0 || now - this.lastVersion < VERSION_EVERY_MS) return;
    if (this.lastVersion === 0) {
      // A fresh visit starts its clock: nothing has changed yet that's worth a copy.
      this.lastVersion = now;
      return;
    }
    this.lastVersion = now;
    try {
      const blob = await buildProjectFile(project, (key) => readFile(project.id, planeFile(key)));
      await writeFile(project.id, `versions/${now}.zip`, blob);
      const names = (await listFiles(project.id, 'versions')).sort();
      for (const old of names.slice(0, Math.max(0, names.length - keep))) await deleteFile(project.id, `versions/${old}`);
    } catch {
      // A version is a nicety: the save itself already landed.
    }
  }

  /** The older versions of this project, newest first. */
  async versions(): Promise<{ name: string; time: number }[]> {
    const names = await listFiles(this.project.id, 'versions');
    return names.map((name) => ({ name, time: Number(name.replace('.zip', '')) })).sort((a, b) => b.time - a.time);
  }

  /** An older version opens as a project of its own; the current one stays as it is. */
  async openVersion(name: string): Promise<void> {
    const blob = await readFile(this.project.id, `versions/${name}`);
    if (blob === null) {
      this.notify('THAT VERSION IS GONE', true);
      return;
    }
    await this.openFile(blob);
  }

  /**
   * A server version of THIS project opened in its place, under the same id, so its saves go on in the same server project. The caller has
   * kept what was here. Undo and the pen wait until it is done. False, in words, if it can't be: the project here is then as it was.
   */
  async openOver(file: Blob): Promise<boolean> {
    if (!(await this.readyToLeave())) return false;
    const id = this.project.id;
    let opened = false;
    await new Promise<void>((finished) => {
      this.inQueue(async () => {
        try {
          if (this.project.id !== id || this.needsSaving()) return;
          const project = await readProjectFile(file, id);
          if (project === null) return;
          this.swapProject(project);
          await this.saveWhole(project);
          opened = true;
          // Pictures of drawings this version hasn't got would only take up room.
          const wanted = new Set(Object.values(project.drawings).flatMap((drawing) => (['line', 'colour'] as PlaneName[]).filter((plane) => drawing.planes[plane].length > 0).map((plane) => planeFile(planeKey(drawing.id, plane)))));
          for (const name of await listFiles(id, '')) if (/\.(line|colour)\.png$/.test(name) && !wanted.has(name)) await deleteFile(id, name);
        } finally {
          finished();
        }
      });
    });
    if (!opened) this.notify('COULD NOT OPEN IT: TRY AGAIN', true);
    return opened;
  }

  /** Before leaving a project: true once it's safe. Refused, in words, if it isn't, so a swap never drops unsaved pictures. */
  private async readyToLeave(): Promise<boolean> {
    if (this.live !== null) return false;
    await this.autosave();
    if (!this.needsSaving()) return true;
    this.notify('NOT SAVED YET, SO STAYING HERE. TRY AGAIN OR SAVE TO A FILE.', true);
    return false;
  }

  /** A plane's picture for a project file: the live one if it's newer than storage. */
  private async pictureFor(key: string): Promise<Blob | null> {
    const live = this.planes.isDirty(key) ? this.planes.peek(key) : null;
    if (live !== null) return live.convertToBlob({ type: 'image/png' });
    const stored = await readFile(this.project.id, planeFile(key));
    if (stored !== null) return stored;
    return (await this.planes.open(key)).convertToBlob({ type: 'image/png' });
  }

  /** The whole project as a file. It holds every picture, even if browser storage has been failing. */
  async saveToFile(): Promise<void> {
    await this.autosave();
    const project = this.project;
    this.notify('BUILDING THE FILE...');
    try {
      const blob = await buildProjectFile(project, (key) => this.pictureFor(key));
      const saved = await saveBlobAs(blob, `${safeFileName(project.name)}${FILE_EXTENSION}`, 'ANIMATE project', ['.zip']);
      if (saved) {
        useStudio.setState({ fileDirty: this.project !== project });
        this.notify('FILE SAVED');
      } else {
        this.notify('NOT SAVED');
      }
    } catch {
      this.notify('COULD NOT WRITE THE FILE', true);
    }
  }

  /** A project file opened: it becomes a new project in this browser, so nothing here is overwritten. */
  /** `asId` (push 5): a server copy opened in a browser that hasn't got it keeps its own id, so its saves go on in the same server project. */
  async openFile(file: Blob, asId?: string): Promise<void> {
    const name = file instanceof File ? file.name : '';
    if (/\.(ase|aseprite)$/i.test(name) || looksLikeAseprite(new Uint8Array(await file.slice(0, 6).arrayBuffer()))) {
      await this.openAseprite(file, name);
      return;
    }
    if (!(await this.readyToLeave())) return;
    this.notify('OPENING...');
    const project = await readProjectFile(file, asId ?? newProjectId());
    if (project === null) {
      this.notify('THAT IS NOT AN ANIMATE PROJECT FILE', true);
      return;
    }
    this.swapProject(project);
    await this.saveWhole(project);
    this.notify('OPENED');
  }

  /**
   * An Aseprite file: it becomes a new project. It is read and checked whole before anything here changes, so a refusal loses nothing.
   * What ANIMATE can't hold is listed afterwards; over 512 a side it asks what any big drawing is asked.
   */
  private async openAseprite(file: Blob, name: string): Promise<void> {
    if (!(await this.readyToLeave())) return;
    this.notify('OPENING...');
    let opened: { project: Project; notes: string[] };
    try {
      if (file.size > ASE_LIMITS.fileBytes) throw new AsepriteRefusal('TOO BIG TO OPEN: THE FILE IS OVER 64 MB. NOTHING WAS OPENED.');
      const sprite = await readAseprite(new Uint8Array(await file.arrayBuffer()));
      opened = asepriteProject(sprite, newProjectId(), name.replace(/\.(ase|aseprite)$/i, ''));
    } catch (error) {
      this.notify(error instanceof AsepriteRefusal ? error.message : 'THAT ASEPRITE FILE COULD NOT BE READ. NOTHING WAS OPENED.', true);
      return;
    }
    const { project, notes } = opened;
    // Reading takes a while: whatever was drawn meanwhile is saved before the old project is left.
    if (!(await this.readyToLeave())) return;
    this.swapProject(project);
    await this.saveWhole(project);
    const big = project.pixel === undefined;
    useStudio.setState({ openedNotes: notes, panel: big ? 'pixelmode' : notes.length > 0 ? 'opened' : 'none' });
    this.notify('OPENED');
  }

  /** Save a freshly swapped-in project's data in full. */
  private async saveWhole(project: Project): Promise<void> {
    await saveProjectData(project, Object.values(project.drawings), Date.now());
    await setMeta('current', project.id);
    this.lastSaved = project;
  }

  async newProject(name?: string, width?: number, height?: number, fps?: number): Promise<void> {
    if (!(await this.readyToLeave())) return;
    const project = createProject(newProjectId(), name, width, height, fps);
    this.swapProject(project);
    await this.saveWhole(project);
    this.notify('NEW PROJECT');
  }

  /** A new PIXEL project, at most 512 a side unless it was asked for by an art slot (SPEC-pixel-mode.md). */
  async newPixelProject(name: string, width: number, height: number, slot: { id: string; file: string } | null = null): Promise<void> {
    if (!(await this.readyToLeave())) return;
    const made = createPixelProject(newProjectId(), name, Math.max(1, Math.round(width)), Math.max(1, Math.round(height)), slot);
    // It opens with the palette last used (MY PALETTES), or the house palette the first time.
    const last = lastUsedPalette();
    const project = last === null ? made : { ...made, palette: last };
    this.swapProject(project);
    await this.saveWhole(project);
    this.notify(`NEW PIXEL PROJECT ${project.width} x ${project.height}`);
  }

  /**
   * The PIXEL MODE switch (SPEC-pixel-mode.md push 4): on, the drawing tools become the pixel tools, zoom moves in whole steps and the
   * grid shows; what was drawn stays as it was (soft strokes don't turn hard). Off, ANIMATE's brushes come back and pixel work stays hard
   * pixels. Not an undo step, as a pixel project's other settings aren't. Still the one save format: only `Project.pixel` is set or cleared.
   */
  setPixelMode(on: boolean): void {
    if (on === this.isPixel) return;
    this.cancelStroke();
    if (!on && this.project.pixel !== undefined) this.keptPixel = { projectId: this.project.id, pixel: this.project.pixel };
    const back = this.keptPixel?.projectId === this.project.id ? this.keptPixel.pixel : { tileGrid: 0, slot: null };
    this.tweak((p) => {
      if (on) return { ...p, pixel: back };
      const next = { ...p };
      delete next.pixel;
      return next;
    });
    const { tool } = useStudio.getState();
    const keepsTool = tool === 'pick' || tool === 'hand' || isPixelTool(tool) === on;
    useStudio.setState({ tool: keepsTool ? tool : on ? 'pxpencil' : 'ink', hasSelection: false, selectedStrokes: 0 });
    // Selections and a drag in hand belong to the other kind of tools.
    for (const told of this.onProjectSwap) told();
    this.checkerTile = null;
    this.fitView();
    this.invalidate();
    this.notify(on ? 'PIXEL MODE ON' : 'PIXEL MODE OFF');
  }

  /**
   * MAKE A PIXEL COPY (push 4): a new pixel project at a half, a quarter or an eighth of this one's size, every drawing made smaller with
   * hard edges (each new pixel the one old pixel at the middle of its block, fully solid or clear) and kept as ordinary pixel marks. The
   * layers, timing and colours come along; the sound stays with the original. This project is left as it was.
   */
  async pixelCopy(divisor: number): Promise<void> {
    if (!(await this.readyToLeave())) return;
    const source = this.project;
    // The project's own store and swap count, held: switching project mid-copy must not mix another project's pixels in.
    const store = this.planes;
    const generation = this.generation;
    const size = copySize(source.width, source.height, divisor);
    this.notify(`MAKING A PIXEL COPY ${size.width} x ${size.height}...`);
    const drawings: Record<string, Drawing> = {};
    let count = 0;
    for (const [id, drawing] of Object.entries(source.drawings)) {
      const planes: Record<PlaneName, PlaneOp[]> = { line: [], colour: [] };
      for (const plane of ['line', 'colour'] as PlaneName[]) {
        if (drawing.planes[plane].length === 0) continue;
        const key = planeKey(id, plane);
        const canvas = store.peek(key) ?? (await store.load(key));
        if (generation !== this.generation) return;
        const ctx = canvas?.getContext('2d', { willReadFrequently: true }) ?? null;
        if (canvas === null || ctx === null) continue;
        const small = shrinkHard(ctx.getImageData(0, 0, source.width, source.height).data, source.width, source.height, divisor);
        for (const mark of planeMarks(small.bytes, small.width, small.height)) {
          const op: PixelOp = { kind: 'pixel', id: `pc_${count}`, plane, colour: mark.colour, runs: mark.runs };
          count += 1;
          planes[plane].push(op);
        }
      }
      drawings[id] = { id, planes };
    }
    const copy: Project = { ...source, id: newProjectId(), name: `${source.name} PIXEL`, width: size.width, height: size.height, drawings, audio: null, pixel: { tileGrid: 0, slot: null } };
    this.swapProject(copy);
    await this.saveWhole(copy);
    this.notify(`PIXEL COPY ${copy.width} x ${copy.height} MADE: THE ORIGINAL IS KEPT`);
  }

  async switchProject(id: string): Promise<void> {
    if (id === this.project.id) return;
    if (!(await this.readyToLeave())) return;
    const project = await loadProjectData(id);
    if (project === null) {
      this.notify('THAT PROJECT IS GONE', true);
      return;
    }
    this.swapProject(project);
    await setMeta('current', id);
    this.notify(`OPENED ${project.name}`);
  }

  listProjects(): Promise<ProjectListing[]> {
    return listProjects();
  }

  /** Delete a project from this browser. If it's the open one, a new blank takes its place. */
  async deleteProject(id: string): Promise<void> {
    const wasOpen = id === this.project.id;
    await this.saveJob;
    await deleteProjectData(id);
    if (wasOpen) {
      const rest = await listProjects();
      if (rest.length > 0) {
        const next = await loadProjectData(rest[0].id);
        if (next !== null) {
          this.swapProject(next);
          await setMeta('current', next.id);
          return;
        }
      }
      const blank = createProject(newProjectId());
      this.swapProject(blank);
      await this.saveWhole(blank);
    }
  }

  // ── tools ──────────────────────────────────────────────────────────────────────────────

  setTool(tool: ToolId): void {
    const state = useStudio.getState();
    const brush = this.brushForTool(tool);
    const next: Partial<typeof state> = { tool };
    if (brush !== null) {
      const node = findNode(state.project, state.layerId);
      // On a Figure the brush says which plane: ink on the lines, colour under them.
      if (node !== null && isFigure(state.project, node) && brush !== 'eraser') next.plane = BRUSH_SHAPES[brush].colourPlane ? 'colour' : 'line';
    }
    useStudio.setState(next);
    this.paintUi();
  }

  setBrushSize(brush: BrushId, size: number): void {
    const state = useStudio.getState();
    const clamped = Math.max(MIN_BRUSH_SIZE, Math.min(MAX_BRUSH_SIZE, Math.round(size)));
    useStudio.setState({ brushes: { ...state.brushes, [brush]: { ...state.brushes[brush], size: clamped } } });
    this.paintUi();
  }

  setBrushValue(brush: BrushId, change: Partial<{ opacity: number; stabiliser: number }>): void {
    const state = useStudio.getState();
    useStudio.setState({ brushes: { ...state.brushes, [brush]: { ...state.brushes[brush], ...change } } });
  }

  persistSettings(): void {
    saveSettings(useStudio.getState().settings);
  }

  /** Names everything a file holds, for a credits-free check that a project file round-trips. */
  assetIds(): string[] {
    return assetIdsOf(this.project);
  }

  rect(a: { x: number; y: number }, b: { x: number; y: number }): Rect {
    return { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(a.x - b.x), h: Math.abs(a.y - b.y) };
  }
}

let engine: AnimateEngine | null = null;

/** The one engine. It lives as long as the tab, so going to another page and back keeps the work and its undo. */
export function getEngine(): AnimateEngine {
  if (engine === null) {
    engine = new AnimateEngine();
    if (typeof window !== 'undefined') (window as unknown as { __animate?: AnimateEngine }).__animate = engine;
  }
  return engine;
}
