'use client';
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = AnimateSharePlayer;
const jsx_runtime_1 = require("react/jsx-runtime");
/**
 * The SHARE LINK page's bare player (SPEC-pixel-mode.md "SHARE LINK", push 5 stage D): the one shared drawing, as it was when shared, with
 * PLAY, a frame at a time and the speed, as many whole times its size as fit the window ([ 1X ] for its own size), its keys beside it on a
 * wide screen so the drawing has the window's whole height. DOWNLOAD GIF / PNG only when its owner allowed it (whatever is on screen can
 * still be screenshotted: "no download" means no key, not a lock). A wrong or turned-off link says THIS LINK IS OFF and reads no file.
 */
const react_1 = require("react");
const AuthProvider_1 = require("../AuthProvider");
const animate_source_1 = require("../../lib/animate/animate-source");
const share_player_1 = require("../../lib/animate/share-player");
const controls_1 = require("../../lib/ui/controls");
const explain_1 = require("../../lib/ui/explain");
const SPEEDS = [
    { value: 0.5, word: 'HALF' },
    { value: 1, word: 'NORMAL' },
    { value: 2, word: 'DOUBLE' },
];
/** What a download is made to fit, and the drawing on the page until the room for it is measured. */
const FIT = 640;
/** The page's own padding under the player (SiteWindow's and the share page's), so a drawing that fits never makes the page scroll. */
const UNDER = 36;
/** The line round the drawing, both sides. */
const EDGES = 4;
const LEAST = 200;
function download(blob, name) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
}
const fileName = (name) => name.replace(/[^A-Za-z0-9 _-]+/g, '').trim().replace(/\s+/g, '-').toLowerCase() || 'drawing';
function AnimateSharePlayer({ token }) {
    const { status, usingMockAuth } = (0, AuthProvider_1.useAuth)();
    const visitor = (0, react_1.useMemo)(() => (status === 'loading' ? undefined : (0, animate_source_1.shareVisitorFor)(usingMockAuth)), [status, usingMockAuth]);
    const [result, setResult] = (0, react_1.useState)(null);
    const [frame, setFrame] = (0, react_1.useState)(0);
    const [playing, setPlaying] = (0, react_1.useState)(true);
    const [speed, setSpeed] = (0, react_1.useState)(1);
    const [room, setRoom] = (0, react_1.useState)(null);
    const [ownSize, setOwnSize] = (0, react_1.useState)(false);
    const canvas = (0, react_1.useRef)(null);
    const player = (0, react_1.useRef)(null);
    const box = (0, react_1.useRef)(null);
    const keys = (0, react_1.useRef)(null);
    (0, react_1.useEffect)(() => {
        if (visitor === undefined || visitor === null)
            return;
        let live = true;
        (0, share_player_1.loadSharedDrawing)(visitor, token)
            .then((found) => live && setResult(found))
            .catch(() => live && setResult({ kind: 'broken', why: 'THAT LINK COULD NOT BE OPENED' }));
        return () => {
            live = false;
        };
    }, [visitor, token]);
    const drawing = result?.kind === 'ready' ? result.drawing : null;
    const count = drawing === null ? 1 : (0, share_player_1.sharedFrameCount)(drawing);
    const fit = drawing === null ? 1 : (0, share_player_1.sharedFit)(drawing, room?.across ?? FIT, room?.down ?? FIT);
    const scale = ownSize ? 1 : fit;
    // The room for the drawing: the page's visible part (the window's scrolling pane, not the screen: the music bar and the dock cover the
    // rest), less the keys, which are beside it or, on a narrow screen, above and below it.
    (0, react_1.useEffect)(() => {
        const outer = player.current;
        if (drawing === null || outer === null)
            return;
        const pane = outer.closest('[data-scroll-pane]');
        const measure = () => {
            const beside = getComputedStyle(outer).gridTemplateColumns.split(' ').length > 1;
            const foot = pane?.getBoundingClientRect().bottom ?? window.innerHeight;
            const top = outer.getBoundingClientRect().top + (pane?.scrollTop ?? window.scrollY);
            const around = beside ? 0 : outer.offsetHeight - (box.current?.offsetHeight ?? 0);
            const across = outer.clientWidth - EDGES - (beside ? (keys.current?.offsetWidth ?? 0) + parseFloat(getComputedStyle(outer).columnGap) : 0);
            const down = Math.max(LEAST, foot - top - around - EDGES - UNDER);
            setRoom((was) => (was !== null && Math.abs(was.across - across) < 2 && Math.abs(was.down - down) < 2 ? was : { across, down }));
        };
        const watch = new ResizeObserver(measure);
        watch.observe(outer);
        if (pane !== null)
            watch.observe(pane);
        window.addEventListener('resize', measure);
        return () => {
            watch.disconnect();
            window.removeEventListener('resize', measure);
        };
    }, [drawing]);
    (0, react_1.useEffect)(() => {
        if (drawing === null || canvas.current === null)
            return;
        // Drawn at its own size, then enlarged by whole times with hard edges.
        const sheet = (0, share_player_1.drawSharedFrame)(drawing, frame, Math.min(1, scale));
        const times = Math.max(1, scale);
        const target = canvas.current;
        target.width = sheet.width * times;
        target.height = sheet.height * times;
        const ctx = target.getContext('2d');
        if (ctx === null)
            return;
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(sheet, 0, 0, target.width, target.height);
    }, [drawing, frame, scale]);
    (0, react_1.useEffect)(() => {
        if (drawing === null || !playing || count < 2)
            return;
        const timer = setInterval(() => setFrame((at) => (at + 1) % count), 1000 / (Math.max(1, drawing.project.fps) * speed));
        return () => clearInterval(timer);
    }, [drawing, playing, speed, count]);
    if (visitor === undefined || (visitor !== null && result === null)) {
        return (0, jsx_runtime_1.jsx)("p", { role: "status", "data-animate-share": "loading", children: "OPENING THE LINK..." });
    }
    if (visitor === null) {
        return ((0, jsx_runtime_1.jsx)("p", { role: "status", "data-animate-share": "not-on", children: "SHARE LINKS ARE NOT ON YET." }));
    }
    if (result === null || result.kind === 'off') {
        return ((0, jsx_runtime_1.jsx)("p", { role: "status", "data-animate-share": "off", children: "THIS LINK IS OFF." }));
    }
    if (result.kind === 'busy') {
        return ((0, jsx_runtime_1.jsx)("p", { role: "status", "data-animate-share": "busy", children: "THIS LINK IS VERY BUSY: TRY AGAIN IN A MINUTE." }));
    }
    if (result.kind === 'broken') {
        return ((0, jsx_runtime_1.jsx)("p", { role: "status", "data-animate-share": "broken", children: result.why }));
    }
    const { open } = result.drawing;
    const saveScale = (0, share_player_1.sharedScale)(result.drawing, FIT);
    const savePng = () => void (0, share_player_1.drawSharedFrame)(result.drawing, frame, saveScale)
        .convertToBlob({ type: 'image/png' })
        .then((blob) => download(blob, `${fileName(open.name)}-${frame + 1}.png`));
    const step = (by) => {
        setPlaying(false);
        setFrame((at) => (at + by + count) % count);
    };
    return ((0, jsx_runtime_1.jsxs)("div", { ref: player, className: "grid items-start justify-items-start gap-x-4 gap-y-2 text-key text-ink md:grid-cols-[minmax(0,max-content)_15rem] md:grid-rows-[auto_1fr]", "data-animate-share": "ready", "data-animate-share-frame": frame, children: [(0, jsx_runtime_1.jsxs)("div", { className: "min-w-0 md:col-start-2", children: [(0, jsx_runtime_1.jsx)("h2", { className: "text-title wrap-anywhere text-accent-ink", children: open.name }), (0, jsx_runtime_1.jsxs)("p", { children: [open.width, " x ", open.height, " \u00B7 ", count, " ", count === 1 ? 'FRAME' : 'FRAMES', " \u00B7 ", open.fps, " A SECOND", open.pixel ? ' · PIXEL' : ''] })] }), (0, jsx_runtime_1.jsx)("div", { ref: box, className: "max-w-full overflow-auto border-line border-ink md:col-start-1 md:row-span-2 md:row-start-1", "data-animate-share-scale": scale, children: (0, jsx_runtime_1.jsx)("canvas", { ref: canvas, role: "img", "aria-label": `${open.name}, frame ${frame + 1} of ${count}`, className: "block", "data-animate-share-canvas": true }) }), (0, jsx_runtime_1.jsxs)("div", { ref: keys, className: "flex w-full flex-col items-start gap-2 md:col-start-2", children: [(0, jsx_runtime_1.jsxs)("div", { className: "flex flex-wrap items-center gap-2", children: [(0, jsx_runtime_1.jsx)("button", { type: "button", className: controls_1.PLATE_MEDIUM, "data-animate-share-play": true, onClick: () => setPlaying((on) => !on), ...(0, explain_1.explain)(playing ? 'Stops the drawing where it is.' : 'Plays the drawing round and round.', 'At the speed below.'), children: playing ? '[ PAUSE ]' : '[ PLAY ]' }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: controls_1.PLATE_MEDIUM, "data-animate-share-back": true, onClick: () => step(-1), ...(0, explain_1.explain)('Steps back one frame.', 'It stops playing.'), children: "[ < ]" }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: controls_1.PLATE_MEDIUM, "data-animate-share-next": true, onClick: () => step(1), ...(0, explain_1.explain)('Steps on one frame.', 'It stops playing.'), children: "[ > ]" }), (0, jsx_runtime_1.jsxs)("span", { "aria-live": "off", children: [frame + 1, " / ", count] })] }), (0, jsx_runtime_1.jsxs)("div", { className: "flex flex-wrap items-center gap-2", role: "group", "aria-label": "Speed", children: [(0, jsx_runtime_1.jsx)("span", { children: "SPEED" }), SPEEDS.map((option) => ((0, jsx_runtime_1.jsxs)("button", { type: "button", "aria-pressed": speed === option.value, className: speed === option.value ? controls_1.PLATE_PRESSED : controls_1.PLATE_MEDIUM, onClick: () => setSpeed(option.value), ...(0, explain_1.explain)(`Plays at ${option.word.toLowerCase()} speed.`, 'Only on this page.'), children: ["[ ", option.word, " ]"] }, option.value)))] }), (0, jsx_runtime_1.jsxs)("div", { className: "flex flex-wrap items-center gap-2", role: "group", "aria-label": "Size", children: [(0, jsx_runtime_1.jsx)("span", { children: "SIZE" }), (0, jsx_runtime_1.jsx)("button", { type: "button", "aria-pressed": scale === 1, className: scale === 1 ? controls_1.PLATE_PRESSED : controls_1.PLATE_MEDIUM, "data-animate-share-own": true, onClick: () => setOwnSize(true), ...(0, explain_1.explain)('Shows the drawing at its own size.', 'One dot of it to one of the screen.'), children: "[ 1X ]" }), fit !== 1 && ((0, jsx_runtime_1.jsx)("button", { type: "button", "aria-pressed": !ownSize, className: ownSize ? controls_1.PLATE_MEDIUM : controls_1.PLATE_PRESSED, "data-animate-share-fit": true, onClick: () => setOwnSize(false), ...(0, explain_1.explain)('Shows the drawing as big as fits.', fit > 1 ? 'In whole steps, so it stays sharp.' : 'Shrunk to fit this window.'), children: fit > 1 ? `[ ${fit}X ]` : '[ FIT ]' }))] }), open.allowDownload && ((0, jsx_runtime_1.jsxs)("div", { className: "flex flex-wrap items-center gap-2", "data-animate-share-downloads": true, children: [(0, jsx_runtime_1.jsx)("button", { type: "button", className: controls_1.PLATE_MEDIUM, onClick: () => download((0, share_player_1.sharedGif)(result.drawing, saveScale), `${fileName(open.name)}.gif`), ...(0, explain_1.explain)('Saves the whole drawing as a GIF.', 'Its owner allowed downloads.'), children: "[ DOWNLOAD GIF ]" }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: controls_1.PLATE_MEDIUM, onClick: savePng, ...(0, explain_1.explain)('Saves the frame on screen as a PNG.', 'Its owner allowed downloads.'), children: "[ DOWNLOAD PNG ]" })] }))] })] }));
}
