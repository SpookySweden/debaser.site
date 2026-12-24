"use strict";
'use client';
Object.defineProperty(exports, "__esModule", { value: true });
exports.POPOUT_GRIPS = exports.POPOUT_MIN = void 0;
exports.offsetForBox = offsetForBox;
exports.resizeBox = resizeBox;
exports.default = PopoutWindow;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const react_dom_1 = require("react-dom");
const controls_1 = require("../lib/ui/controls");
const explain_1 = require("../lib/ui/explain");
const use_window_drag_1 = require("../lib/ui/use-window-drag");
const window_layout_1 = require("../lib/ui/window-layout");
const WindowKey_1 = require("./WindowKey");
/** Smaller than this a pop-up's title and keys no longer fit (a resize stops here). */
exports.POPOUT_MIN = { w: 280, h: 160 };
/** What a remembered or resized pop-up leaves free around it: the backdrop's padding and a margin to grab it back by. */
const POPOUT_ROOM = 32;
/** Its eight grips, as a docked window has (`DockWindow`'s GRIPS): four edges, four corners. Desktop only. */
exports.POPOUT_GRIPS = [
    { edges: { top: true }, name: 'top', className: '-top-1 left-2 right-2 h-2 cursor-ns-resize' },
    { edges: { bottom: true }, name: 'bottom', className: '-bottom-1 left-2 right-2 h-2 cursor-ns-resize' },
    { edges: { left: true }, name: 'left', className: '-left-1 top-2 bottom-2 w-2 cursor-ew-resize' },
    { edges: { right: true }, name: 'right', className: '-right-1 top-2 bottom-2 w-2 cursor-ew-resize' },
    { edges: { top: true, left: true }, name: 'top-left', className: '-top-1 -left-1 h-3 w-3 cursor-nwse-resize' },
    { edges: { bottom: true, right: true }, name: 'bottom-right', className: '-bottom-1 -right-1 h-3 w-3 cursor-nwse-resize' },
    { edges: { top: true, right: true }, name: 'top-right', className: '-top-1 -right-1 h-3 w-3 cursor-nesw-resize' },
    { edges: { bottom: true, left: true }, name: 'bottom-left', className: '-bottom-1 -left-1 h-3 w-3 cursor-nesw-resize' },
];
/**
 * The drag offset that puts a pop-up's box at `box`. It opens centred across (the backdrop's `justify-center`) and either
 * centred down (`centred`) or at a fixed top, so the offset is where the box is less where that box would open.
 * `anchor` is that opening point, worked out from where the window stood when the resize began.
 */
function offsetForBox(box, anchor, centred) {
    return { x: Math.round(box.left + box.w / 2 - anchor.x), y: Math.round(centred ? box.top + box.h / 2 - anchor.y : box.top - anchor.y) };
}
/** One resize step: the box the grip's edges make of `start` moved by `dx`/`dy`, kept above the minimum and on screen. */
function resizeBox(start, edges, dx, dy, screen) {
    const maxW = Math.max(exports.POPOUT_MIN.w, screen.w - POPOUT_ROOM);
    const maxH = Math.max(exports.POPOUT_MIN.h, screen.h - POPOUT_ROOM);
    let { left, top, w, h } = start;
    if (edges.right)
        w = Math.min(maxW, Math.max(exports.POPOUT_MIN.w, start.w + dx));
    if (edges.left) {
        w = Math.min(maxW, Math.max(exports.POPOUT_MIN.w, start.w - dx));
        left = start.left + start.w - w;
    }
    if (edges.bottom)
        h = Math.min(maxH, Math.max(exports.POPOUT_MIN.h, start.h + dy));
    if (edges.top) {
        h = Math.min(maxH, Math.max(exports.POPOUT_MIN.h, start.h - dy));
        top = start.top + start.h - h;
    }
    return { left, top, w: Math.round(w), h: Math.round(h) };
}
/**
 * The shared Win95 pop-up window shell.
 *
 * It renders through a portal into `<body>`, so a pop-up is never part of the
 * page that opened it: it cannot reflow the page, cannot be clipped by a panel,
 * and cannot be scrolled by whatever container the trigger happened to sit in.
 * The page underneath stays a read-only surface.
 *
 * ESC, a click on the desktop behind it, the `×` or `[ CLOSE ]` all dismiss it,
 * and the title bar drags.
 */
function PopoutWindow({ title, badge, onClose, status, actions, maxWidth = 'max-w-2xl', bodyClassName = 'bg-sun-pale', windowClassName = '', titleInk, dismissOnBackdrop = true, centred = false, closeWords, rememberAs, children, }) {
    const titleId = (0, react_1.useId)();
    const [host, setHost] = (0, react_1.useState)(null);
    const windowRef = (0, react_1.useRef)(null);
    const name = rememberAs ?? title;
    // The size it was resized to (`null`: as it comes). The ref is the same size for the drag's end, which saves both; it is
    // written only where the size is set (`applySize`), never while drawing.
    const [size, setSize] = (0, react_1.useState)({ w: null, h: null });
    const sizeRef = (0, react_1.useRef)({ w: null, h: null });
    const applySize = (next) => {
        sizeRef.current = next;
        setSize(next);
    };
    const { offset, setOffset, dragHandlers } = (0, use_window_drag_1.useWindowDrag)((moved) => (0, window_layout_1.rememberPopout)(name, { ...moved, ...sizeRef.current }));
    // `last`: what the grip last drew; null until the pointer has moved, so a press that never moved changes and saves nothing.
    const resizing = (0, react_1.useRef)(null);
    /** The box a grip at the pointer makes, and the offset that draws it there. */
    function resizedAt(event) {
        const r = resizing.current;
        if (r === null || r.pointerId !== event.pointerId)
            return null;
        const box = resizeBox(r.start, r.edges, event.clientX - r.x, event.clientY - r.y, { w: window.innerWidth, h: window.innerHeight });
        const was = sizeRef.current;
        const next = {
            w: r.edges.left === true || r.edges.right === true ? box.w : was.w,
            h: r.edges.top === true || r.edges.bottom === true ? box.h : was.h,
        };
        return { size: next, offset: offsetForBox(box, r.anchor, centred) };
    }
    function onGripDown(event, edges) {
        const node = windowRef.current;
        if (event.button !== 0 || node === null)
            return;
        event.stopPropagation();
        const rect = node.getBoundingClientRect();
        const start = { left: rect.left, top: rect.top, w: rect.width, h: rect.height };
        const anchor = { x: start.left + start.w / 2 - offset.x, y: centred ? start.top + start.h / 2 - offset.y : start.top - offset.y };
        resizing.current = { pointerId: event.pointerId, edges, x: event.clientX, y: event.clientY, start, anchor, last: null };
        event.currentTarget.setPointerCapture(event.pointerId);
    }
    function onGripMove(event) {
        const r = resizing.current;
        if (r === null || r.pointerId !== event.pointerId || (event.clientX === r.x && event.clientY === r.y && r.last === null))
            return;
        const step = resizedAt(event);
        if (step === null)
            return;
        r.last = step;
        applySize(step.size);
        setOffset(step.offset);
    }
    /**
     * The grip let go: the box where the pointer ended is drawn and remembered. A cancelled press (a system gesture) keeps what
     * the last move drew and never reads the cancel's own position, which some browsers report as 0, 0. A press that never
     * moved changes nothing, so a click on an edge does not pin the pop-up's size.
     */
    function endGrip(event, cancelled) {
        const r = resizing.current;
        if (r === null || r.pointerId !== event.pointerId)
            return;
        const moved = event.clientX !== r.x || event.clientY !== r.y;
        const step = cancelled || !moved ? r.last : resizedAt(event);
        resizing.current = null;
        if (event.currentTarget.hasPointerCapture(event.pointerId))
            event.currentTarget.releasePointerCapture(event.pointerId);
        if (step === null)
            return;
        applySize(step.size);
        setOffset(step.offset);
        (0, window_layout_1.rememberPopout)(name, { ...step.offset, ...step.size });
    }
    // The portal target is only available in the browser. The window also takes focus as it opens: a
    // dialogue nobody is standing in lets a keyboard user tab straight into the page behind it, which
    // is the page the dialogue is covering.
    // It opens where and as big as it was left last time on this screen shape (R1202-12 step 3), read once as it opens; a
    // phone-width pop-up fills the width and remembers nothing.
    (0, react_1.useEffect)(() => {
        const frame = window.requestAnimationFrame(() => {
            const memory = window.innerWidth < window_layout_1.PHONE_BELOW ? undefined : (0, window_layout_1.popoutMemory)(name);
            if (memory !== undefined) {
                // Between the smallest a grip makes and what this screen has room for: a damaged row can't open it 1 pixel wide.
                const fit = (n, min, room) => (n === null ? null : Math.max(min, Math.min(n, Math.max(min, room - POPOUT_ROOM))));
                applySize({ w: fit(memory.w, exports.POPOUT_MIN.w, window.innerWidth), h: fit(memory.h, exports.POPOUT_MIN.h, window.innerHeight) });
                setOffset({ x: memory.x, y: memory.y });
            }
            setHost(document.body);
        });
        return () => window.cancelAnimationFrame(frame);
        // eslint-disable-next-line react-hooks/exhaustive-deps -- once per opening, under the name it opened with
    }, []);
    // A place remembered on a bigger screen could leave the title line out of reach: once it is drawn, pull it back on screen.
    (0, react_1.useEffect)(() => {
        if (host === null)
            return;
        const frame = window.requestAnimationFrame(() => {
            const node = windowRef.current;
            if (node === null)
                return;
            const box = node.getBoundingClientRect();
            const reach = 48;
            const dx = box.left > window.innerWidth - reach ? window.innerWidth - reach - box.left : box.right < reach ? reach - box.right : 0;
            const dy = box.top < 0 ? -box.top : box.top > window.innerHeight - reach ? window.innerHeight - reach - box.top : 0;
            if (dx !== 0 || dy !== 0)
                setOffset({ x: offset.x + dx, y: offset.y + dy });
        });
        return () => window.cancelAnimationFrame(frame);
        // eslint-disable-next-line react-hooks/exhaustive-deps -- once, as it is first drawn
    }, [host]);
    // After the window exists, which is not yet when the host is set. A field inside that asked for focus keeps it.
    (0, react_1.useEffect)(() => {
        const node = windowRef.current;
        if (host !== null && node !== null && !node.contains(document.activeElement))
            node.focus();
    }, [host]);
    // ESC closes the window.
    (0, react_1.useEffect)(() => {
        const handleKeyDown = (event) => {
            if (event.key === 'Escape')
                onClose();
        };
        document.addEventListener('keydown', handleKeyDown);
        return () => document.removeEventListener('keydown', handleKeyDown);
    }, [onClose]);
    if (host === null)
        return null;
    return (0, react_dom_1.createPortal)((0, jsx_runtime_1.jsx)("div", { className: "fixed inset-0 z-popout flex items-start justify-center overflow-y-auto bg-hardware/60 p-4 sm:p-8", onMouseDown: dismissOnBackdrop ? onClose : undefined, children: (0, jsx_runtime_1.jsxs)("div", { ref: windowRef, tabIndex: -1, role: "dialog", "aria-modal": "true", "aria-labelledby": titleId, "data-surface": "window", onMouseDown: (event) => event.stopPropagation(), "data-popout-window": name, style: {
                transform: `translate(${offset.x}px, ${offset.y}px)`,
                // Resized: its own size over the caller's width class (`maxWidth`) and the body's 70vh cap.
                ...(size.w === null ? {} : { width: size.w, maxWidth: 'none' }),
                ...(size.h === null ? {} : { height: size.h }),
            }, className: `${centred ? 'my-auto' : 'mt-6'} relative flex w-full ${maxWidth} flex-col frame bg-sun-pale outline-none ${windowClassName}`, children: [exports.POPOUT_GRIPS.map((grip) => ((0, jsx_runtime_1.jsx)("div", { "aria-hidden": "true", "data-popout-grip": grip.name, className: `absolute touch-none max-sm:hidden ${grip.className}`, onPointerDown: (event) => onGripDown(event, grip.edges), onPointerMove: onGripMove, onPointerUp: (event) => endGrip(event, false), onPointerCancel: (event) => endGrip(event, true) }, grip.name))), (0, jsx_runtime_1.jsxs)("div", { ...dragHandlers, className: `${titleInk === undefined ? controls_1.TITLE_BAR : `title-line ${titleInk}`} touch-none cursor-move select-none`, title: status, children: [(0, jsx_runtime_1.jsx)("span", { id: titleId, className: "truncate", children: title }), (0, jsx_runtime_1.jsxs)("span", { className: "flex items-center gap-2", children: [badge === undefined ? null : (0, jsx_runtime_1.jsx)("span", { children: badge }), (0, jsx_runtime_1.jsx)(WindowKey_1.WindowKeys, { children: (0, jsx_runtime_1.jsx)(WindowKey_1.WindowKey, { mark: "close", onClick: onClose, "aria-label": "Close window", ...(0, explain_1.explainFrom)(closeWords ?? { what: `Closes the ${title} window.`, why: dismissOnBackdrop ? 'Back to the page behind it. Esc, or a click outside the window, does the same.' : 'Back to the page behind it. Esc does the same.' }) }) })] })] }), (0, jsx_runtime_1.jsx)("div", { className: `${size.h === null ? 'max-h-[70vh]' : 'min-h-0 flex-1'} overflow-y-auto p-3 ${bodyClassName}`, children: children }), actions === undefined || actions === null ? null : ((0, jsx_runtime_1.jsx)("div", { className: controls_1.STATUS_BAR, children: (0, jsx_runtime_1.jsx)("span", { className: "ml-auto flex items-center gap-2", children: actions }) }))] }) }), host);
}
