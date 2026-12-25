"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BODY = void 0;
exports.showClay = showClay;
exports.solidAt = solidAt;
exports.drawClay = drawClay;
const engine_1 = require("../engine");
const layers_1 = require("../seeing/layers");
const cycle_1 = require("./cycle");
const darkweb_1 = require("./darkweb");
const rails_1 = require("./rails");
/**
 * THE WEB AS CLAY (Luke, 2026-12-22, of how the web should be drawn where it is the story: "A: dull solid body"; of how much:
 * "sometimes like in the dark ages etc, presented as shown"; and the same evening, of finer things laid over the map: "too messy
 * visually"). The dark layer (`darkweb.ts`) as one quiet, dull, round body with a lit side and a shaded one and nothing else on it:
 * no speckle, and the dark between it left empty. Only in the dark ages (`CLAY`): it comes up at the knots as the opening's last
 * colours go and runs out along the threads; as the first suns light, it draws back along the threads into its knots and is gone, and the filaments
 * (`darkmatter.ts`), drawn after it and only beside it, are what is left. They stay to the end of the hour (his choice).
 *
 * SWITCHED OFF as it ships (Luke, the same day, on seeing its pictures: "i think the clay should be kept as a visual layer that is switched off"): a layer that
 * wants it asks for it with `showClay`, a picture at a time.
 *
 * Nothing of it is kept from one picture to the next but how far it has come up after a jump: at rest and dragged it is the same
 * picture. Its height is worked out at knots a little apart and run straight between them, and cells are looked at only where there is some.
 */
/**
 * Whether the picture about to be drawn has it, for a layer to say before it, and `false` after it, so that no other picture does (as `seeThrough` sets the way
 * of seeing, `seeing/looking.ts`). Switched on in the dark ages it is there after a second or so: no picture stops to make its shape.
 */
function showClay(on) {
    darkweb_1.SIGNS.clay = on;
}
/** How much of the web is clay at a moment, 0 to 1. */
function solidAt(f) {
    if (f <= darkweb_1.CLAY.from || f >= darkweb_1.CLAY.gone)
        return 0;
    return f < darkweb_1.CLAY.full ? (0, cycle_1.ease)((f - darkweb_1.CLAY.from) / (darkweb_1.CLAY.full - darkweb_1.CLAY.from)) : f <= darkweb_1.CLAY.hold ? 1 : 1 - (0, cycle_1.ease)((f - darkweb_1.CLAY.hold) / (darkweb_1.CLAY.gone - darkweb_1.CLAY.hold));
}
/**
 * `least`: how thick the web must be to be body when all of it is (a logarithm). `round`: how round its sides are. `tones`: in how many steps it is shaded (so many, and undithered, that near in too it is smooth: forty showed as the lines of a map); `bright`: how far up them its light goes.
 * `apart`: how far apart the knots may be, in squares of the layer (over about one, its thinnest threads grow corners).
 */
exports.BODY = { least: 0.27, round: 1.05, tones: 160, bright: 1.057, apart: 1.05 };
/** Under this much of it, it can wait for its shape to be made a slice a picture; by how much a picture it comes up once there is one, after a jump; and how many layers off a moment's own may still stand for it. */
const WAITS = { under: 0.1, rises: 0.05, near: 20 };
const BLACK = (0, engine_1.pixel)(0, 0, 0);
const luma = (p) => 0.3 * (p & 255) + 0.59 * ((p >>> 8) & 255) + 0.11 * ((p >>> 16) & 255);
let inks = { palette: null, ground: -1, of: new Uint32Array(0), coat: 0 };
/** Its shades, the darkest first. `coat`: gas as bright as this or less, not yet burning, lies in it and is not seen; what shines is. */
function inksOf(palette, ground) {
    if (inks.palette === palette && inks.ground === ground && inks.of.length === exports.BODY.tones)
        return inks;
    const ash = (0, engine_1.dye)(palette, 'ash');
    const pale = (0, engine_1.dye)(palette, 'sepia-paper');
    const main = [(0, engine_1.mix)(ground, BLACK, 0.8), (0, engine_1.mix)(ground, BLACK, 0.25), (0, engine_1.mix)(ground, ash, 0.14), (0, engine_1.mix)(ground, ash, 0.27), (0, engine_1.mix)(ground, ash, 0.42), (0, engine_1.mix)(ground, ash, 0.6), (0, engine_1.mix)(ground, (0, engine_1.mix)(ash, pale, 0.45), 0.72), (0, engine_1.mix)(ground, pale, 0.78)];
    const of = new Uint32Array(exports.BODY.tones);
    for (let t = 0; t < exports.BODY.tones; t += 1) {
        const at = (t / (exports.BODY.tones - 1)) * (main.length - 1);
        const n = Math.min(main.length - 2, Math.floor(at));
        of[t] = (0, engine_1.mix)(main[n], main[n + 1], at - n);
    }
    inks = { palette, ground, of, coat: luma((0, engine_1.mix)(BLACK, (0, engine_1.dye)(palette, 'light-blue'), 0.75)) };
    return inks;
}
const RISEN = new WeakMap();
/** The layer as it is between two of its moments; it along one row of the screen; each knot's place in that and its four shares of it. */
const field = new Float32Array(rails_1.GW * rails_1.GH);
let column = new Float32Array(0);
let places = new Int32Array(0);
let shares = new Float32Array(0);
/** The height at four rows of knots: the one above the strip being drawn, its head, its foot, the one below. */
let rows = [];
/**
 * The clay, laid under the filaments. `there`: how much of it this zoom shows. `floor`: the opening's own bare floor while its colours thin: then it comes
 * in only where they have already gone, so that not one of their cells is touched (`only`). Returns the cells it is seen in.
 */
function drawClay(pixels, w, h, view, cycle, rails, palette, ground, there, only, floor) {
    // (Its light and its warmth are none: it isn't in GASES or HEAT. A little before it first shows its shape is begun, so that no picture has to wait for it.)
    if (!darkweb_1.SIGNS.clay || layers_1.SEEING.layer === 'gases' || layers_1.SEEING.layer === 'heat' || rails.f < darkweb_1.CLAY.from - 0.01 || rails.f >= darkweb_1.CLAY.gone)
        return 0;
    const aim = solidAt(rails.f) * there;
    let risen = RISEN.get(cycle);
    if (risen === undefined)
        RISEN.set(cycle, (risen = { tick: NaN, layer: null, now: 1 }));
    if (view.tick !== risen.tick) {
        // (Only a sky's very first picture, a page opened in the dark ages, makes its shape at once: later, a jump into them or its switch must not stop the picture.)
        const layer = (0, darkweb_1.layerOf)(cycle, rails, aim < WAITS.under || ((view.tick ?? 0) > 1 && !(0, darkweb_1.hasLayers)(cycle)));
        // (After a jump the layer may still be one with no shape for it, or with that of quite another moment: then none, until its own is made.)
        const has = layer !== null && layer.now.top > 0 && Math.abs(layer.now.notch - rails.f * darkweb_1.NOTCHES) < WAITS.near && (layer.was === null || layer.now.notch - layer.was.notch <= darkweb_1.PAIR);
        Object.assign(risen, { tick: view.tick, layer: has ? layer : null, now: has ? Math.min(1, risen.now + WAITS.rises) : 0 });
    }
    const { layer } = risen;
    const solid = aim * risen.now;
    if (layer === null || solid <= 0)
        return 0;
    const { now, over } = layer;
    const was = layer.was !== null && layer.was.top > 0 ? layer.was : now;
    const top = now.top * over + was.top * (1 - over);
    // Coming, it comes up at the knots first and runs out along the threads; going, it goes back the way it came.
    const least = top + (exports.BODY.least - top) * Math.sqrt(solid);
    const { of: tones, coat } = inksOf(palette, ground);
    const most = tones.length - 1;
    const shades = most * exports.BODY.bright;
    const [toX, toY] = [rails_1.GW / rails_1.W, rails_1.GH / rails_1.H];
    const step = toX / view.s;
    let apart = 8;
    while (apart > 1 && apart * step > exports.BODY.apart)
        apart /= 2;
    // (One knot more on each side, for the slopes: the knot at a cell's column `n * apart` is `n + 1`.)
    const blocks = Math.ceil(w / apart);
    const knots = blocks + 3;
    const fromX = (view.cx + (0.5 - w / 2) / view.s) * toX - 0.5;
    const first = Math.floor(fromX - step * apart) - 1;
    const across = Math.floor(fromX + step * apart * (knots - 2)) + 3 - first;
    if (column.length < across)
        column = new Float32Array(across);
    if (places.length < knots) {
        places = new Int32Array(knots);
        shares = new Float32Array(knots * 4);
        rows = [0, 1, 2, 3].map(() => new Float32Array(knots));
    }
    const c = new Float64Array(4);
    for (let n = 0; n < knots; n += 1) {
        const g = fromX + step * apart * (n - 1) - first;
        places[n] = Math.floor(g) - 1;
        (0, darkweb_1.curve)(g - Math.floor(g), c);
        for (let j = 0; j < 4; j += 1)
            shares[n * 4 + j] = c[j];
    }
    const [mine, theirs] = [over, 1 - over];
    const [tall, old] = [now.tall, was.tall];
    for (let i = 0; i < field.length; i += 1)
        field[i] = tall[i] * mine + old[i] * theirs - least;
    const rowAt = (y, up) => {
        const gy = (view.cy + (y + 0.5 - h / 2) / view.s) * toY - 0.5;
        const iy = Math.floor(gy);
        (0, darkweb_1.curve)(gy - iy, c);
        const [c0, c1, c2, c3] = c;
        const [r0, r1, r2, r3] = [-1, 0, 1, 2].map((j) => ((iy + j) & (rails_1.GH - 1)) * rails_1.GW);
        for (let q = 0; q < across; q += 1) {
            const x = (first + q) & (rails_1.GW - 1);
            column[q] = field[r0 + x] * c0 + field[r1 + x] * c1 + field[r2 + x] * c2 + field[r3 + x] * c3;
        }
        for (let n = 0, k = 0; n < knots; n += 1, k += 4) {
            const q = places[n];
            up[n] = column[q] * shares[k] + column[q + 1] * shares[k + 1] + column[q + 2] * shares[k + 2] + column[q + 3] * shares[k + 3];
        }
    };
    let lit = 0;
    for (let r = 0; r < 4; r += 1)
        rowAt((r - 1) * apart, rows[r]);
    // (A slope from a knot's two neighbours, in thickness a square.)
    const by = 1 / (2 * apart * step);
    for (let strip = 0; strip < h; strip += apart) {
        if (strip > 0) {
            const spare = rows.shift();
            rowAt(strip + 2 * apart, spare);
            rows.push(spare);
        }
        const [above, head, foot, below] = rows;
        const down = Math.min(h - strip, apart);
        for (let n = 0; n < blocks; n += 1) {
            const m = n + 1;
            const up00 = head[m];
            const up01 = head[m + 1];
            const up10 = foot[m];
            const up11 = foot[m + 1];
            if (up00 <= 0 && up01 <= 0 && up10 <= 0 && up11 <= 0)
                continue;
            const slope00 = (up01 - head[m - 1]) * by;
            const slope01 = (head[m + 2] - up00) * by;
            const slope10 = (up11 - foot[m - 1]) * by;
            const slope11 = (foot[m + 2] - up10) * by;
            const fall00 = (up10 - above[m]) * by;
            const fall01 = (up11 - above[m + 1]) * by;
            const fall10 = (below[m] - up00) * by;
            const fall11 = (below[m + 1] - up01) * by;
            const from = n * apart;
            const many = Math.min(w - from, apart);
            for (let j = 0; j < down; j += 1) {
                const b = j / apart;
                const a = 1 - b;
                let up = up00 * a + up10 * b;
                let slope = slope00 * a + slope10 * b;
                let fall = fall00 * a + fall10 * b;
                const goUp = (up01 * a + up11 * b - up) / apart;
                const goSlope = (slope01 * a + slope11 * b - slope) / apart;
                const goFall = (fall01 * a + fall11 * b - fall) / apart;
                const row = (strip + j) * w + from;
                for (let i = row; i < row + many; i += 1, up += goUp, slope += goSlope, fall += goFall) {
                    if (up <= 0)
                        continue;
                    const had = pixels[i];
                    if (had !== 0 && had !== ground && had !== floor && (only || luma(had) > coat))
                        continue;
                    // Its height is the root of how far it is over the least, so that its sides stand straight up at its edge and it is round, like a drop.
                    const lean = exports.BODY.round / (Math.sqrt(up) + 0.05);
                    const nx = -slope * lean;
                    const ny = -fall * lean;
                    const flat = 1 / Math.sqrt(nx * nx + ny * ny + 1);
                    const faces = (0.55 - 0.56 * nx - 0.62 * ny) * flat;
                    // The side it is lit on, a little light from all round, its heights paler and its edge a little darker.
                    const light = 0.08 + (faces > 0 ? 0.84 * faces : 0) + 0.1 * (up < 1.4 ? up : 1.4) + 0.08 * flat;
                    pixels[i] = tones[Math.min(most, Math.max(0, light * shades + 0.5)) | 0];
                    lit += 1;
                }
            }
        }
    }
    return lit;
}
