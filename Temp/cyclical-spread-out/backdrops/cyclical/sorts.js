"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.KEEP = exports.DIM = exports.ROCKY = exports.ANCHOR_PLACES = exports.ODD_PLACES = exports.WEALTH_SWING = exports.UNKNOWN_FULL = exports.SHARE = void 0;
exports.worthOf = worthOf;
exports.anchorPlaces = anchorPlaces;
exports.chancesOf = chancesOf;
exports.sortSystems = sortSystems;
const universe_1 = require("../starfieldplus/universe");
/** The share of the dealt systems each sort takes in the charted part (they total 0.97; the dealing scales them to 1). */
exports.SHARE = { dim: 0.4, barren: 0.18, giants: 0.12, full: 0.27 };
/** FULL's share inside the uncharted part (what is unknown is richer). */
exports.UNKNOWN_FULL = 0.45;
/** `wealth` (0 to 1) moves DIM against FULL by up to this much either way (so up to 10 points of the whole). */
exports.WEALTH_SWING = 0.1;
/** The odd places: `makeBodies` deals the odd finds there (`ODD_SYSTEMS` in `starfieldplus/bodies.ts`); they are never re-dealt. */
exports.ODD_PLACES = [0, 3, 7, 14, 29];
/** The list places anchors take, in order: the court's chief (0), then these; hidden anchors take the last of them that are not odd. */
exports.ANCHOR_PLACES = [0, 7, 14, 29, 6, 8, 9, 10];
/** A rocky world is no bigger than this (radius); a giant is over it. */
exports.ROCKY = 0.36;
/** A dim sun: its mass, and its heat (red). */
exports.DIM = { mass: [0.12, 0.5], heat: [0.02, 0.12], worlds: 2 };
/** The most rocky worlds a barren sun keeps, and the most giants a giants-only sun keeps. */
exports.KEEP = { barren: 3, giants: 3 };
/** How rich a system is, 0 to 1: planets, rings (at most two), moons (at most eight), the sun's mass. */
function worthOf(s) {
    let ringed = 0;
    let moons = 0;
    for (const p of s.planets) {
        if (p.ring)
            ringed += 1;
        moons += p.moons.length;
    }
    return (0.5 * s.planets.length) / 7 + (0.2 * Math.min(2, ringed)) / 2 + (0.2 * Math.min(8, moons)) / 8 + (0.1 * (s.mass - 0.6)) / 2.6;
}
/** The anchor places for a galaxy with `total` anchors of which `hidden` are in the uncharted part (those take the last non-odd places). */
function anchorPlaces(total, hidden) {
    const visible = Math.max(0, total - hidden);
    const out = exports.ANCHOR_PLACES.slice(0, visible);
    for (const p of exports.ANCHOR_PLACES.slice(visible)) {
        if (out.length >= total)
            break;
        if (!exports.ODD_PLACES.includes(p))
            out.push(p);
    }
    return out;
}
/** A stream of its own for list place `place` (so a place's sort never depends on what the other places drew). */
const placeStream = (seed, place) => (0, universe_1.seeded)(((seed ^ 0x5bd1e995) + Math.imul(place + 1, 0x9e3779b1)) >>> 0);
/** The sorts' chances for a galaxy with wealth `wealth`, charted (`false`) or unknown: dim, barren, giants, full, summing to 1. */
function chancesOf(wealth, unknown) {
    const swing = (0.5 - Math.max(0, Math.min(1, wealth))) * 2 * exports.WEALTH_SWING;
    const dim = exports.SHARE.dim + swing;
    const full = exports.SHARE.full - swing;
    if (!unknown) {
        const total = dim + exports.SHARE.barren + exports.SHARE.giants + full;
        return [dim / total, exports.SHARE.barren / total, exports.SHARE.giants / total, full / total];
    }
    const poor = dim + exports.SHARE.barren + exports.SHARE.giants;
    const rest = 1 - exports.UNKNOWN_FULL;
    return [(dim / poor) * rest, (exports.SHARE.barren / poor) * rest, (exports.SHARE.giants / poor) * rest, exports.UNKNOWN_FULL];
}
/** What a system with the sun and `kept` worlds reaches. */
const reachOf = (radius, kept) => (kept.length > 0 ? kept[kept.length - 1].a * (1 + kept[kept.length - 1].e) : Math.max(2, radius * 2));
/** Deals the sorts. Under 1 ms a galaxy. */
function sortSystems(input, opts) {
    const count = Math.min(input.length, Math.max(0, Math.floor(opts.count)));
    const places = Array.from({ length: count }, (_, i) => i);
    const fixedPlace = (p) => exports.ODD_PLACES.includes(p);
    const anchorSet = new Set(opts.anchors.filter((p) => p >= 0 && p < count));
    // THE SWAP: the richest go to the anchor places, a swap of list places and nothing else. Odd places stay put where `fixed`.
    const targets = opts.anchors.filter((p) => p >= 0 && p < count && !(opts.fixed === true && fixedPlace(p)));
    const worth = input.slice(0, count).map(worthOf);
    // Rank the free systems by worth (the richest first; the earlier place wins a tie), once.
    const rank = places.filter((p) => !(opts.fixed === true && fixedPlace(p))).sort((a, b) => worth[b] - worth[a] || a - b);
    const held = places.slice(); // held[place] = which input system sits there
    const where = places.slice(); // where[system] = the place it sits at
    let next = 0;
    for (const t of targets) {
        const sys = rank[next];
        next += 1;
        if (sys === undefined)
            break;
        const at = where[sys];
        if (at === t)
            continue;
        const other = held[t];
        held[t] = sys;
        held[at] = other;
        where[sys] = t;
        where[other] = at;
    }
    // THE DEALING: every other system gets a sort from its own stream, and is re-made as a copy.
    const systems = new Array(count);
    const sorts = new Array(count);
    for (let place = 0; place < count; place += 1) {
        const made = input[held[place]];
        const random = placeStream(opts.seed, place);
        const roll = random();
        if (anchorSet.has(place)) {
            sorts[place] = 'anchor';
            systems[place] = { ...made, sort: 'anchor' };
            continue;
        }
        if (fixedPlace(place)) {
            sorts[place] = 'full';
            systems[place] = { ...made, sort: 'full' };
            continue;
        }
        const [dim, barren, giants] = chancesOf(opts.wealth, opts.unknown?.has(place) === true);
        const sort = roll < dim ? 'dim' : roll < dim + barren ? 'barren' : roll < dim + barren + giants ? 'giants' : 'full';
        sorts[place] = sort;
        if (sort === 'full') {
            systems[place] = { ...made, sort };
            continue;
        }
        const indexed = made.planets.map((planet, index) => ({ planet, index }));
        let mass = made.mass;
        let heat = made.heat;
        let radius = made.radius;
        let kept;
        if (sort === 'dim') {
            mass = exports.DIM.mass[0] + random() * (exports.DIM.mass[1] - exports.DIM.mass[0]);
            heat = exports.DIM.heat[0] + random() * (exports.DIM.heat[1] - exports.DIM.heat[0]);
            radius = 0.55 + mass * 0.42;
            kept = indexed.filter((q) => q.planet.radius <= exports.ROCKY).slice(0, Math.floor(random() * (exports.DIM.worlds + 1)));
        }
        else if (sort === 'barren') {
            kept = indexed.filter((q) => q.planet.radius <= exports.ROCKY).slice(0, Math.floor(random() * (exports.KEEP.barren + 1)));
        }
        else {
            kept = indexed.filter((q) => q.planet.radius > exports.ROCKY).slice(0, 1 + Math.floor(random() * exports.KEEP.giants));
        }
        const planets = kept.map(({ planet, index }) => {
            const keepsMoons = sort === 'giants';
            const year = sort === 'dim' ? universe_1.KEPLER * Math.sqrt(mass / (planet.a * planet.a * planet.a)) : planet.n;
            return { ...planet, ring: keepsMoons ? planet.ring : false, moons: keepsMoons ? planet.moons : [], n: year, made: index };
        });
        systems[place] = { ...made, mass, heat, radius, planets, reach: reachOf(radius, planets), sort, made: made.planets.length };
    }
    return { systems, sorts, from: held.slice() };
}
