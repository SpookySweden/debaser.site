'use client';
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = CharacterPresetPicker;
const jsx_runtime_1 = require("react/jsx-runtime");
/**
 * NEW FIGURE: a card per preset, each with a small still picture of it, its name and a one-line joke.
 *
 * **Two presses, like everything that starts something here.** Tapping a card only picks it (it inverts); the button
 * at the foot - which names the pick, "START WITH GUY" - is what replaces the bench. A stray tap on a card can
 * therefore never throw a figure away, and the foot says out loud that UNDO brings the old one back.
 *
 * Drawn over the workbench (absolutely positioned, so nothing behind it moves). ESC, CANCEL or a press on the dim
 * edge closes it. ESC is caught before the customiser hears it, so it closes the picker and not the whole window.
 *
 * Each picture is its own small canvas: the same primitives, the same lambert light, a three-quarter flat camera.
 * They exist only while the picker is open, so the workbench pays for them only while they are being looked at.
 */
const drei_1 = require("@react-three/drei");
const fiber_1 = require("@react-three/fiber");
const react_1 = require("react");
const figure_1 = require("../lib/character/figure");
const geometry_1 = require("../lib/character/geometry");
const palette_1 = require("../lib/character/palette");
const rig_1 = require("../lib/character/rig");
const skeleton_1 = require("../lib/character/skeleton");
const store_1 = require("../lib/character/store");
const controls_1 = require("../lib/ui/controls");
const explain_1 = require("../lib/ui/explain");
/** The picture's frame: from the floor to just above the tallest crown (GUY), a little wider than the widest preset. */
const PREVIEW_HEIGHT = 2.6;
const PREVIEW_WIDTH = 2.1;
const PREVIEW_CENTRE_Y = rig_1.FLOOR_Y + PREVIEW_HEIGHT / 2 - 0.08;
/** A three-quarter view, turned this far round from the front, so the pictures show some depth. */
const PREVIEW_TURN = 0.55;
function CharacterPresetPicker() {
    const open = (0, store_1.useCharacterStore)((state) => state.presetPickerOpen);
    return open ? (0, jsx_runtime_1.jsx)(Picker, {}) : null;
}
function Picker() {
    const current = (0, store_1.useCharacterStore)((state) => state.presetId);
    const setPresetPicker = (0, store_1.useCharacterStore)((state) => state.setPresetPicker);
    const applyPreset = (0, store_1.useCharacterStore)((state) => state.applyPreset);
    const [picked, setPicked] = (0, react_1.useState)(null);
    const close = () => setPresetPicker(false);
    (0, react_1.useEffect)(() => {
        const onKey = (event) => {
            if (event.key !== 'Escape')
                return;
            // Caught on the way down, before the customiser's own ESC handler - which would close the whole window.
            event.stopPropagation();
            store_1.useCharacterStore.getState().setPresetPicker(false);
        };
        window.addEventListener('keydown', onKey, true);
        return () => window.removeEventListener('keydown', onKey, true);
    }, []);
    return ((0, jsx_runtime_1.jsx)("div", { className: "absolute inset-0 z-20 flex items-start justify-center bg-ink/60 p-2 sm:p-4", onPointerDown: (event) => {
            if (event.target === event.currentTarget)
                close();
        }, children: (0, jsx_runtime_1.jsxs)("section", { role: "dialog", "aria-label": "New figure", className: "w-full max-w-4xl rounded-none border-line border-ink bg-sun-pale", children: [(0, jsx_runtime_1.jsxs)("div", { className: `${controls_1.TITLE_BAR_INACTIVE} w-full`, children: [(0, jsx_runtime_1.jsx)("span", { children: "NEW FIGURE" }), (0, jsx_runtime_1.jsx)("button", { type: "button", onClick: close, "aria-label": "Close the figure picker", className: "px-1 font-bold max-sm:min-h-tap", ...(0, explain_1.explain)('Closes the figure picker and keeps your figure as it is (ESC).', 'For when you opened it by mistake.'), children: "[ \u00D7 ]" })] }), (0, jsx_runtime_1.jsx)("ul", { className: "grid grid-cols-2 gap-2 p-2 sm:grid-cols-3 lg:grid-cols-4", children: rig_1.RIG_PRESET_IDS.map((id) => {
                        const on = picked === id;
                        return ((0, jsx_runtime_1.jsx)("li", { children: (0, jsx_runtime_1.jsxs)("button", { type: "button", onClick: () => setPicked(id), "aria-pressed": on, ...(0, explain_1.explain)(`Picks the ${rig_1.RIG_PRESETS[id].label.toLowerCase()} starting figure.`, 'Nothing changes until you press START.'), className: `flex w-full cursor-pointer flex-col rounded-none border-line border-ink text-left ${on ? 'bg-ena text-ink-bar' : 'bg-sun-pale text-ink hover:bg-ice'}`, children: [(0, jsx_runtime_1.jsx)("span", { className: "block h-32 w-full border-b-line border-ink sm:h-36", "aria-hidden": true, children: (0, jsx_runtime_1.jsx)(PresetPreview, { id: id }) }), (0, jsx_runtime_1.jsxs)("span", { className: "px-2 pt-1 text-key font-bold", children: [rig_1.RIG_PRESETS[id].label, id === current ? (0, jsx_runtime_1.jsx)("span", { className: "ml-1 text-label font-normal", children: "(ON THE BENCH)" }) : null] }), (0, jsx_runtime_1.jsx)("span", { className: "min-h-[2.5rem] px-2 pb-2 text-label leading-snug", children: rig_1.RIG_PRESETS[id].note })] }) }, id));
                    }) }), (0, jsx_runtime_1.jsxs)("div", { className: "sticky bottom-0 flex flex-wrap items-center gap-2 border-t-line border-ink bg-sun-pale p-2", children: [(0, jsx_runtime_1.jsx)("button", { type: "button", disabled: picked === null, ...(0, explain_1.explain)('Puts the chosen starting figure on the bench in place of the one there.', 'Pick a card first. UNDO brings the old figure back.'), onClick: () => {
                                if (picked === null)
                                    return;
                                applyPreset(picked);
                                close();
                            }, className: "cursor-pointer rounded-none border-line border-ink bg-ena px-3 py-2 text-key font-bold text-ink-bar disabled:cursor-not-allowed disabled:bg-sun-pale disabled:text-ink max-sm:min-h-tap", children: "[ START ]" }), (0, jsx_runtime_1.jsx)("button", { type: "button", onClick: close, ...(0, explain_1.explain)('Closes the picker without changing your figure.', 'The ESC key does the same.'), className: "cursor-pointer rounded-none border-line border-ink bg-sun-pale px-3 py-2 text-key font-bold text-ink hover:bg-ice max-sm:min-h-tap", children: "[ CANCEL ]" }), (0, jsx_runtime_1.jsx)("span", { className: "text-label text-ink", children: "REPLACES THE CURRENT FIGURE. UNDO BRINGS IT BACK." })] })] }) }));
}
/** One preset, still, in a small three-quarter view. Nothing in it can be pressed: the card is the button. */
function PresetPreview({ id }) {
    const figure = (0, react_1.useMemo)(() => (0, rig_1.buildDefaultFigure)(id), [id]);
    const frames = (0, react_1.useMemo)(() => (0, skeleton_1.jointFrames)(figure.skeleton), [figure]);
    const light = store_1.DEFAULT_LIGHT;
    const distance = 12;
    return ((0, jsx_runtime_1.jsxs)(fiber_1.Canvas, { frameloop: "always", gl: { antialias: false }, dpr: 1, style: { pointerEvents: 'none' }, children: [(0, jsx_runtime_1.jsx)("color", { attach: "background", args: [palette_1.MODEL_VOID] }), (0, jsx_runtime_1.jsx)(FittedPreviewCamera, {}), (0, jsx_runtime_1.jsx)("ambientLight", { intensity: 0.55 }), (0, jsx_runtime_1.jsx)("directionalLight", { position: [
                    distance * Math.sin(light.azimuth) * Math.cos(light.elevation),
                    distance * Math.sin(light.elevation),
                    distance * Math.cos(light.azimuth) * Math.cos(light.elevation),
                ], intensity: 1.6 }), figure.shapes.map((shape) => {
                const placement = (0, figure_1.placementOf)(figure, shape, frames);
                const q = placement.rotation;
                return ((0, jsx_runtime_1.jsx)("mesh", { geometry: (0, geometry_1.unitGeometry)(shape.kind), position: [placement.position.x, placement.position.y, placement.position.z], quaternion: [q.x, q.y, q.z, q.w], scale: [shape.size.x, shape.size.y, shape.size.z], children: (0, jsx_runtime_1.jsx)("meshLambertMaterial", { color: shape.colour ?? palette_1.MODEL_INK }) }, shape.id));
            })] }));
}
function FittedPreviewCamera() {
    const size = (0, fiber_1.useThree)((state) => state.size);
    const zoom = Math.max(10, Math.min(size.height / PREVIEW_HEIGHT, size.width / PREVIEW_WIDTH));
    return ((0, jsx_runtime_1.jsx)(drei_1.OrthographicCamera, { makeDefault: true, position: [10 * Math.sin(PREVIEW_TURN), PREVIEW_CENTRE_Y, 10 * Math.cos(PREVIEW_TURN)], rotation: [0, PREVIEW_TURN, 0], zoom: zoom, near: -20, far: 40 }));
}
