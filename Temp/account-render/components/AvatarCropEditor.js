"use strict";
'use client';
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = AvatarCropEditor;
const jsx_runtime_1 = require("react/jsx-runtime");
const image_1 = __importDefault(require("next/image"));
const react_1 = require("react");
const avatar_crop_1 = require("../lib/profile/avatar-crop");
const chat_images_1 = require("../lib/watch/chat-images");
/** One arrow key moves the square this far (percent of the room it has to move in). */
const KEY_STEP = 5;
/** Within 1% of square, there is nothing to cut and nothing to drag. */
const SQUARE_TOLERANCE = 0.01;
/**
 * The CROP section of the picture tab: the switch, and the whole picture with the square on it.
 *
 * The square is dragged (mouse or finger) to the part of the drawing that shows; only one direction
 * matters - sideways on a wide picture, up and down on a tall one - so the other is left where it is.
 * The square is a slider for the keyboard (arrow keys, Home, End). Nothing is filed until it is let
 * go, so a drag is one save, not one per pixel.
 */
function AvatarCropEditor({ src, crop, onChange, disabled = false }) {
    const frame = (0, react_1.useRef)(null);
    /** Width over height, once the file has loaded; null until then. */
    const [ratio, setRatio] = (0, react_1.useState)(null);
    /** Where the square sits mid-drag, before it is saved. */
    const [draft, setDraft] = (0, react_1.useState)(null);
    const [dragging, setDragging] = (0, react_1.useState)(false);
    const wide = ratio !== null && ratio > 1 + SQUARE_TOLERANCE;
    const tall = ratio !== null && ratio < 1 - SQUARE_TOLERANCE;
    const axis = tall ? 'y' : 'x';
    const position = draft ?? crop[axis];
    /** The square's edge as a share of the picture's long side. */
    const share = ratio === null ? 1 : wide ? 1 / ratio : ratio;
    const offset = `${(position / 100) * (1 - share) * 100}%`;
    /** The square centred on the pointer, as a crop percentage. */
    function positionAt(event) {
        const box = frame.current?.getBoundingClientRect();
        if (box === undefined)
            return position;
        const along = axis === 'x' ? (event.clientX - box.left) / box.width : (event.clientY - box.top) / box.height;
        const room = 1 - share;
        return room <= 0 ? 50 : (0, avatar_crop_1.cropPosition)(((along - share / 2) / room) * 100);
    }
    function save(next) {
        void Promise.resolve(onChange({ [axis]: next })).finally(() => setDraft(null));
    }
    function onKeyDown(event) {
        const back = axis === 'x' ? 'ArrowLeft' : 'ArrowUp';
        const forward = axis === 'x' ? 'ArrowRight' : 'ArrowDown';
        const next = event.key === back ? position - KEY_STEP
            : event.key === forward ? position + KEY_STEP
                : event.key === 'Home' ? 0
                    : event.key === 'End' ? 100
                        : null;
        if (next === null)
            return;
        event.preventDefault();
        const kept = (0, avatar_crop_1.cropPosition)(next);
        setDraft(kept);
        save(kept);
    }
    const canDrag = crop.on && (wide || tall);
    return ((0, jsx_runtime_1.jsxs)("div", { className: "space-y-2", children: [(0, jsx_runtime_1.jsxs)("label", { className: "flex items-center gap-2 text-label font-bold text-ink max-sm:min-h-tap", children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: crop.on, disabled: disabled, onChange: (event) => void onChange({ on: event.target.checked }) }), "CROP TO A SQUARE"] }), !crop.on || (ratio !== null && !wide && !tall) ? null : ((0, jsx_runtime_1.jsxs)("span", { ref: frame, className: `relative block w-60 max-w-full select-none ${canDrag ? 'cursor-move touch-none' : ''}`, onPointerDown: (event) => {
                    if (!canDrag)
                        return;
                    event.currentTarget.setPointerCapture(event.pointerId);
                    setDragging(true);
                    setDraft(positionAt(event));
                }, onPointerMove: (event) => {
                    if (dragging)
                        setDraft(positionAt(event));
                }, onPointerUp: (event) => {
                    if (!dragging)
                        return;
                    setDragging(false);
                    save(positionAt(event));
                }, onPointerCancel: () => {
                    setDragging(false);
                    setDraft(null);
                }, children: [(0, jsx_runtime_1.jsx)(image_1.default, { src: src, alt: "Whole profile picture", width: 240, height: 240, sizes: "240px", unoptimized: (0, chat_images_1.chatImageUrl)(src) !== null, referrerPolicy: (0, chat_images_1.chatImageUrl)(src) !== null ? 'no-referrer' : undefined, draggable: false, onLoad: (event) => {
                            const image = event.currentTarget;
                            if (image.naturalHeight > 0)
                                setRatio(image.naturalWidth / image.naturalHeight);
                        }, className: "block h-auto w-full rounded-none" }), !crop.on || ratio === null ? null : ((0, jsx_runtime_1.jsx)("span", { role: "slider", tabIndex: 0, "aria-label": wide ? 'Crop square, left to right' : 'Crop square, top to bottom', "aria-orientation": wide ? 'horizontal' : 'vertical', "aria-valuemin": 0, "aria-valuemax": 100, "aria-valuenow": position, title: "DRAG", onKeyDown: onKeyDown, className: "absolute border-line border-bubble focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink", style: wide
                            ? { top: 0, bottom: 0, left: offset, width: `${share * 100}%` }
                            : { left: 0, right: 0, top: offset, height: `${share * 100}%` } }))] }))] }));
}
