"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.LEAST_LEFT = exports.MARKS = exports.KINDS = void 0;
exports.colourRows = colourRows;
exports.keyRows = keyRows;
const home_switch_1 = require("./home-switch");
/** The three kinds of galaxy, by how big they are drawn. (Counted over 20 cycles: about 51% dwarfs, 40% spirals, 10% giants, dwarfs the most in every one.) */
exports.KINDS = [
    { id: 'dwarf', word: 'DWARF', says: 'A SMALL GALAXY, NO HEART; THE MOST COMMON', sample: 'kind', size: 1 },
    { id: 'spiral', word: 'SPIRAL', says: 'ARMS ROUND A HEART', sample: 'kind', size: 2 },
    { id: 'giant', word: 'GIANT', says: 'THE BIGGEST, WITH A HEAVY HEART', sample: 'kind', size: 3 },
];
const HOME_ROW = { id: 'home', word: 'HOME', says: 'YOUR GALAXY: TWO DOTTED RINGS AND ITS NAME', sample: 'ring', size: 2 };
/** The marks that sit round a galaxy and in it. The ANCHOR ring and the UNCHARTED hatch are added by GALAXY MEANING M9 when the map draws them. */
exports.MARKS = [
    ...(home_switch_1.HOME.on ? [HOME_ROW] : []),
    { id: 'visited', word: 'BEEN THERE', says: 'FOUR FAINT CORNER TICKS', sample: 'ticks' },
    { id: 'hole', word: 'BLACK HOLE', says: 'A DARK DISC THAT TAKES WHAT COMES NEAR', sample: 'disc' },
];
/** Under this much left there is no galaxy to see: the least any has is 11% (counted over 20 cycles: THE LONG RED GLOW, 2026-12-22; a hole takes it first). */
exports.LEAST_LEFT = 0.1;
/** The colour rows, fresh first to the red glow last, from the ramp's own stops that a galaxy reaches (any length: the ends are named, the rest are a share). */
function colourRows(ramp) {
    return ramp
        .filter((stop) => stop.p >= exports.LEAST_LEFT)
        .map((stop, i, all) => ({
        id: `ramp-${i}`,
        word: i === 0 ? 'FRESH' : i === all.length - 1 ? 'RED GLOW' : `${Math.round(stop.p * 100)}% LEFT`,
        says: i === 0 ? 'ALL ITS FUEL LEFT' : i === all.length - 1 ? 'OLD: ITS SMALL RED SUNS STILL BURN' : 'WHAT IT HAS LEFT',
        sample: 'disc',
        ink: stop.name,
    }));
}
/** The whole card, in order: kinds, then colours, then marks. The colours are NATURAL's: looked at through another way of seeing (`natural` false) the card says so. */
function keyRows(ramp, natural = true) {
    return [
        { title: 'KINDS', rows: [...exports.KINDS] },
        { title: natural ? 'COLOUR: WHAT IT HAS LEFT' : 'COLOUR, WHEN SEEN IN NATURAL: WHAT IT HAS LEFT', rows: colourRows(ramp) },
        { title: 'MARKS', rows: [...exports.MARKS] },
    ];
}
