"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AnimateEngine = void 0;
exports.getEngine = getEngine;
/**
 * The animator's engine: the sheet on screen, the live stroke, undo, saving. One per page visit's worth of browser tab, kept when the
 * person goes to another page and comes back, so their work and undo are still there.
 *
 * The screen is four canvases stacked. `below` holds the frame up to the plane being drawn on, `live` the stroke in progress, `above` the
 * rest of the frame, `ui` the marks over the drawing. A stroke only ever redraws `live`, however many layers there are, and it sits in its
 * true place in the stack (a colour stroke shows under the lines while it's being drawn).
 */
const aseprite_file_1 = require("./aseprite-file");
const brushes_1 = require("./brushes");
const colours_1 = require("./colours");
const composite_1 = require("./composite");
const history_1 = require("./history");
const paint_1 = require("./paint");
const pixel_1 = require("./pixel");
const pixel_export_1 = require("./pixel-export");
const planes_1 = require("./planes");
const project_1 = require("./project");
const palette_library_1 = require("./palette-library");
const project_file_1 = require("./project-file");
const storage_1 = require("./storage");
const store_1 = require("./store");
const tags_1 = require("./tags");
const MIN_ZOOM = 0.05;
const MAX_ZOOM = 32;
const VERSION_EVERY_MS = 5 * 60 * 1000;
function newProjectId() {
    return `p_${Date.now().toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`;
}
class AnimateEngine {
    constructor() {
        this.history = new history_1.History();
        this.view = { zoom: 1, x: 0, y: 0, rot: 0, flip: false };
        this.stage = null;
        this.live = null;
        this.hover = null;
        this.needsPaint = false;
        this.rafId = 0;
        this.dpr = 1;
        this.resizeObserver = null;
        this.lastSaved = null;
        this.autosaveTimer = null;
        this.lastCommit = 0;
        /** Undo and anything else that has to wait for storage run one at a time. */
        this.queue = Promise.resolve();
        this.queuedJobs = 0;
        /** Goes up with every project swap: work that was waiting on storage checks it, so it can't land in the wrong project. */
        this.generation = 0;
        /** PIXEL MODE's settings (slot, symmetry, tiled...) as they were when it was switched off, so switching it back on restores them. */
        this.keptPixel = null;
        this.saveJob = null;
        this.started = null;
        /** Marks over the drawing that other modules add (selection, closures, fill preview). */
        this.uiPainters = [];
        /** Told when a project is swapped in. */
        this.onProjectSwap = [];
        /** Set by the smart module: gets ready to replay a plane, and says how to finish. */
        this.beforeRebuild = null;
        /** Told when nothing is waiting in the undo queue any more. */
        this.onIdle = null;
        /** Lay a list of operations onto a blank plane. Smart operations go through `maskForOp` (set by the smart module). */
        this.maskForOp = () => null;
        /** Operations other than strokes are drawn by whoever knows how (fills: smart module; moves: selection module). */
        this.opPainters = {};
        this.contexts = new Map();
        /** A pinch's small steps add up here until they reach the next whole zoom step. */
        this.pixelZoomWanted = 0;
        this.viewMoved = false;
        /** Hand this a playback picture and the stage shows it instead of building the frame. */
        this.playbackPicture = null;
        /** Working copies shown in place of planes while a selection is dragged. */
        this.previewOverrides = null;
        /** Told after a selection's move lands (the smart module re-reads the lines). */
        this.afterMove = null;
        this.onionShift = null;
        this.checkerTile = null;
        this.aboveHasPaint = false;
        /** Told where the pen is on the stage, so the badge can sit beside it. */
        this.onHoverMove = null;
        /** Set by the smart module: what mask, if any, the stroke just begun is held to. */
        this.liveMaskFor = null;
        /** Set by the smart module: a mask the stroke has to wait for as it lands, when the lines aren't read yet. */
        this.commitMask = null;
        /** Told after every stroke lands (the smart module re-reads the lines). */
        this.afterStroke = () => undefined;
        this.afterHistory = () => undefined;
        this.lastVersion = 0;
        const project = store_1.useStudio.getState().project;
        this.planes = this.storeFor(project);
    }
    // ── small helpers ──────────────────────────────────────────────────────────────────────
    get project() {
        return store_1.useStudio.getState().project;
    }
    get frame() {
        return store_1.useStudio.getState().frame;
    }
    get activeLayer() {
        const state = store_1.useStudio.getState();
        return (0, project_1.findNode)(state.project, state.layerId);
    }
    notify(text, fault = false) {
        store_1.useStudio.setState({ notice: { text, fault } });
    }
    storeFor(project) {
        return new planes_1.PlaneStore(project.id, project.width, project.height, () => this.invalidate(), (key) => this.isPlaneStored(key), (key, canvas) => this.rebuildPlane(key, canvas));
    }
    isPlaneStored(key) {
        const [drawingId, plane] = key.split('.');
        return (this.project.drawings[drawingId]?.planes[plane]?.length ?? 0) > 0;
    }
    /** A plane's picture is missing from storage: draw it again from what it remembers. */
    async rebuildPlane(key, canvas) {
        const [drawingId, plane] = key.split('.');
        const ops = this.project.drawings[drawingId]?.planes[plane];
        if (ops === undefined || ops.length === 0)
            return false;
        const done = (await this.beforeRebuild?.(drawingId, plane)) ?? null;
        this.replayOps(canvas, ops);
        done?.();
        return true;
    }
    /** A stroke is in the hand, or an undo is waiting on a picture: not a moment to change a plane behind them. */
    isBusy() {
        return this.live !== null || this.queuedJobs > 0 || store_1.useStudio.getState().exportProgress !== null;
    }
    get swapCount() {
        return this.generation;
    }
    replayOps(canvas, ops) {
        const ctx = canvas.getContext('2d');
        if (ctx === null)
            return;
        for (const op of ops) {
            if (op.kind === 'stroke') {
                const bounds = (0, paint_1.strokeBounds)(op, canvas.width, canvas.height);
                if (bounds !== null)
                    (0, paint_1.paintStroke)(ctx, op, bounds, this.maskForOp(op));
            }
            else if (op.kind === 'clear') {
                ctx.clearRect(0, 0, canvas.width, canvas.height);
            }
            else if (op.kind === 'pixel') {
                (0, paint_1.paintPixelOp)(ctx, op);
            }
            else {
                this.opPainters[op.kind]?.(ctx, op);
            }
        }
    }
    /** A project's next state. Every change the person makes goes through `edit` or a stroke's commit, so every change can be undone. */
    setProject(project) {
        store_1.useStudio.setState({ project, fileDirty: true, saveState: 'waiting', canUndo: this.history.canUndo, canRedo: this.history.canRedo });
        this.invalidate();
    }
    /** A change to the project's data with no pictures involved. */
    edit(label, change) {
        if (this.queuedJobs > 0) {
            this.inQueue(async () => this.edit(label, change));
            return;
        }
        const before = this.project;
        const after = change(before);
        if (after === before)
            return;
        this.history.push({ label, before, after, patches: [], frame: this.frame, layerId: store_1.useStudio.getState().layerId });
        this.setProject(after);
    }
    /** A setting on the project that undo shouldn't step through (a slider's every value), still saved. */
    tweak(change) {
        const after = change(this.project);
        if (after !== this.project)
            this.setProject(after);
    }
    /** A change the caller has already painted: its patches and new project make one undo step. */
    pushStep(label, before, after, patches) {
        this.history.push({ label, before, after, patches, frame: this.frame, layerId: store_1.useStudio.getState().layerId });
        this.setProject(after);
    }
    // ── starting up ────────────────────────────────────────────────────────────────────────
    start() {
        if (this.started !== null)
            return this.started;
        this.started = (async () => {
            void (0, storage_1.askToKeepStorage)();
            let project = null;
            try {
                const id = await (0, storage_1.getMeta)('current');
                if (id !== null)
                    project = await (0, storage_1.loadProjectData)(id);
            }
            catch {
                this.notify('THIS BROWSER WILL NOT KEEP YOUR WORK. SAVE TO A FILE.', true);
            }
            this.swapProject(project ?? (0, project_1.createProject)(newProjectId()));
            store_1.useStudio.setState({ ready: true, fileDirty: false });
            this.startAutosave();
        })();
        return this.started;
    }
    swapProject(project, keepFrame = false) {
        this.cancelStroke();
        this.generation += 1;
        this.history.clear();
        // The old store is simply let go: a save still running on it finishes on it.
        this.planes = this.storeFor(project);
        const layer = (0, project_1.firstLayer)(project);
        // A pixel project takes up the pixel pencil; an ordinary one puts the pixel tools down for ink.
        const { tool } = store_1.useStudio.getState();
        const pixel = project.pixel !== undefined;
        const keepsTool = tool === 'pick' || tool === 'hand' || (0, store_1.isPixelTool)(tool) === pixel;
        this.checkerTile = null;
        store_1.useStudio.setState({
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
        });
        this.lastSaved = project;
        for (const told of this.onProjectSwap)
            told();
        this.fitView();
        this.invalidate();
    }
    // ── the stage ──────────────────────────────────────────────────────────────────────────
    attach(stage) {
        this.stage = stage;
        this.resizeObserver = new ResizeObserver(() => this.resize());
        this.resizeObserver.observe(stage.root);
        this.resize();
        this.fitView();
    }
    detach() {
        this.resizeObserver?.disconnect();
        this.resizeObserver = null;
        this.stage = null;
        cancelAnimationFrame(this.rafId);
        this.needsPaint = false;
    }
    /**
     * Never asks for `desynchronized` (low latency): on Windows with a graphics card the browser lays such a canvas on the screen by itself,
     * and a see-through one under other things comes out solid black over the whole sheet (Luke, 2026-12-23: "when i drew the whole thing just
     * went black"). The browser's own screenshots don't show it; `scripts/drive-animate-black.cjs` photographs the screen.
     */
    ctxOf(canvas) {
        let ctx = this.contexts.get(canvas) ?? null;
        if (ctx === null) {
            ctx = canvas.getContext('2d');
            if (ctx !== null)
                this.contexts.set(canvas, ctx);
        }
        return ctx;
    }
    resize() {
        const stage = this.stage;
        if (stage === null)
            return;
        const box = stage.root.getBoundingClientRect();
        this.dpr = window.devicePixelRatio || 1;
        // As the browser puts it on the screen: from the screen pixel its left edge falls on to the one its right edge does. Its width alone is up
        // to a pixel out at 80% zoom, and a canvas a pixel out is stretched to fit, which blurs every drawing pixel.
        const w = Math.max(1, Math.round(box.right * this.dpr) - Math.round(box.left * this.dpr));
        const h = Math.max(1, Math.round(box.bottom * this.dpr) - Math.round(box.top * this.dpr));
        for (const canvas of [stage.below, stage.live, stage.above, stage.ui]) {
            if (canvas.width !== w)
                canvas.width = w;
            if (canvas.height !== h)
                canvas.height = h;
        }
        // Until the person has moved the view themselves, the sheet stays fitted to whatever room it has (a fold-out opening, the window resized).
        if (!this.viewMoved)
            this.fitView();
        else if (this.isPixel) {
            // The page was zoomed with the sheet moved by hand: back onto a whole step, and whole screen pixels, about the middle.
            const zoom = (0, pixel_1.snapZoom)(this.view.zoom, this.dpr);
            if (Math.abs(zoom - this.view.zoom) > 1e-6)
                this.aroundCentre(() => (this.view.zoom = zoom));
            else
                this.afterViewChange();
        }
        this.paintNow();
    }
    stageSize() {
        const box = this.stage?.root.getBoundingClientRect();
        return { w: box?.width ?? 1, h: box?.height ?? 1 };
    }
    /** A PIXEL project (SPEC-pixel-mode.md): whole-step zoom, no smoothing, a checkerboard and a grid. */
    get isPixel() {
        return this.project.pixel !== undefined;
    }
    fitView() {
        const { w, h } = this.stageSize();
        const { width, height } = this.project;
        const zoom = this.isPixel ? (0, pixel_1.fitZoom)(w, h, width, height, this.dpr) : Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Math.min((w - 8) / width, (h - 8) / height)));
        this.view = { zoom, rot: 0, flip: false, x: 0, y: 0 };
        this.viewMoved = false;
        this.centreSheet();
        this.afterViewChange();
    }
    /** Put the sheet's middle in the stage's middle, whatever the turn. */
    centreSheet() {
        const { w, h } = this.stageSize();
        const m = this.viewMatrix(false);
        const p = m.transformPoint(new DOMPoint(this.project.width / 2, this.project.height / 2));
        this.view.x += w / 2 - p.x;
        this.view.y += h / 2 - p.y;
    }
    viewMatrix(withDpr = true) {
        const { zoom, x, y, rot, flip } = this.view;
        const m = new DOMMatrix();
        if (withDpr)
            m.scaleSelf(this.dpr, this.dpr);
        m.translateSelf(x, y);
        m.rotateSelf(rot);
        m.scaleSelf(flip ? -zoom : zoom, zoom);
        return m;
    }
    /** A point on screen (relative to the stage), in sheet pixels. */
    toSheet(px, py) {
        const p = this.viewMatrix(false).inverse().transformPoint(new DOMPoint(px, py));
        return { x: p.x, y: p.y };
    }
    afterViewChange() {
        // A pixel sheet sits on whole device pixels, so every drawing pixel is the same whole number of screen pixels wide.
        if (this.isPixel && this.view.rot === 0) {
            this.view.x = Math.round(this.view.x * this.dpr) / this.dpr;
            this.view.y = Math.round(this.view.y * this.dpr) / this.dpr;
        }
        // A pixel sheet's zoom is its step, in screen pixels a drawing pixel; a drawing's is the page's own.
        store_1.useStudio.setState({ zoomPercent: Math.round(this.view.zoom * (this.isPixel ? this.dpr : 1) * 100) });
        this.invalidate();
    }
    /** The zoom a pixel sheet moves to: a wheel notch or a key is one whole step; a pinch steps when it has gathered enough. */
    pixelZoom(factor) {
        // Under one screen pixel a drawing pixel only for a sheet too big to fit at one: whole rows of the drawing wouldn't show.
        const { w, h } = this.stageSize();
        const lowest = Math.min(1 / this.dpr, (0, pixel_1.fitZoom)(w, h, this.project.width, this.project.height, this.dpr));
        return Math.max(lowest, this.pixelStep(factor));
    }
    pixelStep(factor) {
        const zoom = this.view.zoom;
        if (Math.abs(factor - 1) >= 0.1) {
            this.pixelZoomWanted = 0;
            return (0, pixel_1.stepZoom)(zoom, factor > 1 ? 1 : -1, this.dpr);
        }
        this.pixelZoomWanted = (this.pixelZoomWanted > 0 ? this.pixelZoomWanted : zoom) * factor;
        const up = (0, pixel_1.stepZoom)(zoom, 1, this.dpr);
        const down = (0, pixel_1.stepZoom)(zoom, -1, this.dpr);
        if (this.pixelZoomWanted >= up && up !== zoom)
            return up;
        if (this.pixelZoomWanted <= down && down !== zoom)
            return down;
        return zoom;
    }
    panBy(dx, dy) {
        this.viewMoved = true;
        this.view.x += dx;
        this.view.y += dy;
        this.afterViewChange();
    }
    zoomAt(factor, px, py) {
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
    aroundCentre(change) {
        this.viewMoved = true;
        const { w, h } = this.stageSize();
        const held = this.toSheet(w / 2, h / 2);
        change();
        const moved = this.viewMatrix(false).transformPoint(new DOMPoint(held.x, held.y));
        this.view.x += w / 2 - moved.x;
        this.view.y += h / 2 - moved.y;
        this.afterViewChange();
    }
    rotateBy(degrees) {
        this.aroundCentre(() => {
            this.view.rot = (this.view.rot + degrees) % 360;
        });
    }
    flipView() {
        this.aroundCentre(() => {
            this.view.flip = !this.view.flip;
        });
    }
    invalidate() {
        if (this.stage === null || this.needsPaint)
            return;
        this.needsPaint = true;
        this.rafId = requestAnimationFrame(() => this.paintNow());
    }
    /** TILED (push 3): the pixel sheet is shown 3 by 3, the real one in the middle. */
    get isTiled() {
        return this.project.pixel?.tiled === true;
    }
    /** Where the copies sit round the real sheet when TILED, in sheet pixels; just the sheet otherwise. */
    tileOffsets() {
        if (!this.isTiled)
            return [[0, 0]];
        const { width: w, height: h } = this.project;
        const out = [];
        for (const dy of [-h, 0, h])
            for (const dx of [-w, 0, w])
                out.push([dx, dy]);
        return out;
    }
    prepare(ctx, canvas) {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'source-over';
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        const m = this.viewMatrix();
        ctx.setTransform(m.a, m.b, m.c, m.d, m.e, m.f);
        ctx.imageSmoothingEnabled = !this.isPixel && this.view.zoom < 2;
        ctx.beginPath();
        const { width: w, height: h } = this.project;
        if (this.isTiled)
            ctx.rect(-w, -h, w * 3, h * 3);
        else
            ctx.rect(0, 0, w, h);
        ctx.clip();
    }
    paintNow() {
        this.needsPaint = false;
        const stage = this.stage;
        if (stage === null)
            return;
        this.paintBelow();
        this.paintAbove();
        this.paintUi();
    }
    compositeOptions(part) {
        const state = store_1.useStudio.getState();
        return {
            project: state.project,
            frame: state.frame,
            planes: (key) => this.previewOverrides?.get(key) ?? this.planes.peek(key),
            activeLayerId: state.layerId,
            showOnion: !state.playing,
            lightTable: state.lightTable,
            part,
            split: part === 'all' || this.live === null ? undefined : { layerId: this.live.layerId, plane: this.live.plane },
            override: this.live?.working != null && this.live.workingKey !== null ? { key: this.live.workingKey, canvas: this.live.working } : null,
            onionShift: this.onionShift,
        };
    }
    paintBelow() {
        const stage = this.stage;
        if (stage === null)
            return;
        const ctx = this.ctxOf(stage.below);
        if (ctx === null)
            return;
        ctx.save();
        this.prepare(ctx, stage.below);
        // TILED draws the sheet nine times; otherwise this runs once, at the sheet.
        for (const [dx, dy] of this.tileOffsets()) {
            ctx.save();
            ctx.translate(dx, dy);
            if (this.isPixel)
                this.paintChecker(ctx);
            else {
                ctx.fillStyle = this.project.background;
                ctx.fillRect(0, 0, this.project.width, this.project.height);
            }
            if (this.playbackPicture !== null) {
                ctx.drawImage(this.playbackPicture, 0, 0, this.project.width, this.project.height);
            }
            else {
                (0, composite_1.composite)(ctx, this.compositeOptions(this.live === null ? 'all' : 'below'));
            }
            ctx.restore();
        }
        ctx.restore();
    }
    /**
     * A pixel sheet's see-through checkerboard: a repeating two-grey tile (a pattern, allowed by the art rule). Its squares are a whole
     * number of drawing pixels, about 8 screen pixels across, so they never fall between pixels.
     */
    paintChecker(ctx) {
        const cell = Math.max(1, 2 ** Math.round(Math.log2(Math.max(1, 8 / this.view.zoom))));
        if (this.checkerTile?.cell !== cell) {
            const tile = document.createElement('canvas');
            tile.width = cell * 2;
            tile.height = cell * 2;
            const t = tile.getContext('2d');
            if (t === null)
                return;
            t.fillStyle = colours_1.PIXEL_CHECKER[0];
            t.fillRect(0, 0, cell * 2, cell * 2);
            t.fillStyle = colours_1.PIXEL_CHECKER[1];
            t.fillRect(cell, 0, cell, cell);
            t.fillRect(0, cell, cell, cell);
            const pattern = ctx.createPattern(tile, 'repeat');
            if (pattern === null)
                return;
            this.checkerTile = { cell, pattern };
        }
        ctx.fillStyle = this.checkerTile.pattern;
        ctx.fillRect(0, 0, this.project.width, this.project.height);
    }
    /** The pixel grid (one line a drawing pixel, from 4x) and the tile grid (every `tileGrid` pixels), each line exactly one screen pixel. */
    paintPixelGrid(ctx) {
        const { width, height, pixel } = this.project;
        if (pixel === undefined)
            return;
        const thin = 1 / (this.view.zoom * this.dpr);
        // A line's middle is the middle of a screen pixel, or it would be two pale pixels wide.
        const mid = thin / 2;
        const lines = (step, colour) => {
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
        if (this.view.zoom * this.dpr >= pixel_1.GRID_FROM_ZOOM - 1e-6)
            lines(1, colours_1.PIXEL_GRID);
        if (pixel.tileGrid > 0)
            lines(pixel.tileGrid, colours_1.PIXEL_TILE_GRID);
        // TILED: the real sheet's edge, so the copies round it read as copies.
        if (pixel.tiled === true) {
            ctx.lineWidth = thin * 2;
            ctx.strokeStyle = colours_1.PIXEL_TILE_GRID;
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
            ctx.strokeStyle = colours_1.PIXEL_AXIS;
            ctx.stroke();
            ctx.setLineDash([]);
        }
        ctx.restore();
    }
    /** The pixel cursor: a box round the cells the tool would lay at the pen, white then black so it shows on any colour. */
    paintPixelBox(ctx, tool) {
        if (this.hover === null)
            return;
        const { pixelTools } = store_1.useStudio.getState().settings;
        const cx = Math.floor(this.hover.x);
        const cy = Math.floor(this.hover.y);
        const brushed = tool === 'pxpencil' || tool === 'pxeraser' || tool === 'pxshade';
        const cells = brushed ? (0, pixel_1.dabCells)(cx, cy, pixelTools.size, pixelTools.shape) : [[cx, cy]];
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
        const thick = (store_1.useStudio.getState().settings.cursorScale * 1.5) / this.view.zoom;
        ctx.lineWidth = thick;
        // With SYMMETRY on, a box at each twin too: where the mirrored mark will land.
        const pixel = this.project.pixel;
        const place = { symmetry: pixel?.symmetry ?? null, axisX2: pixel?.axisX2 ?? this.project.width, axisY2: pixel?.axisY2 ?? this.project.height, tiled: false };
        const corners = (0, pixel_1.mirrorCell)(x0, y0, place);
        const ends = (0, pixel_1.mirrorCell)(x1 - 1, y1 - 1, place);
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
    drawLiveRuns(runs, colour) {
        this.drawLiveMarks(runs === null ? null : [{ colour, runs }]);
    }
    /** Several pixel marks while the pen is down (DITHER's two colours), on every copy when TILED; null wipes them. */
    drawLiveMarks(marks) {
        const stage = this.stage;
        if (stage === null)
            return;
        const ctx = this.ctxOf(stage.live);
        if (ctx === null)
            return;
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
                for (let i = 0; i + 2 < runs.length; i += 3)
                    ctx.fillRect(runs[i + 1] + dx, runs[i] + dy, runs[i + 2] - runs[i + 1] + 1, 1);
            }
        }
        ctx.restore();
    }
    paintAbove() {
        const stage = this.stage;
        if (stage === null)
            return;
        const ctx = this.ctxOf(stage.above);
        if (ctx === null)
            return;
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
        (0, composite_1.composite)(ctx, this.compositeOptions('above'));
        ctx.restore();
        this.aboveHasPaint = true;
        stage.above.style.visibility = 'visible';
    }
    paintUi() {
        const stage = this.stage;
        if (stage === null)
            return;
        const ctx = this.ctxOf(stage.ui);
        if (ctx === null)
            return;
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, stage.ui.width, stage.ui.height);
        // Hidden during a stroke: the ring and the grid would only be in the way of the mark.
        stage.ui.style.visibility = this.live === null ? 'visible' : 'hidden';
        if (this.live !== null)
            return;
        const m = this.viewMatrix();
        ctx.setTransform(m.a, m.b, m.c, m.d, m.e, m.f);
        if (this.project.safeArea)
            this.paintSafeArea(ctx);
        if (this.isPixel)
            this.paintPixelGrid(ctx);
        for (const painter of this.uiPainters) {
            ctx.save();
            painter(ctx);
            ctx.restore();
        }
        this.paintRing(ctx);
    }
    /** The safe-area guide: 90% and 80% of the sheet. */
    paintSafeArea(ctx) {
        const { width, height } = this.project;
        ctx.save();
        ctx.strokeStyle = colours_1.SAFE_AREA;
        ctx.lineWidth = 1.5 / this.view.zoom;
        for (const share of [0.9, 0.8])
            ctx.strokeRect((width * (1 - share)) / 2, (height * (1 - share)) / 2, width * share, height * share);
        ctx.restore();
    }
    paintRing(ctx) {
        if (this.hover === null)
            return;
        const state = store_1.useStudio.getState();
        const brush = this.brushForTool(state.tool);
        const m = this.viewMatrix();
        ctx.setTransform(m.a, m.b, m.c, m.d, m.e, m.f);
        if ((0, store_1.isPixelTool)(state.tool) || (this.isPixel && state.tool === 'pick')) {
            this.paintPixelBox(ctx, state.tool);
            return;
        }
        const thick = (state.settings.cursorScale * 1.5) / this.view.zoom;
        const radius = brush !== null && !brushes_1.BRUSH_SHAPES[brush].press ? Math.max(2 / this.view.zoom, state.brushes[brush].size / 2) : 6 / this.view.zoom;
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
    brushForTool(tool) {
        return tool === 'lasso' || tool === 'rect' || tool === 'pick' || tool === 'hand' || tool === 'shift' || (0, store_1.isPixelTool)(tool) ? null : tool;
    }
    /** Where the pen is on the stage, or null. */
    get hoverScreen() {
        if (this.hover === null)
            return null;
        const p = this.viewMatrix(false).transformPoint(new DOMPoint(this.hover.x, this.hover.y));
        return { x: p.x, y: p.y };
    }
    setHover(point) {
        this.hover = point;
        if (this.onHoverMove !== null) {
            if (point === null) {
                this.onHoverMove(null);
            }
            else {
                const p = this.viewMatrix(false).transformPoint(new DOMPoint(point.x, point.y));
                this.onHoverMove({ x: p.x, y: p.y });
            }
        }
        if (this.stage !== null && this.live === null)
            this.paintUi();
    }
    // ── strokes ────────────────────────────────────────────────────────────────────────────
    /** Why this layer can't be drawn on right now, in a few words, or null if it can. */
    refusal(node, plane) {
        if (node === null || node.kind !== 'layer')
            return 'PICK A LAYER';
        let at = node;
        while (at !== null) {
            if (at.locked)
                return 'LAYER LOCKED';
            at = at.parent === null ? null : (0, project_1.findNode)(this.project, at.parent);
        }
        if (node.planeLocked[plane])
            return `${plane.toUpperCase()} LOCKED`;
        return null;
    }
    /** The cel a stroke on this frame lands in. */
    celForDrawing(node) {
        if ((0, tags_1.tagBehaviours)(this.project, node)?.holdWholeShot === true)
            return node.cels[0] ?? null;
        return (0, project_1.celAt)(node, this.frame);
    }
    /** Can a new drawing be started here by simply drawing? */
    mayStartDrawing(node) {
        return (0, tags_1.tagBehaviours)(this.project, node)?.autoNewDrawing !== false;
    }
    beginStroke(x, y, pressure, tilt, time, simulated, brushOverride) {
        const state = store_1.useStudio.getState();
        if (this.live !== null || state.playing)
            return false;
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
        const node = (0, project_1.findNode)(state.project, state.layerId);
        const brush = brushOverride ?? this.brushForTool(state.tool);
        if (brush === null)
            return false;
        const figure = node !== null && (0, tags_1.isFigure)(state.project, node);
        const plane = figure ? state.plane : 'line';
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
        const live = (0, tags_1.liveBehaviours)(state.project, node, state.smartOn);
        const first = this.pressurePoint(x, y, pressure, tilt, simulated);
        // A tag can ask for its own steadiness (Ink's is higher), unless the person has steadied this brush more themselves.
        const tagSteady = (0, tags_1.tagBehaviours)(state.project, node)?.layerDefaults.stabiliser ?? 0;
        const stabiliser = new brushes_1.Stabiliser(Math.max(settings.stabiliser, tagSteady));
        const stroke = {
            kind: 'stroke',
            id: `s_${Date.now().toString(36)}${Math.floor(Math.random() * 46656).toString(36)}`,
            plane,
            brush,
            colour: state.colour,
            size: settings.size,
            opacity: settings.opacity,
            points: [stabiliser.push(first[0], first[1], first[2], time)],
            simulated: simulated || undefined,
            smartAtDrawTime: (0, tags_1.smartsForStroke)(live),
        };
        const liveStroke = { layerId: node.id, plane, stroke, predicted: [], stabiliser, lastRaw: first, reachesLines: figure && live !== null && !live.protectLines, mask: null, working: null, workingKey: null };
        if (brushes_1.BRUSH_SHAPES[brush].erases) {
            const cel = this.celForDrawing(node);
            if (cel === null) {
                this.notify('NOTHING TO ERASE HERE');
                return false;
            }
            const key = (0, planes_1.planeKey)(cel.drawingId, plane);
            const canvas = this.planes.openNow(key);
            if (canvas === null)
                return false;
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
    prepareLiveMask() {
        const live = this.live;
        if (live === null || this.liveMaskFor === null)
            return;
        const [x, y] = live.stroke.points[0];
        live.mask = this.liveMaskFor(live, x, y);
    }
    pressurePoint(x, y, pressure, tilt, simulated) {
        const { settings } = store_1.useStudio.getState();
        if (simulated)
            return [x, y, 0.5];
        const curved = (0, brushes_1.applyCurve)(pressure, settings.pressure);
        const shaped = settings.tilt ? (0, brushes_1.tiltPressure)(curved, tilt) : curved;
        return [x, y, Math.max(0.02, shaped)];
    }
    extendStroke(points, predicted) {
        const live = this.live;
        if (live === null)
            return;
        const simulated = live.stroke.simulated === true;
        for (const point of points) {
            const raw = this.pressurePoint(point.x, point.y, point.pressure, point.tilt, simulated);
            live.lastRaw = raw;
            live.stroke.points.push(live.stabiliser.push(raw[0], raw[1], raw[2], point.time));
        }
        live.predicted = predicted.map((point) => this.pressurePoint(point.x, point.y, point.pressure, point.tilt, simulated));
        this.drawLive();
    }
    drawLive() {
        const live = this.live;
        const stage = this.stage;
        if (live === null || stage === null)
            return;
        const shape = { ...live.stroke, points: live.predicted.length > 0 ? [...live.stroke.points, ...live.predicted] : live.stroke.points };
        if (live.working !== null && live.workingKey !== null) {
            // An eraser shows by cutting a working copy of the plane, so what it uncovers is really there.
            const source = this.planes.peek(live.workingKey);
            const ctx = live.working.getContext('2d');
            if (ctx === null)
                return;
            ctx.setTransform(1, 0, 0, 1, 0, 0);
            ctx.clearRect(0, 0, live.working.width, live.working.height);
            if (source !== null)
                ctx.drawImage(source, 0, 0);
            const bounds = (0, paint_1.strokeBounds)(shape, live.working.width, live.working.height);
            if (bounds !== null)
                (0, paint_1.paintStroke)(ctx, shape, bounds, live.mask);
            this.paintBelow();
            return;
        }
        const ctx = this.ctxOf(stage.live);
        if (ctx === null)
            return;
        ctx.save();
        this.prepare(ctx, stage.live);
        (0, paint_1.fillStroke)(ctx, shape, { last: false });
        if (live.mask !== null) {
            ctx.globalCompositeOperation = 'destination-in';
            ctx.globalAlpha = 1;
            ctx.drawImage(live.mask.canvas, live.mask.x, live.mask.y);
        }
        ctx.restore();
    }
    clearLiveCanvas() {
        const stage = this.stage;
        if (stage === null)
            return;
        const ctx = this.ctxOf(stage.live);
        if (ctx === null)
            return;
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, stage.live.width, stage.live.height);
    }
    /** Right-click, Esc or a lost pen: the stroke is dropped as if it never happened. */
    cancelStroke() {
        if (this.live === null)
            return;
        this.live = null;
        this.paintNow();
        this.clearLiveCanvas();
    }
    endStroke() {
        const live = this.live;
        if (live === null)
            return;
        const { stroke } = live;
        // The line ends where the pen did, however far a stabiliser had it trailing.
        const end = stroke.points[stroke.points.length - 1];
        if (stroke.points.length > 1 && (end[0] !== live.lastRaw[0] || end[1] !== live.lastRaw[1]))
            stroke.points.push(live.lastRaw);
        this.lastCommit = performance.now();
        const before = this.project;
        const node = (0, project_1.findNode)(before, live.layerId);
        if (node === null) {
            this.cancelStroke();
            return;
        }
        let after = before;
        let cel = this.celForDrawing(node);
        if (cel === null) {
            const made = (0, project_1.addDrawing)(after, node.id, this.frame, store_1.useStudio.getState().settings.defaultHold);
            after = made.project;
            cel = made.cel;
        }
        const bounds = (0, paint_1.strokeBounds)(stroke, before.width, before.height);
        const key = (0, planes_1.planeKey)(cel.drawingId, live.plane);
        const generation = this.generation;
        const finish = (canvas) => {
            const mask = live.mask;
            const ctx = canvas.getContext('2d');
            const patches = [];
            if (ctx !== null && bounds !== null) {
                const copyBefore = (0, history_1.copyRect)(canvas, bounds);
                (0, paint_1.paintStroke)(ctx, stroke, bounds, mask);
                patches.push({ key, rect: bounds, before: copyBefore, after: (0, history_1.copyRect)(canvas, bounds) });
                this.planes.markDirty(key);
            }
            let landed = (0, project_1.addOp)(after, cel.drawingId, live.plane, stroke);
            // Protect Lines off: an eraser used on the colour goes through to the lines as well.
            const lineKey = (0, planes_1.planeKey)(cel.drawingId, 'line');
            const lines = brushes_1.BRUSH_SHAPES[stroke.brush].erases && live.plane === 'colour' && live.reachesLines ? this.planes.peek(lineKey) : null;
            if (lines !== null && bounds !== null) {
                const lineCtx = lines.getContext('2d');
                if (lineCtx !== null) {
                    const copyLines = (0, history_1.copyRect)(lines, bounds);
                    const lineStroke = { ...stroke, id: `${stroke.id}l`, plane: 'line' };
                    (0, paint_1.paintStroke)(lineCtx, lineStroke, bounds, null);
                    patches.push({ key: lineKey, rect: bounds, before: copyLines, after: (0, history_1.copyRect)(lines, bounds) });
                    this.planes.markDirty(lineKey);
                    landed = (0, project_1.addOp)(landed, cel.drawingId, 'line', lineStroke);
                }
            }
            this.live = null;
            this.pushStep(stroke.brush === 'eraser' ? 'ERASE' : 'STROKE', before, landed, patches);
            // The whole frame goes back on `below` before the live stroke is wiped, so nothing flickers off between the two.
            this.paintNow();
            this.clearLiveCanvas();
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
                if (generation === this.generation && this.live === live)
                    finish(opened);
            });
        };
        const waitFor = this.commitMask?.(live) ?? null;
        if (waitFor === null) {
            land();
            return;
        }
        void waitFor.then((mask) => {
            if (generation !== this.generation || this.live !== live)
                return;
            live.mask = mask;
            land();
        });
    }
    /** Sample the visible colour under a point of the sheet. */
    pickColour(x, y) {
        const { project } = this;
        if (x < 0 || y < 0 || x >= project.width || y >= project.height)
            return null;
        const sample = new OffscreenCanvas(1, 1);
        const ctx = sample.getContext('2d', { willReadFrequently: true });
        if (ctx === null)
            return null;
        ctx.translate(-Math.floor(x), -Math.floor(y));
        // A pixel sheet is see-through: a clear pixel has no colour to give.
        if (!this.isPixel) {
            ctx.fillStyle = project.background;
            ctx.fillRect(0, 0, project.width, project.height);
        }
        (0, composite_1.composite)(ctx, { ...this.compositeOptions('all'), showOnion: false, lightTable: false });
        const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
        if (this.isPixel && a === 0)
            return null;
        return `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
    }
    // ── undo ───────────────────────────────────────────────────────────────────────────────
    inQueue(job) {
        this.queuedJobs += 1;
        const run = () => job().finally(() => {
            this.queuedJobs -= 1;
            if (this.queuedJobs === 0)
                this.onIdle?.();
        });
        this.queue = this.queue.then(run, run);
    }
    async applyStep(step, direction, generation) {
        const target = direction === 'undo' ? step.before : step.after;
        for (const patch of step.patches) {
            const canvas = await this.planes.open(patch.key);
            // A slow load can outlast the project it was for.
            if (generation !== this.generation)
                return;
            (0, history_1.restoreRect)(canvas, patch.rect, direction === 'undo' ? patch.before : patch.after);
            this.planes.markDirty(patch.key);
        }
        store_1.useStudio.setState({ frame: step.frame, layerId: (0, project_1.findNode)(target, step.layerId) !== null ? step.layerId : ((0, project_1.firstLayer)(target)?.id ?? '') });
        // A pixel project's own settings (SYMMETRY's lines, TILED, the tile grid) and the PIXEL MODE switch itself are not undo steps: undoing a
        // stroke keeps them as they are.
        const next = { ...target, pixel: this.project.pixel };
        if (next.pixel === undefined)
            delete next.pixel;
        this.setProject(next);
        this.notify(`${direction === 'undo' ? 'UNDID' : 'REDID'} ${step.label}`);
        this.afterHistory();
    }
    undo() {
        this.stepHistory('undo');
    }
    redo() {
        this.stepHistory('redo');
    }
    stepHistory(direction) {
        if (this.live !== null)
            return;
        const generation = this.generation;
        this.inQueue(async () => {
            if (generation !== this.generation)
                return;
            const step = direction === 'undo' ? this.history.takeUndo() : this.history.takeRedo();
            if (step !== null)
                await this.applyStep(step, direction, generation);
        });
    }
    // ── the timeline ───────────────────────────────────────────────────────────────────────
    goToFrame(frame) {
        // A stroke belongs to the frame it started on.
        if (this.live !== null)
            return;
        const { project } = this;
        const next = Math.max(0, Math.round(frame));
        if (next === this.frame)
            return;
        if (next >= project.frames)
            this.tweak((p) => ({ ...p, frames: next + 1 }));
        store_1.useStudio.setState({ frame: next });
        this.invalidate();
    }
    stepDrawing(direction) {
        const node = this.activeLayer;
        if (node === null)
            return;
        const at = (0, project_1.neighbourFrame)(node, this.frame, direction);
        if (at !== null)
            this.goToFrame(at);
    }
    // ── saving ─────────────────────────────────────────────────────────────────────────────
    startAutosave() {
        if (this.autosaveTimer !== null)
            clearInterval(this.autosaveTimer);
        this.autosaveTimer = setInterval(() => {
            const seconds = store_1.useStudio.getState().settings.autosaveSeconds;
            // Only once the pen has been quiet a moment, however often the timer fires.
            if (performance.now() - this.lastCommit >= Math.min(1000, seconds * 1000))
                void this.autosave();
        }, Math.max(2, store_1.useStudio.getState().settings.autosaveSeconds) * 1000);
    }
    restartAutosave() {
        this.startAutosave();
    }
    needsSaving() {
        return this.project !== this.lastSaved || this.planes.hasDirty();
    }
    /** Everything changed since the last autosave, into browser storage. One save at a time: asking during a save waits for it, then saves what's left. */
    autosave() {
        if (this.saveJob !== null)
            return this.saveJob.then(() => this.autosave());
        if (this.live !== null || !this.needsSaving())
            return Promise.resolve();
        this.saveJob = this.runSave().finally(() => {
            this.saveJob = null;
        });
        return this.saveJob;
    }
    async runSave() {
        const project = this.project;
        const planes = this.planes;
        const generation = this.generation;
        const previous = this.lastSaved;
        store_1.useStudio.setState({ saveState: 'saving' });
        let ok = false;
        try {
            // Pictures first, and the data only if they all landed: data with no matching picture would load as an older drawing.
            ok = await planes.flush();
            if (ok) {
                const changed = Object.values(project.drawings).filter((drawing) => previous === null || previous.drawings[drawing.id] !== drawing);
                await (0, storage_1.saveProjectData)(project, changed, Date.now());
                if (generation === this.generation) {
                    await (0, storage_1.setMeta)('current', project.id);
                    this.lastSaved = project;
                    void this.keepVersion(project);
                }
            }
        }
        catch {
            ok = false;
        }
        if (generation !== this.generation)
            return;
        store_1.useStudio.setState({ saveState: ok ? (this.needsSaving() ? 'waiting' : 'saved') : 'failed' });
        if (!ok)
            this.notify('COULD NOT SAVE IN THIS BROWSER. SAVE TO A FILE.', true);
    }
    /** Every five minutes of work, an older version of the project, kept as a whole project file. */
    async keepVersion(project) {
        const keep = store_1.useStudio.getState().settings.keepVersions;
        const now = Date.now();
        if (keep <= 0 || now - this.lastVersion < VERSION_EVERY_MS)
            return;
        if (this.lastVersion === 0) {
            // A fresh visit starts its clock: nothing has changed yet that's worth a copy.
            this.lastVersion = now;
            return;
        }
        this.lastVersion = now;
        try {
            const blob = await (0, project_file_1.buildProjectFile)(project, (key) => (0, storage_1.readFile)(project.id, (0, planes_1.planeFile)(key)));
            await (0, storage_1.writeFile)(project.id, `versions/${now}.zip`, blob);
            const names = (await (0, storage_1.listFiles)(project.id, 'versions')).sort();
            for (const old of names.slice(0, Math.max(0, names.length - keep)))
                await (0, storage_1.deleteFile)(project.id, `versions/${old}`);
        }
        catch {
            // A version is a nicety: the save itself already landed.
        }
    }
    /** The older versions of this project, newest first. */
    async versions() {
        const names = await (0, storage_1.listFiles)(this.project.id, 'versions');
        return names.map((name) => ({ name, time: Number(name.replace('.zip', '')) })).sort((a, b) => b.time - a.time);
    }
    /** An older version opens as a project of its own; the current one stays as it is. */
    async openVersion(name) {
        const blob = await (0, storage_1.readFile)(this.project.id, `versions/${name}`);
        if (blob === null) {
            this.notify('THAT VERSION IS GONE', true);
            return;
        }
        await this.openFile(blob);
    }
    /** Before leaving a project: true once it's safe. Refused, in words, if it isn't, so a swap never drops unsaved pictures. */
    async readyToLeave() {
        if (this.live !== null)
            return false;
        await this.autosave();
        if (!this.needsSaving())
            return true;
        this.notify('NOT SAVED YET, SO STAYING HERE. TRY AGAIN OR SAVE TO A FILE.', true);
        return false;
    }
    /** A plane's picture for a project file: the live one if it's newer than storage. */
    async pictureFor(key) {
        const live = this.planes.isDirty(key) ? this.planes.peek(key) : null;
        if (live !== null)
            return live.convertToBlob({ type: 'image/png' });
        const stored = await (0, storage_1.readFile)(this.project.id, (0, planes_1.planeFile)(key));
        if (stored !== null)
            return stored;
        return (await this.planes.open(key)).convertToBlob({ type: 'image/png' });
    }
    /** The whole project as a file. It holds every picture, even if browser storage has been failing. */
    async saveToFile() {
        await this.autosave();
        const project = this.project;
        this.notify('BUILDING THE FILE...');
        try {
            const blob = await (0, project_file_1.buildProjectFile)(project, (key) => this.pictureFor(key));
            const saved = await (0, project_file_1.saveBlobAs)(blob, `${(0, project_file_1.safeFileName)(project.name)}${project_file_1.FILE_EXTENSION}`, 'ANIMATE project', ['.zip']);
            if (saved) {
                store_1.useStudio.setState({ fileDirty: this.project !== project });
                this.notify('FILE SAVED');
            }
            else {
                this.notify('NOT SAVED');
            }
        }
        catch {
            this.notify('COULD NOT WRITE THE FILE', true);
        }
    }
    /** A project file opened: it becomes a new project in this browser, so nothing here is overwritten. */
    /** `asId` (push 5): a server copy opened in a browser that hasn't got it keeps its own id, so its saves go on in the same server project. */
    async openFile(file, asId) {
        const name = file instanceof File ? file.name : '';
        if (/\.(ase|aseprite)$/i.test(name) || (0, aseprite_file_1.looksLikeAseprite)(new Uint8Array(await file.slice(0, 6).arrayBuffer()))) {
            await this.openAseprite(file, name);
            return;
        }
        if (!(await this.readyToLeave()))
            return;
        this.notify('OPENING...');
        const project = await (0, project_file_1.readProjectFile)(file, asId ?? newProjectId());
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
    async openAseprite(file, name) {
        if (!(await this.readyToLeave()))
            return;
        this.notify('OPENING...');
        let opened;
        try {
            if (file.size > aseprite_file_1.ASE_LIMITS.fileBytes)
                throw new aseprite_file_1.AsepriteRefusal('TOO BIG TO OPEN: THE FILE IS OVER 64 MB. NOTHING WAS OPENED.');
            const sprite = await (0, aseprite_file_1.readAseprite)(new Uint8Array(await file.arrayBuffer()));
            opened = (0, aseprite_file_1.asepriteProject)(sprite, newProjectId(), name.replace(/\.(ase|aseprite)$/i, ''));
        }
        catch (error) {
            this.notify(error instanceof aseprite_file_1.AsepriteRefusal ? error.message : 'THAT ASEPRITE FILE COULD NOT BE READ. NOTHING WAS OPENED.', true);
            return;
        }
        const { project, notes } = opened;
        // Reading takes a while: whatever was drawn meanwhile is saved before the old project is left.
        if (!(await this.readyToLeave()))
            return;
        this.swapProject(project);
        await this.saveWhole(project);
        const big = project.pixel === undefined;
        store_1.useStudio.setState({ openedNotes: notes, panel: big ? 'pixelmode' : notes.length > 0 ? 'opened' : 'none' });
        this.notify('OPENED');
    }
    /** Save a freshly swapped-in project's data in full. */
    async saveWhole(project) {
        await (0, storage_1.saveProjectData)(project, Object.values(project.drawings), Date.now());
        await (0, storage_1.setMeta)('current', project.id);
        this.lastSaved = project;
    }
    async newProject(name, width, height, fps) {
        if (!(await this.readyToLeave()))
            return;
        const project = (0, project_1.createProject)(newProjectId(), name, width, height, fps);
        this.swapProject(project);
        await this.saveWhole(project);
        this.notify('NEW PROJECT');
    }
    /** A new PIXEL project, at most 512 a side unless it was asked for by an art slot (SPEC-pixel-mode.md). */
    async newPixelProject(name, width, height, slot = null) {
        if (!(await this.readyToLeave()))
            return;
        const made = (0, project_1.createPixelProject)(newProjectId(), name, Math.max(1, Math.round(width)), Math.max(1, Math.round(height)), slot);
        // It opens with the palette last used (MY PALETTES), or the house palette the first time.
        const last = (0, palette_library_1.lastUsedPalette)();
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
    setPixelMode(on) {
        if (on === this.isPixel)
            return;
        this.cancelStroke();
        if (!on && this.project.pixel !== undefined)
            this.keptPixel = { projectId: this.project.id, pixel: this.project.pixel };
        const back = this.keptPixel?.projectId === this.project.id ? this.keptPixel.pixel : { tileGrid: 0, slot: null };
        this.tweak((p) => {
            if (on)
                return { ...p, pixel: back };
            const next = { ...p };
            delete next.pixel;
            return next;
        });
        const { tool } = store_1.useStudio.getState();
        const keepsTool = tool === 'pick' || tool === 'hand' || (0, store_1.isPixelTool)(tool) === on;
        store_1.useStudio.setState({ tool: keepsTool ? tool : on ? 'pxpencil' : 'ink', hasSelection: false, selectedStrokes: 0 });
        // Selections and a drag in hand belong to the other kind of tools.
        for (const told of this.onProjectSwap)
            told();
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
    async pixelCopy(divisor) {
        if (!(await this.readyToLeave()))
            return;
        const source = this.project;
        // The project's own store and swap count, held: switching project mid-copy must not mix another project's pixels in.
        const store = this.planes;
        const generation = this.generation;
        const size = (0, pixel_export_1.copySize)(source.width, source.height, divisor);
        this.notify(`MAKING A PIXEL COPY ${size.width} x ${size.height}...`);
        const drawings = {};
        let count = 0;
        for (const [id, drawing] of Object.entries(source.drawings)) {
            const planes = { line: [], colour: [] };
            for (const plane of ['line', 'colour']) {
                if (drawing.planes[plane].length === 0)
                    continue;
                const key = (0, planes_1.planeKey)(id, plane);
                const canvas = store.peek(key) ?? (await store.load(key));
                if (generation !== this.generation)
                    return;
                const ctx = canvas?.getContext('2d', { willReadFrequently: true }) ?? null;
                if (canvas === null || ctx === null)
                    continue;
                const small = (0, pixel_export_1.shrinkHard)(ctx.getImageData(0, 0, source.width, source.height).data, source.width, source.height, divisor);
                for (const mark of (0, pixel_export_1.planeMarks)(small.bytes, small.width, small.height)) {
                    const op = { kind: 'pixel', id: `pc_${count}`, plane, colour: mark.colour, runs: mark.runs };
                    count += 1;
                    planes[plane].push(op);
                }
            }
            drawings[id] = { id, planes };
        }
        const copy = { ...source, id: newProjectId(), name: `${source.name} PIXEL`, width: size.width, height: size.height, drawings, audio: null, pixel: { tileGrid: 0, slot: null } };
        this.swapProject(copy);
        await this.saveWhole(copy);
        this.notify(`PIXEL COPY ${copy.width} x ${copy.height} MADE: THE ORIGINAL IS KEPT`);
    }
    async switchProject(id) {
        if (id === this.project.id)
            return;
        if (!(await this.readyToLeave()))
            return;
        const project = await (0, storage_1.loadProjectData)(id);
        if (project === null) {
            this.notify('THAT PROJECT IS GONE', true);
            return;
        }
        this.swapProject(project);
        await (0, storage_1.setMeta)('current', id);
        this.notify(`OPENED ${project.name}`);
    }
    listProjects() {
        return (0, storage_1.listProjects)();
    }
    /** Delete a project from this browser. If it's the open one, a new blank takes its place. */
    async deleteProject(id) {
        const wasOpen = id === this.project.id;
        await this.saveJob;
        await (0, storage_1.deleteProjectData)(id);
        if (wasOpen) {
            const rest = await (0, storage_1.listProjects)();
            if (rest.length > 0) {
                const next = await (0, storage_1.loadProjectData)(rest[0].id);
                if (next !== null) {
                    this.swapProject(next);
                    await (0, storage_1.setMeta)('current', next.id);
                    return;
                }
            }
            const blank = (0, project_1.createProject)(newProjectId());
            this.swapProject(blank);
            await this.saveWhole(blank);
        }
    }
    // ── tools ──────────────────────────────────────────────────────────────────────────────
    setTool(tool) {
        const state = store_1.useStudio.getState();
        const brush = this.brushForTool(tool);
        const next = { tool };
        if (brush !== null) {
            const node = (0, project_1.findNode)(state.project, state.layerId);
            // On a Figure the brush says which plane: ink on the lines, colour under them.
            if (node !== null && (0, tags_1.isFigure)(state.project, node) && brush !== 'eraser')
                next.plane = brushes_1.BRUSH_SHAPES[brush].colourPlane ? 'colour' : 'line';
        }
        store_1.useStudio.setState(next);
        this.paintUi();
    }
    setBrushSize(brush, size) {
        const state = store_1.useStudio.getState();
        const clamped = Math.max(brushes_1.MIN_BRUSH_SIZE, Math.min(brushes_1.MAX_BRUSH_SIZE, Math.round(size)));
        store_1.useStudio.setState({ brushes: { ...state.brushes, [brush]: { ...state.brushes[brush], size: clamped } } });
        this.paintUi();
    }
    setBrushValue(brush, change) {
        const state = store_1.useStudio.getState();
        store_1.useStudio.setState({ brushes: { ...state.brushes, [brush]: { ...state.brushes[brush], ...change } } });
    }
    persistSettings() {
        (0, store_1.saveSettings)(store_1.useStudio.getState().settings);
    }
    /** Names everything a file holds, for a credits-free check that a project file round-trips. */
    assetIds() {
        return (0, project_file_1.assetIdsOf)(this.project);
    }
    rect(a, b) {
        return { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(a.x - b.x), h: Math.abs(a.y - b.y) };
    }
}
exports.AnimateEngine = AnimateEngine;
let engine = null;
/** The one engine. It lives as long as the tab, so going to another page and back keeps the work and its undo. */
function getEngine() {
    if (engine === null) {
        engine = new AnimateEngine();
        if (typeof window !== 'undefined')
            window.__animate = engine;
    }
    return engine;
}
