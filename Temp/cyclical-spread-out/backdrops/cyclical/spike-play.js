"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.fellBetween = exports.lumpAlive = exports.spikeU = exports.SPIKE_PIECE = exports.SPIKE_MOON_M = exports.SPIKE_THROWN = exports.SPIKE_RING_AT = exports.SPIKE_CLEAR = exports.SPIKE_WIDE = exports.SPIKE_SPREAD_U = exports.SPIKE_SPREAD = exports.SPIKE_END_U = void 0;
exports.spikeShed = spikeShed;
exports.spikePieceR = spikePieceR;
exports.spikeRailA = spikeRailA;
exports.spikeRails = spikeRails;
exports.partnerOf = partnerOf;
exports.lumpNow = lumpNow;
exports.newSpikeLive = newSpikeLive;
exports.spikeWrite = spikeWrite;
exports.spikeWords = spikeWords;
const debris_1 = require("./debris");
const fated_1 = require("./fated");
const nbody_1 = require("./nbody");
/**
 * V4c THE SPIKE, played (OMEGA-STRUCTURE SCALE-STRETCH.md section 22.4; CROWD ONE's card). Luke, 2026-12-12: "these things may
 * also happen only briefly in the simulation as things continue to occur, but i want these things to happen". A SPIKE that
 * V4a dealt (`fated.ts`: its moment, its struck moon, its lumps, how many last, whether a ring is left) is played here:
 *
 * - The struck moon breaks as `debris.ts`'s `shed` breaks a body in a fast crash, to the bit: the moon (lighter than the
 *   comet, so it is the one that shatters) into DEBRIS_COUNT equal lumps, the first ones bound. The spike's first `lumps` of
 *   them are put each on its own small rail round the world (the faster thrown, the wider), in the old moon's plane, from
 *   where it was struck, spreading along its rail as the spike goes on.
 * - Each lump ends at its own seeded moment (`spikeLumps`), shown over SPIKE_END_U of the span: it FALLS onto the world (its
 *   rail closing to the surface; the live play gives it a spark), is THROWN clear (its rail opening out), SINKS inside 1.6
 *   radii and joins a ring (the spike's ring, 1 in 4), or MERGES (closing on the rail of a lump that outlasts it). The ones
 *   that STAY are moons for the rest of the cycle.
 * - The world's moons at any moment are the moons as made, less the struck one, plus the live lumps: exactly `spikeMoons`
 *   from the list, so the words and the moon count read off the world agree with it.
 *
 * PURE: no clock (the caller gives the share and the galaxy's time), no random number. What is per reader is only where on
 * their rails the lumps are (a galaxy's own TIME turns every moon), from the moment this reader first saw the strike.
 */
/** The share of a spike's span over which a lump's end is shown (its rail closing, opening or meeting another). */
exports.SPIKE_END_U = 0.06;
/** The swarm's spread along the old moon's rail at the strike (radians either side), and how many times wider by its end. */
exports.SPIKE_SPREAD = 0.45;
exports.SPIKE_SPREAD_U = 5;
/** The lumps' rails, from to, in the old moon's; never inside SPIKE_CLEAR radii of the world (the ring one sinks to 1.6). */
exports.SPIKE_WIDE = [0.8, 1.3];
exports.SPIKE_CLEAR = 1.9;
exports.SPIKE_RING_AT = 1.6;
/** A thrown lump's rail opens to this many times its own before it is gone. */
exports.SPIKE_THROWN = 3;
/** The struck moon as a body: lighter than the comet that strikes it (so the moon is the one `shed` breaks), heavier than CROWD's WRECK_FROM. */
exports.SPIKE_MOON_M = 0.025;
/** A lump is drawn at most this share of the struck moon's radius (coordinator-1211, 2026-12-13: wreckage reads as pieces of one moon, not whole moons). */
exports.SPIKE_PIECE = 0.5;
/** How far through its span share `s` is (0 at the strike, 1 at the end; negative before), in a cycle of `minutes`. */
const spikeU = (e, s, minutes) => (s - e.at) / Math.max(1e-12, (e.minutes ?? 0) / Math.max(1, minutes));
exports.spikeU = spikeU;
/**
 * The crash that breaks the moon: the moon at rest at `at`, the comet meeting it from the event's side at `speed` (moving
 * with `v`). The same moon and comet give the same lumps, wherever and whenever (their masses and sizes do not depend on the
 * place).
 */
function spikeShed(e, moon, comet, at = { x: 0, y: 0, z: 0 }) {
    const [fx, fy, fz] = e.from;
    const gap = moon.radius + comet.r;
    return (0, debris_1.shed)({
        a: { kind: nbody_1.PLANET, m: exports.SPIKE_MOON_M, r: moon.radius, x: at.x, y: at.y, z: at.z, vx: 0, vy: 0, vz: 0 },
        b: { kind: nbody_1.PLANET, m: comet.m, r: comet.r, x: at.x + fx * gap, y: at.y + fy * gap, z: at.z + fz * gap, vx: -fx * comet.speed, vy: -fy * comet.speed, vz: -fz * comet.speed },
    }, { count: debris_1.DEBRIS_COUNT });
}
/**
 * How wide lump `i` of `most + 1` goes round: today's spacing, 0.8 to 1.3 of the old moon's rail and never inside 1.9 of the
 * world's radii (drawn pushed out as every moon is, by sim.ts's `moonsOut`). The one place the rails' widths come from: G3's
 * moons' places (SCALE-STRETCH card 9) replace this when they land (coordinator-1211, 2026-12-13: "build on today's moonsOut
 * spacing behind one function").
 */
/** Lump `i`'s size: shed's fragment, never more than SPIKE_PIECE of the struck moon's, each piece a little smaller or larger (0.7 to 1 of that). */
function spikePieceR(moon, fragment, i) {
    const most = moon.radius * exports.SPIKE_PIECE * (0.85 + 0.15 * Math.sin(3.7 * i + 1.1));
    return Math.min(fragment ?? most, most);
}
function spikeRailA(planet, moon, i, most) {
    return Math.max(planet.radius * exports.SPIKE_CLEAR, moon.a * (exports.SPIKE_WIDE[0] + ((exports.SPIKE_WIDE[1] - exports.SPIKE_WIDE[0]) * i) / Math.max(1, most)));
}
/** A spike's lumps on their rails, round `planet`, from its struck `moon`. */
function spikeRails(e, planet, moon, comet) {
    const lumps = (0, fated_1.spikeLumps)(e);
    const frags = spikeShed(e, moon, comet).fragments;
    const most = Math.max(1, lumps.length - 1);
    return lumps.map((lump, i) => {
        const f = frags[Math.min(i, frags.length - 1)];
        return { a: spikeRailA(planet, moon, i, most), n: moon.n, theta: exports.SPIKE_SPREAD * Math.sin(2.4 * i + 0.7), radius: spikePieceR(moon, f?.r, i), m: f?.m ?? 0, tone: moon.tone, lump };
    });
}
/** Whether lump `i` is still there `u` of the way through (as `spikeMoons` counts it: gone from its end on, unless it stays). */
const lumpAlive = (rail, u) => u >= 0 && (rail.lump.how === 'stays' || rail.lump.end > u);
exports.lumpAlive = lumpAlive;
/** The lump a merging one closes on: the nearest rail of one that outlasts it (none: it falls in). */
function partnerOf(rails, i) {
    const me = rails[i];
    let best = -1;
    rails.forEach((r, j) => {
        if (j === i || (r.lump.how !== 'stays' && r.lump.end <= me.lump.end))
            return;
        if (best < 0 || Math.abs(r.a - me.a) < Math.abs(rails[best].a - me.a))
            best = j;
    });
    return best;
}
const ease = (x) => x * x;
const mix = (a, b, w) => a + (b - a) * w;
/** Lump `i`'s rail width and phase now: `u` through the span, `since` the galaxy's seconds since this reader's strike, `base` the old moon's phase then. Null: gone. */
function lumpNow(rails, i, u, since, base, worldRadius) {
    const rail = rails[i];
    if (!(0, exports.lumpAlive)(rail, u))
        return null;
    const spread = 1 + exports.SPIKE_SPREAD_U * Math.min(1, u);
    const phaseOf = (r) => base + r.theta * spread + r.n * since;
    let a = rail.a;
    let phase = phaseOf(rail);
    const from = rail.lump.end - exports.SPIKE_END_U;
    if (rail.lump.how !== 'stays' && u > from) {
        const w = ease(Math.min(1, (u - from) / exports.SPIKE_END_U));
        const how = rail.lump.how === 'merges' && partnerOf(rails, i) < 0 ? 'falls' : rail.lump.how;
        if (how === 'falls')
            a = mix(rail.a, worldRadius, w);
        else if (how === 'thrown')
            a = rail.a * mix(1, exports.SPIKE_THROWN, w);
        else if (how === 'ring')
            a = mix(rail.a, worldRadius * exports.SPIKE_RING_AT, w);
        else {
            // (Where its partner is now, in its own end too if it is ending: it outlasts this one, so this always comes to an end.)
            const p = lumpNow(rails, partnerOf(rails, i), u, since, base, worldRadius) ?? { a: rail.a, phase };
            a = mix(rail.a, p.a, w);
            phase = mix(phase, p.phase, w);
        }
    }
    return { a, phase };
}
/** A spike's play as this reader first meets it (at galaxy time `t`). */
function newSpikeLive(e, planet, moon, comet, t) {
    const rails = spikeRails(e, planet, moon, comet);
    const { px, py, pz, qx, qy, qz } = moon;
    return { rails, t0: t, base: moon.m0 + moon.n * t, moons: rails.map((r) => ({ a: r.a, e: 0, px, py, pz, qx, qy, qz, m0: 0, n: r.n, radius: r.radius, tone: r.tone })), u: Number.NaN };
}
/**
 * The world as the spike has it `u` of the way through, at galaxy time `t`: its moons (as made, less `struck`, plus the live
 * lumps on their rails) and its ring (from the ring lump's end, where one is left). Call after the rails as made are put back.
 */
function spikeWrite(planet, struck, e, sp, u, t) {
    if (u < 0)
        return;
    const moons = planet.moons.filter((m) => m !== struck);
    sp.rails.forEach((rail, i) => {
        const now = lumpNow(sp.rails, i, u, t - sp.t0, sp.base, planet.radius);
        if (now === null)
            return;
        const moon = sp.moons[i];
        moon.a = now.a;
        moon.railMade = rail.a;
        moon.m0 = now.phase - rail.n * t;
        moons.push(moon);
    });
    planet.moons = moons;
    if (e.ringLeft === true && sp.rails.some((r) => r.lump.how === 'ring' && u >= r.lump.end))
        planet.ring = true;
}
/** The lumps that fell onto the world between `from` and `u` (each gives a spark where it met the ground). */
const fellBetween = (sp, from, u) => sp.rails.flatMap((r, i) => (r.lump.how === 'falls' || (r.lump.how === 'merges' && partnerOf(sp.rails, i) < 0) ? (r.lump.end > from && r.lump.end <= u ? [i] : []) : []));
exports.fellBetween = fellBetween;
/** The words for a world mid-spike (`10 MOONS · 7 OF THEM WRECKAGE · 4 MIN LEFT`): how many of its moons are lumps, and the real minutes left. */
function spikeWords(sp, e, u) {
    if (u < 0 || u >= 1)
        return '';
    const lumps = sp.rails.filter((r) => (0, exports.lumpAlive)(r, u)).length;
    const left = Math.max(1, Math.ceil((1 - u) * (e.minutes ?? 0)));
    return `${lumps} OF THEM WRECKAGE · ${left} MIN LEFT`;
}
