'use client';
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = AnimateTimeline;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const engine_1 = require("../../lib/animate/engine");
const planes_1 = require("../../lib/animate/planes");
const layers_1 = require("../../lib/animate/layers");
const project_1 = require("../../lib/animate/project");
const store_1 = require("../../lib/animate/store");
const tags_1 = require("../../lib/animate/tags");
const sound_1 = require("../../lib/animate/sound");
const AnimateBars_1 = require("./AnimateBars");
const AnimateLayers_1 = require("./AnimateLayers");
const explain_1 = require("../../lib/ui/explain");
const ROW_HEIGHT = 30;
const RULER_HEIGHT = 24;
const NAME_WIDTH = 240;
const SOUND_HEIGHT = 32;
/** Room for the scrollbar under the rows. */
const SCROLLBAR = 20;
const MARK_LETTER = { key: 'K', breakdown: 'B', inbetween: 'I' };
const MARK_FILL = { key: 'bg-sun text-ink-plate', breakdown: 'bg-bubble text-ink-plate', inbetween: 'bg-acid text-ink-plate' };
/** A small picture of a drawing, on its cel. */
function CelThumb({ drawingId, width, height }) {
    const ref = (0, react_1.useRef)(null);
    const drawing = (0, store_1.useStudio)((state) => state.project.drawings[drawingId]);
    const sheetW = (0, store_1.useStudio)((state) => state.project.width);
    const sheetH = (0, store_1.useStudio)((state) => state.project.height);
    const background = (0, store_1.useStudio)((state) => state.project.background);
    (0, react_1.useEffect)(() => {
        let live = true;
        const canvas = ref.current;
        if (canvas === null)
            return undefined;
        const paint = async () => {
            const engine = (0, engine_1.getEngine)();
            const planes = [];
            for (const plane of ['colour', 'line']) {
                if ((drawing?.planes[plane].length ?? 0) > 0)
                    planes.push(await engine.planes.open((0, planes_1.planeKey)(drawingId, plane)));
            }
            if (!live)
                return;
            const ctx = canvas.getContext('2d');
            if (ctx === null)
                return;
            ctx.setTransform(1, 0, 0, 1, 0, 0);
            ctx.fillStyle = background;
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.scale(canvas.width / sheetW, canvas.height / sheetH);
            for (const plane of planes)
                ctx.drawImage(plane, 0, 0);
        };
        // Thumbnails wait for a quiet moment; nothing here is worth a stutter.
        const timer = setTimeout(() => void paint(), 120);
        return () => {
            live = false;
            clearTimeout(timer);
        };
    }, [drawing, drawingId, sheetW, sheetH, background]);
    const w = Math.max(8, Math.min(width - 4, 60, (height * sheetW) / sheetH));
    const h = Math.max(6, Math.round((w * sheetH) / sheetW));
    return (0, jsx_runtime_1.jsx)("canvas", { ref: ref, width: w, height: h, "aria-hidden": "true", className: "pointer-events-none" });
}
function CelBox({ cel, layerId, cellWidth, active }) {
    const engine = (0, engine_1.getEngine)();
    const showThumbs = (0, store_1.useStudio)((state) => state.settings.showThumbnails);
    const [preview, setPreview] = (0, react_1.useState)(null);
    // Dragging a cel's end changes its hold; dragging its body moves it. Both are one undo step, made on letting go.
    const drag = (event, kind) => {
        event.preventDefault();
        event.stopPropagation();
        const startX = event.clientX;
        const target = event.currentTarget;
        target.setPointerCapture(event.pointerId);
        store_1.useStudio.setState({ layerId });
        let moved = false;
        const at = (point) => Math.round((point - startX) / cellWidth);
        const onMove = (move) => {
            const delta = at(move.clientX);
            if (delta !== 0)
                moved = true;
            setPreview(kind === 'end' ? { frame: cel.frame, length: Math.max(1, cel.length + delta) } : { frame: Math.max(0, cel.frame + delta), length: cel.length });
        };
        const onUp = (up) => {
            target.removeEventListener('pointermove', onMove);
            target.removeEventListener('pointerup', onUp);
            target.removeEventListener('pointercancel', onUp);
            setPreview(null);
            const delta = at(up.clientX);
            if (up.type === 'pointercancel')
                return;
            if (!moved || delta === 0) {
                if (kind === 'move')
                    engine.goToFrame(cel.frame);
                return;
            }
            if (kind === 'end')
                engine.edit('EXPOSURE', (project) => (0, project_1.setExposure)(project, layerId, cel.id, cel.length + delta, up.shiftKey));
            else
                engine.edit('MOVE DRAWING', (project) => (0, project_1.moveCel)(project, layerId, cel.id, cel.frame + delta));
        };
        target.addEventListener('pointermove', onMove);
        target.addEventListener('pointerup', onUp);
        target.addEventListener('pointercancel', onUp);
    };
    const frame = preview?.frame ?? cel.frame;
    const length = preview?.length ?? cel.length;
    const width = length * cellWidth;
    return ((0, jsx_runtime_1.jsxs)("div", { className: `absolute top-0.5 flex touch-none items-center gap-0.5 overflow-hidden border-line ${active ? 'border-bubble' : 'border-ink'} bg-paper`, style: { left: frame * cellWidth, width: width - 1, height: ROW_HEIGHT - 6 }, "data-animate-cel": cel.id, "data-frame": cel.frame, "data-length": cel.length, children: [(0, jsx_runtime_1.jsxs)("button", { type: "button", "aria-label": `Drawing at frame ${cel.frame + 1}, held ${cel.length} frames, ${cel.mark}`, ...(0, explain_1.explain)('Goes to the frame where this drawing starts; drag it to move the drawing along the timeline.', 'Drag its right edge to hold it longer; with SHIFT the later drawings are pushed along.'), className: "flex h-full min-w-0 flex-1 cursor-pointer items-center gap-0.5 overflow-hidden text-label", onPointerDown: (event) => drag(event, 'move'), onClick: (event) => {
                    // A key press on the row (Enter on a focused cel): pointer presses already did this on the way up.
                    if (event.detail === 0)
                        engine.goToFrame(cel.frame);
                }, children: [(0, jsx_runtime_1.jsx)("span", { className: `flex h-full w-3.5 shrink-0 items-center justify-center ${MARK_FILL[cel.mark]}`, children: MARK_LETTER[cel.mark] }), showThumbs && width >= 30 && (0, jsx_runtime_1.jsx)(CelThumb, { drawingId: cel.drawingId, width: width - 22, height: ROW_HEIGHT - 9 })] }), (0, jsx_runtime_1.jsx)("span", { role: "presentation", title: "DRAG TO HOLD LONGER", "data-animate-cel-end": true, className: "absolute right-0 top-0 h-full w-2 cursor-ew-resize bg-ink", onPointerDown: (event) => drag(event, 'end') })] }));
}
function onResize(changed) {
    window.addEventListener('resize', changed);
    return () => window.removeEventListener('resize', changed);
}
/** A line at least one SCREEN pixel wide, in page pixels: a hair over, as a thinner one falls between screen pixels and drops out at 80% zoom. */
function useLineWidth() {
    const ratio = (0, react_1.useSyncExternalStore)(onResize, () => (typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1), () => 1);
    return Math.max(1, 1.001 / ratio);
}
function Row({ node, cellWidth }) {
    const line = useLineWidth();
    const frame = (0, store_1.useStudio)((state) => state.frame);
    const isActive = (0, store_1.useStudio)((state) => state.layerId === node.id);
    const tagColour = (0, store_1.useStudio)((state) => (0, tags_1.tagOf)(state.project, node)?.colour ?? null);
    const here = node.cels.find((c) => c.frame <= frame && frame < c.frame + c.length)?.id ?? null;
    return ((0, jsx_runtime_1.jsxs)("div", { className: "relative", style: {
            // Its wrapper's line under it makes up the rest, so a row and its name stay level however many layers there are.
            height: ROW_HEIGHT - 1,
            // A line per frame, and a thin hatch: a frame nothing covers reads as empty.
            backgroundImage: `repeating-linear-gradient(to right, var(--color-ink) 0 ${line}px, transparent ${line}px ${cellWidth}px), repeating-linear-gradient(135deg, var(--color-chrome-dark) 0 2px, transparent 2px 7px)`,
            opacity: isActive ? 1 : 0.85,
        }, onPointerDown: (event) => {
            if (event.target !== event.currentTarget)
                return;
            const box = event.currentTarget.getBoundingClientRect();
            const picked = Math.max(0, Math.floor((event.clientX - box.left) / cellWidth));
            store_1.useStudio.setState({ layerId: node.id });
            (0, engine_1.getEngine)().goToFrame(picked);
        }, children: [tagColour !== null && (0, jsx_runtime_1.jsx)("div", { "aria-hidden": "true", className: "pointer-events-none absolute inset-x-0 top-0 h-0.5", style: { backgroundColor: tagColour } }), node.cels.map((cel) => ((0, jsx_runtime_1.jsx)(CelBox, { cel: cel, layerId: node.id, cellWidth: cellWidth, active: cel.id === here && isActive }, cel.id)))] }));
}
function Ruler({ cellWidth, count }) {
    const fps = (0, store_1.useStudio)((state) => state.project.fps);
    const range = (0, store_1.useStudio)((state) => state.project.range);
    const every = Math.max(1, Math.ceil(fps / 2));
    const labels = [];
    for (let f = 0; f < count; f += every)
        labels.push(f);
    const scrub = (event) => {
        event.preventDefault();
        const target = event.currentTarget;
        target.setPointerCapture(event.pointerId);
        const go = (clientX) => {
            const box = target.getBoundingClientRect();
            (0, engine_1.getEngine)().goToFrame(Math.max(0, Math.floor((clientX - box.left) / cellWidth)));
        };
        go(event.clientX);
        const onMove = (move) => go(move.clientX);
        const onUp = () => {
            target.removeEventListener('pointermove', onMove);
            target.removeEventListener('pointerup', onUp);
            target.removeEventListener('pointercancel', onUp);
        };
        target.addEventListener('pointermove', onMove);
        target.addEventListener('pointerup', onUp);
        target.addEventListener('pointercancel', onUp);
    };
    return ((0, jsx_runtime_1.jsxs)("div", { "data-animate-ruler": true, className: "relative cursor-ew-resize touch-none border-b-line border-ink bg-sun-pale", style: { height: RULER_HEIGHT, width: count * cellWidth }, onPointerDown: scrub, children: [range !== null && (0, jsx_runtime_1.jsx)("div", { className: "absolute inset-y-0 bg-bubble-pale opacity-50", style: { left: range.in * cellWidth, width: (range.out - range.in + 1) * cellWidth } }), labels.map((f) => ((0, jsx_runtime_1.jsx)("span", { className: "pointer-events-none absolute top-0 border-l-line border-ink pl-0.5 text-label text-ink", style: { left: f * cellWidth }, children: f + 1 }, f)))] }));
}
/** The sound as a picture, one bar per frame, so a mouth can be timed by eye. */
function SoundRow({ cellWidth, count }) {
    const track = (0, store_1.useStudio)((state) => state.project.audio);
    const fps = (0, store_1.useStudio)((state) => state.project.fps);
    const ready = (0, store_1.useStudio)((state) => state.soundReady);
    const ref = (0, react_1.useRef)(null);
    (0, react_1.useEffect)(() => {
        const canvas = ref.current;
        if (canvas === null || track === null)
            return;
        const peaks = (0, sound_1.soundPeaks)(track, fps);
        const ctx = canvas.getContext('2d');
        if (ctx === null)
            return;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        if (peaks === null)
            return;
        ctx.fillStyle = getComputedStyle(canvas).getPropertyValue('--color-acid');
        const across = canvas.width / count;
        for (let f = 0; f < peaks.length; f += 1) {
            const x = (track.frame + f) * across;
            if (x > canvas.width)
                break;
            const h = Math.max(1, peaks[f] * canvas.height);
            ctx.fillRect(x, (canvas.height - h) / 2, Math.max(1, across - 1), h);
        }
    }, [track, fps, count, ready]);
    if (track === null)
        return null;
    return ((0, jsx_runtime_1.jsx)("div", { className: "relative border-b border-ink", style: { height: SOUND_HEIGHT }, "data-animate-sound-row": true, children: (0, jsx_runtime_1.jsx)("canvas", { ref: ref, width: Math.min(8000, count * cellWidth), height: SOUND_HEIGHT, className: "absolute inset-0 h-full w-full", "aria-hidden": "true" }) }));
}
function Playhead({ cellWidth }) {
    const frame = (0, store_1.useStudio)((state) => state.frame);
    return (0, jsx_runtime_1.jsx)("div", { "aria-hidden": "true", "data-animate-playhead": true, className: "pointer-events-none absolute inset-y-0 z-10 border-x-line border-bubble", style: { left: frame * cellWidth, width: cellWidth } });
}
/** A row's name, picks the layer. */
function RowName({ node }) {
    const active = (0, store_1.useStudio)((state) => state.layerId === node.id);
    const project = (0, store_1.useStudio)((state) => state.project);
    return ((0, jsx_runtime_1.jsxs)("button", { type: "button", "aria-pressed": active, className: `flex w-full cursor-pointer items-center truncate border-b border-ink px-1 text-left text-key ${active ? 'bg-ink text-paper' : 'text-ink'}`, style: { height: ROW_HEIGHT }, onClick: () => (0, layers_1.selectRow)(node.id), "data-animate-row-name": node.id, ...(0, explain_1.explain)(node.kind === 'folder' ? 'Picks this folder in the layer list too.' : 'Picks this layer to draw on.', 'The row shows its drawings across the frames.'), children: [(0, jsx_runtime_1.jsx)("span", { className: "truncate", style: { paddingLeft: (0, project_1.depthOf)(project, node) * 8 }, children: node.kind === 'folder' ? `${node.name} /` : node.name }), (0, jsx_runtime_1.jsx)("span", { className: "ml-auto pl-1", children: (0, jsx_runtime_1.jsx)(AnimateLayers_1.TagChip, { project: project, node: node }) })] }));
}
/** The timeline, as thin as it can be: PLAY, where we are and its menu, then layers as rows and frames as columns, each drawing a box as long as it's held. */
function AnimateTimeline() {
    const project = (0, store_1.useStudio)((state) => state.project);
    const frame = (0, store_1.useStudio)((state) => state.frame);
    const layerId = (0, store_1.useStudio)((state) => state.layerId);
    const uiScale = (0, store_1.useStudio)((state) => state.settings.uiScale);
    const cellWidth = (0, store_1.useStudio)((state) => state.settings.frameWidth);
    const rowsShown = (0, store_1.useStudio)((state) => state.settings.timelineRows);
    const hasSound = (0, store_1.useStudio)((state) => state.project.audio !== null);
    const scroller = (0, react_1.useRef)(null);
    const rows = (0, project_1.visibleRows)(project);
    const count = Math.max(project.frames + 24, frame + 24);
    // The playhead stays in view, on playback as well as on stepping.
    (0, react_1.useEffect)(() => {
        const box = scroller.current;
        if (box === null)
            return;
        const x = NAME_WIDTH + frame * cellWidth;
        if (x < box.scrollLeft + NAME_WIDTH || x + cellWidth > box.scrollLeft + box.clientWidth)
            box.scrollLeft = x - NAME_WIDTH - box.clientWidth / 3;
    }, [frame, cellWidth]);
    // So does the layer in hand, however few rows are showing.
    const activeAt = rows.findIndex((node) => node.id === layerId);
    (0, react_1.useEffect)(() => {
        const box = scroller.current;
        if (box === null || activeAt < 0)
            return;
        const top = RULER_HEIGHT + (hasSound ? SOUND_HEIGHT : 0) + activeAt * ROW_HEIGHT;
        const pinned = RULER_HEIGHT + (hasSound ? SOUND_HEIGHT : 0);
        if (top - pinned < box.scrollTop)
            box.scrollTop = top - pinned;
        else if (top + ROW_HEIGHT > box.scrollTop + box.clientHeight)
            box.scrollTop = top + ROW_HEIGHT - box.clientHeight;
    }, [activeAt, hasSound, rowsShown]);
    return ((0, jsx_runtime_1.jsx)("section", { "aria-label": "Timeline", className: "shrink-0 border-t-line border-ink bg-sun-pale", style: { zoom: uiScale }, children: (0, jsx_runtime_1.jsx)("div", { ref: scroller, className: "overflow-auto bg-paper", style: { maxHeight: RULER_HEIGHT + (hasSound ? SOUND_HEIGHT : 0) + rowsShown * ROW_HEIGHT + SCROLLBAR }, children: (0, jsx_runtime_1.jsxs)("div", { className: "flex", style: { width: NAME_WIDTH + count * cellWidth }, children: [(0, jsx_runtime_1.jsxs)("div", { className: "left-0 z-30 shrink-0 border-r-line border-ink bg-sun-pale md:sticky", style: { width: NAME_WIDTH }, children: [(0, jsx_runtime_1.jsxs)("div", { className: "sticky top-0 z-10 bg-sun-pale", children: [(0, jsx_runtime_1.jsxs)("div", { className: "flex items-center justify-between gap-1 border-b-line border-ink px-1", style: { height: RULER_HEIGHT }, children: [(0, jsx_runtime_1.jsx)(AnimateBars_1.PlayKey, {}), (0, jsx_runtime_1.jsx)(AnimateBars_1.FrameWords, {}), (0, jsx_runtime_1.jsx)(AnimateBars_1.FramesKey, {})] }), hasSound && ((0, jsx_runtime_1.jsx)("div", { className: "flex items-center truncate border-b border-ink px-1 text-key", style: { height: SOUND_HEIGHT }, children: "SOUND" }))] }), rows.map((node) => ((0, jsx_runtime_1.jsx)(RowName, { node: node }, node.id)))] }), (0, jsx_runtime_1.jsxs)("div", { className: "relative min-w-0 flex-1", children: [(0, jsx_runtime_1.jsxs)("div", { className: "sticky top-0 z-20 bg-paper", children: [(0, jsx_runtime_1.jsx)(Ruler, { cellWidth: cellWidth, count: count }), (0, jsx_runtime_1.jsx)(SoundRow, { cellWidth: cellWidth, count: count })] }), (0, jsx_runtime_1.jsxs)("div", { className: "relative", children: [(0, jsx_runtime_1.jsx)(Playhead, { cellWidth: cellWidth }), rows.map((node) => ((0, jsx_runtime_1.jsx)("div", { className: "border-b border-ink", children: (0, jsx_runtime_1.jsx)(Row, { node: node, cellWidth: cellWidth }) }, node.id)))] })] })] }) }) }));
}
