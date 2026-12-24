'use client';
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = CyclicalMarks;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const runtime_1 = require("../../lib/backdrops/runtime");
const marks_1 = require("../../lib/backdrops/marks");
/**
 * CYCLICAL OMEGA's crash marks (TURNS-AND-CRASHES X1; Luke, 2026-12-11: "a subtle red x in thin text or purple to represent
 * future or past collisions, hover over to see the time to and from the collision ticking actively and the bodies involved"):
 * a small thin x where a crash will happen (red) or happened (purple), over the sky. Which marks show is the sky's to say
 * (`../../lib/backdrops/cyclical/crash-log.ts`, `showOf`); this draws them and, on hover, says the time (ticking on between the
 * sky's steps) and the bodies. Type only: the site's inks, no drawn shape.
 */
function CyclicalMarks() {
    const marks = (0, react_1.useSyncExternalStore)(marks_1.subscribeToMarks, marks_1.marksNow, () => null);
    const [hover, setHover] = (0, react_1.useState)(null);
    const [tick, setTick] = (0, react_1.useState)(0);
    // The page's clock (ms) as of the last tick: read in an event or an effect, never while drawing.
    const [clock, setClock] = (0, react_1.useState)(0);
    const down = (0, react_1.useRef)(null);
    // The hover's clock runs on: five times a second while one is read.
    (0, react_1.useEffect)(() => {
        if (hover === null)
            return;
        const timer = window.setInterval(() => {
            setTick((n) => n + 1);
            setClock(performance.now());
        }, 200);
        return () => window.clearInterval(timer);
    }, [hover]);
    if (marks === null || marks.marks.length === 0)
        return null;
    const since = clock > marks.at ? (clock - marks.at) / 1000 : 0;
    const words = (m) => {
        if (m.web !== undefined)
            return (0, marks_1.webWords)(m.web, since); // X4's web: a galaxy a great hole takes, on the real clock
        if (m.fated !== undefined)
            return (0, marks_1.fatedWords)(m.fated, since); // FATED CRASHES (F2): the universe's own, on the cycle's clock
        return [(0, marks_1.crashWhen)(m, marks.rate, since), `${m.words[0]} INTO ${m.words[1]}`, `${m.fast ? 'FAST' : 'SLOW'} · ${m.outcome.toUpperCase()}${m.made > 0 ? ` · ${m.made} LUMPS` : ''}`, 'CLICK TO SEE IT'];
    };
    const joined = (0, marks_1.joinMarks)(marks.marks, marks.cell);
    return ((0, jsx_runtime_1.jsx)("div", { className: "crash-marks z-sky-label max-sm:hidden", "data-sandbox-keep": "", "data-crash-marks": "", "data-tick": tick, children: joined.map(({ head: m, count, joined: n, soon }) => ((0, jsx_runtime_1.jsxs)("span", { className: `crash-mark ${soon ? 'crash-mark-soon' : 'crash-mark-past'}`, style: { left: m.x * marks.cell, top: m.y * marks.cell, opacity: m.strength }, "data-crash-mark": soon ? 'soon' : 'past', "data-crash-count": n > 1 || count > 1 ? count : undefined, "data-explain": m.soon ? 'A CRASH ABOUT TO HAPPEN: HOVER FOR THE COUNTDOWN AND THE TWO BODIES, CLICK TO FLY IN AND WATCH IT' : 'A CRASH THAT HAPPENED: HOVER FOR HOW LONG AGO AND THE TWO BODIES, CLICK TO SEE IT AGAIN OR FLY TO THE PLACE', "data-crash-looked": m.looked ? '' : undefined, onPointerDown: (event) => {
                down.current = { x: event.clientX, y: event.clientY, t: event.timeStamp };
            }, onClick: (event) => {
                // Only a plain click (under 4 px of movement and 300 ms) belongs to the mark; a drag or a hold was meant for the body under it.
                const d = down.current;
                if (d === null || Math.hypot(event.clientX - d.x, event.clientY - d.y) > 4 || event.timeStamp - d.t > 300)
                    return;
                (0, runtime_1.fireBackdropAction)('cyclical', marks_1.GO_ACTION + m.key);
            }, onPointerEnter: () => {
                setClock(performance.now());
                setHover(m.key);
            }, onPointerLeave: () => setHover((now) => (now === m.key ? null : now)), children: ["\u00D7", count > 1 ? (0, jsx_runtime_1.jsx)("span", { className: "crash-mark-count", children: count }) : null, hover === m.key ? ((0, jsx_runtime_1.jsx)("span", { className: "crash-mark-words", "data-crash-words": "", children: [...(count > 1 ? [`${count} CRASHES HERE, THE STRONGEST FIRST:`] : []), ...words(m)].join('\n') })) : null] }, m.key))) }));
}
