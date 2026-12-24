"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.baseFrom = exports.shownIn = void 0;
exports.shownFigure = shownFigure;
exports.readRow = readRow;
exports.sum = sum;
exports.readTyped = readTyped;
/**
 * BODY EDITOR B5 (OMEGA-STRUCTURE's BODY-EDITOR.md, "THE CARD"; Universe Sandbox's typed values): what a number typed on the
 * EDIT card means. A number (`2.5`, `5,000`, `1e3`), a sum (`3*4+1`), a change to what is there (`*2`, `/3`, `+1`, and `-1`
 * on a row that can't go under 0), and a unit (`300 earths`, `0.5 jupiters`, `40 c`). Held inside the row's range, with a
 * word why. Numbers and words only: no sky code, no page code.
 */
/** A number as a unit reads it, and back to the row's own. */
const shownIn = (unit, base) => base * unit.per + (unit.plus ?? 0);
exports.shownIn = shownIn;
const baseFrom = (unit, shown) => (shown - (unit.plus ?? 0)) / unit.per;
exports.baseFrom = baseFrom;
/** A converted number as the card prints it: about three figures, very small and very large by a power of ten. */
function shownFigure(value) {
    if (!Number.isFinite(value))
        return '—';
    const size = Math.abs(value);
    if (size !== 0 && (size < 0.001 || size >= 1e6))
        return value.toExponential(2);
    const places = size >= 100 ? 0 : size >= 10 ? 1 : size >= 1 ? 2 : size >= 0.01 || size === 0 ? 3 : 4;
    const [whole, part] = value.toFixed(places).split('.');
    const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return part === undefined ? grouped : `${grouped}.${part}`;
}
/** The row's number and unit in the unit picked (its own: exactly as the sky's card has them). */
function readRow(row, at) {
    const unit = row.units?.[at] ?? row.units?.[0] ?? null;
    if (unit === null)
        return { text: row.text, unit: null };
    const own = unit.per === 1 && unit.plus === undefined;
    return { text: own || !Number.isFinite(row.value) ? row.text : shownFigure((0, exports.shownIn)(unit, row.value)), unit };
}
/** Other ways a unit is typed, each with how many of the unit one of them is. */
const SAID = {
    SUNS: [['suns'], ['sun']],
    "SUN'S": [["sun's"], ['suns'], ['sun']],
    JUPITERS: [['jupiters'], ['jupiter'], ['jup']],
    EARTHS: [['earths'], ['earth']],
    MOONS: [['moons'], ['moon']],
    KM: [['km']],
    AU: [['au']],
    'MILLION KM': [['million km'], ['mkm'], ['km', 1e-6]],
    'KM/S': [['km/s'], ['kms']],
    'MILES/S': [['miles/s'], ['mi/s']],
    'AU/YEAR': [['au/year'], ['au/y']],
    K: [['kelvin'], ['k']],
    '°C': [['celsius'], ['°c'], ['c']],
    YEARS: [['years'], ['year'], ['yrs'], ['yr'], ['y']],
    DAYS: [['days'], ['day'], ['d']],
    HOURS: [['hours'], ['hour'], ['hrs'], ['hr'], ['h']],
    'TURNS/MIN': [['turns/min'], ['turns'], ['rpm']],
    'G/CM3': [['g/cm3'], ['g/cm³']],
    'KG/M3': [['kg/m3']],
    DEG: [['degrees'], ['deg'], ['°']],
    '%': [['%']],
};
/** A row without a unit list still takes its own unit's word. */
const unitsOf = (row) => row.units ?? (row.unit === '' ? [] : [{ word: row.unit, per: 1, what: '' }]);
/** The typed unit at the end of `text`, if any: the rest, the unit, and how many of it one typed one is. */
function takeUnit(text, row) {
    let best = null;
    for (const unit of unitsOf(row)) {
        for (const [said, times] of SAID[unit.word] ?? [[unit.word.toLowerCase()]]) {
            if (!text.endsWith(said) || (best !== null && said.length <= best.length))
                continue;
            const rest = text.slice(0, -said.length);
            // A unit of letters stands apart from letters before it (`300earths` is fine, `300bears` is not).
            if (/[a-z]$/.test(rest) && /^[a-z]/.test(said))
                continue;
            best = { rest: rest.trim(), unit, times: times ?? 1, length: said.length };
        }
    }
    return best === null ? { rest: text, unit: null, times: 1 } : best;
}
/** `3*4+1`, `(2+3)/5`, `1e3`: a sum worked out, or NaN when it is not one. */
function sum(text) {
    const words = text.match(/\d+(?:\.\d*)?(?:e[+-]?\d+)?|\.\d+(?:e[+-]?\d+)?|[-+*/()]|\S/g) ?? [];
    let at = 0;
    const value = () => {
        const word = words[at++];
        if (word === '-')
            return -value();
        if (word === '+')
            return value();
        if (word === '(') {
            const inside = terms();
            return words[at++] === ')' ? inside : Number.NaN;
        }
        return word !== undefined && /^[\d.]/.test(word) ? Number(word) : Number.NaN;
    };
    const factors = () => {
        let out = value();
        while (words[at] === '*' || words[at] === '/')
            out = words[at++] === '*' ? out * value() : out / value();
        return out;
    };
    const terms = () => {
        let out = factors();
        while (words[at] === '+' || words[at] === '-')
            out = words[at++] === '+' ? out + factors() : out - factors();
        return out;
    };
    if (words.length === 0 || words.length > 40)
        return Number.NaN;
    const out = terms();
    return at === words.length ? out : Number.NaN;
}
/** `text`, typed on `row` while it reads in unit number `at`. */
function readTyped(text, row, at) {
    let rest = text.trim().toLowerCase().replace(/(\d),(?=\d{3})/g, '$1').replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-');
    if (rest === '')
        return {};
    const list = unitsOf(row);
    const reading = list[at] ?? list[0] ?? { word: '', per: 1, what: '' };
    const took = takeUnit(rest, row);
    rest = took.rest;
    const typed = took.unit ?? reading;
    const lead = /^(\*=?|x|\/=?|\+=?|-=|-)/.exec(rest)?.[1] ?? '';
    // A `-` alone takes away only where the number itself can't be under 0; else it is a negative number.
    const change = lead === '' || (lead === '-' && row.min < 0) ? '' : lead[0] === 'x' ? '*' : lead[0];
    const amount = sum(change === '' ? rest : rest.slice(lead.length)) * (change === '*' || change === '/' ? 1 : took.times);
    if (!Number.isFinite(amount))
        return { why: 'NOT A NUMBER' };
    const now = (0, exports.shownIn)(reading, row.value);
    let value;
    // A factor is of the number on the screen (in the unit named, when one is); an amount added is in the unit typed.
    if (change === '*')
        value = (0, exports.baseFrom)(typed, (0, exports.shownIn)(typed, row.value) * amount);
    else if (change === '/')
        value = (0, exports.baseFrom)(typed, (0, exports.shownIn)(typed, row.value) / amount);
    else if (change !== '')
        value = took.unit === null ? (0, exports.baseFrom)(reading, now + (change === '+' ? amount : -amount)) : row.value + ((change === '+' ? amount : -amount) / typed.per);
    else
        value = (0, exports.baseFrom)(typed, amount);
    if (!Number.isFinite(value))
        return { why: 'NOT A NUMBER' };
    const bound = value > row.max ? row.max : value < row.min ? row.min : null;
    if (bound !== null)
        return { value: bound, why: `${value > row.max ? 'MOST' : 'LEAST'} IS ${shownFigure((0, exports.shownIn)(reading, bound))}${reading.word === '' ? '' : ` ${reading.word}`}` };
    return { value: row.kind === 'count' ? Math.round(value) : value };
}
