"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.newAim = newAim;
exports.aimAhead = aimAhead;
const universe_1 = require("../starfieldplus/universe");
const powers_1 = require("../starfieldplus/powers");
const LOST = 1500;
const NONE = { points: 0, hit: -1 };
/** A scratch store for up to `most` points (default 600; whole, at least 1). */
function newAim(most = 600) {
    const m = typeof most === 'number' && Number.isFinite(most) && most >= 1 ? Math.floor(most) : 600;
    return {
        most: m,
        sb: {
            off: new Float32Array(universe_1.MOST_SYSTEMS * 3),
            vel: new Float32Array(universe_1.MOST_SYSTEMS * 3),
            how: new Uint8Array(universe_1.MOST_SYSTEMS),
            grown: new Float32Array(universe_1.MOST_SYSTEMS).fill(1),
            pins: new Uint8Array(universe_1.MOST_SYSTEMS), // SKY: the scratch copy hides nothing
            pinTop: -1,
            moving: [],
            free: [],
            sparks: new Float32Array(0),
            sparkNext: 0,
            flashes: [],
            grab: null,
            well: null,
            touched: true,
            stepper: null,
            mostFree: 1,
        },
        pool: [],
        well: { x: 0, y: 0, z: 0 },
        result: { points: 0, hit: -1 },
        radii: new Float64Array(universe_1.MOST_SYSTEMS),
    };
}
function blank() {
    return { kind: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, m: 0, r: 0, tone: 0, heat: 0, lx: 0, ly: 1, lz: 0, alive: true, sx: Number.NaN, sy: Number.NaN, sr: 0 };
}
function copyFree(to, from) {
    to.kind = from.kind;
    to.x = from.x;
    to.y = from.y;
    to.z = from.z;
    to.vx = from.vx;
    to.vy = from.vy;
    to.vz = from.vz;
    to.m = from.m;
    to.r = from.r;
    to.tone = from.tone;
    to.heat = from.heat;
    to.lx = from.lx;
    to.ly = from.ly;
    to.lz = from.lz;
    to.alive = from.alive;
    to.sx = from.sx;
    to.sy = from.sy;
    to.sr = from.sr;
}
function aimAhead(aim, sb, systems, count, strength, stepper, body, v, seconds, h, out, every = 6) {
    const res = aim.result;
    res.points = 0;
    res.hit = -1;
    try {
        if (!(seconds > 0) || !(h > 0) || !Number.isFinite(seconds) || !Number.isFinite(h) || !Number.isFinite(strength))
            return NONE;
        if (v === null || v === undefined || !Number.isFinite(v[0]) || !Number.isFinite(v[1]) || !Number.isFinite(v[2]))
            return NONE;
        if (typeof stepper !== 'function' || body === null || body === undefined || !Number.isFinite(count))
            return NONE;
        const room = Math.min(aim.most, Math.floor(out.length / 3));
        if (room < 1)
            return NONE;
        const stride = typeof every === 'number' && Number.isFinite(every) && every >= 1 ? Math.floor(every) : 6;
        const wanted = Math.floor(seconds / h + 1e-6);
        const steps = Math.min(wanted, room * stride);
        if (steps < 1)
            return NONE;
        const n = Math.min(Math.max(0, Math.floor(count)), universe_1.MOST_SYSTEMS, systems.length);
        const s = aim.sb;
        // Where a free body is lost: the galaxy's own (its span times 1500, powers.ts edge), the scratch copy as far out as the real one.
        s.edge = sb.edge;
        const lost = sb.edge ?? LOST;
        // The scratch copy: nothing shared with the real sandbox.
        for (let i = 0, e = n * 3; i < e; i += 1) {
            s.off[i] = sb.off[i];
            s.vel[i] = sb.vel[i];
        }
        for (let i = 0; i < n; i += 1) {
            s.how[i] = sb.how[i];
            s.grown[i] = sb.grown[i];
        }
        // Overwritten in place, the length touched only when it differs: setting an array's length (even back to its own size
        // class) makes the engine drop and regrow its backing store.
        const moving = sb.moving.length;
        for (let i = 0; i < moving; i += 1)
            s.moving[i] = sb.moving[i];
        if (s.moving.length !== moving)
            s.moving.length = moving;
        if (sb.well !== null) {
            aim.well.x = sb.well.x;
            aim.well.y = sb.well.y;
            aim.well.z = sb.well.z;
            s.well = aim.well;
        }
        else
            s.well = null;
        s.grab = null;
        const total = sb.free.length;
        let mine = null;
        for (let i = 0; i < total; i += 1) {
            while (aim.pool.length <= i)
                aim.pool.push(blank());
            const c = aim.pool[i];
            copyFree(c, sb.free[i]);
            s.free[i] = c;
            if (sb.free[i] === body)
                mine = c;
        }
        s.free.length = total;
        if (mine === null) {
            while (aim.pool.length <= total)
                aim.pool.push(blank());
            mine = aim.pool[total];
            copyFree(mine, body);
            s.free[total] = mine;
            s.free.length = total + 1;
        }
        mine.vx = v[0];
        mine.vy = v[1];
        mine.vz = v[2];
        mine.alive = true;
        const radii = aim.radii;
        for (let k = 0; k < n; k += 1)
            radii[k] = s.how[k] === powers_1.GONE ? -1 : (0, powers_1.sunRadiusOf)(s, systems[k], k);
        let points = 0;
        for (let step = 1; step <= steps; step += 1) {
            stepper(s, systems, n, h, strength);
            let stop = false;
            for (let k = 0; k < n; k += 1) {
                const r = radii[k];
                if (r < 0)
                    continue;
                const system = systems[k];
                const dx = system.x + s.off[k * 3] - mine.x;
                const dy = system.y + s.off[k * 3 + 1] - mine.y;
                const dz = system.z + s.off[k * 3 + 2] - mine.z;
                if (dx * dx + dy * dy + dz * dz <= r * r) {
                    res.hit = k;
                    stop = true;
                    break;
                }
            }
            if (!stop && (Math.abs(mine.x) > lost || Math.abs(mine.y) > lost || Math.abs(mine.z) > lost))
                stop = true;
            if (step % stride === 0 || (stop && points < room)) {
                out[points * 3] = mine.x;
                out[points * 3 + 1] = mine.y;
                out[points * 3 + 2] = mine.z;
                points += 1;
            }
            if (stop || points >= room)
                break;
        }
        res.points = points;
        return res;
    }
    catch {
        return res;
    }
}
