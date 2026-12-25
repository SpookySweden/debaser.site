"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.sizeBefore = void 0;
exports.coarseOf = coarseOf;
/**
 * THE COARSER LAND'S RIVERS, as a piece made from it needs them: the whole net's cells, or its parents' samples, each by one number, whichever it is.
 */
const tiles_1 = require("../tiles");
const ball_1 = require("./ball");
const grid_1 = require("./grid");
const K2 = ball_1.KEEPS * ball_1.KEEPS;
/** How far past its own ground a parent's rivers are followed (its samples). */
const PAST = 8;
function coarseOf(p, world, parents, names) {
    if (p.l === 1) {
        return {
            of: ball_1.cellAt,
            down: (c) => world.rec[c],
            at: (c, to) => to.set(world.at.subarray(c * 3, c * 3 + 3)),
            h: (c) => world.h[c],
            sea: (c) => world.h[c] <= 0,
            water: (c) => world.area[c],
            each(water, call) {
                for (let c = 0; c < 6 * ball_1.NET * ball_1.NET; c += 1)
                    if (world.area[c] >= water && world.h[c] > 0)
                        call(c, true);
            },
        };
    }
    const piece = (c) => parents.get(Math.floor(c / K2));
    return {
        of(x, y, z) {
            (0, ball_1.whoAt)(p.l - 1, x, y, z);
            return ball_1.WHO.name[0] * K2 + Math.round(ball_1.WHO.y[0]) * ball_1.KEEPS + Math.round(ball_1.WHO.x[0]);
        },
        down(c) {
            const v = c % K2;
            const d = piece(c).rec[v];
            if (d === 8)
                return -1;
            const x = (v % ball_1.KEEPS) + grid_1.DX[d];
            const y = Math.floor(v / ball_1.KEEPS) + grid_1.DY[d];
            return x < 0 || y < 0 || x >= ball_1.KEEPS || y >= ball_1.KEEPS ? -1 : c + grid_1.DX[d] + grid_1.DY[d] * ball_1.KEEPS;
        },
        at(c, to) {
            const o = (0, ball_1.whereIs)(Math.floor(c / K2));
            const v = c % K2;
            (0, tiles_1.facePoint)(o.f, o.a0 + (((v % ball_1.KEEPS) - ball_1.EDGE) / ball_1.CORE) * o.side, o.b0 + ((Math.floor(v / ball_1.KEEPS) - ball_1.EDGE) / ball_1.CORE) * o.side, to);
        },
        h: (c) => piece(c).h[c % K2],
        sea: (c) => piece(c).h[c % K2] <= 0 && piece(c).rec[c % K2] === 8,
        water: (c) => piece(c).area[c % K2],
        each(water, call) {
            const reach = (p.side * (ball_1.PAD + 16)) / ball_1.CORE;
            for (const name of names) {
                const o = parents.get(name);
                // (Its own ground, and a little past it: over a cube's edge its neighbour's rivers lie a sample or two aside, and one must run on to meet the other. On the same face as the piece, only the rows that run through it.)
                const here = (0, ball_1.whereIs)(name);
                const same = here.f === p.f;
                const row = (v, from) => ball_1.EDGE + Math.max(-PAST, Math.min(ball_1.CORE + PAST, Math.floor(((v - from) / here.side) * ball_1.CORE)));
                const [x0, x1] = same ? [row(p.a0 - reach, here.a0), row(p.a0 + p.side + reach, here.a0)] : [ball_1.EDGE - PAST, ball_1.EDGE + ball_1.CORE + PAST];
                const [y0, y1] = same ? [row(p.b0 - reach, here.b0), row(p.b0 + p.side + reach, here.b0)] : [ball_1.EDGE - PAST, ball_1.EDGE + ball_1.CORE + PAST];
                for (let y = y0; y < y1; y += 1)
                    for (let x = x0; x < x1; x += 1)
                        if (o.area[y * ball_1.KEEPS + x] >= water && (o.h[y * ball_1.KEEPS + x] > 0 || o.rec[y * ball_1.KEEPS + x] !== 8))
                            call(name * K2 + y * ball_1.KEEPS + x, x >= ball_1.EDGE && y >= ball_1.EDGE && x < ball_1.EDGE + ball_1.CORE && y < ball_1.EDGE + ball_1.CORE);
            }
        },
    };
}
/** The size of a sample of the land before (radians). */
const sizeBefore = (p) => ball_1.SIZE[p.l - 1];
exports.sizeBefore = sizeBefore;
