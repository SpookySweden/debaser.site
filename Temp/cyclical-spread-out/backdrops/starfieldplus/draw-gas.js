"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.NOVAS_IN_GAS = exports.UNLIT_NEAR = exports.unlitSeen = exports.unlitOff = exports.heartVeils = exports.deadSuns = exports.wispsNow = void 0;
exports.novaInGas = novaInGas;
exports.drawGas = drawGas;
const engine_1 = require("../engine");
const bloom_1 = require("./bloom");
const grand_1 = require("./grand");
const nebulae_1 = require("./nebulae");
const live_1 = require("./nebula/live");
const layers_1 = require("../seeing/layers");
const wisps_1 = require("./wisps");
const unlitgas_1 = require("./unlitgas");
const heartgas_1 = require("./heartgas");
const hole_far_1 = require("./hole-far");
const deadshells_1 = require("./deadshells");
const heartveil_1 = require("./heartveil");
const gaslight_1 = require("./gaslight");
const gasflow_1 = require("./gasflow");
const skydial_1 = require("./skydial");
const stages_1 = require("./stages");
const looking_1 = require("../seeing/looking");
const universe_1 = require("./universe");
const loose_1 = require("./loose");
const powers_1 = require("./powers");
const faraway_1 = require("./faraway");
const draw_lists_1 = require("./draw-lists");
const draw_marks_1 = require("./draw-marks");
const hearth_1 = require("./hearth");
const new_stars_1 = require("./new-stars");
const state_1 = require("./state");
const sun_now_1 = require("./sun-now");
/**
 * The near wisps of the galaxy drawn (one sky's at a time: a new portrait, or a new sky of the same galaxy, starts them again, so
 * two skies of one galaxy never share them), and the clock they were stepped at.
 */
const wispsHeld = { portrait: null, sky: null, wisps: null };
/** The near wisps of the galaxy last drawn (read by `Temp/check-omega-world-clock.cjs`). */
const wispsNow = () => wispsHeld.wisps;
exports.wispsNow = wispsNow;
const wispClock = { at: 0, gas: 0 };
/** The gas's time and the camera's place when its wake was last looked at. */
const wakeAt = { gas: Number.NaN, x: 0, y: 0, z: 0 };
/** LIVING SKY: the shells round this galaxy's dead suns, joined to its clouds (`./deadshells.ts`). */
exports.deadSuns = (0, deadshells_1.newDeadSuns)();
/**
 * LIVING SKY part 8: what the heart of a lit galaxy draws in (`./heartveil.ts`): the near wisps streaming round it, in the hot
 * disc's own plane and way, each seen past the hole where the hole bends it.
 */
exports.heartVeils = (0, heartveil_1.newVeils)();
const DISC_WAY = [grand_1.GRAND_PLANE.NX, grand_1.GRAND_PLANE.NY, grand_1.GRAND_PLANE.NZ];
const veilAt = { sx: 0, sy: 0, depth: 0 };
/** Steps and draws the veils, and says where the still wisps go quiet (null: no heart here). */
function drawHeartVeils(state, pixels, w, h, camera, wisps, look) {
    const heart = state.holes.find((hole) => hole.giant === true);
    if (heart === undefined)
        return null;
    (0, heartveil_1.stepVeils)(exports.heartVeils, { heart, wisps, seed: look.seed, normal: DISC_WAY, clock: look.clock, gas: look.gas, still: look.still, share: look.still ? 1 : state.care.share });
    (0, heartveil_1.drawVeils)(exports.heartVeils, {
        ground: look.ground,
        white: look.white,
        see: (x, y, z, out) => {
            (0, universe_1.project)(camera, x, y, z, w, h, veilAt);
            if (veilAt.depth < universe_1.NEAR_PLANE)
                return false;
            const bends = grand_1.grand.on && (0, grand_1.bendPoint)(camera, x, y, z, w, h);
            out.sx = bends ? grand_1.spot.x : veilAt.sx;
            out.sy = bends ? grand_1.spot.y : veilAt.sy;
            return true;
        },
        put: (x, y, colour) => (0, stages_1.farCell)(draw_lists_1.farCells, pixels, w, h, x, y, colour),
    });
    return exports.heartVeils.hush;
}
/**
 * C8 part 2 (COSMOLOGY.md, INSIDE AN UNLIT GALAXY): the gas falling toward a heart that has no suns yet (`./unlitgas.ts` moves it): places of gas
 * along three to five lanes, the nearest streaming round and down as `heartgas.ts` has them, the well's one ripple, and the lanes shown by
 * the far stars they bend. One galaxy's at a time. Cells only (farCell), under the bodies, nothing allocated a frame.
 */
const unlitHeld = { sky: null, gas: null, seed: -1, at: 0, own: 0 };
const unlitA = { sx: 0, sy: 0, depth: 0 };
const unlitB = { sx: 0, sy: 0, depth: 0 };
const unlitC = { sx: 0, sy: 0, depth: 0 };
/** The cool blue of far gas and the white-hot of the ring, mixed by heat (0 to 1) and dimmed by `level`. */
const gasInk = (heat, level) => {
    const k = Math.max(0, Math.min(1, heat));
    const r = 70 + 185 * k;
    const g = 110 + 135 * k;
    const b = 230 - 10 * k;
    const l = Math.max(0, Math.min(1, level));
    return (0, engine_1.pixel)(Math.round(r * l), Math.round(g * l), Math.round(b * l));
};
/** What the last picture drew (read by `Temp/check-omega-unlit-gas.cjs`). */
/** The check's switch: the gas off, the same view (the picture beside it that shows what the gas adds). */
exports.unlitOff = { on: false };
exports.unlitSeen = { phase: 'groove', places: 0, streams: 0, lanes: 0, ring: 0, speed: 0, cells: 0, fallen: 0 };
/**
 * From this many cells across its half on, an unlit galaxy's gas is drawn as from close by; under it everything of it that is so many CELLS (how far a lane's
 * two rows of stars stand off it, how long a run is) goes with its size on the screen. Before, a lane seen from far off was as broad as it was long, two dead
 * straight edges and all (Luke stands there now through the dark: `../cyclical/opening-inside.ts`): from there it is a soft arm, thick by the middle, thinner outward and to its sides.
 */
exports.UNLIT_NEAR = 150;
/** A star of a lane's own luck, 0 to 1: always the same. */
const laneLuck = (n, m) => {
    let t = Math.imul(n + 1, 0x9e3779b1) ^ Math.imul(m + 1, 0x85ebca6b);
    t = Math.imul(t ^ (t >>> 15), 0xc2b2ae35);
    return ((t ^ (t >>> 13)) >>> 0) / 4294967296;
};
function drawUnlitGas(state, pixels, w, h, camera, hole, share, clock, still, ground) {
    const gulf = (0, unlitgas_1.gulfOf)(hole.r);
    const reach = heartgas_1.HEARTGAS.reach * gulf;
    (0, universe_1.project)(camera, hole.x, hole.y, hole.z, w, h, unlitA);
    const half = (unlitgas_1.UNLIT.outTo * reach * camera.focal) / Math.max(universe_1.NEAR_PLANE, unlitA.depth);
    const near = unlitA.depth < universe_1.NEAR_PLANE ? 1 : Math.min(1, half / exports.UNLIT_NEAR);
    const key = ((Math.imul(Math.round(hole.x), 73856093) ^ Math.imul(Math.round(hole.y), 19349663) ^ Math.imul(Math.round(hole.z), 83492791)) >>> 0) % 1000003;
    const own = (0, state_1.ownTime)(state);
    if (unlitHeld.sky !== state || unlitHeld.gas === null || unlitHeld.seed !== key)
        Object.assign(unlitHeld, { sky: state, gas: (0, unlitgas_1.newUnlitGas)(key, reach), seed: key, at: clock, own });
    const g = unlitHeld.gas;
    const dt = still ? 0 : Math.max(0, Math.min(0.5, own - unlitHeld.own));
    const fell = still ? 0 : Math.max(-0.5, Math.min(0.5, clock - unlitHeld.at));
    unlitHeld.at = clock;
    unlitHeld.own = own;
    (0, unlitgas_1.stepUnlit)(g, { heart: hole, share, dt, gas: fell });
    const before = draw_lists_1.farCells.count;
    const top = reach / unlitgas_1.UNLIT.crossing;
    const rush = g.phase === 'rush';
    const ringWorld = (0, unlitgas_1.ringOf)(hole.r);
    let places = 0;
    // The places of gas: each a run of cells along its fall toward the heart (along its lane), cool blue at its outer end and white-hot at the
    // inner, the longer the faster it goes (a dot or two in the groove, up to 4 times its width in the rush).
    for (let i = 0; i < unlitgas_1.UNLIT.places; i += 1) {
        const p = g.list[i];
        (0, universe_1.project)(camera, p.x, p.y, p.z, w, h, unlitA);
        if (unlitA.depth < universe_1.NEAR_PLANE)
            continue;
        const v = (0, unlitgas_1.speedAt)(g.phase, g.rho[i], reach, g.lane[i] >= 0);
        const n = Math.max(1, Math.round((rush ? Math.round(3 + 11 * Math.min(1, v / (top * 4))) : g.phase === 'seed' ? 3 : 2) * near));
        places += 1;
        const heat0 = (0, unlitgas_1.heatOf)(g.rho[i], ringWorld);
        (0, universe_1.project)(camera, p.x - g.dx[i] * 10, p.y - g.dy[i] * 10, p.z - g.dz[i] * 10, w, h, unlitB);
        const ux = unlitB.depth < universe_1.NEAR_PLANE ? 0 : unlitB.sx - unlitA.sx;
        const uy = unlitB.depth < universe_1.NEAR_PLANE ? 0 : unlitB.sy - unlitA.sy;
        const l = Math.hypot(ux, uy) || 1;
        for (let c = 0; c < n; c += 1) {
            const along = n > 1 ? c / (n - 1) : 0;
            (0, stages_1.farCell)(draw_lists_1.farCells, pixels, w, h, Math.round(unlitA.sx - 0.5 + (ux / l) * c), Math.round(unlitA.sy - 0.5 + (uy / l) * c), gasInk(Math.min(1, heat0 + 0.5 * along), (rush ? 0.7 : 0.5) + 0.4 * along));
        }
    }
    // The streamers (`heartgas.ts`): the nearest, each a dotted run along its way round and down, tinted by how near the ring it is.
    const sg = g.streams;
    let streams = 0;
    const longer = rush ? 1 + (unlitgas_1.UNLIT.streak - 1) * 0.5 : 1;
    for (let k = 0; k < heartgas_1.HEARTGAS.most; k += 1) {
        if (!(sg.light[k] > 0))
            continue;
        (0, universe_1.project)(camera, sg.x[k], sg.y[k], sg.z[k], w, h, unlitA);
        if (unlitA.depth < universe_1.NEAR_PLANE)
            continue;
        (0, universe_1.project)(camera, sg.x[k] + sg.tx[k] * 10, sg.y[k] + sg.ty[k] * 10, sg.z[k] + sg.tz[k] * 10, w, h, unlitB);
        if (unlitB.depth < universe_1.NEAR_PLANE)
            continue;
        const ux = unlitB.sx - unlitA.sx;
        const uy = unlitB.sy - unlitA.sy;
        const l = Math.hypot(ux, uy) || 1;
        const heat = (0, unlitgas_1.heatOf)(Math.hypot(sg.x[k] - hole.x, sg.y[k] - hole.y, sg.z[k] - hole.z), ringWorld);
        const n = Math.max(1, Math.round(sg.run[k] * longer * near));
        streams += 1;
        for (let c = 0; c < n; c += 1)
            (0, stages_1.farCell)(draw_lists_1.farCells, pixels, w, h, Math.round(unlitA.sx - 0.5 + (ux / l) * c), Math.round(unlitA.sy - 0.5 + (uy / l) * c), gasInk(Math.min(1, heat + 0.3 * (c / n)), 0.9 * Math.min(1, sg.light[k])));
    }
    // The lanes, shown by the far stars they bend: along each lane two rows of faint stars, pushed out from its axis (the more the nearer the heart),
    // so a lane reads as a band with clear ground between and the stars bunched along its edges.
    const flank = (0, engine_1.pixel)(104, 134, 220);
    const SAMPLES = 90;
    for (let k = 0; k < g.laneCount; k += 1) {
        for (let side = -1; side <= 1; side += 2) {
            for (let j = 1; j <= SAMPLES; j += 1) {
                const at = (0.04 + 0.96 * (j / SAMPLES)) * unlitgas_1.UNLIT.outTo * reach;
                const lx = hole.x + side * g.lanes[k * 3] * at;
                const ly = hole.y + side * g.lanes[k * 3 + 1] * at;
                const lz = hole.z + side * g.lanes[k * 3 + 2] * at;
                (0, universe_1.project)(camera, lx, ly, lz, w, h, unlitA);
                if (unlitA.depth < universe_1.NEAR_PLANE)
                    continue;
                (0, universe_1.project)(camera, lx + g.lanes[k * 3] * 10, ly + g.lanes[k * 3 + 1] * 10, lz + g.lanes[k * 3 + 2] * 10, w, h, unlitC);
                if (unlitC.depth < universe_1.NEAR_PLANE)
                    continue;
                const ux = unlitC.sx - unlitA.sx;
                const uy = unlitC.sy - unlitA.sy;
                const l = Math.hypot(ux, uy) || 1;
                const off = 2 + 7 * Math.exp(-at / reach) + 1.2 * Math.sin(j * 1.9 + k * 2.3);
                const out = j / SAMPLES;
                for (let row = -1; row <= 1; row += 2) {
                    const lane = k * 4 + (side + 1) + (row + 1) / 2;
                    // (From far off: fewer of them the farther out, each its own way off the axis, most of them close to it, and fainter outward.)
                    if (near < 1 && laneLuck(lane, j) >= near + (1 - near) * Math.min(1, (0.9 * half) / SAMPLES) * (1 - out) ** 0.8)
                        continue;
                    const stray = near < 1 ? (1 - near) * half * 0.16 * laneLuck(lane, j + 1000) * laneLuck(lane, j + 2000) * (1.3 - out) : 0;
                    const by = row * (off * near + stray);
                    (0, stages_1.farCell)(draw_lists_1.farCells, pixels, w, h, Math.round(unlitA.sx - 0.5 - (uy / l) * by), Math.round(unlitA.sy - 0.5 + (ux / l) * by), near < 1 ? (0, engine_1.mix)(ground, flank, near + (1 - near) * (1 - 0.7 * out)) : flank);
                }
            }
        }
    }
    // The well: a ring 1.6 times the hole's full radius snaps in and one ripple runs out through the gas.
    const rip = (0, unlitgas_1.rippleOf)(g, hole.r);
    let ring = 0;
    if (rip !== null) {
        (0, universe_1.project)(camera, hole.x, hole.y, hole.z, w, h, unlitA);
        if (unlitA.depth > universe_1.NEAR_PLANE) {
            const rc = (rip.radius * camera.focal) / unlitA.depth;
            const n = Math.max(12, Math.min(260, Math.round(rc * 2.2)));
            const level = g.ripple < 0.4 ? 1 : rip.left;
            const ink = gasInk(1, 0.35 + 0.65 * level);
            for (let c = 0; c < n; c += 1) {
                const a = (c / n) * Math.PI * 2;
                (0, stages_1.farCell)(draw_lists_1.farCells, pixels, w, h, Math.round(unlitA.sx - 0.5 + Math.cos(a) * rc), Math.round(unlitA.sy - 0.5 + Math.sin(a) * rc), ink);
            }
            ring = rc;
        }
    }
    exports.unlitSeen.phase = g.phase;
    exports.unlitSeen.places = places;
    exports.unlitSeen.streams = streams;
    exports.unlitSeen.lanes = g.laneCount;
    exports.unlitSeen.ring = ring;
    exports.unlitSeen.speed = g.speed;
    exports.unlitSeen.cells = draw_lists_1.farCells.count - before;
    exports.unlitSeen.fallen = sg.fallen;
}
const WISP_FIELD = { stars: 0, gas: 0, dust: 0, young: 0, arm: 0 };
function wispsFor(portrait, seed, sky) {
    if (wispsHeld.portrait !== portrait || wispsHeld.sky !== sky || wispsHeld.wisps === null)
        Object.assign(wispsHeld, { portrait, sky, wisps: (0, wisps_1.makeWisps)(seed, wisps_1.WISPS.most) });
    return wispsHeld.wisps;
}
/**
 * LIVING SKY part 6: the novas lighting a galaxy's gas (`./gaslight.ts`: a shell over 9 s, an afterglow over a minute), and part 7's wake (`./gasflow.ts`), one
 * sky's at a time (as the wisps), and those blown since the last picture (started there, where the sun's colour is known; each
 * with its sky, so one blown in another sky is never started in this one).
 */
const novasHeld = { portrait: null, sky: null, novas: (0, gaslight_1.newNovas)(), at: 0, flow: { wake: (0, gasflow_1.newWake)(), moving: false }, blown: [] };
/** Which sun each nova was, and the layer (FOUR WAYS OF SEEING) their colours were made in: another layer, and they are made again. */
const novaOf = new WeakMap();
let novasIn = 'off';
/** The shells the wisps are handed each picture (kept, so none is made a picture). */
const wispShells = [];
/** (Read by `Temp/check-omega-gaslight-real.cjs`.) */
exports.NOVAS_IN_GAS = novasHeld;
function novaInGas(state, k) {
    if (state.portrait?.clouds === undefined || novasHeld.blown.length >= gaslight_1.GASLIGHT.kept)
        return;
    const s = state.systems[k];
    novasHeld.blown.push({ x: s.x + state.sb.off[k * 3], y: s.y + state.sb.off[k * 3 + 1], z: s.z + state.sb.off[k * 3 + 2], k, sky: state });
}
/** A picture kept for a moment (one buffer, used again). */
let kept = new Uint32Array(0);
const copyOf = (pixels) => {
    if (kept.length !== pixels.length)
        kept = new Uint32Array(pixels.length);
    kept.set(pixels);
    return kept;
};
/** NIGHT SKY (`./faraway.ts`): the camera as far from a hole as the hole is drawn, for what is drawn round it. */
const awayFrom = (hole, camera) => {
    const by = (0, faraway_1.holeOff)(hole, camera);
    return by === 1 ? camera : { ...camera, x: hole.x + (camera.x - hole.x) * by, y: hole.y + (camera.y - hole.y) * by, z: hole.z + (camera.z - hole.z) * by };
};
/** The galaxy's gas, over its grains and under its systems. */
/** (The pauses: as `drawBehind`'s.) */
function* drawGas(f) {
    const { state, values, pixels, palette, w, h, camera, chosen, sunColour, white, glow, rush, portrait, wave, still, farGround, starless, heartShare, count, visiting, airy, sb, } = f;
    // OMEGA GRAND part 3: a galaxy's own nebulae, over its grains and under its systems.
    // LIVING SKY part 2: which it has, and how thick, come from the place (`cloudsAt`: the gas its galaxy has left), not a knob.
    // LIVING SKY part 9: the SKY dial says how many of them, and what the governor has shed (the flow, then a third of their samples).
    const shed = (0, skydial_1.shedOf)(state.gov.level);
    (0, nebulae_1.noGas)();
    // ROUND EIGHT's ground step (skydial.ts GROUND_GOVERN): whether the terrain's camera was in the wide band this picture.
    const groundNear = false;
    const groundMs = -1;
    const unlit = () => {
        draw_marks_1.glowOver.is = false;
        return { groundNear, groundMs, blooming: false, clouded: false };
    };
    if (looking_1.SEEING.layer === 'weight' && (portrait?.clouds === undefined || rush))
        return unlit();
    const olden = portrait?.clouds === undefined ? draw_marks_1.NO_CLOUDS : (0, nebulae_1.cloudsAt)(portrait.clouds, (0, draw_marks_1.shareOf)(values, 'gasShare'), (0, draw_marks_1.shareOf)(values, 'youngShare'), (0, skydial_1.cloudsFactor)(state.dial), portrait.moreClouds);
    draw_marks_1.glowOver.is = olden.length > 0 && !rush;
    // HEARTH: seen from outside, the galaxy's gas is the disc's own; the clouds one flies among go as it comes (what lies under them is put back).
    const left = f.hearth <= 0 ? 1 : f.cloudsLeft;
    const bare = left < 1 && left > 0 ? copyOf(pixels) : null;
    // (Gone, what keeps a state of its own goes on where nobody sees it: so it is there at once on the way back in.)
    if (left <= 0 && kept.length !== pixels.length)
        kept = new Uint32Array(pixels.length);
    const on = left > 0 ? pixels : kept;
    // NEBULAE (`./nebula/live.ts`, one switch): clouds made and lit by the suns that are there, in place of the old coloured ones.
    const layer = looking_1.SEEING.layer === 'off' ? 'natural' : looking_1.SEEING.layer;
    const made = live_1.NEBULAE.on && looking_1.SEEING.layer !== 'weight' && portrait?.clouds !== undefined && !rush && (0, live_1.drawNebulae)(state, on, w, h, camera, { to: state.systems[visiting], eye: (0, layers_1.eyeOf)(layer, palette), inks: `${layer} ${farGround} ${palette.rose}`, ground: farGround, gone: left <= 0, expose: 1, now: performance.now() / 1000, still, night: (0, faraway_1.nightOf)(faraway_1.farNow.along) });
    const shown = made ? draw_marks_1.NO_CLOUDS : olden;
    if (portrait?.clouds !== undefined && !rush) {
        const colourOfSun = (k) => (k < 0 || (0, sun_now_1.sunHere)(state, k)?.light === 0 || (0, sun_now_1.sunHere)(state, k)?.state === 'ember' || !(0, state_1.sunOn)(state, k, count) || (0, loose_1.gone)(sb, k) || sb.how[k] === powers_1.DWARF ? 0 : sunColour((0, sun_now_1.heatSeen)(state, k, state.systems[k].heat), (state.systems[k].heat * 7.3) % 1));
        // LIVING SKY part 6: the novas in the gas step once a picture (a new galaxy starts them afresh), and those blown since the
        // last start here, in their sun's colour (motion off: no shell, the afterglow at once).
        if (novasHeld.portrait !== portrait || novasHeld.sky !== state)
            Object.assign(novasHeld, { portrait, sky: state, novas: (0, gaslight_1.newNovas)(), at: state.t + state.heldT, flow: { wake: (0, gasflow_1.newWake)(), moving: false } });
        const gasDt = Math.max(0, Math.min(0.25, state.t + state.heldT - novasHeld.at));
        (0, gaslight_1.stepNovas)(novasHeld.novas, gasDt);
        // LIVING SKY part 7: the camera's last places, its wake in the gas (`./gasflow.ts`), once a picture; motion off, none.
        // (OMEGA, time stopped and the camera too: it stands as it is. A place is kept each second even where you hang still, and the air round you breathed with them.)
        const stands = state.features.omega === true && novasHeld.flow.wake.n > 0 && wakeAt.gas === (0, state_1.gasTime)(state) && wakeAt.x === camera.x && wakeAt.y === camera.y && wakeAt.z === camera.z;
        if (!stands)
            (0, gasflow_1.stepWake)(novasHeld.flow.wake, camera.x, camera.y, camera.z, gasDt, !still);
        Object.assign(wakeAt, { gas: (0, state_1.gasTime)(state), x: camera.x, y: camera.y, z: camera.z });
        novasHeld.flow.moving = !still;
        novasHeld.at = state.t + state.heldT;
        for (const b of novasHeld.blown)
            if (b.sky === state) {
                (0, gaslight_1.startNova)(novasHeld.novas, b.x, b.y, b.z, sunColour(state.systems[b.k].heat, (state.systems[b.k].heat * 7.3) % 1), !still);
                const born = [...novasHeld.novas.list, ...novasHeld.novas.waiting].find((nova) => nova.x === b.x && nova.y === b.y && nova.z === b.z);
                if (born !== undefined)
                    novaOf.set(born, b.k);
            }
        if (novasIn !== looking_1.SEEING.layer) {
            novasIn = looking_1.SEEING.layer;
            for (const nova of [...novasHeld.novas.list, ...novasHeld.novas.waiting]) {
                const k = novaOf.get(nova);
                if (k !== undefined)
                    nova.colour = sunColour(state.systems[k].heat, (state.systems[k].heat * 7.3) % 1);
            }
        }
        novasHeld.blown.length = 0;
        // (WEIGHT: no gas is lit, so none is worked out; but a sun blown up in it, and the shell going out, went on all the same.)
        if (looking_1.SEEING.layer === 'weight')
            return unlit();
        // LIVING SKY: and the shells round the suns that have died of the galaxy's age (`./deadshells.ts`; not beside NEBULAE's clouds: they are the old clouds' own make. HOME, whose suns live by no book, has none at all then).
        // (SUNS LIVE AND DIE: the shells of those the book has put out are drawn close by with them, `draw-ends.ts`, and far off by NEBULAE.)
        const gassed = made || (0, sun_now_1.livedBy)(state) !== null ? shown : state.features.omega === true && !starless ? (0, deadshells_1.withShells)(exports.deadSuns, shown, { systems: state.systems, count: universe_1.MOST_SYSTEMS, drawOf: new_stars_1.ageDraw, dwarfs: new_stars_1.AGE_DWARFS, age: state.age, radius: portrait.radius, seed: portrait.field?.seed ?? 0 }) : shown;
        // (Motion off, a picture is the only one there will be: its gas is worked out whole for it, never kept from a view a little way off.)
        // (HEARTH: gone, they are not drawn.)
        if (!f.shut && left > 0)
            (0, nebulae_1.drawClouds)(pixels, w, h, camera, gassed, { thick: 1, palette, colours: (0, looking_1.looking)() === null ? chosen : looking_1.SEEING.layer, ground: farGround, clock: still ? 0 : (0, state_1.gasTime)(state), own: still ? 0 : (0, state_1.ownTime)(state), keep: !still, fade: state.features.omega === true, owner: state, radius: portrait.radius, endCells: portrait.endCells, suns: state.systems, sunColour: colourOfSun, sun: colourOfSun(visiting) === 0 ? null : { ...state.systems[visiting], colour: colourOfSun(visiting) }, sky: grand_1.grand.on ? { x: grand_1.skyX, y: grand_1.skyY, z: grand_1.skyZ, hole: grand_1.grand } : null, novas: novasHeld.novas, flow: shed.flow ? novasHeld.flow : null, samples: shed.samples, soft: made });
        yield;
        // LIVING SKY part 4: the near wisps, the gas you fly through (`./wisps.ts` moves them, `./nebulae.ts` draws them): over the
        // great clouds, under the systems. Where the field's gas is, plus half a great cloud's light; none from outside the galaxy.
        if (portrait.field !== undefined) {
            const field = portrait.field;
            const gasNow = (0, draw_marks_1.shareOf)(values, 'gasShare');
            const gasMost = field.gasMost ?? Infinity;
            const clock = (0, state_1.ownTime)(state);
            const gas = (0, state_1.gasTime)(state);
            const wisps = wispsFor(portrait, field.seed, state);
            yield;
            const heart = state.visit?.heart;
            const nearHeart = heart !== undefined && Math.hypot(heart.x - camera.x, heart.y - camera.y, heart.z - camera.z) < grand_1.ARRIVE_AT * (0, hole_far_1.darkOf)(heart);
            const look = { palette, colours: chosen, suns: state.systems, sunColour: colourOfSun };
            (0, wisps_1.stepWisps)(wisps, {
                camera,
                dt: wisps.last === null ? 0 : clock - wispClock.at,
                drift: wisps.last === null ? 0 : gas - wispClock.gas,
                width: w,
                height: h,
                motion: !still,
                places: (0, skydial_1.wispPlaces)(state.dial),
                share: shed.wisps,
                // (Where the most gas the galaxy has anywhere, with the cloud's light there, is too little for a wisp, the place is not asked.)
                gasAt: (0, wisps_1.nearGas)((x, y, z) => {
                    const light = 0.5 * (0, nebulae_1.cloudLightAt)(shown, x, y, z);
                    return gasMost * gasNow + light <= wisps_1.WISPS.floor ? light : field.at(x, y, z, WISP_FIELD, 'gas').gas * gasNow + light;
                }),
                inkAt: (x, y, z) => (0, nebulae_1.wispInk)(shown, x, y, z, look),
                ...(nearHeart ? { most: 24 } : {}),
                // LIVING SKY part 6: a nova's shell crossing a wisp brightens it and carries it outward.
                shells: (0, gaslight_1.shellsOf)(novasHeld.novas, wispShells),
            });
            wispClock.at = clock;
            wispClock.gas = gas;
            yield;
            // LIVING SKY part 8: round the galaxy's heart the near wisps stream instead of drifting (an unlit galaxy has its own: below).
            const hush = state.features.omega === true && !starless ? drawHeartVeils(state, on, w, h, camera, wisps, { seed: field.seed, clock, gas, still, ground: farGround, white }) : null;
            // (Not beside NEBULAE's clouds: with none of the old ones to light them they were flat dotted discs, and the new ones are the gas you fly through.)
            if (!made && !f.shut && left > 0)
                (0, nebulae_1.drawWisps)(pixels, w, h, camera, wisps, { ground: farGround, clock: still ? 0 : gas, hush });
        }
        if (bare !== null)
            (0, hearth_1.putBack)(pixels, bare, w, left);
    }
    // C8 part 2: the gas falling toward an unlit galaxy's heart (`unlitgas.ts`), over the far stars and under the bodies.
    if (starless && !rush && !exports.unlitOff.on) {
        const unlitHole = state.holes.find((hole) => hole.giant === true);
        // (NIGHT SKY: it draws away with its hole, and is out by half way in: its lines are cells wide however far off, and closed up into a blot.)
        const left = Math.max(0, 1 - 2 * faraway_1.farNow.along);
        const under = left > 0 && left < 1 ? copyOf(pixels) : null;
        if (unlitHole !== undefined && left > 0)
            drawUnlitGas(state, pixels, w, h, awayFrom(unlitHole, camera), unlitHole, heartShare, (0, state_1.gasTime)(state), still, farGround);
        if (under !== null)
            for (let i = 0; i < pixels.length; i += 1)
                if (pixels[i] !== under[i])
                    pixels[i] = (0, engine_1.mix)(under[i] === 0 ? farGround : under[i], pixels[i], left);
    }
    const blooming = bloom_1.BLOOM.on && state.features.omega === true && glow > 0 && airy > 0 && wave < 1;
    if (blooming)
        (0, bloom_1.bloomStart)(w, h);
    draw_lists_1.BLOOM_DOTS.length = 0;
    return { groundNear, groundMs, blooming, clouded: made };
}
