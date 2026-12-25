"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.markNow = exports.MARK_LIVE = void 0;
exports.markAct = markAct;
exports.markBefore = markBefore;
exports.markPress = markPress;
exports.markStar = markStar;
exports.markAfter = markAfter;
exports.drawMark = drawMark;
const engine_1 = require("../engine");
const beacons_1 = require("../starfieldplus/beacons");
const draw_lists_1 = require("../starfieldplus/draw-lists");
const giants_1 = require("../starfieldplus/giants");
const framing_1 = require("../starfieldplus/framing");
const grand_1 = require("../starfieldplus/grand");
const hole_far_1 = require("../starfieldplus/hole-far");
const hands_picks_1 = require("../starfieldplus/hands-picks");
const on_page_1 = require("../starfieldplus/on-page");
const draw_marks_1 = require("../starfieldplus/draw-marks");
const loose_1 = require("../starfieldplus/loose");
const sim_1 = require("../starfieldplus/sim");
const universe_1 = require("../starfieldplus/universe");
const state_1 = require("../starfieldplus/state");
const whereabouts_1 = require("../starfieldplus/whereabouts");
const fated_hookup_1 = require("./fated-hookup");
const edit_live_1 = require("./edit-live");
const map_marks_1 = require("./map-marks");
const map_words_1 = require("./map-words");
const mark_go_1 = require("./mark-go");
const post_map_1 = require("./post-map");
const road_1 = require("./road");
const structure_1 = require("./structure");
const variety_1 = require("./variety");
/**
 * MARK AND GO, live (Luke, 2026-12-12: "click to engage, makes it marked, then wheel to centre and go towards"; the sums:
 * `mark-go.ts`). Inside a galaxy a press let go on another system's sun marks it and moves nothing. Rolled in, the view turns
 * until it is in the middle, then goes to it till its system opens; rolled out it goes back the same way. `dive.ts` has single
 * lines for it: `markBefore` and `markAfter` round the galaxy's step, `markAct` at the keys and the wheel, `drawMark` after the picture.
 *
 * WHO HAS THE CAMERA (one rule): a crash mark's flight, a followed comet, a held body and RUSH come first, and end the mark. Else,
 * once a roll toward the star is made, the leg has it, until it arrives or is let go. Else the sky's own visit or drift, as ever.
 * While the leg has it the sky still steps the visit it hangs on (the one he was in up to half way, the star's own from there), and
 * the leg then puts the camera where it goes: so each END of the leg is a live view of the sky's own, and to be at an end IS to be
 * in that view. That is why nothing jumps at the hand-over and no flight plays: there is nothing to hand over but the wheel.
 * - From: the view he rolled from (`home`), held still. Rolled back to 0 the camera is not written at all.
 * - To: a visit of the star with its system just in view (`there`), on the side he comes from.
 * - Half way the two are as far off as each other, so the ruler and "how far in" read the same from either.
 * Any other hand (a drag, the arrows) ends the leg where it is, and the mark stays; a key that flies ends both.
 */
/** The one switch. Off, a press, a roll and a picture are as they were without this file. */
exports.MARK_LIVE = {
    on: true,
    /** The mark's corners: half their square's side at the least (cells), and the dots of each arm, a dot apart: the middle of each side stays open. */
    corner: 12,
    arm: 3,
    /** Its breath: once in so many seconds, down to this much of its ink. */
    breath: 3,
    least: 0.62,
    /** Under this GRID (screen pixels a cell) a letter's dot is 2 cells wide. */
    big: 5,
    /** The chosen one's light: its cell never under this, its cross this many cells longer (never longer than it truly has there). */
    light: 0.85,
    longer: 1.5,
    /** The leg passes a sun at least this many of its radii off, and another's system outside its orbits. */
    clear: 4,
    wide: 1.2,
    /** ...and a black hole this many of the radii it is drawn with. */
    hole: 6,
    /** How much of what is still to roll is gone in one frame, at the most. */
    ease: 0.2,
    /** The view stands still while a star is marked and nothing is rolled (off: it turns slowly by itself, as ever, and the star drifts off the screen). */
    hold: true,
    /** The click that marks opens no big card; a second one on the marked star does (off: the first does). */
    quiet: true,
    /** Up to this zoom of his system its worlds keep their clicks: the corner says SYSTEM (`SYSTEM_TO`, `dive.ts`). */
    worlds: 8,
    /** Over so many rolls the way joins a view that has moved on meanwhile (a world's). */
    join: 2,
};
const LIVE = new WeakMap();
/** The system marked in this sky (-1: none), the rolls made toward it and the whole way in rolls: for the checks. */
const markNow = (state) => {
    const live = LIVE.get(state);
    return { star: live?.star ?? -1, t: live?.go?.t ?? 0, rolls: live?.go?.leg.rolls ?? 0, arrived: live?.go?.arrived === true };
};
exports.markNow = markNow;
/* ---- frames */
const quatOf = (f) => {
    // (The matrix whose columns are right, up and forward: right x up is forward here, so a turn, never a mirror.)
    const [a, b, c, d, e, g, h, i, j] = [f.rx, f.ux, f.fx, f.ry, f.uy, f.fy, f.rz, f.uz, f.fz];
    const trace = a + e + j;
    let q;
    if (trace > 0)
        q = [trace + 1, i - g, c - h, d - b];
    else if (a > e && a > j)
        q = [i - g, 1 + a - e - j, b + d, c + h];
    else if (e > j)
        q = [c - h, b + d, 1 + e - a - j, g + i];
    else
        q = [d - b, c + h, g + i, 1 + j - a - e];
    const l = Math.hypot(...q);
    return [q[0] / l, q[1] / l, q[2] / l, q[3] / l];
};
const times = (p, q) => [
    p[0] * q[0] - p[1] * q[1] - p[2] * q[2] - p[3] * q[3],
    p[0] * q[1] + p[1] * q[0] + p[2] * q[3] - p[3] * q[2],
    p[0] * q[2] - p[1] * q[3] + p[2] * q[0] + p[3] * q[1],
    p[0] * q[3] + p[1] * q[2] - p[2] * q[1] + p[3] * q[0],
];
const undo = (q) => [q[0], -q[1], -q[2], -q[3]];
/** The turn from one frame to another, the short way. */
const between = (from, to) => {
    const q = times(quatOf(to), undo(quatOf(from)));
    return q[0] < 0 ? [-q[0], -q[1], -q[2], -q[3]] : q;
};
const angleOf = (q) => 2 * Math.atan2(Math.hypot(q[1], q[2], q[3]), Math.abs(q[0]));
/** `part` of a turn. */
const partOf = (q, part) => {
    const half = angleOf(q) / 2;
    if (half < 1e-9)
        return [1, 0, 0, 0];
    const s = Math.sin(half * part) / Math.sin(half);
    return [Math.cos(half * part), q[1] * s, q[2] * s, q[3] * s];
};
/** The camera's frame turned by `q`; its yaw and pitch told too. */
function turnBy(camera, q) {
    for (const k of ['r', 'u', 'f']) {
        const [x, y, z] = [camera[`${k}x`], camera[`${k}y`], camera[`${k}z`]];
        const [tx, ty, tz] = [2 * (q[2] * z - q[3] * y), 2 * (q[3] * x - q[1] * z), 2 * (q[1] * y - q[2] * x)];
        camera[`${k}x`] = x + q[0] * tx + q[2] * tz - q[3] * ty;
        camera[`${k}y`] = y + q[0] * ty + q[3] * tx - q[1] * tz;
        camera[`${k}z`] = z + q[0] * tz + q[1] * ty - q[2] * tx;
    }
    camera.yaw = Math.atan2(camera.fx, camera.fz);
    camera.pitch = Math.asin(Math.max(-1, Math.min(1, camera.fy)));
}
const facing = (0, universe_1.newCamera)();
const seen = { sx: 0, sy: 0, depth: 0 };
/** `facing`: upright, the line (dx, dy, dz) in the middle of the bare patch of desk, by the very sums a visit looks at its sun with (`visitStep`). */
function face(galaxy, dx, dy, dz) {
    const { w, h, aim } = galaxy;
    const by = 1000 / Math.hypot(dx, dy, dz);
    facing.focal = Math.max(w, h) * 0.55;
    facing.yaw = Math.atan2(dx, dz);
    facing.pitch = Math.atan2(dy, Math.hypot(dx, dz));
    (0, universe_1.aimCamera)(facing);
    for (let n = 0; n < 2; n += 1) {
        (0, universe_1.project)(facing, dx * by, dy * by, dz * by, w, h, seen);
        if (seen.depth <= universe_1.NEAR_PLANE)
            break;
        facing.yaw += Math.atan((seen.sx - aim.x) / facing.focal);
        facing.pitch = Math.max(-1.5, Math.min(1.5, facing.pitch - Math.atan((seen.sy - aim.y) / facing.focal)));
        (0, universe_1.aimCamera)(facing);
    }
    return facing;
}
/* ---- where things are, in the galaxy's own numbers */
const sunAt = (galaxy, k) => {
    const { off } = galaxy.sb;
    const s = galaxy.systems[k];
    return { x: s.x + off[k * 3], y: s.y + off[k * 3 + 1], z: s.z + off[k * 3 + 2] };
};
/** A system's worlds as they are drawn. */
function worldsOf(galaxy, k) {
    const g = (0, whereabouts_1.starsOf)(galaxy);
    const sun = sunAt(galaxy, k);
    const drawn = (0, sim_1.inFrameOf)(galaxy, sun.x, sun.y, sun.z, k, { x: 0, y: 0, z: 0 });
    return galaxy.systems[k].planets.flatMap((planet, p) => {
        if (planet.gone === true)
            return [];
        const at = (0, sim_1.planetPlace)(galaxy, k, p, { x: 0, y: 0, z: 0 });
        // (In the galaxy's ruler a world stands at its true place already; in a system's, `g` times as far from its sun.)
        const by = galaxy.ruler.of >= 0 ? 1 / g : 1;
        return [{ x: sun.x + (at.x - drawn.x) * by, y: sun.y + (at.y - drawn.y) * by, z: sun.z + (at.z - drawn.z) * by }];
    });
}
/** A system's own unit of zoom in the galaxy's numbers: how far off its visit stands with all of it just in view. */
const unitOf = (galaxy, visit, values) => (0, framing_1.visitDistance)(galaxy, visit, values, Number.isNaN(galaxy.aim.r) ? Math.min(galaxy.w, galaxy.h) / 2 : galaxy.aim.r, 1) / (0, whereabouts_1.starsOf)(galaxy);
const far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const lerpTurn = (a, b, part) => {
    const cos = Math.max(-1, Math.min(1, a.x * b.x + a.y * b.y + a.z * b.z));
    const angle = Math.acos(cos);
    if (angle < 1e-9 || part <= 0)
        return a;
    if (part >= 1)
        return b;
    // (Right across: by way of overhead.)
    if (Math.PI - angle < 1e-6)
        return part < 0.5 ? lerpTurn(a, { x: 0, y: 1, z: 0 }, part * 2) : lerpTurn({ x: 0, y: 1, z: 0 }, b, part * 2 - 1);
    const [p, q] = [Math.sin(angle * (1 - part)) / Math.sin(angle), Math.sin(angle * part) / Math.sin(angle)];
    return { x: a.x * p + b.x * q, y: a.y * p + b.y * q, z: a.z * p + b.z * q };
};
const smooth = (u) => {
    const k = Math.min(1, Math.max(0, u));
    return k * k * (3 - 2 * k);
};
/* ---- the leg */
/** What stands so near the straight way that it is gone round (the star itself never: the way ends short of it). */
function roundsOf(galaxy, from, to, star, end, home) {
    const g = (0, whereabouts_1.starsOf)(galaxy);
    const D = far(from, to);
    const [lx, ly, lz] = [(to.x - from.x) / D, (to.y - from.y) / D, (to.z - from.z) / D];
    const out = [];
    const round = (s, clearOf) => {
        const [dx, dy, dz] = [s.x - from.x, s.y - from.y, s.z - from.z];
        const at = dx * lx + dy * ly + dz * lz;
        if (at <= 0 || at >= D - end || out.length >= 8)
            return;
        const near = Math.hypot(dx, dy, dz);
        const clear = Math.min(near * 0.8, (D - at) * 0.8, clearOf(near));
        let [mx, my, mz] = [from.x + lx * at - s.x, from.y + ly * at - s.y, from.z + lz * at - s.z];
        const miss = Math.hypot(mx, my, mz);
        if (miss >= clear)
            return;
        if (miss > near * 1e-6)
            [mx, my, mz] = [mx / miss, my / miss, mz / miss];
        else {
            const l = Math.hypot(lx, lz);
            [mx, my, mz] = l > 0.1 ? [lz / l, 0, -lx / l] : [1, 0, 0];
        }
        out.push({ at, before: Math.min(at, clear * 3), after: Math.min(D - end - at, clear * 3), by: clear - miss, x: mx, y: my, z: mz });
    };
    for (const hole of galaxy.holes)
        round(hole, () => exports.MARK_LIVE.hole * (0, hole_far_1.darkOf)(hole));
    galaxy.systems.forEach((system, k) => {
        if (k === star || (0, loose_1.gone)(galaxy.sb, k))
            return;
        // (Its orbits, as wide as they are drawn, in the galaxy's numbers; of his own system, which he is in, its sun alone.)
        const disc = (exports.MARK_LIVE.clear * system.radius) / g;
        round(sunAt(galaxy, k), (near) => Math.max(disc, k === home ? near * 0.3 : (exports.MARK_LIVE.wide * system.reach * (0, whereabouts_1.sunIn)(galaxy)) / g));
    });
    return out;
}
/** How near anything is to `at`: the suns, and the worlds of system `k`. */
function nearest(galaxy, at, k) {
    let least = Infinity;
    for (const hole of galaxy.holes)
        least = Math.min(least, far(at, hole));
    for (let n = 0; n < galaxy.systems.length; n += 1)
        if (!(0, loose_1.gone)(galaxy.sb, n))
            least = Math.min(least, far(at, sunAt(galaxy, n)));
    if (k >= 0)
        for (const world of worldsOf(galaxy, k))
            least = Math.min(least, far(at, world));
    return least;
}
/** The view he set off from, where it is now (its sun may have moved). */
const viewOf = (galaxy, go, view = go.view) => {
    const k = go.home === null || go.home.spot !== undefined || go.home.heart !== undefined ? -1 : go.home.system;
    if (k < 0)
        return view;
    const sun = sunAt(galaxy, k);
    return { x: view.x + sun.x, y: view.y + sun.y, z: view.z + sun.z };
};
const pick = ({ x, y, z }) => ({ x, y, z });
/** Kept as `viewOf` reads it. */
function keepView(galaxy, go, camera) {
    Object.assign(go.view, camera);
    const k = go.home === null || go.home.spot !== undefined || go.home.heart !== undefined ? -1 : go.home.system;
    if (k < 0)
        return;
    const sun = sunAt(galaxy, k);
    go.view.x -= sun.x;
    go.view.y -= sun.y;
    go.view.z -= sun.z;
}
/** The leg's sums, for the view it began from and the star as they stand now (its rolls stay as they were first counted). */
function measure(galaxy, go, values, star) {
    // (Not left yet: from where the view is.)
    if (go.t <= go.leg.turnRolls)
        go.stood = pick(go.view);
    const from = viewOf(galaxy, go, go.stood);
    const to = sunAt(galaxy, star);
    const end = Math.min(far(from, to), unitOf(galaxy, go.there, values) * go.zoom);
    return { from, to, end };
}
function plan(galaxy, go, values, star, leave) {
    const { from, to, end } = measure(galaxy, go, values, star);
    const first = go.leg.rolls === 0;
    const start = face(galaxy, to.x - from.x, to.y - from.y, to.z - from.z);
    const turn = angleOf(between(go.view, start));
    const next = (0, mark_go_1.planLeg)({ ...go.view, ...from }, to, { standOff: end, leave, turn });
    if (first) {
        go.leg = next;
        return;
    }
    // The same rolls, each a little longer or shorter: `t` means what it did.
    const { turnRolls, goRolls, rolls } = go.leg;
    const all = Math.log((next.distance - next.standOff + next.leave) / next.standOff) - Math.log(next.leave / next.distance);
    go.leg = { ...next, turnRolls, goRolls, rolls, rate: goRolls > 0 ? Math.exp(Math.max(1e-9, all) / goRolls) : 1 };
}
const posed = (0, universe_1.newCamera)();
/** Where the leg has the camera at `t`, in the galaxy's numbers, into `out`. */
function poseOn(galaxy, go, t, out) {
    const { leg } = go;
    const to = leg.target;
    const from = leg.from;
    Object.assign(out, go.view, { x: from.x, y: from.y, z: from.z });
    if (t <= 0)
        return out;
    if (t < leg.turnRolls) {
        const look = face(galaxy, to.x - from.x, to.y - from.y, to.z - from.z);
        turnBy(out, partOf(between(out, look), t / leg.turnRolls));
        out.focal = look.focal;
        return out;
    }
    const left = (0, mark_go_1.leftAt)(leg, t);
    const away = { x: -leg.line[0], y: -leg.line[1], z: -leg.line[2] };
    // At the end it stands where the star's own visit has it: on the side that visit looks from, come round to over the last of the way.
    const cos = Math.cos(go.there.pitch);
    const side = { x: -Math.sin(go.there.yaw) * cos, y: -Math.sin(go.there.pitch), z: -Math.cos(go.there.yaw) * cos };
    const near = Math.log(Math.max(1.0001, Math.min(8, leg.distance / leg.standOff)));
    const d = lerpTurn(away, side, 1 - smooth(Math.log(Math.max(1, left / leg.standOff)) / near));
    [out.x, out.y, out.z] = [to.x + d.x * left, to.y + d.y * left, to.z + d.z * left];
    const past = leg.distance - left;
    for (const r of go.round) {
        const u = past < r.at ? (r.at - past) / Math.max(1e-12, r.before) : (past - r.at) / Math.max(1e-12, r.after);
        if (u >= 1)
            continue;
        const by = r.by * (1 - u * u) ** 2;
        [out.x, out.y, out.z] = [out.x + r.x * by, out.y + r.y * by, out.z + r.z * by];
    }
    const on = goneOn(galaxy, go, t);
    [out.x, out.y, out.z] = [out.x + on.x, out.y + on.y, out.z + on.z];
    const look = face(galaxy, to.x - out.x, to.y - out.y, to.z - out.z);
    const { x, y, z } = out;
    Object.assign(out, look, { x, y, z });
    return out;
}
/** How far the view he set off from has gone, of the way from where he left it to where it is now (`Go.stood`), at `t`. */
function goneOn(galaxy, go, t) {
    const { stood, view, leg } = go;
    if (go.home === null || go.home.planet < 0)
        return { x: 0, y: 0, z: 0 };
    const part = 1 - smooth((t - leg.turnRolls) / exports.MARK_LIVE.join);
    if (part <= 0)
        return { x: 0, y: 0, z: 0 };
    const [a, b] = [Math.hypot(stood.x, stood.y, stood.z), Math.hypot(view.x, view.y, view.z)];
    if (!(a > 0) || !(b > 0))
        return { x: 0, y: 0, z: 0 };
    const d = lerpTurn({ x: stood.x / a, y: stood.y / a, z: stood.z / a }, { x: view.x / b, y: view.y / b, z: view.z / b }, part);
    const r = Math.exp(Math.log(a) * (1 - part) + Math.log(b) * part);
    return { x: d.x * r - stood.x, y: d.y * r - stood.y, z: d.z * r - stood.z };
}
const poseA = (0, universe_1.newCamera)();
const poseB = (0, universe_1.newCamera)();
/** The furthest `t` may go this frame toward `goal`: the planner's caps, and then nothing (a sun, a world) nearer or farther by more than `MARKGO.rate`, nor the view turned by more than `turnStep`, whatever the way goes round. */
function stepGo(galaxy, go, star) {
    // (A flight to a world still playing is let come to it first: the rolls are kept.)
    if (go.t <= 0 && go.home !== null && go.home.arrive < 1)
        return 0;
    // (Slowing as it comes to where the rolls end, never a dead stop.)
    const gap = go.goal - go.t;
    const want = (0, mark_go_1.stepT)(go.leg, go.t, Math.abs(gap) < 0.004 ? go.goal : go.t + gap * exports.MARK_LIVE.ease);
    if (want === go.t)
        return want;
    const a = poseOn(galaxy, go, go.t, poseA);
    poseOn(galaxy, go, want, poseB);
    // Only what is close beside the step can come nearer by so much. (In the turn he stands where he stood.)
    const going = go.t > go.leg.turnRolls || want > go.leg.turnRolls;
    const { last } = go;
    const reach = Math.max(far(a, poseB), far(last, poseB)) * (1 / (mark_go_1.MARKGO.rate - 1) + 1);
    const suns = [];
    const worlds = [];
    if (going) {
        for (let k = 0; k < galaxy.systems.length; k += 1)
            if (!(0, loose_1.gone)(galaxy.sb, k)) {
                const { off } = galaxy.sb;
                const s = galaxy.systems[k];
                if (Math.abs(s.x + off[k * 3] - a.x) < reach && Math.abs(s.z + off[k * 3 + 2] - a.z) < reach)
                    suns.push(sunAt(galaxy, k));
            }
        for (const hole of galaxy.holes)
            if (far(a, hole) < reach)
                suns.push(hole);
        const home = go.home === null ? -1 : go.home.system;
        for (const k of home === star ? [star] : [home, star])
            if (k >= 0)
                for (const world of worldsOf(galaxy, k))
                    if (far(a, world) < reach)
                        worlds.push(world);
    }
    const within = (p, q, v) => far(q, v) * mark_go_1.MARKGO.rate >= far(p, v) && far(p, v) * mark_go_1.MARKGO.rate >= far(q, v);
    const may = (t) => {
        const b = poseOn(galaxy, go, t, poseB);
        // (From the last picture: the view he set off from may be moving by itself, after a world. The worlds from where it is now, for it goes with them.)
        if (go.look.x * b.fx + go.look.y * b.fy + go.look.z * b.fz < Math.cos(mark_go_1.MARKGO.turnStep))
            return false;
        return suns.every((v) => within(last, b, v)) && worlds.every((v) => within(a, b, v));
    };
    if (may(want))
        return want;
    let [least, most] = [go.t, want];
    for (let n = 0; n < 12; n += 1) {
        const mid = (least + most) / 2;
        if (may(mid))
            least = mid;
        else
            most = mid;
    }
    // (Never stood still: a world that comes at the camera by itself is let pass.)
    return least === go.t ? go.t + (want - go.t) / 512 : least;
}
/** A world's visit held still: what kept its day side in view, the way it is held at, and where the last step left it. */
const WORLDS = new WeakMap();
/**
 * THE VIEW STANDS STILL while a star is marked (the coordinator, 2026-12-23): before the step, so that the step turns nothing by itself. A drag, the arrows
 * and a flight move it as ever, and it is held from where they leave it. A sun's visit: `still`. A world's: its day side is not kept meanwhile, and the
 * slow turn any other visit has is taken off first. The drift: set back to where it was.
 */
function hold(live, values, env) {
    const { galaxy } = live;
    const { visit } = galaxy;
    if (live.held !== visit) {
        free(live.held);
        live.held = null;
    }
    if (!exports.MARK_LIVE.hold || env.still === true)
        return;
    if (visit === null) {
        const d = live.drift;
        if (d === null || d.to !== galaxy.along || d.look !== galaxy.gaze)
            live.drift = { along: galaxy.along, gaze: galaxy.gaze, to: NaN, look: NaN };
        else
            Object.assign(galaxy, { along: d.along, gaze: d.gaze });
        return;
    }
    live.drift = null;
    if (visit.arrive < 1 || (visit.terrain ?? null) !== null || galaxy.storms.ride !== null)
        return;
    live.held = visit;
    if (visit.planet < 0)
        return still(visit);
    let was = WORLDS.get(visit);
    if (was === undefined) {
        was = { aside: visit.aside, eye: visit.eye, day: visit.aside !== undefined && visit.heading === visit.yaw && visit.lean === visit.pitch, yaw: visit.yaw, out: visit.yaw };
        WORLDS.set(visit, was);
        delete visit.aside;
        delete visit.eye;
    }
    // (Turned by a hand: held from there, and its day side is his no more, as after any drag.)
    if (visit.yaw !== was.out)
        [was.yaw, was.day] = [visit.yaw, false];
    // (Under a hand nothing turns by itself.)
    const own = env.pointer?.down === true && galaxy.sb.grab === null ? 0 : ((0.05 + ((0, state_1.num)(values, 'spin') / 100) * 0.3) / 60) * (0, giants_1.deckEase)(visit.deck);
    visit.yaw = was.yaw - own;
}
/** After it: where the step left what is held. */
function heldTo(live) {
    const { galaxy, drift, held } = live;
    // (Dragged in the step: held from there.)
    const dragged = galaxy.dragX !== null;
    if (drift !== null) {
        [drift.to, drift.look] = [galaxy.along, galaxy.gaze];
        if (dragged)
            drift.gaze = galaxy.gaze;
    }
    const was = held === null ? undefined : WORLDS.get(held);
    if (held === null || was === undefined)
        return;
    if (dragged && held.yaw !== was.yaw)
        [was.yaw, was.day] = [held.yaw, false];
    was.out = held.yaw;
}
/** A visit held still: its own slow turn stopped (`keepDay` turns nothing at a sun), as long as the leg has the camera. */
function still(visit) {
    if (visit !== null && visit.planet < 0)
        Object.assign(visit, { aside: 0, heading: visit.yaw, lean: visit.pitch });
}
function free(visit) {
    if (visit === null)
        return;
    if (visit.planet >= 0) {
        const was = WORLDS.get(visit);
        if (was === undefined)
            return;
        WORLDS.delete(visit);
        // (Its day side kept again, from the view as it stands.)
        Object.assign(visit, { aside: was.aside, eye: was.eye });
        if (was.day)
            Object.assign(visit, { heading: visit.yaw, lean: visit.pitch });
        return;
    }
    delete visit.aside;
    delete visit.heading;
    delete visit.lean;
}
/** A leg from the view as it is, to the star marked. False: there is no way to go (he is there). */
function setOff(live, values) {
    const { galaxy, star } = live;
    let visit = galaxy.visit;
    if (visit !== null && visit.arrive < 1) {
        (0, road_1.stopFlight)(galaxy, visit, values);
        visit = galaxy.visit;
    }
    if (Number.isNaN(galaxy.aim.x) || visit === null)
        Object.assign(galaxy.aim, (0, framing_1.bareSpot)(galaxy.w, galaxy.h, SOLIDS.is));
    // (What was still to be rolled is let go, or the view the way starts from would go on moving.)
    if (visit !== null)
        visit.zoom = visit.shown;
    const camera = (0, sim_1.galaxyCameraOf)(galaxy, (0, universe_1.newCamera)());
    const to = sunAt(galaxy, star);
    const [dx, dy, dz] = [to.x - camera.x, to.y - camera.y, to.z - camera.z];
    const there = {
        system: star, planet: -1, yaw: Math.atan2(dx, dz), pitch: (0, whereabouts_1.clampPitch)(Math.atan2(dy, Math.hypot(dx, dz))), zoom: 1, shown: 1, swing: 0,
        ox: 0, oy: 0, oz: 0, arrive: 1, seconds: 1, from: (0, whereabouts_1.poseOf)(camera), turned: 0,
    };
    still(there);
    const go = {
        leg: (0, mark_go_1.planLeg)(camera, camera), goal: 0, t: 0, home: visit, view: (0, universe_1.newCamera)(), stood: { x: 0, y: 0, z: 0 }, pose: visit === null ? null : { ...visit.from }, aside: live.aside, speed: galaxy.velocity, look: { x: camera.fx, y: camera.fy, z: camera.fz }, last: pick(camera), outer: galaxy.outer.p, drift: { along: galaxy.along, gaze: galaxy.gaze, back: galaxy.back },
        there, zoom: 1, arrived: false, far: false, round: [],
    };
    keepView(galaxy, go, camera);
    const { end } = measure(galaxy, go, values, star);
    if (!(far(camera, to) > end * 1.0001))
        return false;
    plan(galaxy, go, values, star, nearest(galaxy, camera, visit === null || visit.heart !== undefined || visit.spot !== undefined ? -1 : visit.system));
    if (!(go.leg.goRolls > 0))
        return false;
    go.round = roundsOf(galaxy, camera, to, star, end, go.home === null || go.home.spot !== undefined ? -1 : go.home.system);
    // (A world's view keeps its day side again as he goes: held to the stars it would fall behind the world, and the way out of it with it.)
    if (visit !== null && visit.planet >= 0)
        free(visit);
    still(visit);
    live.aside = null;
    live.go = go;
    live.left = visit;
    return true;
}
/** The windows on the desk, as the last step had them. */
const SOLIDS = { is: [] };
/**
 * The leg given up where it is, the picture as it stands: not left yet, his own visit again with the view turned aside as it is;
 * on its way, a visit of the star from just where the camera is (the road's own `stopFlight`), which the wheel then has.
 */
function endGo(live, values) {
    const { galaxy, go } = live;
    if (go === null)
        return;
    live.go = null;
    if (go.arrived)
        return free(go.there);
    if (go.t <= go.leg.turnRolls) {
        galaxy.visit = live.left = go.home;
        free(go.home);
        if (go.home !== null && go.pose !== null)
            Object.assign(go.home.from, go.pose);
        live.aside = go.t > 0 ? times(between(go.view, galaxy.camera), go.aside ?? [1, 0, 0, 0]) : go.aside;
        return;
    }
    free(go.home);
    free(go.there);
    (0, road_1.letTurnGo)(galaxy);
    const visit = go.there;
    const at = (0, sim_1.galaxyCameraOf)(galaxy, posed);
    const to = sunAt(galaxy, visit.system);
    const away = far(at, to);
    Object.assign(visit, { arrive: 0.5, zoom: away / unitOf(galaxy, visit, values), from: (0, whereabouts_1.poseOf)(at), yaw: Math.atan2(to.x - at.x, to.z - at.z), pitch: Math.asin(Math.max(-1, Math.min(1, (to.y - at.y) / away))) });
    visit.shown = visit.zoom;
    galaxy.visit = live.left = visit;
    (0, road_1.stopFlight)(galaxy, visit, values);
    visit.arrive = 1;
    // (It stands in the middle of the bare desk already. Close by, the road cannot tell: nearer than its near plane it keeps the last cell it asked about.)
    Object.assign(visit, { off: { x: 0, y: 0 }, trail: [] });
    // (And it stands, until a hand turns it: its slow turn would be round a star far off, and what he has just left would fly past him.)
    still(visit);
}
/**
 * The world he set off from has ended on the way (its sun has it), and the sky went off to its sun by itself: he goes on to the star, from where he is,
 * over the rolls still to come. (Rolling back out: he stops there, for there is no world to go back to.)
 */
function goOn(live, values) {
    const { galaxy } = live;
    const go = live.go;
    const [left, end] = [go.goal - go.t, go.goal >= go.leg.rolls];
    (0, sim_1.setGalaxyCamera)(galaxy, { ...poseOn(galaxy, go, go.t, posed) });
    endGo(live, values);
    if (left <= 0 || !setOff(live, values))
        return;
    const next = live.go;
    next.goal = end ? next.leg.rolls : (0, mark_go_1.rollT)(next.leg, 0, left);
}
/** The mark let go. The view stays where it is. */
function letGo(live, values) {
    endGo(live, values);
    free(live.held);
    live.held = live.drift = null;
    live.star = -1;
}
/* ---- dive.ts's lines */
/** Keys that fly somewhere: they take the camera, and the mark with it. */
const FLIES = new Set(['nearest', 'next', 'big', 'unseen', 'follow', structure_1.TO_HEART]);
const ARROWS = new Set(['left', 'right', 'up', 'down']);
/** A key or a roll, in a galaxy. True: it was the mark's, and goes no further. */
function markAct(state, action, valuesNow, env) {
    const live = LIVE.get(state);
    if (live === undefined || !exports.MARK_LIVE.on || state.rung !== 'galaxy' || live.galaxy !== state.galaxy)
        return false;
    const { galaxy, go } = live;
    const inward = action === 'wheel-in' || action === 'zoom-in';
    const outward = action === 'wheel-out' || action === 'zoom-out';
    if (go?.arrived === true) {
        // There: the visit is the sky's, and so are the wheel and the keys, until it is rolled out past where he arrived.
        if (galaxy.visit !== go.there || action === 'wide' || FLIES.has(action)) {
            letGo(live, valuesNow());
            return false;
        }
        if (!outward || go.there.zoom * 1.25 <= 1.0001)
            return false;
        if (go.there.zoom < 0.9999) {
            go.there.zoom = 1;
            return true;
        }
        if (go.home !== null && (0, loose_1.gone)(galaxy.sb, go.home.system)) {
            letGo(live, valuesNow());
            return false;
        }
        go.arrived = false;
        go.zoom = go.there.zoom = go.there.shown;
        still(go.there);
        go.goal = (0, mark_go_1.rollT)(go.leg, go.leg.rolls, -1);
        return true;
    }
    if (live.star < 0) {
        if (inward || outward || action === 'wide' || FLIES.has(action))
            live.back = live.aside !== null;
        return false;
    }
    if (action === 'wide' || FLIES.has(action)) {
        letGo(live, valuesNow());
        if (action === 'wide')
            return true;
        live.back = live.aside !== null;
        return false;
    }
    if (ARROWS.has(action)) {
        endGo(live, valuesNow());
        return false;
    }
    if (go !== null) {
        if (!inward && !outward)
            return false;
        // (A flick of more rolls than the way has ends with it, as one stops at a system's far zoom.)
        go.goal = (0, mark_go_1.rollT)(go.leg, go.goal, inward ? 1 : -1);
        return true;
    }
    if (outward)
        live.back = live.aside !== null;
    if (!inward)
        return false;
    SOLIDS.is = env.solids;
    if (!setOff(live, valuesNow()) || live.go === null)
        return false;
    live.go.goal = (0, mark_go_1.rollT)(live.go.leg, 0, 1);
    return true;
}
/** Before the galaxy's step: a click told, and the visit the leg hangs on put back for the sky to step. */
function markBefore(state, galaxy, values, env) {
    if (!exports.MARK_LIVE.on)
        return;
    let live = LIVE.get(state);
    if (live !== undefined && (state.rung !== 'galaxy' || live.galaxy !== galaxy)) {
        LIVE.delete(state);
        live = undefined;
    }
    if (state.rung !== 'galaxy')
        return;
    SOLIDS.is = env.solids;
    const taken = state.go !== undefined || (state.held ?? null) !== null || (state.edit?.hold ?? null) !== null || (0, fated_hookup_1.fatedFollowing)(galaxy) || galaxy.rushing || (0, sim_1.rushMode)(values);
    if (live !== undefined && (taken || (live.go !== null && galaxy.visit !== live.left) || (live.star >= 0 && (0, loose_1.gone)(galaxy.sb, live.star)))) {
        // Somebody else has the camera (or the star is no more).
        if (live.go !== null && galaxy.visit === live.left && !taken)
            letGo(live, values);
        if (live.go !== null) {
            free(live.go.home);
            free(live.go.there);
        }
        free(live.held);
        LIVE.delete(state);
        live = undefined;
    }
    const { pending } = galaxy;
    if (!taken && pending !== null) {
        const hand = env.pointer;
        if (hand === null || !hand.down) {
            const pressed = PRESSED.get(state);
            PRESSED.delete(state);
            if (pending.moved < hands_picks_1.CLICK && click(state, galaxy, live, pending.x, pending.y, values, pressed))
                galaxy.pending = null;
            live = LIVE.get(state);
        }
        else if (live !== undefined && live.go !== null && !live.go.arrived && Math.hypot(hand.x - pending.x, hand.y - pending.y) >= hands_picks_1.CLICK)
            endGo(live, values);
    }
    if (live === undefined)
        return;
    live.pressed = galaxy.pending !== null;
    if (live.star >= 0 && state.drift !== undefined)
        state.drift.alone = 0;
    const { go } = live;
    if (go === null) {
        if (live.star >= 0)
            hold(live, values, env);
        return;
    }
    if (go.arrived)
        return;
    galaxy.visit = go.far ? go.there : go.home;
    // (A flight begun in this step, a click's or the sky's own, sets off from the view as it is drawn, not from where the visit he left last looked: up to 80 degrees off.)
    if (go.t > 0 && galaxy.visit !== null && galaxy.visit.behind !== true)
        delete galaxy.visit.looked;
    if (!go.far && go.home !== null && go.pose !== null)
        Object.assign(go.home.from, go.pose);
    live.left = galaxy.visit;
}
/** What was under the last press, and where that was. */
const PRESSED = new WeakMap();
/**
 * Whether a click on it is the mark's: any body of another system marks its star (a world drawn beside its sun out there is a cell or two of it, and
 * nothing is flown to). The system he is in keeps its clicks; out in the galaxy he is in none, whichever sun is followed.
 */
function marks({ visit }, [k, planet]) {
    if (visit === null || visit.spot !== undefined || visit.heart !== undefined || k !== visit.system)
        return true;
    return visit.planet < 0 && Math.min(visit.zoom, visit.shown) > (planet >= 0 ? exports.MARK_LIVE.worlds : framing_1.ZOOM_SYSTEM);
}
/**
 * A press, as it is made: what is under it is what the click will be about. (Asked again when it was let go, a star could have slid from under the hand:
 * the EDIT card opened on the press, the bare desk was another, and the view moves to its middle. Out at GALAXY a click on nothing leaves the visit, so it flew off.)
 * True: it will mark a star, and opens no card.
 */
function markPress(state, galaxy, x, y, values, move) {
    PRESSED.delete(state);
    if (!exports.MARK_LIVE.on || move || (values.press ?? 'look') !== 'look' || state.rung !== 'galaxy' || (galaxy.visit?.terrain ?? null) !== null)
        return false;
    // (THE GALAXY'S MAP: a great sun's rings on the map are that sun, where no star is under the hand itself: the hover names that one.)
    const under = (0, sim_1.bodyUnder)(galaxy, x, y);
    const ringed = under === null ? (0, post_map_1.postSunAt)(galaxy, x, y) : -1;
    const hit = ringed >= 0 ? [ringed, -1] : under;
    PRESSED.set(state, { x, y, hit });
    const told = globalThis.__debaserMarkSeen;
    if (typeof told === 'object' && told !== null)
        Object.assign(told, { clicked: { star: hit?.[0] ?? -1, planet: hit?.[1] ?? -1 } }); // (The drive's window: `tellDrive`.)
    if (!exports.MARK_LIVE.quiet || hit === null || !marks(galaxy, hit))
        return false;
    // (Somebody else has the camera: the click is not the mark's, and the card is as ever. An edited body's hold is let go by the next card, as ever.)
    if (state.go !== undefined || (state.held ?? null) !== null || (state.edit?.hold ?? null) !== null || galaxy.rushing || (0, sim_1.rushMode)(values))
        return false;
    const live = LIVE.get(state);
    if (live !== undefined && live.galaxy === galaxy && live.star === hit[0] && live.go?.arrived !== true)
        return false;
    // (A body let loose, a comet, over the star: its own card.)
    const picked = (0, edit_live_1.pickAt)(galaxy, x, y);
    if (picked !== null && 'free' in picked && picked.free.part?.k !== hit[0])
        return false;
    return true;
}
/** A press let go where it was made. True: it marked, or let go of the mark, and the sky is not to act on it. */
function click(state, galaxy, live, x, y, values, pressed) {
    const { visit } = galaxy;
    const now = (0, sim_1.bodyUnder)(galaxy, x, y);
    const hit = (pressed !== undefined && pressed.x === x && pressed.y === y ? pressed.hit : null) ?? now;
    if (hit === null) {
        if (live === undefined || live.star < 0 || live.go?.arrived === true)
            return false;
        letGo(live, values);
        return true;
    }
    const [k, planet] = hit;
    if (!marks(galaxy, hit)) {
        // (One of his own system's, and it has slid from under the hand since, for another system's star or for nothing: it is still the one pressed.)
        if (visit === null || now?.[0] === k || (now === null && pressed?.hit !== hit))
            return false;
        if (planet !== visit.planet)
            (0, sim_1.goTo)(galaxy, k, values, planet);
        return true;
    }
    return markIt(state, galaxy, live, k, values);
}
/** Star `k` marked: the wheel goes to it. */
function markIt(state, galaxy, live, k, values) {
    if (live !== undefined && live.star === k && live.go?.arrived !== true)
        return true;
    if (live !== undefined)
        letGo(live, values);
    const mark = live ?? { galaxy, star: -1, go: null, aside: null, back: false, left: null, ink: 0, pressed: false, held: null, drift: null };
    Object.assign(mark, { star: k, back: false, ink: 0 });
    // (Another body's card is put away, now that it is a click and no drag; `editShut`: the page is told.)
    if (exports.MARK_LIVE.quiet && state.edit)
        [state.edit, state.editShut] = [null, true];
    LIVE.set(state, mark);
    return true;
}
/** THE GALAXY'S MAP: a great sun's name clicked on a galaxy's map: as a click on that sun. */
function markStar(state, galaxy, k, values) {
    if (!exports.MARK_LIVE.on || galaxy.systems[k] === undefined || (0, loose_1.gone)(galaxy.sb, k))
        return;
    const live = LIVE.get(state);
    markIt(state, galaxy, live?.galaxy === galaxy ? live : undefined, k, values);
}
/** After the galaxy's step: the leg goes on, and the camera is put where it goes. */
function markAfter(state, galaxy, values, env) {
    const live = LIVE.get(state);
    if (live === undefined || !exports.MARK_LIVE.on || live.galaxy !== galaxy || state.rung !== 'galaxy')
        return;
    heldTo(live);
    const { go } = live;
    if (go === null) {
        // (Off to something else from a view turned aside: the turn is given back on the way, or it would stand beside the middle there too.)
        if (live.aside !== null && galaxy.visit !== live.left)
            live.back = true;
        live.left = galaxy.visit;
    }
    if (live.aside !== null && go === null) {
        // (A view let go turned aside: held so, and turned back at the leg's own pace once the wheel is his visit's again.)
        if (live.back) {
            const angle = angleOf(live.aside);
            live.aside = env.still === true || angle <= mark_go_1.MARKGO.turnStep ? null : partOf(live.aside, 1 - mark_go_1.MARKGO.turnStep / angle);
        }
        if (live.aside !== null)
            turnBy(galaxy.camera, live.aside);
    }
    if (go === null)
        return;
    if (galaxy.visit !== live.left && !go.arrived) {
        if (!live.pressed && go.t > go.leg.turnRolls)
            return goOn(live, values);
        // A click in the step went somewhere: that flight has it, from where the camera was.
        free(go.home);
        free(go.there);
        LIVE.delete(state);
        return;
    }
    if (go.arrived)
        return;
    const star = live.star;
    if (!go.far) {
        if (go.home === null) {
            // (The drift goes by itself, and the flight back to it: stopped, and taken up again from there.)
            Object.assign(galaxy, go.drift);
        }
        else {
            (0, sim_1.galaxyCameraOf)(galaxy, posed);
            if (go.aside !== null)
                turnBy(posed, go.aside);
            keepView(galaxy, go, posed);
        }
        go.outer = galaxy.outer.p;
    }
    plan(galaxy, go, values, star, go.leg.leave);
    // (What it goes round, from where the view of a world has got to.)
    if (go.home !== null && go.home.planet >= 0 && go.t <= go.leg.turnRolls)
        go.round = roundsOf(galaxy, viewOf(galaxy, go), sunAt(galaxy, star), star, go.leg.standOff, go.home.system);
    if (Number.isNaN(go.leg.distance) || go.leg.distance === 0)
        return letGo(live, values);
    go.t = env.still === true ? go.goal : stepGo(galaxy, go, star);
    if (go.t <= 0 && go.goal <= 0) {
        // Back where he rolled from: his own view, as the sky has it.
        const back = go.far;
        galaxy.visit = go.home;
        free(go.home);
        if (back) {
            (0, sim_1.syncRuler)(galaxy);
            if (go.home !== null && go.pose !== null)
                Object.assign(go.home.from, go.pose);
        }
        if (go.home === null || back)
            (0, sim_1.setGalaxyCamera)(galaxy, { ...go.view, ...pick(viewOf(galaxy, go)) });
        else if (go.aside !== null)
            turnBy(galaxy.camera, go.aside);
        live.go = null;
        live.left = galaxy.visit;
        live.aside = go.aside;
        return;
    }
    const pose = poseOn(galaxy, go, go.t, posed);
    const left = (0, mark_go_1.leftAt)(go.leg, go.t);
    // (Half way. But the sky bends no light of the star it visits: while a great hole still bends this one's, not yet, or it would jump on the screen.)
    go.far = left <= go.leg.standOff * 6 || (left < go.leg.distance / 2 && bentBy(galaxy, pose, star) <= 0.5);
    const { there } = go;
    there.zoom = there.shown = go.t >= go.leg.rolls ? go.zoom : left / unitOf(galaxy, there, values);
    const outFrom = (0, sim_1.outOf)(galaxy, there, go.leg.distance / unitOf(galaxy, there, values), (0, sim_1.zoomMost)(galaxy, there, values));
    const outNow = (0, sim_1.outOf)(galaxy, there, there.shown, (0, sim_1.zoomMost)(galaxy, there, values));
    galaxy.visit = go.far ? there : dressed(galaxy, go, values, pose);
    live.left = galaxy.visit;
    (0, sim_1.syncRuler)(galaxy);
    (0, sim_1.setGalaxyCamera)(galaxy, { ...pose });
    [go.look.x, go.look.y, go.look.z] = [pose.fx, pose.fy, pose.fz];
    go.last = pick(pose);
    // How far out toward the galaxy's far end the picture is drawn: from his view's own down to the star's, none.
    galaxy.outer.p = go.outer * (outFrom > 0 ? Math.min(1, outNow / outFrom) : left / go.leg.distance);
    if (go.far)
        Object.assign(galaxy.outer.sun, sunAt(galaxy, star));
    // (The near dust is laid in the ruler's own numbers, so it would change with the ruler: it dies away as he sets off, as a crash mark's flight has none.)
    go.speed *= 0.85;
    galaxy.velocity = go.speed;
    if (go.t < go.leg.rolls)
        return;
    // There. The star's own visit has the camera from here, and it already stands where that visit puts it.
    (0, road_1.letTurnGo)(galaxy);
    const own = there;
    (0, sim_1.goTo)(galaxy, star, values, -1, true);
    galaxy.visit = own;
    live.left = own;
    free(own);
    go.arrived = true;
}
/** How far on the screen the great hole's bending of its light puts sun `k` from where it is, in cells (as the last picture had the hole). */
function bentBy(galaxy, camera, k) {
    if (!grand_1.grand.on)
        return 0;
    const sun = sunAt(galaxy, k);
    (0, universe_1.project)(camera, sun.x, sun.y, sun.z, galaxy.w, galaxy.h, seen);
    return seen.depth > universe_1.NEAR_PLANE && (0, grand_1.bendPoint)(camera, sun.x, sun.y, sun.z, galaxy.w, galaxy.h) ? Math.hypot(grand_1.spot.x - seen.sx, grand_1.spot.y - seen.sy) : 0;
}
/** His own visit as it stands while the leg has the camera: as far out as the camera now is, for the ruler, the scale and the wheel to read. */
function dressed(galaxy, go, values, at) {
    const { home } = go;
    if (home === null || go.t <= go.leg.turnRolls)
        return home;
    const from = viewOf(galaxy, go);
    if (home.planet >= 0) {
        const world = (0, sim_1.planetPlace)(galaxy, home.system, home.planet, { x: 0, y: 0, z: 0 });
        const sun = sunAt(galaxy, home.system);
        const g = (0, whereabouts_1.starsOf)(galaxy);
        const by = far(at, { x: sun.x + (world.x - sun.x) / g, y: sun.y + (world.y - sun.y) / g, z: sun.z + (world.z - sun.z) / g }) / unitOf(galaxy, home, values);
        if (by <= (0, framing_1.planetMost)(galaxy, home, values))
            return { ...home, zoom: by, shown: by };
        const out = { ...home, planet: -1 };
        out.zoom = out.shown = far(at, sun) / unitOf(galaxy, out, values);
        return out;
    }
    const on = home.spot ?? home.heart ?? sunAt(galaxy, home.system);
    const by = (home.shown * far(at, on)) / Math.max(1e-9, far(from, on));
    return { ...home, zoom: by, shown: by };
}
/* ---- the mark */
const brightest = (v) => Math.max(v & 255, (v >>> 8) & 255, (v >>> 16) & 255);
const cross = (0, beacons_1.newGlareCells)();
const place = { x: 0, y: 0, z: 0 };
/** A comma, which the map's letters have not. */
const COMMA = ['000', '000', '000', '010', '100'];
function letters(cells, text, x0, y0, size, w, h) {
    [...text.toUpperCase()].forEach((ch, n) => {
        const rows = ch === ',' ? COMMA : map_words_1.FACE[ch];
        rows?.forEach((row, ry) => {
            for (let c = 0; c < map_words_1.LETTER.w * size; c += 1)
                for (let r = 0; r < size; r += 1) {
                    if (row[Math.floor(c / size)] !== '1')
                        continue;
                    const [x, y] = [x0 + n * (map_words_1.LETTER.w + map_words_1.LETTER.gap) * size + c, y0 + ry * size + r];
                    if (x >= 0 && x < w && y >= 0 && y < h)
                        cells.add(y * w + x);
                }
        });
    });
}
/** The local drive's window (`scripts/drive-omega-mark.cjs`): what is marked, and the suns a click would mark, by the cell. Nothing shipped sets it. */
function tellDrive(state) {
    const told = globalThis.__debaserMarkSeen;
    if (typeof told !== 'object' || told === null || draw_lists_1.drawnBy.is !== state.galaxy)
        return;
    const suns = [];
    for (let n = 0; n < draw_lists_1.drawnLast.is; n += 1)
        if (draw_lists_1.scratch.kind[n] === 0 && draw_lists_1.scratch.system[n] >= 0)
            suns.push([draw_lists_1.scratch.system[n], draw_lists_1.scratch.sx[n], draw_lists_1.scratch.sy[n]]);
    for (let n = 0; n < draw_lists_1.farPick.n; n += 1)
        suns.push([draw_lists_1.farPick.k[n], draw_lists_1.farPick.sx[n], draw_lists_1.farPick.sy[n]]);
    const { galaxy } = state;
    if (galaxy === null)
        return;
    // (One behind a hole's disc is not there to point at, nor one a nearer one stands over.)
    const clicked = suns.filter(([k, x, y]) => { const hit = (0, sim_1.bodyUnder)(galaxy, x, y); return hit !== null && hit[0] === k && hit[1] < 0; });
    Object.assign(told, { mark: (0, exports.markNow)(state), visit: galaxy.visit?.system ?? -1, suns: clicked });
}
/** The mark, over the finished sky: the star's light, its corners, its name and how far; or the way to it, when it is not in view. `cell`: GRID, screen pixels a cell. */
function drawMark(state, pixels, palette, env, cell) {
    const live = LIVE.get(state);
    tellDrive(state);
    if (live === undefined || !exports.MARK_LIVE.on || live.star < 0 || live.galaxy !== state.galaxy || live.go?.arrived === true)
        return;
    const { galaxy, star, go } = live;
    const { w, h } = env;
    const system = galaxy.systems[star];
    const camera = (0, sim_1.galaxyCameraOf)(galaxy, posed);
    const sun = sunAt(galaxy, star);
    const mark = (0, mark_go_1.markOf)(sun, camera, w, h);
    // Where it was drawn (a great hole may have bent its light aside), else where it is.
    let [sx, sy, shown] = [0, 0, false];
    let near = -1;
    (0, sim_1.inFrameOf)(galaxy, sun.x, sun.y, sun.z, star, place);
    (0, universe_1.project)(galaxy.camera, place.x, place.y, place.z, w, h, seen);
    if (seen.depth >= universe_1.NEAR_PLANE)
        [sx, sy, shown] = [seen.sx, seen.sy, true];
    if (draw_lists_1.drawnBy.is === galaxy) {
        for (let n = 0; n < draw_lists_1.drawnLast.is; n += 1)
            if (draw_lists_1.scratch.kind[n] === 0 && draw_lists_1.scratch.system[n] === star)
                near = n;
        if (near >= 0)
            [sx, sy, shown] = [draw_lists_1.scratch.sx[near], draw_lists_1.scratch.sy[near], true];
        else
            for (let n = 0; n < draw_lists_1.farPick.n; n += 1)
                if (draw_lists_1.farPick.k[n] === star)
                    [sx, sy, shown] = [draw_lists_1.farPick.sx[n], draw_lists_1.farPick.sy[n], true];
    }
    const ground = env.ground === undefined || env.ground === 0 ? (0, engine_1.pixel)(0, 0, 0) : env.ground;
    // It breathes, and goes dot by dot as the system opens (never darker: a mark faded to black is black dots on the page).
    const last = go === null ? 1 : Math.min(1, (go.leg.rolls - go.t) / 2);
    const breath = env.still === true ? 1 : exports.MARK_LIVE.least + (1 - exports.MARK_LIVE.least) * (0.5 + 0.5 * Math.cos((2 * Math.PI * galaxy.clock) / exports.MARK_LIVE.breath));
    const ink = (0, engine_1.mix)(ground, (0, engine_1.dye)(palette, 'moon-ink'), 0.95 * breath);
    const size = cell < exports.MARK_LIVE.big && w >= 240 ? 2 : 1;
    const cells = new Set();
    const put = (x, y) => {
        for (let a = 0; a < size; a += 1)
            for (let b = 0; b < size; b += 1)
                if (x + a >= 0 && x + a < w && y + b >= 0 && y + b < h)
                    cells.add((y + b) * w + x + a);
    };
    if (!shown || sx < 0 || sx >= w || sy < 0 || sy >= h) {
        // Not in view: one small arrow of dots at the sky's edge, on its side.
        const [dx, dy, dz] = [sun.x - camera.x, sun.y - camera.y, sun.z - camera.z];
        let [ax, ay] = [dx * camera.rx + dy * camera.ry + dz * camera.rz, -(dx * camera.ux + dy * camera.uy + dz * camera.uz)];
        const l = Math.hypot(ax, ay);
        [ax, ay] = l > 1e-9 * mark.units ? [ax / l, ay / l] : [1, 0];
        const inset = 4 * size;
        const by = Math.min(ax === 0 ? Infinity : (w / 2 - inset) / Math.abs(ax), ay === 0 ? Infinity : (h / 2 - inset) / Math.abs(ay));
        const [x, y] = [w / 2 + ax * by, h / 2 + ay * by];
        for (let k = 0; k <= 4; k += 1)
            for (const s of k === 0 ? [0] : [-1, 1])
                put(Math.round(x - (ax * k - ay * s * k) * 2 * size), Math.round(y - (ay * k + ax * s * k) * 2 * size));
        (0, map_marks_1.edged)(pixels, w, h, cells, ink, ground);
        return;
    }
    const [cx, cy] = [Math.round(sx - 0.5), Math.round(sy - 0.5)];
    drawLight(live, pixels, palette, w, h, cx, cy, near, last);
    const open = Number.isFinite(galaxy.stageShown[star]) ? Math.round(galaxy.stageShown[star]) + 3 : 0;
    const r = Math.min(Math.max(exports.MARK_LIVE.corner, open), Math.floor(Math.min(w, h) * 0.4));
    for (const x of [-1, 1])
        for (const y of [-1, 1])
            for (let k = 0; k < exports.MARK_LIVE.arm * 2; k += 2) {
                put(cx + x * (r - k * size) - (size - 1), cy + y * r - (size - 1));
                put(cx + x * r - (size - 1), cy + y * (r - k * size) - (size - 1));
            }
    // Its name over how far it is, beside the corners, on the side with room, never off the edge.
    const lines = [system.name, mark.words];
    const wide = Math.max(...lines.map((line) => (0, map_words_1.wordWidth)(line))) * size;
    const high = (map_words_1.LETTER.h * 2 + 2) * size;
    const right = cx + r + 3 * size;
    const x0 = Math.max(1, Math.min(w - wide - 1, right + wide < w ? right : cx - r - 3 * size - wide));
    const y0 = Math.max(1, Math.min(h - high - 1, cy - Math.round(high / 2)));
    lines.forEach((line, n) => letters(cells, line, x0, y0 + n * (map_words_1.LETTER.h + 2) * size, size, w, h));
    if (last < 1)
        for (const at of cells)
            if (draw_marks_1.BAYER[((Math.floor(at / w) >> (size - 1)) & 3) * 4 + (((at % w) >> (size - 1)) & 3)] >= last)
                cells.delete(at);
    (0, map_marks_1.edged)(pixels, w, h, cells, ink, ground);
}
/** The chosen one's own light: its cell never under `MARK_LIVE.light` of its colour and steady, its cross a little longer, never past what it has there. */
function drawLight(live, pixels, palette, w, h, cx, cy, near, last) {
    const { galaxy, star } = live;
    if (cx < 0 || cx >= w || cy < 0 || cy >= h || last <= 0)
        return;
    // (Not through what stands before it.)
    if (draw_lists_1.drawnBy.is === galaxy)
        for (let n = 0; n < draw_lists_1.drawnLast.is; n += 1)
            if (n !== near && !(draw_lists_1.scratch.kind[n] === 0 && draw_lists_1.scratch.system[n] === star) && !(0, hands_picks_1.notInFront)(n) && draw_lists_1.scratch.rad[n] >= 0.5 && (near < 0 ? draw_lists_1.scratch.kind[n] !== 0 : draw_lists_1.scratch.depth[n] < draw_lists_1.scratch.depth[near]) && Math.hypot(draw_lists_1.scratch.sx[n] - cx - 0.5, draw_lists_1.scratch.sy[n] - cy - 0.5) <= draw_lists_1.scratch.rad[n] + 0.5)
                return;
    const at = cy * w + cx;
    let ink;
    if (near >= 0) {
        if (draw_lists_1.scratch.rad[near] >= 1.5)
            return;
        // (Its whole colour, out of the paler one its night is given: `s.night` is six tenths white.)
        const white = (0, engine_1.dye)(palette, 'white');
        const part = (shift) => Math.max(0, Math.min(255, Math.round((((draw_lists_1.scratch.night[near] >>> shift) & 255) - 0.6 * ((white >>> shift) & 255)) / 0.4)));
        ink = (0, engine_1.pixel)(part(0), part(8), part(16));
    }
    else {
        // (Too far off to be listed: the colour of its cell, at its brightest since it was marked.)
        if (brightest(pixels[at]) > brightest(live.ink))
            live.ink = pixels[at];
        ink = live.ink;
    }
    const system = galaxy.systems[star];
    const g = (0, whereabouts_1.starsOf)(galaxy);
    const reach = Number.isFinite(galaxy.stageShown[star]) ? galaxy.stageShown[star] : 0;
    const kelvin = (0, variety_1.kelvinOf)(system.heat);
    const radius = system.radius / galaxy.span;
    const most = (0, beacons_1.glareOf)(radius, kelvin, 1).arm;
    const fall = reach > 0 ? (0, beacons_1.fallOf)(reach, star, g) : 0;
    const now = (0, beacons_1.glareOf)(radius, kelvin, fall);
    const light = Math.max(exports.MARK_LIVE.light, now.light);
    const own = (reach > 0 ? 1 - (0, beacons_1.sunTiers)(reach, star, g).spark : 0) * now.arm;
    pixels[at] = (0, on_page_1.laidOn)(pixels[at], (0, engine_1.mix)((0, engine_1.pixel)(0, 0, 0), ink, light));
    const n = (0, beacons_1.glareCross)(cross, Math.min(most, own + exports.MARK_LIVE.longer * Math.min(1, last)), light);
    for (let c = 0; c < n; c += 1) {
        const [x, y] = [cx + cross.dx[c], cy + cross.dy[c]];
        if (x >= 0 && x < w && y >= 0 && y < h)
            pixels[y * w + x] = (0, on_page_1.laidOn)(pixels[y * w + x], (0, engine_1.mix)((0, engine_1.pixel)(0, 0, 0), ink, cross.w[c]));
    }
}
