"use strict";
'use client';
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = SheetImage;
const jsx_runtime_1 = require("react/jsx-runtime");
const image_1 = __importDefault(require("next/image"));
const react_1 = require("react");
const chat_images_1 = require("../lib/watch/chat-images");
/**
 * Hand-drawn artwork slot.
 *
 * The art itself is dropped into the project `assets/` folder by hand (never
 * generated), so this component only handles presentation: it renders the
 * standard Next `<Image />` and, if the file is not there yet, swaps in a plain
 * text notice naming the missing path instead of a broken image icon.
 */
function SheetImage({ src, alt, width, height, sizes, compact = false, fit }) {
    const [missing, setMissing] = (0, react_1.useState)(false);
    /**
     * Width over height, once the file has loaded. A covered wide picture is drawn wider than its box,
     * so the file fetched for it has to be that much wider too or the crop comes out blurred.
     */
    const [ratio, setRatio] = (0, react_1.useState)(1);
    const image = (0, react_1.useRef)(null);
    const fitMode = fit?.mode;
    // A file that arrived before the page came alive never fires `onLoad`, so read it here as well.
    (0, react_1.useEffect)(() => {
        const node = image.current;
        if (fitMode === undefined || node === null || !node.complete || node.naturalHeight === 0)
            return;
        const measured = node.naturalWidth / node.naturalHeight;
        const frame = window.requestAnimationFrame(() => setRatio(measured));
        return () => window.cancelAnimationFrame(frame);
    }, [fitMode, src]);
    // A picture chosen from the search lives on GIPHY or Commons: the browser asks them for it directly, so the site's
    // image optimiser (which would fetch and cache a copy) stays out of it, and it can vanish from under us.
    const hotlinked = (0, chat_images_1.chatImageUrl)(src) !== null;
    if (missing) {
        if (hotlinked && !compact) {
            return ((0, jsx_runtime_1.jsx)("div", { className: "flex min-h-40 w-full items-center justify-center frame bg-ice-pale p-4 text-center", children: (0, jsx_runtime_1.jsx)("span", { className: "text-label font-bold text-ink", children: "[ PICTURE GONE ]" }) }));
        }
        if (compact) {
            return ((0, jsx_runtime_1.jsx)("span", { className: "whitespace-nowrap text-label text-ink", title: `${src} is not in the assets folder yet`, children: "[ ? ]" }));
        }
        return ((0, jsx_runtime_1.jsxs)("div", { className: "flex min-h-40 w-full flex-col items-center justify-center gap-1 frame bg-ice-pale p-4 text-center", children: [(0, jsx_runtime_1.jsx)("span", { className: "text-label font-bold text-ink", children: "[ ARTWORK FILE NOT FOUND ]" }), (0, jsx_runtime_1.jsx)("span", { className: "text-label text-ink", children: "CHECK THE PROJECT assets/ FOLDER FOR THIS SHEET" })] }));
    }
    return ((0, jsx_runtime_1.jsx)(image_1.default, { ref: image, src: src, alt: alt, width: width, height: height, unoptimized: hotlinked, referrerPolicy: hotlinked ? 'no-referrer' : undefined, sizes: fit?.mode === 'cover' && ratio > 1 ? `${Math.ceil(width * ratio)}px` : (sizes ?? '(max-width: 768px) 100vw, 50vw'), onError: () => setMissing(true), onLoad: (event) => {
            const image = event.currentTarget;
            if (fit !== undefined && image.naturalHeight > 0)
                setRatio(image.naturalWidth / image.naturalHeight);
        }, className: fit === undefined
            ? 'h-auto w-full rounded-none'
            : `h-full w-full rounded-none ${fit.mode === 'cover' ? 'object-cover' : 'object-contain'}`, style: fit?.position === undefined ? undefined : { objectPosition: fit.position } }));
}
