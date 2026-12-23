"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.NEBULAE_SEEN = exports.TICKS = exports.standNebulae = exports.NEBULAE = void 0;
exports.endNebulae = endNebulae;
exports.drawNebulae = drawNebulae;
exports.throughNebulae = throughNebulae;
const helper_1 = require("./helper");
const kept_1 = require("./kept");
/** THE SWITCH: star-birth and dark clouds in place of the galaxy's old coloured gas. OFF for visitors (Luke, 2026-12-23: "features that need work"). */
exports.NEBULAE = { on: false };
const SOURCES = new WeakMap();
const standNebulae = (sky, source) => void SOURCES.set(sky, source);
exports.standNebulae = standNebulae;
/** The steps a cycle is cut into: a middling star-birth cloud lives 56 of them, so one is about as far as its front is thick. */
exports.TICKS = 512;
/** Seconds a cloud's first picture comes up in, and a newer one takes the last one's place in. */
const RISE = 1.6;
const SWAP = 0.7;
/** ...and how much quicker, at the most, the sky round you comes up over a cloud's own picture from outside. */
const QUICKER = 5;
/** How fine a cloud is worked out, by how many cells it is from its middle to its edge (a galaxy may have a hundred: the far ones must cost next to nothing). A big one's first is `FIRST`. */
const FIRST = 32;
const SIDES = [{ side: 16, to: 9 }, { side: 32, to: 24 }, { side: 56, to: 64 }, { side: 96, to: Infinity }];
/** Smaller than this (cells) it is not drawn at all. */
const SPECK = 1.6;
/** From within (this many of its sizes from its middle) it is seen all round; and it is let go again so much farther out. */
const ROUND = 1.32;
const LET_GO = 1.42;
/** The most dots across a tile. */
const MOST = { outside: 320, within: 100 };
/** How far out of place (cells) a picture may be before one from here is asked for; and so far that a rough one now is better than a fine one later. */
const OUT = { fine: 1.4, round: 4, rough: 9 };
/** Asked and not answered, at the most, of what can't wait: one being looked at, one to go on with. */
const ASKED = 2;
/** What can wait (a finer one, the next tick) waits so many times as long as the last look took: a small machine draws its own pictures more slowly while its helper is at work, so the helper rests more than it works; and as you fly, when a picture costs the most, longer. */
const REST = 3;
const REST_FLYING = 6;
/** A need from here on can't wait. */
const AT_ONCE = 40;
/** While the sky stands still (moves by less than `still` cells a picture) its rows are gone over in four turns; by less than `moved` in three, up to `more` in two, and past that every other row stands for two. */
const ROWS = { still: 0.05, moved: 0.5, more: 1.4 };
/** Seconds a cloud out of sight keeps its picture. */
const FORGET = 20;
let helper = null;
let held = null;
/** What the last picture did (the checks and the timings read it). */
exports.NEBULAE_SEEN = { clouds: 0, drawn: 0, cells: 0, bytes: 0, looks: 0, waited: 0, within: 0 };
/** The helper, started the first time it is wanted (its own file is only then fetched); null: on its way; false: none here. */
let fetching = false;
let missing = false;
function helperNow() {
    if (helper !== null)
        return helper;
    if (missing)
        return false;
    if (helper_1.nebulaThread.start !== null)
        return (helper = (0, helper_1.createHelper)(() => helper_1.nebulaThread.start()));
    if (typeof Worker === 'undefined')
        return false;
    if (!fetching) {
        fetching = true;
        // (A file that fails to load: the old clouds stay.)
        void Promise.resolve().then(() => __importStar(require('./boot'))).catch(() => {
            missing = true;
        });
    }
    return null;
}
/** Forgets everything and ends the helper (the checks; a sky let go is forgotten by itself). */
function endNebulae() {
    helper?.end();
    helper = null;
    held = null;
    restTill = 0;
}
const newView = (now) => ({ members: [], here: true, shown: null, old: null, waits: null, swapped: 1, risen: 0, asked: false, took: 0.3, out: 0, drift: 0, moved: 0, of: null, seenAt: now });
function newCloud(stood, now) {
    const c = { stood, side: 0, e: { x: 0, y: 0, z: 0, fx: 0, fy: 0, fz: 1, rx: 1, ry: 0, rz: 0, ux: 0, uy: 1, uz: 0, focal: 1 }, off: 0, cells: 0, ahead: false, view: newView(now) };
    c.view.members.push(c);
    return c;
}
const forget = (v) => void Object.assign(v, { shown: null, old: null, waits: null, swapped: 1, risen: 0 });
/** How far (cells) a picture made elsewhere is out of place at the most, seen from here. */
function outOf(shot, v, camera) {
    const { focal } = camera;
    if (v.members.length === 0)
        return 0;
    const c = v.members[0];
    if (shot.round) {
        // From within, the near walls are about a third of a block off.
        const least = v.members.reduce((s, m) => Math.min(s, m.stood.size), Infinity);
        return (Math.hypot(camera.x - shot.x, camera.y - shot.y, camera.z - shot.z) / (0.35 * least)) * focal;
    }
    const [dx, dy, dz] = [c.e.x - shot.x, c.e.y - shot.y, c.e.z - shot.z];
    const moved = Math.sqrt(dx * dx + dy * dy + dz * dz);
    // From outside the tile turns with you; what is out is the cloud's depth before and behind that plane.
    const off = Math.max(c.off, ROUND);
    const was = Math.hypot(shot.x, shot.y, shot.z);
    const turned = Math.sqrt(Math.max(0, moved * moved - (c.off - was) ** 2)) / off;
    return (0.6 * turned + (0.35 * Math.abs(Math.log(off / was))) / off) * c.cells;
}
/** A picture takes the shown one's place (after the one now doing so, if there is one: nothing jumps). */
const newer = (v, shot) => {
    if (v.shown !== null && v.swapped < 1) {
        v.waits = shot;
        return;
    }
    if (v.shown !== null) {
        v.old = v.shown;
        v.swapped = 0;
    }
    v.shown = { a: shot, b: null, part: 0, turned: 0 };
};
/** One picture's worth of time for what a view shows. */
function goOn(v, now, dt, up, quick = 1) {
    if (v.shown === null)
        return;
    const { a, b } = v.shown;
    if (b !== null) {
        const pair = v.shown;
        const want = Math.max(0, Math.min(1, (now.tick - a.tick) / (b.tick - a.tick)));
        if (now.still) {
            if (want >= 1)
                newer(v, b);
        }
        else {
            // (Time turned round: what it has turned into so far is where it goes back from.)
            if (want < pair.part - 0.02 || (want === 0 && now.pace !== 0 && now.pace > 0 !== b.tick > a.tick))
                v.shown = { a: { ...a, tick: a.tick + (b.tick - a.tick) * pair.part }, b: null, part: 0, turned: 0 };
            else
                pair.part = Math.max(pair.part, Math.min(pair.part + dt / SWAP, want));
            if (pair.part >= 1)
                v.shown = { a: b, b: null, part: 0, turned: 0 };
        }
    }
    const out = outOf(v.shown.a, v, now.camera);
    if (dt > 0)
        v.drift += (Math.max(0, (out - v.out) / dt) - v.drift) * Math.min(1, dt * 3);
    v.moved = v.of === v.shown.a ? Math.abs(out - v.out) : v.moved;
    v.of = v.shown.a;
    v.out = out;
    if (v.old !== null && (v.swapped = Math.min(1, v.swapped + (dt / SWAP) * (1 + Math.min(4, v.drift / OUT.rough)))) >= 1) {
        v.old = null;
        const { waits } = v;
        v.waits = null;
        if (waits !== null)
            newer(v, waits);
    }
    v.risen = Math.max(0, Math.min(1, v.risen + ((up ? quick : -1) * dt) / RISE));
}
/** How much of a picture's light (and of what it hides) is left where its cloud, nearer now, gives less than when it was looked at. */
function thinned(shot, clouds, by = kept_1.lightAt) {
    const c = clouds.get(shot.near);
    return c === undefined ? 1 : Math.min(1, by(c.off) / by(shot.off));
}
/**
 * Which cells (their own `WHICH`, 0 to 256: from, to) are left to a cloud's own picture while the sky round you shows it too: those the round one does
 * not fill with it. So one goes over into the other, and no cell ever has the cloud twice.
 */
function leftBy(round, name) {
    if (round.shown === null || round.risen <= 0)
        return [0, 256];
    const most = 256 * round.risen;
    const between = round.old === null ? most : most * round.swapped;
    const now = round.shown.a.names.includes(name);
    const was = round.old !== null && round.old.a.names.includes(name);
    if (now)
        return [was ? most : between, 256];
    return was ? [0, between] : [0, 256];
}
/** Whether a view shows a cloud wholly: it is in its picture, and in the older one still going out. */
const holds = (v, name) => v.shown !== null && v.risen >= 1 && v.shown.a.names.includes(name) && (v.old === null || v.old.a.names.includes(name));
/**
 * Draws the sky's clouds over what lies behind them, the farthest first. False: there are none to draw here (switched off, no source, no
 * helper), and the caller draws the galaxy's old ones.
 */
function drawNebulae(sky, pixels, w, h, camera, how) {
    if (!exports.NEBULAE.on)
        return false;
    const source = SOURCES.get(sky);
    if (source === undefined)
        return false;
    const thread = helperNow();
    if (thread === false || (thread !== null && !thread.alive()))
        return false;
    // (On its way: nothing yet, and never the old clouds for a moment.)
    if (thread === null)
        return true;
    if (held === null || held.sky !== sky) {
        held = { sky, clouds: new Map(), round: newView(how.now), at: how.now, tick: Number.NaN, pace: 0, sheet: new Int32Array(0), wide: 0, row: 0, was: { ...camera }, swing: 0, flies: false, fines: 0, dusty: [] };
        restTill = 0;
        thread.hush(false);
    }
    const { clouds, round } = held;
    // (A tab that slept: no time went by.)
    const dt = Math.max(0, Math.min(0.1, how.now - held.at));
    held.at = how.now;
    held.dusty = [];
    const standing = source(thread);
    if (standing === null)
        return true;
    const tick = standing.f * exports.TICKS;
    if (dt > 0) {
        held.pace += (Math.max(-8, Math.min(8, Number.isNaN(held.tick) ? 0 : (tick - held.tick) / dt)) - held.pace) * Math.min(1, dt * 2);
        held.tick = tick;
    }
    const { focal } = camera;
    const now = { ...how, camera, tick, pace: held.pace, cone: Math.atan(Math.hypot(w, h) / 2 / focal), wide: Math.atan(w / 2 / focal), high: Math.atan(h / 2 / focal), turning: held.swing > ROWS.moved * 0.4, flies: held.flies };
    for (const c of clouds.values())
        c.view.here = false;
    for (const stood of standing.clouds) {
        let c = clouds.get(stood.name);
        if (c === undefined)
            clouds.set(stood.name, (c = newCloud(stood, how.now)));
        if (c.stood.made !== stood.made)
            c.side = 0;
        c.stood = stood;
        c.view.here = true;
    }
    for (const c of clouds.values()) {
        const { stood } = c;
        let [x, y, z] = [stood.x - camera.x, stood.y - camera.y, stood.z - camera.z];
        const off = Math.sqrt(x * x + y * y + z * z);
        // (One you are in, or beside, stays where it is; farther ones draw off as everything does.)
        const by = how.away === undefined ? 1 : how.away(off) ** Math.max(0, Math.min(1, (off / stood.size - 1) / 1.2));
        [x, y, z] = [x * by, y * by, z * by];
        Object.assign(c.e, { x: -x / stood.size, y: -y / stood.size, z: -z / stood.size, fx: camera.fx, fy: camera.fy, fz: camera.fz, rx: camera.rx, ry: camera.ry, rz: camera.rz, ux: camera.ux, uy: camera.uy, uz: camera.uz, focal });
        c.off = (off * by) / stood.size;
        c.cells = c.off <= ROUND ? focal * 1.2 : focal / Math.sqrt(c.off * c.off - 1);
        c.ahead = Math.acos(Math.max(-1, Math.min(1, (x * camera.fx + y * camera.fy + z * camera.fz) / Math.max(1e-9, off * by)))) < now.cone + (c.off <= 1.02 ? Math.PI : Math.asin(1 / c.off));
    }
    // Those you are in and among are one sky round you, the farthest first; one that has just been left stays in it till it has a picture of its own again.
    const inIt = (c) => c.view.here && (c.off < ROUND || (round.members.includes(c) && (c.off < LET_GO || c.view.risen < 1 || c.view.shown === null)));
    round.members = [...clouds.values()].filter(inIt).sort((p, q) => q.off * q.stood.size - p.off * p.stood.size);
    round.here = round.members.length > 0;
    const views = [];
    for (const [name, c] of clouds) {
        const v = c.view;
        if (c.ahead)
            v.seenAt = how.now;
        // (Its own pictures go once the sky round you has it whole.)
        const mine = v.here && c.cells > SPECK && !(round.members.includes(c) && c.off < ROUND && holds(round, name));
        goOn(v, now, dt, mine);
        if (!v.here && v.risen <= 0) {
            clouds.delete(name);
            continue;
        }
        if ((how.now - v.seenAt > FORGET || !mine) && v.risen <= 0)
            forget(v);
        if (how.now - v.seenAt > FORGET)
            forget(v);
        views.push(v);
    }
    // (The picture from outside is one flat sheet, and soon you are past it: the deeper in you are, the quicker the sky round you takes over from it, or what is still left to it is bare.)
    const into = round.members[round.members.length - 1];
    goOn(round, now, dt, round.here, into === undefined || into.view.shown === null || into.view.risen <= 0 ? 1 : 1 + QUICKER * Math.max(0, Math.min(1, (1 - into.off) / 0.3)));
    if (!round.here && round.risen <= 0)
        forget(round);
    views.sort((p, q) => q.members[0].off * q.members[0].stood.size - p.members[0].off * p.members[0].stood.size);
    views.push(round);
    let [drawn, cells, bytes] = [0, 0, 0];
    // While what is seen stands still, a quarter of the rows are gone over a picture, or a third when it hardly moves; when it moves a little, half; and when it moves on (as a world you follow goes round its sun),
    // every other one, and the one under it is its double.
    const { was } = held;
    const swing = Math.max(Math.hypot(camera.fx - was.fx, camera.fy - was.fy, camera.fz - was.fz), Math.hypot(camera.rx - was.rx, camera.ry - was.ry, camera.rz - was.rz)) * focal;
    const slide = views.reduce((most, v) => Math.max(most, v.shown === null ? 0 : v.moved), 0);
    const whole = held.sheet.length !== w * h || held.wide !== w || swing + slide > ROWS.more || dt >= 0.1;
    const turns = swing + slide > ROWS.moved ? 2 : swing + slide > ROWS.still ? 3 : 4;
    if (held.sheet.length !== w * h)
        held.sheet = new Int32Array(w * h);
    Object.assign(held, { wide: w, swing, was: { ...camera }, row: (held.row + 1) % turns });
    const { sheet } = held;
    const flies = whole && swing + slide > ROWS.more;
    if (held.flies !== (flies && dt > 0)) {
        held.flies = !held.flies;
        thread.hush(held.flies);
    }
    // (After flying its big dots are made fine again by bands of four rows, in four pictures, or two while it moves: any four rows of either are as bright as all of it. Every
    // second row would be the dither's darker half, or its brighter, beside what is left of the big ones: a blink.)
    const left = held.fines;
    const bands = flies || whole ? 0 : Math.min(left, turns === 2 ? 2 : 1);
    held.fines = flies ? 4 : whole ? 0 : left - bands;
    const rows = flies ? [[0, 2]] : whole ? [[0, 1]] : bands > 0 ? Array.from({ length: bands * 4 }, (_, n) => [(left - 1 - (n >> 2)) * 4 + (n & 3), 16]) : [[held.row, turns]];
    for (const [first, every] of rows)
        for (let j = first; j < h; j += every)
            sheet.fill(0, j * w, j * w + w);
    for (const v of views) {
        for (const p of [v.shown, v.old])
            for (const s of [p?.a, p?.b])
                for (const t of s?.tiles ?? [])
                    bytes += t.under.byteLength * 2;
        if (v.shown === null || v.risen <= 0 || (v !== round && !v.members[0].ahead))
            continue;
        drawn += 1;
        const from = v === round ? { ...camera, x: 0, y: 0, z: 0 } : v.members[0].e;
        const [least, end] = v === round ? [0, 256] : leftBy(round, v.members[0].stood.name);
        const most = least + (end - least) * v.risen;
        const between = v.old === null ? most : least + (most - least) * v.swapped;
        const how = (p) => ({ light: thinned(p.a, clouds), hides: thinned(p.a, clouds, kept_1.hidesAt), ground: now.ground, big: flies ? 1 : 0 });
        for (const [first, every] of rows) {
            cells += layPair(sheet, w, h, from, v.shown, least, between, first, every, how(v.shown));
            if (v.old !== null)
                cells += layPair(sheet, w, h, from, v.old, between, most, first, every, how(v.old));
        }
    }
    if (flies)
        for (let j = 0; j + 1 < h; j += 2)
            sheet.copyWithin((j + 1) * w, j * w, j * w + w);
    if (drawn > 0)
        (0, kept_1.putSheet)(pixels, sheet);
    held.dusty = dustyNow(views, round, camera, w, h);
    ask([...clouds.values()], round, thread, now);
    Object.assign(exports.NEBULAE_SEEN, { clouds: clouds.size, drawn, cells, bytes, within: round.members.length, waited: [...clouds.values()].filter((c) => c.ahead && c.view.here && c.cells > SPECK && c.view.shown === null && !(round.shown?.a.names.includes(c.stood.name) ?? false)).length });
    tell([...clouds.values()], tick);
    return true;
}
/** The clouds a sun may be behind, listed once a picture. */
function dustyNow(views, round, camera, w, h) {
    const list = [];
    for (const v of views) {
        if (held === null || v.shown === null || v.risen <= 0 || v.shown.a.tiles.length === 0)
            continue;
        // (Of several round you, by the nearest.)
        const c = held.clouds.get(v.shown.a.near);
        if (c === undefined || (v !== round && !c.ahead))
            continue;
        const { stood, e } = c;
        const [least, end] = v === round ? [0, 256] : leftBy(round, stood.name);
        const part = (end - least) / 256;
        if (part <= 0)
            continue;
        const off = Math.hypot(stood.x - camera.x, stood.y - camera.y, stood.z - camera.z);
        const ahead = -(e.x * e.fx + e.y * e.fy + e.z * e.fz);
        if (v === round || c.off < 1.1 || ahead < 1.1) {
            list.push({ v, part, from: v === round ? { ...camera, x: 0, y: 0, z: 0 } : e, off, size: stood.size, sx: 0, sy: 0, r2: Infinity });
            continue;
        }
        const right = -(e.x * e.rx + e.y * e.ry + e.z * e.rz) / ahead;
        const up = -(e.x * e.ux + e.y * e.uy + e.z * e.uz) / ahead;
        // (Off to the side of the screen a ball is drawn wider.)
        const wide = Math.sqrt(1 + right * right + up * up);
        list.push({ v, part, from: e, off, size: stood.size, sx: w / 2 + right * camera.focal, sy: h / 2 - up * camera.focal, r2: ((camera.focal * wide) / (ahead - 1) + 2) ** 2 });
    }
    return list;
}
const hidesThere = (d, { a }, w, h, sx, sy) => (a.tiles.length === 0 || held === null ? 0 : (0, kept_1.hiddenAt)(w, h, d.from, a.tiles, a.x, a.y, a.z, sx, sy) * thinned(a, held.clouds, kept_1.hidesAt));
/**
 * How much of a sun's light comes through the clouds drawn last (1: all of it), `off` away in the galaxy's units and seen at (sx, sy): what the
 * dust before it hides. Gas about as far off as the sun is half in front of it.
 */
function throughNebulae(sky, w, h, sx, sy, off) {
    if (held === null || held.sky !== sky)
        return 1;
    let left = 1;
    for (const d of held.dusty) {
        if (d.r2 !== Infinity && (sx - d.sx) ** 2 + (sy - d.sy) ** 2 > d.r2)
            continue;
        const front = Math.min(1, (off - Math.max(0, d.off - d.size * 0.6)) / (1.2 * d.size));
        if (front <= 0)
            continue;
        const { v } = d;
        const now = v.shown === null ? 0 : hidesThere(d, v.shown, w, h, sx, sy);
        left *= 1 - front * d.part * v.risen * (v.old === null ? now : now * v.swapped + hidesThere(d, v.old, w, h, sx, sy) * (1 - v.swapped));
    }
    return left;
}
/** The drive's window (as STARFIELDPLUS's `__debaserDriveSeen`): what the last picture did, and where the largest cloud lies (radians to the right, and up). Nothing without the drive. */
function tell(clouds, tick) {
    const seen = globalThis.__debaserDriveSeen;
    if (seen === undefined || held === null)
        return;
    const most = clouds.reduce((best, c) => (c.stood.making.kind !== 'dark' && c.view.here && (best === null || c.cells > best.cells || (c.cells === best.cells && c.off < best.off)) ? c : best), null);
    if (most === null)
        return void (seen.nebulae = { ...exports.NEBULAE_SEEN, most: null });
    const { e, view, stood } = most;
    const shot = (holds(held.round, stood.name) ? held.round : view).shown?.a;
    seen.nebulae = { ...exports.NEBULAE_SEEN, tick, most: { name: stood.name, age: stood.ageAt(tick / exports.TICKS), off: most.off, cells: most.cells, side: most.side, dots: shot?.dots ?? 0, behind: shot === undefined ? null : tick - shot.tick, took: (held.round.members.includes(most) ? held.round : view).took, right: Math.atan2(-(e.x * e.rx + e.y * e.ry + e.z * e.rz), -(e.x * e.fx + e.y * e.fy + e.z * e.fz)), up: Math.asin(Math.max(-1, Math.min(1, -e.y / Math.max(1e-6, most.off)))) - Math.asin(e.fy) } };
}
function layPair(sheet, w, h, from, p, least, most, row, every, how) {
    const { a, b } = p;
    if (b !== null && b.frames === a.frames) {
        a.tiles.forEach((t, n) => (0, kept_1.turnInto)(t, b.tiles[n], Math.floor(p.turned * t.over.length), Math.floor(p.part * t.over.length)));
        p.turned = p.part;
        return (0, kept_1.lay)(sheet, w, h, from, a.tiles, a.x, a.y, a.z, least, most, row, every, how);
    }
    const at = b === null ? least : least + (most - least) * p.part;
    const first = (0, kept_1.lay)(sheet, w, h, from, a.tiles, a.x, a.y, a.z, at, most, row, every, how);
    return b === null ? first : first + (0, kept_1.lay)(sheet, w, h, from, b.tiles, b.x, b.y, b.z, least, at, row, every, how);
}
/** Asks for what is wanted most: a cloud with no picture before all, then one out of place, then the next tick, then a finer one; the larger first. */
function ask(clouds, round, thread, now) {
    // What is finer to be made, one at a time. (Not as you fly: it would be behind you, and the helper at work slows the page.)
    if (thread.makes() === 0 && !now.flies) {
        let best = null;
        for (const c of clouds)
            if (c.view.here && c.ahead && c.side > 0 && c.side < sideFor(c.cells) && (best === null || c.cells > best.cells))
                best = c;
        if (best !== null) {
            const c = best;
            const side = sideFor(c.cells);
            const { made } = c.stood;
            thread.make(blockOf(c, side), () => {
                if (c.stood.made === made)
                    c.side = Math.max(c.side, side);
            });
        }
    }
    while (thread.looks() < ASKED) {
        let best = null;
        let [most, why, need] = [0, 0, 0];
        const weigh = (v, cells) => {
            if (v.asked || v.waits !== null || !v.here || cells <= SPECK)
                return;
            const [needs, for_] = needOf(v, v === round, now);
            if (needs * cells > most)
                [best, most, why, need] = [v, needs * cells, for_, needs];
        };
        for (const c of clouds)
            if (!holds(round, c.stood.name) || c.off >= ROUND)
                weigh(c.view, c.cells);
        weigh(round, now.camera.focal * 1.2);
        if (best === null)
            return;
        if (need < AT_ONCE && (thread.looks() > 0 || now.now < restTill))
            return;
        lookAt(best, best === round, thread, now, why);
    }
}
const sideFor = (cells) => (SIDES.find((s) => cells <= s.to) ?? SIDES[SIDES.length - 1]).side;
/** The block a look may use now: the finest made, or a first one made on the spot; never finer than it is worth. */
const sideNow = (c) => Math.min(Math.max(c.side, FIRST), sideFor(c.cells));
const blockOf = (c, side) => ({ name: `${c.stood.name} ${c.stood.made}`, side, making: c.stood.making });
const wordOf = (v, now) => `${now.inks}|${v.members.map(({ stood }) => `${stood.name} ${stood.made} ${stood.on.map(Number).join('')}`).join('|')}`;
const fineOf = (v) => v.members.reduce((sum, c) => sum + sideNow(c), 0);
/** NEXT: the next tick's picture. Others: one of now. */
const NEXT = 1;
function needOf(v, round, now) {
    const p = v.shown;
    const ahead = round || v.members[0].ahead;
    // (As you fly from star to star the largest comes first and the helper rests between: at work it slows every picture of the flight.)
    // (One behind you so long that its picture was let go is not asked for till you turn: it would be let go again at once, over and over.)
    if (p === null)
        return [ahead ? (now.flies ? 39 : round ? 300 : 1e5) : now.now - v.seenAt > FORGET ? 0 : 1, 0];
    if (!ahead)
        return [0, 0];
    const { a } = p;
    if (a.word !== wordOf(v, now))
        return [60, 0];
    // (While you fly it is stretched to where the cloud is, and a new one waits its turn; the moment you slow down it comes at once.)
    if (v.out > OUT.rough)
        return [v.drift > OUT.rough || now.flies ? 35 : 60, 0];
    // (From within: a part you have turned to that was only roughly looked at. While you still turn it can wait: it would be behind you again.)
    if (a.round && a.tiles.some((t) => t.w < a.dots * 0.6 && facing(t, now)))
        return [now.turning ? 22 : 40, 0];
    // (You have come to rest, and it is still the rough one made as you flew: a good one now.)
    if (v.swapped >= 1 && v.drift < 2 && a.dots < dotsFor(v, round, now, false) * 0.6)
        return [45, 0];
    // (Paused between two ticks it never gets to the second, and with motion off it waits long for it: then the place and the fineness are seen to as ever.)
    const midway = p.b !== null;
    // (Between one tick and the next, so the two of a pair are always seen from one place and are looked up as one.)
    if ((midway && !now.still && Math.abs(now.pace) > 0.02) || v.swapped < 1)
        return [0, 0];
    if (v.out > (a.round ? OUT.round : OUT.fine))
        return [30, 0];
    if (fineOf(v) > a.fine || (v.drift < 2 && a.dots < dotsFor(v, round, now, false) * 0.8))
        return [25, 0];
    // The next tick, before it is wanted: so far ahead as a look takes to come.
    if (!midway && v.members.some((c) => c.stood.changes) && (Math.abs(now.tick - a.tick) > 0.35 || Math.abs(now.pace) > 0.02))
        return [20, NEXT];
    return [0, 0];
}
/** Whether any of a tile round you is on the screen. */
function facing(t, now) {
    const [a, b] = [t.left + t.wide / 2, t.low + t.high / 2];
    return seenWay(t.nx + t.rx * a + t.ux * b, t.ny + t.ry * a + t.uy * b, t.nz + t.rz * a + t.uz * b, now);
}
function seenWay(x, y, z, { camera: c, wide, high }) {
    const ahead = x * c.fx + y * c.fy + z * c.fz;
    const right = Math.abs(x * c.rx + y * c.ry + z * c.rz);
    const up = Math.abs(x * c.ux + y * c.uy + z * c.uz);
    return Math.atan2(right, ahead) < wide + kept_1.TILE_REACH * 0.8 && Math.atan2(up, Math.hypot(ahead, right)) < high + kept_1.TILE_REACH * 0.8;
}
/** Dots across a tile, for a fine picture of it from here. */
function dotsFor(v, round, { camera: { focal } }, rough) {
    const c = v.members[0];
    if (round || c.off < 1.06)
        return Math.round(Math.min(MOST.within, focal * 0.36) * (rough ? 0.4 : 1));
    const all = (2 * kept_1.BALL * focal) / Math.sqrt(c.off * c.off - kept_1.BALL * kept_1.BALL);
    return Math.max(6, Math.round(rough ? Math.min(90, all * 0.5) : Math.min(MOST.outside, all)));
}
function lookAt(v, all, thread, now, why) {
    const c = v.members[0];
    const { camera } = now;
    // (The next tick is looked at from where this one was, in the very same frames.)
    const like = why === NEXT && v.shown !== null ? v.shown.a : null;
    const round = like?.round ?? (all || c.off < 1.06);
    const { x, y, z } = like ?? (round ? camera : c.e);
    // A rough one where it must come at once: the first, and as you fly by, and one you are in till the sky round you has it.
    const rough = v.shown === null ? all || c.cells > 20 : v.drift > OUT.rough || v.out > OUT.rough || (!all && round);
    let { tick } = now;
    if (like !== null) {
        // (A slow machine: as many ticks on as it takes to be made in time: 2, 4 or 8, and to one that number goes into, so it meets the quicker ones there.)
        const ahead = 2 ** Math.max(0, Math.min(3, Math.ceil(Math.log2(Math.max(1e-3, Math.abs(now.pace) * v.took * (1 + REST))))));
        const first = now.pace < 0 ? (Math.ceil(tick / ahead) - 1) * ahead : (Math.floor(tick / ahead) + 1) * ahead;
        tick = now.still ? like.tick + (now.pace < 0 ? -4 : 4) : first === like.tick ? first + Math.sign(now.pace || 1) : first;
    }
    const dots = like?.dots ?? dotsFor(v, all, now, rough);
    const frames = like?.frames ?? (round ? (0, kept_1.within)((dx, dy, dz) => (seenWay(dx, dy, dz, now) ? dots : Math.max(6, Math.round(dots * 0.25)))) : [(0, kept_1.outside)(x, y, z, dots)]);
    const nearest = v.members[v.members.length - 1];
    const shot = { tiles: [], frames, x, y, z, tick, fine: fineOf(v), dots, word: wordOf(v, now), names: v.members.map((m) => m.stood.name), round, near: nearest.stood.name, off: like?.off ?? nearest.off };
    const parts = v.members.map((m) => {
        const side = sideNow(m);
        m.side = Math.max(m.side, side);
        // (Where the camera is in its block; from the place the last was looked at from, for the next tick.)
        const [dx, dy, dz] = round ? [(x - camera.x) / m.stood.size, (y - camera.y) / m.stood.size, (z - camera.z) / m.stood.size] : [x - m.e.x, y - m.e.y, z - m.e.z];
        return { block: blockOf(m, side), age: m.stood.ageAt(tick / exports.TICKS), on: [...m.stood.on], x: m.e.x + dx, y: m.e.y + dy, z: m.e.z + dz };
    });
    v.asked = true;
    const mine = held;
    const from = now.now;
    thread.look({ parts, frames: [...frames], inks: { eye: now.eye, ground: now.ground, expose: now.expose }, long: rough ? 2 : round ? 1.4 : 1 }, (tiles) => {
        v.asked = false;
        exports.NEBULAE_SEEN.looks += 1;
        if (held !== null && held === mine) {
            const long = Math.max(0, Math.min(6, held.at - from));
            restTill = held.at + long * (held.flies ? REST_FLYING : REST);
            v.took += (long - v.took) * 0.5;
        }
        shot.tiles = tiles;
        if (why === NEXT && v.shown !== null && v.shown.b === null && v.shown.a.tick !== shot.tick && v.shown.a.frames === frames)
            Object.assign(v.shown, { b: shot, part: 0, turned: 0 });
        else
            newer(v, shot);
    });
}
/** Till when the helper rests. */
let restTill = 0;
