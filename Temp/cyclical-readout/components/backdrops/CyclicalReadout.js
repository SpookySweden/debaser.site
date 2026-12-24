'use client';
"use strict";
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
exports.default = CyclicalReadout;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const cosmology_1 = require("../../lib/backdrops/cyclical/cosmology");
const cycle_1 = require("../../lib/backdrops/cyclical/cycle");
const home_switch_1 = require("../../lib/backdrops/cyclical/home-switch");
const sky_temperature_1 = require("../../lib/backdrops/cyclical/sky-temperature");
const show_words_1 = require("../../lib/backdrops/cyclical/show-words");
const readout_1 = require("../../lib/backdrops/cyclical/readout");
const sandbox_1 = require("../../lib/backdrops/cyclical/sandbox");
const time_scale_1 = require("../../lib/backdrops/shared/time-scale");
const runtime_1 = require("../../lib/backdrops/runtime");
const store_1 = require("../../lib/backdrops/store");
const switch_1 = require("../../lib/backdrops/seeing/switch");
const seen_in_1 = require("../../lib/backdrops/seeing/seen-in");
const show_view_1 = require("../../lib/backdrops/show-view");
const explain_1 = require("../../lib/ui/explain");
const backdrop_slot_1 = require("../../lib/ui/backdrop-slot");
const Contained_1 = __importDefault(require("../Contained"));
const CyclicalLabel_1 = __importDefault(require("./CyclicalLabel"));
const CyclicalMarks_1 = __importDefault(require("./CyclicalMarks"));
const OmegaInspect_1 = __importDefault(require("./OmegaInspect"));
const SandboxStrip_1 = __importDefault(require("./SandboxStrip"));
const HomeArrival_1 = __importDefault(require("./HomeArrival"));
const ShowView_1 = __importStar(require("./ShowView"));
const WhatIsReal_1 = __importDefault(require("./WhatIsReal"));
/**
 * CYCLICAL OMEGA's corner readout (SPEC-starfield-2.md, "The phase readout"; Luke's "CYCLICAL OMEGA + phase readout"): the
 * cycle and its phase, the time into it, and ENTROPY, POTENTIAL and FRICTION as text-cell bars. Since push 4b (Luke, asked
 * behind the windows or above them: "3b", a small corner label above them) it is a small two-line label in the bottom-left
 * corner, over every docked window (`z-sky-label`) on the player's own black screen field, under the menus, the floating video
 * and dialogues (the same layer number, earlier in the page), letting every click through to the window under it. At POINT B
 * the clock reads `TIME —` and the strips hold still with the sky. Shown only while CYCLICAL OMEGA is the background and its
 * READOUT knob is on; while OMEGA's own settings window is open it drops under the docked windows (`z-menu`), so it never
 * lies over a knob (R1205-12). Not under 640 wide (the phone's layout comes in its own pass). Type only: nothing drawn. With
 * PARALLEL on (push 4) the label names the main timeline (the first pane) and panes 2 to 4 each have a line at their own
 * corner, which stays in the sky behind the windows, beside the dividers (`--pane`: how far across the screen it starts).
 *
 * SPEC-starfield-3's push 1: it reads SANDBOX's moment (`simNow`: the shared one on the calm background), five times a second
 * while SANDBOX runs its own time; in SANDBOX the main timeline is alone on the screen. It also brings SANDBOX's strip and
 * the hover label, whatever READOUT says. Under the two lines, small and dim, the time scale (Luke: "make this clear in a
 * scale on the screen that is subtle still"): what one real second is worth now, on the slow clock, times SANDBOX's speed
 * (`TIME STOPPED` paused, and through POINT B).
 * The cosmos never eases (`NO_EASE`): easing near a surface comes with the dive.
 *
 * COSMOLOGY.md C2, the naming line: the title names the act (`cosmology.ts`'s `ACTS`), the clock line carries the universe's
 * age, and as an act begins while the page watches, its line shows under the title for 12 seconds (`LINES`), once; a page
 * opened part way through an act, a scrub along SANDBOX's strip or READOUT off says nothing (`lineAt`).
 */
/** On to the next way of seeing (`../../lib/backdrops/seeing/`): the corner's words and the V key. The reader's own, on anybody's page. */
const seeNext = () => (0, seen_in_1.seeIn)((0, switch_1.nextWay)({ layer: (0, seen_in_1.seenInNow)() }).id);
/** A press on the corner's words. One made with the pointer gives the page its keys back (the arrows, + and -, ESC fly the sky from the bare page). */
const pressNext = (event) => {
    seeNext();
    if (event.detail > 0)
        event.currentTarget.blur();
};
/** A press on [ SHOW ], up or down. One made with the pointer gives the page its keys back, as `pressNext` does. */
const pressShow = (event) => {
    const key = event.currentTarget;
    const up = !(0, show_view_1.showingNow)();
    // (Held first, so the keyboard comes back to the key when SHOW goes.)
    if (up)
        key.focus({ preventScroll: true });
    (0, show_view_1.setShowing)(up);
    if (event.detail > 0)
        window.setTimeout(() => key.blur(), 0);
};
/** SHOW VIEW's way out, said for the first six seconds: up only as long as SHOW is, so each showing says it again. */
const LEAVE_MS = 6000;
function LeaveLine() {
    const [said, setSaid] = (0, react_1.useState)(true);
    (0, react_1.useEffect)(() => {
        const timer = window.setTimeout(() => setSaid(false), LEAVE_MS);
        return () => window.clearTimeout(timer);
    }, []);
    return said ? (0, jsx_runtime_1.jsx)("div", { "data-show-leave": "", children: "S OR ESC TO LEAVE" }) : null;
}
function CyclicalReadout() {
    // Read as a plain name: this file is typechecked before 'cyclical' joins the list of backgrounds (the hookup is its own commit).
    const id = (0, react_1.useSyncExternalStore)(backdrop_slot_1.subscribeToBackdrop, backdrop_slot_1.backdropState, backdrop_slot_1.backdropState).id;
    const values = (0, react_1.useSyncExternalStore)(store_1.subscribeToBackdropScenes, () => (id === 'cyclical' ? (0, store_1.backdropValues)('cyclical') : null), () => null);
    const meters = (0, react_1.useSyncExternalStore)(runtime_1.subscribeToMeters, runtime_1.backdropMeters, runtime_1.serverMeters);
    const sandbox = (0, react_1.useSyncExternalStore)(sandbox_1.subscribeToSandbox, sandbox_1.sandboxNow, () => sandbox_1.CALM);
    const settings = (0, react_1.useSyncExternalStore)(store_1.subscribeToBackdropWindow, store_1.backdropWindowState, store_1.backdropWindowState).open;
    const ours = id === 'cyclical' && values !== null;
    const showing = (0, ShowView_1.useShowing)();
    // WHAT IS REAL's card, up or not, and the key it gives the keyboard back to.
    const [card, setCard] = (0, react_1.useState)(false);
    const cardKey = (0, react_1.useRef)(null);
    const shutCard = (0, react_1.useCallback)(() => setCard(false), []);
    // (SHOW VIEW says the corner's words whatever READOUT says.)
    const shown = ours && (values.readout !== 'off' || showing);
    // Five times a second while SANDBOX runs its own time or glides back (the strip puts the clock back to CALM once the glide is
    // over); the calm background's minute clock once a second.
    const fast = sandbox.on || sandbox.clock.glide !== null;
    const [now, setNow] = (0, react_1.useState)(null);
    // The real moment of the same tick, for the time scale (render reads no clock of its own).
    const [real, setReal] = (0, react_1.useState)(0);
    const minutes = ours && typeof values.minutes === 'number' ? values.minutes : cycle_1.CYCLE_MINUTES.default;
    // The naming line: the act's line being said, and when it began (real time); the moment the last tick saw (null: none yet).
    // Undefined, not null, when nothing is said: the readout's check tells its first paint by the clock's null.
    const [said, setSaid] = (0, react_1.useState)(undefined);
    const seen = (0, react_1.useRef)(null);
    (0, react_1.useEffect)(() => {
        if (!shown) {
            seen.current = null;
            return;
        }
        const tick = () => {
            // (Motion off: the moment of the still picture on the screen, and again as the next one is drawn.)
            const at = (0, runtime_1.pictureAt)() ?? Date.now();
            const sim = (0, sandbox_1.simNow)((0, sandbox_1.sandboxNow)().clock, at);
            setReal(at);
            setNow(sim);
            const moment = (0, cycle_1.cycleAt)(sim, minutes);
            const line = (0, cosmology_1.lineAt)(seen.current, moment);
            seen.current = moment;
            if (line !== null)
                setSaid({ line, at });
            else
                setSaid((was) => (was !== undefined && !(0, cosmology_1.lineStands)(was, at, moment) ? undefined : was));
        };
        tick();
        const timer = window.setInterval(tick, fast ? 200 : 1000);
        const stopPicture = (0, runtime_1.subscribeToPictureAt)(tick);
        return () => {
            stopPicture();
            window.clearInterval(timer);
            seen.current = null;
            setSaid(undefined);
        };
    }, [shown, fast, minutes]);
    // V, as the sky's other keys: on the bare page (or with the corner's own key, or the settings' SEEN IN, just pressed), with nothing held. Whoever else hears the key hears it
    // first (ANIMATE's V hides a drawing's layer), and one that took it keeps it.
    (0, react_1.useEffect)(() => {
        if (!ours)
            return;
        const key = (event) => {
            if (event.key.toLowerCase() !== 'v' || event.repeat || event.ctrlKey || event.metaKey || event.altKey)
                return;
            if (event.target !== document.body && !(event.target instanceof Element && event.target.matches('[data-seen-in], [data-omega-way]')))
                return;
            window.setTimeout(() => {
                if (!event.defaultPrevented)
                    seeNext();
            }, 0);
        };
        window.addEventListener('keydown', key);
        return () => window.removeEventListener('keydown', key);
    }, [ours]);
    if (!ours)
        return null;
    const extras = ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)(Contained_1.default, { name: "OMEGA's SANDBOX strip", children: (0, jsx_runtime_1.jsx)(SandboxStrip_1.default, { minutes: minutes }) }), home_switch_1.HOME.on && (0, jsx_runtime_1.jsx)(Contained_1.default, { name: "OMEGA's HOME panel", children: (0, jsx_runtime_1.jsx)(HomeArrival_1.default, { minutes: minutes }) }), (0, jsx_runtime_1.jsx)(Contained_1.default, { name: "OMEGA's hover label", children: (0, jsx_runtime_1.jsx)(CyclicalLabel_1.default, {}) }), (0, jsx_runtime_1.jsx)(Contained_1.default, { name: "OMEGA's crash marks", children: (0, jsx_runtime_1.jsx)(CyclicalMarks_1.default, {}) }), (0, jsx_runtime_1.jsx)(Contained_1.default, { name: "OMEGA's EDIT card", children: (0, jsx_runtime_1.jsx)(OmegaInspect_1.default, {}) })] }));
    const show = (0, jsx_runtime_1.jsx)(Contained_1.default, { name: "OMEGA's SHOW view", children: (0, jsx_runtime_1.jsx)(ShowView_1.default, { act: shown && now !== null ? (0, cosmology_1.actOf)((0, cycle_1.cycleAt)(now, minutes)) : null }) });
    if (!shown || now === null)
        return ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [extras, show] }));
    const asked = Number(values.parallel);
    const panes = sandbox.on ? 1 : asked === 2 || asked === 3 || asked === 4 ? asked : 1;
    const lines = (0, readout_1.readoutAt)(now, minutes, meters.some((meter) => meter.id === 'entropy') ? meters : null, panes, values.spread === 'step', sandbox.clock.own && sandbox.clock.then === true);
    // Push 3: the scale in view after the phase; inside a galaxy its own stage, and its own time rate on the scale's line.
    const moment = (0, cycle_1.cycleAt)(now, minutes);
    const { f } = moment;
    const inside = (0, readout_1.galaxyLines)(meters, moment);
    // NO SCALE: which measurements there are to give at this moment (the same rule as SANDBOX's strip and HOME's panel).
    const measured = (0, cosmology_1.measuresAt)(f);
    // OMEGA-STRUCTURE part 5: one line saying where you are and how far (nothing until its readings come). And HOME switched off: how to go into a galaxy, while on the web.
    const { where, way } = (0, readout_1.webWords)(meters, moment, sandbox.on || (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches));
    // GL6: at the cosmos scale, how much of the universe's true width is in view, and whether it is spreading out or drawing in.
    const width = (0, readout_1.widthReadout)(now, minutes, meters);
    // SCALE-STRETCH M2: the ruler down the right edge, and where the view's width is on it.
    const mark = measured.size ? (0, readout_1.rulerMark)(meters) : null;
    // Inside a galaxy its worlds' pace and the universe's, each named.
    const pace = (0, readout_1.paceLine)(f, inside.scale !== null && inside.scale !== 'COSMOS', inside.rate, (0, time_scale_1.easedRate)((0, sandbox_1.cosmosRate)(sandbox.clock, real, minutes), (0, time_scale_1.NO_EASE)(Infinity)));
    // WHOLE (`survey.ts`): the words say so, and how to get back.
    const survey = meters.some((meter) => meter.id === 'survey' && meter.value === 1);
    return ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [extras, show, (0, jsx_runtime_1.jsxs)("div", { className: `cyclical-readout cyclical-readout-label ${settings ? 'z-menu' : 'z-sky-label'} frame bg-hardware text-label max-sm:hidden`, "data-cyclical-readout": "", "data-cyclical-moment": now, "data-sandbox-keep": "", children: [(0, jsx_runtime_1.jsx)("div", { "aria-hidden": "true", children: showing ? ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, show_words_1.showCornerLines)(now, minutes, meters).map((line) => ((0, jsx_runtime_1.jsx)("div", { "data-show-line": line.kind, children: line.text }, line.kind + line.text))), (0, jsx_runtime_1.jsx)(Contained_1.default, { name: "OMEGA's SHOW way out", children: (0, jsx_runtime_1.jsx)(LeaveLine, {}) })] })) : ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)("div", { "data-cyclical-title": "", children: inside.scale === null ? lines.title : `${lines.title} · ${inside.scale}` }), survey ? (0, jsx_runtime_1.jsx)("div", { className: "font-strong", "data-cyclical-survey": "", children: "THE WHOLE UNIVERSE. W TAKES YOU BACK" }) : null, said === undefined ? null : ((0, jsx_runtime_1.jsx)("div", { className: "cyclical-line", "data-cyclical-line": "", children: said.line }, said.at)), (0, jsx_runtime_1.jsx)("div", { "data-cyclical-clock": "", children: lines.then === null ? (lines.status) : ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [lines.status.slice(0, -lines.then.length), (0, jsx_runtime_1.jsx)("span", { className: "time-scale", "data-cyclical-then": "", children: lines.then })] })) }), inside.galaxy === null ? null : (0, jsx_runtime_1.jsx)("div", { "data-cyclical-galaxy": "", children: inside.galaxy }), where === null ? null : (0, jsx_runtime_1.jsx)("div", { "data-cyclical-where": "", children: where }), width === null ? null : (0, jsx_runtime_1.jsx)("div", { "data-cyclical-width": "", children: width }), (0, jsx_runtime_1.jsx)("div", { "data-cyclical-sky": "", children: (0, sky_temperature_1.skyLine)(f) }), way === null ? null : (0, jsx_runtime_1.jsx)("div", { "data-cyclical-way": "", children: way }), inside.live === null ? null : (0, jsx_runtime_1.jsx)("div", { "data-cyclical-live": "", children: inside.live }), (0, jsx_runtime_1.jsx)("div", { className: "time-scale", "data-time-scale": "", children: pace })] })) }), (0, jsx_runtime_1.jsxs)("div", { className: "corner-keys", children: [(0, jsx_runtime_1.jsx)("button", { type: "button", className: "seen-in", onClick: pressNext, "data-seen-in": (0, switch_1.wayOf)(values).id, ...(0, explain_1.explain)((0, switch_1.wayTip)(values, meters), 'PRESS, OR V, FOR THE NEXT WAY OF SEEING. IT CHANGES HOW YOU LOOK, NEVER WHAT IS THERE'), children: (0, switch_1.seenIn)(values, meters) }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: "seen-in", onClick: pressShow, "aria-pressed": showing, "data-omega-show-key": "", ...(0, explain_1.explain)('Sets the sky out for a room: the windows go out of sight and the words stand large. Press again to have everything back.', 'PRESS, OR S. ESC BRINGS IT ALL BACK AS IT WAS'), children: "[ SHOW ]" }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: "seen-in", ref: cardKey, onClick: () => setCard((was) => !was), "aria-expanded": card, "data-omega-real-key": "", ...(0, explain_1.explain)('Says what here is worked out, what was chosen and what is only drawn.', 'Press again, or ESC, to shut it'), children: "[ WHAT IS REAL ]" })] })] }), card && !showing ? (0, jsx_runtime_1.jsx)(Contained_1.default, { name: "OMEGA's WHAT IS REAL card", children: (0, jsx_runtime_1.jsx)(WhatIsReal_1.default, { minutes: minutes, close: shutCard, opener: cardKey }) }) : null, mark === null ? null : ((0, jsx_runtime_1.jsxs)("div", { className: "cyclical-ruler z-backdrop max-sm:hidden", "aria-hidden": "true", "data-cyclical-ruler": "", "data-ruler-band": mark.band, children: [readout_1.RULER_TICKS.map((at, k) => ((0, jsx_runtime_1.jsx)("span", { className: "cyclical-ruler-tick", style: { '--at': at } }, k))), readout_1.RULER_NAMES.map((name) => ((0, jsx_runtime_1.jsx)("span", { className: `cyclical-ruler-name text-label ${name.name === mark.band ? 'cyclical-ruler-here' : ''}`, style: { '--at': name.at }, children: name.name }, name.name))), (0, jsx_runtime_1.jsx)("span", { className: "cyclical-ruler-mark", "data-ruler-at": mark.at.toFixed(4), style: { '--at': mark.at } })] })), lines.panes.slice(1).map((line, j) => ((0, jsx_runtime_1.jsx)("div", { className: "cyclical-readout cyclical-readout-pane z-backdrop text-label max-sm:hidden", "aria-hidden": "true", "data-cyclical-pane": j + 1, style: { '--pane': (j + 1) / panes }, children: line }, j)))] }));
}
