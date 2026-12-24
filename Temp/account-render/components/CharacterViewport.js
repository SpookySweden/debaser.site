"use strict";
'use client';
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = CharacterViewport;
const jsx_runtime_1 = require("react/jsx-runtime");
/**
 * The character workbench, laid out like a paint program's canvas window.
 *
 *   left    the tool strip in three blocks - EDIT tools, POSE (and +NODE), and HISTORY (undo, redo, new)
 *   middle  the tool's options in a bar with the LAYERS switches and the ☀ light at its right, then the FRONT and
 *           SIDE views of the same figure, both showing the live pixel render, and under them PIXELS and SAG
 *   right   the shapes list (like a layers panel, folded to its header until opened) and the properties of whatever
 *           is picked, in folding sections
 *
 * On a phone the strip becomes rows across the top (wrapped, so no tool hides off the edge), the views stack, and
 * the two panels fold under them.
 *
 * **Short labels on screen, the explanations in tooltips.** Each tool says what to do in a few words in the bar; the
 * full sentence is its `title`.
 *
 * **The options bar is always there, the same height, whatever the tool.** Its contents change when the tool does,
 * but the views below it never jump - the same rule every reveal on this site follows. The light d-pad, the ADD menu
 * and the ✓ / ✗ of a placement all pop out over what is there (absolutely positioned), so opening them moves nothing.
 *
 * **Placing (ADD or +NODE) is modal**: pick a node, drag, ✓ or ✗. While it runs the side panels are inert, ESC is ✗,
 * and any other tool abandons it. Leaving the workbench abandons it too, so it is never found half done.
 *
 * Loaded with `ssr: false` (see `CharacterEditorPanel`): Three.js needs a browser.
 */
const react_1 = require("react");
const drag_1 = require("../lib/character/drag");
const figure_1 = require("../lib/character/figure");
const palette_1 = require("../lib/character/palette");
const pixel_render_1 = require("../lib/character/pixel-render");
const rig_1 = require("../lib/character/rig");
const sag_1 = require("../lib/character/sag");
const shapes_1 = require("../lib/character/shapes");
const skeleton_1 = require("../lib/character/skeleton");
const store_1 = require("../lib/character/store");
const structure_1 = require("../lib/character/structure");
const controls_1 = require("../lib/ui/controls");
const icons_1 = require("../lib/ui/icons");
const library_1 = require("../lib/character/library");
const use_shown_character_1 = require("../lib/character/use-shown-character");
const AuthProvider_1 = require("./AuthProvider");
const CharacterPresetPicker_1 = __importDefault(require("./CharacterPresetPicker"));
const CharacterScene_1 = __importStar(require("./CharacterScene"));
const explain_1 = require("../lib/ui/explain");
/** Each tool's name, the few words the options bar shows, and the full sentence for its tooltip. */
const TOOLS = {
    select: {
        label: 'SELECT',
        status: 'CLICK A SHAPE',
        hint: 'CLICK A SHAPE. DRAG: MOVE. YELLOW SQUARE: SIZE. GREEN KNOB: TURN.',
    },
    add: {
        label: 'ADD',
        status: 'PICK A SHAPE',
        hint: 'PICK A SHAPE, CLICK THE NODE IT HANGS FROM, THEN CLICK INSIDE THE RING TO PLACE IT.',
    },
    move: {
        label: 'MOVE',
        status: 'DRAG A SHAPE',
        hint: 'DRAG ANY SHAPE TO SLIDE IT.',
    },
    turn: { label: 'TURN', status: 'DRAG TO SPIN', hint: 'DRAG ANY SHAPE ROUND ITS MIDDLE TO SPIN IT, LIKE A DIAL.' },
    size: {
        label: 'SIZE',
        status: 'DRAG TO RESIZE',
        hint: 'DRAG RIGHT: WIDER. UP: TALLER.',
    },
    pose: { label: 'POSE', status: 'DRAG A NODE', hint: 'DRAG A GREEN NODE. PINNED SHAPES FOLLOW AND TURN WITH THEIR BONE.' },
    delete: { label: 'DELETE', status: 'CLICK TO REMOVE', hint: 'CLICK A SHAPE TO REMOVE IT. UNDO BRINGS IT BACK.' },
};
/** What the hover box says about each tool (shown only while [ EXPLAIN ] is on). */
const TOOL_WORDS = {
    select: { what: 'Takes up the SELECT tool: press a shape to pick it, drag it to move it, and use the yellow square to size it or the green knob to turn it.', why: 'For changing one shape; its properties show beside the figure.' },
    add: { what: 'Opens the list of shapes to add: pick one, press the node it hangs from, then press inside the ring to place it.', why: 'For building up the figure.' },
    move: { what: 'Takes up the MOVE tool: drag any shape to slide it.', why: 'For placing shapes without sizing or turning them by accident.' },
    turn: { what: 'Takes up the TURN tool: drag any shape round its middle to spin it, like a dial.', why: 'For angling a shape.' },
    size: { what: 'Takes up the SIZE tool: drag right on a shape to widen it, or up to make it taller.', why: 'For changing how big a shape is.' },
    pose: { what: 'Takes up the POSE tool: drag a green node, and the shapes pinned to it follow and turn with their bone.', why: 'For posing the figure, and for picking a node to remove.' },
    delete: { what: 'Takes up the DELETE tool: every shape you press after this is removed at once.', why: 'For clearing shapes away quickly; UNDO brings one back.' },
};
const LAYER_WORDS = {
    pixelate: { what: 'Switches the big pixels on or off in the figure views.', why: 'On shows the figure as it will look; off draws it at full resolution.' },
    fine: { what: 'Switches the bigger pixels, about 12 across, on or off.', why: 'Only works while PIXELATE is on.' },
    normalLight: { what: 'Switches the shading in three hard bands on or off; off draws flat colours.', why: 'It rests while NORMAL MAP is on.' },
    normalMap: { what: 'Switches the view of what the light reads on or off: each pixel coloured by the way it faces.', why: 'For checking how the surfaces will catch the light.' },
};
/** What each shape is good for, in the hover box's own sentence case. */
const SHAPE_WORDS = {
    box: 'A flat-faced block, good for heads, hands and feet.',
    sphere: 'Round in every direction, good for torsos and bellies.',
    cone: 'Tapers to a point, good for forearms and shins.',
    cylinder: 'Evenly thick with flat ends, good for upper arms and necks.',
    capsule: 'A cylinder with rounded ends, good for limbs that bend.',
    wedge: 'Flat on one side and sloped on the other, good for shoulders and chins.',
    prism: 'A triangle seen from the front that runs forward, good for feet and snouts.',
};
/** The LAYERS switches: what the live pixel render draws (see `pixel-render.ts`), and the skeleton drawn over it. */
const LAYERS = {
    pixelate: { label: 'PIXELATE', hint: 'BIG PIXELS, AS THE FIGURE WILL LOOK. OFF: FULL RESOLUTION.' },
    // A no-break space: `w-min` would otherwise stack "12" over "PX".
    fine: { label: '12 PX', hint: 'BIGGER PIXELS, ABOUT 12 ACROSS. WITH PIXELATE ON.' },
    normalLight: { label: 'NORMAL LIGHT', hint: 'SHADE THE FIGURE IN THREE HARD BANDS. OFF: FLAT COLOURS.' },
    normalMap: { label: 'NORMAL MAP', hint: 'SHOW WHAT THE LIGHT READS: EACH PIXEL COLOURED BY THE WAY IT FACES.' },
};
const FULL_SHAPES = `${figure_1.MAX_SHAPES} SHAPES IS THE MOST A FIGURE CAN HAVE. DELETE ONE TO ADD ANOTHER.`;
const FULL_NODES = `${figure_1.MAX_NODES} NODES IS THE MOST A FIGURE CAN HAVE. DELETE ONE TO ADD ANOTHER.`;
/** POSE works on the skeleton rather than the shapes, so it gets a block of its own; every other tool is EDIT. */
const EDIT_TOOLS = store_1.TOOL_IDS.filter((id) => id !== 'pose');
/** A pressable square on this workbench: flat, inked, and inverted when on. No bevels - see `docs/design.md`. */
function pressable(on) {
    return `cursor-pointer rounded-none border-line border-ink font-bold max-sm:min-h-tap disabled:cursor-not-allowed disabled:opacity-40 aria-disabled:cursor-not-allowed aria-disabled:opacity-40 ${on ? 'bg-ena text-ink-bar' : 'bg-sun-pale text-ink hover:bg-ice'}`;
}
const PANEL = 'rounded-none border-line border-ink bg-sun-pale';
/**
 * In development only: the bake and the front view's numbers on `window`, so `scripts/drive-profile-character.cjs` can bake
 * the bench's figure into exactly the grid the FRONT view is drawing and compare the two pixel for pixel (the spec's proof
 * that a baked frame is the workbench's render). A production build drops this.
 */
function useBakeProofHook() {
    (0, react_1.useEffect)(() => {
        if (process.env.NODE_ENV === 'production')
            return;
        let live = true;
        void Promise.all([Promise.resolve().then(() => __importStar(require('../lib/character/bake'))), Promise.resolve().then(() => __importStar(require('./CharacterScene'))), Promise.resolve().then(() => __importStar(require('../lib/character/pixel-render')))]).then(([bake, scene, pixel]) => {
            if (!live)
                return;
            window.__characterBakeProof = {
                bakeStill: bake.bakeStill,
                bakeCharacter: bake.bakeCharacter,
                fitZoom: scene.fitZoom,
                centreY: scene.FIGURE_CENTRE_Y,
                pixelGrid: pixel.pixelGrid,
                lowResFrustum: pixel.lowResFrustum,
                figure: () => store_1.useCharacterStore.getState().figure,
                applyPreset: (id) => store_1.useCharacterStore.getState().applyPreset(id),
                hideSkeleton: () => {
                    if (store_1.useCharacterStore.getState().showSkeleton)
                        store_1.useCharacterStore.getState().toggleSkeleton();
                },
            };
        });
        return () => {
            live = false;
        };
    }, []);
}
/**
 * The starters first (R1130-55, the visitor test's item 22: "starters behind [ NEW FIGURE... ]"): someone with nothing
 * saved and nothing on their profile finds the starter picker already open when the workbench opens. Once each time it
 * opens, and only over a bench nobody has touched, so it never covers work; NEW opens it again any time.
 */
function useStartersFirst() {
    const auth = (0, AuthProvider_1.useOptionalAuth)();
    const status = auth?.status ?? 'anonymous';
    const user = auth?.user ?? null;
    const person = status === 'signed-in' && user !== null ? user.id : null;
    const shown = (0, use_shown_character_1.useShownCharacter)(person);
    const asked = (0, react_1.useRef)(false);
    (0, react_1.useEffect)(() => {
        if (asked.current || status === 'loading' || shown === undefined)
            return;
        asked.current = true;
        const bench = store_1.useCharacterStore.getState();
        if (shown === null && (0, library_1.readLibrary)().length === 0 && (0, figure_1.fingerprint)(bench.figure) === bench.keptFigure)
            bench.setPresetPicker(true);
    }, [status, shown]);
}
function CharacterViewport() {
    useUndoKeys();
    useBakeProofHook();
    useStartersFirst();
    const bench = (0, react_1.useRef)(null);
    usePlacingKeys(bench);
    const placing = (0, store_1.useCharacterStore)((state) => state.placing !== null);
    return ((0, jsx_runtime_1.jsxs)("div", { ref: bench, className: "relative flex min-w-0 flex-col gap-2 lg:flex-row lg:items-start", children: [(0, jsx_runtime_1.jsx)(CharacterPresetPicker_1.default, {}), (0, jsx_runtime_1.jsx)(ToolStrip, {}), (0, jsx_runtime_1.jsxs)("div", { className: "flex min-w-0 flex-1 flex-col gap-2", children: [(0, jsx_runtime_1.jsx)(OptionsBar, {}), (0, jsx_runtime_1.jsxs)("div", { className: "grid min-w-0 grid-cols-1 gap-2 sm:grid-cols-2", children: [(0, jsx_runtime_1.jsx)(View, { kind: "front", label: "FRONT", hint: "ACROSS / UP" }), (0, jsx_runtime_1.jsx)(View, { kind: "side", label: "SIDE", hint: "FORWARD / UP" })] }), (0, jsx_runtime_1.jsx)(Stats, {})] }), (0, jsx_runtime_1.jsxs)("div", { inert: placing, className: `flex min-w-0 flex-col gap-2 lg:w-64 lg:shrink-0 ${placing ? 'opacity-60' : ''}`, children: [(0, jsx_runtime_1.jsx)(ShapesList, {}), (0, jsx_runtime_1.jsx)(Properties, {})] })] }));
}
/** Ctrl+Z, Ctrl+Y and Ctrl+Shift+Z, while the workbench is open - but not while typing in one of its boxes. */
function useUndoKeys() {
    (0, react_1.useEffect)(() => {
        const onKey = (event) => {
            if (!(event.ctrlKey || event.metaKey))
                return;
            const target = event.target;
            if (target !== null && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable))
                return;
            const key = event.key.toLowerCase();
            if (key === 'z' && !event.shiftKey) {
                event.preventDefault();
                store_1.useCharacterStore.getState().undo();
            }
            else if (key === 'y' || (key === 'z' && event.shiftKey)) {
                event.preventDefault();
                store_1.useCharacterStore.getState().redo();
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, []);
}
/**
 * ESC is ✗ while placing - caught on the way down, before the customiser hears it, so it cancels the placement and
 * not the whole window. Leaving the workbench (another tab, the window closing) abandons a placement too.
 *
 * One ESC does one thing: when the ADD menu or the light pad is open, ESC is theirs (they close first); in a text box
 * it is the box's own; and a key pressed in another window (the shelf) is that window's.
 */
function usePlacingKeys(bench) {
    const placing = (0, store_1.useCharacterStore)((state) => state.placing !== null);
    (0, react_1.useEffect)(() => () => store_1.useCharacterStore.getState().cancelPlacing(), []);
    (0, react_1.useEffect)(() => {
        if (!placing)
            return;
        const onKey = (event) => {
            if (event.key !== 'Escape')
                return;
            const target = event.target;
            const root = bench.current;
            if (target !== null && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable))
                return;
            // Another window: neither inside the workbench nor around it. (A press in a view leaves focus on the customiser
            // window itself, which is around it - that ESC is the placement's.)
            if (target !== null && root !== null && !root.contains(target) && !target.contains(root))
                return;
            if (store_1.useCharacterStore.getState().lightPadOpen || root?.querySelector('[aria-label="Shape to add"]'))
                return;
            event.stopPropagation();
            store_1.useCharacterStore.getState().cancelPlacing();
        };
        window.addEventListener('keydown', onKey, true);
        return () => window.removeEventListener('keydown', onKey, true);
    }, [placing, bench]);
}
const STRIP_BUTTON = 'flex h-12 w-14 shrink-0 flex-col items-center justify-center gap-0.5 text-label max-sm:w-[3.25rem]';
function ToolStrip() {
    const tool = (0, store_1.useCharacterStore)((state) => state.tool);
    const setTool = (0, store_1.useCharacterStore)((state) => state.setTool);
    const canUndo = (0, store_1.useCharacterStore)((state) => state.past.length > 0 && state.placing === null);
    const canRedo = (0, store_1.useCharacterStore)((state) => state.future.length > 0 && state.placing === null);
    const undo = (0, store_1.useCharacterStore)((state) => state.undo);
    const redo = (0, store_1.useCharacterStore)((state) => state.redo);
    const setPresetPicker = (0, store_1.useCharacterStore)((state) => state.setPresetPicker);
    const toolButton = (id) => id === 'add' ? (0, jsx_runtime_1.jsx)(AddToolButton, {}, id) : ((0, jsx_runtime_1.jsxs)("button", { type: "button", onClick: () => setTool(id), "aria-pressed": tool === id, title: TOOLS[id].hint, ...(0, explain_1.explainFrom)(TOOL_WORDS[id]), className: `${STRIP_BUTTON} ${pressable(tool === id)}`, children: [(0, jsx_runtime_1.jsx)("span", { "aria-hidden": true, className: "text-title leading-none", children: icons_1.TOOL_GLYPHS[id] }), TOOLS[id].label] }, id));
    return ((0, jsx_runtime_1.jsxs)("nav", { "aria-label": "Workbench tools", className: `${PANEL} flex shrink-0 flex-wrap gap-x-3 gap-y-2 p-1 lg:flex-col lg:flex-nowrap lg:gap-0`, children: [(0, jsx_runtime_1.jsx)(StripBlock, { label: "Edit", grid: true, children: EDIT_TOOLS.map(toolButton) }), (0, jsx_runtime_1.jsxs)(StripBlock, { label: "Pose", children: [toolButton('pose'), (0, jsx_runtime_1.jsx)(AddNodeButton, {})] }), (0, jsx_runtime_1.jsxs)(StripBlock, { label: "History", children: [(0, jsx_runtime_1.jsxs)("button", { type: "button", onClick: undo, disabled: !canUndo, title: "UNDO (CTRL+Z)", className: `${STRIP_BUTTON} ${pressable(false)}`, ...(0, explain_1.explain)('Takes back the last change to the figure (CTRL+Z).', 'Greyed out while there is nothing to take back.'), children: [(0, jsx_runtime_1.jsx)("span", { "aria-hidden": true, className: "text-title leading-none", children: icons_1.TOOL_GLYPHS.undo }), "UNDO"] }), (0, jsx_runtime_1.jsxs)("button", { type: "button", onClick: redo, disabled: !canRedo, title: "REDO (CTRL+Y)", className: `${STRIP_BUTTON} ${pressable(false)}`, ...(0, explain_1.explain)('Puts back the change that UNDO last took away (CTRL+Y).', 'Greyed out until something has been undone.'), children: [(0, jsx_runtime_1.jsx)("span", { "aria-hidden": true, className: "text-title leading-none", children: icons_1.TOOL_GLYPHS.redo }), "REDO"] }), (0, jsx_runtime_1.jsxs)("button", { type: "button", onClick: () => setPresetPicker(true), title: "START A NEW FIGURE FROM ONE OF THE PRESETS", ...(0, explain_1.explain)('Opens the figure picker, to start again from one of the starting figures.', 'The figure on the bench is only replaced once you press START there, and UNDO brings it back.'), className: `${STRIP_BUTTON} ${pressable(false)}`, children: [(0, jsx_runtime_1.jsx)("span", { "aria-hidden": true, className: "text-title leading-none", children: icons_1.TOOL_GLYPHS.new }), "NEW"] })] })] }));
}
/**
 * ADD, and the menu of shapes it pops out: beside the button on a wide screen, under it on a phone, over whatever is
 * there (absolutely positioned), so opening it moves nothing. Picking a shape closes it and starts placing that shape.
 * Like the light pad, it also closes on ADD again, a press elsewhere, ESC (caught before the customiser hears it), or
 * tabbing out. At `MAX_SHAPES` it rests, and its tooltip says why - `aria-disabled` rather than `disabled`, so the
 * tooltip still shows.
 */
function AddToolButton() {
    const tool = (0, store_1.useCharacterStore)((state) => state.tool);
    const addKind = (0, store_1.useCharacterStore)((state) => state.addKind);
    const full = (0, store_1.useCharacterStore)((state) => state.figure.shapes.length >= figure_1.MAX_SHAPES);
    const startPlacing = (0, store_1.useCharacterStore)((state) => state.startPlacing);
    const [open, setOpen] = (0, react_1.useState)(false);
    const box = (0, react_1.useRef)(null);
    const opener = (0, react_1.useRef)(null);
    (0, react_1.useEffect)(() => {
        if (!open)
            return;
        const onKey = (event) => {
            if (event.key !== 'Escape')
                return;
            const target = event.target;
            if (target !== null && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable))
                return;
            event.stopPropagation();
            setOpen(false);
            if (box.current?.contains(document.activeElement))
                opener.current?.focus();
        };
        const onPointer = (event) => {
            if (box.current !== null && !box.current.contains(event.target))
                setOpen(false);
        };
        window.addEventListener('keydown', onKey, true);
        window.addEventListener('pointerdown', onPointer, true);
        return () => {
            window.removeEventListener('keydown', onKey, true);
            window.removeEventListener('pointerdown', onPointer, true);
        };
    }, [open]);
    return ((0, jsx_runtime_1.jsxs)("div", { ref: box, className: "relative shrink-0", onBlur: (event) => {
            const next = event.relatedTarget;
            if (next instanceof Node && !event.currentTarget.contains(next))
                setOpen(false);
        }, children: [(0, jsx_runtime_1.jsxs)("button", { ref: opener, type: "button", onClick: () => {
                    if (!full)
                        setOpen(!open);
                }, "aria-pressed": tool === 'add', "aria-expanded": open, "aria-disabled": full, title: full ? FULL_SHAPES : TOOLS.add.hint, ...(0, explain_1.explainFrom)(full ? { what: 'Rests: the figure holds as many shapes as it can.', why: 'Delete a shape to add another.' } : TOOL_WORDS.add), className: `${STRIP_BUTTON} ${pressable(tool === 'add')}`, children: [(0, jsx_runtime_1.jsx)("span", { "aria-hidden": true, className: "text-title leading-none", children: icons_1.TOOL_GLYPHS.add }), TOOLS.add.label] }), open ? ((0, jsx_runtime_1.jsx)("div", { role: "group", "aria-label": "Shape to add", className: `${PANEL} absolute left-0 top-full z-30 mt-1 flex w-max flex-col gap-0.5 p-1 max-sm:grid max-sm:grid-cols-2 lg:left-full lg:top-0 lg:ml-2 lg:mt-0`, children: shapes_1.MASS_SHAPE_IDS.map((kind) => ((0, jsx_runtime_1.jsxs)("button", { type: "button", onClick: () => {
                        setOpen(false);
                        startPlacing({ what: 'shape', kind });
                        opener.current?.focus();
                    }, "aria-pressed": addKind === kind, title: shapes_1.MASS_SHAPES[kind].note, ...(0, explain_1.explain)(`Starts a new ${shapes_1.MASS_SHAPES[kind].label.toLowerCase()}: next press the node it hangs from, then place it inside the ring.`, SHAPE_WORDS[kind]), className: `flex h-8 items-center gap-2 px-2 text-left text-label ${pressable(addKind === kind)}`, children: [(0, jsx_runtime_1.jsx)("span", { "aria-hidden": true, className: "w-4 shrink-0 text-center text-key leading-none", children: icons_1.MASS_SHAPE_GLYPHS[kind] }), shapes_1.MASS_SHAPES[kind].label] }, kind))) })) : null] }));
}
/** +NODE: the same flow as ADD - pick the parent node, drag the new one, ✓. Pressed again, it cancels. */
function AddNodeButton() {
    const placingNode = (0, store_1.useCharacterStore)((state) => state.placing?.what === 'node');
    const joints = (0, store_1.useCharacterStore)((state) => state.figure.skeleton.joints);
    const full = Object.keys(joints).length >= figure_1.MAX_NODES;
    const startPlacing = (0, store_1.useCharacterStore)((state) => state.startPlacing);
    const cancelPlacing = (0, store_1.useCharacterStore)((state) => state.cancelPlacing);
    return ((0, jsx_runtime_1.jsxs)("button", { type: "button", onClick: () => {
            if (placingNode)
                cancelPlacing();
            else if (!full)
                startPlacing({ what: 'node' });
        }, "aria-pressed": placingNode, "aria-disabled": full && !placingNode, title: full && !placingNode ? FULL_NODES : 'ADD A NODE: CLICK ITS PARENT NODE, DRAG IT INTO PLACE, THEN ✓.', ...(0, explain_1.explainFrom)(placingNode
            ? { what: 'Drops the new node and leaves the figure as it was.', why: 'For changing your mind half way through.' }
            : full
                ? { what: 'Rests: the figure holds as many nodes as it can.', why: 'Delete a node to add another.' }
                : { what: 'Starts a new node: press the node it hangs from, drag it into place, then press the tick.', why: 'Nodes are the joints that shapes are pinned to and posed by.' }), className: `${STRIP_BUTTON} ${pressable(placingNode)}`, children: [(0, jsx_runtime_1.jsx)("span", { "aria-hidden": true, className: "text-title leading-none", children: icons_1.TOOL_GLYPHS.node }), "+NODE"] }));
}
/**
 * One block of the strip. On a wide screen the blocks are a column split by ink rules; on a phone, spaced rows - and
 * EDIT, the six-button block, is two even rows of three rather than a row that leaves one tool hanging below it.
 */
function StripBlock({ label, grid = false, children }) {
    return ((0, jsx_runtime_1.jsx)("div", { role: "group", "aria-label": label, className: `flex flex-wrap gap-1 lg:flex-col lg:border-ink lg:py-2 lg:first:pt-0 lg:last:pb-0 lg:[&+&]:border-t-line ${grid ? 'max-sm:grid max-sm:grid-cols-3' : ''}`, children: children }));
}
/**
 * The bar above the views: the tool's own choices or a few words on how to use it (or, while placing, what to do
 * next and a way out), then the LAYERS switches and the light. Always the same height; on a phone it is always two
 * rows (the tool row keeps a finger's height even when it holds only words), so changing tool never moves the views.
 */
function OptionsBar() {
    const tool = (0, store_1.useCharacterStore)((state) => state.tool);
    const placing = (0, store_1.useCharacterStore)((state) => state.placing !== null);
    return ((0, jsx_runtime_1.jsxs)("div", { className: `${PANEL} flex min-h-[3.25rem] min-w-0 flex-wrap items-center gap-2 p-1 sm:flex-nowrap`, children: [(0, jsx_runtime_1.jsx)("div", { className: "flex min-w-0 flex-1 items-center gap-1 overflow-x-auto max-sm:min-h-tap max-sm:basis-full", children: placing ? (0, jsx_runtime_1.jsx)(PlacingOptions, {}) : tool === 'pose' ? (0, jsx_runtime_1.jsx)(PoseOptions, {}) : ((0, jsx_runtime_1.jsx)("p", { className: "px-1 text-label font-bold leading-snug text-ink", title: TOOLS[tool].hint, children: TOOLS[tool].status })) }), (0, jsx_runtime_1.jsxs)("div", { className: "flex shrink-0 items-center gap-1 max-sm:basis-full", children: [(0, jsx_runtime_1.jsx)(LayerSwitches, {}), (0, jsx_runtime_1.jsx)(LightControl, {})] })] }));
}
/** A ✗ first (it works before the new thing is out, when there is no ✗ beside it yet), what is being placed, and the one thing to do next. */
function PlacingOptions() {
    const placing = (0, store_1.useCharacterStore)((state) => state.placing);
    const figure = (0, store_1.useCharacterStore)((state) => state.figure);
    const cancelPlacing = (0, store_1.useCharacterStore)((state) => state.cancelPlacing);
    if (placing === null)
        return null;
    const what = placing.what === 'shape' ? shapes_1.MASS_SHAPES[placing.kind].label : 'NODE';
    // A few words on the bar, the sentence in the tooltip - the bar shares its row with the LAYERS switches.
    const [next, hint] = placing.stage === 'node'
        ? placing.what === 'shape'
            ? ['CLICK A NODE', 'CLICK THE NODE THE NEW SHAPE HANGS FROM. IT FOLLOWS THE POINTER IN A RING ROUND IT.']
            : ['CLICK A NODE', 'CLICK THE NODE THE NEW NODE HANGS FROM: ITS PARENT.']
        : placing.what === 'shape'
            ? [
                (0, store_1.placingBlock)(figure, placing) === null ? 'CLICK IN THE RING' : 'TOUCHES NOTHING HERE',
                'MOVE IT INSIDE THE RING AND CLICK TO PLACE IT, PINNED TO ITS NODE. ON A TOUCH SCREEN DRAG IT, THEN ✓. ESC CANCELS.',
            ]
            : ['DRAG, THEN ✓', 'DRAG TO MOVE. ✓ KEEPS, ✗ CANCELS.'];
    return ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)("button", { type: "button", onClick: cancelPlacing, "aria-label": `Cancel the new ${placing.what}`, title: "CANCEL: THE FIGURE GOES BACK EXACTLY AS IT WAS (ESC)", ...(0, explain_1.explain)(`Drops the new ${placing.what}: the figure goes back exactly as it was (ESC).`, 'For changing your mind half way through placing.'), className: `h-8 w-8 shrink-0 text-key leading-none max-sm:w-tap ${pressable(false)}`, children: "\u2717" }), (0, jsx_runtime_1.jsxs)("span", { className: "flex shrink-0 items-center gap-1 border-line border-ink bg-ena px-1 py-0.5 text-label font-bold text-ink-bar", children: [placing.what === 'shape' ? ((0, jsx_runtime_1.jsx)("span", { "aria-hidden": true, className: "text-key leading-none", children: icons_1.MASS_SHAPE_GLYPHS[placing.kind] })) : null, what] }), (0, jsx_runtime_1.jsx)("p", { className: "shrink-0 px-1 text-label font-bold text-ink", title: hint, children: next })] }));
}
function PoseOptions() {
    const stretch = (0, store_1.useCharacterStore)((state) => state.stretch);
    const toggleStretch = (0, store_1.useCharacterStore)((state) => state.toggleStretch);
    return ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [[false, true].map((on) => ((0, jsx_runtime_1.jsx)("button", { type: "button", onClick: () => {
                    if (stretch !== on)
                        toggleStretch();
                }, "aria-pressed": stretch === on, title: on ? 'A DRAG STRETCHES: BONES GET LONGER OR SHORTER.' : 'A DRAG BENDS: LIMBS SWING, BONES KEEP THEIR LENGTH.', ...(0, explain_1.explainFrom)(on
                    ? { what: 'Makes dragging a node stretch the bone, so it gets longer or shorter.', why: 'For changing proportions rather than the pose.' }
                    : { what: 'Makes dragging a node bend the limb: it swings and the bones keep their length.', why: 'For posing without changing proportions.' }), className: `shrink-0 px-2 py-1 text-label ${pressable(stretch === on)}`, children: on ? 'STRETCHES' : 'BENDS' }, String(on)))), (0, jsx_runtime_1.jsx)("span", { className: "shrink-0 px-1 text-label font-bold text-ink", title: TOOLS.pose.hint, children: TOOLS.pose.status })] }));
}
/**
 * PIXELATE, 12 PX, NORMAL LIGHT, NORMAL MAP, then SKELETON. NORMAL LIGHT rests while the normal map is shown (there is
 * nothing to shade) and 12 PX while PIXELATE is off (there are no pixels to size); see `layerRests`. The skeleton
 * always shows while posing or placing, whatever this switch says.
 */
function LayerSwitches() {
    const layers = (0, store_1.useCharacterStore)((state) => state.layers);
    const toggleLayer = (0, store_1.useCharacterStore)((state) => state.toggleLayer);
    const showSkeleton = (0, store_1.useCharacterStore)((state) => state.showSkeleton);
    const toggleSkeleton = (0, store_1.useCharacterStore)((state) => state.toggleSkeleton);
    // `w-min` wraps the two-word labels (NORMAL / LIGHT) onto two lines on a wide screen, so the five switches leave the
    // tool's own words room in the bar; on a phone they are a two-column grid, where no label is cut.
    const switchClass = (on) => `shrink-0 px-2 py-1 text-label leading-tight max-sm:px-1 sm:w-min ${pressable(on)}`;
    return ((0, jsx_runtime_1.jsxs)("div", { role: "group", "aria-label": "Layers", className: "flex items-center gap-1 max-sm:grid max-sm:flex-1 max-sm:grid-cols-2", children: [(0, jsx_runtime_1.jsx)("span", { className: "text-label font-bold text-ink max-sm:hidden", children: "LAYERS" }), pixel_render_1.LAYER_IDS.map((id) => ((0, jsx_runtime_1.jsx)("button", { type: "button", onClick: () => toggleLayer(id), "aria-pressed": layers[id], disabled: (0, pixel_render_1.layerRests)(id, layers), title: LAYERS[id].hint, ...(0, explain_1.explainFrom)(LAYER_WORDS[id]), className: switchClass(layers[id]), children: LAYERS[id].label }, id))), (0, jsx_runtime_1.jsx)("button", { type: "button", onClick: toggleSkeleton, "aria-pressed": showSkeleton, title: "DRAW THE SKELETON OVER THE FIGURE. IT ALWAYS SHOWS WHILE POSING OR PLACING.", ...(0, explain_1.explain)('Draws the skeleton over the figure, or hides it.', 'It always shows while you pose or place something.'), className: switchClass(showSkeleton), children: "SKELETON" })] }));
}
/**
 * The one ☀ for both views, and the d-pad it opens. The pad closes on a press anywhere else, on ☀ again, on ESC, or
 * when the keyboard tabs out of it. ESC is caught on the way down, before the customiser hears it, so it closes the
 * pad and not the whole window (the NEW FIGURE picker does the same) - except in a text box, where ESC is the box's
 * own "put it back".
 */
function LightControl() {
    const open = (0, store_1.useCharacterStore)((state) => state.lightPadOpen);
    const lightOn = (0, store_1.useCharacterStore)((state) => state.lightOn);
    const setLightPad = (0, store_1.useCharacterStore)((state) => state.setLightPad);
    const box = (0, react_1.useRef)(null);
    // Shut when the workbench goes, so it is not found open on the way back to the CHAR tab.
    (0, react_1.useEffect)(() => () => store_1.useCharacterStore.getState().setLightPad(false), []);
    (0, react_1.useEffect)(() => {
        if (!open)
            return;
        const onKey = (event) => {
            if (event.key !== 'Escape')
                return;
            const target = event.target;
            if (target !== null && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable))
                return;
            event.stopPropagation();
            store_1.useCharacterStore.getState().setLightPad(false);
        };
        const onPointer = (event) => {
            if (box.current !== null && !box.current.contains(event.target)) {
                store_1.useCharacterStore.getState().setLightPad(false);
            }
        };
        window.addEventListener('keydown', onKey, true);
        window.addEventListener('pointerdown', onPointer, true);
        return () => {
            window.removeEventListener('keydown', onKey, true);
            window.removeEventListener('pointerdown', onPointer, true);
        };
    }, [open]);
    return ((0, jsx_runtime_1.jsxs)("div", { ref: box, className: "relative shrink-0", 
        // Tabbing out closes it. A focus that just went nowhere (a pad key that disabled itself at the top step) does not.
        onBlur: (event) => {
            const next = event.relatedTarget;
            if (next instanceof Node && !event.currentTarget.contains(next))
                setLightPad(false);
        }, children: [(0, jsx_runtime_1.jsx)("button", { type: "button", onClick: () => setLightPad(!open), "aria-expanded": open, "aria-label": "Light", title: lightOn ? 'THE LIGHT: TURN IT, RAISE IT, SWITCH IT OFF' : 'THE LIGHT IS OFF', ...(0, explain_1.explain)('Opens or closes the light controls: turn the light, raise or lower it, or switch it off.', lightOn ? 'For seeing the figure lit from another side.' : 'The light is off just now, so the figure is evenly lit.'), className: `h-8 w-8 text-title leading-none max-sm:w-tap ${pressable(open)}`, children: (0, jsx_runtime_1.jsx)("span", { "aria-hidden": true, children: lightOn ? '☀' : '☼' }) }), open ? (0, jsx_runtime_1.jsx)(LightPad, {}) : null] }));
}
function LightPad() {
    const elevation = (0, store_1.useCharacterStore)((state) => state.light.elevation);
    const lightOn = (0, store_1.useCharacterStore)((state) => state.lightOn);
    const stepLight = (0, store_1.useCharacterStore)((state) => state.stepLight);
    const resetLight = (0, store_1.useCharacterStore)((state) => state.resetLight);
    const toggleLightOn = (0, store_1.useCharacterStore)((state) => state.toggleLightOn);
    const key = `h-9 w-9 text-label leading-none max-sm:h-tap max-sm:w-tap ${pressable(false)}`;
    return ((0, jsx_runtime_1.jsxs)("div", { role: "group", "aria-label": "Light controls", className: `${PANEL} absolute right-0 top-full z-30 mt-1 flex w-max flex-col gap-1 p-1`, children: [(0, jsx_runtime_1.jsxs)("div", { className: "grid grid-cols-3 gap-1", children: [(0, jsx_runtime_1.jsx)("span", {}), (0, jsx_runtime_1.jsx)("button", { type: "button", onClick: () => stepLight('up'), disabled: elevation >= pixel_render_1.LIGHT_HIGHEST - 1e-6, "aria-label": "Raise the light", title: "RAISE THE LIGHT 30\u00B0", ...(0, explain_1.explain)('Raises the light by 30 degrees.', 'Greyed out once it is as high as it goes.'), className: key, children: "\u25B2" }), (0, jsx_runtime_1.jsx)("span", {}), (0, jsx_runtime_1.jsx)("button", { type: "button", onClick: () => stepLight('left'), "aria-label": "Turn the light left", title: "TURN THE LIGHT 45\u00B0 LEFT", className: key, ...(0, explain_1.explain)('Turns the light 45 degrees to the left.', 'For lighting the figure from another side.'), children: "\u25C0" }), (0, jsx_runtime_1.jsx)("button", { type: "button", onClick: resetLight, "aria-label": "Reset the light", title: "BACK TO THE STARTING LIGHT", className: key, ...(0, explain_1.explain)('Puts the light back where it started.', 'For when it has been turned somewhere unhelpful.'), children: "\u25CE" }), (0, jsx_runtime_1.jsx)("button", { type: "button", onClick: () => stepLight('right'), "aria-label": "Turn the light right", title: "TURN THE LIGHT 45\u00B0 RIGHT", className: key, ...(0, explain_1.explain)('Turns the light 45 degrees to the right.', 'For lighting the figure from another side.'), children: "\u25B6" }), (0, jsx_runtime_1.jsx)("span", {}), (0, jsx_runtime_1.jsx)("button", { type: "button", onClick: () => stepLight('down'), disabled: elevation <= -pixel_render_1.LIGHT_HIGHEST + 1e-6, "aria-label": "Lower the light", title: "LOWER THE LIGHT 30\u00B0", ...(0, explain_1.explain)('Lowers the light by 30 degrees.', 'Greyed out once it is as low as it goes.'), className: key, children: "\u25BC" }), (0, jsx_runtime_1.jsx)("span", {})] }), (0, jsx_runtime_1.jsx)("button", { type: "button", onClick: toggleLightOn, "aria-pressed": lightOn, title: lightOn ? 'SWITCH THE LIGHT OFF: THE FIGURE IS EVENLY LIT' : 'SWITCH THE LIGHT BACK ON', ...(0, explain_1.explain)(lightOn ? 'Switches the light off, so the figure is evenly lit.' : 'Switches the light back on.', 'For comparing the figure with and without shading.'), className: `px-2 py-1 text-label ${pressable(lightOn)}`, children: lightOn ? 'LIGHT ON' : 'LIGHT OFF' })] }));
}
function View({ kind, label, hint }) {
    return ((0, jsx_runtime_1.jsxs)("section", { "aria-label": `${label} view`, className: "min-w-0 rounded-none border-line border-ink bg-hardware", children: [(0, jsx_runtime_1.jsxs)("p", { className: "flex items-center justify-between bg-ena-deep px-2 py-0.5 text-label font-bold text-ink-bar", children: [(0, jsx_runtime_1.jsx)("span", { children: label }), (0, jsx_runtime_1.jsx)("span", { className: "text-sun", children: hint })] }), (0, jsx_runtime_1.jsxs)("div", { className: "h-[20rem] touch-none relative sm:h-[28rem]", children: [(0, jsx_runtime_1.jsx)(CharacterScene_1.default, { view: kind }), (0, jsx_runtime_1.jsx)(SunMarker, { view: kind }), (0, jsx_runtime_1.jsx)(PlacingButtons, { view: kind })] })] }));
}
/**
 * The ✓ and ✗ of a placement, beside the new shape (at its top-right corner) or the new node, in each view - so they
 * are in reach whichever view the drag happens in. Absolutely positioned over the view and kept inside it, so they
 * move nothing and never fall off its edge. ✓ rests, with the reason in its tooltip, while the new shape touches
 * nothing valid. Thumb-sized on a phone. A new shape placed with a mouse is kept by a click in its ring, so its pair
 * shows only once a finger (or pen) has moved it.
 */
function PlacingButtons({ view }) {
    const placing = (0, store_1.useCharacterStore)((state) => state.placing);
    const figure = (0, store_1.useCharacterStore)((state) => state.figure);
    const confirmPlacing = (0, store_1.useCharacterStore)((state) => state.confirmPlacing);
    const cancelPlacing = (0, store_1.useCharacterStore)((state) => state.cancelPlacing);
    const layer = (0, react_1.useRef)(null);
    const [pane, setPane] = (0, react_1.useState)(null);
    (0, react_1.useEffect)(() => {
        const element = layer.current;
        if (element === null)
            return;
        const measure = () => setPane({ width: element.clientWidth, height: element.clientHeight });
        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(element);
        return () => observer.disconnect();
    }, []);
    let anchor = null;
    if (placing !== null && placing.stage === 'place') {
        if (placing.what === 'shape' && !placing.touch) {
            anchor = null;
        }
        else if (placing.what === 'shape') {
            const box = (0, drag_1.screenBox)(figure, placing.id, view, (0, sag_1.sagOf)(figure).placements[placing.id]);
            if (box !== null) {
                const { right, up } = drag_1.VIEW_BASIS[view];
                anchor = {
                    x: box.centre.x + right.x * box.halfRight + up.x * box.halfUp,
                    y: box.centre.y + right.y * box.halfRight + up.y * box.halfUp,
                    z: box.centre.z + right.z * box.halfRight + up.z * box.halfUp,
                };
            }
        }
        else {
            anchor = (0, skeleton_1.jointFrames)(figure.skeleton)[placing.id]?.position ?? null;
        }
    }
    const block = (0, store_1.placingBlock)(figure, placing);
    const at = anchor === null || pane === null ? null : (0, CharacterScene_1.toPane)(view, pane.width, pane.height, anchor);
    const thing = placing?.what === 'node' ? 'node' : 'shape';
    const key = 'flex h-8 w-8 items-center justify-center rounded-none border-line border-ink text-title font-bold leading-none max-sm:h-tap max-sm:w-tap';
    return ((0, jsx_runtime_1.jsx)("div", { ref: layer, className: "pointer-events-none absolute inset-0 overflow-hidden", children: at === null ? null : ((0, jsx_runtime_1.jsxs)("div", { className: "pointer-events-auto absolute flex gap-1 [--ph:2rem] [--pw:4.25rem] max-sm:[--ph:2.75rem] max-sm:[--pw:5.75rem]", style: {
                left: `clamp(4px, ${Math.round(at.x + 8)}px, calc(100% - var(--pw) - 4px))`,
                top: `clamp(4px, ${Math.round(at.y - 8)}px - var(--ph), calc(100% - var(--ph) - 4px))`,
            }, children: [(0, jsx_runtime_1.jsx)("button", { type: "button", onClick: () => {
                        if (block === null)
                            confirmPlacing();
                    }, "aria-label": `Keep the new ${thing}`, "aria-disabled": block !== null, title: block === null ? 'KEEP IT. ONE PRESS OF UNDO TAKES IT AWAY AGAIN.' : `NOT YET: ${block}`, ...(0, explain_1.explainFrom)(block === null
                        ? { what: `Keeps the new ${thing} where it is now.`, why: 'One press of UNDO takes it away again.' }
                        : { what: `Rests: the new ${thing} can't be kept yet.`, why: `Not yet: ${block}` }), className: `${key} cursor-pointer bg-acid text-ink-plate aria-disabled:cursor-not-allowed aria-disabled:opacity-40`, children: "\u2713" }), (0, jsx_runtime_1.jsx)("button", { type: "button", onClick: cancelPlacing, "aria-label": `Cancel the new ${thing}`, title: "CANCEL: THE FIGURE GOES BACK EXACTLY AS IT WAS (ESC)", ...(0, explain_1.explain)(`Drops the new ${thing}: the figure goes back exactly as it was (ESC).`, 'For changing your mind half way through placing.'), className: `${key} cursor-pointer bg-bubble-pale text-ink-bar`, children: "\u2717" })] })) }));
}
/**
 * A small sun at the view's edge, on the side the light comes from: ☀ when it is on this side of the figure, ☼ when
 * it is behind. Nothing when the light shines straight along the view (there is no edge to point from) or is off.
 */
function SunMarker({ view }) {
    const azimuth = (0, store_1.useCharacterStore)((state) => state.light.azimuth);
    const elevation = (0, store_1.useCharacterStore)((state) => state.light.elevation);
    const lightOn = (0, store_1.useCharacterStore)((state) => state.lightOn);
    if (!lightOn)
        return null;
    const from = (0, pixel_render_1.lightDirection)({ azimuth, elevation });
    const { right, up, toward } = drag_1.VIEW_BASIS[view];
    const along = (axis) => from.x * axis.x + from.y * axis.y + from.z * axis.z;
    const across = along(right);
    const upward = along(up);
    const reach = Math.max(Math.abs(across), Math.abs(upward));
    if (reach < 0.2)
        return null;
    return ((0, jsx_runtime_1.jsx)("span", { "aria-hidden": true, className: "pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 text-key leading-none text-sun", style: { left: `${50 + (across / reach) * 45}%`, top: `${50 - (upward / reach) * 45}%` }, children: along(toward) >= 0 ? '☀' : '☼' }));
}
/**
 * Under the views, live: how many blocks the FRONT view's pixel render fills (counted from the render itself), and
 * how far the most-tipped shape has sagged towards hanging straight down.
 */
function Stats() {
    const pixels = (0, store_1.useCharacterStore)((state) => state.pixels);
    const share = (0, store_1.useCharacterStore)((state) => (0, sag_1.sagOf)(state.figure).share);
    return ((0, jsx_runtime_1.jsxs)("p", { className: `${PANEL} flex items-center gap-2 px-2 py-1 text-key font-bold text-ink`, children: [(0, jsx_runtime_1.jsxs)("span", { title: "FILLED BLOCKS IN THE FRONT VIEW'S PIXEL RENDER. HIDDEN SHAPES DON'T COUNT.", children: ["PIXELS ", (0, jsx_runtime_1.jsx)("span", { "data-stat": "pixels", children: pixels ?? '-' })] }), (0, jsx_runtime_1.jsx)("span", { "aria-hidden": true, children: "\u00B7" }), (0, jsx_runtime_1.jsxs)("span", { title: "THE MOST SAG ON ANY SHAPE. 100%: HANGS STRAIGHT DOWN.", children: ["SAG ", (0, jsx_runtime_1.jsx)("span", { "data-stat": "sag", children: Math.round(share * 100) }), "%"] })] }));
}
function PanelTitle({ children }) {
    return (0, jsx_runtime_1.jsx)("div", { className: `${controls_1.TITLE_BAR_INACTIVE} w-full`, children: children });
}
/**
 * Every shape, top of the list first, folded to its header (`SHAPES 5/7`) until opened. The header stays where it is
 * and the rows open below it, so opening never moves what the pointer is on. A row picks its shape - the same as
 * clicking it in a view; the eye hides it; the arrows reorder. A broken shape's row is marked, with what is wrong in
 * its tooltip.
 */
function ShapesList() {
    const figure = (0, store_1.useCharacterStore)((state) => state.figure);
    const selectedShapeId = (0, store_1.useCharacterStore)((state) => state.selectedShapeId);
    const listOpen = (0, store_1.useCharacterStore)((state) => state.listOpen);
    const toggleList = (0, store_1.useCharacterStore)((state) => state.toggleList);
    const selectShape = (0, store_1.useCharacterStore)((state) => state.selectShape);
    const setHidden = (0, store_1.useCharacterStore)((state) => state.setHidden);
    const reorder = (0, store_1.useCharacterStore)((state) => state.reorder);
    const shapes = figure.shapes;
    const broken = (0, react_1.useMemo)(() => (0, structure_1.brokenShapes)(figure), [figure]);
    const brokenCount = Object.keys(broken).length;
    const small = 'h-7 w-7 shrink-0 text-key leading-none max-sm:h-tap max-sm:w-tap';
    return ((0, jsx_runtime_1.jsxs)("section", { "aria-label": "Shapes", className: PANEL, children: [(0, jsx_runtime_1.jsxs)("button", { type: "button", onClick: toggleList, "aria-expanded": listOpen, title: brokenCount > 0 ? `${brokenCount} NOT CONNECTED: CAN'T SAVE YET.` : undefined, ...(0, explain_1.explain)(listOpen ? 'Folds the list of shapes away.' : 'Opens the list of shapes in the figure.', brokenCount > 0 ? `${brokenCount} not connected: the figure can't be saved until that is fixed.` : 'The numbers are how many shapes are used, out of the most a figure can have.'), className: `${controls_1.TITLE_BAR_INACTIVE} w-full cursor-pointer hover:bg-ice max-sm:min-h-tap`, children: [(0, jsx_runtime_1.jsxs)("span", { children: ["SHAPES ", shapes.length, "/", figure_1.MAX_SHAPES, brokenCount > 0 ? (0, jsx_runtime_1.jsxs)("span", { className: "ml-2 bg-bubble-pale px-1 text-ink-bar", children: [brokenCount, " !"] }) : null] }), (0, jsx_runtime_1.jsx)("span", { "aria-hidden": true, children: listOpen ? '▾' : '▸' })] }), !listOpen ? null : shapes.length === 0 ? ((0, jsx_runtime_1.jsx)("p", { className: "p-2 text-label text-ink", children: "NO SHAPES. USE ADD." })) : ((0, jsx_runtime_1.jsx)("ul", { className: "max-h-64 overflow-y-auto p-1 lg:max-h-56", children: shapes.map((shape, index) => {
                    const picked = shape.id === selectedShapeId;
                    const problem = broken[shape.id];
                    return ((0, jsx_runtime_1.jsxs)("li", { className: "flex items-center gap-0.5 pb-0.5", children: [(0, jsx_runtime_1.jsx)("button", { type: "button", onClick: () => setHidden(shape.id, !shape.hidden), "aria-pressed": !shape.hidden, "aria-label": `${shape.hidden ? 'Show' : 'Hide'} ${shape.name}`, title: shape.hidden ? 'HIDDEN - CLICK TO SHOW' : 'SHOWN - CLICK TO HIDE', ...(0, explain_1.explain)(shape.hidden ? 'Shows this shape again.' : 'Hides this shape without deleting it.', "While hidden it doesn't count for touching, pixels or sag."), className: `${small} ${pressable(false)}`, children: shape.hidden ? '◌' : '◉' }), (0, jsx_runtime_1.jsxs)("button", { type: "button", onClick: () => selectShape(shape.id), "aria-pressed": picked, ...(0, explain_1.explain)('Picks this shape and shows its properties.', shape.hidden
                                    ? "It is hidden now: it doesn't count for touching, pixels or sag."
                                    : problem !== undefined
                                        ? `${problem}. The figure can't be saved like this.`
                                        : 'For renaming, reshaping, dyeing or pinning it.'), title: shape.hidden
                                    ? "HIDDEN: IT DOESN'T COUNT FOR TOUCHING, PIXELS OR SAG."
                                    : problem !== undefined
                                        ? `${problem}. THE FIGURE CAN'T BE SAVED LIKE THIS.`
                                        : undefined, className: `flex h-7 min-w-0 flex-1 items-center gap-1 px-1 text-left text-label ${pressable(picked)} ${shape.hidden ? 'line-through' : ''}`, children: [(0, jsx_runtime_1.jsx)("span", { "aria-hidden": true, className: "w-4 shrink-0 text-center text-key leading-none", children: icons_1.MASS_SHAPE_GLYPHS[shape.kind] }), (0, jsx_runtime_1.jsx)("span", { className: "truncate", children: shape.name }), problem !== undefined ? ((0, jsx_runtime_1.jsx)("span", { "aria-hidden": true, className: "ml-auto shrink-0 bg-bubble-pale px-1 text-ink-bar", children: "!" })) : null] }), (0, jsx_runtime_1.jsx)("button", { type: "button", onClick: () => reorder(shape.id, -1), disabled: index === 0, "aria-label": `Move ${shape.name} up the list`, ...(0, explain_1.explain)('Moves this shape one place up the list.', 'For keeping the list in an order you can read; UNDO takes it back.'), className: `${small} ${pressable(false)}`, children: "\u25B2" }), (0, jsx_runtime_1.jsx)("button", { type: "button", onClick: () => reorder(shape.id, 1), disabled: index === shapes.length - 1, "aria-label": `Move ${shape.name} down the list`, ...(0, explain_1.explain)('Moves this shape one place down the list.', 'For keeping the list in an order you can read; UNDO takes it back.'), className: `${small} ${pressable(false)}`, children: "\u25BC" })] }, shape.id));
                }) }))] }));
}
function Properties() {
    const shape = (0, store_1.useCharacterStore)((state) => (0, figure_1.findShape)(state.figure, state.selectedShapeId));
    return shape === undefined ? (0, jsx_runtime_1.jsx)(FigureSettings, {}) : (0, jsx_runtime_1.jsx)(ShapeProperties, { shape: shape });
}
/**
 * A picked shape: its name, then SHAPE, COLOUR and PIN, then DUPLICATE and DELETE, then NUMBERS - folded until asked
 * for, and last, so unfolding it only lengthens the panel and never pushes a control out from under the pointer.
 */
function ShapeProperties({ shape }) {
    const joints = (0, store_1.useCharacterStore)((state) => state.figure.skeleton.joints);
    const full = (0, store_1.useCharacterStore)((state) => state.figure.shapes.length >= figure_1.MAX_SHAPES);
    const rename = (0, store_1.useCharacterStore)((state) => state.rename);
    const setKind = (0, store_1.useCharacterStore)((state) => state.setKind);
    const setColour = (0, store_1.useCharacterStore)((state) => state.setColour);
    const setPin = (0, store_1.useCharacterStore)((state) => state.setPin);
    const setNumbers = (0, store_1.useCharacterStore)((state) => state.setNumbers);
    const duplicate = (0, store_1.useCharacterStore)((state) => state.duplicate);
    const deleteShape = (0, store_1.useCharacterStore)((state) => state.deleteShape);
    const selectShape = (0, store_1.useCharacterStore)((state) => state.selectShape);
    const degrees = { x: (shape.rotation.x * 180) / Math.PI, y: (shape.rotation.y * 180) / Math.PI, z: (shape.rotation.z * 180) / Math.PI };
    return ((0, jsx_runtime_1.jsxs)("section", { "aria-label": "Shape properties", className: PANEL, children: [(0, jsx_runtime_1.jsxs)(PanelTitle, { children: [(0, jsx_runtime_1.jsx)("span", { children: "PROPERTIES" }), (0, jsx_runtime_1.jsx)("button", { type: "button", onClick: () => selectShape(null), className: "px-1 text-label font-bold underline max-sm:min-h-tap", ...(0, explain_1.explain)('Lets go of the picked shape and closes its properties.', 'Your changes are already made; nothing is lost.'), children: "[ DONE ]" })] }), (0, jsx_runtime_1.jsx)("div", { className: "p-2", children: (0, jsx_runtime_1.jsx)(TextField, { label: "NAME", value: shape.name, onCommit: (name) => rename(shape.id, name) }) }), (0, jsx_runtime_1.jsx)(Section, { id: "shape", label: "SHAPE", children: (0, jsx_runtime_1.jsx)("div", { className: "flex flex-wrap gap-0.5", children: shapes_1.MASS_SHAPE_IDS.map((kind) => ((0, jsx_runtime_1.jsx)("button", { type: "button", onClick: () => setKind(shape.id, kind), "aria-pressed": shape.kind === kind, "aria-label": shapes_1.MASS_SHAPES[kind].label, title: `${shapes_1.MASS_SHAPES[kind].label} - ${shapes_1.MASS_SHAPES[kind].note}`, ...(0, explain_1.explain)(`Turns the picked shape into a ${shapes_1.MASS_SHAPES[kind].label.toLowerCase()}.`, SHAPE_WORDS[kind]), className: `h-8 w-8 text-key leading-none max-sm:h-tap max-sm:w-tap ${pressable(shape.kind === kind)}`, children: icons_1.MASS_SHAPE_GLYPHS[kind] }, kind))) }) }), (0, jsx_runtime_1.jsx)(Section, { id: "colour", label: "COLOUR", children: (0, jsx_runtime_1.jsx)("div", { className: "flex flex-wrap gap-0.5", children: palette_1.MASS_DYES.map((dye) => {
                        const on = shape.colour === dye.value;
                        return ((0, jsx_runtime_1.jsx)("button", { type: "button", onClick: () => setColour(shape.id, dye.value), "aria-pressed": on, "aria-label": dye.label, title: dye.label, ...(0, explain_1.explain)(dye.value === null ? 'Gives the picked shape the figure’s own colour.' : `Dyes the picked shape ${dye.label.toLowerCase()}.`, 'The colour changes at once, and UNDO takes it back.'), className: `h-7 w-7 cursor-pointer rounded-none border-line max-sm:h-tap max-sm:w-tap ${on ? 'border-ink outline outline-2 outline-bubble' : 'border-ink'}`, style: { background: dye.value ?? palette_1.MODEL_INK } }, dye.id));
                    }) }) }), (0, jsx_runtime_1.jsx)(Section, { id: "pin", label: "PIN", children: (0, jsx_runtime_1.jsxs)("select", { id: "shape-pin", "aria-label": "Pinned to", value: shape.pin ?? '', onChange: (event) => setPin(shape.id, event.target.value === '' ? null : event.target.value), title: shape.pin === null ? 'PIN IT TO A NODE TO SAVE.' : 'FOLLOWS AND TURNS WITH THIS NODE WHEN YOU POSE.', className: "w-full rounded-none border-line border-ink bg-paper px-1 py-1 text-key text-ink max-sm:min-h-tap", children: [(0, jsx_runtime_1.jsx)("option", { value: "", children: "NOTHING - CAN'T SAVE" }), Object.keys(joints).map((id) => ((0, jsx_runtime_1.jsx)("option", { value: id, children: (0, rig_1.jointLabel)(id) }, id)))] }) }), (0, jsx_runtime_1.jsxs)("div", { className: "flex gap-1 border-t-line border-ink p-2", children: [(0, jsx_runtime_1.jsx)("button", { type: "button", onClick: () => {
                            if (!full)
                                duplicate(shape.id);
                        }, "aria-disabled": full, title: full ? FULL_SHAPES : 'A COPY, BESIDE IT, PINNED TO THE SAME NODE.', ...(0, explain_1.explainFrom)(full
                            ? { what: 'Rests: the figure holds as many shapes as it can.', why: 'Delete a shape to make room.' }
                            : { what: 'Makes a copy of this shape beside it, pinned to the same node, and picks the copy.', why: 'For pairs that should match, such as two arms.' }), className: `flex-1 px-2 py-1 text-label ${pressable(false)}`, children: "[ DUPLICATE ]" }), (0, jsx_runtime_1.jsx)("button", { type: "button", onClick: () => deleteShape(shape.id), className: `flex-1 px-2 py-1 text-label ${pressable(false)} hover:bg-bubble-pale`, ...(0, explain_1.explain)('Removes this shape at once, with no question.', 'UNDO brings it back.'), children: "[ DELETE ]" })] }), (0, jsx_runtime_1.jsxs)(Section, { id: "numbers", label: "NUMBERS", children: [(0, jsx_runtime_1.jsx)(TripleField, { label: shape.pin === null ? 'POSITION' : 'POSITION FROM NODE', names: ['ACROSS', 'UP', 'FORWARD'], value: shape.position, step: 0.01, onCommit: (position) => setNumbers(shape.id, { position }) }), (0, jsx_runtime_1.jsx)(TripleField, { label: "TURN (DEGREES)", names: ['TILT', 'SPIN', 'ROLL'], value: degrees, step: 1, onCommit: (turn) => setNumbers(shape.id, {
                            rotation: { x: (turn.x * Math.PI) / 180, y: (turn.y * Math.PI) / 180, z: (turn.z * Math.PI) / 180 },
                        }) }), (0, jsx_runtime_1.jsx)(TripleField, { label: "SIZE", names: ['WIDE', 'TALL', 'DEEP'], value: shape.size, step: 0.01, onCommit: (size) => setNumbers(shape.id, { size }) })] })] }));
}
/**
 * A folding section of the properties: its heading is the switch. Which sections are open is kept in the store, so
 * picking another shape leaves them as the reader set them.
 */
function Section({ id, label, children }) {
    const open = (0, store_1.useCharacterStore)((state) => state.sections[id]);
    const toggleSection = (0, store_1.useCharacterStore)((state) => state.toggleSection);
    return ((0, jsx_runtime_1.jsxs)("div", { className: "border-t-line border-ink", children: [(0, jsx_runtime_1.jsxs)("button", { type: "button", onClick: () => toggleSection(id), "aria-expanded": open, ...(0, explain_1.explain)(open ? `Folds the ${label.toLowerCase()} settings away.` : `Opens the ${label.toLowerCase()} settings.`, 'The values stay as they are either way.'), className: "flex w-full cursor-pointer items-center justify-between px-2 py-1 text-label font-bold text-ink hover:bg-ice max-sm:min-h-tap", children: [(0, jsx_runtime_1.jsx)("span", { children: label }), (0, jsx_runtime_1.jsx)("span", { "aria-hidden": true, children: open ? '▾' : '▸' })] }), open ? (0, jsx_runtime_1.jsx)("div", { className: "flex flex-col gap-2 px-2 pb-2", children: children }) : null] }));
}
/**
 * With nothing picked: the whole figure. NEW FIGURE, and - while posing, with a node picked - that node, with DELETE
 * NODE. The title says which preset the bench started from, or which node is picked, in the same place so nothing
 * below it moves.
 */
function FigureSettings() {
    const presetId = (0, store_1.useCharacterStore)((state) => state.presetId);
    const setPresetPicker = (0, store_1.useCharacterStore)((state) => state.setPresetPicker);
    const selectedJointId = (0, store_1.useCharacterStore)((state) => state.selectedJointId);
    const tool = (0, store_1.useCharacterStore)((state) => state.tool);
    const nodeId = tool === 'pose' ? selectedJointId : null;
    return ((0, jsx_runtime_1.jsxs)("section", { "aria-label": "Figure settings", className: PANEL, children: [(0, jsx_runtime_1.jsxs)(PanelTitle, { children: [(0, jsx_runtime_1.jsx)("span", { children: "FIGURE" }), (0, jsx_runtime_1.jsx)("span", { children: nodeId !== null ? (0, rig_1.nodeName)(nodeId) : `FROM ${rig_1.RIG_PRESETS[presetId].label}` })] }), (0, jsx_runtime_1.jsxs)("div", { className: "flex flex-col gap-2 p-2", children: [(0, jsx_runtime_1.jsx)("button", { type: "button", onClick: () => setPresetPicker(true), title: "START AGAIN FROM ONE OF THE PRESETS. UNDO BRINGS THIS ONE BACK.", ...(0, explain_1.explain)('Opens the figure picker, to start again from one of the starting figures.', 'UNDO brings the figure you have now back.'), className: `px-2 py-2 text-key ${pressable(false)}`, children: "[ NEW FIGURE... ]" }), nodeId !== null ? (0, jsx_runtime_1.jsx)(NodeDelete, { nodeId: nodeId }, nodeId) : null] })] }));
}
/**
 * DELETE NODE: the node and every node below it. One press when no shape is pinned to any of them; when some are, it
 * asks first, naming them - they stay where they are, unpinned, and marked until they are re-pinned. The root holds
 * the figure up and cannot go. Keyed by the node, so picking another node drops a half-asked question.
 */
function NodeDelete({ nodeId }) {
    const figure = (0, store_1.useCharacterStore)((state) => state.figure);
    const deleteNode = (0, store_1.useCharacterStore)((state) => state.deleteNode);
    const [asking, setAsking] = (0, react_1.useState)(false);
    const removed = (0, figure_1.nodesRemovedWith)(figure, nodeId);
    const losing = (0, figure_1.shapesLosingNode)(figure, nodeId);
    const root = removed.length === 0;
    if (asking && losing.length > 0) {
        return ((0, jsx_runtime_1.jsxs)("div", { role: "group", "aria-label": "Confirm deleting the node", className: "flex flex-col gap-1 border-line border-ink p-1 text-label text-ink", children: [(0, jsx_runtime_1.jsxs)("p", { className: "font-bold", children: ["DELETE ", removed.length === 1 ? 'THIS NODE' : `${removed.length} NODES`, "? UNPINS ", losing.map((shape) => shape.name).join(', '), "."] }), (0, jsx_runtime_1.jsxs)("div", { className: "flex gap-1", children: [(0, jsx_runtime_1.jsx)("button", { type: "button", onClick: () => deleteNode(nodeId), className: `flex-1 px-2 py-1 text-label ${pressable(false)} hover:bg-bubble-pale`, ...(0, explain_1.explain)('Removes what the question names and unpins those shapes.', 'The shapes stay where they are, and UNDO brings the node back.'), children: "[ YES ]" }), (0, jsx_runtime_1.jsx)("button", { type: "button", onClick: () => setAsking(false), className: `flex-1 px-2 py-1 text-label ${pressable(false)}`, ...(0, explain_1.explain)('Keeps the node and closes the question.', 'Nothing is changed.'), children: "[ NO ]" })] })] }));
    }
    return ((0, jsx_runtime_1.jsx)("button", { type: "button", onClick: () => {
            if (root)
                return;
            if (losing.length > 0)
                setAsking(true);
            else
                deleteNode(nodeId);
        }, "aria-disabled": root, ...(0, explain_1.explainFrom)(root
            ? { what: "Rests: the root node holds the figure up, so it can't go.", why: 'Pick another node to remove one.' }
            : losing.length > 0
                ? { what: 'Asks whether to remove this node and any below it.', why: 'Shapes pinned there would be unpinned; UNDO brings it all back.', note: explain_1.NOTE.asks }
                : { what: 'Removes this node and any below it at once.', why: 'No shapes are pinned there, and UNDO brings it back.' }), title: root
            ? "THE ROOT NODE HOLDS THE FIGURE UP: IT CAN'T GO."
            : `DELETES ${(0, rig_1.jointLabel)(nodeId)}${removed.length > 1 ? ' AND THE NODES BELOW IT' : ''}. UNDO BRINGS IT BACK.`, className: `px-2 py-1 text-label ${pressable(false)} hover:bg-bubble-pale`, children: "[ DELETE NODE ]" }));
}
function Field({ label, htmlFor, children }) {
    return ((0, jsx_runtime_1.jsxs)("div", { className: "flex flex-col gap-1", children: [htmlFor === undefined ? ((0, jsx_runtime_1.jsx)("span", { className: "text-label font-bold text-ink", children: label })) : ((0, jsx_runtime_1.jsx)("label", { htmlFor: htmlFor, className: "text-label font-bold text-ink", children: label })), children] }));
}
/**
 * A name box: edits are kept locally and committed on Enter or on leaving the box - one undo step, not one a key.
 * Keyed by its value, so when the name changes from outside (undo, another shape picked) the box starts afresh.
 */
function TextField(props) {
    return (0, jsx_runtime_1.jsx)(TextFieldBox, { ...props }, props.value);
}
function TextFieldBox({ label, value, onCommit }) {
    const [draft, setDraft] = (0, react_1.useState)(value);
    const commit = () => {
        if (draft.trim().toUpperCase() !== value)
            onCommit(draft);
        else
            setDraft(value);
    };
    return ((0, jsx_runtime_1.jsx)(Field, { label: label, htmlFor: "shape-name", children: (0, jsx_runtime_1.jsx)("input", { id: "shape-name", value: draft, maxLength: figure_1.MAX_NAME_LENGTH, onChange: (event) => setDraft(event.target.value), onBlur: commit, onKeyDown: (event) => {
                if (event.key === 'Enter')
                    commit();
                if (event.key === 'Escape')
                    setDraft(value);
            }, className: "w-full rounded-none border-line border-ink bg-paper px-1 py-1 text-key uppercase text-ink max-sm:min-h-tap" }) }));
}
const shownAs = (step) => (n) => (step >= 1 ? String(Math.round(n)) : n.toFixed(2));
/**
 * Three number boxes. Like the name box, a change is committed on Enter or on leaving a box, and the boxes start
 * afresh whenever the numbers change from outside - a drag, an undo.
 */
function TripleField(props) {
    const shown = shownAs(props.step);
    return (0, jsx_runtime_1.jsx)(TripleFieldBoxes, { ...props }, `${shown(props.value.x)}|${shown(props.value.y)}|${shown(props.value.z)}`);
}
function TripleFieldBoxes({ label, names, value, step, onCommit, }) {
    const axes = ['x', 'y', 'z'];
    const shown = shownAs(step);
    const [drafts, setDrafts] = (0, react_1.useState)(() => axes.map((axis) => shown(value[axis])));
    const key = axes.map((axis) => shown(value[axis])).join('|');
    const commit = () => {
        const numbers = drafts.map(Number);
        if (numbers.some((n) => !Number.isFinite(n))) {
            setDrafts(key.split('|'));
            return;
        }
        if (numbers.map(shown).join('|') === key)
            return;
        onCommit({ x: numbers[0], y: numbers[1], z: numbers[2] });
    };
    return ((0, jsx_runtime_1.jsxs)("fieldset", { className: "flex flex-col gap-1", 
        // Committed when focus leaves the three boxes, not each box: committing re-keys the boxes, so committing on a
        // Tab from ACROSS to UP would rebuild UP under the cursor and drop the reader's place.
        onBlur: (event) => {
            if (!event.currentTarget.contains(event.relatedTarget))
                commit();
        }, children: [(0, jsx_runtime_1.jsx)("legend", { className: "pb-1 text-label font-bold text-ink", children: label }), (0, jsx_runtime_1.jsx)("div", { className: "grid grid-cols-3 gap-1", children: axes.map((axis, index) => ((0, jsx_runtime_1.jsxs)("label", { className: "flex flex-col text-label text-ink", children: [names[index], (0, jsx_runtime_1.jsx)("input", { type: "number", inputMode: "decimal", step: step, value: drafts[index], onChange: (event) => setDrafts(drafts.map((d, i) => (i === index ? event.target.value : d))), onKeyDown: (event) => {
                                if (event.key === 'Enter')
                                    commit();
                            }, className: "w-full min-w-0 rounded-none border-line border-ink bg-paper px-1 py-0.5 text-key text-ink max-sm:min-h-tap" })] }, axis))) })] }));
}
