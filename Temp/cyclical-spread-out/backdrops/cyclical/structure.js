"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SPAN = exports.KIND_CODES = exports.TO_HEART = exports.STRUCTURE_OF = exports.HOME_ISLANDS = void 0;
exports.ovalOf = ovalOf;
exports.tiltOf = tiltOf;
exports.portraitOf = portraitOf;
exports.buildGalaxy = buildGalaxy;
exports.finishBuild = finishBuild;
exports.buildSteps = buildSteps;
exports.homeBuilt = homeBuilt;
exports.homeAhead = homeAhead;
exports.structureReadings = structureReadings;
exports.heartVisit = heartVisit;
const in_view_1 = require("../starfieldplus/in-view");
const skydial_1 = require("../starfieldplus/skydial");
const universe_1 = require("../starfieldplus/universe");
const layout_1 = require("./layout");
Object.defineProperty(exports, "SPAN", { enumerable: true, get: function () { return layout_1.SPAN; } });
const skeleton_1 = require("./skeleton");
const seats_1 = require("./seats");
const chart_1 = require("./chart");
const sorts_1 = require("./sorts");
const field_1 = require("./field");
const phase_layer_1 = require("./phase-layer");
const variety_1 = require("./variety");
const hole_far_1 = require("../starfieldplus/hole-far");
const places_1 = require("./places");
const rails_1 = require("./rails");
const clouds_1 = require("./clouds");
const grains_1 = require("./grains");
const sim_1 = require("./sim");
/**
 * CYCLICAL OMEGA's structure hook-up (OMEGA-STRUCTURE design, part 8): what a galaxy hands STARFIELDPLUS's `newStars` (systems,
 * holes, span), and what the galaxy tells the corner label (kind, width, heart, how far from it). PORTABLE: pure, seeded, no
 * clock, no browser; it knows no engine (the state it reads from is passed in as plain numbers).
 *
 * A galaxy's systems are `makeUniverse(seed)`'s, copied and placed by `layout.ts`; the galaxy's black holes are the layout's
 * (the heart first, marked `giant`, then the small ones in the gaps). HOME's are THE universe's own 320, in order, so every
 * name, planet and find is the same and only where each sits changes, and only here: STARFIELDPLUS the background is untouched.
 */
/** One switch (the design's `HOME_ISLANDS`): on, HOME gets the islands and a 4-million-sun heart; off, it is STARFIELDPLUS's packed layout dot for dot. */
exports.HOME_ISLANDS = { on: true };
/**
 * The oval the cosmos draws at its nearest zoom for a galaxy of this kind (`sim.ts` `shapeAt`): its long half in cells, and
 * its short half over its long (only a spiral's is flat). `size`: its dot's step (`sizeStepOf`; 0 the kind's own size).
 */
function ovalOf(kind, size = 0) {
    const r = (0, sim_1.smudgeRadius)(sim_1.ZOOM.most, places_1.KIND_IDS.indexOf(kind) | (size << 8));
    const long = kind === 'spiral' ? (0, sim_1.longOf)(sim_1.ZOOM.most) : 1;
    return { cells: r * long, flat: kind === 'spiral' ? sim_1.SMUDGE.flat / long : 1 };
}
/** How far the cosmos turns the oval of the galaxy in patch `patch` (`sim.ts` `traitsOf`), clockwise from level. */
function tiltOf(patch) {
    return (((0, rails_1.hash)(rails_1.CYCLICAL_SEED, 32, patch) & 31) * Math.PI) / 32;
}
/** Galaxy `seed`'s portrait: the radius as built, the oval's end numbers (`tilt`: its dot's; by the seed where no dot is known; a round one has none), the grains. */
function portraitOf(kind, seed, radius, heartR, tilt = (0, universe_1.seeded)((seed ^ 0x7a3c19d5) >>> 0)() * Math.PI, size = 0, grains = (0, grains_1.makeGrains)(kind, seed, radius, heartR), clouds = (0, clouds_1.makeClouds)(kind, seed, radius, heartR), extra) {
    const end = ovalOf(kind, size);
    // (LIVING SKY part 3: the far stars read the galaxy's field at the stage its age is at: `young` to 0.25, `burning` to 0.6, `fading` to 1, then `spent`.
    // The age asked with is its suns', which stops at RED_AGE of that (`phase-layer.ts`); an age moves in small steps, so the last may stop just short.)
    const skyField = (age) => {
        const lived = age === undefined ? 0 : age / phase_layer_1.RED_AGE;
        return (0, field_1.fieldFor)(kind, seed, radius, lived < 0.25 ? 'young' : lived < 0.6 ? 'burning' : lived < 0.99 ? 'fading' : 'spent');
    };
    // (The SKY dial's extra ones: made ahead with the galaxy, `extra`; else dealt when it is first turned past 50.)
    let more = extra;
    const moreClouds = () => (more ?? (more = (0, clouds_1.makeMoreClouds)(kind, seed, radius, heartR, clouds.length)));
    return { radius, endCells: end.cells, endFlat: end.flat, endTilt: end.flat < 1 ? tilt : 0, grains, clouds, moreClouds, field: (0, field_1.fieldFor)(kind, seed, radius, 'young'), skyField };
}
/** Galaxy `seed` as `newStars` takes it. */
function buildGalaxy(seed, spec) {
    return finishBuild(buildSteps(seed, spec));
}
/** The rest of a galaxy being made, all at once. */
function finishBuild(steps) {
    for (;;) {
        const step = steps.next();
        if (step.done === true)
            return step.value;
    }
}
/** Galaxy `seed` made a system at a time, then its layout, then its portrait (`galaxies.ts` makes one ahead over frames). */
function* buildSteps(seed, spec) {
    const input = yield* (0, universe_1.universeSteps)(spec.home === true ? universe_1.UNIVERSE_SEED : seed);
    // A spiral's suns follow its field (LIVING SKY part 5): knots where the arm is rich, loners out in the dark.
    yield;
    const field = spec.kind === 'spiral' ? (0, field_1.fieldFor)('spiral', seed, layout_1.RADIUS.spiral, 'young') : undefined;
    // GALAXY MEANING M2: the skeleton (from the kind, seed and heart alone), and the sun that sits on each of its seats (fixed list places).
    const heartR = spec.kind === 'dwarf' ? 0 : (spec.heart?.r ?? (0, layout_1.heartRadius)(spec.kind, seed));
    const skeleton = (0, skeleton_1.skeletonOf)(spec.kind, seed, layout_1.RADIUS[spec.kind], heartR);
    yield;
    const count = spec.home === true ? input.length : Math.min(input.length, layout_1.COUNTS[spec.kind]);
    const seated = { skeleton, places: (0, seats_1.seatPlaces)(skeleton, count) };
    // GALAXY MEANING M3 hook-up: the sorts (most suns poor, a few rich, the richest on the anchor seats), between the universe's
    // systems and the layout. HOME is not sorted: it is THE universe's own systems, worlds and all (the coordinator, 2026-12-13).
    // The first `count` come back as copies in the places the layout fills; a swapped one carries `from` (its place as made).
    let sortedInput = input;
    if (spec.home !== true) {
        const hidden = skeleton.anchors.filter((i) => skeleton.seats[i].hidden).length;
        const unknown = new Set();
        seated.places.forEach((place, i) => {
            const s = skeleton.seats[i];
            if (place >= 0 && skeleton.roughAt(s.x, s.y, s.z) >= 0.5)
                unknown.add(place);
        });
        const sorted = (0, sorts_1.sortSystems)(input, { seed, count, wealth: skeleton.wealth, anchors: (0, sorts_1.anchorPlaces)(skeleton.anchors.length, hidden), unknown });
        sortedInput = [...sorted.systems.map((s, place) => (sorted.from[place] !== place ? { ...s, from: sorted.from[place] } : s)), ...input.slice(count)];
    }
    const placed = yield* (0, layout_1.layoutSteps)(spec.kind, seed, sortedInput, { heartR: spec.heart?.r, count: spec.home === true ? input.length : undefined, field, rich: spec.home === true ? undefined : skydial_1.RICH_SUNS[spec.kind], seated });
    // SCALE STRETCH V1: the galaxy's born variety (pairs, triples, many moons, tight cold systems), dealt on the placed copies:
    // the same order, places and count; the odd places untouched (CYCLICAL's terms, 2026-12-12). HOME is not dealt: it is THE
    // universe's own systems, worlds and all, the same with its islands on or off (the coordinator, 2026-12-13). A piece of its
    // own (about 1 to 6 ms a galaxy), so a galaxy made ahead over frames doesn't add it to the layout's frame.
    yield;
    const lay = spec.home === true ? placed : { ...placed, systems: (yield* (0, variety_1.varietySteps)(placed.systems, { seed, count: placed.core })).systems };
    (0, skydial_1.setCore)(lay.systems, lay.core); // SKY: the first `core` are the galaxy's own
    yield;
    // GALAXY MEANING M4 hook-up: the chart, from the layout (the galaxy's own suns, the sun on each seat, which are charted) and the
    // skeleton (its seats, every link of it as a run of two seats (M4b: a giant has links only), the uncharted part). About 2 ms for a spiral: a piece of its own.
    const chart = yield* (0, chart_1.chartSteps)({ kind: spec.kind, systems: lay.systems, holes: lay.holes, seats: lay.seats, charted: lay.charted, core: lay.core }, { seats: skeleton.seats, trunks: skeleton.edges.map(([a, b]) => [a, b]), roughAt: skeleton.roughAt });
    yield;
    const grains = yield* (0, grains_1.lightSteps)(yield* (0, grains_1.grainSteps)(spec.kind, seed, lay.radius, lay.heart?.r ?? 0, spec.heart?.suns), lay.systems.slice(0, lay.core));
    yield* (0, in_view_1.grainLumpSteps)(grains);
    yield;
    const clouds = yield* (0, clouds_1.cloudSteps)(spec.kind, seed, lay.radius, lay.heart?.r ?? 0);
    yield;
    const extra = yield* (0, clouds_1.moreCloudSteps)(spec.kind, seed, lay.radius, lay.heart?.r ?? 0, clouds.length);
    yield;
    const portrait = portraitOf(spec.kind, seed, lay.radius, lay.heart?.r ?? 0, spec.tilt, spec.size, grains, clouds, extra);
    return {
        systems: lay.systems,
        // THE HOLE IS FAR: the great one at the size its mass gives it.
        holes: hole_far_1.HOLE_FAR.on && spec.heart !== null ? lay.holes.map((hole) => (hole.giant === true ? { ...hole, truly: { dark: (0, places_1.darkOfSuns)(spec.heart.suns, layout_1.LY_PER_UNIT), gulf: lay.gulf } } : hole)) : lay.holes,
        span: lay.span,
        structure: { kind: spec.kind, heart: spec.heart, acrossLy: lay.acrossLy, gulf: lay.gulf, court: lay.court, span: lay.span, portrait, cast: spec.cast ?? null, chart },
        portrait,
    };
}
let HOME_BUILT = null;
const homeSpec = (heart) => ({ kind: 'spiral', heart, home: true, tilt: tiltOf((0, places_1.patchIndexOf)(rails_1.W / 2, rails_1.H / 2)) });
/** HOME with its islands and heart, made once for the page; null when `HOME_ISLANDS` is off. */
function homeBuilt(heart) {
    if (!exports.HOME_ISLANDS.on)
        return null;
    HOME_BUILT ?? (HOME_BUILT = finishBuild((homeSteps ?? (homeSteps = buildSteps(universe_1.UNIVERSE_SEED, homeSpec(heart))))));
    homeSteps = null;
    return HOME_BUILT;
}
/** HOME being made ahead, until it is made. */
let homeSteps = null;
/** HOME made a piece further, to be there when it is dived into: true when there was nothing left of it to make (or `HOME_ISLANDS` is off). */
function homeAhead(heart) {
    if (!exports.HOME_ISLANDS.on || HOME_BUILT !== null)
        return true;
    const step = (homeSteps ?? (homeSteps = buildSteps(universe_1.UNIVERSE_SEED, homeSpec(heart)))).next();
    if (step.done !== true)
        return false;
    HOME_BUILT = step.value;
    homeSteps = null;
    return false;
}
/** The structure of the galaxy a sky state was made for (the state is STARFIELDPLUS's; what it is, is ours). */
exports.STRUCTURE_OF = new WeakMap();
/** The action id of OMEGA's TO THE HEART key (def.ts spells it the same; the dive check holds that). */
exports.TO_HEART = 'toheart';
exports.KIND_CODES = ['dwarf', 'spiral', 'giant'];
/** A planet's orbit in AU from its size in the universe's units (`edit-model.ts` UNITS.auPerUnit: the nearest planets sit about 1 AU out). */
const AU_PER_UNIT = 0.25;
const NEXT = { system: -1, shown: -1, systems: null, ly: 0 };
/** The distance in light-years from a system to the nearest other of the first `shown` (kept for the one asked last: the label asks every frame). */
function nextSunLy(systems, k, shown) {
    if (NEXT.systems === systems && NEXT.system === k && NEXT.shown === shown)
        return NEXT.ly;
    const a = systems[k];
    let best = Infinity;
    const n = Math.min(shown, systems.length);
    for (let j = 0; j < n; j += 1) {
        if (j === k)
            continue;
        best = Math.min(best, Math.hypot(systems[j].x - a.x, systems[j].y - a.y, systems[j].z - a.z));
    }
    NEXT.systems = systems;
    NEXT.system = k;
    NEXT.shown = shown;
    NEXT.ly = Number.isFinite(best) ? best * layout_1.LY_PER_UNIT : Number.NaN;
    return NEXT.ly;
}
/**
 * The quiet readings the corner label's distance line reads (`readout.ts` `whereLine`): the galaxy's kind, width and heart; with
 * a system visited, light-years from the heart (a dwarf's: from the middle) and to the next sun; at a planet, its AU.
 */
function structureReadings(s, systems, visit, shown, heartLy = 0) {
    const quiet = true;
    const out = [
        { id: 'kind', label: 'KIND', value: exports.KIND_CODES.indexOf(s.kind), most: 2, quiet },
        { id: 'galaxy-ly', label: 'WIDTH', value: s.acrossLy, most: s.acrossLy, quiet },
        { id: 'heart-suns', label: 'HEART', value: s.heart?.suns ?? 0, most: Math.max(1, s.heart?.suns ?? 0), quiet },
    ];
    const sun = visit === null ? undefined : systems[visit.system];
    if (visit === null || sun === undefined)
        return out;
    // TO THE HEART looks at the hole itself, whatever system it counts as a visit to.
    if (visit.heart !== undefined)
        return [...out, { id: 'heart-ly', label: 'FROM HEART', value: heartLy, most: Math.max(1, s.acrossLy), quiet }];
    const fromHeart = Math.hypot(sun.x, sun.y, sun.z) * layout_1.LY_PER_UNIT;
    out.push({ id: 'heart-ly', label: 'FROM HEART', value: fromHeart, most: Math.max(1, s.acrossLy), quiet });
    const next = nextSunLy(systems, visit.system, shown);
    if (Number.isFinite(next))
        out.push({ id: 'next-ly', label: 'NEXT SUN', value: next, most: Math.max(1, s.acrossLy), quiet });
    const planet = visit.planet >= 0 ? sun.planets[visit.planet] : undefined;
    if (planet !== undefined)
        out.push({ id: 'sun-au', label: 'FROM SUN', value: planet.a * AU_PER_UNIT, most: 30, quiet });
    return out;
}
/**
 * TO THE HEART: the court system to fly to (the first court system the galaxy shows), and the way to look so the heart is in
 * view past it: null in a dwarf (nothing to fly to), and when no court system is shown. `yaw` is the camera's way to the system,
 * as `goTo` keeps it, turned a little aside so the heart is not hidden behind the sun.
 */
function heartVisit(s, systems, shown) {
    if (s.heart === null)
        return null;
    const k = s.court.find((i) => i < shown && systems[i] !== undefined);
    if (k === undefined)
        return null;
    const at = systems[k];
    return { system: k, yaw: Math.atan2(-at.x, -at.z) + 0.6, pitch: -0.2 };
}
