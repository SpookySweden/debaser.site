"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.canBurn = exports.landFor = void 0;
exports.grownLand = grownLand;
exports.rainOf = rainOf;
exports.windOf = windOf;
exports.grownSkies = grownSkies;
/**
 * FIRE AND TIME, its ground: a grown world (`life.ts`, `water.ts`) as the cells a fire runs on (`fire.ts` `Page`), read a block of 16 x 16 at a time and only
 * where a fire comes. Baking the tiles for it would take five seconds a country; this takes a few hundredths.
 *   kinds, damp, heights   every eighth cell, by the very functions a tile is baked with (its samples lie on the same places), and between them by whole numbers;
 *                          where burnable ground meets bare ground, every fourth cell
 *   the sea                each cell for itself where the ground is near the sea's height
 *   rivers and brooks      by how far each cell lies from their lines, all that a level 11 tile draws: a cell the drawn water runs through is water, however narrow it is
 * What comes out is whole numbers; what goes in are the ground's own.
 */
const biome_1 = require("../biome");
const planet_1 = require("../planet");
const rivers_1 = require("../rivers");
const subrivers_1 = require("../subrivers");
const noise_1 = require("../noise");
const tiles_1 = require("../tiles");
const fire_1 = require("./fire");
const water_1 = require("./water");
/** LAND GROWN BY RAIN, in the thread that works the past out: sees to it that a country's land is there before it is read (fire-grown.ts). Null: it is, or there is none. */
exports.landFor = { country: null };
/** (Asked for the first time a block is read, not as the files load: they import each other.) */
let kinds = null;
function kindsOf() {
    if (kinds !== null)
        return kinds;
    kinds = new Uint8Array(biome_1.BIOMES).fill(fire_1.KIND.BARE);
    for (let b = 0; b < biome_1.BIOMES; b += 1)
        if ((0, biome_1.isSea)(b))
            kinds[b] = fire_1.KIND.WATER;
    kinds[biome_1.BIOME.GRASS] = fire_1.KIND.GRASS;
    kinds[biome_1.BIOME.SAVANNA] = fire_1.KIND.GRASS;
    kinds[biome_1.BIOME.BOREAL] = fire_1.KIND.NEEDLE;
    kinds[biome_1.BIOME.FOREST] = fire_1.KIND.BROAD;
    kinds[biome_1.BIOME.JUNGLE] = fire_1.KIND.BROAD;
    kinds[biome_1.BIOME.WETLAND] = fire_1.KIND.REED;
    // (THIRST's in-between kinds: half green or more carries a fire, as grass does.)
    for (const [b, , , , green] of biome_1.BELTS)
        if (green >= 0.5)
            kinds[b] = fire_1.KIND.GRASS;
    return kinds;
}
/** Whether anything on a world can burn: life to burn, air to burn in, water to have grown by. */
const canBurn = (w, net) => w.grown && w.thick > 0 && net.active;
exports.canBurn = canBurn;
/** Cells from one point of the ground's net to the next, and points to a country's side. */
const GAP = 8;
const POINTS = fire_1.SIDE / GAP + 1;
/** The level its places are of, and the last level whose own slope the kinds are read by (tiles.ts: a finer tile reads its parents'). */
const LEVEL = 11;
const SLOPE_LEVEL = 4;
/** Between two of that level's samples: 64 cells. */
const SLOPE_GAP = fire_1.CELLS / 128;
/** Between these heights the sea's edge may run between two points, and each cell is asked for itself (land is bent low by the sea, planet.ts LAND_BEND: so the two differ). */
const SHORE = 0.004;
const SHOAL = -0.04;
/** A cell is water if a line's edge comes this near its middle (cells). */
const TOUCH = 0.6;
/** The first bends of the meander worked out for each cell; the longer ones every second cell. And the most the fine ones move a place (cells). */
const FINE_FROM = 5;
const FINE_THEN = 7;
const FINE_TO = 9;
const FINE_MOST = 4;
const THEN_MOST = 0.9;
const P = new Float64Array(3);
const D = new Float64Array(3);
const RO = { now: null };
const smooth = (a, b, x) => {
    const t = x <= a ? 0 : x >= b ? 1 : (x - a) / (b - a);
    return t * t * (3 - 2 * t);
};
/** Octaves `from` to `to` of rivers.ts `meander` (not yet laid along the ground), added to D. */
function bends(net, x, y, z, from, to) {
    let wave = (rivers_1.MEANDER_CELLS * 2) / net.n;
    for (let k = 0; k < to; k += 1, wave /= rivers_1.MEANDER_STEP) {
        if (k < from)
            continue;
        const f = 1 / wave;
        const much = (k < rivers_1.MEANDER_FINE ? rivers_1.MEANDER_BEND : rivers_1.MEANDER_FRAY) * wave;
        const o = k * 7.37;
        D[0] += much * (0, noise_1.snoise)(net.noise, x * f + rivers_1.MX[0] + o, y * f + rivers_1.MX[1], z * f + rivers_1.MX[2]);
        D[1] += much * (0, noise_1.snoise)(net.noise, x * f + rivers_1.MY[0], y * f + rivers_1.MY[1] + o, z * f + rivers_1.MY[2]);
        D[2] += much * (0, noise_1.snoise)(net.noise, x * f + rivers_1.MZ[0], y * f + rivers_1.MZ[1], z * f + rivers_1.MZ[2] + o);
    }
}
class GrownPage {
    constructor(w, net, country) {
        this.w = w;
        this.net = net;
        this.kind = new Uint8Array(fire_1.SIDE * fire_1.SIDE);
        this.take = new Uint16Array(fire_1.SIDE * fire_1.SIDE);
        this.height = new Int16Array(fire_1.SIDE * fire_1.SIDE);
        this.wet = new Uint8Array(fire_1.SIDE * fire_1.SIDE);
        this.have = new Uint8Array(fire_1.BLOCKS * fire_1.BLOCKS);
        /** The net's points: read or not; kind, damp, height. */
        this.known = new Uint8Array(POINTS * POINTS);
        this.kinds = new Uint8Array(POINTS * POINTS);
        this.damps = new Uint16Array(POINTS * POINTS);
        this.heights = new Int16Array(POINTS * POINTS);
        /** The slope the kinds are read by, at its own nine points (NaN: not asked for). */
        this.slopes = new Float64Array(9).fill(NaN);
        /** What a tile would say of a place: its kind; its height and its water left in `said`. */
        this.said = { h: 0, damp: 0 };
        this.face = country >> 12;
        this.x0 = (country & 63) * fire_1.SIDE;
        this.y0 = ((country >> 6) & 63) * fire_1.SIDE;
        exports.landFor.country?.(w, this.face, -1 + (2 * this.x0) / fire_1.CELLS, -1 + (2 * this.y0) / fire_1.CELLS, (2 * fire_1.SIDE) / fire_1.CELLS);
        this.point(fire_1.SIDE / 2, fire_1.SIDE / 2, LEVEL);
        this.onGrown = tiles_1.landUnder.read !== null && tiles_1.landUnder.read(w, P[0], P[1], P[2], 1);
        this.lands = this.onGrown || w.thirst || w.dunes;
    }
    /** A place of this country (cells and parts of cells) into P; its footprint on a level. */
    point(x, y, level) {
        const a = -1 + (2 * (this.x0 + x)) / fire_1.CELLS;
        const b = -1 + (2 * (this.y0 + y)) / fire_1.CELLS;
        (0, tiles_1.facePoint)(this.face, a, b, P);
        return (0, tiles_1.footprintAt)(level, a, b);
    }
    slopeCorner(i, j) {
        const k = j * 3 + i;
        if (Number.isNaN(this.slopes[k])) {
            const fp = this.point(i * SLOPE_GAP, j * SLOPE_GAP, SLOPE_LEVEL);
            (0, planet_1.sample)(this.w, P[0], P[1], P[2], fp, true);
            this.slopes[k] = Math.sqrt(planet_1.OUT[1] * planet_1.OUT[1] + planet_1.OUT[2] * planet_1.OUT[2] + planet_1.OUT[3] * planet_1.OUT[3]) * planet_1.RELIEF * (this.w.eight ? 3 : 1);
        }
        return this.slopes[k];
    }
    slopeAt(x, y) {
        const i = x >= SLOPE_GAP ? 1 : 0;
        const j = y >= SLOPE_GAP ? 1 : 0;
        const u = x / SLOPE_GAP - i;
        const v = y / SLOPE_GAP - j;
        return (this.slopeCorner(i, j) * (1 - u) + this.slopeCorner(i + 1, j) * u) * (1 - v) + (this.slopeCorner(i, j + 1) * (1 - u) + this.slopeCorner(i + 1, j + 1) * u) * v;
    }
    ask(x, y) {
        const slope = this.slopeAt(x, y);
        const fp = this.point(x, y, LEVEL);
        const { w, net, said } = this;
        if (this.lands) {
            const kind = kindsOf()[(0, tiles_1.bakedAt)(w, this.face, LEVEL, -1 + (2 * (this.x0 + x)) / fire_1.CELLS, -1 + (2 * (this.y0 + y)) / fire_1.CELLS, slope, net.baked && net.active ? net : null)];
            said.h = tiles_1.THERE.h;
            this.point(x, y, LEVEL);
            (0, biome_1.climateAt)(w, P[0], P[1], P[2], said.h);
            const rain = biome_1.CLIMATE[1];
            const water = !this.onGrown ? (0, water_1.waterAt)(w, net, P[0], P[1], P[2], said.h, fp) : tiles_1.landUnder.read !== null && tiles_1.landUnder.read(w, P[0], P[1], P[2], fp) && tiles_1.landUnder.water !== null ? tiles_1.landUnder.water(w, P[0], P[1], P[2], said.h, fp) : null;
            this.dampen(1.6 * (rain - 0.45) + (water === null ? 0 : 0.5 * water.stream));
            return kind;
        }
        const h = (0, planet_1.sample)(w, P[0], P[1], P[2], fp, false);
        const water = (0, water_1.waterAt)(w, net, P[0], P[1], P[2], h, fp);
        const kind = kindsOf()[(0, biome_1.biomeAt)(w, P[0], P[1], P[2], h, slope, 0.5, water)];
        // (`biomeAt` left the climate in CLIMATE.) How damp: rain over a middling land's, and a stream's banks.
        said.h = h;
        this.dampen(1.6 * (biome_1.CLIMATE[1] - 0.45) + (water === null ? 0 : 0.5 * water.stream));
        return kind;
    }
    dampen(damp) {
        this.said.damp = damp <= 0 ? 0 : damp >= 1 ? 1024 : Math.floor(damp * 1024);
    }
    know(i, j) {
        const k = j * POINTS + i;
        if (this.known[k] === 0) {
            this.known[k] = 1;
            this.kinds[k] = this.ask(i * GAP, j * GAP);
            this.damps[k] = this.said.damp;
            const h = Math.floor(this.said.h * fire_1.HEIGHT + 0.5);
            this.heights[k] = h > 32767 ? 32767 : h < -32768 ? -32768 : h;
        }
        return k;
    }
    read(block) {
        this.have[block] = 1;
        const bx = (block & 7) * fire_1.BLOCK;
        const by = (block >> 3) * fire_1.BLOCK;
        let dry = false;
        for (let y = by; y < by + fire_1.BLOCK; y += GAP)
            for (let x = bx; x < bx + fire_1.BLOCK; x += GAP)
                if (this.square(x, y))
                    dry = true;
        if (dry)
            this.water(bx, by);
    }
    /** The 8 x 8 cells between four points. Whether anything in them could burn. */
    square(x0, y0) {
        const c = [this.know(x0 / GAP, y0 / GAP), this.know(x0 / GAP + 1, y0 / GAP), this.know(x0 / GAP, y0 / GAP + 1), this.know(x0 / GAP + 1, y0 / GAP + 1)];
        const kind = c.map((k) => this.kinds[k]);
        const damp = c.map((k) => this.damps[k]);
        const height = c.map((k) => this.heights[k]);
        const burns = kind.map((k) => k >= fire_1.KIND.GRASS);
        const mixed = burns.includes(true) && burns.includes(false);
        const near = this.w.hasSea && Math.min(...height) < SHORE * fire_1.HEIGHT && Math.max(...height) > SHOAL * fire_1.HEIGHT;
        const half = mixed || near ? [this.ask(x0 + 2, y0 + 2), this.ask(x0 + 6, y0 + 2), this.ask(x0 + 2, y0 + 6), this.ask(x0 + 6, y0 + 6)] : kind;
        // (The strip by the sea is sand, and sand doesn't burn: only where life comes down to it are its cells asked for one by one.)
        const shore = near && (burns.includes(true) || half.some((k) => k >= fire_1.KIND.GRASS));
        let any = false;
        for (let v = 0; v < GAP; v += 1)
            for (let u = 0; u < GAP; u += 1) {
                const k = (y0 + v) * fire_1.SIDE + x0 + u;
                const [e, w] = [2 * u + 1, 2 * v + 1];
                const between = (n) => ((n[0] * (16 - e) + n[1] * e) * (16 - w) + (n[2] * (16 - e) + n[3] * e) * w) >> 8;
                this.height[k] = between(height);
                let own = half[(u >> 2) + (v >> 2) * 2];
                if (shore) {
                    const fp = this.point(x0 + u + 0.5, y0 + v + 0.5, LEVEL);
                    // (A cell already bare may stay so, sea or sand: neither burns.)
                    if (own >= fire_1.KIND.GRASS && (0, planet_1.sample)(this.w, P[0], P[1], P[2], fp, false) < 0)
                        own = fire_1.KIND.WATER;
                }
                this.kind[k] = own;
                this.take[k] = (0, fire_1.takeOf)(own, between(damp));
                if (own === fire_1.KIND.WATER)
                    this.wet[k] = 1;
                else if (own >= fire_1.KIND.GRASS)
                    any = true;
            }
        return any;
    }
    drown(k) {
        this.wet[k] = 1;
        this.take[k] = 0;
    }
    /** Rivers, brooks and lakes over a block. */
    water(bx, by) {
        const { net } = this;
        if (this.onGrown) {
            this.grownWater(bx, by);
            return;
        }
        if (!net.baked || !net.active)
            return;
        // The long bends every second cell, and how far from the block's middle its places are moved to.
        const N = fire_1.BLOCK / 2 + 1;
        let fp = 0;
        for (let j = 0; j < N; j += 1)
            for (let i = 0; i < N; i += 1) {
                fp = this.point(bx + i * 2, by + j * 2, LEVEL);
                D[0] = D[1] = D[2] = 0;
                bends(net, P[0], P[1], P[2], 0, FINE_FROM);
                const o = (j * N + i) * 3;
                LONG[o] = D[0];
                LONG[o + 1] = D[1];
                LONG[o + 2] = D[2];
            }
        const cell = fp * 4;
        fp = this.point(bx + fire_1.BLOCK / 2, by + fire_1.BLOCK / 2, LEVEL);
        const m = ((N >> 1) * N + (N >> 1)) * 3;
        let out = LONG[m] * P[0] + LONG[m + 1] * P[1] + LONG[m + 2] * P[2];
        const qx = P[0] + LONG[m] - out * P[0];
        const qy = P[1] + LONG[m + 1] - out * P[1];
        const qz = P[2] + LONG[m + 2] - out * P[2];
        let far = 0;
        for (let j = 0; j < N; j += 1)
            for (let i = 0; i < N; i += 1) {
                this.point(bx + i * 2, by + j * 2, LEVEL);
                const o = (j * N + i) * 3;
                out = LONG[o] * P[0] + LONG[o + 1] * P[1] + LONG[o + 2] * P[2];
                const [dx, dy, dz] = [P[0] + LONG[o] - out * P[0] - qx, P[1] + LONG[o + 1] - out * P[1] - qy, P[2] + LONG[o + 2] - out * P[2] - qz];
                const d = dx * dx + dy * dy + dz * dz;
                if (d > far)
                    far = d;
            }
        const radius = Math.sqrt(far) + (FINE_MOST + TOUCH) * cell;
        const lakes = this.lines(qx, qy, qz, radius, fp);
        if (lineN === 0 && !lakes)
            return;
        const again = (FINE_MOST + TOUCH) * cell;
        for (let sv = 0; sv < fire_1.BLOCK; sv += 4)
            for (let su = 0; su < fire_1.BLOCK; su += 4) {
                // (Of the block's lines, those that may reach these 4 x 4 cells.)
                const mid = this.moved(bx, by, su >> 1, sv >> 1, 1, 1, N);
                const [mx, my, mz] = mid;
                let wide = 0;
                for (let n = 0; n < 9; n += 1) {
                    const [x, y, z] = this.moved(bx, by, su >> 1, sv >> 1, n % 3, (n / 3) | 0, N);
                    wide = Math.max(wide, (x - mx) * (x - mx) + (y - my) * (y - my) + (z - mz) * (z - mz));
                }
                // (A little over: between the nine places the long bends are a little more bent.)
                choose(mx, my, mz, Math.sqrt(wide) * 1.1 + again);
                if (nearN === 0 && !lakes)
                    continue;
                for (let v = sv; v < sv + 4; v += 1)
                    for (let u = su; u < su + 4; u += 1)
                        this.wetCell(bx, by, u, v, N, lakes, again, TOUCH * cell);
            }
    }
    /** The same on grown land, whose rivers are the land's own lines: the block's middle says whether one can reach it, then each cell. */
    grownWater(bx, by) {
        const { w } = this;
        const { read } = tiles_1.landUnder;
        if (read === null)
            return;
        const fp = this.point(bx + fire_1.BLOCK / 2, by + fire_1.BLOCK / 2, LEVEL);
        const cell = fp / GAP;
        read(w, P[0], P[1], P[2], fp);
        let near = tiles_1.UNDER[5] > 0 && tiles_1.UNDER[4] - Math.max(tiles_1.UNDER[5], fp * tiles_1.RIVER_LEAST) <= fire_1.BLOCK * cell;
        // (Its line may be told at one side of the block and not in its middle: LANDS TOGETHER 2.)
        for (let q = 0; q < 4 && !near; q += 1) {
            this.point(bx + fire_1.BLOCK * ((q & 1) === 0 ? 0.15 : 0.85), by + fire_1.BLOCK * (q < 2 ? 0.15 : 0.85), LEVEL);
            read(w, P[0], P[1], P[2], fp);
            near = tiles_1.UNDER[5] > 0;
        }
        if (!near)
            return;
        for (let v = 0; v < fire_1.BLOCK; v += 1)
            for (let u = 0; u < fire_1.BLOCK; u += 1) {
                const k = (by + v) * fire_1.SIDE + bx + u;
                if (this.take[k] === 0)
                    continue;
                this.point(bx + u + 0.5, by + v + 0.5, LEVEL);
                read(w, P[0], P[1], P[2], fp);
                if (tiles_1.UNDER[5] > 0 && tiles_1.UNDER[4] < Math.max(tiles_1.UNDER[5], fp * tiles_1.RIVER_LEAST) + TOUCH * cell)
                    this.drown(k);
            }
    }
    /** A place of the long bends' own net, moved by them (its square's corner `i`, `j`, then `a`, `b` on). */
    moved(bx, by, i, j, a, b, N) {
        this.point(bx + (i + a) * 2, by + (j + b) * 2, LEVEL);
        const o = ((j + b) * N + i + a) * 3;
        const out = LONG[o] * P[0] + LONG[o + 1] * P[1] + LONG[o + 2] * P[2];
        return [P[0] + LONG[o] - out * P[0], P[1] + LONG[o + 1] - out * P[1], P[2] + LONG[o + 2] - out * P[2]];
    }
    /** One cell: under a lake, or run through by a river or a brook? */
    wetCell(bx, by, u, v, N, lakes, again, touch) {
        const { net } = this;
        const k = (by + v) * fire_1.SIDE + bx + u;
        if (this.take[k] === 0)
            return;
        const own = this.point(bx + u + 0.5, by + v + 0.5, LEVEL);
        if (lakes) {
            const level = lakeLevel(net, own);
            if (this.height[k] < level * fire_1.HEIGHT) {
                this.drown(k);
                return;
            }
        }
        if (nearN === 0)
            return;
        // Where the long bends move it; and the fine ones only if a line may be that near.
        const a = (u & 1) === 0 ? 0.25 : 0.75;
        const b = (v & 1) === 0 ? 0.25 : 0.75;
        const o = ((v >> 1) * N + (u >> 1)) * 3;
        for (let n = 0; n < 3; n += 1)
            D[n] = (LONG[o + n] * (1 - a) + LONG[o + 3 + n] * a) * (1 - b) + (LONG[o + N * 3 + n] * (1 - a) + LONG[o + N * 3 + 3 + n] * a) * b;
        if (!touches(again))
            return;
        bends(net, P[0], P[1], P[2], FINE_FROM, FINE_THEN);
        if (!touches(touch + (THEN_MOST / FINE_MOST) * (again - touch)))
            return;
        bends(net, P[0], P[1], P[2], FINE_THEN, FINE_TO);
        if (!touches(touch))
            return;
        if (lineKind === 1 && (0, subrivers_1.streamGround)(net, P[0], P[1], P[2], own) * lineShown <= 0.5)
            return;
        this.drown(k);
    }
    /** Every line of water that may come within `radius` of a moved place, into LINES. Whether a lake lies about. */
    lines(qx, qy, qz, radius, fp) {
        const { net } = this;
        lineN = 0;
        const c = (0, rivers_1.cellAt)(net, qx, qy, qz);
        ring.length = 0;
        ring.push(c);
        let lakes = false;
        for (let k = 0, inner = 1; k < inner; k += 1) {
            for (let d = 0; d < 8; d += 1) {
                const to = net.nbr[ring[k] * 8 + d];
                if (to >= 0 && !ring.includes(to))
                    ring.push(to);
            }
            if (k === 0)
                inner = ring.length;
        }
        for (let n = 0; n < ring.length; n += 1) {
            const s = ring[n];
            if (n < 9 && net.lake[s] === 1)
                lakes = true;
            const d = net.down[s];
            if (d < 0 || net.height[s] < 0 || net.flow[d] < rivers_1.LINE_HALF)
                continue;
            const ax = net.P[s * 3];
            const ay = net.P[s * 3 + 1];
            const az = net.P[s * 3 + 2];
            add(ax, ay, az, net.P[d * 3] - ax, net.P[d * 3 + 1] - ay, net.P[d * 3 + 2] - az, net.tEnd[s], net.flow[s], net.flow[d], 0, 1, qx, qy, qz, radius, fp);
        }
        if ((0, subrivers_1.streamsNear)(net, qx, qy, qz, radius, fp * 0.95, fp * 1.05) > 0) {
            const { chords, count, stride } = (0, subrivers_1.nearChords)();
            for (let n = 0; n < count; n += 1) {
                const o = n * stride;
                add(chords[o], chords[o + 1], chords[o + 2], chords[o + 3], chords[o + 4], chords[o + 5], 1, chords[o + 8], chords[o + 7], 1, chords[o + 9], qx, qy, qz, radius, fp);
            }
        }
        return lakes;
    }
}
/** The level of the lake over P, or none (-1). (rivers.ts `riverAt` says where its shore runs; right inside a lake, or away from any, its four cells say enough.) */
function lakeLevel(net, fp) {
    const c = (0, rivers_1.cellAt)(net, P[0], P[1], P[2]);
    const step = 2 / net.n;
    const sx = (tiles_1.FA[1] + 1) / step - ((c % net.n) + 0.5) < 0 ? -1 : 1;
    const sy = (tiles_1.FA[2] + 1) / step - ((((c / net.n) | 0) % net.n) + 0.5) < 0 ? -1 : 1;
    const own = net.lake[c];
    let lakes = own;
    for (const n of [(0, rivers_1.nbrOf)(net, c, sx, 0), (0, rivers_1.nbrOf)(net, c, 0, sy), (0, rivers_1.nbrOf)(net, c, sx, sy)])
        lakes += n < 0 ? own : net.lake[n];
    if (lakes === 0)
        return -1;
    if (lakes === 4)
        return net.filled[c];
    RO.now ?? (RO.now = (0, rivers_1.makeRiverOut)());
    (0, rivers_1.riverAt)(net, P[0], P[1], P[2], fp, RO.now);
    return RO.now.lake > 0.5 ? RO.now.level : -1;
}
const LONG = new Float64Array((fire_1.BLOCK / 2 + 1) * (fire_1.BLOCK / 2 + 1) * 3);
const ring = [];
/** A line: its start, its way, 1 / its length squared, where it ends (0 to 1), two numbers of its flow, 0 a river or 1 a brook, how far a brook is there. */
const LINE = 12;
let LINES = new Float64Array(LINE * 256);
let lineN = 0;
/** The line `touches` found: which sort, and how much of it shows. */
let lineKind = 0;
let lineShown = 0;
let lineFp = 0;
function add(ax, ay, az, ex, ey, ez, end, f0, f1, sort, gate, qx, qy, qz, radius, fp) {
    const inv = 1 / (ex * ex + ey * ey + ez * ez);
    let t = ((qx - ax) * ex + (qy - ay) * ey + (qz - az) * ez) * inv;
    t = t < 0 ? 0 : t > end ? end : t;
    const dx = qx - ax - t * ex;
    const dy = qy - ay - t * ey;
    const dz = qz - az - t * ez;
    const most = sort === 0 ? Math.max(f0, f1) : f0;
    const wide = radius + Math.max(rivers_1.RIVER_WIDTH * Math.sqrt(most), rivers_1.LINE_W * fp) * 0.5;
    if (dx * dx + dy * dy + dz * dz > wide * wide * 1.05)
        return;
    lineFp = fp;
    if ((lineN + 1) * LINE > LINES.length) {
        const more = new Float64Array(LINES.length * 2);
        more.set(LINES);
        LINES = more;
    }
    LINES.set([ax, ay, az, ex, ey, ez, inv, end, f0, f1, sort, gate], lineN * LINE);
    lineN += 1;
}
/** Of LINES, those that may come within `radius` of a moved place, into NEARS. */
let NEARS = new Int32Array(256);
let nearN = 0;
function choose(qx, qy, qz, radius) {
    nearN = 0;
    if (NEARS.length < lineN)
        NEARS = new Int32Array(lineN * 2);
    const N = LINES;
    for (let o = 0, last = lineN * LINE; o < last; o += LINE) {
        const rx = qx - N[o];
        const ry = qy - N[o + 1];
        const rz = qz - N[o + 2];
        let t = (rx * N[o + 3] + ry * N[o + 4] + rz * N[o + 5]) * N[o + 6];
        t = t < 0 ? 0 : t > N[o + 7] ? N[o + 7] : t;
        const dx = rx - t * N[o + 3];
        const dy = ry - t * N[o + 4];
        const dz = rz - t * N[o + 5];
        const up = dx * qx + dy * qy + dz * qz;
        const most = N[o + 10] === 0 ? Math.max(N[o + 8], N[o + 9]) : N[o + 8];
        const wide = radius + Math.max(rivers_1.RIVER_WIDTH * Math.sqrt(most), rivers_1.LINE_W * lineFp) * 0.5;
        if (dx * dx + dy * dy + dz * dz - up * up > wide * wide)
            continue;
        NEARS[nearN] = o;
        nearN += 1;
    }
}
/** Whether a line that shows comes within `near` of P moved by D (its edge, at the width it is drawn). */
function touches(near) {
    const out = D[0] * P[0] + D[1] * P[1] + D[2] * P[2];
    const x = P[0] + D[0] - out * P[0];
    const y = P[1] + D[1] - out * P[1];
    const z = P[2] + D[2] - out * P[2];
    const N = LINES;
    for (let n = 0; n < nearN; n += 1) {
        const o = NEARS[n];
        const rx = x - N[o];
        const ry = y - N[o + 1];
        const rz = z - N[o + 2];
        const ex = N[o + 3];
        const ey = N[o + 4];
        const ez = N[o + 5];
        let t = (rx * ex + ry * ey + rz * ez) * N[o + 6];
        t = t < 0 ? 0 : t > N[o + 7] ? N[o + 7] : t;
        const dx = rx - t * ex;
        const dy = ry - t * ey;
        const dz = rz - t * ez;
        // (The line runs straight under the round ground: what lies between them, upward, is no distance.)
        const up = dx * x + dy * y + dz * z;
        const far = dx * dx + dy * dy + dz * dz - up * up;
        let shown;
        let flow;
        if (N[o + 10] === 0) {
            flow = N[o + 8] + (N[o + 9] - N[o + 8]) * t * t;
            shown = Math.max(smooth(rivers_1.LINE_HALF, rivers_1.LINE_SHOW, flow), smooth(rivers_1.RIVER_SHOW / 2, rivers_1.RIVER_SHOW, flow));
        }
        else {
            const u = (N[o + 9] + t) / 3;
            flow = N[o + 8] * (subrivers_1.SUB_G + (1 - subrivers_1.SUB_G) * u * u);
            shown = smooth(subrivers_1.SHOW * lineFp, 2 * subrivers_1.SHOW * lineFp, rivers_1.RIVER_WIDTH * Math.sqrt(flow)) * N[o + 11];
        }
        if (shown <= 0.5)
            continue;
        const reach = near + Math.max(rivers_1.RIVER_WIDTH * Math.sqrt(flow), rivers_1.LINE_W * lineFp) * 0.5;
        if (far >= reach * reach)
            continue;
        lineKind = N[o + 10];
        lineShown = shown;
        return true;
    }
    return false;
}
/** A grown world as a fire's ground. Countries are read once and kept, the longest unasked let go past `most` (about 120 KB each). */
function grownLand(w, net, most = 96) {
    const kept = new Map();
    return {
        page(country) {
            let page = kept.get(country);
            if (page === undefined) {
                page = new GrownPage(w, net, country);
                if (kept.size >= most)
                    kept.delete(kept.keys().next().value);
            }
            else
                kept.delete(country);
            kept.set(country, page);
            return page;
        },
        count: () => kept.size,
    };
}
/** How wet a country's middle is (0 to 1024): what its dry times go by. */
function rainOf(w, country) {
    const i = (((country & 63) + 0.5) * 2) / 64 - 1;
    const j = ((((country >> 6) & 63) + 0.5) * 2) / 64 - 1;
    (0, tiles_1.facePoint)(country >> 12, i, j, P);
    (0, biome_1.climateAt)(w, P[0], P[1], P[2], 0);
    return Math.floor(biome_1.CLIMATE[1] * 1024);
}
/** Which way the wind blows over a country, in sixteenths of a turn on its face: along the parallels, by the world's own belts (biome.ts `meansOf`), with no sine asked for. */
const SIXTEENTHS = [[1024, 0], [946, 392], [724, 724], [392, 946]];
function windOf(w, country) {
    const face = country >> 12;
    const a = (((country & 63) + 0.5) * 2) / 64 - 1;
    const b = ((((country >> 6) & 63) + 0.5) * 2) / 64 - 1;
    (0, tiles_1.facePoint)(face, a, b, P);
    const { wind } = (0, biome_1.meansOf)(w);
    // East is (z, 0, -x) about the world's y; its share along each of the face's two ways, from a place a little way along them.
    const [ex, ez] = [P[2], -P[0]];
    const row = Math.min(biome_1.MEAN_LAT - 1, Math.max(0, Math.floor(((Math.asin(P[1]) / Math.PI) + 0.5) * biome_1.MEAN_LAT)));
    const way = wind[row];
    const [px, pz] = [P[0], P[2]];
    (0, tiles_1.facePoint)(face, a + 0.001, b, P);
    const u = Math.floor(way * ((P[0] - px) * ex + (P[2] - pz) * ez) * 1e9);
    (0, tiles_1.facePoint)(face, a, b + 0.001, P);
    const v = Math.floor(way * ((P[0] - px) * ex + (P[2] - pz) * ez) * 1e9);
    let best = 0;
    let most = -Infinity;
    for (let n = 0; n < 16; n += 1) {
        const [c, s] = SIXTEENTHS[n & 3];
        const quarter = n >> 2;
        const x = quarter === 0 ? c : quarter === 1 ? -s : quarter === 2 ? -c : s;
        const y = quarter === 0 ? s : quarter === 1 ? c : quarter === 2 ? -s : -c;
        const along = u * x + v * y;
        if (along > most) {
            most = along;
            best = n;
        }
    }
    return best;
}
/** The sky's side of a grown world, each country's numbers worked out once. */
function grownSkies(w) {
    const kept = new Map();
    const of = (country) => {
        let had = kept.get(country);
        if (had === undefined) {
            had = [rainOf(w, country), windOf(w, country)];
            kept.set(country, had);
        }
        return had;
    };
    return { seed: w.seed, rain: (c) => of(c)[0], wind: (c) => of(c)[1] };
}
