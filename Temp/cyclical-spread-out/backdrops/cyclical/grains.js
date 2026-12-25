"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.NO_SUN = exports.LIT_REACH = exports.THIN = exports.LANE = exports.FAR_COUNT = exports.UNDER = exports.SURROUND = exports.HEART_CLEAR = exports.GRAIN_SHARE = exports.GRAIN_LIGHT = exports.GRAIN_COUNT = void 0;
exports.heapsOf = heapsOf;
exports.waveOut = waveOut;
exports.waveShows = waveShows;
exports.insideArm = insideArm;
exports.makeGrains = makeGrains;
exports.grainSteps = grainSteps;
exports.lightGrains = lightGrains;
exports.lightSteps = lightSteps;
const slices_1 = require("../shared/slices");
const universe_1 = require("../starfieldplus/universe");
const grand_1 = require("../starfieldplus/grand");
const hole_far_1 = require("../starfieldplus/hole-far");
const portrait_1 = require("../starfieldplus/portrait");
const layout_1 = require("./layout");
const places_1 = require("./places");
/**
 * OMEGA-STRUCTURE GALAXY-VIEW V1 GRAINS, made the galaxy's whole body by OMEGA GRAND part 2 (`GRAND.md`): a galaxy's systems are
 * its 96 to 320 suns you can visit, and no brightness makes those draw arms. The grains are its other suns: tens of thousands of
 * faint single cells, seeded, never visitable, in the galaxy's own units (the same frame as `layout.ts`'s systems: the heart at
 * the origin), drawn from outside and from within (`starfieldplus/body.ts`). PORTABLE: pure, seeded, no clock, no browser, no
 * `Math.random`.
 *
 * They are not strewn evenly: nearly half of an arm's are in clusters of one heat each, a spiral's bulge and a giant's swarm
 * crowd toward the heart, a dark lane runs inside each arm, and a spiral has dust (points that hide what is behind them).
 *
 * Any first part of the list is an even sample of the whole (the far view thins to the first few as the oval shrinks): the
 * grain's kind of place (bulge, arm, between) and its light are dealt by a low-discrepancy sequence, not at random, so a tenth
 * of the grains holds the whole's shares to a point or two.
 */
/** How many grains a kind has (HOME is a spiral's). */
exports.GRAIN_COUNT = { dwarf: 8000, spiral: 28000, giant: 40000 };
/** How much of its ink a grain shows, and the share of the grains that show each. */
exports.GRAIN_LIGHT = [0.22, 0.36, 0.55, 0.85];
exports.GRAIN_SHARE = [0.7, 0.22, 0.07, 0.01];
/**
 * Nothing nearer the heart than this many of its radii, out along the disc (just inside the edge of the hot matter round it,
 * `starfieldplus/grand.ts`); over and under it, this much nearer. From there out it is the thickest crowd in the galaxy: a hole
 * shows by all that is round it (Luke, 2026-12-11: a black hole "shouldnt be visible on its own glowing in a void, its supposed
 * to be visible as a result of bending everything around it").
 */
exports.HEART_CLEAR = 11;
const HEART_FLAT = 1.5;
/** Of a spiral's bulge, and of all a giant's grains: how many crowd round the heart; and out to how many times the edge of its clear. */
const CROWD_BULGE = 0.55;
const CROWD_GIANT = 0.16;
const CROWD_OUT = 4.5;
/**
 * Out to so many of the heart's radii there are stars of the hole's own, wheeling close round it (STARFIELD's: 22 of the hole's
 * own radii): under those only this share of the grains is kept, and it is past them that the crowd is thickest, out to
 * `CROWD_PAST` times as far. (Those seen from outside lie as they always did.)
 */
exports.SURROUND = 47;
exports.UNDER = 0.3;
const CROWD_PAST = 1;
/**
 * THE HOLE IS FAR: of the stars crowded round the heart (but for those seen from outside) this share lies right up to the hole, thicker and thicker: of the
 * `SURROUND` radii's and as far again, those within a share `s` of the way are `s ** (1 / CUSP)` of them all, so each roll nearer leaves about one in twelve of those
 * ahead behind. (A true middle's thin faster than that toward the hole, by about a quarter a roll: drawn so, few would be left after ten rolls.) They are moved there once
 * the galaxy is dealt, by dice of their own: every other grain is where it always was.
 */
const CUSP = 2.5;
const CUSP_SHARE = 0.6;
/**
 * From far outside the galaxy shows so many of them, no clusters and no crowd: crisp single stars, even along the arms, dark
 * between (Luke, 2026-12-11, of the galaxy as it was first drawn: "i do also like the left galaxy a lot").
 */
exports.FAR_COUNT = { dwarf: 3000, spiral: 10400, giant: 12000 };
/** Of those, a spiral's bulge, its arms, and between them; and of the crowd round the heart, a few. */
const FAR_BULGE = 0.25;
const FAR_ARMS = 0.84;
const FAR_BETWEEN = 0.13;
const FAR_CROWD = 0.1;
/** The dark lane inside a spiral's arm: no grain this far (radians) inside its line, from this share of the radius out. */
exports.LANE = { from: 0.05, to: 0.11, out: 0.25 };
/** The grains thin out to nothing over this last part of the way out; a dwarf's edge comes and goes by `RAGGED` of its size as you go round it. */
exports.THIN = 0.3;
const RAGGED = 0.45;
/** Dwarf `seed`'s. `random`: its grains' own luck, at its beginning (the map asks this too: `giants.ts`). */
function heapsOf(seed, random = (0, universe_1.seeded)((seed ^ 0x6b43a9b5) >>> 0)) {
    // (They are `layout.ts`'s own: its first draws, from the layout's seed.)
    const lay = (0, universe_1.seeded)((seed ^ 0x51ed270b) >>> 0);
    const one = lay() < 0.4;
    const turn = one ? 0 : lay() * Math.PI * 2;
    const clumps = one ? [[0, 0]] : [
        [Math.cos(turn) * 340, Math.sin(turn) * 340],
        [-Math.cos(turn) * 340, -Math.sin(turn) * 340],
    ];
    const waves = clumps.map(() => [2, 3, 5].map((times) => ({ times, at: random() * Math.PI * 2 })));
    return { clumps, wide: one ? 880 : 640, edge: (heap, way) => 1 + (RAGGED * waves[heap].reduce((t, { times, at }) => t + Math.sin(way * times + at), 0)) / 3 };
}
const PHI = 0.6180339887498949;
const PLASTIC = 0.7548776662466927;
const frac = (v) => v - Math.floor(v);
/** Of a spiral's grains: the bulge's share, then the arms' (the rest lie between them); of the arms', a dwarf's and a giant's, how many are in clusters, of how many. */
const BULGE = 0.26;
const ARMS = 0.79;
const CLUSTERED = { spiral: 0.45, dwarf: 0.55, giant: 0.14 };
const CLUSTERS = { spiral: 110, dwarf: 26, giant: 60 };
/** Of a giant's: how many are in what it made of the galaxies it took in, in shells round it and in two streams. */
const SHELLS = 7;
const SHELLED = 0.3;
const STREAMED = 0.09;
/** How many clouds of dust lie along a spiral's lanes, and how many in its inner disc, and of how many points each. */
const LANE_CLOUDS = 110;
const DISC_CLOUDS = 46;
const CLOUD_POINTS = 14;
/** The wave: how far out it has come (0 to 1) when the wheel is `p` of the way out: 0 below 0.2, 1 from 0.55. */
function waveOut(p) {
    return Math.max(0, Math.min(1, (p - 0.2) / 0.35));
}
/** How much of a grain is shown (0 to 1) when the wave is at `out`: it shows once `out` passes 0.85 x its rank, fading in over 0.15. */
function waveShows(out, rank) {
    return Math.max(0, Math.min(1, (out - 0.85 * rank) / 0.15));
}
/** How far inside (more than 0) or outside the nearest arm's line a place of a spiral's disc is, in radians. `g`: how much the shape grew. */
function insideArm(a, x, z, g) {
    const turn = Math.atan2(z, x);
    const r = Math.hypot(x, z);
    let nearest = Infinity;
    for (let k = 0; k < a.arms; k += 1) {
        // (Each arm winds in its own way.)
        const off = (turn - (0, layout_1.armAngle)(a, k, r, g)) / (Math.PI * 2);
        const inside = (off - Math.round(off)) * Math.PI * 2;
        if (Math.abs(inside) < Math.abs(nearest))
            nearest = inside;
    }
    return nearest;
}
/**
 * Galaxy `seed`'s grains. `radius`: the shape's radius as built (`layout.ts`'s `radius`, grown a little where the count did not
 * fit); `heartR` the heart's radius (0: none, a dwarf's).
 */
function makeGrains(kind, seed, radius, heartR, suns) {
    const steps = grainSteps(kind, seed, radius, heartR, suns);
    for (;;) {
        const step = steps.next();
        if (step.done === true)
            return step.value;
    }
}
/** How many grains are made at a time, where they are made over frames. */
const AT_A_TIME = 300;
/** The same, a small piece at a time (a galaxy is made ahead, over frames). */
function* grainSteps(kind, seed, radius, heartR, suns = (0, places_1.sunsOfRadius)(heartR)) {
    const n = exports.GRAIN_COUNT[kind];
    const random = (0, universe_1.seeded)((seed ^ 0x6b43a9b5) >>> 0);
    const normal = () => {
        const u = Math.max(1e-9, random());
        return Math.sqrt(-2 * Math.log(u)) * Math.cos(random() * Math.PI * 2);
    };
    const ball = () => {
        const z = random() * 2 - 1;
        const turn = random() * Math.PI * 2;
        const r = Math.sqrt(1 - z * z);
        return [r * Math.cos(turn), z, r * Math.sin(turn)];
    };
    /** Whether a grain this share of the way out (0 to 1) is kept: all of them, until the last `THIN` (an arm's a little longer, or it would look cut short). */
    const kept = (out, arm = false) => {
        const t = (1 - out) / exports.THIN;
        return t >= 1 || (t > 0 && random() < (arm ? t : t * Math.sqrt(t)));
    };
    const g = radius / layout_1.RADIUS[kind];
    const clear = exports.HEART_CLEAR * heartR;
    const full = exports.SURROUND * heartR;
    const arms = (0, layout_1.armsOf)(kind, seed);
    const tan = Math.tan((arms.pitch * Math.PI) / 180);
    // Where the arms start: at the ends of the bar, where there is one.
    const armsFrom = Math.max(500, arms.bar * layout_1.RADIUS.spiral);
    const barTurn = (0, layout_1.armAngle)(arms, 0, armsFrom * g, g);
    const heaps = kind !== 'dwarf' ? null : heapsOf(seed, random);
    const clumps = heaps?.clumps ?? [];
    // A dwarf's one dark gap: a slab, a little off the middle of its first (its bigger) heap, on a seeded slant.
    const gapTurn = random() * Math.PI;
    const gap = { x: Math.cos(gapTurn), y: 0.5 * (random() * 2 - 1), z: Math.sin(gapTurn), at: 60 + 60 * random(), wide: 34 * g };
    const inGap = (x, y, z) => {
        if (kind !== 'dwarf')
            return false;
        const [dx, dz] = [x - clumps[0][0] * g, z - clumps[0][1] * g];
        if (Math.hypot(dx, dz) > 520 * g)
            return false;
        return Math.abs(dx * gap.x + y * gap.y + dz * gap.z - gap.at * g + 26 * g * Math.sin((dx * gap.z - dz * gap.x) / (90 * g))) < gap.wide;
    };
    const inLane = (x, z) => {
        if (kind !== 'spiral' || x * x + z * z < (exports.LANE.out * radius) ** 2)
            return false;
        const inside = insideArm(arms, x, z, g);
        return inside > exports.LANE.from && inside < exports.LANE.to;
    };
    /** A place on a spiral's arms, `off` the line by so much of a radian (a bell curve's width), `high` over the disc. */
    const onArm = (t, off, high) => {
        const way = (armsFrom + (layout_1.RADIUS.spiral - armsFrom) * t) / layout_1.RADIUS.spiral;
        const r = layout_1.RADIUS.spiral * g * way;
        const turn = (0, layout_1.armAngle)(arms, Math.floor(random() * arms.arms), r, g) + normal() * off;
        return [r * Math.cos(turn), normal() * high * g, r * Math.sin(turn), way];
    };
    /** A place in the crowd round the heart, thickest nearest it (or, but for those seen from outside, half of them just past the stars of the hole's own). */
    const inCrowd = (fromFar) => {
        const [dx, dy, dz] = ball();
        const r = fromFar || random() < 0.45 ? clear * (0.68 + CROWD_OUT * random() ** 2.6) : full * (0.95 + CROWD_PAST * random() ** 2);
        return [dx * r, dy * r * 0.6, dz * r];
    };
    /** A place in one of a dwarf's heaps: where, or null (past its ragged edge). */
    const inHeap = (t, h) => {
        const lump = Math.floor(t * clumps.length) % clumps.length;
        const c = clumps[lump];
        const [dx, dy, dz] = ball();
        const way = Math.sqrt(h) * 1.3;
        const r = (heaps?.wide ?? 0) * g * way;
        return kept(way / (heaps?.edge(lump, Math.atan2(dz, dx)) ?? 1)) ? [c[0] * g + dx * r, dy * r * 0.7, c[1] * g + dz * r] : null;
    };
    // A giant's shells (each part of a ball, round a seeded way) and its streams (each part of a ring, tipped).
    const shells = kind !== 'giant' ? [] : Array.from({ length: SHELLS }, (_, k) => ({ r: layout_1.RADIUS.giant * g * (0.2 + (0.66 * (k + 0.2 + 0.6 * random())) / SHELLS), way: ball(), wide: 0.35 + 0.5 * random(), heat: 0.06 + 0.16 * random() }));
    const streams = kind !== 'giant' ? [] : [0, 1].map(() => {
        const [a, b] = [ball(), ball()];
        const dot = a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
        const side = [b[0] - dot * a[0], b[1] - dot * a[1], b[2] - dot * a[2]];
        const long = Math.hypot(side[0], side[1], side[2]) || 1;
        return { a, b: side.map((v) => v / long), from: random() * 6, r: layout_1.RADIUS.giant * g * (0.35 + 0.3 * random()) };
    });
    // The clusters: where a kind's stars are, only fewer and bigger. Most are small; a few hold a great many.
    const clusters = [];
    let total = 0;
    let tried = 0;
    while (clusters.length < CLUSTERS[kind]) {
        if ((tried += 1) % 100 === 0)
            yield;
        let at;
        let heat;
        if (kind === 'giant') {
            const [dx, dy, dz] = ball();
            const r = layout_1.RADIUS.giant * g * 0.8 * random() ** 0.7;
            [at, heat] = [[dx * r, dy * r * 0.6, dz * r], 0.12 + 0.3 * random()];
        }
        else if (kind === 'dwarf')
            [at, heat] = [inHeap(random(), random() * 0.6), 0.6 + 0.36 * random()];
        else {
            const [x, y, z, way] = onArm(random(), 0.07, 38);
            [at, heat] = [way < 0.95 ? [x, y, z] : null, 0.6 + 0.38 * random()];
        }
        if (at === null || Math.hypot(...at) < clear * 1.2)
            continue;
        const size = random() ** 3;
        const wide = (kind === 'giant' ? 14 + 30 * size : 16 + 46 * size) * g;
        total += 0.25 + 2.6 * size;
        clusters.push({ x: at[0], y: at[1], z: at[2], wide, heat, to: total });
    }
    for (const c of clusters)
        c.to /= total;
    const clusterOf = (t) => {
        let [lo, hi] = [0, clusters.length - 1];
        while (lo < hi) {
            const mid = (lo + hi) >> 1;
            if (clusters[mid].to > t)
                hi = mid;
            else
                lo = mid + 1;
        }
        return clusters[lo];
    };
    const out = {
        n,
        x: new Float32Array(n),
        y: new Float32Array(n),
        z: new Float32Array(n),
        heat: new Uint8Array(n),
        rank: new Uint8Array(n),
        light: new Uint8Array(n),
        far: new Uint8Array(n),
    };
    /** Whether one of these grains is seen from far outside: so many (`share` of `FAR_COUNT`) of the `of` of them there are. */
    const farOf = (i, share, of) => ((Math.imul(i + 11, 0xc2b2ae35) >>> 8) / 0x1000000 < (share * exports.FAR_COUNT[kind]) / Math.max(1, of * n) ? 1 : 0);
    const inFar = { crowd: 0, bulge: 0, arms: 0, between: 0 };
    inFar.bulge = BULGE * (clear > 0 ? 1 - CROWD_BULGE : 1);
    inFar.arms = (ARMS - BULGE) * (1 - CLUSTERED.spiral);
    inFar.between = 1 - ARMS;
    inFar.crowd = kind === 'giant' ? CROWD_GIANT : BULGE * CROWD_BULGE;
    /** THE HOLE IS FAR: the grains dealt to the crowd. */
    const crowd = [];
    /** Its last try: a grain is never left out. */
    let sure = false;
    const put = (i, x, y, z, heat) => {
        const d = Math.sqrt(x * x + y * y + z * z);
        if (x * x + z * z + y * y * HEART_FLAT * HEART_FLAT < clear * clear || d > radius || inLane(x, z) || inGap(x, y, z))
            return false;
        // (Coming in over a fifth of the way.)
        if (!sure && d < full && out.far[i] === 0 && random() > exports.UNDER + (1 - exports.UNDER) * Math.max(0, (d / full - 0.8) / 0.2))
            return false;
        out.x[i] = x;
        out.y[i] = y;
        out.z[i] = z;
        out.heat[i] = Math.round(Math.max(0, Math.min(1, heat)) * 255);
        out.rank[i] = Math.round(Math.min(1, d / radius) * 255);
        return true;
    };
    const inCluster = (i, least, most) => {
        const c = clusterOf(random());
        return put(i, c.x + normal() * c.wide, c.y + normal() * c.wide * (kind === 'spiral' ? 0.6 : 0.85), c.z + normal() * c.wide, Math.max(least, Math.min(most, c.heat + (random() - 0.5) * 0.08)));
    };
    for (let i = 0; i < n; i += 1) {
        if (i % AT_A_TIME === AT_A_TIME - 1)
            yield;
        const u = frac(i * PHI + 0.31);
        const lit = frac(i * PLASTIC + 0.5);
        out.light[i] = lit < exports.GRAIN_SHARE[0] ? 0 : lit < exports.GRAIN_SHARE[0] + exports.GRAIN_SHARE[1] ? 1 : lit < 1 - exports.GRAIN_SHARE[3] ? 2 : 3;
        // Which of the grains are in clusters is dealt evenly too.
        const clustered = frac(u * 89 + i * 1e-4) < CLUSTERED[kind];
        for (let tries = 0; tries < 50; tries += 1) {
            sure = tries === 49;
            const t = random();
            const h = random();
            if (kind === 'giant') {
                if (clustered && tries < 4) {
                    if (inCluster(i, 0.05, 0.45))
                        break;
                    continue;
                }
                const part = frac(u * 53 + i * 1e-4);
                if (clear > 0 && part >= 1 - CROWD_GIANT) {
                    out.far[i] = farOf(i, FAR_CROWD * inFar.crowd, inFar.crowd);
                    const [x, y, z] = inCrowd(out.far[i] > 0);
                    if (put(i, x, y, z, 0.12 + 0.33 * h)) {
                        if (out.far[i] === 0)
                            crowd.push(i);
                        break;
                    }
                    continue;
                }
                if (part < SHELLED) {
                    const shell = shells[Math.floor((part / SHELLED) * SHELLS) % SHELLS];
                    const at = ball();
                    // (Within its part of the ball, and thickest in the middle of that.)
                    const facing = at[0] * shell.way[0] + at[1] * shell.way[1] + at[2] * shell.way[2];
                    if (tries < 49 && facing < 1 - shell.wide * h)
                        continue;
                    const r = shell.r * (1 + 0.016 * normal());
                    if (put(i, at[0] * r, at[1] * r * 0.6, at[2] * r, shell.heat + 0.06 * random()))
                        break;
                    continue;
                }
                if (part < SHELLED + STREAMED) {
                    const s = streams[part < SHELLED + STREAMED / 2 ? 0 : 1];
                    const along = s.from + t * 2.6;
                    const r = s.r * (0.7 + 0.35 * t);
                    const [c, n2] = [Math.cos(along) * r, Math.sin(along) * r];
                    const thin = 38 * g;
                    if (put(i, s.a[0] * c + s.b[0] * n2 + normal() * thin, (s.a[1] * c + s.b[1] * n2) * 0.6 + normal() * thin, s.a[2] * c + s.b[2] * n2 + normal() * thin, 0.28 + 0.16 * random()))
                        break;
                    continue;
                }
                const [dx, dy, dz] = ball();
                const way = t ** (h < 0.3 ? 0.6 : 0.42) * (h < 0.3 ? 0.4 : 1);
                const r = layout_1.RADIUS.giant * g * way;
                // Hotter toward the heart (white gold), cooler out (red).
                out.far[i] = farOf(i, 1, (1 - CLUSTERED.giant) * (1 - SHELLED - STREAMED - CROWD_GIANT));
                if (kept(way, true) && put(i, dx * r, dy * r * 0.6, dz * r, 0.05 + 0.4 * (0.6 * h + 0.4 * (1 - way))))
                    break;
            }
            else if (kind === 'dwarf') {
                if (clustered && tries < 4) {
                    if (inCluster(i, 0.5, 1))
                        break;
                    continue;
                }
                const at = inHeap(t, h);
                out.far[i] = farOf(i, 1, 1 - CLUSTERED.dwarf);
                if (at !== null && put(i, at[0], at[1], at[2], 0.5 + 0.5 * random()))
                    break;
            }
            else if (u < BULGE) {
                // The bulge: round, squashed, red to gold; half of it crowded close round the heart.
                if (clear > 0 && frac(u * 37) < CROWD_BULGE) {
                    out.far[i] = farOf(i, FAR_CROWD * inFar.crowd, inFar.crowd);
                    const [x, y, z] = inCrowd(out.far[i] > 0);
                    if (put(i, x, y, z, 0.12 + 0.33 * h)) {
                        if (out.far[i] === 0)
                            crowd.push(i);
                        break;
                    }
                    continue;
                }
                out.far[i] = farOf(i, FAR_BULGE, inFar.bulge);
                const [dx, dy, dz] = ball();
                const r = 800 * g * t ** 0.45;
                // (A bar: the bulge drawn out along it.)
                const [long, wide] = arms.bar > 0 ? [dx * r * 1.6, dz * r * 0.72] : [dx * r, dz * r];
                const [bc, bs] = arms.bar > 0 ? [Math.cos(barTurn), Math.sin(barTurn)] : [1, 0];
                if (put(i, long * bc - wide * bs, dy * r * 0.55, long * bs + wide * bc, 0.05 + 0.35 * h))
                    break;
            }
            else if (u < ARMS) {
                // The arms, on `layout.ts`'s own winding, 0.10 of a turn off the line; the clusters first. Half keep close to the middle of the disc.
                if (clustered && tries < 4) {
                    if (inCluster(i, 0.55, 1))
                        break;
                    continue;
                }
                out.far[i] = 3 * farOf(i, FAR_ARMS, inFar.arms);
                const [x, y, z, way] = onArm(t, 0.1, h < 0.7 ? 34 : 95);
                if (kept(way, true) && put(i, x, y, z, 0.55 + 0.45 * random()))
                    break;
            }
            else {
                // Between them: anywhere in the disc, evenly.
                out.far[i] = 2 * farOf(i, FAR_BETWEEN, inFar.between);
                const way = t ** 0.5;
                const r = layout_1.RADIUS.spiral * g * way;
                const turn = random() * Math.PI * 2;
                const y = normal() * (h < 0.75 ? 30 : 80) * g;
                if (kept(way, true) && put(i, r * Math.cos(turn), y, r * Math.sin(turn), 0.08 + 0.24 * random()))
                    break;
            }
        }
    }
    const thick = hole_far_1.HOLE_FAR.on && crowd.length > 0 ? (0, portrait_1.thickOf)({ grains: out }) : undefined;
    if (thick !== undefined) {
        const own = (0, universe_1.seeded)((seed ^ 0x2f6e2b1) >>> 0);
        const gulf = (0, layout_1.gulfOf)(heartR);
        // (None in the hole's dark or the hot matter's inner edge: as many of its dark's radii clear of it as `HEART_CLEAR` ever was, by the dark its mass gives it.)
        const least = (clear / (0, grand_1.grandRadius)(heartR)) * (0, hole_far_1.darkOf)({ r: heartR, truly: { dark: (0, places_1.darkOfSuns)(suns, layout_1.LY_PER_UNIT), gulf } });
        for (const i of crowd) {
            if (own() >= CUSP_SHARE)
                continue;
            const up = own() * 2 - 1;
            const turn = own() * Math.PI * 2;
            const flat = Math.sqrt(1 - up * up);
            const r = (0, hole_far_1.drawnIn)(full * (1 + CROWD_PAST) * own() ** CUSP, gulf);
            const [x, z] = [flat * Math.cos(turn) * r, flat * Math.sin(turn) * r];
            // (One that would stand in an arm's dark lane, or in the hole, stays where it was dealt.)
            if (r < least || inLane(x, z))
                continue;
            out.x[i] = x;
            out.y[i] = up * r * 0.6;
            out.z[i] = z;
            out.rank[i] = Math.round(Math.min(1, r / radius) * 255);
        }
    }
    if (kind !== 'spiral')
        return thick === undefined ? out : { ...out, thick };
    // The dust: clouds drawn out along the lanes inside the arms, and round the bulge; all close to the middle of the disc.
    const many = (LANE_CLOUDS + DISC_CLOUDS) * CLOUD_POINTS;
    const dust = { n: many, x: new Float32Array(many), y: new Float32Array(many), z: new Float32Array(many), size: new Float32Array(many) };
    for (let c = 0; c < LANE_CLOUDS + DISC_CLOUDS; c += 1) {
        if (c % 16 === 0)
            yield;
        const lane = c < LANE_CLOUDS;
        const way = lane ? 0.24 + 0.7 * random() ** 1.2 : 0.2 + 0.34 * random();
        const r0 = radius * way;
        const turn0 = lane ? (0, layout_1.armAngle)(arms, c % arms.arms, r0, g) + 0.08 + normal() * 0.02 : random() * Math.PI * 2;
        const y0 = normal() * 10 * g;
        const long = (lane ? 70 : 100) * g;
        const slant = normal() * 0.18;
        for (let p = 0; p < CLOUD_POINTS; p += 1) {
            const along = normal() * long;
            const turn = turn0 + along / r0;
            // Along its lane it keeps to the arm's own winding (the arm's line turns out by its pitch).
            const r = (lane ? r0 * Math.exp((along / r0) * tan) : r0 * (1 + slant * (along / long) * 0.3)) + normal() * 14 * g;
            const k = c * CLOUD_POINTS + p;
            dust.x[k] = r * Math.cos(turn);
            dust.y[k] = y0 + normal() * 13 * g;
            dust.z[k] = r * Math.sin(turn);
            dust.size[k] = (16 + 26 * random()) * g;
        }
    }
    return thick === undefined ? { ...out, dust } : { ...out, dust, thick };
}
/** PART 9, COLOUR CARRIED OUTWARD: how far a sun's colour reaches the grains round it, in the galaxy's units. */
exports.LIT_REACH = 300;
exports.NO_SUN = 0xffff;
/** The grains, each knowing the system nearest it and how near (`Grains.sun`, `glow`): once a galaxy. */
function lightGrains(grains, systems) {
    return (0, slices_1.allOf)(lightSteps(grains, systems));
}
/** The same, a few suns at a time (NO HITCH). */
function* lightSteps(grains, systems) {
    const { n, x, y, z } = grains;
    const sun = new Uint16Array(n).fill(exports.NO_SUN);
    const glow = new Uint8Array(n);
    const best = new Float32Array(n).fill(exports.LIT_REACH * exports.LIT_REACH);
    // The grains by the cell of a grid they are in, LIT_REACH to a cell, so a system asks only those in the 27 round it.
    let most = 0;
    for (let i = 0; i < n; i += 1)
        most = Math.max(most, Math.abs(x[i]), Math.abs(y[i]), Math.abs(z[i]));
    const half = Math.ceil(most / exports.LIT_REACH) + 1;
    const wide = half * 2;
    const cell = (v) => Math.floor(v / exports.LIT_REACH) + half;
    const start = new Int32Array(wide ** 3 + 1);
    const of = new Int32Array(n);
    for (let i = 0; i < n; i += 1) {
        of[i] = (cell(x[i]) * wide + cell(y[i])) * wide + cell(z[i]);
        start[of[i] + 1] += 1;
    }
    for (let c = 0; c < wide ** 3; c += 1)
        start[c + 1] += start[c];
    yield;
    const next = start.slice(0, wide ** 3);
    const list = new Int32Array(n);
    for (let i = 0; i < n; i += 1)
        list[next[of[i]]++] = i;
    for (let k = 0; k < systems.length && k < exports.NO_SUN; k += 1) {
        if (k % 8 === 0)
            yield;
        const { x: kx, y: ky, z: kz } = systems[k];
        const [cx, cy, cz] = [cell(kx), cell(ky), cell(kz)];
        for (let a = Math.max(0, cx - 1); a <= cx + 1 && a < wide; a += 1) {
            for (let b = Math.max(0, cy - 1); b <= cy + 1 && b < wide; b += 1) {
                // (The three along z lie side by side.)
                const row = (a * wide + b) * wide;
                const from = start[row + Math.max(0, Math.min(wide, cz - 1))];
                const to = start[row + Math.max(0, Math.min(wide, cz + 2))];
                for (let at = from; at < to; at += 1) {
                    const i = list[at];
                    const d2 = (x[i] - kx) ** 2 + (y[i] - ky) ** 2 + (z[i] - kz) ** 2;
                    if (d2 >= best[i])
                        continue;
                    best[i] = d2;
                    sun[i] = k;
                }
            }
        }
    }
    yield;
    for (let i = 0; i < n; i += 1)
        if (sun[i] !== exports.NO_SUN)
            glow[i] = Math.min(4, Math.ceil(5 * (1 - Math.sqrt(best[i]) / exports.LIT_REACH) ** 2));
    return { ...grains, sun, glow };
}
