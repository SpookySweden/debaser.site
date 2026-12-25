"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.rollOf = exports.TURNING = exports.TURN_SHARES = void 0;
exports.turnSeed = turnSeed;
exports.oddTurn = oddTurn;
exports.turnKindOf = turnKindOf;
exports.turnBody = turnBody;
exports.setTurning = setTurning;
exports.resetTurning = resetTurning;
exports.turnedBy = turnedBy;
exports.planetFrame = planetFrame;
exports.equatorOf = equatorOf;
exports.dayOf = dayOf;
const layers_1 = require("./layers");
const eye_1 = require("./terrain/eye");
const universe_1 = require("./universe");
/**
 * The kinds by a world's own seeded number `u` (T2's table): under 0.7 as it was; to 0.82 leaned 30 to 60 degrees; to 0.9 on
 * its side (80 to 100: Uranus 98); to 0.97 backwards and slow (150 to 180, a tenth of its turning: Venus 177); over that a
 * rocky world in the inner third of its system keeps one face to its sun.
 */
exports.TURN_SHARES = { plain: 0.7, leaned: 0.82, side: 0.9, backwards: 0.97 };
const DEG = Math.PI / 180;
/** A number 0 to 1 from a world's place, apart from every stream the universe draws from (so nothing else moves). */
function turnSeed(system, planet, salt = 0) {
    let h = Math.imul(system + 0x51ed27, 0x9e3779b1) ^ Math.imul(planet + 0x3c6ef3 + salt * 0x1b873593, 0x85ebca6b);
    h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
    h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
    return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}
/**
 * A world's turning by T2's table: from its own `spin` and `axis` as the groundwork made them, the kind it is and the two it
 * turns into. `inner`: in the inner third of its system; `year`: its orbit's own rate (radians a second).
 */
function oddTurn(u, v, spin, axis, rocky, inner, year) {
    if (u < exports.TURN_SHARES.plain)
        return { kind: 'plain', spin, axis };
    // (The lean's own amount within its row, from the second number.)
    const lean = (from, to) => (from + (to - from) * v) * DEG;
    // (Past a right angle: the same lean the other way, turning backwards.)
    const past = (kind, at, rate) => (at > Math.PI / 2 ? { kind, spin: -rate, axis: Math.PI - at } : { kind, spin: rate, axis: at });
    if (u < exports.TURN_SHARES.leaned)
        return past('leaned', lean(30, 60), spin);
    if (u < exports.TURN_SHARES.side)
        return past('side', lean(80, 100), spin);
    if (u < exports.TURN_SHARES.backwards)
        return past('backwards', lean(150, 180), spin * 0.1);
    if (rocky && inner)
        return { kind: 'locked', spin: year, axis: 0 };
    return { kind: 'plain', spin, axis };
}
/** What kind a body's turning is, read back from its numbers (for words and checks). */
function turnKindOf(body) {
    if (body.locked === true)
        return 'locked';
    const lean = Math.abs(body.spin < 0 ? Math.PI - Math.abs(body.axis) : body.axis) / DEG;
    if (lean >= 150)
        return 'backwards';
    if (lean >= 80)
        return 'side';
    if (lean >= 30)
        return 'leaned';
    return 'plain';
}
/** Each planet's body in a set of systems' body list (layers.ts's, the one EDIT's card reads), found once (the picture asks every frame). */
const listed = new WeakMap();
function planetBodies(systems) {
    let list = listed.get(systems);
    if (list === undefined) {
        list = (0, layers_1.bodiesOf)(systems).map((sys) => {
            const planets = [];
            for (const body of sys.bodies)
                if (body.moon === -1)
                    planets[body.planet] = body;
            return planets;
        });
        listed.set(systems, list);
    }
    return list;
}
/**
 * The body the picture reads for system `k`'s planet `p` (undefined past the list). A live edit (EDIT's SPIN and AXIS) writes
 * here with `setTurning`.
 */
function turnBody(systems, k, p) {
    return planetBodies(systems)[k]?.[p];
}
/** The world time an EDIT is made at (`step.ts`, OMEGA's; nought in STARFIELDPLUS), and how far round an edited world was from its new spin's own count. */
exports.TURNING = { day: 0, orbit: 0 };
const turnedOn = new WeakMap();
/** Each edited world's turning as the universe made it (for `[ RESET ]`). */
const made = new WeakMap();
/** EDIT, live (T5): a world's own `spin` (radians a second, signed) and `axis` (radians, -90 to 90 degrees) from now on. */
function setTurning(systems, k, p, spin, axis) {
    const body = turnBody(systems, k, p);
    if (body === undefined)
        return;
    if (!made.has(body))
        made.set(body, { spin: body.spin, axis: body.axis, locked: body.locked });
    // (An EYE world set turning is still one: terrain/eye.ts.)
    if (body.locked === true)
        eye_1.HELD.add(body);
    // (ONE WORLD CLOCK: it turns on from where it is. World time is thousands of seconds, so without this each notch of SPIN threw it somewhere else.)
    const planet = systems[k]?.planets[p];
    if (planet !== undefined && exports.TURNING.day !== 0)
        turnedOn.set(body, turnedBy(body, planet, exports.TURNING.day, exports.TURNING.orbit) - spin * exports.TURNING.day);
    body.spin = spin;
    body.axis = axis;
    body.locked = false;
}
/** EDIT's `[ RESET ]` (T5): every world of system `k` turning as the universe made it. */
function resetTurning(systems, k) {
    for (const body of planetBodies(systems)[k] ?? []) {
        const was = body === undefined ? undefined : made.get(body);
        if (body !== undefined && was !== undefined) {
            Object.assign(body, was);
            turnedOn.delete(body);
        }
    }
}
const axes = new WeakMap();
/** Where its axis points: leaned `axis` from its orbit's upright toward a direction of its own round it. */
function axisOf(body, planet, k, p) {
    const kept = axes.get(body);
    const locked = body.locked === true;
    if (kept !== undefined && kept.spin === body.spin && kept.axis === body.axis && kept.locked === locked)
        return kept;
    const { px, py, pz, qx, qy, qz } = planet;
    // The orbit's upright, the way it goes round.
    const [nx, ny, nz] = [py * qz - pz * qy, pz * qx - px * qz, px * qy - py * qx];
    const toward = locked ? 0 : turnSeed(k, p, 2) * Math.PI * 2;
    const [c, s] = [Math.cos(toward), Math.sin(toward)];
    const [dx, dy, dz] = [px * c + qx * s, py * c + qy * s, pz * c + qz * s];
    const [cl, sl] = [Math.cos(body.axis), Math.sin(body.axis)];
    const [ax, ay, az] = [nx * cl + dx * sl, ny * cl + dy * sl, nz * cl + dz * sl];
    // Longitude 0: the orbit's own `p` laid square to the axis (one face to its sun: `p` itself, which its orbit turns with it).
    const along = px * ax + py * ay + pz * az;
    let [ex, ey, ez] = [px - ax * along, py - ay * along, pz - az * along];
    const length = Math.hypot(ex, ey, ez);
    if (length < 1e-6)
        [ex, ey, ez] = [qx, qy, qz];
    else
        [ex, ey, ez] = [ex / length, ey / length, ez / length];
    const made = { plane: { px, py, pz, qx, qy, qz }, ax, ay, az, ex, ey, ez, spin: body.spin, axis: body.axis, locked };
    axes.set(body, made);
    return made;
}
/**
 * How far round a world has turned at `clock` (the world's clock) or, keeping one face to its sun, as far as it has gone
 * round its orbit at `orbitTime` (where it truly is on its ellipse, so the face to its sun never rocks).
 */
const onOrbit = { x: 0, y: 0, z: 0 };
function turnedBy(body, planet, clock, orbitTime) {
    if (body.locked !== true)
        return body.spin * clock + (turnedOn.get(body) ?? 0);
    (0, universe_1.placeOnOrbit)(planet, orbitTime, onOrbit);
    const { x, y, z } = onOrbit;
    // (By the plane its axis was laid from: an edit's new rail turns its nearest point round, and the face to its sun must not go with it.)
    const o = axes.get(body)?.plane ?? planet;
    return Math.atan2(x * o.qx + y * o.qy + z * o.qz, x * o.px + y * o.py + z * o.pz);
}
/**
 * The facing frame (x right, y DOWN, z away from the camera) to the planet's own (row-major 3 x 3, its rows the planet's
 * axes as the facing frame sees them: x its longitude 0, y its north pole, z square to both), written to `out` at `at` (and says how far it has turned): the
 * matrix TERRAIN's `globeFrame` makes from a spin and a lean across the screen, made instead from the world's true axis
 * and how far it has turned. A planet with no body (past the list) leans nowhere and turns at `fallback` radians a second.
 */
function planetFrame(out, at, systems, k, p, clock, orbitTime, facing, fallback = 0.08) {
    const planet = systems[k]?.planets[p];
    const body = turnBody(systems, k, p);
    let ax, ay, az, ex, ey, ez, turned;
    if (planet === undefined || body === undefined) {
        // (Up the screen, and turning.)
        [ax, ay, az] = [facing.ux, facing.uy, facing.uz];
        [ex, ey, ez] = [facing.rx, facing.ry, facing.rz];
        turned = fallback * clock;
    }
    else {
        ({ ax, ay, az, ex, ey, ez } = axisOf(body, planet, k, p));
        turned = turnedBy(body, planet, clock, orbitTime);
    }
    // Longitude 0 turned round the axis (right-handed: seen from the north it goes anticlockwise).
    const [c, s] = [Math.cos(turned), Math.sin(turned)];
    const [wx, wy, wz] = [ay * ez - az * ey, az * ex - ax * ez, ax * ey - ay * ex];
    const [xx, xy, xz] = [ex * c + wx * s, ey * c + wy * s, ez * c + wz * s];
    // Into the facing frame: x right, y down, z away.
    const see = (x, y, z, row) => {
        out[at + row * 3] = x * facing.rx + y * facing.ry + z * facing.rz;
        out[at + row * 3 + 1] = -(x * facing.ux + y * facing.uy + z * facing.uz);
        out[at + row * 3 + 2] = x * facing.fx + y * facing.fy + z * facing.fz;
    };
    see(xx, xy, xz, 0);
    see(ax, ay, az, 1);
    // The third row square to both, so the frame is a turn, never a mirror (whichever way the facing frame is handed).
    const [r0, r1] = [at, at + 3];
    out[at + 6] = out[r0 + 1] * out[r1 + 2] - out[r0 + 2] * out[r1 + 1];
    out[at + 7] = out[r0 + 2] * out[r1] - out[r0] * out[r1 + 2];
    out[at + 8] = out[r0] * out[r1 + 1] - out[r0 + 1] * out[r1];
    return turned;
}
/** The pole's lean across the screen, as the old `tilt` was (for what still takes a lean and not a frame). */
const rollOf = (frame, at = 0) => Math.atan2(frame[at + 3], -frame[at + 4]);
exports.rollOf = rollOf;
const equators = new WeakMap();
function equatorOf(systems, k, p) {
    const planet = systems[k]?.planets[p];
    const body = turnBody(systems, k, p);
    if (planet === undefined || body === undefined)
        return planet;
    const a = axisOf(body, planet, k, p);
    let made = equators.get(a);
    if (made === undefined) {
        made = { px: a.ex, py: a.ey, pz: a.ez, qx: a.ay * a.ez - a.az * a.ey, qy: a.az * a.ex - a.ax * a.ez, qz: a.ax * a.ey - a.ay * a.ex };
        equators.set(a, made);
    }
    return made;
}
/** A world's own day against its sun (seconds at TIME 1; Infinity keeping one face to it), from its turning and its year. */
function dayOf(body, year) {
    if (body.locked === true)
        return Infinity;
    return (Math.PI * 2) / Math.max(1e-6, Math.abs(body.spin - year));
}
