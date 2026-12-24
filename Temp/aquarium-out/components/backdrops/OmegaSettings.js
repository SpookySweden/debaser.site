'use client';
"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = OmegaSettings;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const knobs_1 = require("../../lib/backdrops/knobs");
const settings_sheet_1 = require("../../lib/backdrops/cyclical/settings-sheet");
const runtime_1 = require("../../lib/backdrops/runtime");
const store_1 = require("../../lib/backdrops/store");
const theme_1 = require("../../lib/backdrops/theme");
const seen_in_1 = require("../../lib/backdrops/seeing/seen-in");
const switch_1 = require("../../lib/backdrops/seeing/switch");
const theme_pref_1 = require("../../lib/backdrops/theme-pref");
const themes_1 = require("../../lib/ui/themes");
const controls_1 = require("../../lib/ui/controls");
const explain_1 = require("../../lib/ui/explain");
const BackdropControls_1 = require("./BackdropControls");
const omega_keys_1 = require("./omega-keys");
const OmegaSaved_1 = __importDefault(require("./OmegaSaved"));
const SET_BY_THEME = 'SET BY THE THEME WHILE [ THEME ] IS ON. SWITCH IT OFF TO SET THIS YOURSELF';
const LINE = 'flex min-h-4.5 items-center gap-1.5 text-label leading-4 text-ink';
const NAME = 'w-32 shrink-0 truncate';
const VALUE = 'w-16 shrink-0 text-right text-key font-strong';
const change = (panel, key, value) => (0, store_1.setBackdropValues)(panel.def.id, (0, knobs_1.withValue)(panel.def, panel.values, key, value));
const knobOf = (def, key) => def.knobs.find((each) => each.key === key);
const slug = (text) => text.toLowerCase().replace(/[^a-z]+/g, '-');
/** One setting's line: it makes itself the watched row when pointed at or focused. */
function Line({ watched, watch, className = '', children }) {
    return ((0, jsx_runtime_1.jsx)("div", { className: className, onMouseEnter: () => watch(watched), onFocus: () => watch(watched), "data-omega-row": watched.knobs[0]?.key ?? slug(watched.label), children: children }));
}
/** A setting's name, with a mark after it when the foot's keys have locked it or set it swaying. */
function Name({ label, locked, swaying }) {
    return ((0, jsx_runtime_1.jsxs)("span", { className: NAME, title: locked ? 'LOCKED: PARTY, RESET AND THE LOOKS LEAVE IT ALONE' : swaying ? 'SWAYING BETWEEN TWO MARKS BY ITSELF' : undefined, children: [label, swaying ? (0, jsx_runtime_1.jsx)("span", { className: "font-strong", children: " ~" }) : null, locked ? (0, jsx_runtime_1.jsx)("span", { className: "font-strong", children: " =" }) : null] }));
}
function RangeRow({ row, knob, panel, watch }) {
    const marks = panel.sway[knob.key];
    const byTheme = knob.key in panel.themed;
    const value = (byTheme ? panel.themed[knob.key] : panel.live[knob.key]);
    const shown = row.ends !== undefined && value <= knob.min ? row.ends[0] : row.ends !== undefined && value >= knob.max ? row.ends[1] : (0, knobs_1.shownValue)(knob, value);
    const drawn = panel.drawn[knob.key];
    const nudged = !byTheme && typeof drawn === 'number' && drawn !== value ? (0, knobs_1.shownValue)(knob, drawn) : null;
    const watched = { label: row.label, help: row.help, knobs: [knob] };
    return ((0, jsx_runtime_1.jsxs)(Line, { watched: watched, watch: watch, className: "flex flex-col", children: [(0, jsx_runtime_1.jsxs)("div", { className: LINE, title: byTheme ? SET_BY_THEME : nudged === null ? knob.tip : `${knob.tip}. THE THEME NUDGES IT TO ${nudged}`, children: [(0, jsx_runtime_1.jsx)(Name, { label: row.label, locked: panel.locks.includes(knob.key), swaying: marks !== undefined }), (0, jsx_runtime_1.jsx)("input", { type: "range", min: knob.min, max: knob.max, step: knob.step, value: value, disabled: byTheme || (marks !== undefined && !panel.still), "aria-label": row.label, "aria-valuetext": shown, onChange: (event) => change(panel, knob.key, Number(event.target.value)), className: "h-4 min-w-0 flex-1 cursor-pointer accent-bubble", "data-backdrop-knob": knob.key }), (0, jsx_runtime_1.jsx)("span", { className: VALUE, "data-backdrop-value": knob.key, children: nudged === null ? shown : `${shown}→${nudged}` })] }), marks === undefined || byTheme ? null : ((0, jsx_runtime_1.jsxs)("div", { className: LINE, children: [(0, jsx_runtime_1.jsx)("span", { className: NAME, children: "SWAYS" }), (0, jsx_runtime_1.jsx)("span", { className: "min-w-0 flex-1", children: (0, jsx_runtime_1.jsx)(BackdropControls_1.BandStrip, { id: `sway-${knob.key}`, low: knob, high: knob, values: marks, gap: 0, names: [`${row.label} sways from`, `${row.label} sways to`], onChange: (low, high) => (0, store_1.setBackdropSway)(panel.def.id, knob.key, [low, high]) }) }), (0, jsx_runtime_1.jsxs)("span", { className: VALUE, children: [(0, knobs_1.shownValue)(knob, marks[0]), "\u2013", (0, knobs_1.shownValue)(knob, marks[1])] })] }))] }));
}
function ChoiceRow({ row, knob, panel, watch }) {
    const byTheme = knob.key in panel.themed;
    const watched = { label: row.label, help: row.help, knobs: [knob] };
    return ((0, jsx_runtime_1.jsxs)(Line, { watched: watched, watch: watch, className: `${LINE} ${row.stack === true ? 'flex-col items-stretch gap-0' : 'items-start'}`, children: [(0, jsx_runtime_1.jsx)("span", { className: "flex min-h-4.5 items-center", children: (0, jsx_runtime_1.jsx)(Name, { label: row.label, locked: panel.locks.includes(knob.key), swaying: false }) }), (0, jsx_runtime_1.jsx)("span", { className: "flex min-w-0 flex-1 flex-wrap items-center gap-x-1", role: "group", "aria-label": row.label, title: byTheme ? SET_BY_THEME : knob.tip, children: knob.options.map((option) => {
                    const chosen = !byTheme && panel.values[knob.key] === option.value;
                    const label = row.names?.[option.value] ?? option.label;
                    return ((0, jsx_runtime_1.jsxs)("button", { type: "button", "aria-pressed": chosen, title: byTheme ? SET_BY_THEME : option.tip, disabled: byTheme, onClick: () => change(panel, knob.key, option.value), className: chosen ? omega_keys_1.KEY_ON : omega_keys_1.KEY, "data-backdrop-knob": `${knob.key}-${option.value}`, ...(0, explain_1.explain)(`Sets ${row.label} to ${label} for CYCLICAL OMEGA.`, byTheme ? SET_BY_THEME : option.tip), children: ["[ ", label, " ]"] }, option.value));
                }) })] }));
}
/** SEEN IN (FOUR WAYS OF SEEING): the reader's own choice, beside OMEGA's settings and not one of them, so nothing here locks, sways or resets it. */
function WaysRow({ row, panel, watch }) {
    return ((0, jsx_runtime_1.jsxs)(Line, { watched: { label: row.label, help: row.help, knobs: [] }, watch: watch, className: `${LINE} items-start`, children: [(0, jsx_runtime_1.jsx)("span", { className: "flex min-h-4.5 items-center", children: (0, jsx_runtime_1.jsx)(Name, { label: row.label, locked: false, swaying: false }) }), (0, jsx_runtime_1.jsx)("span", { className: "flex min-w-0 flex-1 flex-wrap items-center gap-x-1", role: "group", "aria-label": row.label, children: switch_1.WAYS.map((way) => {
                    const chosen = panel.values.layer === way.id;
                    const as = { ...panel.values, layer: way.id };
                    return ((0, jsx_runtime_1.jsxs)("button", { type: "button", "aria-pressed": chosen, title: (0, switch_1.wayTip)(as), onClick: () => (0, seen_in_1.seeIn)(way.id), className: `${chosen ? omega_keys_1.KEY_ON : omega_keys_1.KEY} text-title! leading-5!`, "data-omega-way": way.id, ...(0, explain_1.explain)(`Changes how you look at OMEGA, never what is there: ${(0, switch_1.seenIn)(as)}.`, (0, switch_1.wayTip)(as)), children: ["[ ", way.label, " ]"] }, way.id));
                }) })] }));
}
/** A run of switches on one line: MOONS, MAN-MADE; REVERSE, STEER. */
function SwitchRun({ rows, panel, watch }) {
    return ((0, jsx_runtime_1.jsx)("div", { className: "flex flex-wrap items-center gap-x-1", role: "group", children: rows.map((row) => {
            const knob = knobOf(panel.def, row.key);
            if (knob === undefined || knob.kind !== 'switch')
                return null;
            const on = panel.values[knob.key] === true;
            return ((0, jsx_runtime_1.jsx)(Line, { watched: { label: row.label, help: row.help, knobs: [knob] }, watch: watch, className: "flex items-center", children: (0, jsx_runtime_1.jsxs)("button", { type: "button", "aria-pressed": on, title: knob.tip, onClick: () => change(panel, knob.key, !on), className: on ? omega_keys_1.KEY_ON : omega_keys_1.KEY, "data-backdrop-knob": knob.key, ...(0, explain_1.explain)(`Switches ${row.label} ${on ? 'off' : 'on'} for CYCLICAL OMEGA (pressed in means on).`, row.help), children: ["[ ", row.label, " ]", panel.locks.includes(knob.key) ? (0, jsx_runtime_1.jsx)("span", { className: "font-strong", children: " =" }) : null] }) }, row.key));
        }) }));
}
/** A run of keys that do something once: FLY TO's eight, the press's four. */
function ActionRun({ row, panel, watch, active }) {
    const id = panel.def.id;
    return ((0, jsx_runtime_1.jsx)("div", { className: "flex flex-wrap items-center gap-x-1", role: "group", children: row.items.map((item) => {
            const action = panel.def.actions.find((each) => each.id === item.id);
            if (action === undefined)
                return null;
            const on = active.includes(`${id}:${item.id}`);
            return ((0, jsx_runtime_1.jsx)(Line, { watched: { label: item.label, help: item.help, knobs: [] }, watch: watch, className: "flex items-center", children: (0, jsx_runtime_1.jsxs)("button", { type: "button", "aria-pressed": on, title: action.tip, onClick: () => (0, runtime_1.fireBackdropAction)(id, item.id), className: on ? omega_keys_1.KEY_ON : omega_keys_1.KEY, "data-backdrop-knob": item.id, ...(0, explain_1.explain)(`Sets off ${item.label} in CYCLICAL OMEGA, there and then.`, item.help), children: ["[ ", item.label, " ]"] }) }, item.id));
        }) }));
}
/** Switches that follow one another share a line, as they did before. */
function Rows({ rows, panel, watch, active }) {
    const out = [];
    let run = [];
    const flush = () => {
        if (run.length > 0)
            out.push((0, jsx_runtime_1.jsx)(SwitchRun, { rows: run, panel: panel, watch: watch }, `run-${run[0].key}`));
        run = [];
    };
    for (const [index, row] of rows.entries()) {
        if (row.type === 'ways') {
            flush();
            out.push((0, jsx_runtime_1.jsx)(WaysRow, { row: row, panel: panel, watch: watch }, "ways"));
            continue;
        }
        if (row.type === 'actions') {
            flush();
            out.push((0, jsx_runtime_1.jsx)(ActionRun, { row: row, panel: panel, watch: watch, active: active }, `actions-${index}`));
            continue;
        }
        if (row.when !== undefined && !row.when(panel.values))
            continue;
        if (row.type === 'switch') {
            run.push(row);
            continue;
        }
        flush();
        const knob = knobOf(panel.def, row.key);
        if (knob === undefined)
            continue;
        if (row.type === 'range' && knob.kind === 'range')
            out.push((0, jsx_runtime_1.jsx)(RangeRow, { row: row, knob: knob, panel: panel, watch: watch }, `${row.key}-${row.label}`));
        else if (row.type === 'choice' && knob.kind === 'choice')
            out.push((0, jsx_runtime_1.jsx)(ChoiceRow, { row: row, knob: knob, panel: panel, watch: watch }, row.key));
    }
    flush();
    return (0, jsx_runtime_1.jsx)(jsx_runtime_1.Fragment, { children: out });
}
/** A group's small heading, ruled underneath: PICTURE, SOUND, ITS LIFE. */
function GroupHead({ label }) {
    return (0, jsx_runtime_1.jsx)("div", { className: "border-b border-ink text-label leading-4 text-ink", children: label });
}
/** The sheet's own marks of a setting being at its look's values. */
/** The three small keys the foot carries for the row that was pointed at last. */
function FootKeys({ panel, watched }) {
    const id = panel.def.id;
    const knobs = watched?.knobs ?? [];
    const range = knobs.length === 1 && knobs[0].kind === 'range' ? knobs[0] : null;
    const swaying = range !== null && panel.sway[range.key] !== undefined;
    const locked = knobs.length > 0 && knobs.every((knob) => panel.locks.includes(knob.key));
    const name = watched?.label ?? 'this setting';
    return ((0, jsx_runtime_1.jsxs)("span", { className: "flex shrink-0 items-center gap-1 text-label", "data-omega-foot-keys": "", children: [(0, jsx_runtime_1.jsx)("button", { type: "button", "aria-pressed": swaying, disabled: range === null, title: range === null ? 'SWAY: A SLIDER CAN DRIFT BETWEEN TWO MARKS BY ITSELF' : swaying ? 'STOP SWAYING' : 'SWAY: THE VALUE DRIFTS BETWEEN TWO MARKS BY ITSELF', onClick: () => range !== null && (0, store_1.setBackdropSway)(id, range.key, swaying ? null : (0, knobs_1.firstSway)(range, panel.values[range.key])), className: swaying ? omega_keys_1.KEY_ON : omega_keys_1.KEY, "data-backdrop-sway": range?.key ?? '', ...(0, explain_1.explain)(range === null ? 'Sways a slider: its value drifts back and forth between two marks by itself. Point at a slider first.' : swaying ? `Stops ${name} swaying: it stays where it is now.` : `Sways ${name}: its value drifts back and forth between two marks by itself.`, settings_sheet_1.BAR_HELP.hint), children: "[ SWAY ]" }), (0, jsx_runtime_1.jsx)("button", { type: "button", disabled: knobs.length === 0, title: "RANDOM: THIS ONE SOMEWHERE AT RANDOM", onClick: () => {
                    let next = panel.values;
                    for (const knob of knobs)
                        next = (0, knobs_1.withValue)(panel.def, next, knob.key, (0, knobs_1.rolledValue)(knob, Math.random));
                    (0, store_1.setBackdropValues)(id, next);
                }, className: omega_keys_1.KEY, "data-backdrop-roll": knobs[0]?.key ?? '', ...(0, explain_1.explain)(`Rolls ${name} to somewhere at random.`, 'For finding a look you would not have picked yourself. The other settings stay put.'), children: "[ RANDOM ]" }), (0, jsx_runtime_1.jsx)("button", { type: "button", "aria-pressed": locked, disabled: knobs.length === 0, title: locked ? 'UNLOCK' : 'LOCK: PARTY, RESET AND THE LOOKS LEAVE THIS ONE ALONE', onClick: () => knobs.forEach((knob) => (0, store_1.setBackdropLock)(id, knob.key, !locked)), className: locked ? omega_keys_1.KEY_ON : omega_keys_1.KEY, "data-backdrop-lock": knobs[0]?.key ?? '', ...(0, explain_1.explain)(locked ? `Unlocks ${name}: PARTY, RESET and the looks may change it again.` : `Locks ${name}: PARTY, RESET, MORPH and the looks leave it alone.`, 'Keeps one setting you like while you try others.'), children: "[ LOCK ]" })] }));
}
/** MORPH: a slider from the settings as they were when it was first moved to the default (the one look there is). */
function Morph({ panel, watch }) {
    const { def } = panel;
    const [held, setHeld] = (0, react_1.useState)(null);
    const run = held !== null && held.last === panel.values ? held : null;
    const t = run?.t ?? 0;
    const watched = { label: 'MORPH TO', help: settings_sheet_1.BAR_HELP.morph, knobs: [] };
    return ((0, jsx_runtime_1.jsxs)(Line, { watched: watched, watch: watch, className: "flex items-center gap-1", children: [(0, jsx_runtime_1.jsx)("span", { className: "text-label text-ink", "data-backdrop-morph-target": "default", ...(0, explain_1.explain)('The MORPH slider slides towards the default.', 'Drag the slider beside it: every unlocked setting slides from where it is to the default.'), children: "TO DEFAULT" }), (0, jsx_runtime_1.jsx)("input", { type: "range", min: 0, max: 100, step: 1, value: Math.round(t * 100), "aria-label": "Morph to the default", "aria-valuetext": `${Math.round(t * 100)}%`, onChange: (event) => {
                    const from = run?.from ?? panel.values;
                    const part = Number(event.target.value) / 100;
                    // `[ THEME ]` stays as the reader has it through a morph: a switch would flip half way and flash the colours.
                    const next = (0, knobs_1.keepingLocks)(def, (0, knobs_1.morphValues)(def, from, def.defaults, part), panel.values, [...panel.locks, theme_1.THEME_KEY]);
                    if ((0, knobs_1.sameValues)(def, next, panel.values))
                        setHeld({ from, last: panel.values, t: part });
                    else {
                        setHeld({ from, last: next, t: part });
                        (0, store_1.setBackdropValues)(def.id, next);
                    }
                }, className: "h-4 w-16 cursor-pointer accent-bubble", "data-backdrop-morph": "" })] }));
}
/** The GHOST POINTER: ten seconds of the pointer, recorded and looped, so the sky is still played with when the hand is elsewhere. */
function Ghost({ watch }) {
    const ghost = (0, react_1.useSyncExternalStore)(runtime_1.subscribeToGhost, runtime_1.ghostState, runtime_1.serverGhostState);
    const watched = { label: 'GHOST', help: settings_sheet_1.BAR_HELP.ghost, knobs: [] };
    return ((0, jsx_runtime_1.jsx)(Line, { watched: watched, watch: watch, className: "flex items-center", children: (0, jsx_runtime_1.jsxs)("button", { type: "button", "aria-pressed": ghost !== 'off', title: ghost === 'off' ? `GHOST POINTER: RECORDS YOUR POINTER FOR ${runtime_1.GHOST_SECONDS} SECONDS, THEN LOOPS IT WHILE YOUR OWN IS STILL` : 'STOP THE GHOST POINTER', onClick: ghost === 'off' ? runtime_1.startGhost : runtime_1.stopGhost, className: ghost === 'off' ? omega_keys_1.KEY : omega_keys_1.KEY_ON, "data-backdrop-ghost": ghost, ...(0, explain_1.explain)(ghost === 'off' ? `Records your pointer for ${runtime_1.GHOST_SECONDS} seconds, then plays that movement back in a loop while your own pointer is still.` : 'Stops the ghost pointer.', 'So the sky keeps being played with while your hand is elsewhere.'), children: ["[ ", ghost === 'off' ? 'GHOST' : ghost === 'recording' ? 'RECORDING' : 'STOP GHOST', " ]"] }) }));
}
/** One group of the top bar: a small label over its keys. */
function BarGroup({ label, children, className = '' }) {
    return ((0, jsx_runtime_1.jsxs)("div", { className: `flex flex-col gap-0.5 ${className}`, role: "group", "aria-label": label, children: [(0, jsx_runtime_1.jsx)("span", { className: "text-label text-ink", children: label }), (0, jsx_runtime_1.jsx)("span", { className: "flex flex-wrap items-center gap-x-1", children: children })] }));
}
/**
 * The top bar. (ONE LOOK, 2026-12-12: there is one default, so no look keys; DEFAULT, below, is it.)
 * MATCH THE SITE'S THEME: the `[ THEME ]` toggle, unchanged in what it does. YOUR SETTINGS: DEFAULT (what RESET was), SAVE and the
 * list of saved settings (OmegaSaved.tsx). SURPRISE ME: PARTY. TAKE CONTROL: SANDBOX and PHOTO.
 */
function Bar({ panel, theme, watch, active }) {
    const { def } = panel;
    const id = def.id;
    const themeOn = panel.values[theme_1.THEME_KEY] === true;
    const shown = (0, themes_1.themeById)(theme);
    const themeName = shown.family === undefined ? shown.label : `${shown.family.label} ${shown.label}`;
    const bar = (label, help) => ({ label, help, knobs: [] });
    const sandbox = def.actions.find((action) => action.id === 'sandbox');
    const photo = def.actions.find((action) => action.id === 'photo');
    return ((0, jsx_runtime_1.jsxs)("div", { className: "flex flex-wrap items-start gap-x-4 gap-y-1 border-b border-ink pb-2", "data-omega-bar": "", children: [(0, jsx_runtime_1.jsx)(BarGroup, { label: "MATCH THE SITE\u2019S THEME", children: (0, jsx_runtime_1.jsxs)("span", { className: "flex items-center gap-1.5", "data-backdrop-theme": themeOn ? 'on' : 'off', onMouseEnter: () => watch(bar('THEME', settings_sheet_1.BAR_HELP.theme)), onFocus: () => watch(bar('THEME', settings_sheet_1.BAR_HELP.theme)), children: [(0, jsx_runtime_1.jsxs)("button", { type: "button", "aria-pressed": themeOn, title: "THE DARK BEHIND OMEGA TAKES THE SITE'S THEME, FOLLOWING IT WHEN IT CHANGES. OMEGA'S OWN COLOURS STAY TRUE. OFF: PLAIN BLACK", onClick: () => (0, theme_pref_1.setApplyThemeToBackdrops)(!themeOn), className: themeOn ? omega_keys_1.KEY_ON : omega_keys_1.KEY, "data-backdrop-knob": theme_1.THEME_KEY, ...(0, explain_1.explain)(themeOn ? 'Turns THEME off for every background: they go back to their own settings.' : "Turns THEME on for every background: they follow the site's theme. OMEGA takes its dark ground and keeps its own colours.", 'The same switch as APPLY THEME TO BACKDROPS in PREFERENCES. DEFAULT, PARTY and the saved settings leave it as it is.'), children: ["[ THEME: ", themeOn ? 'ON' : 'OFF', " ]"] }), themeOn ? (0, jsx_runtime_1.jsx)("span", { className: "max-w-28 truncate text-key font-strong", title: themeName, children: themeName }) : null] }) }), (0, jsx_runtime_1.jsx)(BarGroup, { label: "YOUR SETTINGS", children: (0, jsx_runtime_1.jsx)(OmegaSaved_1.default, { panel: panel, watch: watch }) }), (0, jsx_runtime_1.jsxs)(BarGroup, { label: "SURPRISE ME", children: [(0, jsx_runtime_1.jsx)("span", { onMouseEnter: () => watch(bar('PARTY', settings_sheet_1.BAR_HELP.party)), onFocus: () => watch(bar('PARTY', settings_sheet_1.BAR_HELP.party)), children: (0, jsx_runtime_1.jsx)("button", { type: "button", title: "EVERY SETTING SOMEWHERE AT RANDOM", onClick: () => (0, store_1.setBackdropValues)(id, (0, knobs_1.partyValues)(def, Math.random, panel.values, [...panel.locks, theme_1.THEME_KEY])), className: omega_keys_1.KEY, "data-backdrop-look": "party", ...(0, explain_1.explain)('Throws every unlocked setting somewhere at random at once.', 'A quick way to a new look; lock the settings you want kept first.'), children: "[ PARTY ]" }) }), panel.still ? null : (0, jsx_runtime_1.jsx)(Morph, { panel: panel, watch: watch }, id)] }), (0, jsx_runtime_1.jsxs)(BarGroup, { label: "TAKE CONTROL", className: "ml-auto", children: [[
                        { action: sandbox, label: 'SANDBOX', help: settings_sheet_1.BAR_HELP.sandbox },
                        { action: photo, label: 'PHOTO', help: settings_sheet_1.BAR_HELP.photo },
                    ].map(({ action, label, help }) => action === undefined ? null : ((0, jsx_runtime_1.jsx)("span", { onMouseEnter: () => watch(bar(label, help)), onFocus: () => watch(bar(label, help)), children: (0, jsx_runtime_1.jsxs)("button", { type: "button", "aria-pressed": active.includes(`${id}:${action.id}`), title: action.tip, onClick: () => (0, runtime_1.fireBackdropAction)(id, action.id), className: active.includes(`${id}:${action.id}`) ? omega_keys_1.KEY_ON : omega_keys_1.KEY, "data-backdrop-knob": action.id, ...(0, explain_1.explain)(`Sets off ${label} in CYCLICAL OMEGA, there and then.`, action.tip), children: ["[ ", label, " ]"] }) }, action.id))), panel.still ? null : (0, jsx_runtime_1.jsx)(Ghost, { watch: watch })] })] }));
}
/** What the window holds for CYCLICAL OMEGA. `BackdropKnobs` hands over everything it has read. */
function OmegaSettings({ panel, theme, active }) {
    const [watched, setWatched] = (0, react_1.useState)(null);
    const watch = (next) => setWatched((held) => (held !== null && held.label === next.label && held.help === next.help ? held : next));
    return ((0, jsx_runtime_1.jsxs)("div", { className: "flex flex-col gap-2", "data-omega-settings": "", children: [(0, jsx_runtime_1.jsx)(Bar, { panel: panel, theme: theme, watch: watch, active: active }), (0, jsx_runtime_1.jsx)("div", { className: "flex min-h-0 flex-1 items-start gap-4 max-sm:flex-col max-sm:items-stretch", "data-backdrop-sheet": settings_sheet_1.OMEGA_COLUMNS.length, children: settings_sheet_1.OMEGA_COLUMNS.map((column) => ((0, jsx_runtime_1.jsx)("div", { className: "flex min-w-0 flex-1 flex-col gap-2", "data-backdrop-column": "", children: column.sections.map((section) => ((0, jsx_runtime_1.jsxs)("section", { className: "flex flex-col", "aria-label": section.title, "data-backdrop-section": slug(section.title), children: [(0, jsx_runtime_1.jsx)("div", { className: controls_1.TITLE_BAR_INACTIVE, children: (0, jsx_runtime_1.jsx)("span", { children: section.title }) }), (0, jsx_runtime_1.jsx)("div", { className: "flex flex-col gap-1 pt-1", children: section.groups.map((group) => ((0, jsx_runtime_1.jsxs)("div", { className: "flex flex-col", role: "group", "aria-label": group.label, children: [(0, jsx_runtime_1.jsx)(GroupHead, { label: group.label }), (0, jsx_runtime_1.jsx)("div", { className: "flex flex-col gap-px pt-1", children: (0, jsx_runtime_1.jsx)(Rows, { rows: group.rows, panel: panel, watch: watch, active: active }) })] }, group.label))) })] }, section.title))) }, column.sections[0].title))) }), (0, jsx_runtime_1.jsxs)("div", { className: "flex items-center gap-4 border-t border-ink pt-1.5 text-label text-ink", "data-omega-help": "", children: [(0, jsx_runtime_1.jsx)("span", { className: "min-w-0 flex-1 truncate", title: watched?.help ?? settings_sheet_1.BAR_HELP.hint, children: watched === null ? settings_sheet_1.BAR_HELP.hint : ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsxs)("span", { className: "font-strong", children: [watched.label, ":"] }), " ", watched.help] })) }), (0, jsx_runtime_1.jsx)(FootKeys, { panel: panel, watched: watched })] })] }));
}
