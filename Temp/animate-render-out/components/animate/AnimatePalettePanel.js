'use client';
"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = AnimatePalettePanel;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const colours_1 = require("../../lib/animate/colours");
const engine_1 = require("../../lib/animate/engine");
const palette_formats_1 = require("../../lib/animate/palette-formats");
const palette_library_1 = require("../../lib/animate/palette-library");
const project_file_1 = require("../../lib/animate/project-file");
const AnimatePaletteLibrary_1 = __importDefault(require("./AnimatePaletteLibrary"));
const store_1 = require("../../lib/animate/store");
const controls_1 = require("../../lib/ui/controls");
const AnimatePanels_1 = require("./AnimatePanels");
const explain_1 = require("../../lib/ui/explain");
/** The palette file kinds SAVE AS writes: Aseprite, GIMP and Lospec read .gpl, .hex and .pal; Paint.NET reads .txt; .json is ANIMATE's own. */
const SAVE_KINDS = [
    { ext: '.gpl', write: palette_formats_1.writeGpl, what: 'a GIMP palette, which Aseprite, Krita and GIMP open' },
    { ext: '.hex', write: (_, swatches) => (0, palette_formats_1.writeHex)(swatches), what: 'a list of colour codes, as Lospec gives them' },
    { ext: '.pal', write: (_, swatches) => (0, palette_formats_1.writePal)(swatches), what: 'a JASC palette, which Aseprite and many older programs open' },
    { ext: '.txt', write: (_, swatches) => (0, palette_formats_1.writePaintNet)(swatches), what: 'a Paint.NET palette' },
    { ext: '.json', write: (_, swatches) => JSON.stringify({ animatePalette: 1, swatches }, null, 2), what: "ANIMATE's own palette file" },
];
/** Any colour at all, the palette, and carrying a palette between projects as a file. The pop-up has the swatches; this is the rest. */
function AnimatePalettePanel() {
    const colour = (0, store_1.useStudio)((state) => state.colour);
    const palette = (0, store_1.useStudio)((state) => state.project.palette);
    const file = (0, react_1.useRef)(null);
    const has = palette.some((swatch) => swatch.colour === colour);
    const engine = (0, engine_1.getEngine)();
    return ((0, jsx_runtime_1.jsxs)(AnimatePanels_1.AnimatePanelFrame, { title: "COLOURS", wide: true, children: [(0, jsx_runtime_1.jsxs)("label", { className: "mb-2 flex items-center gap-2 text-title", children: [(0, jsx_runtime_1.jsx)("span", { children: "ANY COLOUR" }), (0, jsx_runtime_1.jsx)("input", { type: "color", "aria-label": "Colour", value: colour, onChange: (event) => store_1.useStudio.setState({ colour: event.target.value }), className: "h-10 w-16 cursor-pointer border-line border-ink bg-paper p-0" })] }), (0, jsx_runtime_1.jsx)("div", { role: "group", "aria-label": "Palette", className: "mb-2 grid grid-cols-8 gap-1", children: palette.map((swatch) => ((0, jsx_runtime_1.jsx)("button", { type: "button", "aria-label": swatch.name, "aria-pressed": colour === swatch.colour, title: swatch.name, ...(0, explain_1.explain)(`Takes up the colour ${swatch.name.toLowerCase()}.`, 'These squares are the palette of this project.'), className: "flex h-9 w-9 cursor-pointer items-center justify-center border-line border-ink text-key", style: { backgroundColor: swatch.colour, color: (0, colours_1.inkOn)(swatch.colour) }, onClick: () => store_1.useStudio.setState({ colour: swatch.colour }), children: colour === swatch.colour ? 'x' : '' }, swatch.name))) }), (0, jsx_runtime_1.jsxs)("div", { role: "group", "aria-label": "Palette keys", className: "flex flex-wrap gap-x-1", children: [(0, jsx_runtime_1.jsx)("button", { type: "button", className: controls_1.PLATE_MEDIUM, disabled: has, "aria-label": "Keep this colour in the palette", ...(0, explain_1.explain)('Adds the colour you have now to the palette.', 'Greyed out if it is already there.'), onClick: () => engine.edit('PALETTE', (project) => ({ ...project, palette: [...project.palette, { name: colour.toUpperCase(), colour }] })), children: "[ KEEP IT ]" }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: controls_1.PLATE_MEDIUM, disabled: !has, "aria-label": "Take this colour out of the palette", ...(0, explain_1.explain)('Takes the colour you have now out of the palette.', 'Greyed out if it is not in it. UNDO brings it back.'), onClick: () => engine.edit('PALETTE', (project) => ({ ...project, palette: project.palette.filter((swatch) => swatch.colour !== colour) })), children: "[ DROP IT ]" }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: controls_1.PLATE_MEDIUM, "aria-label": "Load a palette file", onClick: () => file.current?.click(), ...(0, explain_1.explain)('Loads a palette file (.gpl, .hex, .pal, .txt or .json) in place of the whole strip.', 'UNDO brings the old palette back.'), children: "[ LOAD ]" })] }), (0, jsx_runtime_1.jsxs)("div", { role: "group", "aria-label": "Save the palette as a file", className: "mt-1 flex flex-wrap items-center gap-x-1", children: [(0, jsx_runtime_1.jsx)("span", { children: "SAVE AS" }), SAVE_KINDS.map((kind) => ((0, jsx_runtime_1.jsxs)("button", { type: "button", className: controls_1.PLATE_MEDIUM, "aria-label": `Save the palette as ${kind.ext}`, ...(0, explain_1.explain)(`Saves the strip as ${kind.what} (palette${kind.ext}), where you choose.`, 'For carrying these colours to another project or program.'), onClick: () => void (0, project_file_1.saveBlobAs)(new Blob([kind.write(engine.project.name, palette)], { type: kind.ext === '.json' ? 'application/json' : 'text/plain' }), `palette${kind.ext}`, 'Palette', [kind.ext]), children: ["[ ", kind.ext.slice(1).toUpperCase(), " ]"] }, kind.ext))), (0, jsx_runtime_1.jsx)("input", { ref: file, type: "file", accept: ".json,.gpl,.hex,.pal,.txt", className: "sr-only", tabIndex: -1, "aria-label": "Palette file", onChange: (event) => {
                            const chosen = event.target.files?.[0];
                            event.target.value = '';
                            if (chosen === undefined)
                                return;
                            void chosen.text().then((text) => {
                                const swatches = chosen.name.toLowerCase().endsWith('.json') ? (0, colours_1.readPalette)(text) : (0, palette_formats_1.readPaletteFile)(chosen.name, text);
                                if (swatches === null)
                                    engine.notify('THAT IS NOT A PALETTE FILE', true);
                                else {
                                    engine.edit('PALETTE', (project) => ({ ...project, palette: swatches }));
                                    (0, palette_library_1.markUsed)(swatches);
                                }
                            });
                        } })] }), (0, jsx_runtime_1.jsx)(AnimatePaletteLibrary_1.default, {})] }));
}
