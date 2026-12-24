'use client';
"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = AnimateStudio;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const actions_1 = require("../../lib/animate/actions");
const animate_source_1 = require("../../lib/animate/animate-source");
const server_keeper_1 = require("../../lib/animate/server-keeper");
const AuthProvider_1 = require("../AuthProvider");
const engine_1 = require("../../lib/animate/engine");
const store_1 = require("../../lib/animate/store");
require("../../lib/animate/layers");
const selection_1 = require("../../lib/animate/selection");
const picture_1 = require("../../lib/animate/picture");
const pixel_tools_1 = require("../../lib/animate/pixel-tools");
const pixel_select_1 = require("../../lib/animate/pixel-select");
const pixel_effects_1 = require("../../lib/animate/pixel-effects");
const playback_1 = require("../../lib/animate/playback");
const smart_1 = require("../../lib/animate/smart");
const sound_1 = require("../../lib/animate/sound");
const trace_1 = require("../../lib/animate/trace");
require("../../lib/animate/timeline");
const AnimateBars_1 = require("./AnimateBars");
const AnimateFramesMenu_1 = __importDefault(require("./AnimateFramesMenu"));
const AnimateLayers_1 = __importDefault(require("./AnimateLayers"));
const AnimateNotice_1 = __importDefault(require("./AnimateNotice"));
const AnimatePanels_1 = __importDefault(require("./AnimatePanels"));
const AnimatePopup_1 = __importDefault(require("./AnimatePopup"));
const AnimateStage_1 = __importDefault(require("./AnimateStage"));
const AnimateTimeline_1 = __importDefault(require("./AnimateTimeline"));
/** The studio: the sheet and the timeline, a few small keys in the corners, and what opens from them. Everything is local to this browser. */
function AnimateStudio() {
    const full = (0, store_1.useStudio)((state) => state.settings.full);
    const uiScale = (0, store_1.useStudio)((state) => state.settings.uiScale);
    const showLayers = (0, store_1.useStudio)((state) => state.settings.showLayers);
    const hintSeen = (0, store_1.useStudio)((state) => state.settings.hintSeen);
    const { user, status, usingMockAuth } = (0, AuthProvider_1.useAuth)();
    const userId = user?.id ?? null;
    // Push 5: signed in, the project is kept on the server as well as here (the mock accounts: a server copy in this browser).
    (0, react_1.useEffect)(() => {
        if (status === 'loading')
            return;
        // With no server keeping for anyone signing in here, a visitor isn't told SIGN IN TO KEEP IT ON THE SERVER: it would not be true.
        server_keeper_1.serverKeeper.start(userId === null ? null : (0, animate_source_1.animateServerFor)(userId, usingMockAuth), userId !== null || (0, animate_source_1.serverDoorKind)(usingMockAuth) === null);
        return () => server_keeper_1.serverKeeper.stop();
    }, [userId, status, usingMockAuth]);
    (0, react_1.useEffect)(() => {
        (0, store_1.loadStoredSettings)();
        const engine = (0, engine_1.getEngine)();
        (0, selection_1.installSelection)();
        (0, smart_1.installSmarts)();
        (0, trace_1.installTrace)();
        (0, sound_1.installSound)();
        (0, picture_1.installPictures)();
        (0, pixel_tools_1.installPixelTools)();
        (0, pixel_select_1.installPixelSelect)();
        (0, pixel_effects_1.installPixelEffects)();
        void engine.start();
        const detachKeys = (0, actions_1.attachKeys)();
        // The work saves itself; this is only for the seconds between a stroke and its save.
        const guard = (event) => {
            if ((0, engine_1.getEngine)().needsSaving()) {
                void (0, engine_1.getEngine)().autosave();
                event.preventDefault();
            }
        };
        const hide = () => {
            if (document.visibilityState === 'hidden')
                void (0, engine_1.getEngine)().autosave();
        };
        window.addEventListener('beforeunload', guard);
        document.addEventListener('visibilitychange', hide);
        return () => {
            detachKeys();
            // The sheet is gone: nothing keeps playing behind another page.
            (0, playback_1.stopPlaying)(engine);
            window.removeEventListener('beforeunload', guard);
            document.removeEventListener('visibilitychange', hide);
            void engine.autosave();
        };
    }, []);
    return ((0, jsx_runtime_1.jsxs)("section", { "aria-label": "Animation studio", 
        // A control pressed with the pen or mouse gives the keyboard back at once, so the next key is a shortcut, not that control again.
        // Tabbing to a control with the keyboard keeps it, as it should. A key that asks first keeps it too: leaving it is how its question is cancelled.
        onPointerUpCapture: () => {
            const focused = document.activeElement;
            if ((focused instanceof HTMLButtonElement && focused.dataset.askFirst === undefined) || (focused instanceof HTMLInputElement && focused.type === 'range'))
                focused.blur();
        }, 
        // The right button is the tools here, so the browser's own menu stays away, on the pop-up it just opened as well as on the sheet. A text field keeps its own, for pasting.
        onContextMenu: (event) => {
            if (!(event.target instanceof HTMLInputElement))
                event.preventDefault();
        }, className: full ? 'fixed inset-0 z-overlay flex flex-col bg-paper text-ink select-none' : 'relative flex h-full min-h-[24rem] flex-col text-ink select-none', children: [(0, jsx_runtime_1.jsxs)("div", { className: "relative flex min-h-0 flex-1", children: [(0, jsx_runtime_1.jsxs)("div", { className: "relative flex min-h-0 min-w-0 flex-1", children: [(0, jsx_runtime_1.jsx)(AnimateStage_1.default, {}), !full && ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsxs)("div", { className: "absolute left-1 top-1 z-20 flex max-w-[60%] flex-wrap items-center gap-1", style: { zoom: uiScale }, children: [(0, jsx_runtime_1.jsx)("span", { className: "bg-paper", children: (0, jsx_runtime_1.jsx)(AnimateBars_1.MenuKey, {}) }), (0, jsx_runtime_1.jsx)("span", { className: "bg-paper", children: (0, jsx_runtime_1.jsx)(AnimateBars_1.ToolsKey, {}) }), (0, jsx_runtime_1.jsx)("span", { className: "bg-paper px-1", children: (0, jsx_runtime_1.jsx)(AnimateBars_1.StatusWords, {}) })] }), (0, jsx_runtime_1.jsx)("div", { className: "absolute right-1 top-1 z-20 bg-paper", style: { zoom: uiScale }, children: (0, jsx_runtime_1.jsx)(AnimateBars_1.LayersKey, {}) })] })), (0, jsx_runtime_1.jsx)(AnimateBars_1.WhenItApplies, {}), !hintSeen && !full && ((0, jsx_runtime_1.jsx)("p", { role: "note", "data-animate-hint": true, className: "pointer-events-none absolute bottom-12 left-1/2 z-20 max-w-full -translate-x-1/2 frame bg-paper px-3 py-2 text-center text-heading text-ink", style: { zoom: uiScale }, children: "DRAW HERE. RIGHT BUTTON OR X FOR TOOLS." })), (0, jsx_runtime_1.jsx)(AnimatePopup_1.default, {}), (0, jsx_runtime_1.jsx)(AnimateFramesMenu_1.default, {})] }), showLayers && (
                    // On a narrow window it sits over the sheet; on a wide one the sheet gives it room.
                    (0, jsx_runtime_1.jsx)("div", { className: "flex min-h-0 shrink-0 flex-col max-md:absolute max-md:inset-y-0 max-md:right-0 max-md:z-30 max-md:max-w-full", style: { zoom: uiScale }, "data-animate-layers-fold": true, children: (0, jsx_runtime_1.jsx)(AnimateLayers_1.default, {}) }))] }), (0, jsx_runtime_1.jsx)(AnimateTimeline_1.default, {}), (0, jsx_runtime_1.jsx)(AnimateBars_1.FilePickers, {}), (0, jsx_runtime_1.jsx)(AnimateNotice_1.default, {}), (0, jsx_runtime_1.jsx)(AnimatePanels_1.default, {})] }));
}
