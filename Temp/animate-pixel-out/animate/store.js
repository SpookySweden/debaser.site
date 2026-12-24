"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.useStudio = exports.UI_SCALES = exports.DEFAULT_SETTINGS = exports.DEFAULT_PIXEL_TOOLS = exports.PIXEL_TOOLS = void 0;
exports.isPixelTool = isPixelTool;
exports.saveSettings = saveSettings;
exports.loadStoredSettings = loadStoredSettings;
exports.updateSettings = updateSettings;
/**
 * What the panels read. The engine (`engine.ts`) does the work and writes here; each panel reads only the bit it draws, so a stroke or a
 * playing frame doesn't re-render the page (the same rule as the site's windows).
 */
const zustand_1 = require("zustand");
const brushes_1 = require("./brushes");
const colours_1 = require("./colours");
const project_1 = require("./project");
exports.PIXEL_TOOLS = ['pxpencil', 'pxeraser', 'bucket', 'pxline', 'pxbox', 'pxoval', 'pxselect', 'pxlasso', 'pxwand', 'pxshade'];
function isPixelTool(tool) {
    return exports.PIXEL_TOOLS.includes(tool);
}
exports.DEFAULT_PIXEL_TOOLS = { size: 1, shape: 'square', perfect: true, filled: false, every: false, tolerance: 0, dither: null, mix: 8, outlineInside: false, outlineJoined: false };
exports.DEFAULT_SETTINGS = {
    uiScale: 1,
    full: false,
    cursorScale: 1,
    pressure: brushes_1.LINEAR_CURVE,
    tilt: true,
    autosaveSeconds: 10,
    keepVersions: 3,
    defaultHold: 1,
    showThumbnails: true,
    leftHanded: false,
    shortcuts: {},
    defaultGap: 8,
    bigBadge: true,
    showLayers: false,
    scrubSound: true,
    frameWidth: 24,
    timelineRows: 1,
    hintSeen: false,
    pixelTools: exports.DEFAULT_PIXEL_TOOLS,
};
const SETTINGS_KEY = 'debaser.animate.settings';
exports.UI_SCALES = [1, 1.25, 1.5, 2, 2.5, 3];
function loadSettings() {
    try {
        const raw = localStorage.getItem(SETTINGS_KEY);
        if (raw !== null) {
            const stored = JSON.parse(raw);
            return { ...exports.DEFAULT_SETTINGS, ...stored, pixelTools: { ...exports.DEFAULT_PIXEL_TOOLS, ...stored.pixelTools } };
        }
    }
    catch {
        // A blocked store: the defaults do.
    }
    return exports.DEFAULT_SETTINGS;
}
function saveSettings(settings) {
    try {
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    }
    catch {
        // Settings just last this visit.
    }
}
exports.useStudio = (0, zustand_1.create)(() => ({
    project: (0, project_1.createProject)('p_new'),
    ready: false,
    frame: 0,
    layerId: 'n_1',
    plane: 'line',
    tool: 'ink',
    colour: colours_1.DEFAULT_INK,
    colour2: '#ffffff',
    brushes: brushes_1.DEFAULT_BRUSHES,
    settings: exports.DEFAULT_SETTINGS,
    smartOn: true,
    playing: false,
    readying: null,
    lightTable: false,
    canUndo: false,
    canRedo: false,
    saveState: 'saved',
    serverState: 'off',
    serverKeptAt: null,
    fileDirty: false,
    notice: null,
    panel: 'none',
    zoomPercent: 100,
    hasSelection: false,
    selectedStrokes: 0,
    popup: null,
    shiftTraceOn: false,
    traceMode: 'move',
    traceSide: 'prev',
    exportProgress: null,
    soundReady: 0,
    openedNotes: [],
}));
function loadStoredSettings() {
    exports.useStudio.setState({ settings: loadSettings() });
}
function updateSettings(change) {
    const settings = { ...exports.useStudio.getState().settings, ...change };
    exports.useStudio.setState({ settings });
    saveSettings(settings);
}
