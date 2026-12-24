"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CLEAR = exports.WORDS = void 0;
exports.wayTo = wayTo;
exports.lightWay = lightWay;
exports.drawLightWay = drawLightWay;
const engine_1 = require("../engine");
const cosmology_1 = require("./cosmology");
const lift_1 = require("./lift");
const map_marks_1 = require("./map-marks");
const map_words_1 = require("./map-words");
const places_1 = require("./places");
const rails_1 = require("./rails");
const readout_1 = require("./readout");
const sim_1 = require("./sim");
const width_words_1 = require("./width-words");
/**
 * THE WAY TO THE LIGHT (docs/lanes/home-off/FEEDBACK.md, 2026-12-22): with HOME switched off, somebody rolled in on an empty part of
 * the web had a black screen and nothing to say where to go. So HOME's dotted line at the screen's edge points to the nearest lit
 * galaxy instead, with what it is and how far beside it; before any is lit, to the nearest thread. It stands while nothing lit is on
 * the screen, and goes when something is. A dotted line and type, in the theme's moon-ink: no drawing (art.md).
 *
 * Luke has poor eyesight: the letters are never under `WORDS.tall` (but in a window too narrow for them), and they keep off the screen's middle, the pointer and what
 * the hover says beside it, the black holes, the bars, the ruler, and the corner's label.
 */
/** Screen pixels. `tall`: the least a letter is; `gap`: between the line, the words and each other. */
exports.WORDS = { tall: 24, gap: 12 };
/**
 * Screen pixels kept clear along the sides, past the bars: `side` everywhere, `ruler` on the right (the page's ruler), `label` where the
 * corner's label is, `wide` across (at the foot, the `dock` right of it; along the top in SANDBOX, with `strip` for its strip at the foot). They are the page's, laid over the sky: the engine is not told of them.
 */
exports.CLEAR = { side: 16, ruler: 172, label: 232, wide: 580, dock: 92, strip: 190 };
/**
 * What the words keep off, the most room first and less where a small window or a crowded sky leaves no such place (always the thing
 * itself). `middle`: half the square in the screen's middle, as a share of its height; `ring`: so many of a black hole's discs across,
 * for its ring and light (never more than HOLE_MOST of the height past its edge); `says`: screen pixels to the pointer's right, where
 * its hover label is.
 */
const ROOMS = [{ middle: 0.15, ring: 3, says: 320 }, { middle: 0.08, ring: 1.4, says: 320 }, { middle: 0.05, ring: 1.2, says: 48 }];
const HOLE_MOST = 0.12;
/** Screen pixels round the pointer. */
const HAND = { left: 48, up: 48, down: 64 };
/** A galaxy the view has gone by, or more than half faded as it does (`lift.ts` `pickDot`): it is not there to be seen, so neither counted nor pointed at. */
const GONE_BY = (lift_1.LIFT.fade + lift_1.LIFT.gone) / 2;
const nearOn = (d, span) => d - span * Math.round(d / span);
const meet = (a, b) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
const within = (r, x, y) => x >= r.x0 && x < r.x1 && y >= r.y0 && y < r.y1;
/**
 * The galaxy to point at (its dot, how far off on the web), or null while a lit one is on the screen (in `open`, the sky clear of the bars and
 * SANDBOX's strip, and not under the corner's `label` or a window), or none is left. Before any is lit, a thread's: dim things, so it is pointed at until it is well in (in `room`).
 */
function wayTo(state, env, open, room, label) {
    const { cycle, rails } = state;
    const { cam } = state.root;
    const { f, matterX, matterY, matterIn } = rails;
    const { place } = (0, places_1.placesOf)(cycle);
    const { lift } = (0, lift_1.liftsOf)(cycle);
    const height = (0, lift_1.heightOf)(cam.z, cam.lift ?? 0);
    const s = Math.max(env.w / rails_1.W, env.h / rails_1.H) * (0, cosmology_1.spreadAt)(f);
    // (Before the first of them lights, one thread in view settles it: the rest need no looking at.)
    const dark = f < firstLight(cycle);
    let best = -1;
    let bestD = Infinity;
    let anyLit = false;
    let threadSeen = false;
    for (let i = 0; i < cycle.matter.n; i += 1) {
        if (matterIn[i] === 1)
            continue;
        const lit = cycle.ignite[i] <= f;
        if (!lit && (anyLit || place[(0, places_1.patchIndexOf)(cycle.matter.qx[i], cycle.matter.qy[i])] !== THREAD))
            continue;
        if (lit && !anyLit)
            [anyLit, best, bestD] = [true, -1, Infinity];
        const zoom = (0, lift_1.zoomOf)(height, lift[i]);
        if (zoom <= 0 || zoom > GONE_BY)
            continue;
        const dx = nearOn(matterX[i] - cam.x, rails_1.W);
        const dy = nearOn(matterY[i] - cam.y, rails_1.H);
        const x = env.w / 2 + dx * s * zoom;
        const y = env.h / 2 + dy * s * zoom;
        if (lit && within(open, x, y) && !within(label, x, y) && !env.solids.some((box) => within(box, x, y)))
            return null;
        if (!lit && within(room, x, y)) {
            if (dark)
                return null;
            threadSeen = true;
        }
        const d = dx * dx + dy * dy;
        if (d < bestD)
            [best, bestD] = [i, d];
    }
    if (best < 0 || (!anyLit && threadSeen))
        return null;
    return { dot: best, lit: anyLit, dx: nearOn(matterX[best] - cam.x, rails_1.W), dy: nearOn(matterY[best] - cam.y, rails_1.H) };
}
const THREAD = places_1.PLACE_IDS.indexOf('thread');
/** When a universe's first galaxy lights (a share of the cycle), found once. */
const FIRST = new WeakMap();
function firstLight(cycle) {
    let first = FIRST.get(cycle);
    if (first === undefined) {
        first = Infinity;
        for (let i = 0; i < cycle.matter.n; i += 1)
            if (cycle.ignite[i] < first)
                first = cycle.ignite[i];
        FIRST.set(cycle, first);
    }
    return first;
}
/** The sky between the bars along the top and the foot (the only solid things as wide as the screen). */
function between(env) {
    const open = { x0: 0, y0: 0, x1: env.w, y1: env.h };
    for (const box of env.solids) {
        if (box.x0 > 0 || box.x1 < env.w)
            continue;
        if (box.y0 <= 0 && box.y1 < env.h / 2)
            open.y0 = Math.max(open.y0, box.y1);
        if (box.y1 >= env.h && box.y0 > env.h / 2)
            open.y1 = Math.min(open.y1, box.y0);
    }
    return open;
}
/** Where the words may stand by the line, best first: which side, and how far along it from its middle, as a share of it. */
const PLACES = [0, 0.5, -0.5, 1, -1].flatMap((on) => [[1, on], [-1, on]]);
/** Which of them they stood at last. */
const STOOD = new WeakMap();
/** The line and its words now, or null. `cell`: how many screen pixels a cell is. */
function lightWay(state, env, cell) {
    const { w, h } = env;
    const open = between(env);
    const cells = (px) => Math.ceil(px / cell);
    const { on: sandbox } = state.root.sandbox;
    const third = h * 0.3;
    const room = {
        x0: cells(exports.CLEAR.side),
        y0: open.y0 + Math.min(third, cells(sandbox ? exports.CLEAR.label : exports.CLEAR.side)),
        x1: w - Math.min(w * 0.3, cells(exports.CLEAR.ruler)),
        y1: open.y1 - Math.min(third, cells(sandbox ? exports.CLEAR.strip : exports.CLEAR.label)),
    };
    const label = sandbox ? { x0: 0, y0: 0, x1: cells(exports.CLEAR.wide), y1: room.y0 } : { x0: 0, y0: room.y1, x1: cells(exports.CLEAR.wide), y1: h };
    // (Under SANDBOX's strip nothing is seen.)
    if (sandbox)
        open.y1 = room.y1;
    const to = wayTo(state, env, open, room, label);
    if (to === null)
        return null;
    const far = Math.hypot(to.dx, to.dy) || 1;
    const [ux, uy] = [to.dx / far, to.dy / far];
    const f = state.rails.f;
    const q = state.cycle.matter;
    const says = [to.lit ? `${places_1.KIND_IDS[(0, places_1.placesOf)(state.cycle).kind[(0, places_1.patchIndexOf)(q.qx[to.dot], q.qy[to.dot])]]} galaxy`.toUpperCase() : 'NEAREST THREAD'];
    // (Measured as the hover's distances are; nothing where there is nothing to measure against.)
    if ((0, cosmology_1.measuresAt)(f).size)
        says.push((0, readout_1.lyWords)(far * sim_1.UNIVERSE_LY * (0, width_words_1.distanceShare)(f)));
    const gap = cells(exports.WORDS.gap);
    const wide = (size) => Math.max(...says.map(map_words_1.wordWidth)) * size;
    // (On a screen too narrow for them so big, as big as they go.)
    let size = Math.ceil(exports.WORDS.tall / (map_words_1.LETTER.h * cell));
    while (size > 1 && wide(size) > w * 0.6)
        size -= 1;
    const tw = wide(size);
    const th = says.length * map_words_1.LETTER.h * size + (says.length - 1) * gap;
    const at = env.pointer;
    const holes = (0, sim_1.holesShown)(state, env);
    const windows = env.solids.filter((box) => box.x0 > 0 || box.x1 < w);
    const keepOff = ({ middle, ring, says: right }) => [
        { x0: w / 2 - h * middle, y0: h / 2 - h * middle, x1: w / 2 + h * middle, y1: h / 2 + h * middle },
        label,
        ...windows,
        ...(at === null ? [] : [{ x0: at.x - cells(HAND.left), y0: at.y - cells(HAND.up), x1: at.x + cells(right), y1: at.y + cells(HAND.down) }]),
        ...holes.map(({ x, y, r }) => {
            const out = Math.min(r * ring, r + h * HOLE_MOST);
            return { x0: x - out, y0: y - out, x1: x + out, y1: y + out };
        }),
    ];
    // Along the line from the middle to where it meets the room's edge: there, or as little nearer as leaves the words a place beside it.
    const reach = (step, mid, low, high) => (step === 0 ? Infinity : ((step > 0 ? high : low) - mid) / step);
    const edgeTo = (foot) => Math.min(reach(ux, w / 2, room.x0, room.x1), reach(uy, h / 2, room.y0, foot));
    // (Right of the corner's label the sky goes on down to the dock.)
    const foot = sandbox ? room.y1 : open.y1 - Math.min(third, cells(exports.CLEAR.dock));
    const low = edgeTo(foot);
    const edge = clearOfLine(label, { x: w / 2 + ux * low, y: h / 2 + uy * low, ux, uy }, gap) ? low : edgeTo(room.y1);
    // (Where they stood last is tried first, so that they don't hop from side to side as the view drifts.)
    const last = STOOD.get(state);
    const places = last === undefined ? PLACES : [last, ...PLACES.filter((place) => place !== last)];
    const most = (tw + th) / 2 + 2 * gap;
    for (const taken of ROOMS.map(keepOff)) {
        for (let t = edge; t >= Math.min(edge, map_marks_1.EDGE.long * 1.5); t -= 6) {
            const end = { x: w / 2 + ux * t, y: h / 2 + uy * t };
            const mid = { x: end.x - (ux * map_marks_1.EDGE.long) / 2, y: end.y - (uy * map_marks_1.EDGE.long) / 2 };
            // (Beside its middle, or slid as much as its length toward either end.)
            for (const place of places) {
                const [side, on] = place;
                // (Off to one side of the line, as near as leaves the gap or a little farther, slid along inside the room.)
                for (let by = 0, clear = 0; by <= most && clear < 3; by += 3) {
                    const x = Math.round(Math.max(room.x0, Math.min(room.x1 - tw, mid.x + ux * on * map_marks_1.EDGE.long - uy * side * by - tw / 2)));
                    const y = Math.round(Math.max(room.y0, Math.min(foot - th, mid.y + uy * on * map_marks_1.EDGE.long + ux * side * by - th / 2)));
                    const box = { x0: x, y0: y, x1: x + tw, y1: y + th };
                    if (!clearOfLine(box, { ...end, ux, uy }, gap))
                        continue;
                    clear += 1;
                    if (taken.some((r) => meet(box, r)))
                        continue;
                    STOOD.set(state, place);
                    return { dot: to.dot, ...end, ux, uy, size, words: says.map((text, n) => ({ text, x, y: y + n * (map_words_1.LETTER.h * size + gap) })) };
                }
            }
        }
    }
    // No place right beside it (a small window, a corner): the free one nearest the line's middle.
    const end = { x: w / 2 + ux * edge, y: h / 2 + uy * edge };
    const taken = keepOff(ROOMS[ROOMS.length - 1]);
    let best = null;
    for (let y = Math.ceil(room.y0); y <= foot - th; y += 4) {
        for (let x = room.x0; x <= room.x1 - tw; x += 4) {
            const box = { x0: x, y0: y, x1: x + tw, y1: y + th };
            const d = Math.hypot(x + tw / 2 - end.x + (ux * map_marks_1.EDGE.long) / 2, y + th / 2 - end.y + (uy * map_marks_1.EDGE.long) / 2);
            if ((best === null || d < best.d) && clearOfLine(box, { ...end, ux, uy }, gap) && !taken.some((r) => meet(box, r)))
                best = { x, y, d };
        }
    }
    if (best !== null) {
        const { x, y } = best;
        return { dot: to.dot, ...end, ux, uy, size, words: says.map((text, n) => ({ text, x, y: y + n * (map_words_1.LETTER.h * size + gap) })) };
    }
    // (None at all: the line alone, never words over what is there.)
    return { dot: to.dot, ...end, ux, uy, size, words: [] };
}
/** Whether every dot of the line is `gap` cells or more from the words' box. */
function clearOfLine(box, way, gap) {
    for (let k = 0; k <= map_marks_1.EDGE.long; k += 3) {
        const x = way.x - way.ux * k;
        const y = way.y - way.uy * k;
        if (x > box.x0 - gap && x < box.x1 + gap && y > box.y0 - gap && y < box.y1 + gap)
            return false;
    }
    return true;
}
/** Drawn over the web (`map-marks.ts` `drawMapMarks`), each cell with a dark edge where the ground is bright. */
function drawLightWay(state, pixels, palette, env, cell, ground) {
    const way = lightWay(state, env, cell);
    if (way === null)
        return;
    const { w, h } = env;
    const ink = (0, engine_1.dye)(palette, 'moon-ink');
    const line = new Set();
    const words = new Set();
    const put = (into, x, y) => {
        if (x >= 0 && x < w && y >= 0 && y < h)
            into.add(y * w + x);
    };
    // Dots of 2 cells by 2, 2 apart: HOME's line was 1 by 1.
    for (let k = 0; k < map_marks_1.EDGE.long; k += 4) {
        const x = Math.round(way.x - way.ux * k) - 1;
        const y = Math.round(way.y - way.uy * k) - 1;
        for (let n = 0; n < 4; n += 1)
            put(line, x + (n % 2), y + (n >> 1));
    }
    for (const { text, x, y } of way.words) {
        const across = (0, map_words_1.wordWidth)(text);
        for (const c of (0, map_words_1.wordCells)(text, 0, 0, across, map_words_1.LETTER.h)) {
            for (let n = 0; n < way.size * way.size; n += 1)
                put(words, x + (c % across) * way.size + (n % way.size), y + Math.floor(c / across) * way.size + Math.floor(n / way.size));
        }
    }
    (0, map_marks_1.edged)(pixels, w, h, line, (0, engine_1.mix)(ground, ink, map_marks_1.MARK_INK.edge), ground);
    (0, map_marks_1.edged)(pixels, w, h, words, (0, engine_1.mix)(ground, ink, map_marks_1.MARK_INK.home), ground);
}
