"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TAG_COLOURS = exports.LABEL_COLOURS = exports.PIXEL_AXIS = exports.PIXEL_TILE_GRID = exports.PIXEL_GRID = exports.PIXEL_CHECKER = exports.SAFE_AREA = exports.SELECTION_INK = exports.FILL_PREVIEW = exports.CLOSURE_COLOUR = exports.ROUGH_TINT = exports.ONION_NEXT = exports.ONION_PREV = exports.DEFAULT_BACKGROUND = exports.DEFAULT_INK = exports.DEFAULT_PALETTE = void 0;
exports.readPalette = readPalette;
exports.inkOn = inkOn;
/** The starting palette: the site's dyes, plus the greys and skin-neutral tones a figure needs. A person's own swatches replace these. */
exports.DEFAULT_PALETTE = [
    { name: 'BLACK', colour: '#000000' },
    { name: 'NIGROSINE', colour: '#1a1525' },
    { name: 'ASH', colour: '#3d3c44' },
    { name: 'GREY', colour: '#8c8b93' },
    { name: 'WHITE', colour: '#ffffff' },
    { name: 'ROYAL', colour: '#1d3ca6' },
    { name: 'DAFFODIL', colour: '#fff000' },
    { name: 'FLAVINE', colour: '#e1ff00' },
    { name: 'PINK', colour: '#ff00a0' },
    { name: 'ROSE', colour: '#e6004c' },
    { name: 'EMERALD', colour: '#28c745' },
    { name: 'CANDY', colour: '#ffb7e6' },
    { name: 'SALMON', colour: '#ff9da2' },
    { name: 'TANGERINE', colour: '#ff9368' },
    { name: 'MINT', colour: '#67dca9' },
    { name: 'ORCHID', colour: '#b149aa' },
];
exports.DEFAULT_INK = '#000000';
exports.DEFAULT_BACKGROUND = '#ffffff';
exports.ONION_PREV = '#e6004c';
exports.ONION_NEXT = '#28c745';
/** Rough's blue wash. */
exports.ROUGH_TINT = '#1d3ca6';
/** The closures' helper lines: cyan, because nothing else on the sheet is. */
exports.CLOSURE_COLOUR = '#00e5ff';
/** The fill's hover preview. */
exports.FILL_PREVIEW = '#ff00a0';
/** The selection's outline over any drawing. */
exports.SELECTION_INK = '#ff00a0';
exports.SAFE_AREA = '#1d3ca6';
/** PIXEL MODE: the see-through checkerboard behind a pixel sheet (two greys, as every pixel editor shows it). */
exports.PIXEL_CHECKER = ['#c8c8c8', '#9c9c9c'];
/** The pixel grid and the tile grid over a pixel sheet, and the cursor's box. */
exports.PIXEL_GRID = 'rgba(0, 0, 0, 0.18)';
exports.PIXEL_TILE_GRID = 'rgba(29, 60, 166, 0.7)';
/** SYMMETRY's mirror lines: dotted, magenta like the selection, so they read over the tile grid. */
exports.PIXEL_AXIS = '#ff00a0';
/** The labels offered on a layer row. */
exports.LABEL_COLOURS = ['#e6004c', '#ff9368', '#fff000', '#28c745', '#1d3ca6', '#b149aa', '#ff00a0', '#8c8b93'];
/** The built-in tags' chips. */
exports.TAG_COLOURS = {
    figure: '#ff9368',
    ink: '#8c8b93',
    rough: '#67dca9',
    shade: '#b149aa',
    background: '#c5ff3f',
    reference: '#ffb7e6',
    fx: '#ff00a0',
    notes: '#fff000',
};
/** A palette read from a file: named swatches of plain colours, or null if it isn't one. */
function readPalette(text) {
    let raw;
    try {
        raw = JSON.parse(text);
    }
    catch {
        return null;
    }
    const list = raw?.swatches;
    if (!Array.isArray(list))
        return null;
    const swatches = list.filter((s) => typeof s?.colour === 'string' && /^#[0-9a-fA-F]{6}$/.test(s.colour)).map((s) => ({ name: String(s.name ?? s.colour).slice(0, 24), colour: s.colour.toLowerCase() }));
    return swatches.length > 0 ? swatches : null;
}
/** A readable colour for words on a chip of this colour: black or white, whichever has more contrast. */
function inkOn(hex) {
    const n = parseInt(hex.replace('#', ''), 16);
    const channel = (shift) => {
        const v = ((n >> shift) & 255) / 255;
        return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    };
    const light = 0.2126 * channel(16) + 0.7152 * channel(8) + 0.0722 * channel(0);
    return light > 0.179 ? '#000000' : '#ffffff';
}
