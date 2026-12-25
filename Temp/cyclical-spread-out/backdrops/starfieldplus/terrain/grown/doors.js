"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.makeRim = makeRim;
exports.openDoors = openDoors;
/**
 * THE RIM'S DOORS: where a river of the coarser land runs in over a piece's rim, its water is let in there, once, on its own bed (`beds.ts` finds the
 * crossings as it draws them), and the rim round the door is shut so that it cannot run out again. Everywhere else the rim is open.
 */
const ball_1 = require("./ball");
/** The rim is shut this far to either side of a river's door, and of a trickle's. */
const SHUT = 11;
const SHUT_SMALL = 1;
/** How far down a river another crossing may be the same water, come out and in again (the coarser land's samples). */
const SAME = 12;
/** How far a river may run along the rim before it comes in (the same). */
const ALONG = 12;
function makeRim() {
    const doors = [];
    const touched = [];
    const left = [];
    return { doors, touched, left, leaves: (at) => void left.push(at), on: (c, at) => void touched.push(c, at), in: (c, at, river) => void doors.push({ c, at, river }) };
}
/** Water let in (`inflow`, in our samples of `cell` radians squared) and the rim made ready (`out`: 1 where water may leave: there, and in the sea). How many doors. */
function openDoors(rim, land, cell, inflow, out, sea) {
    inflow.fill(0);
    out.fill(0);
    for (let k = 0; k < ball_1.GROWS; k += 1)
        out[k] = out[(ball_1.GROWS - 1) * ball_1.GROWS + k] = out[k * ball_1.GROWS] = out[k * ball_1.GROWS + ball_1.GROWS - 1] = 1;
    const shut = (at, r) => {
        const x = at % ball_1.GROWS;
        const y = Math.floor(at / ball_1.GROWS);
        for (let b = Math.max(0, y - r); b <= Math.min(ball_1.GROWS - 1, y + r); b += 1)
            for (let a = Math.max(0, x - r); a <= Math.min(ball_1.GROWS - 1, x + r); a += 1)
                out[b * ball_1.GROWS + a] = 0;
    };
    // (A river may run along the rim before it comes in: its bed there is no way out.)
    const comes = new Set(rim.doors.map((d) => d.c));
    for (let k = 0; k < rim.touched.length; k += 2) {
        for (let m = 0, c = rim.touched[k]; m < ALONG && c >= 0; m += 1, c = land.down(c)) {
            if (!comes.has(c))
                continue;
            shut(rim.touched[k + 1], SHUT);
            break;
        }
    }
    // (A river that winds in and out beside the rim brings its water once, where it comes in first: what it had there is taken off what it has at the next.)
    const list = rim.doors.sort((a, b) => land.water(a.c) - land.water(b.c) || a.c - b.c || a.at - b.at);
    const brought = new Map();
    for (const d of list) {
        const water = land.water(d.c) - (brought.get(d.c) ?? 0);
        shut(d.at, d.river ? SHUT : SHUT_SMALL);
        if (water <= 0)
            continue;
        inflow[d.at] += water / cell;
        for (let m = 0, c = land.down(d.c); m < SAME && c >= 0; m += 1, c = land.down(c))
            brought.set(c, (brought.get(c) ?? 0) + water);
    }
    // (Where a river runs out its way is open, though it comes in again farther on: shut there, its whole valley was filled like a bath. But not hard by where water comes in.)
    for (const at of rim.left) {
        const x = at % ball_1.GROWS;
        const y = Math.floor(at / ball_1.GROWS);
        if (rim.doors.some((d) => d.river && Math.abs((d.at % ball_1.GROWS) - x) <= SHUT + 2 && Math.abs(Math.floor(d.at / ball_1.GROWS) - y) <= SHUT + 2))
            continue;
        out[at] = 1;
    }
    for (let i = 0; i < ball_1.GROWS * ball_1.GROWS; i += 1)
        if (sea[i] === 1)
            out[i] = 1;
    return list.filter((d) => d.river).length;
}
