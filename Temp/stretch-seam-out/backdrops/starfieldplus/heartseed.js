"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.densityAt = densityAt;
exports.seedHeart = seedHeart;
/**
 * LIVING SKY part 8, THE HEART'S VEILS START ALREADY STREAMING. `newHeartGas` starts empty: on entering a heart the veils are taken
 * one a frame and each is set down where its wisp lies, so the stream builds up in front of the eye. `seedHeart` gives the state
 * `stepHeartGas` (heartgas.ts) would have reached after the stream had run a while: the places dealt along their orbits in the
 * proportions a long run keeps, every slot already holding a lit wisp at full light. Nothing pops in, and (the places being spread
 * the way a long run spreads them) the streamers go down into the disc at the steady rate, a few a second, never a crowd at once.
 *
 * Pure: no clock, no Math.random, no engine, no draw. Returns the very shape `stepHeartGas` takes (`HeartGas`, unchanged); the
 * inputs are only read (frozen ones are fine). Seeded by `seed` alone: the same seed gives the same state, another gives another.
 *
 * THE LAW IT FOLLOWS. A streamer is dealt at the reach (the top tenth of it) and falls at `d rho / dt = -inward x spin(rho) x rho`,
 * and the turn `spin` goes as `rho ^ -1.5`, so its speed in goes as `rho ^ -0.5`. The time spent at a distance is one over the
 * speed, so the share of streamers found there is `sqrt(rho)` x (the chance one was dealt at or beyond it): rising to the reach,
 * thinning over the top tenth where deals land. That is the density the places are drawn from (`densityAt`), by inverse of its own
 * running sum, with one stratum a slot (so 24 slots cover the orbit evenly and never bunch). The angle round the heart is stratified
 * the same way (every sector of the circle holds its fair share) and the height is the deal's own (a tenth either side, evenly).
 *
 * Call site (the lane that owns the heart): where `newHeartGas(list.length)` is made on entering a heart, make
 * `seedHeart(seed, { heart, gulf, normal, way, share, list })` instead (the same input `stepHeartGas` takes, less `dt`), and step it as before.
 */
const heartgas_1 = require("./heartgas");
/** How finely the density is summed (the places are read off this table). */
const BINS = 256;
/** Share of streamers found at `rho` in the steady stream: `sqrt(rho)` over (the chance a deal lies at or beyond it). */
function densityAt(rho, reach) {
    const top = reach * (1 - heartgas_1.HEARTGAS.spread);
    const beyond = rho <= top ? 1 : rho >= reach ? 0 : (reach - rho) / (reach - top);
    return Math.sqrt(Math.max(0, rho)) * beyond;
}
/** A whole number from a seed (a whole or fractional one, any size). */
function seedWord(seed) {
    const s = Number.isFinite(seed) ? seed : 0;
    const whole = Math.floor(s);
    return ((whole | 0) ^ Math.imul(Math.floor((s - whole) * 4294967296) | 0, 0x9e3779b1) ^ Math.imul(Math.floor(whole / 4294967296) | 0, 0x85ebca6b)) | 0;
}
/** `0..n-1` in an order of the seed's own (Fisher-Yates over `hash01`). */
function shuffled(n, word, salt) {
    const out = Array.from({ length: n }, (_, i) => i);
    for (let i = n - 1; i > 0; i -= 1) {
        const j = Math.min(i, Math.floor((0, heartgas_1.hash01)(word ^ (salt * 0x1f3d5b79), i + 1) * (i + 1)));
        [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
}
/** The distance whose running share of the steady density is `u` (0 to 1), between the edge and the reach. */
function rhoAtShare(u, edge, reach, table) {
    // table[i] = running sum up to the top of bin i, table[BINS - 1] = the whole.
    const goal = u * table[BINS - 1];
    let lo = 0;
    let hi = BINS - 1;
    while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (table[mid] < goal)
            lo = mid + 1;
        else
            hi = mid;
    }
    const before = lo === 0 ? 0 : table[lo - 1];
    const span = table[lo] - before;
    const k = span > 0 ? (goal - before) / span : 0;
    const w = (reach - edge) / BINS;
    return edge + (lo + k) * w;
}
/**
 * The heart's veils as a long stream has left them. See the file's head. A slot takes the nearest lit wisp within the reach (as
 * `stepHeartGas` takes them), as many as `most` x `share` and as there are such wisps; the rest are free, as they would be.
 */
function seedHeart(seed, params) {
    const { heart, gulf, list } = params;
    const g = (0, heartgas_1.newHeartGas)(list.length);
    const reach = heartgas_1.HEARTGAS.reach * gulf;
    const edge = (0, heartgas_1.edgeOf)(heart.r, gulf);
    const { most } = heartgas_1.HEARTGAS;
    const share = Number.isFinite(params.share) ? Math.max(0, Math.min(1, params.share)) : 0;
    const room = Math.max(0, Math.min(most, Math.floor(most * share + 1e-9)));
    if (!(reach > edge) || room === 0)
        return (0, heartgas_1.stepHeartGas)(g, { ...params, dt: 0 });
    // The wisps to hold: lit, within the reach, nearest first (the same order a frame's takes would go in).
    const near = [];
    for (let i = 0; i < list.length; i += 1) {
        const w = list[i];
        if (!(w.light > 0))
            continue;
        const d = Math.hypot(w.x - heart.x, w.y - heart.y, w.z - heart.z);
        if (d < reach)
            near.push({ i, d });
    }
    near.sort((a, b) => a.d - b.d || a.i - b.i);
    const n = Math.min(room, near.length);
    const table = new Float64Array(BINS);
    let sum = 0;
    for (let b = 0; b < BINS; b += 1) {
        sum += densityAt(edge + ((b + 0.5) / BINS) * (reach - edge), reach);
        table[b] = sum;
    }
    const word = seedWord(seed);
    const orbit = shuffled(n, word, 1);
    const sector = shuffled(n, word, 2);
    const cycle0 = 1 + Math.floor((0, heartgas_1.hash01)(word, 11) * 1000);
    for (let k = 0; k < n; k += 1) {
        const w = list[near[k].i];
        g.id[k] = near[k].i;
        g.size[k] = w.size;
        g.ink[k] = w.ink;
        g.cycle[k] = cycle0 + k;
        // One stratum of the orbit and one of the circle a slot, with a jitter inside each, in an order of the seed's own.
        const u = (orbit[k] + (0, heartgas_1.hash01)(word ^ 0x51ed, k * 3 + 1)) / n;
        const v = (sector[k] + (0, heartgas_1.hash01)(word ^ 0x2545, k * 3 + 2)) / n;
        // Kept off the very edge (a streamer on it would go down in the first frame) and the reach.
        g.rho[k] = Math.max(edge * (1 + 1e-4), Math.min(reach, rhoAtShare(u, edge, reach, table)));
        g.phi[k] = v * Math.PI * 2;
        g.rise[k] = ((0, heartgas_1.hash01)(word ^ 0x7f4a, k * 3 + 3) * 2 - 1) * heartgas_1.HEARTGAS.height;
        g.light[k] = w.light;
    }
    // A zero-time frame lays the places out (position, way, run, heat) and marks `stillOff`, moving nothing and taking nothing more.
    return (0, heartgas_1.stepHeartGas)(g, { ...params, dt: 0 });
}
