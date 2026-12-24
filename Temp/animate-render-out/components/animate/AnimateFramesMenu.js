'use client';
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = AnimateFramesMenu;
const jsx_runtime_1 = require("react/jsx-runtime");
const engine_1 = require("../../lib/animate/engine");
const smart_1 = require("../../lib/animate/smart");
const store_1 = require("../../lib/animate/store");
const timeline_1 = require("../../lib/animate/timeline");
const trace_1 = require("../../lib/animate/trace");
const AnimateTiles_1 = require("./AnimateTiles");
const close = () => store_1.useStudio.setState({ panel: 'none' });
function press(item) {
    close();
    item.run();
}
const MIN_FRAME_WIDTH = 8;
const MAX_FRAME_WIDTH = 80;
const MAX_ROWS = 8;
/** What the timeline's old strip of keys did: everything for the frames, in one block by the timeline. One press, and it closes itself. */
function AnimateFramesMenu() {
    const open = (0, store_1.useStudio)((state) => state.panel === 'frames');
    const playMode = (0, store_1.useStudio)((state) => state.project.playMode);
    const range = (0, store_1.useStudio)((state) => state.project.range);
    const fps = (0, store_1.useStudio)((state) => state.project.fps);
    const lightTable = (0, store_1.useStudio)((state) => state.lightTable);
    const uiScale = (0, store_1.useStudio)((state) => state.settings.uiScale);
    const frameWidth = (0, store_1.useStudio)((state) => state.settings.frameWidth);
    const rows = (0, store_1.useStudio)((state) => state.settings.timelineRows);
    const columns = (0, AnimateTiles_1.useTileColumns)(4);
    if (!open)
        return null;
    const mode = (value, label, does) => ({ label, on: playMode === value, run: () => (0, timeline_1.setPlayMode)(value), words: { what: does, why: 'This is how PLAY runs the frames.' } });
    const holds = (hold) => ({
        label: `ON ${hold}S`,
        name: `Layer on ${hold}s`,
        run: () => (0, timeline_1.holdsOn)(hold),
        words: { what: `Makes every drawing on this layer last ${hold} ${hold === 1 ? 'frame' : 'frames'}, one after another.`, why: 'For setting the pace of the whole layer at once.' },
    });
    const drawings = [
        { label: 'NEW DRAWING', run: timeline_1.newDrawing, words: { what: 'Starts a blank drawing on this frame, on the layer you are on.', why: 'Pressed inside a held drawing, the new one starts here.' } },
        { label: 'COPY IT', name: 'Copy the drawing after this one', run: () => void (0, timeline_1.duplicateDrawing)(), words: { what: 'Puts a copy of this drawing right after it and goes there.', why: 'For changing a little from one drawing to the next.' } },
        { label: 'DELETE IT', name: 'Delete the drawing', run: timeline_1.deleteDrawing, words: { what: 'Deletes the drawing on this frame, at once.', why: 'UNDO brings it back.' } },
        { label: 'MARK IT', name: 'Mark it key, breakdown or in-between', run: timeline_1.cycleMark, words: { what: 'Changes this drawing’s mark: key, breakdown or in-between, one after another.', why: 'The mark shows as a letter and colour on the timeline.' } },
        holds(1),
        holds(2),
        holds(3),
        { label: 'CARRY COLOUR', run: () => void (0, smart_1.carryForward)(), words: { what: 'Colours the next drawing from this one, area by area, and goes to it.', why: 'It needs a figure layer and a next drawing.' } },
        { label: 'ADD FRAME', name: 'Insert a frame', run: timeline_1.insertFrame, words: { what: 'Inserts one frame here on this layer.', why: 'For making room, or holding a moment longer.' } },
        { label: 'CUT FRAME', name: 'Remove a frame', run: timeline_1.removeFrame, words: { what: 'Takes one frame out here on this layer.', why: 'For tightening the timing; UNDO brings it back.' } },
    ];
    const playing = [
        mode('loop', 'LOOP', 'Sets playback to go round and round.'),
        mode('pingpong', 'PING-PONG', 'Sets playback to run forwards, then backwards, and so on.'),
        mode('once', 'ONCE', 'Sets playback to run through one time and stop.'),
        { label: 'RANGE IN', run: () => (0, timeline_1.setRangeEnd)('in'), words: { what: 'Starts the playing range at the frame you are on.', why: 'PLAY then keeps to that stretch.' } },
        { label: 'RANGE OUT', run: () => (0, timeline_1.setRangeEnd)('out'), words: { what: 'Ends the playing range at the frame you are on.', why: 'PLAY then keeps to that stretch.' } },
        ...(range === null ? [] : [{ label: `CLEAR ${range.in + 1}-${range.out + 1}`, name: 'Clear the range', run: timeline_1.clearRange, words: { what: 'Clears the playing range, so the whole shot plays again.', why: 'No drawing is changed.' } }]),
    ];
    const more = [
        { label: 'ONION SETUP', name: 'Onion settings', run: () => store_1.useStudio.setState({ panel: 'onion' }), words: { what: 'Opens the onion skin settings: how many drawings show, and how.', why: 'For tuning what you see either side of this drawing.' } },
        { label: 'LIGHT TABLE', on: lightTable, run: trace_1.toggleLightTable, words: { what: lightTable ? 'Switches the light table off.' : 'Switches the light table on: the other layers wash out.', why: 'For seeing the layer you are on clearly.' } },
        { label: 'SOUND', run: () => store_1.useStudio.setState({ panel: 'sound' }), words: { what: 'Opens the sound panel: add a sound to the shot and time it.', why: 'For animating to music or speech.' } },
    ];
    const setFps = (value) => (0, engine_1.getEngine)().tweak((project) => ({ ...project, fps: Math.max(1, Math.min(60, value)) }));
    return ((0, jsx_runtime_1.jsxs)("div", { className: "absolute inset-0 z-30 overflow-hidden", "data-animate-frames-layer": true, children: [(0, jsx_runtime_1.jsx)("button", { type: "button", "aria-label": "Close the timeline menu", tabIndex: -1, className: "absolute inset-0 h-full w-full cursor-default", onPointerDown: close }), (0, jsx_runtime_1.jsx)("div", { role: "dialog", "aria-label": "Timeline menu", "data-animate-frames-menu": true, className: "absolute bottom-1 left-1 max-h-full max-w-full overflow-auto frame bg-paper text-ink", children: (0, jsx_runtime_1.jsxs)("div", { className: "flex flex-col gap-2 p-2", style: { zoom: uiScale }, children: [(0, jsx_runtime_1.jsx)(AnimateTiles_1.TileGrid, { items: drawings, columns: columns, onPress: press }), (0, jsx_runtime_1.jsx)("div", { className: "border-t-line border-ink pt-2", children: (0, jsx_runtime_1.jsx)(AnimateTiles_1.TileGrid, { items: playing, columns: columns, onPress: press }) }), (0, jsx_runtime_1.jsx)("div", { className: "border-t-line border-ink pt-2", children: (0, jsx_runtime_1.jsx)(AnimateTiles_1.TileGrid, { items: more, columns: columns, onPress: press }) }), (0, jsx_runtime_1.jsxs)("div", { className: "flex flex-col gap-1 border-t-line border-ink pt-2", children: [(0, jsx_runtime_1.jsx)(AnimateTiles_1.Stepper, { label: "SPEED", value: `${fps} FPS`, canLess: fps > 1, canMore: fps < 60, less: () => setFps(fps - 1), more: () => setFps(fps + 1), lessWords: { what: 'Plays one frame a second slower.', why: 'The drawings are not changed, only the speed.' }, moreWords: { what: 'Plays one frame a second faster.', why: 'The drawings are not changed, only the speed.' } }), (0, jsx_runtime_1.jsx)(AnimateTiles_1.Stepper, { label: "FRAME WIDTH", value: String(frameWidth), canLess: frameWidth > MIN_FRAME_WIDTH, canMore: frameWidth < MAX_FRAME_WIDTH, less: () => (0, store_1.updateSettings)({ frameWidth: Math.max(MIN_FRAME_WIDTH, frameWidth - 4) }), more: () => (0, store_1.updateSettings)({ frameWidth: Math.min(MAX_FRAME_WIDTH, frameWidth + 4) }), lessWords: { what: 'Draws each frame narrower on the timeline.', why: 'More of the shot fits across.' }, moreWords: { what: 'Draws each frame wider on the timeline.', why: 'Easier to aim at, and the little pictures are bigger.' } }), (0, jsx_runtime_1.jsx)(AnimateTiles_1.Stepper, { label: "ROWS SHOWN", value: String(rows), canLess: rows > 1, canMore: rows < MAX_ROWS, less: () => (0, store_1.updateSettings)({ timelineRows: Math.max(1, rows - 1) }), more: () => (0, store_1.updateSettings)({ timelineRows: Math.min(MAX_ROWS, rows + 1) }), lessWords: { what: 'Shows one layer row fewer in the timeline.', why: 'It leaves more room for the sheet.' }, moreWords: { what: 'Shows one more layer row in the timeline.', why: 'It takes a little room from the sheet.' } })] })] }) })] }));
}
