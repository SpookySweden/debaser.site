'use client';
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = AnimatePaletteLibrary;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const colours_1 = require("../../lib/animate/colours");
const engine_1 = require("../../lib/animate/engine");
const palette_formats_1 = require("../../lib/animate/palette-formats");
const palette_from_picture_1 = require("../../lib/animate/palette-from-picture");
const palette_library_1 = require("../../lib/animate/palette-library");
const palette_starters_1 = require("../../lib/animate/palette-starters");
const planes_1 = require("../../lib/animate/planes");
const store_1 = require("../../lib/animate/store");
const controls_1 = require("../../lib/ui/controls");
const explain_1 = require("../../lib/ui/explain");
const HOW_MANY = [4, 8, 16, 32, 64];
/** The biggest side a picture is read at; bigger ones are read at this size without blending, so no new colours appear. */
const PICTURE_SIDE = 1024;
/** Loads a palette into the strip (one undo step) and remembers it for the next new pixel project. */
function loadIntoStrip(swatches, from) {
    const clean = (0, palette_library_1.uniqueSwatches)(swatches);
    if (clean.length === 0)
        return;
    const engine = (0, engine_1.getEngine)();
    engine.edit('PALETTE', (project) => ({ ...project, palette: clean }));
    (0, palette_library_1.markUsed)(clean);
    engine.notify(`${from}: ${clean.length} COLOURS`);
}
function Strip({ swatches, label }) {
    return ((0, jsx_runtime_1.jsx)("span", { role: "img", "aria-label": `${label}: ${swatches.length} colours`, className: "flex min-w-0 flex-1 flex-wrap", children: swatches.slice(0, 64).map((swatch) => ((0, jsx_runtime_1.jsx)("span", { className: "inline-block h-3 w-3", style: { backgroundColor: swatch.colour } }, swatch.colour))) }));
}
function Heading({ children }) {
    return (0, jsx_runtime_1.jsx)("h3", { className: "mb-1 mt-3 border-t-line border-ink pt-2 text-title", children: children });
}
/** Every opaque pixel of every drawing in the project, read from its planes (for FROM THIS DRAWING). */
async function drawingPixels() {
    const engine = (0, engine_1.getEngine)();
    const { width, height, drawings } = engine.project;
    const parts = [];
    let total = 0;
    for (const id of Object.keys(drawings)) {
        for (const plane of ['line', 'colour']) {
            if (drawings[id].planes[plane].length === 0)
                continue;
            const canvas = await engine.planes.open((0, planes_1.planeKey)(id, plane));
            const data = canvas.getContext('2d', { willReadFrequently: true })?.getImageData(0, 0, width, height).data;
            if (data === undefined)
                continue;
            parts.push(data);
            total += data.length;
            if (total > 64 * 1024 * 1024)
                break;
        }
    }
    const all = new Uint8ClampedArray(total);
    let at = 0;
    for (const part of parts) {
        all.set(part, at);
        at += part.length;
    }
    return all;
}
async function picturePixels(file) {
    try {
        const bitmap = await createImageBitmap(file);
        const scale = Math.min(1, PICTURE_SIDE / Math.max(bitmap.width, bitmap.height));
        const w = Math.max(1, Math.round(bitmap.width * scale));
        const h = Math.max(1, Math.round(bitmap.height * scale));
        const canvas = new OffscreenCanvas(w, h);
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (ctx === null)
            return null;
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(bitmap, 0, 0, w, h);
        bitmap.close();
        return ctx.getImageData(0, 0, w, h).data;
    }
    catch {
        return null;
    }
}
/**
 * PALETTES (SPEC-pixel-mode.md): MY PALETTES first, then the STARTERS, then the places a palette can come from: Lospec by name or link, a
 * coolors link, a picture, this drawing. One press loads a palette into the strip; KEEP saves it to MY PALETTES.
 */
function AnimatePaletteLibrary() {
    const palettes = (0, palette_library_1.useLibrary)((state) => state.palettes);
    const serverOn = (0, store_1.useStudio)((state) => state.serverState !== 'off' && state.serverState !== 'signedOut');
    const strip = (0, store_1.useStudio)((state) => state.project.palette);
    const [stripName, setStripName] = (0, react_1.useState)('');
    const [renaming, setRenaming] = (0, react_1.useState)(null);
    const [link, setLink] = (0, react_1.useState)('');
    const [busy, setBusy] = (0, react_1.useState)(false);
    // Where the colours below come from: a link, a picture or this drawing (one at a time), and the name typed to keep them under.
    const [source, setSource] = (0, react_1.useState)(null);
    const [typedName, setTypedName] = (0, react_1.useState)(null);
    const [howMany, setHowMany] = (0, react_1.useState)(16);
    const picture = source?.picture ?? null;
    const drawing = source?.drawing ?? null;
    const show = (next) => {
        setSource(next);
        setTypedName(null);
    };
    const file = (0, react_1.useRef)(null);
    (0, react_1.useEffect)(palette_library_1.loadLibrary, []);
    (0, react_1.useEffect)(() => () => (picture === null ? undefined : URL.revokeObjectURL(picture.url)), [picture]);
    // A picture or this drawing is re-picked whenever HOW MANY changes.
    const found = (0, react_1.useMemo)(() => {
        if (picture !== null)
            return { name: picture.name, swatches: (0, palette_library_1.swatchesOf)((0, palette_from_picture_1.paletteFromPixels)(picture.data, howMany)), from: 'FROM A PICTURE' };
        if (drawing !== null)
            return { name: 'FROM THIS DRAWING', swatches: (0, palette_library_1.swatchesOf)((0, palette_from_picture_1.paletteFromPixels)(drawing, howMany)), from: 'FROM THIS DRAWING' };
        return source?.link ?? null;
    }, [picture, drawing, howMany, source]);
    const foundName = typedName ?? found?.name.toUpperCase().slice(0, 32) ?? '';
    const engine = (0, engine_1.getEngine)();
    const shown = (0, palette_library_1.shownOrder)(palettes);
    const fetchLink = async () => {
        const text = link.trim();
        if (text === '')
            return;
        const coolors = (0, palette_formats_1.readCoolorsLink)(text);
        if (coolors !== null) {
            show({ link: { name: 'COOLORS', swatches: coolors, from: 'COOLORS' } });
            return;
        }
        const slug = (0, palette_formats_1.lospecSlug)(text);
        if (slug === null) {
            engine.notify('THAT IS NOT A LOSPEC NAME OR LINK, OR A COOLORS LINK', true);
            return;
        }
        setBusy(true);
        try {
            const answer = await fetch((0, palette_formats_1.lospecUrl)(slug));
            const read = answer.ok ? (0, palette_formats_1.readLospecJson)(await answer.json()) : null;
            if (read === null)
                engine.notify(`LOSPEC HAS NO PALETTE CALLED ${slug.toUpperCase()}`, true);
            else
                show({ link: { name: read.name || slug, swatches: read.swatches, from: read.author ? `LOSPEC, BY ${read.author.toUpperCase()}` : 'LOSPEC' } });
        }
        catch {
            engine.notify('LOSPEC DID NOT ANSWER. TRY AGAIN LATER.', true);
        }
        finally {
            setBusy(false);
        }
    };
    return ((0, jsx_runtime_1.jsxs)("div", { "data-animate-palettes": true, children: [(0, jsx_runtime_1.jsx)(Heading, { children: "MY PALETTES" }), serverOn && (0, jsx_runtime_1.jsx)("p", { className: "mb-1 text-key", "data-animate-palettes-server": true, children: "KEPT ON THE SERVER TOO: THEY FOLLOW YOU TO ANY BROWSER YOU SIGN IN ON." }), shown.length === 0 && (0, jsx_runtime_1.jsx)("p", { className: "mb-1 text-key", children: "NONE KEPT YET. KEEP THE STRIP, A STARTER OR ONE YOU FIND BELOW." }), (0, jsx_runtime_1.jsx)("ul", { className: "flex flex-col gap-1", children: shown.map((palette, index) => ((0, jsx_runtime_1.jsxs)("li", { className: "flex flex-wrap items-center gap-x-1", "data-animate-my-palette": palette.name, children: [renaming?.id === palette.id ? ((0, jsx_runtime_1.jsx)("input", { "aria-label": "New name", value: renaming.name, autoFocus: true, maxLength: 32, onChange: (event) => setRenaming({ id: palette.id, name: event.target.value }), onKeyDown: (event) => {
                                if (event.key === 'Enter') {
                                    (0, palette_library_1.renamePalette)(palette.id, renaming.name);
                                    setRenaming(null);
                                }
                                else if (event.key === 'Escape')
                                    setRenaming(null);
                            }, onBlur: () => setRenaming(null), className: "w-32 border-line border-ink bg-paper px-1 text-key" })) : ((0, jsx_runtime_1.jsxs)("button", { type: "button", className: controls_1.PLATE_MEDIUM, onClick: () => loadIntoStrip(palette.swatches, palette.name), ...(0, explain_1.explain)(`Loads ${palette.name} into the strip.`, 'UNDO brings the old strip back.'), children: ["[ ", palette.name, " ]"] })), (0, jsx_runtime_1.jsx)(Strip, { swatches: palette.swatches, label: palette.name }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: palette.starred ? controls_1.PLATE_PRESSED : controls_1.PLATE_MEDIUM, "aria-pressed": palette.starred, onClick: () => (0, palette_library_1.toggleStar)(palette.id), ...(0, explain_1.explain)(palette.starred ? 'Takes the star off.' : 'Stars it: starred palettes stay at the top.', 'For the ones you use most.'), children: "[ STAR ]" }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: controls_1.PLATE_MEDIUM, disabled: index === 0 || shown[index - 1].starred !== palette.starred, "aria-label": `Move ${palette.name} up`, onClick: () => (0, palette_library_1.movePalette)(palette.id, -1), ...(0, explain_1.explain)('Moves it one place up.', 'Starred ones stay above the rest.'), children: "[ UP ]" }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: controls_1.PLATE_MEDIUM, disabled: index === shown.length - 1 || shown[index + 1].starred !== palette.starred, "aria-label": `Move ${palette.name} down`, onClick: () => (0, palette_library_1.movePalette)(palette.id, 1), ...(0, explain_1.explain)('Moves it one place down.', 'Starred ones stay above the rest.'), children: "[ DOWN ]" }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: controls_1.PLATE_MEDIUM, "aria-label": `Rename ${palette.name}`, onClick: () => setRenaming({ id: palette.id, name: palette.name }), ...(0, explain_1.explain)('Gives it a new name; ENTER keeps it.', 'ESCAPE leaves the old name.'), children: "[ RENAME ]" }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: controls_1.PLATE_MEDIUM, "aria-label": `Delete ${palette.name}`, onClick: () => {
                                if (window.confirm(`Delete the palette ${palette.name}? This cannot be undone.`))
                                    (0, palette_library_1.deletePalette)(palette.id);
                            }, ...(0, explain_1.explain)('Deletes it from MY PALETTES, after asking.', 'The strip and your drawings keep their colours.'), children: "[ DELETE ]" })] }, palette.id))) }), (0, jsx_runtime_1.jsxs)("div", { className: "mt-1 flex flex-wrap items-center gap-x-1", children: [(0, jsx_runtime_1.jsx)("input", { "aria-label": "Name for the strip", placeholder: "NAME", maxLength: 32, value: stripName, onChange: (event) => setStripName(event.target.value), className: "w-32 border-line border-ink bg-paper px-1 text-key" }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: controls_1.PLATE_MEDIUM, disabled: strip.length === 0, "data-animate-keep-strip": true, onClick: () => {
                            (0, palette_library_1.keepPalette)(stripName, strip);
                            (0, palette_library_1.markUsed)(strip);
                            setStripName('');
                        }, ...(0, explain_1.explain)('Keeps the strip as it is now in MY PALETTES.', 'Kept in this browser; a new pixel project opens with it.'), children: "[ KEEP THE STRIP ]" })] }), (0, jsx_runtime_1.jsx)(Heading, { children: "STARTERS" }), (0, jsx_runtime_1.jsx)("div", { className: "flex flex-col gap-1", children: palette_starters_1.STARTER_PALETTES.map((starter) => ((0, jsx_runtime_1.jsxs)("div", { className: "flex items-center gap-x-1", children: [(0, jsx_runtime_1.jsxs)("button", { type: "button", className: controls_1.PLATE_MEDIUM, "data-animate-starter": starter.id, onClick: () => loadIntoStrip((0, palette_library_1.swatchesOf)(starter.colours), starter.name.toUpperCase()), ...(0, explain_1.explain)(`Loads ${starter.name}${starter.author ? `, by ${starter.author}` : ''}, into the strip (${starter.colours.length} colours).`, 'From Lospec. UNDO brings the old strip back.'), children: ["[ ", starter.name.toUpperCase(), " ]"] }), (0, jsx_runtime_1.jsx)(Strip, { swatches: (0, palette_library_1.swatchesOf)(starter.colours), label: starter.name })] }, starter.id))) }), (0, jsx_runtime_1.jsx)(Heading, { children: "FIND ONE" }), (0, jsx_runtime_1.jsxs)("div", { className: "flex flex-wrap items-center gap-x-1", children: [(0, jsx_runtime_1.jsx)("input", { "aria-label": "Lospec name or link, or coolors link", placeholder: "LOSPEC NAME OR LINK, OR COOLORS LINK", value: link, onChange: (event) => setLink(event.target.value), onKeyDown: (event) => {
                            if (event.key === 'Enter')
                                void fetchLink();
                        }, className: "min-w-0 flex-1 border-line border-ink bg-paper px-1 text-key" }), (0, jsx_runtime_1.jsxs)("button", { type: "button", className: controls_1.PLATE_MEDIUM, disabled: busy || link.trim() === '', "data-animate-palette-get": true, onClick: () => void fetchLink(), ...(0, explain_1.explain)('Gets that palette from Lospec, or reads the colours from a coolors link.', 'lospec.com has thousands, by name: "endesga 32", "sweetie 16".'), children: ["[ ", busy ? 'GETTING' : 'GET', " ]"] })] }), (0, jsx_runtime_1.jsxs)("div", { className: "mt-1 flex flex-wrap items-center gap-x-1", children: [(0, jsx_runtime_1.jsx)("button", { type: "button", className: controls_1.PLATE_MEDIUM, onClick: () => file.current?.click(), ...(0, explain_1.explain)('Picks the colours out of a picture of yours.', 'All in this browser: the picture is not sent anywhere.'), children: "[ FROM A PICTURE ]" }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: controls_1.PLATE_MEDIUM, "data-animate-palette-drawing": true, onClick: () => {
                            void drawingPixels().then((data) => show({ drawing: data }));
                        }, ...(0, explain_1.explain)('Picks out the colours this project uses.', 'Every drawing on every frame.'), children: "[ FROM THIS DRAWING ]" }), (0, jsx_runtime_1.jsx)("input", { ref: file, type: "file", accept: "image/*", className: "sr-only", tabIndex: -1, "aria-label": "Picture to pick a palette from", "data-animate-palette-picture": true, onChange: (event) => {
                            const chosen = event.target.files?.[0];
                            event.target.value = '';
                            if (chosen === undefined)
                                return;
                            void picturePixels(chosen).then((data) => {
                                if (data === null)
                                    engine.notify('THAT PICTURE COULD NOT BE READ', true);
                                else
                                    show({ picture: { url: URL.createObjectURL(chosen), data, name: chosen.name.replace(/\.[^.]+$/, '') } });
                            });
                        } })] }), (picture !== null || drawing !== null) && ((0, jsx_runtime_1.jsxs)("div", { role: "group", "aria-label": "How many colours", className: "mt-1 flex flex-wrap items-center gap-x-1", children: [(0, jsx_runtime_1.jsx)("span", { children: "HOW MANY" }), HOW_MANY.map((n) => ((0, jsx_runtime_1.jsxs)("button", { type: "button", className: howMany === n ? controls_1.PLATE_PRESSED : controls_1.PLATE_MEDIUM, "aria-pressed": howMany === n, "data-animate-how-many": n, onClick: () => setHowMany(n), ...(0, explain_1.explain)(`Picks at most ${n} colours.`, 'A picture with fewer colours gives exactly the ones it has.'), children: ["[ ", n, " ]"] }, n)))] })), found !== null && ((0, jsx_runtime_1.jsxs)("div", { className: "mt-2 flex gap-2 border-line border-ink p-2", "data-animate-found": found.swatches.length, children: [picture !== null && (0, jsx_runtime_1.jsx)("img", { src: picture.url, alt: "The picture the colours come from", className: "h-24 w-24 shrink-0 object-contain", style: { imageRendering: 'pixelated' } }), (0, jsx_runtime_1.jsxs)("div", { className: "flex min-w-0 flex-1 flex-col gap-1", children: [(0, jsx_runtime_1.jsxs)("span", { children: [found.from, ": ", found.swatches.length, " COLOURS"] }), (0, jsx_runtime_1.jsx)("div", { className: "grid grid-cols-8 gap-1", children: found.swatches.map((swatch) => ((0, jsx_runtime_1.jsx)("span", { title: swatch.name, className: "flex h-6 w-6 items-center justify-center border-line border-ink", style: { backgroundColor: swatch.colour, color: (0, colours_1.inkOn)(swatch.colour) } }, swatch.colour))) }), (0, jsx_runtime_1.jsxs)("div", { className: "flex flex-wrap items-center gap-x-1", children: [(0, jsx_runtime_1.jsx)("button", { type: "button", className: controls_1.PLATE_MEDIUM, "data-animate-found-use": true, onClick: () => loadIntoStrip(found.swatches, found.from), ...(0, explain_1.explain)('Loads these colours into the strip.', 'UNDO brings the old strip back.'), children: "[ USE ]" }), (0, jsx_runtime_1.jsx)("input", { "aria-label": "Name to keep it under", maxLength: 32, value: foundName, onChange: (event) => setTypedName(event.target.value), className: "w-32 border-line border-ink bg-paper px-1 text-key" }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: controls_1.PLATE_MEDIUM, "data-animate-found-keep": true, onClick: () => {
                                            (0, palette_library_1.keepPalette)(foundName, found.swatches);
                                            engine.notify(`KEPT ${foundName.toUpperCase() || 'IT'} IN MY PALETTES`);
                                        }, ...(0, explain_1.explain)('Keeps these colours in MY PALETTES under that name.', 'Kept in this browser.'), children: "[ KEEP ]" })] })] })] }))] }));
}
