'use client';
"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = OmegaInspect;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const card_1 = require("../../lib/backdrops/card");
const edit_words_1 = require("../../lib/backdrops/cyclical/edit-words");
const runtime_1 = require("../../lib/backdrops/runtime");
const InspectCard_1 = __importDefault(require("./InspectCard"));
const isSent = (value) => typeof value === 'object' && value !== null && 'card' in value && 'follow' in value;
/** Where the card was dragged to (its top left corner); null: docked at the right edge. Kept while the page is open. */
let left = null;
/** Puts the open card away, or null with none on the screen. */
let closeCard = null;
/**
 * ESC (BODY EDITOR B5): the number box first, then the card, then whatever ESC did before (SANDBOX, the sky). Heard from the
 * moment this file loads, so ahead of SANDBOX's own ESC, which would leave SANDBOX with the card still open. Only with the
 * keyboard in the card or on nothing: a field or a window elsewhere keeps its own ESC.
 */
function escape(event) {
    if (event.key !== 'Escape' || event.defaultPrevented || event.isComposing || closeCard === null)
        return;
    if (document.documentElement.hasAttribute('data-omega-show'))
        return; // (SHOW VIEW is up: all this is out of sight, and ESC is SHOW's.)
    const target = event.target;
    if (!(target instanceof HTMLElement))
        return;
    if (target !== document.body && target.closest('[data-omega-inspect]') === null)
        return;
    const holder = document.querySelector('[data-omega-inspect]');
    if (holder === null || holder.getClientRects().length === 0)
        return;
    // A dialogue over everything takes the key itself.
    if ([...document.querySelectorAll('[role="dialog"][aria-modal="true"], [data-tour-card]')].some((one) => one.getClientRects().length > 0))
        return;
    event.preventDefault();
    event.stopImmediatePropagation();
    // A key held down does one thing.
    if (event.repeat)
        return;
    if (target instanceof HTMLInputElement && target.dataset.inspectBox !== undefined) {
        target.dataset.cancel = '';
        target.blur();
        return;
    }
    closeCard();
}
if (typeof window !== 'undefined')
    window.addEventListener('keydown', escape, { capture: true });
/** `at` held inside the window, above SANDBOX's strip: the whole card stays in sight. */
function inside(at, holder) {
    const floor = document.querySelector('[data-sandbox-strip]')?.getBoundingClientRect().top ?? window.innerHeight;
    const x = Math.max(0, Math.min(at.x, document.documentElement.clientWidth - holder.offsetWidth));
    const y = Math.max(0, Math.min(at.y, floor - Math.min(holder.scrollHeight, floor)));
    return { x: Math.round(x), y: Math.round(y) };
}
/**
 * CYCLICAL OMEGA's EDIT card on the screen (SPEC-starfield-3 push 5, Luke's D6): the body pressed inside a galaxy, every row
 * set live. It sits at the right edge, over the sky and under the menus (`z-sky-label`, as the corner label), absolutely
 * placed so it moves nothing; its height stops short of SANDBOX's strip (globals.css), its rows scrolling in it. Its title
 * line drags it elsewhere, never past an edge (two presses dock it again). Every key goes back to the sky as a one-press
 * action word (`edit-words.ts`); the numbers it shows are the sky's own, sent after the steps that changed them. There is
 * no PAUSE here: SANDBOX's pause does not stop a galaxy's bodies (`dive.ts`'s `paceTime`), so it would be a key with
 * nothing behind it.
 */
function OmegaInspect() {
    const sent = (0, react_1.useSyncExternalStore)(card_1.subscribeToBackdropCard, card_1.backdropCard, () => null);
    const [at, setAt] = (0, react_1.useState)(left);
    const holder = (0, react_1.useRef)(null);
    const shown = isSent(sent);
    const place = (next) => {
        left = next;
        setAt(next);
    };
    (0, react_1.useEffect)(() => {
        if (!shown)
            return;
        closeCard = () => (0, runtime_1.fireBackdropAction)('cyclical', edit_words_1.EDIT_CLOSE);
        return () => {
            closeCard = null;
        };
    }, [shown]);
    // A card that grew (another tab, another body), or a smaller window, pulls a dragged card back inside.
    (0, react_1.useEffect)(() => {
        const card = holder.current?.firstElementChild;
        if (!shown || !card)
            return;
        const pull = () => {
            if (left === null || holder.current === null)
                return;
            const next = inside(left, holder.current);
            if (next.x !== left.x || next.y !== left.y)
                place(next);
        };
        const grown = new ResizeObserver(pull);
        grown.observe(card);
        // SANDBOX's strip growing (the saved scenes) moves neither: its room is written on <html> (`--sandbox-room`).
        const room = new MutationObserver(pull);
        room.observe(document.documentElement, { attributes: true, attributeFilter: ['style'] });
        window.addEventListener('resize', pull);
        return () => {
            room.disconnect();
            grown.disconnect();
            window.removeEventListener('resize', pull);
        };
    }, [shown]);
    if (!isSent(sent))
        return null;
    const { card, follow } = sent;
    const grab = (event) => {
        const box = holder.current;
        if (event.button !== 0 || box === null)
            return;
        event.preventDefault();
        const line = event.currentTarget;
        const from = box.getBoundingClientRect();
        const dx = event.clientX - from.left;
        const dy = event.clientY - from.top;
        const start = { x: event.clientX, y: event.clientY };
        line.setPointerCapture(event.pointerId);
        const move = (to) => {
            // A press that hardly moves is not a drag (two of them dock the card).
            if (left === null && Math.hypot(to.clientX - start.x, to.clientY - start.y) < 4)
                return;
            place(inside({ x: to.clientX - dx, y: to.clientY - dy }, box));
        };
        const drop = () => {
            line.removeEventListener('pointermove', move);
            line.removeEventListener('pointerup', drop);
            line.removeEventListener('pointercancel', drop);
        };
        line.addEventListener('pointermove', move);
        line.addEventListener('pointerup', drop);
        line.addEventListener('pointercancel', drop);
    };
    return ((0, jsx_runtime_1.jsx)("div", { ref: holder, className: `omega-inspect fixed z-sky-label overflow-y-auto max-sm:hidden ${at === null ? 'right-2 top-12' : ''}`, style: at === null ? undefined : { left: at.x, top: at.y, '--inspect-top': `${at.y}px` }, "data-sandbox-keep": "", "data-omega-inspect": "", "data-inspect-placed": at === null ? 'docked' : 'dragged', children: (0, jsx_runtime_1.jsx)(InspectCard_1.default, { card: card, onEdit: (key, value) => (0, runtime_1.fireBackdropAction)('cyclical', (0, edit_words_1.editAction)(card.id, key, value)), onReset: () => (0, runtime_1.fireBackdropAction)('cyclical', edit_words_1.EDIT_RESET), onFollow: follow ? () => (0, runtime_1.fireBackdropAction)('cyclical', edit_words_1.EDIT_FOLLOW) : undefined, onClose: () => (0, runtime_1.fireBackdropAction)('cyclical', edit_words_1.EDIT_CLOSE), onGrab: grab, onDock: () => place(null) }) }));
}
