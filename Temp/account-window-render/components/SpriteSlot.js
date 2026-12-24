'use client';
"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = SpriteSlot;
const jsx_runtime_1 = require("react/jsx-runtime");
const image_1 = __importDefault(require("next/image"));
const react_1 = require("react");
const on_disk_1 = require("../lib/ui/art/on-disk");
const controls_1 = require("../lib/ui/controls");
/**
 * The room a looping sprite is drawn into.
 *
 * The site draws no artwork of its own: a character, an icon or a little walking figure is a
 * hand-drawn file, and code never stands in for one (CLAUDE.md, Asset Rules). So what this component
 * is, is the *space* - a dark dithered field at the exact size the sprite will be, pointed at the path
 * the file belongs at. Until the file is dropped in, the field says which one is missing on hover;
 * when it lands, it loops there and nothing else has to change.
 *
 * It is a `<span>` with a fixed size rather than a sized image, so a slot in a status bar or a taskbar
 * holds its shape (and its dither) whether or not the artwork has arrived yet - which is what keeps
 * the layout honest while the drawing is still being made.
 */
function SpriteSlot({ src, alt, width, height, title, fallback, className }) {
    const [failed, setMissing] = (0, react_1.useState)(false);
    // A drawing the build did not find is not asked for (`artNotDrawn`).
    const missing = failed || (0, on_disk_1.artNotDrawn)(src);
    return ((0, jsx_runtime_1.jsx)("span", { className: `${controls_1.SPRITE_SLOT} inline-block shrink-0 align-middle${className ? ` ${className}` : ''}`, style: { width, height }, title: title ?? `${src} is not in the assets folder yet`, children: missing ? (fallback) : ((0, jsx_runtime_1.jsx)(image_1.default, { src: src, alt: alt, width: width, height: height, onError: () => setMissing(true), className: "block h-full w-full" })) }));
}
