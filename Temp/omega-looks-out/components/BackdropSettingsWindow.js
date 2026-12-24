'use client';
"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.BackdropKnobs = BackdropKnobs;
exports.default = BackdropSettingsWindow;
exports.BackdropKey = BackdropKey;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const knobs_1 = require("../lib/backdrops/knobs");
const registry_1 = require("../lib/backdrops/registry");
const sheet_1 = require("../lib/backdrops/sheet");
const runtime_1 = require("../lib/backdrops/runtime");
const store_1 = require("../lib/backdrops/store");
const theme_1 = require("../lib/backdrops/theme");
const theme_switch_1 = require("../lib/backdrops/theme-switch");
const theme_pref_1 = require("../lib/backdrops/theme-pref");
const touch_1 = require("../lib/backdrops/starfield/touch");
const backdrop_slot_1 = require("../lib/ui/backdrop-slot");
const themes_1 = require("../lib/ui/themes");
const controls_1 = require("../lib/ui/controls");
const AuthProvider_1 = require("./AuthProvider");
const BackdropControls_1 = require("./backdrops/BackdropControls");
const OmegaSettings_1 = __importDefault(require("./backdrops/OmegaSettings"));
const settings_sheet_1 = require("../lib/backdrops/cyclical/settings-sheet");
const DockWindow_1 = __importDefault(require("./DockWindow"));
const explain_1 = require("../lib/ui/explain");
const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';
function subscribeToReducedMotion(listener) {
    const query = window.matchMedia(REDUCED_MOTION);
    query.addEventListener('change', listener);
    return () => query.removeEventListener('change', listener);
}
const reducedMotion = () => window.matchMedia(REDUCED_MOTION).matches;
/** A computer's width (Tailwind's `sm`): the head goes on the window's title line. On a phone it stays over the sheet. */
const WIDE = '(min-width: 640px)';
function subscribeToWide(listener) {
    const query = window.matchMedia(WIDE);
    query.addEventListener('change', listener);
    return () => query.removeEventListener('change', listener);
}
const wideScreen = () => window.matchMedia(WIDE).matches;
const NOTE = 'w-fit bg-bubble-pale px-1 text-label text-ink-bar';
/** CYCLICAL OMEGA, the one background with a sheet of its own (`./backdrops/OmegaSettings.tsx`). */
const OMEGA_ID = 'cyclical';
/*
 * The sheet's grid (Luke, 2026-11-17: "more readable ... ideally i dont want any scrolling"). Every knob is one line, as a
 * control panel's property sheet or a plug-in panel lays them out: its name in a column of names, its control, its value in
 * a column of values on the right, and its `~ ? =` keys in a column of their own at the far end, so the eye runs straight
 * down any of the four. A run of switches, a choice's keys and a section's one-off actions are a line of bracket keys.
 */
/** One knob's line. */
const LINE = 'flex min-h-6 items-center gap-1.5 text-label text-ink';
/** The knob's name: one width for every name, so the controls start in one place. */
const NAME = 'w-24 shrink-0 truncate';
/** Its value: a column on the right, in the one heavier weight, so the numbers read at a glance. */
const VALUE = 'w-18 shrink-0 text-right text-key font-strong';
/** The `~ ? =` keys: a column at the far end; a knob with fewer keys keeps them at the right of it. */
const ROW_KEYS = 'flex w-13 shrink-0 items-center justify-end gap-px';
const SET_BY_THEME = 'SET BY THE THEME WHILE [ THEME ] IS ON. SWITCH IT OFF TO SET THIS YOURSELF';
const change = (panel, key, value) => (0, store_1.setBackdropValues)(panel.def.id, (0, knobs_1.withValue)(panel.def, panel.values, key, value));
/**
 * The three small keys at the end of a knob's row. `~` sways a slider between two marks by itself; `?` rolls the knob to
 * somewhere at random; `=` locks it, so PARTY, RESET and the looks leave it alone.
 */
function RowKeys({ panel, knobs, name }) {
    const id = panel.def.id;
    const ranges = knobs.filter((knob) => knob.kind === 'range');
    const swaying = ranges.length === 1 && panel.sway[ranges[0].key] !== undefined;
    const locked = knobs.every((knob) => panel.locks.includes(knob.key));
    return ((0, jsx_runtime_1.jsxs)("span", { className: ROW_KEYS, children: [ranges.length === 1 && knobs.length === 1 ? ((0, jsx_runtime_1.jsx)("button", { type: "button", "aria-pressed": swaying, "aria-label": `Sway ${name} by itself`, title: swaying ? 'STOP SWAYING' : 'SWAY: THE VALUE DRIFTS BETWEEN TWO MARKS BY ITSELF', onClick: () => (0, store_1.setBackdropSway)(id, ranges[0].key, swaying ? null : (0, knobs_1.firstSway)(ranges[0], panel.values[ranges[0].key])), className: swaying ? BackdropControls_1.MINI_ON : BackdropControls_1.MINI, "data-backdrop-sway": ranges[0].key, ...(0, explain_1.explain)(swaying ? `Stops ${name} swaying: it stays where it is now.` : `Sways ${name}: its value drifts back and forth between two marks by itself.`, 'Keeps the background moving without you touching it. Saved with your settings.'), children: "~" })) : null, (0, jsx_runtime_1.jsx)("button", { type: "button", "aria-label": `Roll ${name} at random`, title: "ROLL: THIS ONE SOMEWHERE AT RANDOM", onClick: () => {
                    let next = panel.values;
                    for (const knob of knobs)
                        next = (0, knobs_1.withValue)(panel.def, next, knob.key, (0, knobs_1.rolledValue)(knob, Math.random));
                    (0, store_1.setBackdropValues)(id, next);
                }, className: BackdropControls_1.MINI, "data-backdrop-roll": knobs[0].key, ...(0, explain_1.explain)(`Rolls ${name} to somewhere at random.`, 'For finding a look you would not have picked yourself. The other knobs stay put.'), children: "?" }), (0, jsx_runtime_1.jsx)("button", { type: "button", "aria-pressed": locked, "aria-label": `Lock ${name}`, title: locked ? 'UNLOCK' : 'LOCK: PARTY, RESET AND THE LOOKS LEAVE THIS ONE ALONE', onClick: () => knobs.forEach((knob) => (0, store_1.setBackdropLock)(id, knob.key, !locked)), className: locked ? BackdropControls_1.MINI_ON : BackdropControls_1.MINI, "data-backdrop-lock": knobs[0].key, ...(0, explain_1.explain)(locked ? `Unlocks ${name}: PARTY, RESET and the looks may change it again.` : `Locks ${name}: PARTY, RESET, MORPH and the looks leave it alone.`, 'Keeps one setting you like while you try others.'), children: "=" })] }));
}
/**
 * In the keys' column of a knob the theme sets while `[ THEME ]` is on: the word THEME where the keys were, because the keys
 * would change nothing the reader sees.
 */
function SetByTheme() {
    return ((0, jsx_runtime_1.jsx)("span", { className: ROW_KEYS, "data-backdrop-set-by-theme": "", children: "THEME" }));
}
/** A slider on one line: its name, the slider, its value, its keys. The arrow keys work on it when it has focus. */
function RangeRow({ knob, panel }) {
    const marks = panel.sway[knob.key];
    const byTheme = knob.key in panel.themed;
    const value = (byTheme ? panel.themed[knob.key] : panel.live[knob.key]);
    const shown = (0, knobs_1.shownValue)(knob, value);
    // A knob the theme nudges: the reader's own value, and where the theme has it drawn.
    const drawn = panel.drawn[knob.key];
    const nudged = !byTheme && typeof drawn === 'number' && drawn !== value ? (0, knobs_1.shownValue)(knob, drawn) : null;
    return ((0, jsx_runtime_1.jsxs)("div", { className: "flex flex-col", title: byTheme ? SET_BY_THEME : nudged === null ? knob.tip : `${knob.tip}. THE THEME NUDGES IT TO ${nudged}`, children: [(0, jsx_runtime_1.jsxs)("div", { className: LINE, children: [(0, jsx_runtime_1.jsx)("span", { className: NAME, children: knob.label }), (0, jsx_runtime_1.jsx)("input", { type: "range", min: knob.min, max: knob.max, step: knob.step, value: value, 
                        // While it sways, the slider shows where the value has got to and the strip under it sets the two marks.
                        disabled: byTheme || (marks !== undefined && !panel.still), "aria-label": knob.label, "aria-valuetext": shown, onChange: (event) => change(panel, knob.key, Number(event.target.value)), className: "h-5 min-w-0 flex-1 cursor-pointer accent-bubble", "data-backdrop-knob": knob.key }), (0, jsx_runtime_1.jsx)("span", { className: VALUE, "data-backdrop-value": knob.key, children: nudged === null ? shown : `${shown}→${nudged}` }), byTheme ? (0, jsx_runtime_1.jsx)(SetByTheme, {}) : (0, jsx_runtime_1.jsx)(RowKeys, { panel: panel, knobs: [knob], name: knob.label })] }), marks === undefined || byTheme ? null : ((0, jsx_runtime_1.jsxs)("div", { className: LINE, children: [(0, jsx_runtime_1.jsx)("span", { className: NAME, children: "SWAYS" }), (0, jsx_runtime_1.jsx)("span", { className: "min-w-0 flex-1", children: (0, jsx_runtime_1.jsx)(BackdropControls_1.BandStrip, { id: `sway-${knob.key}`, low: knob, high: knob, values: marks, gap: 0, names: [`${knob.label} sways from`, `${knob.label} sways to`], onChange: (low, high) => (0, store_1.setBackdropSway)(panel.def.id, knob.key, [low, high]) }) }), (0, jsx_runtime_1.jsxs)("span", { className: VALUE, children: [(0, knobs_1.shownValue)(knob, marks[0]), "\u2013", (0, knobs_1.shownValue)(knob, marks[1])] }), (0, jsx_runtime_1.jsx)("span", { className: ROW_KEYS })] }))] }));
}
/** A switch: a key that stays filled while it is on, as every switch on the site does. Its lock is a right-hand twin. */
function SwitchKey({ knob, panel }) {
    const on = panel.values[knob.key] === true;
    return ((0, jsx_runtime_1.jsxs)("button", { type: "button", "aria-pressed": on, title: knob.tip, onClick: () => change(panel, knob.key, !on), className: on ? controls_1.PLATE_PRESSED : controls_1.PLATE, "data-backdrop-knob": knob.key, ...(0, explain_1.explain)(`Switches ${knob.label} ${on ? 'off' : 'on'} for this background (pressed in means on).`, knob.tip), children: ["[ ", knob.label, " ]"] }));
}
/** One of a few: the chosen one filled. */
function ChoiceRow({ knob, panel }) {
    // Set by the theme (COLOURS, while THEME is on): the reader's own choice is kept and waits; the keys rest.
    const byTheme = knob.key in panel.themed;
    const { beside, rows } = (0, sheet_1.choiceLayout)(knob);
    const keys = byTheme ? (0, jsx_runtime_1.jsx)(SetByTheme, {}) : (0, jsx_runtime_1.jsx)(RowKeys, { panel: panel, knobs: [knob], name: knob.label });
    const line = (row) => ((0, jsx_runtime_1.jsx)("span", { className: "flex min-w-0 flex-1 items-center gap-1", children: row.map((index) => {
            const option = knob.options[index];
            const chosen = !byTheme && panel.values[knob.key] === option.value;
            return ((0, jsx_runtime_1.jsxs)("button", { type: "button", "aria-pressed": chosen, title: byTheme ? SET_BY_THEME : option.tip, disabled: byTheme, onClick: () => change(panel, knob.key, option.value), className: chosen ? controls_1.PLATE_PRESSED : controls_1.PLATE, "data-backdrop-knob": `${knob.key}-${option.value}`, ...(0, explain_1.explain)(`Sets ${knob.label} to ${option.label} for this background.`, byTheme ? SET_BY_THEME : option.tip), children: ["[ ", option.label, " ]"] }, option.value));
        }) }, row[0]));
    // Beside its name when its keys fit there on one line, as a slider sits; otherwise its name's line, then its keys under it in
    // even lines (`choiceLayout`).
    const row = beside ? ((0, jsx_runtime_1.jsxs)("div", { className: LINE, role: "group", "aria-label": knob.label, title: byTheme ? SET_BY_THEME : knob.tip, children: [(0, jsx_runtime_1.jsx)("span", { className: NAME, children: knob.label }), line(rows[0]), keys] })) : ((0, jsx_runtime_1.jsxs)("div", { className: "flex flex-col gap-1", role: "group", "aria-label": knob.label, title: byTheme ? SET_BY_THEME : knob.tip, children: [(0, jsx_runtime_1.jsxs)("span", { className: LINE, children: [(0, jsx_runtime_1.jsx)("span", { className: "min-w-0 flex-1 truncate", children: knob.label }), keys] }), rows.map(line)] }));
    return knob.note === undefined ? (row) : ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [row, (0, jsx_runtime_1.jsx)("p", { className: "text-label leading-tight text-ink", "data-backdrop-note": knob.key, children: knob.note })] }));
}
const THEME_TIP = "THE BACKGROUND MATCHED TO THE SITE'S THEME: ITS COLOURS, LIGHT AND MOOD, FOLLOWING THE THEME WHEN IT CHANGES. OFF: YOUR OWN SETTINGS";
/**
 * `[ THEME ]` (Luke, 2026-11-16): at the top of every background's window, on as it comes. While it is on the background wears the
 * site theme (`../lib/backdrops/theme.ts`). On a computer it sits on the window's title line beside `[ 50% ]` (R1201-10), or atop
 * the first column where the title has no room (`numbersOnTitle`); on a phone it heads the sheet. The theme's name is beside it in
 * the heavier weight and nothing more. Which knobs it sets each say so in their own row (THEME where their keys were), and a value
 * it nudges reads `35%→50%`, its hover tip saying what the arrow is.
 */
function ThemeRow({ def, values, theme }) {
    const on = values[theme_1.THEME_KEY] === true;
    const shown = (0, themes_1.themeById)(theme);
    const name = shown.family === undefined ? shown.label : `${shown.family.label} ${shown.label}`;
    return ((0, jsx_runtime_1.jsxs)("span", { className: "flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-label text-ink", "data-backdrop-theme": on ? 'on' : 'off', children: [(0, jsx_runtime_1.jsxs)("button", { type: "button", "aria-pressed": on, title: THEME_TIP, onPointerDown: (event) => event.stopPropagation(), onDoubleClick: (event) => event.stopPropagation(), onClick: () => (0, theme_pref_1.setApplyThemeToBackdrops)(!on), className: on ? controls_1.PLATE_PRESSED : controls_1.PLATE, "data-backdrop-knob": theme_1.THEME_KEY, ...(0, explain_1.explain)(on ? 'Turns THEME off for every background: they go back to their own settings.' : "Turns THEME on for every background: they take the site theme's colours, light and mood, and follow the theme when it changes.", 'The same switch as APPLY THEME TO BACKDROPS in PREFERENCES. While THEME is on, the knobs it sets are greyed; RESET, PARTY and the looks leave it as it is.'), children: ["[ THEME: ", on ? 'ON' : 'OFF', " ]"] }), (0, jsx_runtime_1.jsx)("span", { children: on ? (0, jsx_runtime_1.jsx)("span", { className: "text-key font-strong", children: name }) : 'YOUR OWN SETTINGS' })] }));
}
const rangeOf = (def, key) => {
    const knob = def.knobs.find((each) => each.key === key);
    return knob !== undefined && knob.kind === 'range' ? knob : null;
};
/** Two knobs shown as one control: a strip with two handles, or a square with a puck. */
function WidgetRow({ widget, panel }) {
    const id = panel.def.id;
    // Redrawn when a pad starts or stops bouncing; the live values redraw it while it bounces.
    (0, react_1.useSyncExternalStore)(runtime_1.subscribeToBouncing, runtime_1.bouncingVersion, runtime_1.bouncingVersion);
    if (widget.kind === 'band') {
        const [low, high] = [rangeOf(panel.def, widget.low), rangeOf(panel.def, widget.high)];
        if (low === null || high === null)
            return null;
        const values = [panel.values[widget.low], panel.values[widget.high]];
        return ((0, jsx_runtime_1.jsxs)("div", { className: LINE, title: widget.tip, children: [(0, jsx_runtime_1.jsx)("span", { className: NAME, children: widget.label }), (0, jsx_runtime_1.jsx)("span", { className: "min-w-0 flex-1", children: (0, jsx_runtime_1.jsx)(BackdropControls_1.BandStrip, { id: widget.id, low: low, high: high, values: values, gap: widget.gap, names: [low.label, high.label], onChange: (a, b) => {
                            // Whichever end moved goes through the same door as a slider would, so the other end gives way the same way.
                            if (a !== values[0])
                                change(panel, widget.low, a);
                            else if (b !== values[1])
                                change(panel, widget.high, b);
                        } }) }), (0, jsx_runtime_1.jsxs)("span", { className: VALUE, "data-backdrop-value": widget.id, children: [(0, knobs_1.shownValue)(low, values[0]), "\u2013", (0, knobs_1.shownValue)(high, values[1])] }), (0, jsx_runtime_1.jsx)(RowKeys, { panel: panel, knobs: [low, high], name: widget.label })] }));
    }
    const [x, y] = [rangeOf(panel.def, widget.x), rangeOf(panel.def, widget.y)];
    if (x === null || y === null)
        return null;
    const bouncing = (0, runtime_1.padIsBouncing)(id, widget.id);
    const puck = (0, runtime_1.padPuck)(id, widget.id);
    return (
    // The pad's block: its name over its keys in the names' column, the pad in the sliders', its two values beside it.
    (0, jsx_runtime_1.jsxs)("div", { className: "flex items-start gap-1.5 py-1 text-label text-ink", title: widget.tip, children: [(0, jsx_runtime_1.jsxs)("span", { className: "flex w-24 shrink-0 flex-col items-start gap-1", children: [(0, jsx_runtime_1.jsx)("span", { children: widget.label }), (0, jsx_runtime_1.jsx)(RowKeys, { panel: panel, knobs: [x, y], name: widget.label })] }), (0, jsx_runtime_1.jsx)(BackdropControls_1.XYPad, { id: widget.id, label: widget.label, x: x, y: y, puck: puck, onCatch: bouncing ? () => (0, runtime_1.stopBounce)(id, widget.id) : undefined, onChange: (a, b) => (0, store_1.setBackdropValues)(id, (0, knobs_1.withValue)(panel.def, (0, knobs_1.withValue)(panel.def, (0, store_1.backdropValues)(id), widget.x, a), widget.y, b)), onFling: (flung) => (0, runtime_1.startBounce)(id, widget.id, flung), compact: true }), (0, jsx_runtime_1.jsxs)("div", { className: "flex min-w-0 flex-1 flex-col items-start gap-1", children: [(0, jsx_runtime_1.jsxs)("span", { "data-backdrop-value": widget.x, children: [x.label, " ", (0, jsx_runtime_1.jsx)("span", { className: "text-key font-strong", children: (0, knobs_1.shownValue)(x, panel.live[widget.x]) })] }), (0, jsx_runtime_1.jsxs)("span", { "data-backdrop-value": widget.y, children: [y.label, " ", (0, jsx_runtime_1.jsx)("span", { className: "text-key font-strong", children: (0, knobs_1.shownValue)(y, panel.live[widget.y]) })] }), panel.still ? null : ((0, jsx_runtime_1.jsx)("button", { type: "button", "aria-pressed": bouncing, title: bouncing ? 'CATCH IT: THE TWO KNOBS STOP WHERE THE PUCK IS' : 'LET THE PUCK GO: IT BOUNCES ROUND THE PAD AND THE TWO KNOBS GO WITH IT. FLICK IT TO SEND IT FASTER', onClick: () => (bouncing ? (0, runtime_1.stopBounce)(id, widget.id) : (0, runtime_1.startBounce)(id, widget.id, { ...puck, vx: 0, vy: 0 })), className: bouncing ? controls_1.PLATE_PRESSED : controls_1.PLATE, "data-backdrop-bounce": widget.id, ...(0, explain_1.explain)(bouncing ? 'Catches the puck: it and its two knobs stop where they are.' : 'Lets the puck go: it bounces round the pad by itself, moving its two knobs with it.', 'Flick the puck to send it faster. It is caught when the window shuts.'), children: "[ BOUNCE ]" }))] })] }));
}
/** A tab's knobs in their listed order: switches that follow one another share a line; two knobs with a control of their own are drawn as it, once. */
function KnobList({ tab, panel }) {
    const rows = [];
    const inWidget = new Map();
    for (const widget of panel.def.widgets)
        for (const key of widget.kind === 'pad' ? [widget.x, widget.y] : [widget.low, widget.high])
            inWidget.set(key, widget);
    const drawn = new Set();
    let switches = [];
    const flush = () => {
        if (switches.length === 0)
            return;
        const group = switches;
        switches = [];
        rows.push((0, jsx_runtime_1.jsx)("div", { className: "flex flex-wrap items-center gap-1", role: "group", children: group.map((knob) => ((0, jsx_runtime_1.jsx)(SwitchKey, { knob: knob, panel: panel }, knob.key))) }, `switches-${group[0].key}`));
    };
    // A two-knob control is listed in its own tab: at the place of its first knob there, or at the tab's end.
    for (const knob of panel.def.knobs) {
        const widget = inWidget.get(knob.key);
        if (widget !== undefined) {
            if (widget.tab !== tab || drawn.has(widget.id) || knob.tab !== tab)
                continue;
            flush();
            drawn.add(widget.id);
            rows.push((0, jsx_runtime_1.jsx)(WidgetRow, { widget: widget, panel: panel }, widget.id));
            continue;
        }
        if (knob.tab !== tab)
            continue;
        if (knob.kind === 'switch') {
            switches.push(knob);
            continue;
        }
        flush();
        if (knob.kind === 'range')
            rows.push((0, jsx_runtime_1.jsx)(RangeRow, { knob: knob, panel: panel }, knob.key));
        else
            rows.push((0, jsx_runtime_1.jsx)(ChoiceRow, { knob: knob, panel: panel }, knob.key));
    }
    flush();
    // A control whose knobs are all listed under other tabs still shows in its own.
    for (const widget of panel.def.widgets)
        if (widget.tab === tab && !drawn.has(widget.id))
            rows.push((0, jsx_runtime_1.jsx)(WidgetRow, { widget: widget, panel: panel }, widget.id));
    return (0, jsx_runtime_1.jsx)(jsx_runtime_1.Fragment, { children: rows });
}
/**
 * What the background says about itself as it runs: each number with its last half-minute beside it, or the numbers alone
 * (`numbers`: STARFIELDPLUS's five on the title line, R1201-10). On the title line they keep to one line; over a phone's sheet
 * they wrap at the right.
 */
const TITLE_READINGS = 24;
function Meters({ inTitle, numbers }) {
    const all = (0, react_1.useSyncExternalStore)(runtime_1.subscribeToMeters, runtime_1.backdropMeters, runtime_1.serverMeters);
    // A quiet reading is for the page's own use (CYCLICAL OMEGA's readout), not a meter of the window's.
    const meters = all.filter((meter) => meter.quiet !== true);
    if (meters.length === 0)
        return null;
    return ((0, jsx_runtime_1.jsx)("span", { className: `flex items-end gap-x-4 text-label text-ink${inTitle ? '' : ' ml-auto w-full flex-wrap justify-end gap-y-1'}`, "data-backdrop-meters": "", children: meters.map((meter) => ((0, jsx_runtime_1.jsxs)("span", { className: "flex items-end gap-1.5", title: `${meter.label}, AS IT IS NOW`, children: [(0, jsx_runtime_1.jsx)("span", { children: meter.label }), numbers ? null : (0, jsx_runtime_1.jsx)(BackdropControls_1.Sparkline, { readings: inTitle ? meter.history.slice(-TITLE_READINGS) : meter.history, most: meter.most }), (0, jsx_runtime_1.jsx)("span", { className: "text-key font-strong", children: Math.round(meter.value) })] }, meter.id))) }));
}
/**
 * The head (R1201-10, Luke, 2026-12-01: "Numbers on title line"): `[ THEME ]` and the theme's name, then what the background
 * says about itself as it runs, or, when another background is on (TILE, which has no settings), the key that puts this one on.
 * On a computer it is drawn on the window's title line, beside `[ 50% ]`, so the sheet starts right under the title and every
 * window fits a guest's 1366 x 768 whole; on a phone, over the sheet. A background with `numbersOnTitle` shows its meters as
 * numbers only and has `[ THEME ]` atop its first column instead (`THEME_SECTION`).
 */
function BackdropHead({ id, inTitle }) {
    const def = (0, registry_1.backdropDef)(id);
    const values = (0, react_1.useSyncExternalStore)(store_1.subscribeToBackdropScenes, () => (0, store_1.backdropValues)(id), () => def?.defaults ?? null);
    const { id: backdrop } = (0, react_1.useSyncExternalStore)(backdrop_slot_1.subscribeToBackdrop, backdrop_slot_1.backdropState, backdrop_slot_1.backdropState);
    const theme = (0, react_1.useSyncExternalStore)(theme_1.subscribeToTheme, theme_1.currentThemeId, theme_1.currentThemeId);
    if (def === null || values === null)
        return null;
    const numbers = def.numbersOnTitle === true;
    return ((0, jsx_runtime_1.jsxs)("span", { className: inTitle ? 'flex items-center gap-x-4' : 'flex flex-wrap items-center gap-x-4 gap-y-1 pb-2', "data-backdrop-head": inTitle ? 'title' : 'sheet', children: [numbers ? null : (0, jsx_runtime_1.jsx)(ThemeRow, { def: def, values: values, theme: theme }), backdrop === id ? ((0, jsx_runtime_1.jsx)(Meters, { inTitle: inTitle, numbers: numbers && inTitle })) : ((0, jsx_runtime_1.jsxs)("span", { className: `flex items-center gap-2 text-label text-ink${inTitle ? '' : ' ml-auto w-full flex-wrap justify-end'}`, children: [(0, jsx_runtime_1.jsxs)("span", { children: ["THE BACKGROUND IS ON ", backdrop_slot_1.BACKDROPS.find((each) => each.id === backdrop)?.label ?? 'SOMETHING ELSE', "."] }), (0, jsx_runtime_1.jsxs)("button", { type: "button", onPointerDown: (event) => event.stopPropagation(), onDoubleClick: (event) => event.stopPropagation(), onClick: () => (0, backdrop_slot_1.setBackdrop)(backdrop_slot_1.BACKDROPS.find((each) => each.id === id)?.id ?? backdrop_slot_1.DEFAULT_BACKDROP), className: controls_1.PLATE, ...(0, explain_1.explain)(`Puts the ${def.label} on as the site's background.`, 'Another background is on now, so these knobs change nothing you can see until this one is showing.'), children: ["[ SHOW THE ", def.label, " ]"] })] }))] }));
}
/** MORPH: a slider from the settings as they were when it was first moved to the look named beside it. */
function Morph({ panel }) {
    const { def } = panel;
    const [target, setTarget] = (0, react_1.useState)(def.looks[def.looks.length - 1]?.id ?? '');
    /** Where the morph started, and what it last set: when the settings are no longer that, somebody changed a knob and the morph starts again. */
    const [held, setHeld] = (0, react_1.useState)(null);
    const run = held !== null && held.last === panel.values ? held : null;
    const look = def.looks.find((each) => each.id === target) ?? def.looks[0];
    if (look === undefined)
        return null;
    const t = run?.t ?? 0;
    return ((0, jsx_runtime_1.jsxs)("div", { className: LINE, title: "MORPH: EVERY KNOB SLIDES FROM WHERE IT IS TO THE LOOK NAMED HERE", children: [(0, jsx_runtime_1.jsx)("span", { className: NAME, children: "MORPH TO" }), (0, jsx_runtime_1.jsxs)("button", { type: "button", title: "WHICH LOOK TO MORPH TO: PRESS FOR THE NEXT", onClick: () => {
                    setHeld(null);
                    setTarget(def.looks[(def.looks.findIndex((each) => each.id === look.id) + 1) % def.looks.length].id);
                }, className: controls_1.PLATE, "data-backdrop-morph-target": look.id, ...(0, explain_1.explain)('Picks which ready-made look the MORPH slider slides towards; each press moves to the next look.', 'Then drag the slider beside it: every unlocked knob slides from where it is to that look.'), children: ["[ ", look.label, " ]"] }), (0, jsx_runtime_1.jsx)("input", { type: "range", min: 0, max: 100, step: 1, value: Math.round(t * 100), "aria-label": `Morph to ${look.label}`, "aria-valuetext": `${Math.round(t * 100)}%`, onChange: (event) => {
                    const from = run?.from ?? panel.values;
                    const part = Number(event.target.value) / 100;
                    // `[ THEME ]` stays as the reader has it through a morph, as through a look.
                    const next = (0, knobs_1.keepingLocks)(def, (0, knobs_1.morphValues)(def, from, look.values, part), panel.values, [...panel.locks, theme_1.THEME_KEY, touch_1.TOUCH_KEY]);
                    // The same settings again (a morph between two equal looks) changes nothing, and `last` must still match what is stored.
                    if ((0, knobs_1.sameValues)(def, next, panel.values))
                        setHeld({ from, last: panel.values, t: part });
                    else {
                        setHeld({ from, last: next, t: part });
                        (0, store_1.setBackdropValues)(def.id, next);
                    }
                }, className: "h-5 min-w-0 flex-1 cursor-pointer accent-bubble", "data-backdrop-morph": "" })] }));
}
/** The GHOST POINTER: ten seconds of the pointer, recorded and looped, so the background is still played with when the hand is elsewhere. */
function Ghost() {
    const ghost = (0, react_1.useSyncExternalStore)(runtime_1.subscribeToGhost, runtime_1.ghostState, runtime_1.serverGhostState);
    return ((0, jsx_runtime_1.jsxs)("div", { className: LINE, children: [(0, jsx_runtime_1.jsx)("span", { className: NAME, children: "GHOST" }), (0, jsx_runtime_1.jsxs)("button", { type: "button", "aria-pressed": ghost !== 'off', title: ghost === 'off' ? `GHOST POINTER: RECORDS YOUR POINTER FOR ${runtime_1.GHOST_SECONDS} SECONDS, THEN LOOPS IT WHILE YOUR OWN IS STILL` : 'STOP THE GHOST POINTER', onClick: ghost === 'off' ? runtime_1.startGhost : runtime_1.stopGhost, className: ghost === 'off' ? controls_1.PLATE : controls_1.PLATE_PRESSED, "data-backdrop-ghost": ghost, ...(0, explain_1.explain)(ghost === 'off' ? `Records your pointer for ${runtime_1.GHOST_SECONDS} seconds, then plays that movement back in a loop while your own pointer is still.` : 'Stops the ghost pointer.', 'So the background keeps being played with while your hand is elsewhere.'), children: ["[ ", ghost === 'off' ? 'RECORD POINTER' : ghost === 'recording' ? 'RECORDING' : 'STOP GHOST', " ]"] }), ghost === 'recording' ? (0, jsx_runtime_1.jsxs)("span", { children: ["MOVE YOUR POINTER FOR ", runtime_1.GHOST_SECONDS, " SECONDS"] }) : ghost === 'looping' ? (0, jsx_runtime_1.jsx)("span", { children: "YOUR GHOST IS LOOPING" }) : null] }));
}
/**
 * What the window holds, for one background. Exported so a check can draw it without the window's frame round it. `head`: the
 * head over the sheet, as on a phone; on a computer the window draws it on its title line instead.
 */
function BackdropKnobs({ id, head = true }) {
    const def = (0, registry_1.backdropDef)(id);
    // Subscribed to the stored settings and to the live ones: the first for the keys, the second so swaying sliders move.
    const values = (0, react_1.useSyncExternalStore)(store_1.subscribeToBackdropScenes, () => (0, store_1.backdropValues)(id), () => def?.defaults ?? null);
    const extras = (0, react_1.useSyncExternalStore)(store_1.subscribeToBackdropScenes, () => (0, store_1.backdropExtras)(id), () => store_1.NO_EXTRAS);
    const live = (0, react_1.useSyncExternalStore)(runtime_1.subscribeToLiveValues, () => (0, runtime_1.liveValues)(id), () => def?.defaults ?? null);
    const failed = (0, react_1.useSyncExternalStore)(store_1.subscribeToBackdropSaveFailed, store_1.backdropSaveFailed, store_1.serverBackdropSaveFailed);
    const active = (0, react_1.useSyncExternalStore)(runtime_1.subscribeToActiveActions, runtime_1.activeActions, runtime_1.activeActions);
    const still = (0, react_1.useSyncExternalStore)(subscribeToReducedMotion, reducedMotion, () => false);
    const theme = (0, react_1.useSyncExternalStore)(theme_1.subscribeToTheme, theme_1.currentThemeId, theme_1.currentThemeId);
    (0, react_1.useEffect)(() => (0, runtime_1.watchLiveValues)(id), [id]);
    // A bounce doesn't outlive the window that shows it: shut the window (or change background) and every puck is caught, its
    // knobs left where it was.
    (0, react_1.useEffect)(() => () => (0, registry_1.backdropDef)(id)?.widgets.forEach((widget) => (widget.kind === 'pad' ? (0, runtime_1.stopBounce)(id, widget.id) : undefined)), [id]);
    if (def === null || live === null || values === null)
        return null;
    const themeOn = values[theme_1.THEME_KEY] === true;
    const panel = { def, values, live, locks: extras.locks, sway: extras.sway, still, themed: themeOn ? (0, theme_1.themeSet)(theme, id) : {}, drawn: themeOn ? (0, theme_1.themedValues)(def, live, theme) : live, saved: extras.saved ?? [] };
    // (OMEGA lays its own sheet out: working out the generic one for its sections is thousands of ways to share them for nothing.)
    const columns = id === OMEGA_ID ? [] : (0, sheet_1.sheetLayout)(def).columns;
    // PARTY, the looks, MORPH and RESET leave `[ THEME ]` as the reader has it, as if it were locked (RESET: `resetValues`).
    // So is STARFIELD's PRESS A STAR (`TOUCH_KEY`): what a press does is the reader's own, not part of a look.
    const kept = [...panel.locks, theme_1.THEME_KEY, touch_1.TOUCH_KEY];
    const looks = (0, jsx_runtime_1.jsx)(Looks, { panel: panel, still: still, kept: kept });
    return ((0, jsx_runtime_1.jsxs)("div", { className: "flex flex-col", "data-backdrop-window": id, children: [failed ? ((0, jsx_runtime_1.jsx)("p", { role: "alert", className: NOTE, children: "COULD NOT SAVE TO YOUR ACCOUNT. KEPT IN THIS BROWSER." })) : null, still ? (0, jsx_runtime_1.jsx)("p", { className: `${NOTE} mb-1`, children: "YOUR COMPUTER ASKS FOR LESS MOTION, SO WHAT MOVES IS RESTING. THE KNOBS THAT DON'T MOVE ANYTHING STILL WORK." }) : null, head ? (0, jsx_runtime_1.jsx)(BackdropHead, { id: id, inTitle: false }) : null, id === OMEGA_ID ? (
            // CYCLICAL OMEGA has a sheet of its own (OMEGA SETTINGS, 2026-12-11): a top bar, three columns by where a setting works.
            (0, jsx_runtime_1.jsx)(OmegaSettings_1.default, { panel: panel, theme: theme, active: active })) : ((0, jsx_runtime_1.jsx)("div", { className: "flex min-h-0 flex-1 items-start gap-4 max-sm:flex-col max-sm:items-stretch", "data-backdrop-sheet": columns.length, children: columns.map((column) => ((0, jsx_runtime_1.jsx)("div", { className: "flex min-w-0 flex-1 flex-col gap-2", "data-backdrop-column": "", children: column.map((part) => part.id === sheet_1.THEME_SECTION ? (
                    // `[ THEME ]` atop the first column, where the title line has no room for it (`numbersOnTitle`, R1201-10).
                    (0, jsx_runtime_1.jsx)("section", { className: "flex", "aria-label": part.label, "data-backdrop-section": part.id, children: (0, jsx_runtime_1.jsx)(ThemeRow, { def: def, values: values, theme: theme }) }, part.id)) : part.id === sheet_1.LOOKS_SECTION ? ((0, jsx_runtime_1.jsx)(Section, { id: part.id, label: part.label, children: looks }, part.id)) : ((0, jsx_runtime_1.jsxs)(Section, { id: part.id, label: part.label, children: [(0, jsx_runtime_1.jsx)(KnobList, { tab: part.id, panel: panel }), def.actions.some((action) => action.tab === part.id) ? ((0, jsx_runtime_1.jsx)("p", { className: "flex flex-wrap items-center gap-1", children: def.actions
                                    .filter((action) => action.tab === part.id)
                                    .map((action) => ((0, jsx_runtime_1.jsxs)("button", { type: "button", "aria-pressed": active.includes(`${id}:${action.id}`), title: action.tip, onClick: () => (0, runtime_1.fireBackdropAction)(id, action.id), className: active.includes(`${id}:${action.id}`) ? controls_1.PLATE_PRESSED : controls_1.PLATE, "data-backdrop-knob": action.id, ...(0, explain_1.explain)(`Sets off ${action.label} in the background, there and then.`, action.tip), children: ["[ ", action.label, " ]"] }, action.id))) })) : null] }, part.id))) }, column[0].id))) }))] }));
}
/** A section of the sheet: its title line, as every section inside a window on the site has (no box), then its knobs. */
function Section({ id, label, children }) {
    return ((0, jsx_runtime_1.jsxs)("section", { className: "flex flex-col", "aria-label": label, "data-backdrop-section": id, children: [(0, jsx_runtime_1.jsx)("div", { className: controls_1.TITLE_BAR_INACTIVE, children: (0, jsx_runtime_1.jsx)("span", { children: label }) }), (0, jsx_runtime_1.jsx)("div", { className: "flex flex-col gap-px pt-1", children: children })] }));
}
/** The LOOKS section's insides: starting again, a surprise, the ready-made looks, a morph between them, and the ghost. */
function Looks({ panel, still, kept }) {
    const { def } = panel;
    const id = def.id;
    const put = (next) => (0, store_1.setBackdropValues)(id, (0, knobs_1.keepingLocks)(def, next, panel.values, kept));
    const isLook = (look) => (0, knobs_1.sameValues)(def, { ...panel.values, [theme_1.THEME_KEY]: look[theme_1.THEME_KEY], [touch_1.TOUCH_KEY]: look[touch_1.TOUCH_KEY] }, look);
    // RESET, PARTY, then each look, on even lines (`evenRows`): the n-th key of `looksKeys`.
    const key = (index) => {
        if (index === 0) {
            return (
            // RESET never flips THEME: with it on, back to the theme's own tuned look; with it off, the background's plain defaults.
            (0, jsx_runtime_1.jsx)("button", { type: "button", title: panel.values[theme_1.THEME_KEY] === true ? `BACK TO THE ${def.label} AS IT COMES, IN THE THEME'S LOOK` : `BACK TO THE ${def.label}'S OWN SETTINGS, AS IT COMES WITHOUT A THEME`, onClick: () => (0, store_1.setBackdropValues)(id, (0, theme_switch_1.resetValues)(def, panel.values, panel.locks)), className: controls_1.PLATE, "data-backdrop-look": "reset", ...(0, explain_1.explain)(panel.values[theme_1.THEME_KEY] === true ? `Puts every unlocked knob back to the ${def.label} as it comes, in the theme's look.` : `Puts every unlocked knob back to the ${def.label}'s own settings, as it comes.`, 'For starting again after trying things. THEME and locked knobs stay as they are.'), children: "[ RESET ]" }, "reset"));
        }
        if (index === 1) {
            return ((0, jsx_runtime_1.jsx)("button", { type: "button", title: "EVERY KNOB SOMEWHERE AT RANDOM", onClick: () => (0, store_1.setBackdropValues)(id, (0, knobs_1.partyValues)(def, Math.random, panel.values, kept)), className: controls_1.PLATE, ...(0, explain_1.explain)('Throws every unlocked knob somewhere at random at once.', 'A quick way to a new look; lock the knobs you want kept first.'), "data-backdrop-look": "party", children: "[ PARTY ]" }, "party"));
        }
        const look = def.looks[index - 2];
        return ((0, jsx_runtime_1.jsxs)("button", { type: "button", "aria-pressed": isLook(look.values), title: look.tip, onClick: () => put(look.values), className: isLook(look.values) ? controls_1.PLATE_PRESSED : controls_1.PLATE, "data-backdrop-look": look.id, ...(0, explain_1.explain)(`Sets every unlocked knob to the ready-made ${look.label} look.`, look.tip), children: ["[ ", look.label, " ]"] }, look.id));
    };
    return ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)("div", { className: "flex flex-col gap-1", role: "group", "aria-label": "Looks", children: (0, sheet_1.evenRows)((0, sheet_1.looksKeys)(def), sheet_1.COLUMN_W).map((row) => ((0, jsx_runtime_1.jsx)("span", { className: "flex items-center gap-1", children: row.map(key) }, row[0]))) }), still ? null : (0, jsx_runtime_1.jsx)(Morph, { panel: panel }, id), still ? null : (0, jsx_runtime_1.jsx)(Ghost, {})] }));
}
/** Which background's settings the window shows: the one that is on, or (on TILE, which has none) the one it comes with. */
function shownScene(backdrop) {
    return (0, registry_1.backdropDef)(backdrop) === null ? backdrop_slot_1.DEFAULT_BACKDROP : backdrop;
}
/**
 * A background's settings window (SPEC-aquarium-settings.md, then SPEC-backgrounds.md): every knob of whichever background is
 * on, all on one sheet in labelled sections (`../lib/backdrops/sheet.ts`; they were tabs until 2026-11-17). A window beside the page, with no scrim, because the background it changes is the
 * thing to look at while changing it; its `[ 50% ]` key makes the window itself half see-through for the same reason. Drawn once
 * in `layout.tsx`, and it is what tells the settings who is signed in (as the MODULOS window does for the bar), so it does that
 * whether or not it is open.
 */
function BackdropSettingsWindow() {
    const { open, seeThrough } = (0, react_1.useSyncExternalStore)(store_1.subscribeToBackdropWindow, store_1.backdropWindowState, store_1.backdropWindowState);
    const { id: backdrop } = (0, react_1.useSyncExternalStore)(backdrop_slot_1.subscribeToBackdrop, backdrop_slot_1.backdropState, backdrop_slot_1.backdropState);
    const { user, status } = (0, AuthProvider_1.useAuth)();
    const person = status === 'signed-in' && user !== null ? user.id : null;
    // On a computer the head goes on the title line, beside [ 50% ] (R1201-10); on a phone it stays over the sheet.
    const wide = (0, react_1.useSyncExternalStore)(subscribeToWide, wideScreen, () => true);
    (0, react_1.useEffect)(() => {
        if (status !== 'loading')
            void (0, store_1.setBackdropAccount)(person);
    }, [person, status]);
    if (!open)
        return null;
    const scene = shownScene(backdrop);
    const def = (0, registry_1.backdropDef)(scene);
    return ((0, jsx_runtime_1.jsx)(DockWindow_1.default, { id: "aquarium", 
        // Each background's window has its own size and place (2026-11-17): it opens as big as its sheet, every knob in sight,
        // and a box saved at the old 400 x 700 doesn't stick.
        // (OMEGA's new sheet is a different size: a box saved for the old one doesn't stick.)
        layoutId: scene === OMEGA_ID ? 'backdrop-cyclical-2' : `backdrop-${scene}`, title: def?.label ?? 'BACKGROUND', onClose: store_1.closeBackdropWindow, status: "", dock: "top", tall: true, defaultSize: def === null ? { w: 400, h: 700 } : scene === OMEGA_ID ? settings_sheet_1.OMEGA_SIZE : (0, sheet_1.sheetLayout)(def).size, minSize: { w: 300, h: 240 }, seeThrough: seeThrough, titleKeys: (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [wide ? (0, jsx_runtime_1.jsx)(BackdropHead, { id: scene, inTitle: true }, scene) : null, (0, jsx_runtime_1.jsx)("button", { type: "button", onPointerDown: (event) => event.stopPropagation(), onDoubleClick: (event) => event.stopPropagation(), onClick: store_1.toggleBackdropSeeThrough, "aria-pressed": seeThrough, "aria-label": "Make this window half see-through", title: seeThrough ? 'SOLID AGAIN' : 'HALF SEE-THROUGH, SO THE BACKGROUND SHOWS THROUGH THE WINDOW', className: "cursor-pointer key px-1 py-0.75 text-label font-bold leading-none max-sm:min-h-tap max-sm:min-w-tap max-sm:text-sm", "data-backdrop-see-through": seeThrough ? 'on' : 'off', ...(0, explain_1.explain)(seeThrough ? 'Makes this window solid again.' : 'Makes this window half see-through, so the background shows through it.', 'To watch the background change while you turn its knobs.'), children: "[ 50% ]" })] }), children: (0, jsx_runtime_1.jsx)(BackdropKnobs, { id: scene, head: !wide }, scene) }));
}
/**
 * The key on the background itself: in the top-left corner of the bare desk, it opens (and shuts) the settings window, and is
 * named for the background that is on. Where it shows is the stylesheet's business (`.aquarium-key`, globals.css): only on a
 * background that has settings, and only where there is background to be on.
 */
function BackdropKey() {
    const { open } = (0, react_1.useSyncExternalStore)(store_1.subscribeToBackdropWindow, store_1.backdropWindowState, store_1.backdropWindowState);
    // The server can't know which background a browser chose: it names the one every browser starts on, and the stylesheet hides
    // the key before the first paint wherever it doesn't belong.
    const backdrop = (0, react_1.useSyncExternalStore)(backdrop_slot_1.subscribeToBackdrop, () => (0, backdrop_slot_1.backdropState)().id, () => backdrop_slot_1.DEFAULT_BACKDROP);
    const label = (0, registry_1.backdropDef)(backdrop)?.label ?? (0, registry_1.backdropDef)(backdrop_slot_1.DEFAULT_BACKDROP)?.label ?? 'BACKGROUND';
    return ((0, jsx_runtime_1.jsxs)("button", { type: "button", onClick: store_1.toggleBackdropWindow, "aria-pressed": open, title: `CHANGE THE ${label}: EVERY KNOB IT HAS`, className: `aquarium-key ${open ? controls_1.PLATE_ON_BLACK_PRESSED : controls_1.PLATE_ON_BLACK}`, "data-backdrop-key": "", ...(0, explain_1.explain)(`Opens or shuts the settings window for the ${label}, the background behind the site: every knob it has.`, 'Signed in, your settings are saved to your account and follow you to other computers.'), children: ["[ ", label, " ]"] }));
}
