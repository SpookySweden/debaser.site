"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.galaxyThere = exports.opensTill = exports.wayOn = exports.OPENING_WORK = exports.OPENING_INSIDE = void 0;
exports.dotToWatch = dotToWatch;
exports.waysTo = waysTo;
exports.comingTo = comingTo;
exports.pointAt = pointAt;
exports.nearOf = nearOf;
exports.openingSky = openingSky;
exports.bareSky = bareSky;
const engine_1 = require("../engine");
const layers_1 = require("../seeing/layers");
const weigh_web_1 = require("../seeing/weigh-web");
const cycle_1 = require("./cycle");
const darkmatter_1 = require("./darkmatter");
const places_1 = require("./places");
const rails_1 = require("./rails");
const soup_1 = require("./soup");
const soup_grid_1 = require("./soup-grid");
/**
 * OPENING FROM INSIDE (Luke, 2026-12-23: "It rushes out past you, and you stay inside to watch the first galaxy near you light."). Who was
 * inside a galaxy at its end, and has not touched the map since, is taken at the turn into the next universe's galaxy that lights first where the
 * hole that took theirs stood (`dive.ts` does it, `dotToWatch` says which), and sees the opening from there: the crunch's last point, the rush out of it, then the
 * opening's colours all round, until the soup (or, without one, the dark). On the map the opening is as it was.
 *
 * ONE PICTURE FOR A PLACE AND A MOMENT: `openingSky` reads the very things the map's opening is drawn from (`darkmatter.ts`: its places, inks,
 * light and pour) the way the soup is read from inside (`soup-grid.ts` `aimRound`): the map lies round you twice over, your own place straight ahead and
 * over each pole. So whoever rolls in sees what whoever stayed sees, and the soup takes over from the same picture. `OPENING_INSIDE.on` is its one switch.
 */
exports.OPENING_INSIDE = {
    /** (On since 2026-12-23, with `COAST`: Luke, "Yes, both".) */
    on: true,
    /** How near where the hole stood a galaxy must be (of the map's width); doubled until there is one. */
    reach: 0.02,
    /** At most so many streaks in the rush. */
    streaks: 400,
    /** Once the fog has cleared, the gas of the galaxy you are in comes up out of the dark over so many seconds, dot by dot, few at first. */
    rises: 7,
};
/** What has been worked out since it was last set to nought: cells aimed (only when the head turns), cells inked, streaks drawn. */
exports.OPENING_WORK = { aimed: 0, inked: 0, streaks: 0 };
/* ---------------------------------------------------------------- which galaxy */
/**
 * The dot whose galaxy lights FIRST within reach of the place (`x`, `y`), the nearest of two that light together; none in reach: twice as far, until there is one (-1:
 * none ever lights). By the galaxies' own rails (`patchRailsOf`), so it goes by no DETAIL; but a map drawn with fewer dots has not every galaxy on it, and
 * there it is the first of those it has: one that is not on your map could not be come out of.
 */
function dotToWatch(cycle, x, y) {
    const rails = (0, rails_1.patchRailsOf)(cycle);
    const { matter } = cycle;
    for (let reach = exports.OPENING_INSIDE.reach * rails_1.W;; reach *= 2) {
        let [best, first, near] = [-1, Infinity, Infinity];
        for (let i = 0; i < matter.n; i += 1) {
            const patch = (0, places_1.patchIndexOf)(matter.qx[i], matter.qy[i]);
            const lights = rails.ignite[(0, rails_1.lifePatchOf)(patch)];
            if (!(lights < Infinity) || lights > first || rails.swallow[(0, rails_1.lifePatchOf)(patch)] <= lights)
                continue;
            const off = Math.hypot((0, soup_grid_1.wrap)(rails.qx[patch] - x, rails_1.W), (0, soup_grid_1.wrap)(rails.qy[patch] - y, rails_1.H));
            if (off > reach || (lights === first && off >= near))
                continue;
            [best, first, near] = [i, lights, off];
        }
        if (best >= 0 || reach > rails_1.W)
            return best;
    }
}
/* ---------------------------------------------------------------- where things are, from inside */
const HALF_TURN = Math.PI;
/** How high (radians) the lay round you gives way to the one over each pole (`soup-grid.ts` `CAPS`, half way). */
const CAP_FROM = 0.83;
/** The ways to look to see the place `dx`, `dy` of the map from your own (in its own units, its width `W`). */
function waysTo(dx, dy) {
    const out = [];
    const [u, v] = [(0, soup_grid_1.wrap)(dx, rails_1.W) / rails_1.W, (0, soup_grid_1.wrap)(dy, rails_1.H) / rails_1.W];
    for (let j = -1; j <= 1; j += 1) {
        const lift = -(v + (j * rails_1.H) / rails_1.W) * HALF_TURN;
        if (Math.abs(lift) > CAP_FROM)
            continue;
        for (const turn of [u * HALF_TURN, u * HALF_TURN + HALF_TURN])
            out.push({ x: Math.sin(turn) * Math.cos(lift), y: Math.sin(lift), z: Math.cos(turn) * Math.cos(lift) });
    }
    for (const pole of [1, -1]) {
        for (let j = -1; j <= 1; j += 1) {
            const [a, b] = [(0, soup_grid_1.wrap)(u + (pole < 0 ? 0.5 : 0), 1) * HALF_TURN, (v + (j * rails_1.H) / rails_1.W) * HALF_TURN];
            const off = Math.hypot(a, b);
            if (off >= Math.PI / 2 - CAP_FROM)
                continue;
            const k = off < 1e-9 ? 1 : Math.sin(off) / off;
            out.push({ x: a * k, y: pole * Math.cos(off), z: b * k });
        }
    }
    return out;
}
/** Which square of the pour each cell of the picture looks at, worked out only when the head turns: on a net of every eighth cell, straight between. */
const EVERY = 8;
const aimed = { key: '', times: 0, at: new Int32Array(0) };
/** MOMENTUM (`COAST`), from inside: the areas are still flying from the point the way their streaks came, slower and slower: so far short of its place (radians, at the most) is each at share `f`. */
const COASTS = 0.9;
const shortAt = (f, calm) => (darkmatter_1.COAST.on && !calm ? Math.round((COASTS * (0, darkmatter_1.coastLeft)(f, 0)) / darkmatter_1.COAST.step) * darkmatter_1.COAST.step : 0);
/** Where a way to look (`d`) that lies at an angle `was` from the point (`from`) goes to be at the angle `is`. */
function turnedTo(d, from, was, is) {
    const sine = Math.sin(was);
    if (sine < 1e-6)
        return d;
    const out = Math.sin(is) / sine;
    const back = Math.cos(is) - Math.cos(was) * out;
    return { x: d.x * out + from.x * back, y: d.y * out + from.y * back, z: d.z * out + from.z * back };
}
const angleTo = (d, from) => Math.acos(Math.max(-1, Math.min(1, d.x * from.x + d.y * from.y + d.z * from.z)));
/** Where what belongs at `d` is seen, `short` of it. */
function comingTo(d, from, short) {
    const at = angleTo(d, from);
    return short <= 0 ? d : turnedTo(d, from, at, at - short * Math.sin(at));
}
/** What is seen at `d` then: where it belongs. */
function belongsAt(d, from, short) {
    const at = angleTo(d, from);
    let is = at;
    for (let k = 0; k < 5; k += 1)
        is = at + short * Math.sin(is);
    return turnedTo(d, from, at, is);
}
let lucks = { w: 0, luck: new Float32Array(0), dither: new Float32Array(0) };
function luckFor(w, h) {
    if (lucks.w !== w || lucks.luck.length !== w * h) {
        lucks = { w, luck: Float32Array.from({ length: w * h }, (_, i) => (0, soup_grid_1.dealt)(i % w, Math.floor(i / w), 11)), dither: new Float32Array(w * h) };
        for (let i = 0; i < w * h; i += 1)
            lucks.dither[i] = 0.62 * soup_grid_1.BAYER[((Math.floor(i / w) & 3) << 2) | (i % w & 3)] + 0.38 * (0, soup_grid_1.dealt)(i % w, Math.floor(i / w), 12) - 0.12;
    }
}
function aimAt(eye, w, h, x, y, from, short) {
    const { focal, fx, fy, fz, rx, ry, rz, ux, uy, uz } = eye;
    const key = `${w} ${h} ${x} ${y} ${focal} ${fx} ${fy} ${fz} ${rx} ${ry} ${rz} ${ux} ${uy} ${uz} ${short === 0 ? 0 : `${short} ${from.x} ${from.y} ${from.z}`}`;
    if (aimed.key === key)
        return aimed.at;
    if (aimed.at.length !== w * h)
        aimed.at = new Int32Array(w * h);
    Object.assign(aimed, { key, times: aimed.times + 1 });
    const wide = Math.ceil(w / EVERY) + 1;
    const tall = Math.ceil(h / EVERY) + 1;
    const net = Array.from({ length: 5 }, () => new Float64Array(wide * tall));
    const [turns, lifts, capX, capY, much] = net;
    for (let j = 0, n = 0; j < tall; j += 1)
        for (let i = 0; i < wide; i += 1, n += 1) {
            const right = (i * EVERY + 0.5 - w / 2) / focal;
            const up = (h / 2 - j * EVERY - 0.5) / focal;
            let [dx, dy, dz] = [fx + rx * right + ux * up, fy + ry * right + uy * up, fz + rz * right + uz * up];
            if (short > 0) {
                const l = Math.hypot(dx, dy, dz);
                const own = belongsAt({ x: dx / l, y: dy / l, z: dz / l }, from, short);
                [dx, dy, dz] = [own.x, own.y, own.z];
            }
            const flat = Math.hypot(dx, dz);
            turns[n] = Math.atan2(dx, dz);
            lifts[n] = Math.atan2(dy, flat);
            const out = (Math.PI / 2 - Math.abs(lifts[n])) / (flat + 1e-9);
            capX[n] = dx * out;
            capY[n] = dz * out;
            much[n] = (0, cycle_1.ease)((0, soup_grid_1.clamp01)((Math.abs(dy) / Math.hypot(flat, dy) - 0.62) / 0.24));
        }
    const by = darkmatter_1.PW / HALF_TURN;
    const [atX, atY] = [(x / rails_1.W) * darkmatter_1.PW + darkmatter_1.PW * 4, (y / rails_1.H) * darkmatter_1.PH + darkmatter_1.PH * 4];
    const [lineT, lineL, lineU, lineV, lineC] = Array.from({ length: 5 }, () => new Float64Array(wide));
    const { luck, dither } = lucks;
    const out = aimed.at;
    // (Said one by one, not as lists: this is asked of every eighth cell, and a list each is most of the work.)
    for (let r = 0, c = 0; r < h; r += 1) {
        const j = r >> 3;
        const t = (r & 7) / EVERY;
        for (let i = 0; i < wide; i += 1) {
            const a = j * wide + i;
            const b = a + wide;
            lineT[i] = atX + (turns[a] + (0, soup_grid_1.wrap)(turns[b] - turns[a], soup_grid_1.TAU) * t) * by - 0.5;
            lineL[i] = atY - (lifts[a] + (lifts[b] - lifts[a]) * t) * by - 0.4;
            lineU[i] = atX + (capX[a] + (capX[b] - capX[a]) * t) * by - 0.5;
            lineV[i] = atY + (capY[a] + (capY[b] - capY[a]) * t) * by - 0.4;
            lineC[i] = much[a] + (much[b] - much[a]) * t;
        }
        for (let i = 0; c < (r + 1) * w; i += 1) {
            const till = Math.min(c + EVERY, (r + 1) * w);
            // (Every way over a pole, or none, but in between: there cell by scattered cell.)
            let cap = lineC[i];
            const perCap = (lineC[i + 1] - cap) / EVERY;
            let x0 = lineT[i];
            const perX0 = (0, soup_grid_1.wrap)(lineT[i + 1] - x0, 2 * darkmatter_1.PW) / EVERY;
            let y0 = lineL[i];
            const perY0 = (lineL[i + 1] - y0) / EVERY;
            const other = y0 > atY ? darkmatter_1.PW / 2 : 0;
            let x1 = lineU[i] + other;
            const perX1 = (lineU[i + 1] - lineU[i]) / EVERY;
            let y1 = lineV[i];
            const perY1 = (lineV[i + 1] - y1) / EVERY;
            for (; c < till; c += 1) {
                // (Half a square off, each by its own luck: no square shows its sides. Never under nought: `atX`, `atY` are so many times round.)
                const own = luck[c];
                const over = own < cap;
                const gx = ((over ? x1 : x0) + own) | 0;
                const gy = ((over ? y1 : y0) + dither[c]) | 0;
                out[c] = (gy % darkmatter_1.PH) * darkmatter_1.PW + (gx % darkmatter_1.PW);
                cap += perCap;
                x0 += perX0;
                y0 += perY0;
                x1 += perX1;
                y1 += perY1;
            }
        }
    }
    exports.OPENING_WORK.aimed += w * h;
    return aimed.at;
}
/** So many squares of the pour from its place a light is worked out for. */
const REACH = 512;
/** What each cell reads of the pour, found again only with where it looks: its place's inks, its place and how far along (together), the web's thickness; and a second luck. */
let squares = { at: -1, of: null, place: new Uint16Array(0), far: new Uint32Array(0), level: new Float32Array(0), again: new Float32Array(0) };
function squaresOf(cycle, pour, at, luck) {
    if (squares.at === aimed.times && squares.of === cycle)
        return squares;
    const n = at.length;
    if (squares.place.length !== n)
        squares = { at: -1, of: null, place: new Uint16Array(n), far: new Uint32Array(n), level: new Float32Array(n), again: new Float32Array(n) };
    const { place, far, level, again } = squares;
    for (let c = 0; c < n; c += 1) {
        const g = at[c];
        // (Two lucks out of one: its last figures are as good as its first.)
        const two = luck[c] * 256;
        again[c] = two - (two | 0);
        // Whose ink: near a border, by its own luck, the other place's.
        const k = again[c] * 255 < pour.blend[g] ? pour.other[g] : pour.owner[g];
        const off = pour.far[g];
        place[c] = k * 5;
        far[c] = k * REACH + (off < REACH ? off | 0 : REACH - 1);
        level[c] = pour.level[g];
    }
    Object.assign(squares, { at: aimed.times, of: cycle });
    return squares;
}
const NEARS = new WeakMap();
/** The point carried away: so far round to one side (radians) at the flight's end, slowly at first. */
const CARRIED = { by: 1.6, power: 2.6, arms: 0.55, gone: 0.8 };
function pointAt(from, flight) {
    const l = Math.hypot(from.x, from.z);
    const side = l < 1e-6 ? { x: 1, z: 0 } : { x: from.z / l, z: -from.x / l };
    const a = CARRIED.by * (0, soup_grid_1.clamp01)(flight) ** CARRIED.power;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    return { x: from.x * c + side.x * s, y: from.y * c, z: from.z * c + side.z * s };
}
/** How far along its way a streak is: out of the far point slowly, past you fast, slowing into its place. */
const wayOn = (u) => 1 - (1 - (0, soup_grid_1.clamp01)(u) ** 1.15) ** 2.2;
exports.wayOn = wayOn;
/** What the opening is from one place: how large each area is by how near it is, and the streaks, each an area on its way. */
function nearOf(cycle, x, y, from) {
    const key = `${x} ${y} ${from.x} ${from.y} ${from.z}`;
    const kept = NEARS.get(cycle);
    if (kept !== undefined && kept.key === key)
        return kept;
    const { places } = (0, darkmatter_1.placesOf)(cycle);
    const size = Float32Array.from(places, (p) => {
        const off = Math.hypot((0, soup_grid_1.wrap)(p.x - x, rails_1.W), (0, soup_grid_1.wrap)(p.y - y, rails_1.H)) / rails_1.W;
        return Math.max(3.4, Math.min(20, 1 / (off + 0.035)));
    });
    const all = places.flatMap((p, k) => waysTo(p.x - x, p.y - y).map(() => k));
    const each = Math.max(1, Math.floor(exports.OPENING_INSIDE.streaks / Math.max(1, all.length)));
    const streaks = [];
    places.forEach((p, k) => {
        for (let n = 0; n < each; n += 1) {
            const luck = (m) => (0, soup_grid_1.dealt)(k * 64 + n, cycle.n, m);
            // (Over the breadth the area will have.)
            const wide = (2 * size[k] * Math.sqrt(luck(1)) * rails_1.W) / darkmatter_1.PW;
            const way = luck(2) * soup_grid_1.TAU;
            waysTo(p.x - x + wide * Math.cos(way), p.y - y + wide * Math.sin(way)).forEach((to, m) => {
                const at = 0.72 * luck(3 + m * 4);
                const out = pointAt(from, at);
                const dot = Math.max(-1, Math.min(1, out.x * to.x + out.y * to.y + out.z * to.z));
                if (Math.abs(dot) > 0.9998 || streaks.length >= exports.OPENING_INSIDE.streaks)
                    return;
                streaks.push({ k, at, till: at + (1 - at) * (0.8 + 0.2 * luck(4 + m * 4)), from: out, to, turn: Math.acos(dot), luck: luck(5 + m * 4) });
            });
        }
    });
    const near = { key, size, streaks };
    NEARS.set(cycle, near);
    return near;
}
/** The streaks and the point, over the sky. */
function rush(cells, w, h, eye, near, ramp, flight, from, short) {
    const { focal, fx, fy, fz, rx, ry, rz, ux, uy, uz } = eye;
    const seen = (d) => {
        const depth = d.x * fx + d.y * fy + d.z * fz;
        return depth < 0.08 ? null : [w / 2 + ((d.x * rx + d.y * ry + d.z * rz) / depth) * focal, h / 2 - ((d.x * ux + d.y * uy + d.z * uz) / depth) * focal];
    };
    for (const one of near.streaks) {
        const u = (flight - one.at) / (one.till - one.at);
        if (u <= 0 || u >= 1)
            continue;
        // (MOMENTUM: it goes to where its area is now, and that is still on its way: so it ends in something that moves as it did.)
        const to = comingTo(one.to, from, short);
        const turn = short > 0 ? angleTo(to, one.from) : one.turn;
        if (turn < 1e-4)
            continue;
        const on = (q) => {
            const [a, b, l] = [Math.sin((1 - q) * turn), Math.sin(q * turn), Math.sin(turn)];
            return { x: (a * one.from.x + b * to.x) / l, y: (a * one.from.y + b * to.y) / l, z: (a * one.from.z + b * to.z) / l };
        };
        const q = (0, exports.wayOn)(u);
        const [head, tail] = [seen(on(q)), seen(on((0, exports.wayOn)(u - 0.075)))];
        if (head === null || tail === null)
            continue;
        const [dx, dy] = [head[0] - tail[0], head[1] - tail[1]];
        if (Math.min(head[0], tail[0]) > w + 2 || Math.max(head[0], tail[0]) < -2 || Math.min(head[1], tail[1]) > h + 2 || Math.max(head[1], tail[1]) < -2)
            continue;
        exports.OPENING_WORK.streaks += 1;
        const steps = Math.min(600, Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)))));
        // (One cell far off, broader as it comes by; where it ends its area's own light has come up, and it goes into it dot by dot.)
        const broad = q * turn < 0.06 ? 1 : q * turn < 0.2 ? 2 : one.luck < 0.4 ? 4 : 3;
        const left = 1 - (0, soup_grid_1.clamp01)((u - 0.72) / 0.28);
        for (let n = 0; n <= steps; n += 1) {
            const t = n / steps;
            const wide = Math.max(1, Math.round(broad * (0.35 + 0.65 * t)));
            const ink = ramp[one.k * 5 + (t < 0.4 ? 2 : t < 0.85 ? 3 : 4)];
            const [x0, y0] = [Math.floor(tail[0] + dx * t - (wide - 1) / 2), Math.floor(tail[1] + dy * t - (wide - 1) / 2)];
            for (let y = Math.max(0, y0); y < Math.min(h, y0 + wide); y += 1)
                for (let x = Math.max(0, x0); x < Math.min(w, x0 + wide); x += 1) {
                    if (left >= 1 || soup_grid_1.BAYER[((y & 3) << 2) | (x & 3)] < left)
                        cells[y * w + x] = ink;
                }
        }
    }
}
/** The crunch's last point, in its own cells as the universe turns, then drifting to one side and away. */
function drawPoint(cells, w, h, eye, flight, from, white, ink) {
    if (flight >= CARRIED.gone)
        return;
    const d = pointAt(from, flight);
    const depth = d.x * eye.fx + d.y * eye.fy + d.z * eye.fz;
    if (depth < 0.08)
        return;
    // (A hair to the right and down of a cell's edge: the middle of an even screen is one, and a sum's last figure must not choose.)
    const x = Math.floor(w / 2 + ((d.x * eye.rx + d.y * eye.ry + d.z * eye.rz) / depth) * eye.focal + 0.01);
    const y = Math.floor(h / 2 - ((d.x * eye.ux + d.y * eye.uy + d.z * eye.uz) / depth) * eye.focal + 0.01);
    const put = (a, b, c) => { if (a >= 0 && b >= 0 && a < w && b < h)
        cells[b * w + a] = c; };
    put(x, y, flight < CARRIED.arms ? white : ink);
    if (flight < CARRIED.arms)
        for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1]])
            put(x + a, y + b, ink);
}
/* ---------------------------------------------------------------- the picture */
/** The opening from inside is drawn till here: under the soup until its own light is all there, or until its colours have thinned away. */
const opensTill = () => (soup_1.SOUP.on && layers_1.SEEING.layer !== 'weight' ? soup_1.SOUP.to : darkmatter_1.OPENING.gone);
exports.opensTill = opensTill;
const stillOpens = (f) => (soup_1.SOUP.on && layers_1.SEEING.layer !== 'weight' ? (0, soup_1.soupNeedsOpening)(f) : f < darkmatter_1.OPENING.gone);
/** The picture last made, a cell each (0: nothing of the opening there), and what it was made of: asked for again, it is given again. */
const made = { key: '', of: null, palette: null, cells: new Uint32Array(0) };
/** A universe whose pour was not made yet when it was first looked at: the pictures since it was (its colours come up over `OPENING.handover` of them, never at once). */
const SINCE = new WeakMap();
/**
 * The opening as it is seen from the place (`x`, `y`) of the map at share `f`, the way `eye` looks: laid on `sky`; false: there is none (any more). `from`: the way to the
 * point it all comes out of (toward the middle of the galaxy, from its far end). `clock`: ms, the rings' beat, the map's own. `calm` (motion off): no rush.
 */
function openingSky(sky, w, h, eye, cycle, f, x, y, palette, pageGiven, clock, calm, from) {
    if (!stillOpens(f))
        return false;
    // (Under the soup nothing of it changes but its beat, and it is soon covered: its picture is made ten times a second.)
    if (f > soup_1.SOUP.from && soup_1.SOUP.on && layers_1.SEEING.layer !== 'weight') {
        f = soup_1.SOUP.from;
        clock = Math.floor(clock / 100) * 100;
    }
    const pour = (0, darkmatter_1.pourOf)(cycle, calm ? Infinity : darkmatter_1.OPENING.late);
    let since = SINCE.get(cycle) ?? (pour === null ? 0 : darkmatter_1.OPENING.handover);
    if (pour !== null && since < darkmatter_1.OPENING.handover)
        since += 1;
    SINCE.set(cycle, since);
    luckFor(w, h);
    // (Nothing is aimed until the areas' own light comes up.)
    const short = shortAt(f, calm);
    const at = calm || f > GLOWS * darkmatter_1.OPENING.flight ? aimAt(eye, w, h, x, y, from, short) : aimed.at;
    const { focal, fx, fy, fz, rx, ry, ux, uy } = eye;
    const key = `${w} ${h} ${x} ${y} ${focal} ${fx} ${fy} ${fz} ${rx} ${ry} ${ux} ${uy} ${f} ${clock} ${pageGiven} ${calm} ${pour === null} ${since} ${layers_1.SEEING.layer} ${soup_1.SOUP.on} ${from.x} ${from.y} ${from.z}`;
    if (made.key !== key || made.of !== cycle || made.palette !== palette) {
        if (made.cells.length !== w * h)
            made.cells = new Uint32Array(w * h);
        Object.assign(made, { key, of: cycle, palette });
        paint(made.cells, w, h, eye, at, cycle, pour, since / darkmatter_1.OPENING.handover, f, x, y, palette, pageGiven === 0 ? (0, engine_1.pixel)(0, 0, 0) : pageGiven, clock, calm, from, short);
    }
    const { cells } = made;
    for (let i = 0; i < cells.length; i += 1)
        if (cells[i] !== 0)
            sky[i] = cells[i];
    return true;
}
/**
 * BEFORE THE FOG HAS CLEARED THERE IS NO GALAXY (the coordinator, 2026-12-23), so nothing of one is seen, by anybody inside one, however they came in: not its gas, no
 * mark, no name. How much of it is there at share `f` of a cycle of `minutes`: 0 till the opening and the soup are over (`opensTill`), and all of it `OPENING_INSIDE.rises` seconds on.
 */
const galaxyThere = (f, minutes) => (0, soup_grid_1.clamp01)(((f - (0, exports.opensTill)()) * minutes * 60) / exports.OPENING_INSIDE.rises);
exports.galaxyThere = galaxyThere;
/** The bare sky (`sky`: the opening and the soup on it, a cell of 0 the page) over the finished picture, where there is nothing of the galaxy yet (`there`). */
function bareSky(pixels, sky, w, h, there) {
    if (there >= 1 || sky.length !== pixels.length)
        return;
    luckFor(w, h);
    const { luck } = lucks;
    const shows = there * there;
    for (let i = 0; i < pixels.length; i += 1)
        if (luck[i] >= shows)
            pixels[i] = sky[i];
}
/** The areas' own light comes up from this share of the flight on. */
const GLOWS = 0.5;
/** Each place's light, made again every picture in the same room. */
let lights = { own: new Float32Array(0), web: new Float32Array(0) };
function paint(cells, w, h, eye, at, cycle, pour, up, f, x, y, palette, page, clock, calm, from, short) {
    exports.OPENING_WORK.inked += cells.length;
    const { places, inks } = (0, darkmatter_1.placesOf)(cycle);
    // The map's own moments (`drawOpening`).
    const flight = calm ? 1 : (0, soup_grid_1.clamp01)(f / darkmatter_1.OPENING.flight);
    const infant = (0, soup_grid_1.clamp01)((f - darkmatter_1.OPENING.flight) / (darkmatter_1.OPENING.pour - darkmatter_1.OPENING.flight));
    const t = (0, soup_grid_1.clamp01)((f - darkmatter_1.OPENING.pour) / (darkmatter_1.OPENING.full - darkmatter_1.OPENING.pour));
    const soup = soup_1.SOUP.on && layers_1.SEEING.layer !== 'weight';
    const thin = soup ? 0 : (0, soup_grid_1.clamp01)((f - darkmatter_1.OPENING.full) / (darkmatter_1.OPENING.gone - darkmatter_1.OPENING.full));
    const ground = (0, engine_1.dye)(palette, 'nigrosine');
    const dusk = (0, engine_1.mix)(ground, (0, engine_1.dye)(palette, 'royal-blue'), 0.35);
    const black = (0, engine_1.pixel)(0, 0, 0);
    // (Out of the crunch's black by degrees: from inside there is no pale flash.)
    const floor = flight < 1 ? (0, engine_1.mix)(black, dusk, (0, cycle_1.ease)(flight)) : (0, engine_1.mix)((0, engine_1.mix)(dusk, ground, (0, cycle_1.ease)(infant)), page, (0, cycle_1.ease)(thin));
    const ramp = (0, darkmatter_1.openingRamp)(inks, palette, ground);
    const near = nearOf(cycle, x, y, from);
    cells.fill(floor);
    const glow = up * (0, cycle_1.ease)((flight - GLOWS) / (1 - GLOWS));
    if (pour !== null && places.length > 0 && glow > 0) {
        const flow = calm ? 0 : ((clock / darkmatter_1.OPENING.rings) * soup_grid_1.TAU) / 5;
        const { lit: hard, lift, rims } = (0, darkmatter_1.openingLight)(infant, t, thin, flow, REACH);
        // (Drawn so much larger than on the map, a heart's sharp rim would be a disc: a soft one.)
        const lit = hard.map((_, d) => { let sum = 0; for (let k = -5; k <= 5; k += 1)
            sum += hard[Math.min(REACH - 1, Math.abs(d + k))]; return sum / 11; });
        // (And its light so much nearer is no brighter: over that breadth the palest ink would be a flat white disc.)
        const near1 = 1 - (0, cycle_1.ease)(t);
        for (let d = 0; d < REACH; d += 1)
            lit[d] += (1 - Math.exp(-0.85 * lit[d]) - lit[d]) * near1;
        const front = (0, darkmatter_1.openingFront)(t, calm);
        // (As the colours pour, each area comes to the size the map has it: what the soup begins from. And while it is larger, the nearer the brighter.)
        const most = near.size.reduce((a, one) => Math.max(a, one), 1);
        // Each place's light by how far along it a square is: what it has of itself, and what it has for each part of the web's thickness there.
        if (lights.own.length !== places.length * REACH)
            lights = { own: new Float32Array(places.length * REACH), web: new Float32Array(places.length * REACH) };
        const { own, web } = lights;
        for (let k = 0, q = 0; k < places.length; k += 1) {
            const less = 1 / (1 + (near.size[k] - 1) * near1);
            const gain = 4 * (1 + (0.6 + 0.8 * (near.size[k] / most) ** 1.5 - 1) * near1);
            for (let far = 0; far < REACH; far += 1, q += 1) {
                const age = t <= 0 ? -1 : front - far;
                const edge = age < 0 ? 0 : Math.min(1, age / 16);
                const rim = age < 0 || age >= REACH ? 0 : rims[age | 0];
                own[q] = gain * (lit[(far * less) | 0] + 0.16 * edge * rim);
                web[q] = gain * edge * (lift[far] + 0.5 * rim);
            }
        }
        // (Until they have poured the palest ink, all but white, is the nearest one's alone, and only strewn in it: large as it is, it fills the sky with its colour, never with a flat white.)
        const nearest = near.size.reduce((a, one, k) => (one > near.size[a] ? k : a), 0);
        const tops = Float32Array.from({ length: places.length * 5 }, (_, i) => 4.2 - (i === nearest * 5 ? 0.85 : 1.6) * near1);
        const { luck, dither } = lucks;
        const { place, far: fars, level: levels, again } = squaresOf(cycle, pour, at, luck);
        const goes = (0, cycle_1.ease)(thin);
        // (Two loops: the one there is most of the time asks nothing of a cell but its light.)
        if (glow >= 1 && thin <= 0)
            for (let c = 0; c < cells.length; c += 1) {
                const q = fars[c];
                const v = own[q] + levels[c] * web[q];
                const top = tops[place[c]];
                const n = (v < top ? v : top) + dither[c];
                if (n >= 1)
                    cells[c] = ramp[place[c] + (n >= 4 ? 4 : n | 0)];
            }
        else
            for (let c = 0; c < cells.length; c += 1) {
                if (luck[c] >= glow)
                    continue;
                if (thin > 0 && 0.5 * again[c] + 0.5 * levels[c] < thin * 1.02) {
                    if (luck[c] < goes)
                        cells[c] = 0;
                    continue;
                }
                const q = fars[c];
                const v = own[q] + levels[c] * web[q];
                const top = tops[place[c]];
                const n = (v < top ? v : top) + dither[c];
                if (n >= 1)
                    cells[c] = ramp[place[c] + (n >= 4 ? 4 : n | 0)];
                else if (luck[c] < goes)
                    cells[c] = 0;
            }
    }
    if (flight < 1) {
        rush(cells, w, h, eye, near, ramp, flight, from, short);
        const { full } = (0, darkmatter_1.collapseInks)(cycle, palette);
        const white = (0, engine_1.dye)(palette, 'white');
        drawPoint(cells, w, h, eye, flight, from, white, full.length === 0 ? white : full[Math.floor(clock / darkmatter_1.KNOT.step) % full.length]);
    }
    // FOUR WAYS OF SEEING, WEIGHT: on the map's own scale, as the map's opening is, and thinning as the chart comes.
    if (layers_1.SEEING.layer === 'weight') {
        const keeps = 1 - (0, cycle_1.ease)((f - darkmatter_1.OPENING.full) / (darkmatter_1.OPENING.gone - darkmatter_1.OPENING.full));
        (0, weigh_web_1.weighLight)(cells, w, palette, page, keeps);
        if (keeps >= 1)
            for (let i = 0; i < cells.length; i += 1)
                if (cells[i] === 0)
                    cells[i] = page;
    }
}
