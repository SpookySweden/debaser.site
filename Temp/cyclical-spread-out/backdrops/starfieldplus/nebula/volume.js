"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.plainly = exports.harder = exports.HARD = exports.WIND = exports.LEAST_TORN = exports.coldOf = exports.LEAST_GAS = exports.CUBE = exports.VOLUME_SIDE = exports.SIDE = exports.FRONT_BY = exports.GAS_BY = void 0;
exports.noise = noise;
exports.many = many;
exports.carried = carried;
exports.sample = sample;
exports.makeVolume = makeVolume;
exports.lightVolume = lightVolume;
exports.finish = finish;
/**
 * NEBULAE FROM THE GROUND UP (Luke, 2026-12-22: "simulate how they truly form and act ... make sure they are diagetically lit ...
 * work from the ground up"): one nebula as a block of gas that a sun has worked on. Nothing here is a shape someone chose:
 *
 * 1. GAS lies in the block as turbulence leaves it, in lumps and threads (`GasMaker`: what the gas was before the sun, by kind).
 * 2. A FRONT goes out from each sun and eats the gas. How far it gets along a line is how much gas lies on that line: a photon (or
 *    a blast) that has to clear `gas` spread over r^2 takes `the sum of gas x r^2` of time to reach r. So a thick lump stops it, what
 *    lies behind the lump is in its shadow and stays, and that is a pillar: it points at the sun because it is a shadow. Light thrown
 *    back by the gas round about eats slowly from the sides (`SIDE`), so pillars taper and come loose as globes. (Mackey and Lim
 *    2010, arXiv:0912.1499: shadowing alone makes the pillars.)
 *    `front` keeps, for each place, WHEN it is reached, as the share of the cloud's gas gone by then. One block is a whole life.
 * 3. LIGHT is then carried from each sun through what is left at one age (`lightVolume`), dimmed by the dust on its way: `lit`.
 *    A sun that is off sends none, and there is no other light in the block. What the front has torn apart by then has spread into the
 *    hollows, and glows there (`torn`; Luke, 2026-12-23: "it isnt quiete close enough to the referance pictures": till then nine tenths of it was gone at once).
 *
 * `march.ts` looks at it. PURE: seeded, no clock, no browser, no Math.random; both makers are generators, so the work can be spread
 * over frames or done by a helper thread.
 */
const variety_1 = require("../../cyclical/variety");
const matter_1 = require("../../seeing/matter");
const universe_1 = require("../universe");
/** What one step of a kept number is worth. (More gas than 8 is as good as 8: nothing gets through either.) */
exports.GAS_BY = 8 / 65535;
exports.FRONT_BY = 4 / 65535;
/** How much later than its neighbours, on the whole, a place is eaten at the most (a share of the cloud's gas). */
const SPECK = 0.02;
/** How fast the front eats sideways, out of the light, against straight on. */
exports.SIDE = 0.05;
/* ------------------------------------------------------------------ the noise */
const SIDE_OF = 64;
let table = null;
/** (A piece at a time: in one go it is a halt where the page makes its clouds itself.) */
function* tableBySlices() {
    if (table !== null)
        return table;
    const random = (0, universe_1.seeded)(4711);
    const out = new Float32Array(SIDE_OF ** 3);
    for (let at = 0; at < out.length; at += 1) {
        if ((at & 8191) === 8191)
            yield;
        out[at] = random();
    }
    return (table = out);
}
function tableOf() {
    const work = tableBySlices();
    for (;;) {
        const step = work.next();
        if (step.done === true)
            return step.value;
    }
}
/** Smooth seeded noise, 0 to 1. */
function noise(x, y, z) {
    const t = table ?? tableOf();
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const iz = Math.floor(z);
    let fx = x - ix;
    let fy = y - iy;
    let fz = z - iz;
    fx = fx * fx * fx * (fx * (fx * 6 - 15) + 10);
    fy = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
    fz = fz * fz * fz * (fz * (fz * 6 - 15) + 10);
    const x0 = ix & 63;
    const x1 = (ix + 1) & 63;
    const y0 = (iy & 63) << 6;
    const y1 = ((iy + 1) & 63) << 6;
    const z0 = (iz & 63) << 12;
    const z1 = ((iz + 1) & 63) << 12;
    const p = t[x0 + y0 + z0];
    const q = t[x0 + y1 + z0];
    const r = t[x0 + y0 + z1];
    const s = t[x0 + y1 + z1];
    const a = p + (t[x1 + y0 + z0] - p) * fx;
    const b = q + (t[x1 + y1 + z0] - q) * fx;
    const c = r + (t[x1 + y0 + z1] - r) * fx;
    const d = s + (t[x1 + y1 + z1] - s) * fx;
    const e = a + (b - a) * fy;
    return e + (c + (d - c) * fy - e) * fz;
}
/** Turned between its layers, so none of the noise's own squares line up. */
function many(x, y, z, layers, less = 0.52) {
    let sum = 0;
    let weight = 1;
    let all = 0;
    for (let n = 0; n < layers; n += 1) {
        sum += weight * noise(x, y, z);
        all += weight;
        weight *= less;
        const px = x;
        const py = y;
        x = 2.03 * (0.36 * px + 0.48 * py - 0.8 * z) + 11.3;
        y = 2.03 * (-0.8 * px + 0.6 * py) + 5.1;
        z = 2.03 * (0.48 * px + 0.64 * py + 0.6 * z) + 17.7;
    }
    return sum / all;
}
/**
 * As `many`, in gas that great eddies have pushed about: asked where they carried it from (cx, cy, cz), so its crinkles are drawn out as it was, into sheets and threads.
 * Small eddies go on tearing it all the while: from layer `from` on (0: the broadest) fresh crinkles are made where the gas is now (x, y, z), twice as strong, by `fresh`
 * (0: none, and nothing here is changed; 1: they have taken the place of the carried ones, which are drawn too smooth there to be seen).
 */
function carried(cx, cy, cz, x, y, z, fresh, from, layers, less = 0.52) {
    let sum = 0;
    let weight = 1;
    let all = 0;
    for (let n = 0; n < layers; n += 1) {
        const torn = n < from ? 0 : fresh;
        if (torn < 1)
            sum += weight * (1 - torn) * noise(cx, cy, cz);
        if (torn > 0)
            sum += weight * torn * (2 * noise(x, y, z) - 0.5);
        all += weight;
        weight *= less;
        let px = cx;
        let py = cy;
        cx = 2.03 * (0.36 * px + 0.48 * py - 0.8 * cz) + 11.3;
        cy = 2.03 * (-0.8 * px + 0.6 * py) + 5.1;
        cz = 2.03 * (0.48 * px + 0.64 * py + 0.6 * cz) + 17.7;
        if (fresh === 0)
            continue;
        px = x;
        py = y;
        x = 2.03 * (0.36 * px + 0.48 * py - 0.8 * z) + 11.3;
        y = 2.03 * (-0.8 * px + 0.6 * py) + 5.1;
        z = 2.03 * (0.48 * px + 0.64 * py + 0.6 * z) + 17.7;
    }
    return sum / all;
}
/* ------------------------------------------------------------------ 1. the gas */
/** The samples a side: how fine a nebula is worked out. */
exports.VOLUME_SIDE = 96;
/** The light is kept at this share of those samples a side. */
const LIGHT_SIDE = 1 / 2;
/** Samples a side of the little cubes that say where there is nothing. */
exports.CUBE = 4;
/** The least gas a look sees. */
exports.LEAST_GAS = 0.004;
/** How far, in little cubes, each is from the nearest that has gas in it (or touching it). */
function bareOf(gas, n, cubes) {
    const far = new Uint8Array(cubes ** 3).fill(255);
    for (let k = 0, at = 0; k < n; k += 1) {
        for (let j = 0; j < n; j += 1) {
            for (let i = 0; i < n; i += 1, at += 1) {
                if (gas[at] < exports.LEAST_GAS)
                    continue;
                // (Between two samples it is somewhere between them: so a sample speaks for the cubes it touches.)
                for (let c = Math.max(0, (k - 1) >> 2); c <= Math.min(cubes - 1, (k + 1) >> 2); c += 1)
                    for (let b = Math.max(0, (j - 1) >> 2); b <= Math.min(cubes - 1, (j + 1) >> 2); b += 1)
                        for (let a = Math.max(0, (i - 1) >> 2); a <= Math.min(cubes - 1, (i + 1) >> 2); a += 1)
                            far[(c * cubes + b) * cubes + a] = 0;
            }
        }
    }
    strides(far, cubes);
    return far;
}
/** From which little cubes hold something (0) to how many cubes off the nearest of those is. */
function strides(far, cubes) {
    for (let ring = 0; ring < 12; ring += 1) {
        for (let c = 0, at = 0; c < cubes; c += 1)
            for (let b = 0; b < cubes; b += 1)
                for (let a = 0; a < cubes; a += 1, at += 1) {
                    if (far[at] !== ring)
                        continue;
                    for (let z = Math.max(0, c - 1); z <= Math.min(cubes - 1, c + 1); z += 1)
                        for (let y = Math.max(0, b - 1); y <= Math.min(cubes - 1, b + 1); y += 1)
                            for (let x = Math.max(0, a - 1); x <= Math.min(cubes - 1, a + 1); x += 1) {
                                const to = (z * cubes + y) * cubes + x;
                                if (far[to] > ring + 1)
                                    far[to] = ring + 1;
                            }
                }
    }
}
/** The place of sample `i` along a side, -1 to 1. */
const placeOf = (i, n) => ((i + 0.5) / n) * 2 - 1;
/** The gas between the samples round (x, y, z). */
function sample(field, n, x, y, z) {
    const gx = (x + 1) * 0.5 * n - 0.5;
    const gy = (y + 1) * 0.5 * n - 0.5;
    const gz = (z + 1) * 0.5 * n - 0.5;
    if (gx < 0 || gy < 0 || gz < 0 || gx >= n - 1 || gy >= n - 1 || gz >= n - 1)
        return 0;
    const ix = gx | 0;
    const iy = gy | 0;
    const iz = gz | 0;
    const fx = gx - ix;
    const fy = gy - iy;
    const fz = gz - iz;
    const o = (iz * n + iy) * n + ix;
    const p = o + n * n;
    const a = field[o] + (field[o + 1] - field[o]) * fx;
    const b = field[o + n] + (field[o + n + 1] - field[o + n]) * fx;
    const c = field[p] + (field[p + 1] - field[p]) * fx;
    const d = field[p + n] + (field[p + n + 1] - field[p + n]) * fx;
    const e = a + (b - a) * fy;
    return e + (c + (d - c) * fy - e) * fz;
}
/* ------------------------------------------------------------------ out from a sun */
/** (The light's lines, kept from one lighting to the next: a cloud is lit in one go. The front's are each making's own: one may be made a piece at a time while another is made whole.) */
let lightRays = new Float32Array(0);
/**
 * What lies between a sun and every place: `field` (its `n` samples a side, and `floor` more everywhere) added up along straight lines out
 * from it, times the square of how far out (`spread`) or not. Every place on one line shares that line's sum, so it is worked out once for
 * a fan of lines (six faces of a cube round the sun), and each place reads it between the four lines nearest it. `each` gets every
 * sample of a block of `side` samples a side.
 */
function* outFrom(from, field, n, side, floor, spread, each) {
    // (Light on dust is told more roughly than where the front has got to: its edges are soft, and it is worked out again at every age.)
    const wide = Math.max(24, Math.round(n * (spread ? 0.75 : 0.5))) + 1;
    const step = (spread ? 2.4 : 3.2) / n;
    // (Past the ball the gas is in there is only the floor: added straight on.)
    const far = Math.hypot(from.x, from.y, from.z) + 1;
    const deep = Math.ceil(far / step) + 1;
    const room = 6 * wide * wide * deep;
    if (!spread && lightRays.length < room)
        lightRays = new Float32Array(room);
    const rays = spread ? new Float32Array(room) : lightRays;
    for (let face = 0, at = 0; face < 6; face += 1) {
        const axis = face >> 1;
        const way = (face & 1) === 0 ? 1 : -1;
        for (let q = 0; q < wide; q += 1) {
            const b = (q / (wide - 1)) * 2 - 1;
            for (let p = 0; p < wide; p += 1) {
                const a = (p / (wide - 1)) * 2 - 1;
                const long = 1 / Math.sqrt(1 + a * a + b * b);
                const dx = (axis === 0 ? way : a) * long;
                const dy = (axis === 1 ? way : axis === 0 ? a : b) * long;
                const dz = (axis === 2 ? way : b) * long;
                let sum = 0;
                rays[at] = 0;
                at += 1;
                for (let k = 1; k < deep; k += 1, at += 1) {
                    const r = (k - 0.5) * step;
                    sum += (sample(field, n, from.x + dx * r, from.y + dy * r, from.z + dz * r) + floor) * (spread ? r * r : 1) * step;
                    rays[at] = sum;
                }
            }
            if ((q & 3) === 3)
                yield;
        }
    }
    const half = (wide - 1) / 2;
    for (let k = 0, at = 0; k < side; k += 1) {
        const dz = placeOf(k, side) - from.z;
        const az = Math.abs(dz);
        for (let j = 0; j < side; j += 1) {
            const dy = placeOf(j, side) - from.y;
            const ay = Math.abs(dy);
            for (let i = 0; i < side; i += 1, at += 1) {
                const dx = placeOf(i, side) - from.x;
                const ax = Math.abs(dx);
                // (Plain numbers, no little lists: this is asked of every sample.)
                let face = dx >= 0 ? 0 : 1;
                let a = dy;
                let b = dz;
                let most = ax;
                if (ax < ay || ax < az) {
                    a = dx;
                    if (ay >= az) {
                        face = dy >= 0 ? 2 : 3;
                        most = ay;
                    }
                    else {
                        face = dz >= 0 ? 4 : 5;
                        b = dy;
                        most = az;
                    }
                }
                const r2 = dx * dx + dy * dy + dz * dz;
                if (most < 1e-9) {
                    each(at, 0, r2);
                    continue;
                }
                const gp = Math.min(wide - 1.001, (a / most + 1) * half);
                const gq = Math.min(wide - 1.001, (b / most + 1) * half);
                const gr = Math.min(deep - 1.001, Math.sqrt(r2) / step);
                const ip = gp | 0;
                const iq = gq | 0;
                const ir = gr | 0;
                const fp = gp - ip;
                const fq = gq - iq;
                const fr = gr - ir;
                const o = ((face * wide + iq) * wide + ip) * deep + ir;
                const down = wide * deep;
                const near = (rays[o] * (1 - fp) + rays[o + deep] * fp) * (1 - fq) + (rays[o + down] * (1 - fp) + rays[o + down + deep] * fp) * fq;
                const next = (rays[o + 1] * (1 - fp) + rays[o + deep + 1] * fp) * (1 - fq) + (rays[o + down + 1] * (1 - fp) + rays[o + down + deep + 1] * fp) * fq;
                each(at, near + (next - near) * fr, r2);
            }
        }
        if ((k & 3) === 3)
            yield;
    }
}
/* ------------------------------------------------------------------ 2. the front */
/**
 * Makes a nebula: its gas, then when the front of its `makers` (the lamps hot enough to eat gas, or the blast) gets to each place.
 * Every `yield` is a row done.
 */
function* makeVolume(kind, seed, gasAt, lamps, makers, dust, n = exports.VOLUME_SIDE) {
    yield* tableBySlices();
    const all = n ** 3;
    const gas = new Float32Array(all);
    for (let k = 0, at = 0; k < n; k += 1) {
        const z = placeOf(k, n);
        for (let j = 0; j < n; j += 1) {
            const y = placeOf(j, n);
            for (let i = 0; i < n; i += 1, at += 1)
                gas[at] = gasAt(placeOf(i, n), y, z);
            if ((j & 1) === 1)
                yield;
        }
    }
    const front = new Float32Array(all).fill(Infinity);
    const straight = new Float32Array(all);
    if (makers.length > 0) {
        const step = 2 / n;
        // Each eats its own way; together they are as fast as all of them.
        const speed = new Float32Array(all);
        for (const m of makers)
            yield* outFrom(m, gas, n, n, 0.004, true, (at, work) => { speed[at] += m.power / Math.max(1e-9, work); });
        for (let at = 0; at < all; at += 1)
            front[at] = 1 / speed[at];
        yield;
        const direct = front.slice();
        // From the sides: a place is reached from its neighbour a little later, by how much gas is in it (there and back through the block, twice).
        const far = n * n;
        let power = 0;
        for (const m of makers)
            power += m.power;
        const [mx, my, mz] = [makers[0].x, makers[0].y, makers[0].z];
        const slow = step / (exports.SIDE * power);
        for (let turn = 0; turn < 4; turn += 1) {
            const back = (turn & 1) === 1;
            for (let kk = 1; kk < n - 1; kk += 1) {
                const k = back ? n - 1 - kk : kk;
                for (let jj = 1; jj < n - 1; jj += 1) {
                    const j = back ? n - 1 - jj : jj;
                    const across = (placeOf(j, n) - my) ** 2 + (placeOf(k, n) - mz) ** 2;
                    for (let ii = 1; ii < n - 1; ii += 1) {
                        const i = back ? n - 1 - ii : ii;
                        const at = (k * n + j) * n + i;
                        const ux = placeOf(i, n) - mx;
                        const wait = (gas[at] + 0.004) * (ux * ux + across) * slow;
                        let first = front[at];
                        if (front[at - 1] + wait < first)
                            first = front[at - 1] + wait;
                        if (front[at + 1] + wait < first)
                            first = front[at + 1] + wait;
                        if (front[at - n] + wait < first)
                            first = front[at - n] + wait;
                        if (front[at + n] + wait < first)
                            first = front[at + n] + wait;
                        if (front[at - far] + wait < first)
                            first = front[at - far] + wait;
                        if (front[at + far] + wait < first)
                            first = front[at + far] + wait;
                        front[at] = first;
                    }
                }
                if ((kk & 3) === 3)
                    yield;
            }
        }
        for (let at = 0; at < all; at += 1)
            straight[at] = Math.min(1, front[at] / direct[at]);
        // As the share of its gas gone by then: so an age means the same in every cloud.
        const by = new Uint32Array(front.buffer);
        const upTo = new Float64Array(1 << 17);
        let total = 0;
        for (let at = 0; at < all; at += 1) {
            upTo[by[at] >>> 14] += gas[at];
            total += gas[at];
        }
        yield;
        let gone = 0;
        for (let b = 0; b < upTo.length; b += 1)
            upTo[b] = gone += upTo[b];
        // (A number's own bits, taken as a whole number, stand in the same order as the numbers: so no sorting. `>>> 14`: told apart to a five-hundredth.)
        for (let at = 0; at < all; at += 1)
            front[at] = upTo[by[at] >>> 14] / total;
        // (A lump no wider than a sample or two is told by too few to have a shape: it stood as a little hard diamond, like a hole cut in the glow. Eaten from every side at once, it goes soon after what is round it.)
        yield;
        const was = front.slice();
        for (let k = 1; k < n - 1; k += 1)
            for (let j = 1; j < n - 1; j += 1)
                for (let i = 1; i < n - 1; i += 1) {
                    const at = (k * n + j) * n + i;
                    const round = (was[at - 1] + was[at + 1] + was[at - n] + was[at + n] + was[at - far] + was[at + far]) / 6;
                    if (was[at] > round + SPECK)
                        front[at] = round + SPECK;
                }
    }
    else
        front.fill(2);
    // (A rough cloud's light no rougher than this, or its first picture lacks what a finer one's shadows leave lit.)
    const m = Math.max(24, Math.round(n * LIGHT_SIDE));
    const cubes = Math.ceil(n / exports.CUBE);
    const strong = lamps.map((_, k) => k).filter((k) => (0, matter_1.strips)((0, variety_1.kelvinOf)(lamps[k].heat) + 700) > 0).sort((a, b) => lamps[b].power - lamps[a].power).slice(0, EATERS);
    yield;
    const cells = new Uint16Array(all * 2);
    for (let at = 0; at < all; at += 1) {
        cells[at * 2] = Math.min(65535, Math.round(gas[at] / exports.GAS_BY));
        cells[at * 2 + 1] = Math.min(65535, Math.round(front[at] / exports.FRONT_BY));
    }
    yield;
    const cold = bareOf(gas, n, cubes);
    yield;
    return { kind, n, cells, straight: Uint8Array.from(straight, (v) => Math.round(v * 255)), lamps, m, lit: new Float32Array(m ** 3 * 2), age: -1, dust, seed, bare: cold.slice(), cubes, cold, torn: new Float32Array(m ** 3), hard: new Float32Array(m ** 3 * 3), strong, falls: new Float32Array(m ** 3 * strong.length), ways: new Float32Array(m ** 3 * 3) };
}
/* ------------------------------------------------------------------ 3. the light */
/** How much of the gas at a place is still cold and dusty at `age`: all of it before the front, none after. */
const coldOf = (front, age) => {
    const k = (front - age) / 0.022;
    return k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k);
};
exports.coldOf = coldOf;
/** How far torn gas has spread from where it lay, in blocks (it is a hundred times as hot as before: it fills its hollow evenly but for the folds it is still in), and the least of it a look sees. */
const SPREADS = 0.1;
exports.LEAST_TORN = 0.012;
/** The wind of a sun at least so hot: how far it has swept at first (half blocks), how much farther by the end, and how much of the gas there it takes along. */
exports.WIND = { from: 0.7, at: 0.08, grows: 0.3, clears: 0.6 };
/** What the front has torn apart by `age`, spread into the hollows (three times evened out along each way: as good as a drift). */
function* tearing(v, age) {
    const { n, m, cells, torn, bare, cold, cubes } = v;
    const by = n / m;
    torn.fill(0);
    if (v.lamps.length > 0) {
        // (Every sample goes to its nearest place of the coarser block.)
        const to = Uint16Array.from({ length: n }, (_, i) => Math.min(m - 1, Math.floor((i + 0.5) / by)));
        const share = 1 / by ** 3;
        for (let k = 0, at = 0; k < n; k += 1)
            for (let j = 0; j < n; j += 1) {
                const row = (to[k] * m + to[j]) * m;
                for (let i = 0; i < n; i += 1, at += 1) {
                    const gas = cells[at * 2] * exports.GAS_BY;
                    if (gas < exports.LEAST_GAS)
                        continue;
                    torn[row + to[i]] += Math.min(2, gas) * (1 - (0, exports.coldOf)(cells[at * 2 + 1] * exports.FRONT_BY, age)) * share;
                }
            }
        const reach = Math.max(1, Math.round((SPREADS * m) / 2));
        const line = new Float32Array(m + 1);
        for (const step of [1, m, m * m, 1, m, m * m, 1, m, m * m])
            for (let q = 0; q < m * m; q += 1) {
                if (q % (8 * m) === 0)
                    yield;
                const from = step === 1 ? q * m : step === m ? Math.floor(q / m) * m * m + (q % m) : q;
                for (let i = 0; i < m; i += 1)
                    line[i + 1] = line[i] + torn[from + i * step];
                for (let i = 0; i < m; i += 1)
                    torn[from + i * step] = (line[Math.min(m, i + reach + 1)] - line[Math.max(0, i - reach)]) / (2 * reach + 1);
            }
    }
    // A hot sun's own wind keeps the hollow round it swept, the wider the longer it has blown.
    for (const l of v.lamps) {
        if (l.heat < exports.WIND.from)
            continue;
        const wide = (exports.WIND.at + exports.WIND.grows * age) * Math.cbrt(Math.min(1.5, l.power));
        for (let k = 0, at = 0; k < m; k += 1)
            for (let j = 0; j < m; j += 1)
                for (let i = 0; i < m; i += 1, at += 1) {
                    const r2 = ((placeOf(i, m) - l.x) ** 2 + (placeOf(j, m) - l.y) ** 2 + (placeOf(k, m) - l.z) ** 2) / (wide * wide);
                    if (r2 < 6)
                        torn[at] *= 1 - exports.WIND.clears * Math.exp(-r2 * r2);
                }
    }
    yield;
    for (let at = 0; at < bare.length; at += 1)
        bare[at] = cold[at] === 0 ? 0 : 255;
    // (A sample speaks for every cube it touches: between two of them it is somewhere between. Asked at each cube's middle alone, faint gas ended along the cubes' own flat sides, and you saw upright lines in it.)
    const [first, last] = [new Uint16Array(m), new Uint16Array(m)];
    for (let i = 0; i < m; i += 1) {
        first[i] = Math.max(0, Math.floor(((i - 0.5) * cubes) / m));
        last[i] = Math.min(cubes - 1, Math.floor(((i + 1.5) * cubes) / m));
    }
    for (let k = 0, at = 0; k < m; k += 1)
        for (let j = 0; j < m; j += 1)
            for (let i = 0; i < m; i += 1, at += 1) {
                if (torn[at] < exports.LEAST_TORN)
                    continue;
                for (let c = first[k]; c <= last[k]; c += 1)
                    for (let b = first[j]; b <= last[j]; b += 1)
                        for (let a = first[i]; a <= last[i]; a += 1)
                            bare[(c * cubes + b) * cubes + a] = 0;
            }
    strides(bare, cubes);
}
/** Carries each sun's light through what is left at `age`. `on(k)`: whether lamp k burns; `guests`: those that shine on it for a while beside its own. */
function* lightVolume(v, age, on = () => true, guests = []) {
    const { n, m, cells, lit, dust, hard, ways, strong, falls } = v;
    const own_ = v.lamps.length;
    const lamps = guests.length === 0 ? v.lamps : [...v.lamps, ...guests];
    v.guests = guests;
    v.lightings = (v.lightings ?? 0) + 1;
    // (The dust left, made once: read along every line.)
    if (left.length !== n ** 3)
        left = new Float32Array(n ** 3);
    for (let at = 0; at < left.length; at += 1) {
        const gas = cells[at * 2] * exports.GAS_BY;
        left[at] = gas < exports.LEAST_GAS ? gas : gas * (0, exports.coldOf)(cells[at * 2 + 1] * exports.FRONT_BY, age);
    }
    // (Told apart only where both shine.)
    const lent = v.kind === 'dark' && guests.length > 0 && v.lamps.some((_, l) => on(l)) ? new Float32Array(m ** 3) : null;
    lit.fill(0);
    for (let at = 0; at < hard.length; at += 1)
        hard[at] = at % 3 === 2 ? 0 : -1;
    ways.fill(0);
    falls.fill(0);
    yield;
    yield* tearing(v, age);
    yield;
    for (let l = 0; l < lamps.length; l += 1) {
        if (l < own_ && !on(l))
            continue;
        const kelvin = (0, variety_1.kelvinOf)(lamps[l].heat);
        const { power } = lamps[l];
        const own = strong.indexOf(l) * m ** 3;
        const give = exports.HARD.gives * power * (0, matter_1.strips)(kelvin + 700);
        // (A guest's light strips gas too, for a bare heart is the hottest thing there is: what is torn already glows by it. The skin of a cold wall doesn't: `falls` is counted by the block's own strong suns alone.)
        // (A guest's hard light comes up out of nothing: while it has less to give than keeps gas stripped, it counts from what an unlit place has, -1. From 0 at once, the line where stripped gas ends beside it would jump.)
        const [low, lowPale] = l < own_ ? [0, 0] : [1 - Math.min(1, give / exports.HARD.last), 1 - Math.min(1, (give * (0, exports.harder)(kelvin)) / exports.HARD.last)];
        yield* shineFrom(lamps[l], v, left, give, give * (0, exports.harder)(kelvin), (at, sum, red, pale, r2, x, y, z) => {
            const arrives = (power / (r2 + 0.06)) * Math.exp(-sum * dust);
            const by = 1 / Math.sqrt(r2 + 1e-6);
            ways[at * 3] += arrives * x * by;
            ways[at * 3 + 1] += arrives * y * by;
            ways[at * 3 + 2] += arrives * z * by;
            // (Kept past nothing and past enough, and only cut off where it is read: so where the light gives out is a clean line between the samples.)
            hard[at * 3] = Math.max(hard[at * 3], Math.min(2, red / exports.HARD.last) - low);
            hard[at * 3 + 1] = Math.max(hard[at * 3 + 1], Math.min(2, pale / exports.HARD.last) - lowPale);
            if (red > 0) {
                const much = red / (r2 + 0.01);
                hard[at * 3 + 2] += much;
                if (own >= 0)
                    falls[own + at] = much;
            }
            lit[at * 2] += arrives;
            if (lent !== null && l >= own_)
                lent[at] += arrives;
            // (Dust takes the blue out of what comes through it: the deeper in, the redder the light.)
            lit[at * 2 + 1] += arrives * kelvin * Math.max(0.2, Math.exp(-REDDENS * sum * dust));
        });
    }
    if (lent !== null)
        for (let at = 0; at < lent.length; at += 1)
            lent[at] = lit[at * 2] > 0 ? lent[at] / lit[at * 2] : 0;
    v.lent = lent;
    v.age = age;
}
/**
 * HARD LIGHT IS SPENT ONCE. `gives`: how much a hot sun of full power sends out along each line; `spends`: how much of it torn gas uses to stay stripped, as the square of how thick it is
 * (each bit used is a bit of glow: `march.ts`); `pale`: how much sooner the harder part, that strips oxygen, is used up; `stops`: how quickly cold gas stops it; `last`: with less left than this it
 * no longer keeps all the gas stripped.
 */
exports.HARD = { gives: 1, spends: 15, pale: 0.45, stops: 60, last: 0.12 };
/** The most suns whose light on walls is kept each by itself (a great cloud has two or three so hot). */
const EATERS = 5;
/** How much of a sun's hard light is of the harder kind: next to none in a warm young one, a third in the hottest there are. (Real ones: from about 35,000 kelvin; OMEGA's range is squeezed, `matter.ts`.) */
const harder = (kelvin) => {
    const t = Math.max(0, Math.min(1, (kelvin - 10800) / 2700));
    return 0.34 * t * t * (3 - 2 * t);
};
exports.harder = harder;
let shines = new Float32Array(0);
/** As `outFrom`, for a sun that burns now: along each line the dust gone by, and what is left of its hard light and of the harder part. `each` is told also which way it came (from the sun to the place). */
function* shineFrom(from, v, cold, gives, givesPale, each) {
    const { n, m, torn } = v;
    const wide = Math.max(24, Math.round(n * 0.5)) + 1;
    const step = 3.2 / n;
    const deep = Math.ceil((Math.hypot(from.x, from.y, from.z) + 1) / step) + 1;
    if (shines.length < 18 * wide * wide * deep)
        shines = new Float32Array(18 * wide * wide * deep);
    const rays = shines;
    for (let face = 0, at = 0; face < 6; face += 1) {
        const axis = face >> 1;
        const way = (face & 1) === 0 ? 1 : -1;
        for (let q = 0; q < wide; q += 1) {
            const b = (q / (wide - 1)) * 2 - 1;
            for (let p = 0; p < wide; p += 1) {
                const a = (p / (wide - 1)) * 2 - 1;
                const long = 1 / Math.sqrt(1 + a * a + b * b);
                const dx = (axis === 0 ? way : a) * long;
                const dy = (axis === 1 ? way : axis === 0 ? a : b) * long;
                const dz = (axis === 2 ? way : b) * long;
                let [sum, red, pale] = [0, gives, givesPale];
                rays[at] = 0;
                rays[at + 1] = red;
                rays[at + 2] = pale;
                at += 3;
                for (let k = 1; k < deep; k += 1, at += 3) {
                    const r = (k - 0.5) * step;
                    const [x, y, z] = [from.x + dx * r, from.y + dy * r, from.z + dz * r];
                    const gas = sample(cold, n, x, y, z);
                    sum += gas * step;
                    if (red > -exports.HARD.last) {
                        const t = sample(torn, m, x, y, z);
                        const used = exports.HARD.spends * t * t * r * r * step;
                        const past = Math.exp(-exports.HARD.stops * gas * step);
                        red = red * past - used;
                        pale = pale * past - used * exports.HARD.pale;
                        red = Math.max(-exports.HARD.last, red);
                        pale = Math.max(-exports.HARD.last, pale);
                    }
                    rays[at] = sum;
                    rays[at + 1] = red;
                    rays[at + 2] = pale;
                }
            }
            if ((q & 1) === 1)
                yield;
        }
    }
    const half = (wide - 1) / 2;
    const down = wide * deep * 3;
    const next = deep * 3;
    const got = [0, 0, 0];
    for (let k = 0, at = 0; k < m; k += 1) {
        const dz = placeOf(k, m) - from.z;
        const az = Math.abs(dz);
        for (let j = 0; j < m; j += 1) {
            const dy = placeOf(j, m) - from.y;
            const ay = Math.abs(dy);
            for (let i = 0; i < m; i += 1, at += 1) {
                const dx = placeOf(i, m) - from.x;
                const ax = Math.abs(dx);
                let [face, a, b, most] = [0, 0, 0, ax];
                if (ax >= ay && ax >= az)
                    [face, a, b] = [dx >= 0 ? 0 : 1, dy, dz];
                else if (ay >= az)
                    [face, a, b, most] = [dy >= 0 ? 2 : 3, dx, dz, ay];
                else
                    [face, a, b, most] = [dz >= 0 ? 4 : 5, dx, dy, az];
                const r2 = dx * dx + dy * dy + dz * dz;
                if (most < 1e-9) {
                    each(at, 0, gives, givesPale, r2, dx, dy, dz);
                    continue;
                }
                const gp = Math.min(wide - 1.001, (a / most + 1) * half);
                const gq = Math.min(wide - 1.001, (b / most + 1) * half);
                const gr = Math.min(deep - 1.001, Math.sqrt(r2) / step);
                const [ip, iq, ir] = [gp | 0, gq | 0, gr | 0];
                const [fp, fq, fr] = [gp - ip, gq - iq, gr - ir];
                const o = (((face * wide + iq) * wide + ip) * deep + ir) * 3;
                for (let c = 0; c < 3; c += 1) {
                    const e = o + c;
                    const near = (rays[e] * (1 - fp) + rays[e + next] * fp) * (1 - fq) + (rays[e + down] * (1 - fp) + rays[e + down + next] * fp) * fq;
                    const far = (rays[e + 3] * (1 - fp) + rays[e + next + 3] * fp) * (1 - fq) + (rays[e + down + 3] * (1 - fp) + rays[e + down + next + 3] * fp) * fq;
                    got[c] = near + (far - near) * fr;
                }
                each(at, got[0], got[1], got[2], r2, dx, dy, dz);
            }
        }
        if ((k & 1) === 1)
            yield;
    }
}
/** How much of its heat (as it looks) starlight loses to so much dust. */
const REDDENS = 0.8;
let left = new Float32Array(0);
/** All its gas, or when the front reaches each place, as plain numbers (the checks: `march.ts` reads the two together). */
const plainly = (v, front) => Float32Array.from({ length: v.n ** 3 }, (_, at) => v.cells[at * 2 + Number(front)] * (front ? exports.FRONT_BY : exports.GAS_BY));
exports.plainly = plainly;
/** All of a maker's work at once (the checks and the pictures; the site spreads it). */
function finish(work) {
    for (;;) {
        const step = work.next();
        if (step.done === true)
            return step.value;
    }
}
