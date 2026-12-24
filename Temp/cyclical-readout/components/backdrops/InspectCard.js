'use client';
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = InspectCard;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const edit_model_1 = require("../../lib/backdrops/cyclical/edit-model");
const edit_slider_1 = require("../../lib/backdrops/cyclical/edit-slider");
const edit_type_1 = require("../../lib/backdrops/cyclical/edit-type");
const controls_1 = require("../../lib/ui/controls");
const explain_1 = require("../../lib/ui/explain");
const TABS = [
    { group: 'body', label: 'BODY', what: 'WHAT IT IS, WHAT IT WEIGHS AND HOW BIG IT IS' },
    { group: 'motion', label: 'MOTION', what: 'ITS ORBIT, ITS SPEED AND HOW IT TURNS' },
    { group: 'surface', label: 'SURFACE', what: 'ITS AIR, RINGS, MOONS AND WARMTH' },
];
/** The tab and the units picked, kept while the page is open. */
const memory = { tab: 'body', units: new Map() };
/** The line under the rows, which the keys of a held row point at: why it can't be set, for a reader that hears the card. */
const LINK_ID = 'inspect-link';
/** What holding a row does to the other two. */
const HOLDS = {
    mass: 'MAKE IT SMALLER AND IT IS PACKED TIGHTER',
    radius: 'A HEAVIER BODY STAYS THE SAME SIZE AND GETS DENSER',
    density: 'A HEAVIER BODY SWELLS AND STAYS AS DENSE',
};
/** The mark on a row, or a tab, that is not as the universe made it. */
function Mark({ on }) {
    return ((0, jsx_runtime_1.jsxs)("span", { className: "inspect-mark text-accent-ink", "data-inspect-mark": on ? '' : undefined, children: [(0, jsx_runtime_1.jsx)("span", { "aria-hidden": "true", children: on ? '•' : '' }), on && (0, jsx_runtime_1.jsx)("span", { className: "sr-only", children: "CHANGED " })] }));
}
function RowControl({ row, reads, onEdit, drag, onDrag }) {
    if (row.kind === 'worked')
        return (0, jsx_runtime_1.jsx)("span", { className: "inspect-control text-ink-quiet", children: row.follows === undefined ? '' : 'FOLLOWS MASS' });
    if (row.kind === 'key') {
        // BODY EDITOR B9: one key that does one thing (`[ ROUND ORBIT ]`).
        const option = row.options?.[0];
        if (option === undefined)
            return (0, jsx_runtime_1.jsx)("span", { className: "inspect-control" });
        return ((0, jsx_runtime_1.jsx)("span", { className: "inspect-control", children: (0, jsx_runtime_1.jsxs)("button", { type: "button", className: controls_1.PLATE, onClick: () => onEdit(row.key, option.value), ...(0, explain_1.explain)(row.tip, 'ON ITS RAILS, THE RAIL BECOMES THAT CIRCLE; A LOOSE BODY IS SET GOING ROUND'), children: ["[ ", option.label, " ]"] }) }));
    }
    if (row.kind === 'choice' || row.kind === 'switch') {
        return ((0, jsx_runtime_1.jsx)("span", { className: "inspect-control inspect-choices", role: "group", "aria-label": row.label, children: (row.options ?? []).map((option, index) => {
                const on = index === row.value;
                return ((0, jsx_runtime_1.jsxs)("button", { type: "button", "aria-pressed": on, className: on ? controls_1.PLATE_PRESSED : controls_1.PLATE, onClick: () => onEdit(row.key, row.kind === 'switch' ? option.value === 'on' : option.value), ...(0, explain_1.explain)(`SETS ${row.label} TO ${option.label}`, row.tip), children: ["[ ", option.label, " ]"] }, option.value));
            }) }));
    }
    if (row.kind === 'count') {
        return ((0, jsx_runtime_1.jsxs)("span", { className: "inspect-control", children: [(0, jsx_runtime_1.jsx)("button", { type: "button", className: controls_1.PLATE, disabled: row.value <= row.min, onClick: () => onEdit(row.key, row.value - 1), "aria-label": "TAKE AWAY A MOON", ...(0, explain_1.explain)('TAKES AWAY THE OUTERMOST MOON', row.tip), children: "[ - MOON ]" }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: controls_1.PLATE, disabled: row.value >= row.max, onClick: () => onEdit(row.key, row.value + 1), "aria-label": "ADD A MOON", ...(0, explain_1.explain)('ADDS A MOON FURTHER OUT THAN THE REST', row.tip), children: "[ + MOON ]" })] }));
    }
    // BODY EDITOR F2: MASS, SIZE and DISTANCE slide by their logarithm and move a tenth a press (`edit-model.ts`, `Row.log`).
    const log = row.log === true;
    const locked = row.locked !== undefined;
    const slides = drag === null ? row : { ...row, min: drag.min, max: drag.max };
    // A row held, or a sun's that follows its MASS: its keys are off, and what is pointed at says why.
    return ((0, jsx_runtime_1.jsxs)("span", { className: "inspect-control", children: [(0, jsx_runtime_1.jsx)("button", { type: "button", className: controls_1.PLATE, disabled: locked || row.value <= row.min, onClick: () => onEdit(row.key, (0, edit_slider_1.nudged)(row, -1)), "aria-label": `LOWER ${row.label}`, ...(0, explain_1.explain)(row.locked ?? (log ? `LOWERS ${row.label} BY A TENTH` : `LOWERS ${row.label} BY ONE STEP`), row.tip), children: "[ - ]" }), (0, jsx_runtime_1.jsx)("input", { type: "range", min: log ? 0 : row.min, max: log ? edit_slider_1.SLIDER_PLACES : row.max, step: log ? 1 : row.step, value: (0, edit_slider_1.sliderAt)(slides), disabled: locked, "aria-describedby": locked ? LINK_ID : undefined, "aria-label": row.label, "aria-valuetext": reads, ...(0, explain_1.explain)(row.locked ?? `SETS ${row.label} BY SLIDING`, row.tip), onPointerDown: onDrag, onChange: (event) => onEdit(row.key, (0, edit_slider_1.sliderValue)(slides, Number(event.target.value))), className: "h-5 w-full min-w-0 flex-1 cursor-pointer accent-bubble disabled:cursor-default" }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: controls_1.PLATE, disabled: locked || row.value >= row.max, onClick: () => onEdit(row.key, (0, edit_slider_1.nudged)(row, 1)), "aria-label": `RAISE ${row.label}`, ...(0, explain_1.explain)(row.locked ?? (log ? `RAISES ${row.label} BY A TENTH` : `RAISES ${row.label} BY ONE STEP`), row.tip), children: "[ + ]" })] }));
}
function InspectCard({ card, onEdit, onReset, onFollow, onClose, onGrab, onDock, initialTab }) {
    const [tab, setTab] = (0, react_1.useState)(initialTab ?? memory.tab);
    // Bumped by a unit picked (the picks themselves are the page's memory).
    const [, setPicks] = (0, react_1.useState)(0);
    const [box, setBox] = (0, react_1.useState)(null);
    const [word, setWord] = (0, react_1.useState)(null);
    // The row whose number gets the keyboard back once its box shuts, and whether the box's word is already dealt with.
    const back = (0, react_1.useRef)(null);
    const done = (0, react_1.useRef)(false);
    const root = (0, react_1.useRef)(null);
    const [drag, setDrag] = (0, react_1.useState)(null);
    (0, react_1.useEffect)(() => {
        if (drag === null)
            return;
        const drop = () => setDrag(null);
        window.addEventListener('pointerup', drop);
        window.addEventListener('pointercancel', drop);
        return () => {
            window.removeEventListener('pointerup', drop);
            window.removeEventListener('pointercancel', drop);
        };
    }, [drag]);
    (0, react_1.useLayoutEffect)(() => {
        if (box !== null || back.current === null)
            return;
        root.current?.querySelector(`[data-inspect-row="${back.current}"] [data-inspect-number]`)?.focus();
        back.current = null;
    });
    // The row the keyboard was in went with the body's kind (a DENSITY raised till it fell in): on to MASS, which every body has.
    const at = (0, react_1.useRef)(null);
    (0, react_1.useLayoutEffect)(() => {
        if (at.current === null || document.activeElement !== document.body || root.current === null)
            return;
        if (root.current.querySelector(`[data-inspect-row="${at.current}"]`) === null)
            root.current.querySelector('[data-inspect-row="mass"] input')?.focus();
        at.current = null;
    });
    if (card === null)
        return null;
    const groups = TABS.filter((one) => card.rows.some((row) => row.group === one.group));
    const open = groups.some((one) => one.group === tab) ? tab : (groups[0]?.group ?? 'body');
    const rows = card.rows.filter((row) => row.group === open);
    const hole = card.rows.some((row) => row.key === 'reach');
    const dragOf = (row) => (drag !== null && drag.card === card.id && drag.key === row.key ? drag : null);
    /** A row's own change. A SIZE still dragged when the body fell in is not the hole's size: let go of till the next press. */
    const edit = (row) => (key, value) => {
        if (dragOf(row)?.hole === false && hole && key !== 'mass')
            return;
        onEdit(key, value);
    };
    const unitKey = (row) => `${row.key}:${row.unit}`;
    const unitAt = (row) => memory.units.get(unitKey(row)) ?? 0;
    const nextUnit = (row) => {
        memory.units.set(unitKey(row), (unitAt(row) + 1) % (row.units?.length ?? 1));
        setBox(null);
        setPicks((n) => n + 1);
    };
    const type = (row) => {
        const { text } = (0, edit_type_1.readRow)(row, unitAt(row));
        const start = text.replace(/,/g, '');
        done.current = false;
        setWord(null);
        setBox({ card: card.id, key: row.key, start, text: start });
    };
    /** The box's words taken: the value sent (only when it is another number), and a word when it was held or refused. */
    const commit = (row, text) => {
        const typed = (0, edit_type_1.readTyped)(text, row, unitAt(row));
        if (typed.value !== undefined && Math.abs(typed.value - row.value) > 1e-9 * Math.abs(row.value))
            onEdit(row.key, typed.value);
        setWord(typed.why === undefined ? null : { card: card.id, text: `${row.label}: ${typed.why}` });
    };
    /** Shuts the box: `keep` takes its words (left as they were: nothing to take), `refocus` gives the number the keyboard. */
    const shut = (row, keep, refocus) => {
        if (done.current || box === null)
            return;
        done.current = true;
        if (keep && box.text !== box.start)
            commit(row, box.text);
        if (refocus)
            back.current = row.key;
        setBox(null);
    };
    return ((0, jsx_runtime_1.jsxs)("section", { ref: root, onFocus: (event) => {
            at.current = event.target.closest('[data-inspect-row]')?.getAttribute('data-inspect-row') ?? null;
        }, className: "inspect-card frame max-w-full bg-paper p-1.5 text-label text-ink", "aria-label": `${card.name}: its numbers`, "data-inspect-card": card.id, children: [(0, jsx_runtime_1.jsx)("div", { className: `${controls_1.TITLE_BAR}${onGrab === undefined ? '' : ' inspect-grab'}`, "data-inspect-title": "", onPointerDown: onGrab, onDoubleClick: onDock, ...(onGrab === undefined ? {} : (0, explain_1.explain)('DRAG TO MOVE THE CARD', 'TWO PRESSES PUT IT BACK AT THE RIGHT EDGE')), children: card.name }), (0, jsx_runtime_1.jsx)("div", { className: "text-ink-quiet", role: "status", "data-inspect-line": "", children: card.line }), (0, jsx_runtime_1.jsxs)("div", { className: "flex flex-wrap gap-1", "data-inspect-keys": "", children: [onFollow !== undefined && card.gone !== true && ((0, jsx_runtime_1.jsx)("button", { type: "button", className: controls_1.PLATE, onClick: onFollow, ...(0, explain_1.explain)('THE CAMERA FOLLOWS THIS BODY', 'IT KEEPS IT IN THE MIDDLE AS IT MOVES'), children: "[ FOLLOW ]" })), card.lone !== true && ((0, jsx_runtime_1.jsx)("button", { type: "button", className: controls_1.PLATE, onClick: () => { setWord(null); onReset(); }, ...(0, explain_1.explain)('PUTS EVERY BODY BACK ON ITS RAILS', 'EVERY EDIT IN THIS SYSTEM IS UNDONE, ADDED BODIES GO'), children: "[ RESET ]" })), onClose !== undefined && ((0, jsx_runtime_1.jsx)("button", { type: "button", className: controls_1.PLATE, onClick: onClose, ...(0, explain_1.explain)('PUTS THIS CARD AWAY', 'THE BODY STAYS AS YOU LEFT IT'), children: "[ CLOSE ]" }))] }), groups.length > 1 && ((0, jsx_runtime_1.jsx)("div", { className: "mt-1 flex flex-wrap gap-1", role: "group", "aria-label": "CARD PAGES", children: groups.map((one) => ((0, jsx_runtime_1.jsxs)("button", { type: "button", "aria-pressed": one.group === open, className: one.group === open ? controls_1.PLATE_PRESSED : controls_1.PLATE, "data-inspect-tab": one.group, onClick: () => {
                        memory.tab = one.group;
                        setTab(one.group);
                        setBox(null);
                    }, ...(0, explain_1.explain)(`SHOWS THE ${one.label} PAGE`, one.what), children: ["[ ", one.label, (0, jsx_runtime_1.jsx)("span", { "aria-hidden": "true", className: card.rows.some((row) => row.group === one.group && row.changed) ? '' : 'invisible', children: ' •' }), card.rows.some((row) => row.group === one.group && row.changed) && (0, jsx_runtime_1.jsx)("span", { className: "sr-only", children: " CHANGED" }), " ]"] }, one.group))) })), (0, jsx_runtime_1.jsx)("ul", { className: "mt-1", children: rows.map((row) => {
                    const { text, unit } = (0, edit_type_1.readRow)(row, unitAt(row));
                    const numbered = row.kind === 'range' || row.kind === 'count' || row.kind === 'worked' || row.kind === 'key';
                    const typing = box !== null && box.card === card.id && box.key === row.key;
                    return ((0, jsx_runtime_1.jsxs)("li", { className: `inspect-row rule-pixel py-0.5${row.locked !== undefined ? ' text-ink-quiet' : ''}`, "data-inspect-row": row.key, "data-inspect-kind": row.kind, children: [(0, jsx_runtime_1.jsxs)("span", { className: "inspect-name", title: row.tip, children: [(0, jsx_runtime_1.jsx)(Mark, { on: row.changed === true }), (0, jsx_runtime_1.jsx)("span", { children: row.label })] }), (0, jsx_runtime_1.jsx)(RowControl, { row: row, reads: `${text} ${unit?.word ?? row.unit}`.trim(), onEdit: edit(row), drag: dragOf(row), onDrag: () => setDrag({ card: card.id, key: row.key, min: row.min, max: row.max, hole }) }), numbered && ((0, jsx_runtime_1.jsx)("span", { className: "inspect-number", children: typing ? ((0, jsx_runtime_1.jsx)("input", { type: "text", autoFocus: true, "data-inspect-box": "", "data-keeps-escape": "", value: box.text, "aria-label": `TYPE ${row.label}`, ...(0, explain_1.explain)(`TYPE ${row.label}: A NUMBER, A SUM (*2, /3, +1) OR A UNIT`, 'ENTER SETS IT, ESC LEAVES IT AS IT WAS'), onFocus: (event) => event.currentTarget.select(), onChange: (event) => setBox({ ...box, text: event.target.value }), onKeyDown: (event) => {
                                        if (event.key === 'Enter') {
                                            event.preventDefault();
                                            shut(row, true, true);
                                        }
                                        else if (event.key === 'Escape') {
                                            event.preventDefault();
                                            event.stopPropagation();
                                            shut(row, false, true);
                                        }
                                    }, onBlur: (event) => {
                                        // ESC is taken by the card's mount, which marks the box before taking the keyboard from it.
                                        const cancelled = event.currentTarget.dataset.cancel !== undefined;
                                        shut(row, !cancelled, cancelled);
                                    }, className: "inspect-box bg-paper text-accent-ink outline-2 outline-offset-1 outline-focus-ring outline-dotted" })) : (row.kind === 'range' && row.locked === undefined) || row.kind === 'count' ? ((0, jsx_runtime_1.jsx)("button", { type: "button", className: "key hit inspect-value cursor-text", "data-inspect-number": "", "aria-label": `${row.label} ${text} ${unit?.word ?? row.unit}, type a number`, onClick: () => type(row), ...(0, explain_1.explain)(`TYPES A NUMBER INTO ${row.label}`, 'A NUMBER, A SUM (*2, /3, +1) OR A UNIT (300 EARTHS)'), children: text })) : ((0, jsx_runtime_1.jsx)("span", { className: "text-ink-quiet", "data-inspect-number": "", children: text })) })), numbered && ((0, jsx_runtime_1.jsx)("span", { className: "inspect-unit", children: unit !== null && (row.units?.length ?? 0) > 1 ? ((0, jsx_runtime_1.jsx)("button", { type: "button", className: "key hit inspect-value cursor-pointer", "data-inspect-unit": "", "aria-label": `${unit.word}, change the unit of ${row.label}`, onClick: () => nextUnit(row), ...(0, explain_1.explain)(`SHOWS ${row.label} IN ANOTHER UNIT`, unit.what, 'THE NUMBER CHANGES, THE BODY DOES NOT'), children: unit.word })) : ((0, jsx_runtime_1.jsx)("span", { className: "text-ink-quiet", children: unit?.word ?? row.unit })) })), row.held !== undefined && ((0, jsx_runtime_1.jsx)("span", { className: "inspect-hold", children: (0, jsx_runtime_1.jsxs)("button", { type: "button", "aria-pressed": row.held, className: row.held ? controls_1.PLATE_PRESSED : controls_1.PLATE, "data-inspect-hold": "", "aria-label": `HOLD ${row.label}`, "aria-describedby": row.locked === undefined ? undefined : LINK_ID, onClick: () => onEdit('hold', row.key), ...(0, explain_1.explain)(row.held ? `${row.label} IS HELD: IT STAYS AS IT IS` : `HOLDS ${row.label} AS IT IS`, HOLDS[row.key] ?? row.tip), children: ["[ ", row.held ? 'HELD' : 'HOLD', " ]"] }) })), (0, jsx_runtime_1.jsxs)("span", { className: "inspect-made", children: [row.follows === 'mass' && row.kind !== 'worked' && row.asMade !== true && (0, jsx_runtime_1.jsx)("span", { className: "text-ink-quiet", "data-inspect-follows": "", children: "FOLLOWS MASS" }), row.asMade === true && ((0, jsx_runtime_1.jsx)("button", { type: "button", className: controls_1.PLATE, "data-inspect-as-made": "", "aria-label": `${row.label} AS MADE`, onClick: (event) => {
                                            event.currentTarget.closest('[data-inspect-row]')?.querySelector('input[type="range"], [aria-pressed="true"], button[data-inspect-number]')?.focus();
                                            setWord(null);
                                            onEdit(row.key, edit_model_1.AS_MADE);
                                        }, ...(0, explain_1.explain)(`PUTS ${row.label} BACK AS THE UNIVERSE MADE IT`, row.key === 'speed' || row.key === 'heading' || row.key === 'climb' ? 'ITS WHOLE ORBIT GOES BACK AS MADE' : row.tip), children: "[ AS MADE ]" }))] })] }, row.key));
                }) }), open === 'body' && card.link !== undefined && ((0, jsx_runtime_1.jsx)("div", { className: "px-1", id: LINK_ID, "data-inspect-link": "", children: card.link })), card.gone !== true && ((0, jsx_runtime_1.jsx)("div", { className: "inspect-word", role: "status", "data-inspect-word": "", children: word !== null && word.card === card.id && (0, jsx_runtime_1.jsx)("span", { className: "w-fit bg-bubble-pale px-1 text-ink-bar", children: word.text }) }))] }));
}
