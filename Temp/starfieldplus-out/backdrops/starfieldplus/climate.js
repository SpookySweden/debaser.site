"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RUN = exports.ready = exports.makeWeather = exports.BLOCK = exports.tickAt = exports.offsetOf = exports.STEPS_A_FRAME_OMEGA = exports.STEPS_A_FRAME = exports.WARM = exports.DAY_TURN = exports.CLIMATE_DT = exports.CELLS = exports.LON = exports.LAT = exports.WEATHER = void 0;
exports.conditionsOf = conditionsOf;
exports.ruleGrid = ruleGrid;
exports.stepClimate = stepClimate;
exports.startClimate = startClimate;
exports.stepWeather = stepWeather;
exports.stepSharedWeather = stepSharedWeather;
const layers_1 = require("./layers");
const closeup_1 = require("./closeup");
const turns_1 = require("./turns");
const universe_1 = require("./universe");
/** The gate: off, no climate is kept and no cloud is drawn (the pinned pictures predate it). */
exports.WEATHER = { on: true };
/** The grid: rows of latitude (south pole to north) by columns of longitude round the ground. */
exports.LAT = 16;
exports.LON = 32;
exports.CELLS = exports.LAT * exports.LON;
/** One step of the weather: this many seconds of the sky's clock. */
exports.CLIMATE_DT = 0.1;
/** A world with no body of its own (past the list) turns under its sun this fast (radians a second of the clock). */
exports.DAY_TURN = 0.08;
/** Steps a new grid runs from the conditions rule before it is shown. */
exports.WARM = 1000;
/** Steps all the grids may take in one frame together (a new grid catches up over a few frames). */
exports.STEPS_A_FRAME = 24;
/** OMEGA's: its first seconds at a system are drawn with more going on (its weather shows a second or two later). */
exports.STEPS_A_FRAME_OMEGA = 8;
/** Air this thick (a share of the radius) or thicker counts as thick as any (as `air.ts` fills its sky). */
const AIR_FULL = 0.017;
const conditionsFor = new WeakMap();
/** Below this on the patch map is sea (the sky draws its dark patches under 0.46). */
const SEA = 0.42;
/**
 * A planet's own conditions (null for one with no air, or none such). Made once and kept, and made again when an EDIT on the
 * rails changes its air, its kind, its distance out or its sun's heat (read from the sky's own body list, `layers.ts`'s, the
 * one EDIT writes). Its turning follows live (`turnedNow`).
 */
function conditionsOf(systems, system, planet) {
    let made = conditionsFor.get(systems);
    if (made === undefined)
        conditionsFor.set(systems, (made = new Map()));
    const key = system * 16 + planet;
    const sys = systems[system];
    const body = (0, layers_1.bodiesOf)(systems)[system]?.bodies.find((one) => one.planet === planet && one.moon === -1);
    const kept = made.get(key);
    if (kept !== undefined && (body === undefined || (kept.air === body.air && kept.kind === body.kind && kept.starDistance === body.starDistance && kept.heat === sys?.heat)))
        return turnedNow(kept.c);
    const orbit = sys?.planets[planet];
    let c = null;
    if (orbit !== undefined && body !== undefined && body.air > 0) {
        const gas = body.kind === 'gas';
        const thick = Math.min(1, body.air / AIR_FULL);
        // A hotter sun gives more light; light falls off with the square of the distance (a planet 6 out round a middling sun: 1).
        const light = Math.min(3, Math.max(0.08, (0.45 + 1.1 * sys.heat) * (6 / body.starDistance) ** 2));
        const ground = new Float32Array(exports.CELLS);
        for (let j = 0; j < exports.LAT; j += 1) {
            for (let i = 0; i < exports.LON; i += 1) {
                // The ground the sky draws under this cell (its turn lined up with the sun's, as `cloudDisc` lines the weather up).
                ground[j * exports.LON + i] = gas ? 1 : (0, closeup_1.groundAt)(key + 1, (i + 0.5) * D_LON + Math.PI / 2, -Math.PI / 2 + ((j + 0.5) * Math.PI) / exports.LAT) < SEA ? 1 : 0.3;
            }
        }
        c = { thick, light, spin: body.spin, axis: body.axis, gas, orbit, ground, jet: body.spin * (gas ? 2.2 : 0.8 * thick), systems, system, planet };
    }
    made.set(key, { c, air: body?.air ?? 0, kind: body?.kind ?? '', starDistance: body?.starDistance ?? 0, heat: sys?.heat ?? 0 });
    return turnedNow(c);
}
/** TURNS T5 (EDIT, live): its turning as now, so its wind belts and bends follow SPIN and AXIS (numbers only: free). */
function turnedNow(c) {
    const live = c === null ? undefined : (0, turns_1.turnBody)(c.systems, c.system, c.planet);
    if (c !== null && live !== undefined && (live.spin !== c.spin || live.axis !== c.axis)) {
        c.spin = live.spin;
        c.axis = live.axis;
        c.jet = live.spin * (c.gas ? 2.2 : 0.8 * c.thick);
    }
    return c;
}
// Per row: latitude's sine and cosine (the cosine kept off zero near the poles for the east-west steps).
const ROW_SIN = new Float32Array(exports.LAT);
const ROW_COS = new Float32Array(exports.LAT);
for (let j = 0; j < exports.LAT; j += 1) {
    const lat = -Math.PI / 2 + ((j + 0.5) * Math.PI) / exports.LAT;
    ROW_SIN[j] = Math.sin(lat);
    ROW_COS[j] = Math.cos(lat);
}
const D_LON = (Math.PI * 2) / exports.LON;
const D_LAT = Math.PI / exports.LAT;
const COS_LEAST = 0.35;
/** How much water air this warm (the planet's own heat, 1 its noon) can hold before it condenses: warmer holds much more. */
const holdsOf = (heat) => 0.3 * Math.exp(2 * (heat - 0.5));
// Read from a table (the step asks three times a cell): heat from -0.5 to 2.5 in 600 steps, held at the ends.
const HOLDS = Float32Array.from({ length: 601 }, (_, n) => holdsOf(-0.5 + n / 200));
const holds = (heat) => {
    const at = (heat + 0.5) * 200;
    if (at <= 0)
        return HOLDS[0];
    if (at >= 600)
        return HOLDS[600];
    const n = at | 0;
    return HOLDS[n] + (HOLDS[n + 1] - HOLDS[n]) * (at - n);
};
// The weather's own numbers: how hard warmer air pulls the wind, how the ground slows it, its top speed (radians a second),
// how fast water comes off the ground, how hard winds meeting wring water out, how much winds meeting tower cloud up, and how
// much they make a storm.
const PULL = 0.6;
const DRAG = 0.25;
const FASTEST = 0.6;
const EVAPORATE = 0.25;
const LIFT = 0.6;
const TOWER = 1.5;
const STORMY = 2;
// How hard winds must meet before the cloud they push up is a storm (lift * STORMY past this).
const STORM_FROM = 0.35;
/** Water off the ground stops when the air is this full: only cooling or lifting fills it the rest of the way. */
const DAMP = 0.75;
/** How hard (a share a second) the full weather is pulled back toward the conditions rule. */
const HOLD = 0.8;
const where = { x: 0, y: 0, z: 0 };
/** The universe's own frame as a facing frame (x right, y down, z away): the frame `planetFrame` hands back is then the world's. */
const FACE = { rx: 1, ry: 0, rz: 0, ux: 0, uy: 1, uz: 0, fx: 0, fy: 0, fz: 1 };
const FRAME = new Float64Array(9);
/**
 * The sun over the ground at clock `time`: its longitude, latitude, the light's strength there (its distance now), and which
 * way it goes round over the ground (1 toward greater longitudes, -1 toward smaller). TURNS T6: read from the world's own
 * turning (`turns.ts`, as the globe draws its ground and its sun), so each world's weather keeps its own day, its own way round,
 * and its season from where its axis truly leans; a world keeping one face to its sun keeps its sun where it is.
 */
function sunOf(c, time) {
    // The year keeps the same clock: where the planet is on its orbit gives its season and how near its sun it is.
    (0, universe_1.placeOnOrbit)(c.orbit, time, where);
    const away = Math.hypot(where.x, where.y, where.z) || c.orbit.a;
    (0, turns_1.planetFrame)(FRAME, 0, c.systems, c.system, c.planet, time, time, FACE, exports.DAY_TURN);
    // Toward its sun, in the facing frame (y down), then on the ground's own axes.
    const [sx, sy, sz] = [-where.x / away, where.y / away, -where.z / away];
    const x = FRAME[0] * sx + FRAME[1] * sy + FRAME[2] * sz;
    const y = FRAME[3] * sx + FRAME[4] * sy + FRAME[5] * sz;
    const z = FRAME[6] * sx + FRAME[7] * sy + FRAME[8] * sz;
    const at = Math.atan2(z, x);
    const north = Math.asin(y < -1 ? -1 : y > 1 ? 1 : y);
    // The ground turning past its sun carries the sun the other way over it: a world turning faster than it goes round sees it
    // go toward smaller longitudes.
    const body = (0, turns_1.turnBody)(c.systems, c.system, c.planet);
    const way = body === undefined ? -1 : body.locked === true ? 1 : body.spin > c.orbit.n ? -1 : 1;
    return [at < 0 ? at + Math.PI * 2 : at, north, c.light * (c.orbit.a / away) ** 2, way];
}
/**
 * How much the conditions alone cloud a cell: the night side and the dawn (air cooled through the night is nearly full), the
 * warm belt under the sun in the afternoon (wet air rising), the storm belts a spin makes; less round a cold far planet, thin
 * where the air is thin.
 */
function ruleCloud(c, j, i, sunAt, sunNorth, light, way) {
    const lat = -Math.PI / 2 + ((j + 0.5) * Math.PI) / exports.LAT;
    const lon = (i + 0.5) * D_LON;
    // Positive: the ground has had the sun (afternoon, evening); negative: it is coming (night's end, morning). The sun goes
    // round `way` (TURNS T6: on most worlds toward smaller longitudes, the ground turning past it).
    const fromSun = way * Math.atan2(Math.sin(sunAt - lon), Math.cos(sunAt - lon));
    const belt = Math.exp(-(((lat - sunNorth) / 0.3) ** 2)) * Math.max(0, Math.cos(fromSun - 0.6));
    const night = Math.max(0, -Math.cos(fromSun + 0.5)) * 0.8;
    const bends = 1 + c.spin * 9;
    const track = Math.max(0, Math.cos(lat * bends * 2)) * Math.min(1, Math.abs(lat) * 2) * 0.35;
    const strength = Math.sqrt(Math.min(1.5, light));
    return Math.min(1, (0.2 + 0.8 * c.thick) * Math.min(1, strength * (belt + night + track)));
}
/** A grid of the conditions rule alone at clock `time` (no stepping): what a planet without a full climate shows. */
function ruleGrid(c, time, into) {
    const grid = into ?? blank();
    const [sunAt, sunNorth, light, way] = sunOf(c, time);
    grid.sunAt = sunAt;
    grid.sunNorth = sunNorth;
    for (let j = 0; j < exports.LAT; j += 1) {
        for (let i = 0; i < exports.LON; i += 1) {
            const k = j * exports.LON + i;
            const lon = (i + 0.5) * D_LON;
            const lit = ROW_SIN[j] * Math.sin(sunNorth) + ROW_COS[j] * Math.cos(sunNorth) * Math.cos(lon - sunAt);
            const heat = 0.2 * c.thick + Math.max(0, lit) * (1 - 0.3 * c.thick);
            grid.heat[k] = heat;
            grid.east[k] = 0;
            grid.north[k] = 0;
            grid.wet[k] = holds(heat) * 0.8;
            grid.cloud[k] = ruleCloud(c, j, i, sunAt, sunNorth, light, way);
            grid.storm[k] = 0;
        }
    }
    return grid;
}
function blank() {
    const f = () => new Float32Array(exports.CELLS);
    return { tick: 0, heat: f(), east: f(), north: f(), wet: f(), cloud: f(), storm: f(), sunAt: 0, sunNorth: 0 };
}
// Scratch for a step (one grid at a time).
const nextHeat = new Float32Array(exports.CELLS);
const nextWet = new Float32Array(exports.CELLS);
const meet = new Float32Array(exports.CELLS);
const rawMeet = new Float32Array(exports.CELLS);
const colCos = new Float32Array(exports.LON);
const rowJet = new Float32Array(exports.LAT);
const rowMean = new Float32Array(exports.LAT);
/** What was carried to a cell: the heat and the water at a latitude row and longitude column given as fractions (wrapping round, held at the poles). */
const carried = { heat: 0, wet: 0 };
function sampleBoth(heat, wet, row, col) {
    const r = row < 0 ? 0 : row > exports.LAT - 1 ? exports.LAT - 1 : row;
    const r0 = r | 0;
    const r1 = r0 + 1 < exports.LAT ? r0 + 1 : r0;
    const fr = r - r0;
    const whole = Math.floor(col);
    const fc = col - whole;
    // A step moves at most a few cells, so one wrap either way is enough.
    let c0 = whole;
    while (c0 < 0)
        c0 += exports.LON;
    while (c0 >= exports.LON)
        c0 -= exports.LON;
    const c1 = c0 + 1 === exports.LON ? 0 : c0 + 1;
    const [a, b, c, d] = [r0 * exports.LON + c0, r0 * exports.LON + c1, r1 * exports.LON + c0, r1 * exports.LON + c1];
    carried.heat = (heat[a] * (1 - fc) + heat[b] * fc) * (1 - fr) + (heat[c] * (1 - fc) + heat[d] * fc) * fr;
    carried.wet = (wet[a] * (1 - fc) + wet[b] * fc) * (1 - fr) + (wet[c] * (1 - fc) + wet[d] * fc) * fr;
}
/** One step of the weather on a grid, under conditions `c`, taking it to `grid.tick + 1`. */
function stepClimate(grid, c, offset) {
    grid.tick += 1;
    const time = grid.tick * exports.CLIMATE_DT - offset;
    const [sunAt, sunNorth, light] = sunOf(c, time);
    grid.sunAt = sunAt;
    grid.sunNorth = sunNorth;
    const { heat, east, north, wet, cloud, storm } = grid;
    const thick = c.thick;
    // Thicker air: slower to warm and cool, carries heat farther, holds more water.
    const settle = 1 / (3 + 20 * thick);
    const spread = 0.004 + 0.02 * thick;
    const bend = c.spin * 6;
    // Livelier round a nearer or hotter sun.
    const pull = PULL * (0.5 + 0.5 * Math.min(1.5, light));
    const sunS = Math.sin(sunNorth);
    const sunC = Math.cos(sunNorth);
    const dt = exports.CLIMATE_DT;
    // Per column, how far round from under the sun; per row, the jet carrying the weather round (alternating east and west in
    // bands, more bands the faster the spin).
    for (let i = 0; i < exports.LON; i += 1)
        colCos[i] = Math.cos((i + 0.5) * D_LON - sunAt);
    const bands = 1 + c.spin * 9;
    for (let j = 0; j < exports.LAT; j += 1)
        rowJet[j] = c.jet * Math.cos(Math.asin(ROW_SIN[j]) * bands * 2);
    // Per row, the sun's light averaged round the day: the water in the air follows the day's average warmth, not the hour's.
    for (let j = 0; j < exports.LAT; j += 1) {
        let sum = 0;
        for (let i = 0; i < exports.LON; i += 1)
            sum += Math.max(0, ROW_SIN[j] * sunS + ROW_COS[j] * sunC * colCos[i]);
        rowMean[j] = sum / exports.LON;
    }
    // Winds: pulled toward warmer air, bent by the spin, slowed by the ground.
    for (let j = 0; j < exports.LAT; j += 1) {
        const cos = Math.max(COS_LEAST, ROW_COS[j]);
        const turn = bend * ROW_SIN[j] * dt;
        const ct = Math.cos(turn);
        const st = Math.sin(turn);
        for (let i = 0; i < exports.LON; i += 1) {
            const k = j * exports.LON + i;
            const e = heat[j * exports.LON + (i + 1 === exports.LON ? 0 : i + 1)] - heat[j * exports.LON + (i === 0 ? exports.LON - 1 : i - 1)];
            const n = (j + 1 < exports.LAT ? heat[k + exports.LON] : heat[k]) - (j > 0 ? heat[k - exports.LON] : heat[k]);
            const u0 = east[k] + dt * ((pull * e) / (2 * D_LON * cos) - DRAG * east[k]);
            const v0 = north[k] + dt * ((pull * n) / (2 * D_LAT) - DRAG * north[k]);
            let u = u0 * ct + v0 * st;
            let v = v0 * ct - u0 * st;
            const speed = Math.sqrt(u * u + v * v);
            if (speed > FASTEST) {
                u *= FASTEST / speed;
                v *= FASTEST / speed;
            }
            east[k] = u;
            north[k] = v;
        }
    }
    // Where winds meet (air pushed up) or part.
    for (let j = 0; j < exports.LAT; j += 1) {
        const cos = Math.max(COS_LEAST, ROW_COS[j]);
        for (let i = 0; i < exports.LON; i += 1) {
            const k = j * exports.LON + i;
            const du = east[j * exports.LON + (i + 1 === exports.LON ? 0 : i + 1)] - east[j * exports.LON + (i === 0 ? exports.LON - 1 : i - 1)];
            const dv = (j + 1 < exports.LAT ? north[k + exports.LON] : 0) - (j > 0 ? north[k - exports.LON] : 0);
            rawMeet[k] = -(du / (2 * D_LON * cos) + dv / (2 * D_LAT));
        }
    }
    // Smoothed over the cells round it: air is pushed up over a stretch, not one cell at a time.
    for (let j = 0; j < exports.LAT; j += 1) {
        for (let i = 0; i < exports.LON; i += 1) {
            const k = j * exports.LON + i;
            const round = rawMeet[j * exports.LON + (i + 1 === exports.LON ? 0 : i + 1)] + rawMeet[j * exports.LON + (i === 0 ? exports.LON - 1 : i - 1)] + (j + 1 < exports.LAT ? rawMeet[k + exports.LON] : rawMeet[k]) + (j > 0 ? rawMeet[k - exports.LON] : rawMeet[k]);
            meet[k] = 0.5 * rawMeet[k] + 0.125 * round;
        }
    }
    // A planet nearer its sun (or round a hotter one) has more water in its air and livelier weather; a cold far one, less.
    const strength = Math.sqrt(Math.min(1.5, light));
    const thin = 0.2 + 0.8 * thick;
    // Heat and water carried on the wind (each cell takes what was upwind of it), then warmed, wetted and wrung out.
    for (let j = 0; j < exports.LAT; j += 1) {
        const cos = Math.max(COS_LEAST, ROW_COS[j]);
        for (let i = 0; i < exports.LON; i += 1) {
            const k = j * exports.LON + i;
            const row = j - (north[k] * dt) / D_LAT;
            const col = i - ((east[k] + rowJet[j]) * dt) / (D_LON * cos);
            sampleBoth(heat, wet, row, col);
            let h = carried.heat;
            let q = carried.wet;
            const lit = Math.max(0, ROW_SIN[j] * sunS + ROW_COS[j] * sunC * colCos[i]);
            // Warmed by the sun through the cloud, cooled toward the cold of space (dry land faster than sea); heat spreads to the
            // cells round it. (Heat is the planet's own: 1 is as warm as its noon gets.)
            const wetness = c.ground[k];
            const quick = wetness < 1 ? settle * 1.6 : settle;
            const round = heat[j * exports.LON + (i + 1 === exports.LON ? 0 : i + 1)] + heat[j * exports.LON + (i === 0 ? exports.LON - 1 : i - 1)] + (j + 1 < exports.LAT ? heat[k + exports.LON] : heat[k]) + (j > 0 ? heat[k - exports.LON] : heat[k]) - 4 * heat[k];
            h += dt * (quick * 4 * (lit * (1 - 0.35 * cloud[k]) - h) + spread * round * 10);
            // Water comes off the ground, more where the sun is on it (gas worlds: wet all over), up to what the air holds.
            const most = holds(h);
            q += dt * EVAPORATE * wetness * strength * (0.3 + lit) * Math.max(0, DAMP - q / most);
            // Wrung out as rain: what is over what the air holds (air cooling), and what winds meeting push up.
            const lift = Math.max(0, meet[k]);
            const rain = Math.max(0, q - most) * 0.5 + dt * LIFT * lift * q;
            q -= rain;
            // Condensing warms the air a little (storms feed themselves).
            h += rain * 0.05;
            // Held to what the conditions alone give (Luke's "Combination of 1 and 3"): the full weather wanders, but is pulled back
            // toward the rule's heat and water, so it never drifts from the planet's conditions and forgets where it started.
            const ruled = 0.2 * thick + lit * (1 - 0.3 * thick);
            h += dt * HOLD * (ruled - h);
            // Water is held to what the day's average warmth there holds (halfway to the hour's): the air cools by night faster than
            // it dries, so it fills toward dawn and cloud forms; the afternoon's warmth leaves it room, so it clears but for towers.
            const usual = 0.2 * thick + rowMean[j] * (1 - 0.3 * thick);
            q += dt * HOLD * (holds(0.5 * (ruled + usual)) * DAMP - q);
            // Cloud is where the air is nearly full of water (cooling air: the night side, the dawn, the poles), and towers where
            // winds meeting push wet air up; thin air makes thin cloud. A storm: strong lifting in nearly full air.
            const full = q / holds(h);
            const cover = Math.min(1, Math.max(0, (full - 0.85) / 0.25));
            // Towers need warm air under them: the afternoon tropics boil up, the cold high latitudes hardly at all.
            const tower = Math.min(1, lift * TOWER) * Math.min(1, full / 0.8) * Math.min(1, h * 1.5);
            nextHeat[k] = Math.max(0, h);
            nextWet[k] = Math.max(0, q);
            cloud[k] = Math.min(1, cover * cover * (3 - 2 * cover) * thin + tower);
            storm[k] = Math.min(1, Math.max(0, lift * STORMY - STORM_FROM) * Math.min(1, Math.max(0, (full - 0.45) / 0.3))) * thin * Math.min(1, h * 1.5);
        }
    }
    heat.set(nextHeat);
    wet.set(nextWet);
}
/**
 * A grid for conditions `c`, to be shown at step `tick`: started from the rule at least `WARM` steps before, at a whole
 * multiple of `WARM` (so every visit begun within the same stretch starts from the very same grid, and the weather of one
 * begun earlier has long forgotten its start). Not yet stepped: `stepWeather` catches it up.
 */
function startClimate(c, tick, offset) {
    const from = (Math.floor(tick / exports.WARM) - 1) * exports.WARM;
    const grid = ruleGrid(c, from * exports.CLIMATE_DT - offset);
    grid.tick = from;
    return grid;
}
/** Each planet's steps fall on a frame of their own: planet `p` steps this far into each `CLIMATE_DT`. */
const offsetOf = (planet) => ((planet % 6) / 6) * exports.CLIMATE_DT;
exports.offsetOf = offsetOf;
/** The step a planet's grid should have reached at clock `time`. */
const tickAt = (time, offset) => Math.floor((time + offset) / exports.CLIMATE_DT + 1e-9);
exports.tickAt = tickAt;
/** Steps between two kept states (a whole share of `WARM`, so every run passes through the same ones). */
exports.BLOCK = 50;
/** A grid this many steps from its start has forgotten it (to a thousandth of cover): what it is from then on is kept. */
const SETTLED = 600;
/** The most states kept behind the clock: 140 seconds of it at TIME 1. */
const KEPT = 28;
/** Going back, the steps a planet may take in a frame beyond what it needs now (the block before, the run from further back). */
const AHEAD = 4;
const makeWeather = () => ({ system: -1, grids: new Map(), past: new Map() });
exports.makeWeather = makeWeather;
/** One grid's whole state put into another. */
function copyClimate(from, into) {
    for (const field of ['heat', 'east', 'north', 'wet', 'cloud', 'storm'])
        into[field].set(from[field]);
    into.tick = from.tick;
    into.sunAt = from.sunAt;
    into.sunNorth = from.sunNorth;
    return into;
}
const makeReel = () => ({ block: NaN, made: 0, steps: [] });
const makePast = (began) => ({ back: false, began, keys: new Map(), reel: makeReel(), next: makeReel(), run: null, runTo: 0 });
/** Keeps a grid's state when it stands on a block's first step and has forgotten its start (`began`). */
function keepKey(past, grid, began) {
    if (grid.tick % exports.BLOCK !== 0 || grid.tick - began < SETTLED)
        return;
    const block = grid.tick / exports.BLOCK;
    if (!past.keys.has(block))
        past.keys.set(block, copyClimate(grid, blank()));
}
/** Works `reel` out from its block's key, up to step `to` of it, in at most `most` steps. Returns the steps taken. */
function fillReel(reel, key, block, to, c, offset, most) {
    var _a, _b, _c;
    if (reel.block !== block) {
        reel.block = block;
        reel.made = 1;
        copyClimate(key, ((_a = reel.steps)[0] ?? (_a[0] = blank())));
    }
    let taken = 0;
    while (reel.made <= to && taken < most) {
        const step = copyClimate(reel.steps[reel.made - 1], ((_b = reel.steps)[_c = reel.made] ?? (_b[_c] = blank())));
        stepClimate(step, c, offset);
        reel.made += 1;
        taken += 1;
    }
    return taken;
}
/** The run that fills in the weather before the oldest key, on by at most `most` steps. Returns the steps taken. */
function runOn(past, c, offset, upTo, most) {
    if (past.run === null) {
        past.run = startClimate(c, upTo * exports.BLOCK, offset);
        past.began = past.run.tick;
        past.runTo = upTo * exports.BLOCK;
    }
    const run = past.run;
    let taken = 0;
    while (run.tick < past.runTo && taken < most) {
        stepClimate(run, c, offset);
        keepKey(past, run, past.began);
        taken += 1;
    }
    if (run.tick >= past.runTo)
        past.run = null;
    return taken;
}
/**
 * BACKWARDS: `grid` taken back to step `due`, which it has been through before (or would have). At most `most` steps; until
 * there are enough of them the grid holds where it is. Returns the steps taken.
 */
function unwind(past, grid, c, offset, due, most) {
    const block = Math.floor(due / exports.BLOCK);
    for (const key of past.keys.keys())
        if (key > block + 1)
            past.keys.delete(key);
    if (past.reel.block !== block && past.next.block === block)
        [past.reel, past.next] = [past.next, past.reel];
    let left = most;
    // What is due now, first: as many steps as it takes.
    if (!past.keys.has(block))
        left -= runOn(past, c, offset, block, left);
    const key = past.keys.get(block);
    if (key !== undefined) {
        const at = due - block * exports.BLOCK;
        left -= fillReel(past.reel, key, block, at, c, offset, left);
        if (past.reel.made > at)
            copyClimate(past.reel.steps[at], grid);
    }
    // Then, a few a frame, the block before it and the weather from before the oldest key.
    let ahead = Math.min(AHEAD, left);
    const before = past.keys.get(block - 1);
    if (before !== undefined)
        ahead -= fillReel(past.next, before, block - 1, exports.BLOCK - 1, c, offset, ahead);
    let oldest = block;
    while (past.keys.has(oldest - 1))
        oldest -= 1;
    if (ahead > 0 && (past.run !== null || block - oldest < exports.WARM / exports.BLOCK))
        ahead -= runOn(past, c, offset, oldest - 1, ahead);
    return most - left + (Math.min(AHEAD, left) - ahead);
}
/**
 * Keeps the system visited's grids up to the clock, forward or back: every planet of it with air gets a grid (the planet
 * followed first), warmed up from the rule, all stepping together at most `most` steps a frame. Leaving the system drops them.
 */
function stepWeather(weather, systems, system, followed, time, most = exports.STEPS_A_FRAME) {
    if (system !== weather.system) {
        weather.grids.clear();
        weather.past.clear();
        weather.system = system;
    }
    if (system < 0)
        return;
    const planets = systems[system]?.planets.length ?? 0;
    let budget = most;
    const order = [];
    if (followed >= 0 && followed < planets)
        order.push(followed);
    for (let p = 0; p < planets; p += 1)
        if (p !== followed)
            order.push(p);
    for (const p of order) {
        const c = conditionsOf(systems, system, p);
        const key = system * 16 + p;
        // (BODY EDITOR, caches: a world an EDIT left with no air has no weather; its grid goes.)
        if (c === null) {
            weather.grids.delete(key);
            weather.past.delete(key);
            continue;
        }
        const offset = (0, exports.offsetOf)(p);
        const due = (0, exports.tickAt)(time, offset);
        let grid = weather.grids.get(key);
        let past = weather.past.get(key);
        // New, or so far behind (or ahead) that catching up would take longer than starting again.
        if (grid === undefined || past === undefined || Math.abs(due - grid.tick) > 2 * exports.WARM) {
            if (grid === undefined || Math.abs(due - grid.tick) > 2 * exports.WARM)
                weather.grids.set(key, (grid = startClimate(c, due, offset)));
            weather.past.set(key, (past = makePast(grid.tick)));
        }
        if (grid.tick > due)
            past.back = true;
        // (Going on again after going back: what was made ready for going further back is let go.)
        else if (grid.tick < due && past.back)
            Object.assign(past, { back: false, run: null, reel: makeReel(), next: makeReel() });
        // (Between two steps back too: it makes the next ones ready.)
        if (past.back) {
            budget -= unwind(past, grid, c, offset, due, budget);
            continue;
        }
        while (grid.tick < due && budget > 0) {
            stepClimate(grid, c, offset);
            budget -= 1;
            if (grid.tick % exports.BLOCK !== 0)
                continue;
            keepKey(past, grid, past.began);
            past.keys.delete(grid.tick / exports.BLOCK - KEPT);
        }
    }
}
/** Shown yet: a grid that has caught up with the clock (until then the planet shows the rule). */
const ready = (grid, time, planet) => {
    if (grid === undefined)
        return false;
    const ahead = grid.tick - (0, exports.tickAt)(time, (0, exports.offsetOf)(planet));
    return ahead >= -1 && ahead <= STALE;
};
exports.ready = ready;
/*
 * ONE WORLD CLOCK (OMEGA; docs/lanes/one-world-clock): the same clouds for everybody at the same world time, forwards and back.
 * Some worlds' weather never forgets where it started (measured: 1 world in 10 still differs after 600 steps, a few after 3,000), so
 * a grid begun when you came could never agree with one begun before. World time is cut into stretches of RUN.serves steps and each
 * has ONE run of the weather, begun from the conditions rule at a fixed mark RUN.warm steps before it; in a stretch's last RUN.mix
 * steps the next one's run comes in over it. So the clouds at a step are a plain function of the step, and no turn from one run to
 * the next is a jump. A run keeps a copy of itself every RUN.mark steps; time run back works out the few steps after the mark
 * before, a block at a time, and never the whole warm-up again.
 */
exports.RUN = { serves: 1000, warm: 500, mix: 100, mark: 20, before: 300 };
/** A grid ahead of the clock by no more than this is still shown (time running back, its earlier clouds being worked out). */
const STALE = 200;
const copyOf = (g) => ({ tick: g.tick, heat: g.heat.slice(), east: g.east.slice(), north: g.north.slice(), wet: g.wet.slice(), cloud: g.cloud.slice(), storm: g.storm.slice(), sunAt: g.sunAt, sunNorth: g.sunNorth });
function newRun(c, n, offset) {
    const from = n * exports.RUN.serves - exports.RUN.warm;
    const head = ruleGrid(c, from * exports.CLIMATE_DT - offset);
    head.tick = from;
    return { n, head, c, spin: c.spin, axis: c.axis, marks: new Map([[from, copyOf(head)]]), blocks: [] };
}
/** The run's grid at step `tick`, if it is there to be had. */
function gridAt(run, tick) {
    if (run.head.tick === tick)
        return run.head;
    const at = Math.floor(tick / exports.RUN.mark) * exports.RUN.mark;
    return run.marks.get(tick) ?? run.blocks.find((block) => block.at === at)?.steps[tick - at];
}
/** One step of work toward having step `tick`; false: it is there already. */
function workToward(run, tick, offset) {
    if (gridAt(run, tick) !== undefined)
        return false;
    const { head, c } = run;
    if (tick > head.tick) {
        stepClimate(head, c, offset);
        if (head.tick % exports.RUN.mark === 0)
            run.marks.set(head.tick, copyOf(head));
        return true;
    }
    const at = Math.floor(tick / exports.RUN.mark) * exports.RUN.mark;
    let block = run.blocks.find((each) => each.at === at);
    if (block === undefined) {
        // (An EDIT took its past: `runOf` begins it again when time is there.)
        const mark = run.marks.get(at);
        if (mark === undefined)
            return false;
        block = { at, steps: [mark] };
        run.blocks.push(block);
        if (run.blocks.length > 2)
            run.blocks.shift();
    }
    const next = copyOf(block.steps[block.steps.length - 1]);
    stepClimate(next, c, offset);
    block.steps.push(next);
    return true;
}
/** Run `n` of a planet, made if need be. One whose world an EDIT has changed goes on from where it is, under the new conditions, its past gone. */
function runOf(runs, c, n, tick, offset) {
    let run = runs.find((each) => each.n === n);
    if (run !== undefined && (run.c !== c || run.spin !== c.spin || run.axis !== c.axis)) {
        Object.assign(run, { c, spin: c.spin, axis: c.axis, blocks: [] });
        run.marks.clear();
    }
    // (Asked for a step from before what it still knows: from its mark again.)
    if (run !== undefined && tick < run.head.tick && gridAt(run, tick) === undefined && !run.marks.has(Math.floor(tick / exports.RUN.mark) * exports.RUN.mark)) {
        runs.splice(runs.indexOf(run), 1);
        run = undefined;
    }
    if (run === undefined)
        runs.push((run = newRun(c, n, offset)));
    return run;
}
/** Two runs' grids at one step, `u` of the way from `a` to `b`. */
function mixed(a, b, u, into) {
    for (const key of ['heat', 'east', 'north', 'wet', 'cloud', 'storm']) {
        const [x, y, to] = [a[key], b[key], into[key]];
        for (let k = 0; k < exports.CELLS; k += 1)
            to[k] = x[k] + (y[k] - x[k]) * u;
    }
    [into.tick, into.sunAt, into.sunNorth] = [a.tick, a.sunAt, a.sunNorth];
    return into;
}
/** OMEGA's `stepWeather`: at most `most` steps in all, the planet followed first; `back`: world time runs back, so the stretch before is got ready. */
function stepSharedWeather(weather, systems, system, followed, time, most, back) {
    if (weather.held === true)
        return;
    const all = (weather.runs ?? (weather.runs = new Map()));
    if (system !== weather.system) {
        weather.grids.clear();
        all.clear();
        weather.system = system;
    }
    if (system < 0)
        return;
    const planets = systems[system]?.planets.length ?? 0;
    let budget = most;
    const work = (run, tick, offset) => {
        while (budget > 0 && workToward(run, tick, offset))
            budget -= 1;
        return gridAt(run, tick) !== undefined;
    };
    const later = [];
    const order = Array.from({ length: planets }, (_, p) => p).sort((a, b) => Number(b === followed) - Number(a === followed));
    for (const p of order) {
        const key = system * 16 + p;
        const c = conditionsOf(systems, system, p);
        if (c === null) {
            weather.grids.delete(key);
            all.delete(key);
            continue;
        }
        const offset = (0, exports.offsetOf)(p);
        const due = (0, exports.tickAt)(time, offset);
        const n = Math.floor(due / exports.RUN.serves);
        let runs = all.get(key);
        if (runs === undefined)
            all.set(key, (runs = []));
        // (Kept: this stretch's run, the next's once it is on its way, and the one before's while time may yet go back into it.)
        for (let i = runs.length - 1; i >= 0; i -= 1)
            if (runs[i].n > n + 1 || runs[i].n < n - 1 || (runs[i].n === n - 1 && !back && due - n * exports.RUN.serves > exports.RUN.before))
                runs.splice(i, 1);
        const run = runOf(runs, c, n, due, offset);
        const u = (due - (n + 1) * exports.RUN.serves + exports.RUN.mix) / exports.RUN.mix;
        let there = work(run, due, offset);
        if (u > 0) {
            const next = runOf(runs, c, n + 1, due, offset);
            there = work(next, due, offset) && there;
            if (there) {
                const kept = weather.grids.get(key);
                weather.grids.set(key, mixed(gridAt(run, due), gridAt(next, due), u * u * (3 - 2 * u), kept !== undefined && MIXED.has(kept) ? kept : mixing()));
            } // (Not there yet: clouds already shown go on as they are, one run's alone; come in the middle of a mix, there are none until both are.)
        }
        else {
            if (there)
                weather.grids.set(key, gridAt(run, due));
            if (!back && due > (n + 1) * exports.RUN.serves - exports.RUN.warm)
                later.push([runOf(runs, c, n + 1, due, offset), due, offset]);
        }
        if (back) {
            // The block below this one, and once the stretch's start is near, the whole of the run before it.
            const below = Math.floor(due / exports.RUN.mark) * exports.RUN.mark - 1;
            if (below >= n * exports.RUN.serves)
                later.push([run, below, offset]);
            if (due - n * exports.RUN.serves < exports.RUN.before) {
                const before = runOf(runs, c, n - 1, Math.min(below, n * exports.RUN.serves - 1), offset);
                later.push([before, n * exports.RUN.serves - 1, offset]);
            }
        }
    }
    for (const [run, tick, offset] of later)
        work(run, tick, offset);
}
/** The grids that are two runs mixed (written over from step to step; a run's own grid never is). */
const MIXED = new WeakSet();
function mixing() {
    const grid = blank();
    MIXED.add(grid);
    return grid;
}
