"use strict";
'use client';
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = ArtMark;
const jsx_runtime_1 = require("react/jsx-runtime");
const image_1 = __importDefault(require("next/image"));
const react_1 = require("react");
const on_disk_1 = require("../lib/ui/art/on-disk");
/**
 * A small hand-drawn mark inside a key, the way `GoogleSignInButton` does its `[ G ]`: the stand-in and the
 * picture share one grid cell, so the key keeps the larger of the two boxes and nothing moves when the
 * drawing lands, and the picture shows only once it has loaded. Code never draws the icon itself (the asset
 * rules): a missing file leaves the stand-in in place.
 */
function ArtMark({ src, size, width, fallback }) {
    const [drawn, setDrawn] = (0, react_1.useState)(false);
    // A cached file can finish before the key mounts, when no load event is left to hear.
    const markRef = (0, react_1.useCallback)((img) => {
        if (img?.complete && img.naturalWidth > 0)
            setDrawn(true);
    }, []);
    return ((0, jsx_runtime_1.jsxs)("span", { "aria-hidden": "true", className: "inline-grid place-items-center", children: [(0, jsx_runtime_1.jsx)("span", { className: `col-start-1 row-start-1 ${drawn ? 'invisible' : ''}`, children: fallback }), (0, on_disk_1.artNotDrawn)(src) ? null : ((0, jsx_runtime_1.jsx)(image_1.default, { src: src, alt: "", width: width ?? size, height: size, 
                // The file as drawn (k=2): the optimiser would resample it and blur it.
                unoptimized: true, loading: "eager", ref: markRef, onLoad: () => setDrawn(true), className: `col-start-1 row-start-1 rounded-none ${drawn ? '' : 'opacity-0'}` }))] }));
}
