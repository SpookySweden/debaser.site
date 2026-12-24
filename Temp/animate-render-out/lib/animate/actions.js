"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.toggleFull = toggleFull;
exports.toggleTools = toggleTools;
exports.toggleMenu = toggleMenu;
exports.toggleFramesMenu = toggleFramesMenu;
exports.stepUiScale = stepUiScale;
exports.pixelSizeBy = pixelSizeBy;
exports.addActions = addActions;
exports.addPixelActions = addPixelActions;
exports.runDrawingKey = runDrawingKey;
exports.allActions = allActions;
exports.keyOf = keyOf;
exports.keyName = keyName;
exports.keyLabel = keyLabel;
exports.setKeyCapture = setKeyCapture;
exports.attachKeys = attachKeys;
/**
 * Everything the studio can do from a key, in one list: the keyboard handler, the remap screen and the cheat sheet all read it, so a
 * new action is on all three by being written here.
 */
const side_panel_page_1 = require("../ui/side-panel-page");
const server_keeper_1 = require("./server-keeper");
const brushes_1 = require("./brushes");
const engine_1 = require("./engine");
const pixel_1 = require("./pixel");
const pixel_export_1 = require("./pixel-export");
const pointer_1 = require("./pointer");
const store_1 = require("./store");
function tool(id, label, key, which) {
    return { id: `tool.${id}`, label, group: 'TOOLS', key, run: () => (0, engine_1.getEngine)().setTool(which) };
}
/** The layers, if they were out on the way in to full screen. */
let layersBeforeFull = false;
/** Full screen is the sheet and the timeline and nothing else, so the layers fold away on the way in, and come back on the way out. */
function toggleFull() {
    const { full, showLayers } = store_1.useStudio.getState().settings;
    if (full) {
        (0, store_1.updateSettings)({ full: false, showLayers: showLayers || layersBeforeFull });
        layersBeforeFull = false;
    }
    else {
        layersBeforeFull = showLayers;
        (0, store_1.updateSettings)({ full: true, showLayers: false });
    }
}
/** The tools, at the pen, or in the middle of the sheet if the pen isn't over it. */
function toggleTools() {
    const engine = (0, engine_1.getEngine)();
    const stage = engine.stageSize();
    const { popup, panel } = store_1.useStudio.getState();
    // Opening it shuts any panel: the two can't both be in front.
    if (popup !== null)
        store_1.useStudio.setState({ popup: null });
    else
        store_1.useStudio.setState({ popup: engine.hoverScreen ?? { x: stage.w / 2, y: stage.h / 3 }, panel: panel === 'none' ? panel : 'none' });
    (0, store_1.updateSettings)({ hintSeen: true });
}
function toggleMenu() {
    (0, store_1.updateSettings)({ hintSeen: true });
    togglePanel('menu');
}
function toggleFramesMenu() {
    (0, store_1.updateSettings)({ hintSeen: true });
    togglePanel('frames');
}
function stepUiScale(direction) {
    const { uiScale } = store_1.useStudio.getState().settings;
    const at = store_1.UI_SCALES.indexOf(uiScale);
    const next = store_1.UI_SCALES[Math.max(0, Math.min(store_1.UI_SCALES.length - 1, (at < 0 ? 0 : at) + direction))];
    (0, store_1.updateSettings)({ uiScale: next });
}
/** The PIXEL MODE switch (push 4): off at once; on at once up to 512 a side, otherwise the panel that asks about a pixel copy. */
function pixelModeSwitch() {
    const engine = (0, engine_1.getEngine)();
    if (engine.isPixel)
        engine.setPixelMode(false);
    else if ((0, pixel_export_1.switchRule)(engine.project.width, engine.project.height) === 'switch')
        engine.setPixelMode(true);
    else
        store_1.useStudio.setState({ panel: 'pixelmode' });
}
function togglePanel(panel) {
    const state = store_1.useStudio.getState();
    store_1.useStudio.setState({ panel: state.panel === panel ? 'none' : panel });
}
/** PIXEL MODE: the pixel brush a whole pixel bigger or smaller (1 to 16). */
function pixelSizeBy(step) {
    const { pixelTools } = store_1.useStudio.getState().settings;
    (0, store_1.updateSettings)({ pixelTools: { ...pixelTools, size: Math.max(pixel_1.MIN_PIXEL_BRUSH, Math.min(pixel_1.MAX_PIXEL_BRUSH, pixelTools.size + step)) } });
    (0, engine_1.getEngine)().paintUi();
}
function brushSizeBy(factor) {
    const state = store_1.useStudio.getState();
    if ((0, engine_1.getEngine)().isPixel) {
        pixelSizeBy(factor > 1 ? 1 : -1);
        return;
    }
    const brush = (0, engine_1.getEngine)().brushForTool(state.tool);
    if (brush === null)
        return;
    const size = state.brushes[brush].size;
    const next = factor > 1 ? Math.max(size + 1, size * factor) : Math.min(size - 1, size * factor);
    (0, engine_1.getEngine)().setBrushSize(brush, Math.min(brushes_1.MAX_BRUSH_SIZE, next));
}
/** Actions other modules bring (timeline, layers, smarts). */
const extra = [];
function addActions(list) {
    for (const action of list) {
        if (!extra.some((other) => other.id === action.id))
            extra.push(action);
    }
}
/**
 * PIXEL MODE's tools on Aseprite's keys (SPEC-pixel-mode.md, "Settled"). Their own ids, so a remap in a pixel project doesn't move a key in
 * a drawing project. HAND (H) and COLOUR PICKER (K) stay as they are; I is the eyedropper here, as in Aseprite.
 */
const PIXEL_ACTIONS = [
    tool('px.pencil', 'PIXEL PENCIL', 'b', 'pxpencil'),
    tool('px.eraser', 'PIXEL ERASER', 'e', 'pxeraser'),
    tool('px.bucket', 'PIXEL BUCKET', 'g', 'bucket'),
    tool('px.pick', 'EYEDROPPER', 'i', 'pick'),
    tool('px.line', 'LINE', 'l', 'pxline'),
    tool('px.box', 'BOX', 'u', 'pxbox'),
    tool('px.oval', 'OVAL', 'shift+u', 'pxoval'),
    tool('px.shade', 'SHADE', 'shift+e', 'pxshade'),
];
/** In a pixel project these give way: ANIMATE's brushes, smarts, selection and trace (whose keys Aseprite's tools take). */
const KEPT_IN_PIXEL = new Set(['tool.hand', 'tool.pick']);
const givesWayInPixel = (action) => (action.id.startsWith('tool.') && !KEPT_IN_PIXEL.has(action.id)) || action.id.startsWith('smart.');
/** PIXEL MODE's selection and colour keys (`pixel-select.ts`), added when it loads. */
function addPixelActions(list) {
    for (const action of list) {
        if (!PIXEL_ACTIONS.some((other) => other.id === action.id))
            PIXEL_ACTIONS.push(action);
    }
}
/**
 * For a pixel key that means something only with a selection (COPY, PASTE, DELETE): what the same key does in ANIMATE otherwise (copy
 * or paste the drawing, remove a frame), so it keeps working when nothing is selected.
 */
function runDrawingKey(key) {
    drawingActions()
        .find((action) => keyOf(action) === key)
        ?.run();
}
function allActions() {
    const all = drawingActions();
    if (store_1.useStudio.getState().project.pixel === undefined)
        return all;
    // The few others on a key Aseprite's tools use (L layer list, U key mark, B range start) stay in the menu, without the key.
    const taken = new Set(PIXEL_ACTIONS.map((action) => action.key));
    return [...PIXEL_ACTIONS, ...all.filter((action) => !givesWayInPixel(action)).map((action) => (taken.has(action.key) ? { ...action, key: '' } : action))];
}
function drawingActions() {
    return [
        tool('pencil', 'PENCIL', 'p', 'pencil'),
        tool('ink', 'INK', 'i', 'ink'),
        tool('flat', 'FLAT COLOUR', 'f', 'flat'),
        tool('eraser', 'ERASER', 'e', 'eraser'),
        tool('hand', 'HAND', 'h', 'hand'),
        tool('pick', 'COLOUR PICKER', 'k', 'pick'),
        { id: 'tools.popup', label: 'THE TOOLS, BY THE PEN', group: 'TOOLS', key: 'x', run: toggleTools },
        { id: 'palette.panel', label: 'PALETTE AND OTHER COLOURS', group: 'TOOLS', key: '', run: () => togglePanel('palette') },
        { id: 'pixel.mode', label: 'PIXEL MODE ON / OFF', group: 'TOOLS', key: '', run: pixelModeSwitch },
        { id: 'edit.undo', label: 'UNDO', group: 'EDIT', key: 'ctrl+z', run: () => (0, engine_1.getEngine)().undo() },
        { id: 'edit.redo', label: 'REDO', group: 'EDIT', key: 'ctrl+y', run: () => (0, engine_1.getEngine)().redo() },
        { id: 'edit.redo2', label: 'REDO (2ND KEY)', group: 'EDIT', key: 'ctrl+shift+z', run: () => (0, engine_1.getEngine)().redo() },
        {
            id: 'edit.cancel',
            label: 'DROP THE STROKE, OR CLOSE',
            group: 'EDIT',
            key: 'escape',
            run: () => {
                const state = store_1.useStudio.getState();
                if (state.popup !== null)
                    store_1.useStudio.setState({ popup: null });
                else if (state.panel !== 'none')
                    store_1.useStudio.setState({ panel: 'none' });
                else
                    (0, engine_1.getEngine)().cancelStroke();
            },
        },
        { id: 'brush.bigger', label: 'BRUSH BIGGER', group: 'TOOLS', key: ']', run: () => brushSizeBy(1.2) },
        { id: 'brush.smaller', label: 'BRUSH SMALLER', group: 'TOOLS', key: '[', run: () => brushSizeBy(1 / 1.2) },
        { id: 'view.in', label: 'ZOOM IN', group: 'VIEW', key: '=', run: () => (0, engine_1.getEngine)().zoomAt(1.25) },
        { id: 'view.out', label: 'ZOOM OUT', group: 'VIEW', key: '-', run: () => (0, engine_1.getEngine)().zoomAt(1 / 1.25) },
        { id: 'view.fit', label: 'FIT THE SHEET', group: 'VIEW', key: '0', run: () => (0, engine_1.getEngine)().fitView() },
        { id: 'view.left', label: 'TURN LEFT', group: 'VIEW', key: 'shift+r', run: () => (0, engine_1.getEngine)().rotateBy(-15) },
        { id: 'view.right', label: 'TURN RIGHT', group: 'VIEW', key: 'r', run: () => (0, engine_1.getEngine)().rotateBy(15) },
        { id: 'view.flip', label: 'MIRROR THE VIEW', group: 'VIEW', key: 'm', run: () => (0, engine_1.getEngine)().flipView() },
        { id: 'view.full', label: 'FULL SCREEN', group: 'VIEW', key: '`', run: toggleFull },
        { id: 'view.sidepanel', label: "THE SITE'S SIDE PANEL", group: 'VIEW', key: '\\', run: side_panel_page_1.togglePagePanel },
        { id: 'ui.bigger', label: 'INTERFACE BIGGER', group: 'VIEW', key: "ctrl+'", run: () => stepUiScale(1) },
        { id: 'ui.smaller', label: 'INTERFACE SMALLER', group: 'VIEW', key: 'ctrl+;', run: () => stepUiScale(-1) },
        { id: 'file.projects', label: 'PROJECTS', group: 'FILE', key: '', run: () => togglePanel('projects') },
        // Ctrl+S also keeps a server version that never falls out (push 5), when this account keeps work on the server.
        { id: 'file.save', label: 'SAVE TO A FILE', group: 'FILE', key: 'ctrl+s', run: () => void (0, engine_1.getEngine)().saveToFile().then(() => server_keeper_1.serverKeeper.keep(true)) },
        { id: 'file.server', label: 'ON THE SERVER', group: 'FILE', key: '', run: () => togglePanel('server') },
        { id: 'file.open', label: 'OPEN A FILE', group: 'FILE', key: 'ctrl+o', run: () => document.getElementById('animate-open-file')?.click() },
        { id: 'time.menu', label: 'THE TIMELINE MENU', group: 'TIMELINE', key: 'shift+f', run: toggleFramesMenu },
        { id: 'help.keys', label: 'MENU', group: 'HELP', key: '?', run: toggleMenu },
        { id: 'help.close', label: 'CLOSE THE PANEL', group: 'HELP', key: 'shift+escape', run: () => store_1.useStudio.setState({ panel: 'none' }) },
        ...extra,
    ];
}
/** The key an action answers to, counting the person's own remap. */
function keyOf(action) {
    return store_1.useStudio.getState().settings.shortcuts[action.id] ?? action.key;
}
/** A key press as a name: `ctrl+shift+z`, `q`, `[`. */
function keyName(event) {
    const key = event.key.toLowerCase();
    const parts = [];
    if (event.ctrlKey || event.metaKey)
        parts.push('ctrl');
    if (event.altKey)
        parts.push('alt');
    // Shift is part of a symbol's own name (`?`), so it counts only on letters, digits and named keys.
    if (event.shiftKey && (key.length > 1 || /[a-z0-9]/.test(key)))
        parts.push('shift');
    parts.push(key === ' ' ? 'space' : key);
    return parts.join('+');
}
/** How a key reads on screen. */
function keyLabel(key) {
    return key.toUpperCase().replace(/\+/g, ' + ');
}
function isTyping(target) {
    if (!(target instanceof HTMLElement))
        return false;
    if (target.isContentEditable)
        return true;
    if (target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement)
        return true;
    if (target instanceof HTMLInputElement)
        return !['checkbox', 'radio', 'button', 'range', 'color', 'file'].includes(target.type);
    return false;
}
let capturingKey = false;
/** The remap screen is listening for a key of its own. */
function setKeyCapture(on) {
    capturingKey = on;
}
/** The studio's keyboard, for as long as the page is open. */
function attachKeys() {
    const onDown = (event) => {
        if (isTyping(event.target) || capturingKey)
            return;
        const name = keyName(event);
        if (name === 'space') {
            pointer_1.keys.space = true;
            // On a focused key or tick box, space still presses it.
            const pressable = event.target instanceof HTMLButtonElement || (event.target instanceof HTMLInputElement && event.target.type === 'checkbox');
            if (!pressable)
                event.preventDefault();
            return;
        }
        if (event.repeat && !['=', '-', '[', ']', ',', '.', 'arrowleft', 'arrowright'].includes(name)) {
            if (allActions().some((action) => keyOf(action) === name))
                event.preventDefault();
            return;
        }
        const action = allActions().find((candidate) => keyOf(candidate) === name);
        if (action === undefined)
            return;
        // Enter and arrows belong to a focused key or slider.
        if ((name === 'enter' || name.startsWith('arrow')) && document.activeElement !== document.body && !(document.activeElement instanceof HTMLCanvasElement))
            return;
        event.preventDefault();
        action.run();
        // A key does what the pop-up was open to do, so it goes. Sizing the brush is the exception: that's watched in the pop-up.
        if (action.id !== 'tools.popup' && !action.id.startsWith('brush.') && store_1.useStudio.getState().popup !== null)
            store_1.useStudio.setState({ popup: null });
    };
    const onUp = (event) => {
        if (event.key === ' ')
            pointer_1.keys.space = false;
        if (isTyping(event.target) || capturingKey)
            return;
        // By the bare key: a modifier may have been let go first.
        const bare = (key) => key.split('+').pop();
        const name = bare(keyName(event));
        for (const action of allActions())
            if (action.release !== undefined && bare(keyOf(action)) === name)
                action.release();
    };
    // A key let go in another window never reports it.
    const onBlur = () => {
        pointer_1.keys.space = false;
        for (const action of allActions())
            action.release?.();
    };
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    window.addEventListener('blur', onBlur);
    return () => {
        window.removeEventListener('keydown', onDown);
        window.removeEventListener('keyup', onUp);
        window.removeEventListener('blur', onBlur);
        pointer_1.keys.space = false;
    };
}
