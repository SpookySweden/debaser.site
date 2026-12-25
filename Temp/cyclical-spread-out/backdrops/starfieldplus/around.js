"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AROUND = void 0;
exports.setSources = setSources;
exports.streamAt = streamAt;
exports.drawAround = drawAround;
/**
 * WHAT IS ROUND A BLACK HOLE (OMEGA GRAND; Luke, 2026-12-11: the holes "do not have anything touching them, going into them, or
 * surrounding them much, it feels odd that they sit there like that"): for the hole `./grand.ts` bends the sky with,
 *
 * - streams: long trails of gas and grains drawn off the suns nearest it, winding in, faster and brighter and longer drawn
 *   out, to the frayed edge of its disc and into it;
 * - a crowd of stars packed right up round it, wheeling, faster the nearer in;
 * - a few bright ones swinging close by it, round long orbits, drawn out and seen twice as they pass behind;
 * - close in, streaks of its disc's own matter, and the sky's stars smeared into arcs, packed ever closer toward the dark's
 *   edge: so the edge is drawn by what it bends;
 * - now and then a sun that comes too near, and is pulled apart into a trail: half of it thrown out, half wound in.
 *
 * Everything is worked out in the hole's own radii, in its disc's plane (`GRAND_PLANE`), from the clock alone: nothing is
 * kept. Each is drawn where the hole bends its light to: those behind it before the hole is drawn over them (`behind`), and
 * those in front after. Only cells; and only in so many colours (`ink`).
 */
const engine_1 = require("../engine");
const grand_1 = require("./grand");
const around_quick_1 = require("./around-quick");
const layers_1 = require("../seeing/layers");
const on_page_1 = require("./on-page");
/** For the checks, as `GRAND` is: off, a hole has nothing round it (or no sun is pulled apart). */
exports.AROUND = { on: true, torn: true };
const { PX, PZ, QX, QY, QZ, NX, NY, NZ } = grand_1.GRAND_PLANE;
/** The nearest suns that its streams come from: one close by, one farther, one far; each well round from the others. */
const FROM_OFF = [8, 17, 28];
const FROM_MOST = 40;
const APART = 1.1;
let sources = [];
let sourcesOf = null;
/** The layer (FOUR WAYS OF SEEING) the colours kept were made in. */
let sourcesIn = 'off';
const known = new Map();
/** Takes the suns round a hole at (`x`, `y`, `z`), `radius` its own radius. */
function setSources(suns, colourOf, x, y, z, radius) {
    const key = `${x}/${y}/${z}/${radius}`;
    if (suns !== sourcesOf || sourcesIn !== layers_1.SEEING.layer) {
        known.clear();
        skyColours = Array.from({ length: SKY_INKS }, (_, n) => (suns.length === 0 ? 0 : colourOf(Math.floor((n * suns.length) / SKY_INKS))));
    }
    sourcesOf = suns;
    sourcesIn = layers_1.SEEING.layer;
    const kept = known.get(key);
    if (kept !== undefined) {
        sources = kept.sources;
        (0, grand_1.setArms)(kept.arms);
        return;
    }
    const all = [];
    suns.forEach((sun, n) => {
        const [dx, dy, dz] = [(sun.x - x) / radius, (sun.y - y) / radius, (sun.z - z) / radius];
        const far = Math.hypot(dx, dy, dz);
        const [p, q] = [dx * PX + dz * PZ, dx * QX + dy * QY + dz * QZ];
        // (From a sun a long way off, it is seen only as it nears.)
        const nearer = Math.min(1, FROM_MOST / far);
        all.push({ n, far, turn: Math.atan2(q, p), off: Math.max(8, Math.hypot(p, q) * nearer), over: (dx * NX + dy * NY + dz * NZ) * nearer, colour: 0 });
    });
    all.sort((a, b) => a.far - b.far);
    const taken = [];
    for (const least of FROM_OFF) {
        const one = all.find((s) => s.far >= least && taken.every((t) => Math.abs(Math.atan2(Math.sin(t.turn - s.turn), Math.cos(t.turn - s.turn))) > APART));
        if (one !== undefined)
            taken.push(one);
    }
    // (Too few suns about: out of the dark, from as far off.)
    for (let k = taken.length; k < 3; k += 1)
        taken.push({ n: -1, far: 0, turn: 0.9 + k * 2.2, off: 24 + k * 9, over: (k - 1) * 4, colour: 0 });
    sources = taken.map((s) => ({ turn: s.turn, off: s.off, over: s.over, colour: s.n < 0 ? 0 : colourOf(s.n) }));
    const arms = sources.map((s) => s.turn + grand_1.WIND * Math.log(s.off));
    if (known.size > 40)
        known.clear();
    known.set(key, { sources, arms });
    (0, grand_1.setArms)(arms);
}
/* ---- Its numbers, made once */
let seed = 4177;
const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
};
const bell = () => (random() + random() + random() - 1.5) / 0.75;
/** Grains in a stream, how long one takes to come in (seconds), and how near it is lost in the disc. */
/** (Close in there are twice as many of everything: the second half of each of these lists.) */
const GRAINS = 1000;
const IN_TIME = 34;
const IN_TO = 3.4;
const grain = Array.from({ length: GRAINS * 2 * 3 }, (_, n) => {
    // (In clots: gas comes in lumps.)
    const clot = Math.floor(random() ** 1.4 * 14) / 14;
    return { at: (clot + (random() - 0.5) * 0.11 + (n % 3) * 0.37 + 2) % 1, aside: bell() * 0.5 + (random() < 0.25 ? bell() : 0), over: bell() * 0.6, light: 0.25 + 0.75 * random() ** 2.5, long: 0.4 + random() };
});
/** Stars in the crowd. */
const CROWD = 3600;
const CROWD_IN = 4;
const CROWD_OUT = 22;
const star = Array.from({ length: CROWD * 2 }, (_, n) => {
    // (Thickest close in.)
    const off = n < CROWD ? CROWD_IN * (CROWD_OUT / CROWD_IN) ** (random() ** 1.1) : 3.2 + 11 * random() ** 1.3;
    // A way to circle: its plane tipped any way, but more of them near the disc's.
    const tip = Math.min(1.45, Math.abs(bell()) * 0.75) * (random() < 0.5 ? -1 : 1);
    const node = random() * 6.28319;
    const [cn, sn, ct, st] = [Math.cos(node), Math.sin(node), Math.cos(tip), Math.sin(tip)];
    // Two ways at right angles in it (in the disc's own p, q, n).
    return { off, at: random() * 6.28319, pace: 1.1 * (2.7 / off) ** 1.5, a: [cn, sn, 0], b: [-sn * ct, cn * ct, st], light: random() < 0.06 ? 0.95 : random() < 0.3 ? 0.6 : 0.2 + 0.22 * random(), warm: random() };
});
/** The bright ones that swing close by: each its orbit's long half, how far from round it is, and its two ways. */
const SWING = 9;
const swing = Array.from({ length: SWING }, (_, n) => {
    const tip = (random() - 0.5) * 1.5;
    const node = random() * 6.28319;
    const [cn, sn, ct, st] = [Math.cos(node), Math.sin(node), Math.cos(tip), Math.sin(tip)];
    const half = 7 + n * 1.5;
    const long = 1 - (3.9 + random() * 1.6) / half;
    return { half, long, at: random() * 6.28319, pace: 1.6 * (2.7 / half) ** 1.5, a: [cn, sn, 0], b: [-sn * ct, cn * ct, st], warm: random() };
});
/** A sun pulled apart: how often (seconds), how long it is about, how near it comes; and how many grains it is. */
const TORN_EVERY = 80;
const TORN_FOR = 44;
const TORN_NEAR = 3.6;
const TORN_FIRST = 12;
const TORN = 420;
const torn = Array.from({ length: TORN }, (_, n) => ({ late: (n + random()) / TORN - 0.5, aside: bell(), over: bell(), light: 0.4 + 0.6 * random() }));
/** Streaks of the disc's own matter: how far off, where, how fast, how long drawn out (turns), how far over the disc, how bright. */
const STREAKS = 900;
const streak = Array.from({ length: STREAKS }, () => {
    const off = 2.9 * (13 / 2.9) ** random();
    return { off, at: random() * 6.28319, pace: 1.1 * (2.7 / off) ** 1.5, long: 0.05 + 0.3 * random() ** 2, over: bell() * 0.05 * off, light: 0.2 + 0.5 * random() ** 2, warm: random() };
});
/** The sky's stars that are seen smeared round it: which way, how bright, and which colour. */
const SKY = 3400;
const skyStar = Array.from({ length: SKY }, () => {
    const z = random() * 2 - 1;
    const a = random() * 6.28319;
    const l = Math.sqrt(1 - z * z);
    return { x: Math.cos(a) * l, y: Math.sin(a) * l, z, light: 0.22 + 0.5 * random() ** 3, ink: Math.floor(random() * 9) };
});
/** The colours of so many of the suns about, the sky's own. */
const SKY_INKS = 5;
let skyColours = [];
/* ---- Drawing */
const TONES = 20;
const tableOf = () => new Uint32Array(TONES + 1);
const hot = tableOf();
const gold = tableOf();
const pale = tableOf();
const streamInk = [tableOf(), tableOf(), tableOf()];
const skyInk = Array.from({ length: SKY_INKS }, tableOf);
let inkFor = '';
const put = { x: 0, y: 0, depth: 0, spread: 1, past: 0, vx: 0, vy: 0, vz: 0 };
/**
 * How much of the close-in look there is `far` radii off (twice the matter, the disc's streaks, the smear): all of it inside
 * NEAR.all, none from NEAR.none (ARRIVE_AT) out, smoothly between in the distance's log, which a wheel's notches step
 * evenly: so it comes and goes over several notches, never in one (Luke, 2026-12-11: "in a single zoom it goes from one to
 * the other").
 */
const NEAR = { all: 6, none: 14 };
function nearOf(far) {
    const k = Math.min(1, Math.max(0, Math.log(NEAR.none / far) / Math.log(NEAR.none / NEAR.all)));
    return k * k * (3 - 2 * k);
}
/** Where the place so far along P, Q and N (the hole's radii) is seen, into `put`; false: not ahead. */
function place(camera, w, h, p, q, n) {
    const [x, y, z] = [p * PX + q * QX + n * NX, q * QY + n * NY, p * PZ + q * QZ + n * NZ];
    const past = x * grand_1.grand.ex + y * grand_1.grand.ey + z * grand_1.grand.ez;
    let vx = grand_1.grand.ex * grand_1.grand.far + x;
    let vy = grand_1.grand.ey * grand_1.grand.far + y;
    let vz = grand_1.grand.ez * grand_1.grand.far + z;
    const inv = 1 / Math.sqrt(vx * vx + vy * vy + vz * vz);
    vx *= inv;
    vy *= inv;
    vz *= inv;
    put.past = past;
    put.vx = vx;
    put.vy = vy;
    put.vz = vz;
    put.spread = 1;
    if (past > 0) {
        (0, grand_1.imageOf)(vx, vy, vz, past / (past + grand_1.grand.far));
        vx = grand_1.spot.x;
        vy = grand_1.spot.y;
        vz = grand_1.spot.z;
        put.spread = grand_1.spot.spread;
    }
    return seenAt(camera, w, h, vx, vy, vz);
}
function seenAt(camera, w, h, vx, vy, vz) {
    const depth = vx * camera.fx + vy * camera.fy + vz * camera.fz;
    if (depth < 0.03)
        return false;
    put.depth = depth;
    put.x = w / 2 + ((vx * camera.rx + vy * camera.ry + vz * camera.rz) / depth) * camera.focal;
    put.y = h / 2 - ((vx * camera.ux + vy * camera.uy + vz * camera.uz) / depth) * camera.focal;
    return true;
}
/** The cells in front of the hole, kept till it is drawn; what they were kept for; and whether the thing drawn now is in front, or not to be drawn. */
let frontAt = new Int32Array(8192);
let frontCol = new Uint32Array(8192);
let fronts = 0;
let frontFor = null;
let inFront = false;
let unseen = false;
/** One cell, unless what is there is brighter. */
function cell(pixels, w, h, x, y, colour) {
    const cx = Math.floor(x);
    const cy = Math.floor(y);
    if (cx < 0 || cx >= w || cy < 0 || cy >= h)
        return;
    const i = cy * w + cx;
    if (inFront) {
        if (fronts === frontAt.length) {
            const [at, col] = [new Int32Array(fronts * 2), new Uint32Array(fronts * 2)];
            at.set(frontAt);
            col.set(frontCol);
            [frontAt, frontCol] = [at, col];
        }
        frontAt[fronts] = i;
        frontCol[fronts] = colour;
        fronts += 1;
        return;
    }
    if (unseen)
        return;
    brighter(pixels, i, colour);
}
function brighter(pixels, i, colour) {
    const was = pixels[i];
    if ((was & 255) + ((was >>> 8) & 255) + ((was >>> 16) & 255) < (colour & 255) + ((colour >>> 8) & 255) + ((colour >>> 16) & 255))
        pixels[i] = was === 0 ? (0, on_page_1.onPage)(colour) : colour; // (Over a hole's black an ember stays dim; over the open sky it is never darker than the page.)
}
/** Cells from one place to another, at most so many. */
function stroke(pixels, w, h, x0, y0, x1, y1, most, colour) {
    const far = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
    const n = Math.min(most, Math.ceil(far));
    for (let k = 0; k <= n; k += 1)
        cell(pixels, w, h, x0 + ((x1 - x0) / Math.max(1, far)) * k, y0 + ((y1 - y0) / Math.max(1, far)) * k, colour);
}
const toneOf = (table, light) => table[light <= 0 ? 0 : light >= 1 ? TONES : Math.round(light * TONES)];
/** Past this cosine from straight ahead a thing is off the screen, bent or not; `beside`: and so is the hole, with whatever is seen close in to it. */
let aside = -2;
let beside = false;
/** ...and all that is within so many radii of it is off the screen (`clearWithin`). */
let clear = 0;
/** So many cells past the screen's edge a thing may stand and still put a cell on it (`body`, `stroke`'s start). */
const EDGE = 12;
/** `place`, for a thing nobody asks after where it is off the screen: what lies behind such a hole, and out of sight, is not bent. */
function placeSeen(camera, w, h, p, q, n, twice) {
    // (One with a second picture close in to the hole, `body`'s: only where that is off the screen too.)
    if (!twice || beside) {
        const [x, y, z] = [p * PX + q * QX + n * NX, q * QY + n * NY, p * PZ + q * QZ + n * NZ];
        if (x * grand_1.grand.ex + y * grand_1.grand.ey + z * grand_1.grand.ez > 0) {
            const [vx, vy, vz] = [grand_1.grand.ex * grand_1.grand.far + x, grand_1.grand.ey * grand_1.grand.far + y, grand_1.grand.ez * grand_1.grand.far + z];
            if (vx * camera.fx + vy * camera.fy + vz * camera.fz < aside * Math.sqrt(vx * vx + vy * vy + vz * vz))
                return false;
        }
    }
    return place(camera, w, h, p, q, n);
}
const at3 = { p: 0, q: 0, n: 0, r: 0 };
/** Where a grain of a stream is when `x` of its time is gone (0 to 1): faster the nearer in, as things fall. */
function along(way, x, aside, over) {
    const at = Math.min(WAY - 1e-6, Math.max(0, x * WAY));
    const i = (at | 0) * 5;
    const f = at - (at | 0);
    const r = way[i] + (way[i + 5] - way[i]) * f;
    const turn = way[i + 1] + (way[i + 6] - way[i + 1]) * f + aside * (way[i + 2] + (way[i + 7] - way[i + 2]) * f);
    at3.r = r;
    at3.p = Math.cos(turn) * r;
    at3.q = Math.sin(turn) * r;
    at3.n = way[i + 3] + (way[i + 8] - way[i + 3]) * f + over * (way[i + 4] + (way[i + 9] - way[i + 4]) * f);
}
/** Each stream's way in, at so many steps of its time: how far off, how far round, how wide, how far over, how deep. */
const WAY = 400;
const ways = new WeakMap();
function wayOf(source) {
    const kept = ways.get(source);
    if (kept !== undefined)
        return kept;
    const way = new Float64Array((WAY + 1) * 5);
    for (let n = 0; n <= WAY; n += 1)
        way.set(wayAt(source, n / WAY), n * 5);
    ways.set(source, way);
    return way;
}
function wayAt(source, x) {
    const r = Math.cbrt((source.off ** 1.5 * (1 - x) + IN_TO ** 1.5 * x) ** 2);
    const s = Math.log(source.off / r) / Math.log(source.off / IN_TO);
    const near = Math.min(1, s * 7);
    const wide = 0.035 + 0.2 * near * (1 - 0.6 * s);
    const turn = source.turn + grand_1.WIND * Math.log(source.off / r);
    const fall = Math.max(0, (r - 5.5) / Math.max(1, source.off - 5.5));
    return [r, turn, wide, source.over * fall ** 1.5, r * 0.07 * near * Math.min(1, fall * 3 + 0.15)];
}
/** Where the middle of stream `k` is when `x` of a grain's time is gone, in the hole's radii along its disc's plane and out of it. */
function streamAt(k, x) {
    along(wayOf(sources[k]), x, 0, 0);
    return { ...at3 };
}
/** Draws what is round the hole: what is behind its middle, then (with the same `look`) what is in front. */
function drawAround(pixels, w, h, look, behind, ink) {
    if (!exports.AROUND.on || look.part <= 0 || sources.length < 3)
        return;
    if (behind || frontFor !== look) {
        fronts = 0;
        unseen = !behind;
        drawAll(pixels, w, h, look, ink);
        inFront = false;
        unseen = false;
        frontFor = look;
    }
    if (behind)
        return;
    for (let n = 0; n < fronts; n += 1)
        brighter(pixels, frontAt[n], frontCol[n]);
    frontFor = null;
}
/* (One grain, and one star, each by itself: called thousands of times a picture they are made fast once and stay so, `body.ts` `someGrains`.) */
function streamed(pixels, look, w, h, way, own, g, dark, most) {
    const { camera, clock } = look;
    const { far } = grand_1.grand;
    const x = (g.at + clock / IN_TIME) % 1;
    along(way, x, g.aside, g.over);
    const r = at3.r;
    if (!placeSeen(camera, w, h, at3.p, at3.q, at3.n, false))
        return;
    inFront = put.past <= 0;
    // (None of it still out of the disc's plane across the dark itself.)
    if (inFront && r > 5.5 && put.vx * grand_1.grand.ex + put.vy * grand_1.grand.ey + put.vz * grand_1.grand.ez > dark)
        return;
    const [x0, y0] = [put.x, put.y];
    if (x0 < -8 || x0 > w + 8 || y0 < -8 || y0 > h + 8)
        return;
    // From near the hole, a stream far out from it is seen far round the sky (a grain `r` radii out is `r / far` of the way round
    // to it), and the whole view is hatched: out past the camera's own distance from the hole it fades, and is gone by one and six
    // tenths of it (so, from 28 radii or farther, nothing changes).
    const passing = Math.min(1, Math.max(0, (1.6 * far - r) / (0.6 * far)));
    if (passing <= 0)
        return;
    const light = passing * g.light * Math.min(1, x * 14) * Math.min(1, (r - IN_TO) / 0.8 + 0.2) * (0.5 + 0.5 * Math.min(1, 7 / r));
    const ahead = x + 0.011 * g.long;
    along(way, Math.min(1, ahead), g.aside, g.over);
    const table = r < 7.5 ? hot : own;
    if (!place(camera, w, h, at3.p, at3.q, at3.n))
        cell(pixels, w, h, x0, y0, toneOf(table, light));
    else
        stroke(pixels, w, h, x0, y0, put.x, put.y, most, toneOf(table, light));
}
function crowded(pixels, look, w, h, j, dark) {
    const { camera, clock, black } = look;
    const s = star[j];
    if (s.off * 1.001 < clear)
        return;
    const turn = s.at + clock * s.pace;
    const [c, n] = [Math.cos(turn) * s.off, Math.sin(turn) * s.off];
    if (!placeSeen(camera, w, h, s.a[0] * c + s.b[0] * n, s.a[1] * c + s.b[1] * n, s.b[2] * n, s.light > 0.5))
        return;
    inFront = put.past <= 0;
    // (Few of them across the dark itself.)
    if (inFront && (j & 3) !== 0 && put.vx * grand_1.grand.ex + put.vy * grand_1.grand.ey + put.vz * grand_1.grand.ez > dark)
        return;
    body(pixels, w, h, camera, s.warm < 0.6 ? gold : s.warm < 0.85 ? hot : pale, s.light, black, s.light > 0.5, 0);
}
function drawAll(pixels, w, h, look, ink) {
    const { camera, clock, colour, white, black, part } = look;
    const key = `${colour}/${white}/${black}/${sources.map((s) => s.colour)}/${skyColours}`;
    if (key !== inkFor) {
        inkFor = key;
        for (let n = 0; n <= TONES; n += 1) {
            const k = n / TONES;
            hot[n] = (0, engine_1.mix)(black, (0, engine_1.mix)(colour, white, 0.1 + 0.6 * k * k), k);
            gold[n] = (0, engine_1.mix)(black, (0, engine_1.mix)(colour, white, 0.45 * k), k);
            pale[n] = (0, engine_1.mix)(black, white, k);
            skyInk.forEach((table, at) => (table[n] = (0, engine_1.mix)(black, (0, engine_1.mix)(skyColours[at] || white, white, 0.25 * k), k)));
            sources.forEach((s, at) => (streamInk[at][n] = (0, engine_1.mix)(black, (0, engine_1.mix)(s.colour === 0 ? colour : s.colour, colour, 0.3), k)));
        }
    }
    if (ink !== undefined)
        for (const table of [hot, gold, pale, ...streamInk, ...skyInk])
            for (const c of table)
                ink.add(c).add((0, on_page_1.onPage)(c));
    const far = grand_1.grand.far;
    const wide = Math.cos(Math.min(Math.PI, Math.atan(Math.hypot(w / 2 + EDGE, h / 2 + EDGE) / camera.focal) + grand_1.grand.ring + 0.01));
    aside = wide;
    beside = grand_1.grand.ex * camera.fx + grand_1.grand.ey * camera.fy + grand_1.grand.ez * camera.fz < wide;
    clear = (0, grand_1.clearWithin)(camera, w, h, 60);
    // Seen from far off it is all a few cells: fewer of them do.
    const detail = look.share ?? 1;
    const share = part * Math.min(1, 26 / far) * detail;
    // Close in: twice as much, and the disc's streaks (`nearOf`).
    const near = nearOf(far);
    const dark = Math.cos(Math.min(3, grand_1.grand.edge * 0.985));
    const smear = near * part * Math.min(1, detail * 1.2);
    const most = Math.max(1, Math.min(12, Math.round(150 / far)));
    const streams = sources.map((source) => Math.round(GRAINS * Math.min(1, share * (0.6 + source.off / 40)) * (1 + near)));
    const crowd = Math.round(CROWD * share * (1 + near));
    const streaks = Math.round(STREAKS * near * share);
    const quick = look.page !== undefined && quickly(pixels, w, h, look, dark, smear, streams, most, crowd, streaks);
    around_quick_1.ROUNDS.last = quick ? 'kernel' : 'plain';
    if (!quick)
        smeared(pixels, w, h, camera, smear);
    // The streams.
    for (let k = 0; k < 3 && !quick; k += 1) {
        const way = wayOf(sources[k]);
        const many = streams[k];
        const table = streamInk[k];
        for (let j = 0; j < many; j += 1)
            streamed(pixels, look, w, h, way, table, grain[j * 3 + k], dark, most);
    }
    // The crowd.
    for (let j = 0; j < crowd && !quick; j += 1) {
        crowded(pixels, look, w, h, j, dark);
    }
    // Streaks of its disc.
    for (let j = 0; j < streaks && !quick; j += 1) {
        const s = streak[j];
        if (s.off * 1.1 < clear)
            continue;
        let turn = s.at + clock * s.pace;
        let [x0, y0, was] = [0, 0, 0];
        const table = s.warm < 0.75 ? hot : s.warm < 0.9 ? gold : streamInk[j % 3];
        for (let n = 0; n <= 3; n += 1, turn += s.long / 3) {
            if (!place(camera, w, h, Math.cos(turn) * s.off, Math.sin(turn) * s.off, s.over))
                break;
            const side = put.past > 0 ? 1 : -1;
            // (Thin at its tail.)
            if (n > 0 && side === was && Math.abs(put.x - x0) + Math.abs(put.y - y0) < 70 && put.x > -20 && put.x < w + 20 && put.y > -20 && put.y < h + 20) {
                inFront = side < 0;
                stroke(pixels, w, h, x0, y0, put.x, put.y, 60, toneOf(table, s.light * (0.4 + 0.2 * n)));
            }
            [x0, y0, was] = [put.x, put.y, side];
        }
    }
    // Those that swing close by.
    for (const s of swing) {
        const mean = (s.at + clock * s.pace) % 6.28319;
        let e = mean + s.long * Math.sin(mean);
        for (let n = 0; n < 4; n += 1)
            e -= (e - s.long * Math.sin(e) - mean) / (1 - s.long * Math.cos(e));
        const c = (Math.cos(e) - s.long) * s.half;
        const n = Math.sin(e) * Math.sqrt(1 - s.long * s.long) * s.half;
        if (!place(camera, w, h, s.a[0] * c + s.b[0] * n, s.a[1] * c + s.b[1] * n, s.b[2] * n))
            continue;
        inFront = put.past <= 0;
        body(pixels, w, h, camera, s.warm < 0.5 ? pale : s.warm < 0.8 ? gold : hot, 1, black, true, far < 40 ? 2 : 1);
    }
    // The one pulled apart.
    const since = (clock + TORN_EVERY - TORN_FIRST) % TORN_EVERY;
    if (exports.AROUND.torn && clock > 0 && since < TORN_FOR) {
        const when = since - 14;
        const round = Math.floor((clock + TORN_EVERY - TORN_FIRST) / TORN_EVERY);
        const node = round * 2.4;
        const [cn, sn] = [Math.cos(node), Math.sin(node)];
        const gone = Math.min(1, (TORN_FOR - since) / 10);
        // Whole until it nears, then spread out along its way: those ahead thrown out, those behind wound in.
        const spread = 0.03 + Math.max(0, when + 2.5) ** 1.25 * 0.5;
        const table = streamInk[round % 3];
        for (let j = 0; j < TORN * Math.min(1, share * 1.5); j += 1) {
            const g = torn[j];
            const t = when + g.late * Math.min(30, spread * 2);
            // A fall past it and away again (a parabola), by how long before or after its nearest.
            const b = (t * 1.5 * 0.9) / TORN_NEAR ** 1.5;
            const k = Math.cbrt(b + Math.sqrt(b * b + 1));
            const tan = k - 1 / k;
            let r = TORN_NEAR * (1 + tan * tan);
            let turn = node + 2 * Math.atan(tan);
            if (g.late < 0 && t > 0) {
                // (What is caught: round and round, ever nearer.)
                const caught = Math.min(1, t / 5);
                r = r * (1 - caught) + (3.6 + 2.6 * (g.late + 0.5)) * caught;
                turn += caught * t * 0.45;
            }
            const loose = Math.min(1, spread * 0.4);
            const lost = Math.min(1, (13 / r) ** 2);
            r *= 1 + g.aside * 0.07 * loose;
            const [p, q] = [Math.cos(turn) * r, Math.sin(turn) * r];
            // (Its way in is tipped from the disc.)
            const n = (p * -sn + q * cn) * 0.35 + g.over * 0.25 * loose + (when < -2 ? g.aside * 0.12 : 0);
            if (!place(camera, w, h, p, q, n))
                continue;
            inFront = put.past <= 0;
            const light = g.light * gone * (when < 0 ? 1 : Math.max(0.35, 1 - spread * 0.02)) * (when < -2.5 ? 1 : lost);
            cell(pixels, w, h, put.x, put.y, toneOf(r < 6 ? hot : table, light));
            if (spread < 0.4)
                cell(pixels, w, h, put.x + g.aside * 1.4, put.y + g.over * 1.4, toneOf(table, light));
        }
    }
}
/** The smear, the streams, the crowd and the streaks by the kernel (`around-quick.ts`), laid as they are here; false: nothing is laid. */
const DEALT = { grain, star, streak, sky: skyStar, suns: SKY_INKS, way: WAY };
function quickly(pixels, w, h, look, dark, smear, streams, most, crowd, streaks) {
    const { camera, clock, black } = look;
    const smears = smear > 0 && grand_1.grand.front && !unseen ? Math.round(SKY * smear) : 0;
    const laid = (0, around_quick_1.roundBy)(DEALT, grand_1.grand, { camera, w, h, clock, aside, beside, clear, dark, unseen, smear: smears, ways: sources.map(wayOf), streams, most, crowd, streaks });
    if (laid === null)
        return false;
    const tables = [hot, gold, pale, ...streamInk, ...skyInk];
    const { cells, at, ink, arcs, arc: drawn } = laid;
    for (let n = 0; n < arcs * 4; n += 4) {
        const own = drawn[n + 3];
        (0, grand_1.arc)(pixels, w, h, drawn[n], drawn[n + 1], drawn[n + 2], tables[own >> 5][own & 31], black);
    }
    layList(pixels, cells, at, ink, tables);
    if (smears > 0) {
        inFront = false;
        closest(pixels, w, h, camera, smears);
    }
    return true;
}
function layList(pixels, cells, at, ink, tables) {
    while (frontAt.length < fronts + cells) {
        const [more, col] = [new Int32Array(frontAt.length * 2), new Uint32Array(frontAt.length * 2)];
        more.set(frontAt);
        col.set(frontCol);
        [frontAt, frontCol] = [more, col];
    }
    for (let n = 0; n < cells; n += 1) {
        const own = ink[n];
        const colour = tables[(own & (around_quick_1.FRONT - 1)) >> 5][own & 31];
        if (own < around_quick_1.FRONT)
            brighter(pixels, at[n], colour);
        else {
            frontAt[fronts] = at[n];
            frontCol[fronts] = colour;
            fronts += 1;
        }
    }
}
/** The sky's stars round it, each drawn out along its edge: where it is seen, and again close in by the dark, where the whole sky is packed. */
function smeared(pixels, w, h, camera, part) {
    if (part <= 0 || !grand_1.grand.front || unseen)
        return;
    inFront = false;
    const many = Math.round(SKY * part);
    for (let j = 0; j < many; j += 1) {
        const s = skyStar[j];
        const table = s.ink < SKY_INKS ? skyInk[s.ink] : pale;
        (0, grand_1.imageOf)(s.x, s.y, s.z);
        if (grand_1.spot.spread > 1.25 && seenAt(camera, w, h, grand_1.spot.x, grand_1.spot.y, grand_1.spot.z))
            bow(pixels, w, h, put.x, put.y, grand_1.spot.spread, s.light * Math.min(1, (grand_1.spot.spread - 1.25) * 2), table);
        (0, grand_1.twinAt)(s.x, s.y, s.z);
        if (seenAt(camera, w, h, grand_1.spot.x, grand_1.spot.y, grand_1.spot.z))
            bow(pixels, w, h, put.x, put.y, grand_1.spot.spread, s.light, table);
    }
    closest(pixels, w, h, camera, many);
}
/** Right at the edge the sky is seen again and again, each time closer to it and fainter. */
function closest(pixels, w, h, camera, many) {
    const inner = Math.max(0.004, grand_1.grand.inner - grand_1.grand.edge);
    // (As many for how long that edge is.)
    const closer = Math.max(9, Math.round(22 / Math.max(0.5, Math.sin(Math.min(1.57, grand_1.grand.edge)) * 2)));
    for (let j = 0; j < many; j += closer) {
        const s = skyStar[j];
        const turn = Math.atan2(s.y, s.x);
        const off = grand_1.grand.edge + inner * (0.5 + 0.5 * s.z) ** 1.5;
        const [c, n] = [Math.cos(off), Math.sin(off)];
        const l = Math.hypot(grand_1.grand.ex, grand_1.grand.ez) || 1;
        const [ax, az] = [grand_1.grand.ez / l, -grand_1.grand.ex / l];
        const [bx, by, bz] = [grand_1.grand.ey * az, grand_1.grand.ez * ax - grand_1.grand.ex * az, -grand_1.grand.ey * ax];
        const [ca, sa] = [Math.cos(turn) * n, Math.sin(turn) * n];
        if (seenAt(camera, w, h, grand_1.grand.ex * c + ax * ca + bx * sa, grand_1.grand.ey * c + by * sa, grand_1.grand.ez * c + az * ca + bz * sa))
            bow(pixels, w, h, put.x, put.y, 3 + s.light * 6, s.light * 0.75, s.ink < SKY_INKS ? skyInk[s.ink] : pale);
    }
}
/** A star drawn out along a ring round the hole, fading to its ends. */
function bow(pixels, w, h, sx, sy, spread, light, table) {
    if (sx < -20 || sx > w + 20 || sy < -20 || sy > h + 20)
        return;
    const ox = sx - grand_1.grand.hx;
    const oy = sy - grand_1.grand.hy;
    const out = Math.hypot(ox, oy);
    if (out < 3)
        return;
    const half = Math.min(2 + spread * 2.5, out * 0.5, 26);
    const c = Math.cos(1 / out);
    const s1 = Math.sin(1 / out);
    for (let way = -1; way <= 1; way += 2) {
        const s = way * s1;
        let ax = ox;
        let ay = oy;
        for (let n = way < 0 ? 0 : 1; n <= half; n += 1) {
            cell(pixels, w, h, grand_1.grand.hx + ax, grand_1.grand.hy + ay, toneOf(table, light * (1 - (0.7 * n) / half)));
            const next = ax * c - ay * s;
            ay = ax * s + ay * c;
            ax = next;
        }
    }
}
/** A star where `put` has it: a cell, or the arc it is drawn out to; and, behind, its second picture. `big`: 0 one cell, 1 and 2 a small glow. */
function body(pixels, w, h, camera, table, light, black, twice, big) {
    const { x, y, spread, past, vx, vy, vz } = put;
    if (x >= -4 && x < w + 4 && y >= -4 && y < h + 4) {
        if (spread > 1.7 && twice && !unseen)
            (0, grand_1.arc)(pixels, w, h, x, y, spread, toneOf(table, (0, grand_1.drawnOut)(light * 0.8, spread)), black);
        cell(pixels, w, h, x, y, toneOf(table, light));
        if (big > 0) {
            for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
                cell(pixels, w, h, x + dx, y + dy, toneOf(table, light * 0.8));
                if (big > 1)
                    cell(pixels, w, h, x + dx * 2, y + dy * 2, toneOf(table, light * 0.4));
            }
            if (big > 1)
                for (const [dx, dy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]])
                    cell(pixels, w, h, x + dx, y + dy, toneOf(table, light * 0.5));
        }
    }
    if (!twice || unseen || past <= 0.5)
        return;
    // (As a lens shows a thing not far behind it: on the far side, closer in. Closer than the dark's edge, it is not seen.)
    const c = vx * grand_1.grand.ex + vy * grand_1.grand.ey + vz * grand_1.grand.ez;
    const s = Math.sqrt(Math.max(1e-9, 1 - c * c));
    const off = Math.atan2(s, c);
    const round = (Math.sqrt(off * off + (4 * grand_1.grand.ring * grand_1.grand.ring * past) / (past + grand_1.grand.far)) - off) / 2;
    if (round <= grand_1.grand.edge)
        return;
    const wide = Math.min(40, round / Math.max(1e-3, off));
    const [along, aside] = [Math.cos(round) + (c / s) * Math.sin(round), -Math.sin(round) / s];
    if (!seenAt(camera, w, h, grand_1.grand.ex * along + vx * aside, grand_1.grand.ey * along + vy * aside, grand_1.grand.ez * along + vz * aside))
        return;
    (0, grand_1.arc)(pixels, w, h, put.x, put.y, wide, toneOf(table, (0, grand_1.drawnOut)(light * 0.6 * Math.min(1, past / 4), wide)), black);
}
