'use client';
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GRIPS = void 0;
exports.default = DockWindow;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const controls_1 = require("../lib/ui/controls");
const explain_1 = require("../lib/ui/explain");
const use_title_rows_1 = require("../lib/ui/use-title-rows");
const use_window_drag_1 = require("../lib/ui/use-window-drag");
const WindowKey_1 = require("./WindowKey");
const window_layout_1 = require("../lib/ui/window-layout");
/** The `sm` breakpoint, read synchronously so a window never draws one frame in the wrong mode. */
const DESKTOP = '(min-width: 640px)';
function subscribeToDesktop(listener) {
    const query = window.matchMedia(DESKTOP);
    query.addEventListener('change', listener);
    return () => query.removeEventListener('change', listener);
}
const isDesktop = () => window.matchMedia(DESKTOP).matches;
const onServer = () => false;
/** The eight grips: four edges, four corners. Each says which edges it moves and what the pointer becomes. */
exports.GRIPS = [
    { edges: { top: true }, className: '-top-1 left-2 right-2 h-2 cursor-ns-resize' },
    { edges: { bottom: true }, className: '-bottom-1 left-2 right-2 h-2 cursor-ns-resize' },
    { edges: { left: true }, className: '-left-1 top-2 bottom-2 w-2 cursor-ew-resize' },
    { edges: { right: true }, className: '-right-1 top-2 bottom-2 w-2 cursor-ew-resize' },
    { edges: { top: true, left: true }, className: '-top-1 -left-1 h-3 w-3 cursor-nwse-resize' },
    { edges: { bottom: true, right: true }, className: '-bottom-1 -right-1 h-3 w-3 cursor-nwse-resize' },
    { edges: { top: true, right: true }, className: '-top-1 -right-1 h-3 w-3 cursor-nesw-resize' },
    { edges: { bottom: true, left: true }, className: '-bottom-1 -left-1 h-3 w-3 cursor-nesw-resize' },
];
/** Pointer capture for a press that should keep tracking off the element it started on. */
function capture(event) {
    event.currentTarget.setPointerCapture(event.pointerId);
}
function release(event) {
    if (event.currentTarget.hasPointerCapture(event.pointerId))
        event.currentTarget.releasePointerCapture(event.pointerId);
}
/**
 * How far down the screen the foot of a window kept above the bar may reach just now: the top of the music player
 * (`--music-top`, in whichever shape it is in), less the quarter-rem gap such a window is drawn with (`aboveBottomBar`).
 */
function barFloor() {
    const root = document.documentElement;
    const reach = Number.parseFloat(root.style.getPropertyValue('--music-top'));
    const rem = Number.parseFloat(window.getComputedStyle(root).fontSize);
    return window.innerHeight - (Number.isFinite(reach) ? reach : 0) - (Number.isFinite(rem) ? rem : 16) * 0.25;
}
/** The docked windows on screen, by layout id: ESC is for the front one of these and no other (R1130-46). */
const onScreen = new Map();
/** Whether what has the keyboard has a use of its own for ESC: a list, a menu, an open picker, or a field with words in it. */
function keepsEscape(target) {
    if (!(target instanceof HTMLElement))
        return false;
    // An open list or picker. A key that merely says its window or fold is open (MODULOS, a folded row) does not count.
    const picker = '[role="listbox"], [role="menu"], [role="dialog"], [role="combobox"][aria-expanded="true"], [aria-haspopup="menu"][aria-expanded="true"], [aria-haspopup="listbox"][aria-expanded="true"], [aria-haspopup="true"][aria-expanded="true"]';
    if (target.closest(picker) !== null)
        return true;
    // A box whose own ESC does something even when empty says so itself (the new-playlist name, the board's search).
    if (target.closest('[data-keeps-escape]') !== null)
        return true;
    if (target instanceof HTMLInputElement)
        return /^(text|search|email|url|tel|password|number)$/.test(target.type) && target.value !== '';
    return target.isContentEditable || target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement;
}
/** Closes the front window, as its own [ × ] would, and only that one. */
function escapeFrontWindow(event) {
    if (event.key !== 'Escape' || event.repeat || event.isComposing || event.defaultPrevented)
        return;
    // A dialogue or the tour is over everything and takes the key itself (heard on the way down, so it is still there to see),
    // and so does an open panel or card that folds on ESC wherever the keyboard is. Only one that is showing (`edge-swipe.ts`'s
    // own test): the loading screen (`./LoadingGate.tsx`) is a dialogue in every page, hidden by its stylesheet once entered.
    const first = '[role="dialog"][aria-modal="true"], [data-tour-card], [data-escape-first], [data-seeing-lens-list], [data-seeing-keyrow][data-open]';
    if (keepsEscape(event.target) || [...document.querySelectorAll(first)].some((each) => each.getClientRects().length > 0 && getComputedStyle(each).visibility !== 'hidden'))
        return;
    let front = null;
    for (const [id, entry] of onScreen) {
        const z = (0, window_layout_1.liveWindow)(id)?.z ?? -1;
        if (front === null || z > front.z)
            front = { z, ...entry };
    }
    // A room is left by its own keys only: with one in front, ESC does nothing.
    if (front === null || front.room)
        return;
    event.preventDefault();
    front.close();
}
/**
 * A utility window: docked beside the page, draggable, and no scrim.
 *
 * The pop-ups (`./PopoutWindow.tsx`) are dialogues - they take the screen, they close on ESC, and
 * they are right to. This is the other kind of window, the one a desktop kept open *next to* the work:
 * the music archive and the arcade are things a reader consults while standing in a thread, so this
 * frame draws no overlay at all. The feed stays visible and stays usable behind it, which is the
 * whole reason the archive is a window instead of a page.
 *
 * **On a desktop** it is a real window, run by `lib/ui/window-layout.ts`: dragged by its title bar, it
 * snaps flush to other docked windows and they become a group that moves together; any edge or corner
 * resizes it (pushing its group's neighbours along); a double-click on the title bar maximises it; and
 * where it was is saved per account and per screen shape. A shake while dragging, or the `⇲` key, takes
 * it out of its group. **On a phone** it is the bottom sheet it always was, and none of that applies.
 *
 * ESC closes the front one only, on a desktop (R1130-46): two can be open at once, and one key closing both would be
 * worse than none. Never a room, never from a field with words in it, never under a dialogue (`escapeFrontWindow`).
 */
function DockWindow({ id: domId, layoutId, maximisable = false, title, badge, onClose, status, dock = 'top', defaultSize, minSize, fill, tall, onMinimize, minimizeTip = 'Fold away (keeps playing)', closeWords, minimizeWords, minimized = false, pictureOut = false, aboveBottomBar = false, headroom, titleKeys, titleAfter, titleUnruled = false, seeThrough = false, children, }) {
    // Everything below speaks to the layout store by this name; the page knows the window by `domId`.
    const id = layoutId ?? domId;
    const desktop = (0, react_1.useSyncExternalStore)(subscribeToDesktop, isDesktop, onServer);
    const getLive = (0, react_1.useCallback)(() => (0, window_layout_1.liveWindow)(id), [id]);
    const live = (0, react_1.useSyncExternalStore)(window_layout_1.subscribeToWindowLayout, getLive, () => undefined);
    // Mounting is opening and unmounting is closing: every docked window draws nothing while it is shut.
    (0, react_1.useEffect)(() => {
        if (!desktop)
            return;
        (0, window_layout_1.registerWindow)(id, { min: minSize, size: defaultSize, dock, fill, tall, aboveBar: aboveBottomBar });
        (0, window_layout_1.windowOpened)(id);
        return () => (0, window_layout_1.windowClosed)(id);
        // The sizes are per-window constants; re-registering on every render would only churn.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [desktop, id]);
    const managed = desktop && live !== undefined && live.open;
    const titleLine = (0, react_1.useRef)(null);
    (0, use_title_rows_1.useTitleRows)(titleLine, titleAfter !== undefined, managed ? live.rect.w : null);
    const grouped = managed && live.grouped;
    const closing = (0, react_1.useRef)(onClose);
    (0, react_1.useEffect)(() => {
        closing.current = onClose;
    });
    (0, react_1.useEffect)(() => {
        if (!managed || minimized)
            return;
        onScreen.set(id, { room: domId === 'stream', close: () => closing.current() });
        document.addEventListener('keydown', escapeFrontWindow, true);
        return () => {
            onScreen.delete(id);
            if (onScreen.size === 0)
                document.removeEventListener('keydown', escapeFrontWindow, true);
        };
    }, [managed, minimized, id, domId]);
    // Unfolded, it comes back on top: a window opened while it was folded away would otherwise cover it.
    const wasMinimized = (0, react_1.useRef)(minimized);
    (0, react_1.useEffect)(() => {
        if (wasMinimized.current && !minimized && managed)
            (0, window_layout_1.bringToFront)(id);
        wasMinimized.current = minimized;
    }, [minimized, managed, id]);
    // A phone keeps the sheet's own drag, exactly as it was before windows had layouts.
    const { offset, dragHandlers: sheetDrag } = (0, use_window_drag_1.useWindowDrag)();
    const layoutHandlers = {
        onPointerDown: (event) => {
            if (!managed || event.button !== 0)
                return;
            capture(event);
            // The floor is for whichever windows in the drag are kept above the bar; the store asks each.
            (0, window_layout_1.beginMove)(id, event.clientX, event.clientY, barFloor());
        },
        onPointerMove: (event) => {
            if (managed && event.currentTarget.hasPointerCapture(event.pointerId))
                (0, window_layout_1.moveTo)(event.clientX, event.clientY);
        },
        onPointerUp: (event) => {
            if (!event.currentTarget.hasPointerCapture(event.pointerId))
                return;
            release(event);
            (0, window_layout_1.endMove)();
        },
        onPointerCancel: (event) => {
            release(event);
            (0, window_layout_1.endMove)();
        },
        onDoubleClick: () => {
            if (managed)
                (0, window_layout_1.toggleMaximise)(id);
        },
    };
    const titleHandlers = managed ? layoutHandlers : sheetDrag;
    // Asked to leave room above itself, it is drawn that much lower when it would sit nearer the top of the screen than
    // that, and shorter by the same, so its foot stays where it was. Its saved box is left as it is.
    // Maximised (`[ □ ]`, a double press on the title line), it fills the whole page down to the bar and leaves no room above
    // itself: the companions step off its top edge until it is its own size again (Luke, 2026-11-20: "the fill the page button
    // needs to fill the whole page now, in the room, except the bottom bar").
    const filled = managed && live.restore !== null;
    const drop = managed && headroom !== undefined && !filled ? Math.max(0, headroom - live.rect.y) : 0;
    // Kept above the bar: a foot under it is lifted to it whole, the window moving up rather than getting shorter, and only
    // one taller than all the room above the bar is shortened (Luke, 2026-11-16: "must not shrink"; `rectAboveBar`'s sum).
    const highest = Math.max((0, window_layout_1.layoutTop)(), filled ? 0 : (headroom ?? 0));
    const foot = 'calc(100vh - var(--music-top, 0px) - 0.25rem';
    const style = managed
        ? {
            left: live.rect.x,
            top: aboveBottomBar ? `max(${highest}px, min(${live.rect.y + drop}px, ${foot} - ${live.rect.h - drop}px)))` : live.rect.y + drop,
            width: live.rect.w,
            height: aboveBottomBar ? `min(${live.rect.h - drop}px, ${foot} - ${highest}px))` : live.rect.h - drop,
            zIndex: 90 + Math.min(live.z, 8),
            // Filled, its scroll columns keep an empty strip at their foot as tall as the dock stands above the bar, so their last
            // lines scroll up clear of it (`.dock-gap-foot`, globals.css; Luke, 2026-12-05: "Dock-high gap at foot"). 0 at its
            // own size, with the dock tucked away (no `--stream-box`) or with the bar folded (the dock then sets `--music-top`).
            '--dock-gap': filled ? 'max(0px, calc(var(--stream-box, 0px) - var(--music-top, 0px)))' : '0px',
        }
        : {
            // Not while folded: a transform would make the window, not the screen, what a floating picture is placed in.
            transform: minimized ? undefined : `translate(${offset.x}px, ${offset.y}px)`,
            // The sheet's foot sits on the player's top rather than at its usual 5rem.
            ...(aboveBottomBar ? { bottom: 'calc(var(--music-top, 4.75rem) + 0.25rem)' } : {}),
        };
    const corner = dock === 'bottom' ? 'sm:top-auto sm:bottom-28' : 'sm:top-16 sm:bottom-auto';
    const placement = managed
        ? 'fixed'
        : `fixed inset-x-1 bottom-20 z-dock max-h-[62vh] sm:inset-x-auto sm:right-2 sm:max-h-[78vh] ${corner} sm:w-[min(28rem,calc(100vw-1.5rem))]`;
    return ((0, jsx_runtime_1.jsxs)("aside", { "aria-label": title, style: style, 
        // `invisible` rather than unmounted: taken out of the page, the video would stop and the room would be
        // left. Invisible keeps its box, its sound and its timers, and lets the pointer through to the board.
        className: `${placement}${minimized ? ' invisible' : ''}${seeThrough ? ' opacity-50' : ''}`, inert: minimized && !pictureOut, onPointerDownCapture: managed ? () => (0, window_layout_1.bringToFront)(id) : undefined, "data-dock-window": domId, "data-grouped": grouped ? 'true' : undefined, "data-minimized": minimized ? 'true' : undefined, "data-headroom": headroom, children: [(0, jsx_runtime_1.jsxs)("div", { "data-surface": "window", className: `frame bg-sun-pale flex ${managed ? 'h-full' : 'max-h-full'} flex-col`, children: [(0, jsx_runtime_1.jsxs)("div", { ref: titleLine, ...titleHandlers, className: `${controls_1.WINDOW_TITLE_BAR} cursor-move touch-none select-none${titleUnruled ? ' title-unruled' : ''}`, title: grouped ? 'SHAKE WHILE DRAGGING TO DETACH' : status, children: [(0, jsx_runtime_1.jsx)("span", { className: "truncate", children: title }), titleAfter === undefined ? null : ((0, jsx_runtime_1.jsx)("span", { className: "title-after flex items-center gap-1", "data-title-after": true, children: titleAfter })), (0, jsx_runtime_1.jsxs)("span", { className: "flex items-center gap-2", children: [badge === undefined ? null : (0, jsx_runtime_1.jsx)("span", { children: badge }), (0, jsx_runtime_1.jsxs)(WindowKey_1.WindowKeys, { children: [grouped ? ((0, jsx_runtime_1.jsx)(WindowKey_1.WindowKey, { mark: "detach", onClick: () => (0, window_layout_1.detachWindow)(id), "aria-label": `Detach ${title} from its group`, title: "Detach from group", ...(0, explain_1.explain)(`Takes the ${title} window out of its group, so it stands and moves on its own again.`, 'Windows dropped onto each other join into a group that moves together. Shaking a window while you drag it does the same as this key.'), className: "max-sm:hidden" })) : null, titleKeys, onMinimize === undefined ? null : ((0, jsx_runtime_1.jsx)(WindowKey_1.WindowKey, { mark: "fold", onClick: onMinimize, "aria-label": `Fold ${title} away`, title: minimizeTip, ...(0, explain_1.explainFrom)(minimizeWords ?? { what: `Folds the ${title} window out of sight without closing it.`, why: 'Whatever is playing or loading in it keeps going. Open it again from the key that opened it.' }) })), maximisable && managed ? ((0, jsx_runtime_1.jsx)(WindowKey_1.WindowKey, { mark: live.restore === null ? 'fill' : 'restore', onClick: () => (0, window_layout_1.toggleMaximise)(id), "aria-label": live.restore === null ? `Fill the page with ${title}` : `${title} back to its size`, "aria-pressed": live.restore !== null, title: live.restore === null ? 'Fill the page' : 'Back to its size', ...(0, explain_1.explain)(live.restore === null ? `Makes the ${title} window fill the page.` : `Puts the ${title} window back to the size and place it had.`, 'For more room inside the window. Press it again, or drag the title line, to have it back as it was.'), "data-window-maximise": live.restore === null ? 'off' : 'on' })) : null, (0, jsx_runtime_1.jsx)(WindowKey_1.WindowKey, { mark: "close", onClick: onClose, "aria-label": `Close ${title}`, ...(0, explain_1.explainFrom)(closeWords ?? { what: `Closes the ${title} window.`, why: 'Puts it away so the page behind shows. Open it again from the key that opened it.' }) })] })] })] }), (0, jsx_runtime_1.jsx)("div", { className: "min-h-0 flex-1 overflow-y-auto p-2", children: children })] }), managed && live.flash > 0 ? ((0, jsx_runtime_1.jsx)("div", { "aria-hidden": "true", className: "pointer-events-none absolute -inset-1 hidden border-thick border-bubble motion-safe:block motion-safe:animate-detach" }, `detach-${live.flash}`)) : null, managed
                ? exports.GRIPS.map((grip) => ((0, jsx_runtime_1.jsx)("div", { "aria-hidden": "true", className: `absolute touch-none ${grip.className}`, onPointerDown: (event) => {
                        if (event.button !== 0)
                            return;
                        event.stopPropagation();
                        capture(event);
                        (0, window_layout_1.beginResize)(id, grip.edges, event.clientX, event.clientY, barFloor());
                    }, onPointerMove: (event) => {
                        if (event.currentTarget.hasPointerCapture(event.pointerId))
                            (0, window_layout_1.resizeTo)(event.clientX, event.clientY);
                    }, onPointerUp: (event) => {
                        release(event);
                        (0, window_layout_1.endResize)();
                    }, onPointerCancel: (event) => {
                        release(event);
                        (0, window_layout_1.endResize)();
                    } }, grip.className)))
                : null] }));
}
