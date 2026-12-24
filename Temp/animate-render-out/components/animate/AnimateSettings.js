'use client';
"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = AnimateSettings;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const actions_1 = require("../../lib/animate/actions");
const brushes_1 = require("../../lib/animate/brushes");
const engine_1 = require("../../lib/animate/engine");
const project_file_1 = require("../../lib/animate/project-file");
const store_1 = require("../../lib/animate/store");
const controls_1 = require("../../lib/ui/controls");
const AnimatePanels_1 = require("./AnimatePanels");
const AnimateSlider_1 = __importDefault(require("./AnimateSlider"));
const explain_1 = require("../../lib/ui/explain");
const ConfirmKey_1 = __importDefault(require("../ConfirmKey"));
const CURVE_SIZE = 160;
const SOFT_CURVE = [0.1, 0.5, 0.45, 0.9];
const FIRM_CURVE = [0.55, 0.1, 0.9, 0.5];
function Group({ title, children }) {
    return ((0, jsx_runtime_1.jsxs)("section", { className: "mb-3 flex flex-col gap-1.5", children: [(0, jsx_runtime_1.jsx)("h3", { className: "text-accent-ink", children: title }), children] }));
}
function Check({ label, on, onChange }) {
    return ((0, jsx_runtime_1.jsxs)("label", { className: "flex items-center gap-2", children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: on, onChange: (event) => onChange(event.target.checked) }), label] }));
}
/** The pen's pressure curve: two handles to drag, and the same four numbers as sliders for the keyboard. */
function CurveEditor() {
    const curve = (0, store_1.useStudio)((state) => state.settings.pressure);
    const box = (0, react_1.useRef)(null);
    const [x1, y1, x2, y2] = curve;
    const px = (v) => v * CURVE_SIZE;
    const py = (v) => CURVE_SIZE - v * CURVE_SIZE;
    // A graph on a canvas, in the theme's own inks.
    (0, react_1.useEffect)(() => {
        const canvas = box.current;
        const ctx = canvas?.getContext('2d');
        if (canvas == null || ctx == null)
            return;
        const css = getComputedStyle(canvas);
        const ink = css.getPropertyValue('--color-ink');
        const pink = css.getPropertyValue('--color-bubble');
        const handle = css.getPropertyValue('--color-sun');
        ctx.clearRect(0, 0, CURVE_SIZE, CURVE_SIZE);
        ctx.lineWidth = 1;
        ctx.strokeStyle = ink;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(0, CURVE_SIZE);
        ctx.lineTo(CURVE_SIZE, 0);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.moveTo(0, CURVE_SIZE);
        ctx.lineTo(px(x1), py(y1));
        ctx.moveTo(CURVE_SIZE, 0);
        ctx.lineTo(px(x2), py(y2));
        ctx.stroke();
        ctx.lineWidth = 3;
        ctx.strokeStyle = pink;
        ctx.beginPath();
        ctx.moveTo(0, CURVE_SIZE);
        ctx.bezierCurveTo(px(x1), py(y1), px(x2), py(y2), CURVE_SIZE, 0);
        ctx.stroke();
        ctx.lineWidth = 2;
        ctx.fillStyle = handle;
        ctx.strokeStyle = ink;
        for (const [hx, hy] of [[px(x1), py(y1)], [px(x2), py(y2)]]) {
            ctx.beginPath();
            ctx.arc(hx, hy, 9, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
        }
    });
    const drag = (event) => {
        const target = event.currentTarget;
        const place = (clientX, clientY) => {
            const rect = target.getBoundingClientRect();
            return [Math.max(0, Math.min(1, (clientX - rect.left) / rect.width)), Math.max(0, Math.min(1, 1 - (clientY - rect.top) / rect.height))];
        };
        const [startX, startY] = place(event.clientX, event.clientY);
        // Whichever handle is nearer the press.
        const which = Math.hypot(startX - x1, startY - y1) <= Math.hypot(startX - x2, startY - y2) ? 0 : 1;
        target.setPointerCapture(event.pointerId);
        const onMove = (move) => {
            const [hx, hy] = place(move.clientX, move.clientY);
            const now = store_1.useStudio.getState().settings.pressure;
            (0, store_1.updateSettings)({ pressure: which === 0 ? [hx, hy, now[2], now[3]] : [now[0], now[1], hx, hy] });
        };
        const onUp = () => {
            target.removeEventListener('pointermove', onMove);
            target.removeEventListener('pointerup', onUp);
            target.removeEventListener('pointercancel', onUp);
        };
        target.addEventListener('pointermove', onMove);
        target.addEventListener('pointerup', onUp);
        target.addEventListener('pointercancel', onUp);
    };
    const set = (at, value) => (0, store_1.updateSettings)({ pressure: curve.map((old, i) => (i === at ? value : old)) });
    const samples = [0.25, 0.5, 0.75].map((p) => `${Math.round(p * 100)}% > ${Math.round((0, brushes_1.applyCurve)(p, curve) * 100)}%`).join('  ');
    return ((0, jsx_runtime_1.jsxs)("div", { className: "flex flex-col gap-1", children: [(0, jsx_runtime_1.jsxs)("div", { className: "flex flex-wrap items-center gap-2", children: [(0, jsx_runtime_1.jsx)("span", { children: "CURVE" }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: controls_1.PLATE_MEDIUM, onClick: () => (0, store_1.updateSettings)({ pressure: SOFT_CURVE }), ...(0, explain_1.explain)('Sets the pen curve soft: a light touch already gives a strong line.', 'For a light hand.'), children: "[ SOFT ]" }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: controls_1.PLATE_MEDIUM, onClick: () => (0, store_1.updateSettings)({ pressure: brushes_1.LINEAR_CURVE }), ...(0, explain_1.explain)('Sets the pen curve even: the line follows your pressure as it is.', 'The starting setting.'), children: "[ EVEN ]" }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: controls_1.PLATE_MEDIUM, onClick: () => (0, store_1.updateSettings)({ pressure: FIRM_CURVE }), ...(0, explain_1.explain)('Sets the pen curve firm: you press harder to get a strong line.', 'For a heavy hand.'), children: "[ FIRM ]" })] }), (0, jsx_runtime_1.jsx)("canvas", { ref: box, width: CURVE_SIZE, height: CURVE_SIZE, role: "img", "aria-label": "Pressure curve", className: "cursor-grab touch-none border-line border-ink bg-paper", onPointerDown: drag }), (0, jsx_runtime_1.jsx)("span", { children: samples }), (0, jsx_runtime_1.jsxs)("div", { className: "grid grid-cols-2 gap-x-2", children: [(0, jsx_runtime_1.jsx)(AnimateSlider_1.default, { label: "HANDLE 1 ACROSS", min: 0, max: 1, step: 0.05, value: x1, percent: true, onChange: (v) => set(0, v) }), (0, jsx_runtime_1.jsx)(AnimateSlider_1.default, { label: "HANDLE 1 UP", min: 0, max: 1, step: 0.05, value: y1, percent: true, onChange: (v) => set(1, v) }), (0, jsx_runtime_1.jsx)(AnimateSlider_1.default, { label: "HANDLE 2 ACROSS", min: 0, max: 1, step: 0.05, value: x2, percent: true, onChange: (v) => set(2, v) }), (0, jsx_runtime_1.jsx)(AnimateSlider_1.default, { label: "HANDLE 2 UP", min: 0, max: 1, step: 0.05, value: y2, percent: true, onChange: (v) => set(3, v) })] })] }));
}
/** Every action, each with its key. Press the key button, then the new key. */
function ShortcutList() {
    const shortcuts = (0, store_1.useStudio)((state) => state.settings.shortcuts);
    const [waiting, setWaiting] = (0, react_1.useState)(null);
    const [told, setTold] = (0, react_1.useState)(null);
    const importFile = (0, react_1.useRef)(null);
    (0, react_1.useEffect)(() => {
        if (waiting === null)
            return undefined;
        const onKey = (event) => {
            event.preventDefault();
            event.stopPropagation();
            if (event.key === 'Escape') {
                setWaiting(null);
                return;
            }
            if (['Control', 'Shift', 'Alt', 'Meta'].includes(event.key))
                return;
            const name = (0, actions_1.keyName)(event);
            const next = { ...store_1.useStudio.getState().settings.shortcuts, [waiting]: name };
            // A key does one thing: whatever had it loses it, and says so.
            const other = (0, actions_1.allActions)().find((action) => action.id !== waiting && (0, actions_1.keyOf)(action) === name);
            if (other !== undefined) {
                next[other.id] = '';
                setTold(`${(0, actions_1.keyLabel)(name)} WAS ${other.label}, WHICH NOW HAS NO KEY`);
            }
            else {
                setTold(null);
            }
            (0, store_1.updateSettings)({ shortcuts: next });
            setWaiting(null);
        };
        (0, actions_1.setKeyCapture)(true);
        window.addEventListener('keydown', onKey, true);
        return () => {
            (0, actions_1.setKeyCapture)(false);
            window.removeEventListener('keydown', onKey, true);
        };
    }, [waiting]);
    const groups = new Map();
    for (const action of (0, actions_1.allActions)())
        groups.set(action.group, [...(groups.get(action.group) ?? []), action]);
    return ((0, jsx_runtime_1.jsxs)("div", { className: "flex flex-col gap-1.5", "data-animate-shortcuts": true, children: [(0, jsx_runtime_1.jsxs)("div", { className: "flex flex-wrap items-center gap-2", children: [(0, jsx_runtime_1.jsx)("button", { type: "button", className: controls_1.PLATE_MEDIUM, ...(0, explain_1.explain)('Saves your own key choices to a file (animate-keys.json).', 'For carrying them to another computer.'), onClick: () => void (0, project_file_1.saveBlobAs)(new Blob([JSON.stringify({ animateKeys: 1, shortcuts }, null, 2)], { type: 'application/json' }), 'animate-keys.json', 'Key set', ['.json']), children: "[ SAVE KEY SET ]" }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: controls_1.PLATE_MEDIUM, onClick: () => importFile.current?.click(), ...(0, explain_1.explain)('Loads a key set file in place of your key choices.', 'The file is one made with SAVE KEY SET.'), children: "[ LOAD KEY SET ]" }), (0, jsx_runtime_1.jsx)(ConfirmKey_1.default, { label: "[ ALL BACK TO START ]", question: "[ ALL BACK TO START? ]", onConfirm: () => (0, store_1.updateSettings)({ shortcuts: {} }), className: controls_1.PLATE_MEDIUM, what: "Asks first, then puts every key back to what it started as.", askingWhat: "Press again to put every key back to what it started as.", why: "Save your key set first if you may want it again. Leaving the key keeps your choices.", note: explain_1.NOTE.undo }), (0, jsx_runtime_1.jsx)("input", { ref: importFile, type: "file", accept: ".json", className: "sr-only", tabIndex: -1, "aria-label": "Load a key set", onChange: (event) => {
                            const file = event.target.files?.[0];
                            event.target.value = '';
                            if (file === undefined)
                                return;
                            void file.text().then((text) => {
                                try {
                                    const read = JSON.parse(text).shortcuts ?? {};
                                    const clean = Object.fromEntries(Object.entries(read).filter(([, value]) => typeof value === 'string'));
                                    (0, store_1.updateSettings)({ shortcuts: clean });
                                    setTold('KEY SET LOADED');
                                }
                                catch {
                                    setTold('THAT IS NOT A KEY SET');
                                }
                            });
                        } })] }), told !== null && (0, jsx_runtime_1.jsx)("p", { role: "status", children: told }), [...groups.entries()].map(([group, actions]) => ((0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsx)("h4", { className: "text-accent-ink", children: group }), (0, jsx_runtime_1.jsx)("ul", { children: actions.map((action) => ((0, jsx_runtime_1.jsxs)("li", { className: "flex items-center justify-between gap-2 border-b border-ink", children: [(0, jsx_runtime_1.jsx)("span", { className: "min-w-0 flex-1 truncate", title: action.label, children: action.label }), (0, jsx_runtime_1.jsxs)("button", { type: "button", className: waiting === action.id ? controls_1.PLATE_PRESSED : controls_1.PLATE_MEDIUM, "aria-label": `Change the key for ${action.label}`, "data-animate-remap": action.id, ...(0, explain_1.explain)(waiting === action.id ? 'Press the new key now; ESC leaves it as it was.' : `Waits for the next key you press and gives it to ${action.label.toLowerCase()}.`, 'If that key already does something else, the other thing is left with no key.'), onClick: () => setWaiting(action.id), children: ["[ ", waiting === action.id ? 'PRESS A KEY' : (0, actions_1.keyOf)(action) === '' ? 'NONE' : (0, actions_1.keyLabel)((0, actions_1.keyOf)(action)), " ]"] })] }, action.id))) })] }, group)))] }));
}
/** The one settings panel. */
function AnimateSettings() {
    const settings = (0, store_1.useStudio)((state) => state.settings);
    const project = (0, store_1.useStudio)((state) => state.project);
    const engine = (0, engine_1.getEngine)();
    return ((0, jsx_runtime_1.jsxs)(AnimatePanels_1.AnimatePanelFrame, { title: "SETTINGS", children: [(0, jsx_runtime_1.jsxs)(Group, { title: "PROJECT", children: [(0, jsx_runtime_1.jsxs)("p", { children: ["SHEET ", project.width, " x ", project.height, ". A NEW SIZE IS A NEW PROJECT."] }), (0, jsx_runtime_1.jsxs)("label", { className: "flex items-center gap-2", children: ["PAPER", (0, jsx_runtime_1.jsx)("input", { type: "color", "aria-label": "Paper colour", value: project.background, onChange: (event) => engine.tweak((p) => ({ ...p, background: event.target.value })), className: "h-8 w-12 cursor-pointer border-line border-ink bg-paper p-0" })] }), (0, jsx_runtime_1.jsx)(Check, { label: "SAFE-AREA GUIDE", on: project.safeArea, onChange: (safeArea) => engine.tweak((p) => ({ ...p, safeArea })) })] }), (0, jsx_runtime_1.jsxs)(Group, { title: "PEN", children: [(0, jsx_runtime_1.jsx)(CurveEditor, {}), (0, jsx_runtime_1.jsx)(Check, { label: "LEANING THE PEN WIDENS THE LINE", on: settings.tilt, onChange: (tilt) => (0, store_1.updateSettings)({ tilt }) })] }), (0, jsx_runtime_1.jsxs)(Group, { title: "SMART TAGS", children: [(0, jsx_runtime_1.jsx)(AnimateSlider_1.default, { label: "A NEW TAG'S GAP SIZE", min: 1, max: 40, step: 1, value: settings.defaultGap, unit: " PX", onChange: (defaultGap) => (0, store_1.updateSettings)({ defaultGap }) }), (0, jsx_runtime_1.jsx)(Check, { label: "BIG SMART OFF BADGE", on: settings.bigBadge, onChange: (bigBadge) => (0, store_1.updateSettings)({ bigBadge }) }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: controls_1.PLATE_MEDIUM, onClick: () => store_1.useStudio.setState({ panel: 'tags' }), ...(0, explain_1.explain)('Opens the tags panel.', 'Where each smart way of behaving is set.'), children: "[ EDIT TAGS ]" })] }), (0, jsx_runtime_1.jsxs)(Group, { title: "DRAWINGS", children: [(0, jsx_runtime_1.jsx)(AnimateSlider_1.default, { label: "NEW DRAWINGS HOLD FOR", min: 1, max: 4, step: 1, value: settings.defaultHold, unit: " FRAMES", onChange: (defaultHold) => (0, store_1.updateSettings)({ defaultHold }) }), (0, jsx_runtime_1.jsx)(Check, { label: "LITTLE PICTURES ON THE TIMELINE", on: settings.showThumbnails, onChange: (showThumbnails) => (0, store_1.updateSettings)({ showThumbnails }) })] }), (0, jsx_runtime_1.jsxs)(Group, { title: "INTERFACE", children: [(0, jsx_runtime_1.jsxs)("div", { role: "group", "aria-label": "Interface size", className: "flex flex-wrap items-center gap-1", children: [(0, jsx_runtime_1.jsx)("span", { children: "SIZE" }), store_1.UI_SCALES.map((scale) => ((0, jsx_runtime_1.jsxs)("button", { type: "button", className: settings.uiScale === scale ? controls_1.PLATE_PRESSED : controls_1.PLATE_MEDIUM, "aria-pressed": settings.uiScale === scale, onClick: () => (0, store_1.updateSettings)({ uiScale: scale }), ...(0, explain_1.explain)(`Sets the studio's keys and panels to ${Math.round(scale * 100)} percent size.`, 'Bigger is easier to read; smaller leaves more room for the sheet.'), children: ["[ ", Math.round(scale * 100), "% ]"] }, scale)))] }), (0, jsx_runtime_1.jsx)(AnimateSlider_1.default, { label: "BRUSH RING THICKNESS", min: 1, max: 4, step: 0.5, value: settings.cursorScale, onChange: (cursorScale) => (0, store_1.updateSettings)({ cursorScale }) }), (0, jsx_runtime_1.jsx)(Check, { label: "LEFT-HANDED: TOOLS OPEN LEFT OF THE PEN", on: settings.leftHanded, onChange: (leftHanded) => (0, store_1.updateSettings)({ leftHanded }) }), (0, jsx_runtime_1.jsx)("p", { children: "THEMES FOLLOW THE SITE'S PREFERENCES." })] }), (0, jsx_runtime_1.jsxs)(Group, { title: "SAVING", children: [(0, jsx_runtime_1.jsx)(AnimateSlider_1.default, { label: "SAVE EVERY", min: 5, max: 120, step: 5, value: settings.autosaveSeconds, unit: " SECONDS", onChange: (autosaveSeconds) => {
                            (0, store_1.updateSettings)({ autosaveSeconds });
                            engine.restartAutosave();
                        } }), (0, jsx_runtime_1.jsx)(AnimateSlider_1.default, { label: "OLDER VERSIONS TO KEEP", min: 0, max: 10, step: 1, value: settings.keepVersions, onChange: (keepVersions) => (0, store_1.updateSettings)({ keepVersions }) })] }), (0, jsx_runtime_1.jsx)(Group, { title: "KEYS", children: (0, jsx_runtime_1.jsx)(ShortcutList, {}) })] }));
}
