"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RecordMade = exports.faceOfName = exports.faceName = exports.FACE_FROM = exports.NEAREST = void 0;
/**
 * THE RECORD, ALIVE (docs/lanes/record-alive/BRIEF.md): what lies on the land, made where the land is grown. A square of levels 2 to 8 whole, as the drawer takes it (`round/squares.ts` Square): heights, kinds, how wet, how much wood, rivers and the
 * cuts they lie in, on levels 2 and 3 the map's inks, on level 8 METRE's layers. The sums are the bench's, moved over as they are (`Temp/round-ground/world.cjs` grow, `Temp/land-record/record.cjs`): byte for byte (`Temp/check-record-alive.cjs`). No law stands here: what
 * grows where is told by `life.ts`, `leads.ts`, `steep-table.ts`, and dealt by `shares.ts`.
 *
 * ALL IN STEPS (a generator), so that whoever runs it can hear a message in between. A step gives nothing, or the names of pieces of land it can't go on without: they must be there before the next step is asked for. The same square whoever asks, in
 * whatever order: what is remembered here is only what would be reckoned again.
 */
const afar_1 = require("../round/afar");
const field_1 = require("../metre/field");
const by_record_1 = require("../metre/by-record");
const net_1 = require("../metre/net");
const noise_1 = require("../noise");
const bed_1 = require("../round/bed");
const finer_1 = require("../round/finer");
const paper_1 = require("../round/paper");
const squares_1 = require("../round/squares");
const ball_1 = require("./ball");
const deep_1 = require("./deep");
const grid_1 = require("./grid");
const leads_1 = require("./leads");
const life_1 = require("./life");
const rough_1 = require("./rough");
const record_above_1 = require("./record-above");
const record_file_1 = require("./record-file");
const shares_1 = require("./shares");
/** Warmth, rain and COUNTRY's slope are asked every eighth sample, so many a side. */
const M = 21;
const EIGHT = 8;
const N = squares_1.SIDE * squares_1.SIDE;
/** Woods and old burns come in patches of these sizes (kilometres). */
const WAVES_KM = [150, 64, 27, 11.5, 4.9, 2.1, 0.9, 0.38, 0.16, 0.07];
/** Who lives there by the law of life, as one of the record's kinds. */
const HERE = { TUNDRA: 'MOSS', GRASS: 'GRASS', SAVANNA: 'STRAW', BOREAL: 'NEEDLE', FOREST: 'BROAD', JUNGLE: 'BROAD', WETLAND: 'MARSH', COLD_DESERT: 'CRUST', HOT_DESERT: 'SAND' };
const FOR = { MOSS: shares_1.K.MOSS, STRAW: shares_1.K.STRAW, MARSH: shares_1.K.MARSH, CRUST: shares_1.K.CRUST, SAND: shares_1.K.SAND };
const INK = { ROCK: 'ROCK', SCREE: 'SCREE', SAND: 'SAND', SOIL: 'SOIL', STRAW: 'STRAW', MEADOW: 'GRASS', MARSH: 'MARSH', MOSS: 'MOSS', CRUST: 'CRUST', SNOW: 'SNOW', ICE: 'ICE', FRESH: 'FRESH', SEA: 'SEA' };
const AS = shares_1.KINDS.map((k) => finer_1.LAND[INK[k] ?? 'GRASS']);
/** What METRE says lies there (`metre/make.ts` LIES), as the drawer's kinds. */
const LIES = ['ROCK', 'GRAVEL', 'SCREE', 'SAND', 'SOIL', 'GRASS', 'STRAW', 'HEATH', 'SEDGE', 'REED', 'SNOW', 'SOIL', 'SOIL', 'ICE', 'ROCK', 'SOIL', 'SAND', 'MOSS', 'SEA', 'FRESH'];
/** METRE's level. */
exports.NEAREST = 8;
/** So far past a piece of METRE's, in its own widths, the trees that may shade it are asked how much of their ground is wood. */
const TREES_ROUND = 0.7;
const sizeOf = (l) => ((2 / 4 ** l) * squares_1.RADIUS) / squares_1.CORE;
/** THE BALL FROM ABOVE (`record-above.ts`): a face of it is asked for like a piece of land, by this name (0 to 5). */
exports.FACE_FROM = -10;
const faceName = (f) => exports.FACE_FROM - f;
exports.faceName = faceName;
const faceOfName = (n) => exports.FACE_FROM - n;
exports.faceOfName = faceOfName;
const BALL = [0, 1, 2, 3, 4, 5].flatMap((f) => [(0, squares_1.nameOf)(0, f, 0, 0), ...Array.from({ length: 16 }, (_, k) => (0, squares_1.nameOf)(1, f, k >> 2, k & 3))]);
/** The shares of level 1 kept for good, for all finer ground is dealt from them: a sample's kinds as two bytes, then how much of each but the last. (0.06 MB a square, laid out 0.28.) */
function tight(u) {
    const out = new Uint8Array(N * (2 + shares_1.LAND_KINDS));
    let at = 0;
    for (let o = 0; o < u.length; o += shares_1.MANY) {
        let mask = 0, last = -1;
        const head = at;
        at += 2;
        for (let q = 0; q < shares_1.MANY; q += 1)
            if (u[o + q] > 0) {
                mask |= 1 << q;
                if (last >= 0)
                    out[at++] = u[o + last];
                last = q;
            }
        out[head] = mask & 255;
        out[head + 1] = mask >> 8;
    }
    return out.slice(0, at);
}
function loose(t) {
    const out = new Uint8Array(N * shares_1.MANY);
    let at = 0;
    for (let o = 0; o < out.length; o += shares_1.MANY) {
        let mask = t[at] + t[at + 1] * 256, rest = shares_1.WHOLE;
        at += 2;
        for (let q = 0; mask > 0; q += 1, mask >>= 1)
            if ((mask & 1) === 1) {
                const v = mask === 1 ? rest : t[at++];
                out[o + q] = v;
                rest -= v;
            }
    }
    return out;
}
const placeOf = (l, f, i, j) => { const side = 2 / 4 ** l; return { l, f, i, j, side, a0: -1 + i * side, b0: -1 + j * side, step: (side * squares_1.RADIUS) / squares_1.CORE }; };
/** The square of level 0 the small sheet comes with. */
const LAST = (0, squares_1.nameOf)(0, 5, 0, 0);
/** How many rows of samples are one step. */
const ROWS = 12;
/** So many squares' shares, and so many squares' land, are remembered for their children: 0.28 and 0.12 MB each. */
const SHARES = 28;
const WIDES = 60;
class RecordMade {
    /** `top`: the shares of level 1 out of the site's own file (`record-file.ts`); null: any other world, whose ball is told from above (`record-above.ts`). */
    constructor(land, top) {
        this.land = land;
        this.top = top;
        this.told = new Map();
        this.handed = new Map();
        this.rivers = new Map();
        /** The pieces the square in hand reads: whoever lets land go asks here first. (Whoever goes on with a square puts that one's set here before.) */
        this.holds = new Set();
        /** METRE's pieces (whoever grows them puts them here, and lets them go), and level 7's shares for their trees. */
        this.metres = new Map();
        this.woods = new Map();
        /* ---- THE BALL FROM ABOVE: levels 0 and 1 of a world that has no file. */
        this.tops = new Map();
        this.rolls = [];
        /** (Level 0 as it was made here, until the small sheet is made of it.) */
        this.lows = new Map();
        this.faces = new Set();
        land.wood = (x, y, z) => this.woodAt(x, y, z);
    }
    hasFace(f) { return this.faces.has(f); }
    /** A face that has been told (`tellFace`), here or by the other helper, and its great rivers. */
    takeFace(f, face, courses) { var _a; (0, record_above_1.handOver)(this.land, f, face); this.faces.add(f); (_a = this.rolls)[f] ?? (_a[f] = (0, record_file_1.coursesBy)(courses)); }
    /** The faces go, 8 MB each: once all of the ball is told and none of its squares is being made. (Asked for again, they are told again.) */
    letFacesGo() { if (this.faces.size > 0) {
        (0, record_above_1.letGo)(this.land);
        this.faces.clear();
    } }
    /** The squares of the ball whose shares nobody has told yet; none where they came as a file. */
    untold() { return this.top !== null || this.tops.size === BALL.length ? [] : BALL.filter((n) => !this.tops.has(n)); }
    /** Only a square's shares: the ball told to its end while nothing else is wanted. */
    *shared(name) { yield* this.ballShares(name); return null; }
    hasTop(name) { return this.tops.has(name); }
    giveTop(name) { return this.tops.get(name); }
    takeTop(name, t) { this.tops.set(name, t); }
    /** Its own face, and those its rim reaches over to. */
    *facesRound(p) {
        const need = new Set([p.f]), P = [0, 0, 0], a = shares_1.REACH / squares_1.CORE;
        for (let k = 0; k <= 16; k += 1)
            for (const [u, v] of [[k / 16, -a], [k / 16, 1 + a], [-a, k / 16], [1 + a, k / 16]]) {
                (0, squares_1.facePoint)(p.f, p.a0 + u * p.side, p.b0 + v * p.side, P);
                need.add((0, ball_1.faceIn)((0, ball_1.pieceAt)(0, P[0], P[1], P[2])));
            }
        const lack = [...need].filter((f) => !this.faces.has(f)).map(exports.faceName);
        if (lack.length > 0)
            yield lack;
    }
    *ballShares(name) {
        const had = this.tops.get(name);
        if (had !== undefined)
            return loose(had);
        const [l, f, i, j] = name.split('/').map(Number), up = l === 0 ? undefined : yield* this.ballShares((0, squares_1.nameOf)(0, f, 0, 0));
        yield* this.facesRound(placeOf(l, f, i, j));
        const u = (0, record_above_1.sharesAbove)(this.land, f, i, j, l, up);
        this.takeTop(name, tight(u));
        yield;
        return u;
    }
    /** A square of level 0 or 1, to be drawn as a map: heights, inks and the great rivers. (`wet` is empty: no map asks for it.) */
    *ball(name) {
        const [l, f, i, j] = name.split('/').map(Number), p = placeOf(l, f, i, j), u = yield* this.ballShares(name);
        yield* this.facesRound(p);
        const h = new Float32Array(N), kind = new Uint8Array(N), cover = new Uint8Array(N), e = 4 ** (1 - l), half = e >> 1, P = [0, 0, 0], own = (0, record_above_1.faceAbove)(this.land, f);
        for (let y = 0; y < squares_1.SIDE; y += 1)
            for (let x = 0; x < squares_1.SIDE; x += 1) {
                const k = y * squares_1.SIDE + x, o = k * shares_1.MANY;
                let z = 0;
                for (let v = 0; v < e; v += 1)
                    for (let q = 0; q < e; q += 1) {
                        let X = (i * squares_1.CORE + x - squares_1.EDGE) * e + q - half, Y = (j * squares_1.CORE + y - squares_1.EDGE) * e + v - half, face = own;
                        if (X < 0 || Y < 0 || X >= record_above_1.GRID || Y >= record_above_1.GRID) {
                            (0, squares_1.facePoint)(f, (X / record_above_1.GRID) * 2 - 1, (Y / record_above_1.GRID) * 2 - 1, P);
                            const g = (0, ball_1.faceIn)((0, ball_1.pieceAt)(0, P[0], P[1], P[2]));
                            (0, ball_1.onFace)(g, P[0], P[1], P[2]);
                            X = Math.min(record_above_1.GRID - 1, Math.max(0, Math.round(((ball_1.ON[0] + 1) / 2) * record_above_1.GRID)));
                            Y = Math.min(record_above_1.GRID - 1, Math.max(0, Math.round(((ball_1.ON[1] + 1) / 2) * record_above_1.GRID)));
                            face = (0, record_above_1.faceAbove)(this.land, g);
                        }
                        z += face.h[Y * record_above_1.GRID + X];
                    }
                // (Land or sea is what the record says; the height goes with it.)
                z /= e * e;
                h[k] = u[o + shares_1.K.SEA] > 0 ? Math.min(z, -2) : Math.max(z, 2);
                const q = (0, shares_1.leader)(u, o);
                kind[k] = AS[q];
                if (q < shares_1.K.FRESH)
                    cover[k] = Math.round((127 * (u[o + shares_1.K.BROAD] + u[o + shares_1.K.NEEDLE])) / shares_1.WHOLE) + (u[o + shares_1.K.NEEDLE] > 0 && u[o + shares_1.K.NEEDLE] >= u[o + shares_1.K.BROAD] ? 128 : 0);
            }
        yield;
        const courses = this.rolls[f]?.(l, f, i, j) ?? new Float32Array(0);
        yield;
        const S = { l, f, i, j, h, kind, wet: new Uint8Array(N), cover, lines: new Float32Array(0), courses, paper: (0, paper_1.paperOf)(u, h, courses, p.step) };
        // A WORLD FROM AFAR: with the last of level 0 comes the world's small sheet, out of all six by their shares (`round/afar.ts`).
        if (l === 0)
            this.lows.set(f, { shares: u, h: h.slice() });
        if (name === LAST) {
            yield;
            for (let g = 0; g < 6; g += 1)
                if (!this.lows.has(g))
                    yield* this.ball((0, squares_1.nameOf)(0, g, 0, 0));
            S.small = (0, afar_1.smallSheet)([0, 1, 2, 3, 4, 5].map((g) => this.lows.get(g)));
            this.lows.clear();
        }
        return S;
    }
    /** What another helper has reckoned already, and what this one has: a square's shares and its land. */
    knows(name) { return this.told.has(name) && this.handed.has(name); }
    give(name) { const shares = this.told.get(name), land = this.handed.get(name); return shares === undefined || land === undefined ? null : { shares, land }; }
    take(name, shares, land) { this.keep(this.told, name, shares, SHARES); this.keep(this.handed, name, land, WIDES); }
    keep(at, name, v, most) { at.delete(name); at.set(name, v); if (at.size > most)
        at.delete(at.keys().next().value); return v; }
    lacks(names) { const out = []; for (const n of names)
        this.holds.add(n); for (const n of names)
        if ((0, deep_1.aboveOf)(this.land, n) === undefined)
            out.push(n); return out; }
    riversIn(name) { return this.rivers.get(name) ?? this.keep(this.rivers, name, (0, deep_1.riversOf)(this.land, name, 30), 40); }
    /** The pieces of level `l` that have a say round a square, `reach` samples past it: asked often enough to meet every joint. */
    *here(p, l, reach) {
        const found = new Set(), P = [0, 0, 0], each = Math.min(4, (squares_1.CORE * 4 ** (p.l - l)) / 16), most = squares_1.CORE + 2 * reach;
        for (let y = 0; y <= most; y = y === most ? most + 1 : Math.min(most, y + each))
            for (let x = 0; x <= most; x = x === most ? most + 1 : Math.min(most, x + each)) {
                (0, squares_1.facePoint)(p.f, p.a0 + ((x - reach) / squares_1.CORE) * p.side, p.b0 + ((y - reach) / squares_1.CORE) * p.side, P);
                const n = (0, ball_1.whoAt)(l, P[0], P[1], P[2]);
                for (let k = 0; k < n; k += 1)
                    found.add(ball_1.WHO.name[k]);
            }
        const lack = this.lacks(found);
        if (lack.length > 0)
            yield lack;
        const out = new Map();
        for (const n of found)
            out.set(n, (0, deep_1.aboveOf)(this.land, n));
        return out;
    }
    piece(all, name) { let p = all.get(name); if (p === undefined) {
        p = (0, deep_1.aboveOf)(this.land, name);
        if (p === undefined)
            throw new Error(`no land for ${name}`);
        all.set(name, p);
    } return p; }
    /** THE LAND: what the ladder has there, read over its joints. */
    *wide(name) {
        const [l, f, i, j] = name.split('/').map(Number), p = placeOf(l, f, i, j), { side, a0, b0, step } = p, { land } = this, P = [0, 0, 0], n = leads_1.RAST * leads_1.RAST, h = new Float32Array(n), up = new Float32Array(n), ground = new Uint8Array(n), water = new Float32Array(n);
        const round = [], t = ball_1.ACROSS[l];
        for (let b = -1; b <= 1; b += 1)
            for (let a = -1; a <= 1; a += 1)
                if (i + a >= 0 && j + b >= 0 && i + a < t && j + b < t)
                    round.push((0, ball_1.nameOf)(l, f, i + a, j + b));
        const all = yield* this.here(p, l, leads_1.HALO);
        {
            const lack = this.lacks(round);
            if (lack.length > 0)
                yield lack;
        }
        for (let y = 0; y < leads_1.RAST; y += 1) {
            for (let x = 0; x < leads_1.RAST; x += 1) {
                const k = y * leads_1.RAST + x;
                (0, squares_1.facePoint)(f, a0 + ((x - leads_1.HALO) / squares_1.CORE) * side, b0 + ((y - leads_1.HALO) / squares_1.CORE) * side, P);
                const many = (0, ball_1.whoAt)(l, P[0], P[1], P[2]);
                let z = 0, top = 0;
                for (let c = 0; c < many; c += 1) {
                    const q = this.piece(all, ball_1.WHO.name[c]), u = ball_1.WHO.x[c], v = ball_1.WHO.y[c], s = ball_1.WHO.k[c];
                    z += s * (0, grid_1.read)(q.h, ball_1.KEEPS, u, v);
                    if (s > top) {
                        top = s;
                        const e = Math.min(159, Math.max(0, Math.round(v))) * ball_1.KEEPS + Math.min(159, Math.max(0, Math.round(u)));
                        ground[k] = q.ground !== null ? q.ground[e] : q.h[e] <= 0 ? deep_1.GROUND.SEA : deep_1.GROUND.SLOPE;
                        up[k] = q.up[e] * q.upTo;
                        water[k] = q.water[e];
                    }
                }
                h[k] = z;
            }
            if (y % ROWS === ROWS - 1)
                yield;
        }
        if (l === 2)
            yield* this.shore(p, h, ground);
        // COUNTRY's slopes, the warmth and the rain, coarsely.
        const cs = new Float32Array(M * M), ch = new Float32Array(M * M), cw = new Float32Array(M * M), far = Math.max(ball_1.SIZE[2], side / squares_1.CORE);
        const land2 = l === 2 ? all : yield* this.here(p, 2, 16 + Math.ceil((far / side) * squares_1.CORE) + 1);
        const at = (u, v) => { (0, squares_1.facePoint)(f, u, v, P); const many = (0, ball_1.whoAt)(2, P[0], P[1], P[2]); let z = 0; for (let c = 0; c < many; c += 1)
            z += ball_1.WHO.k[c] * (0, grid_1.read)(this.piece(land2, ball_1.WHO.name[c]).h, ball_1.KEEPS, ball_1.WHO.x[c], ball_1.WHO.y[c]); return z; };
        for (let y = 0; y < M; y += 1) {
            for (let x = 0; x < M; x += 1) {
                const k = y * M + x, a = a0 + ((x * EIGHT - 16) / squares_1.CORE) * side, b = b0 + ((y * EIGHT - 16) / squares_1.CORE) * side;
                cs[k] = Math.hypot(at(a + far, b) - at(a - far, b), at(a, b + far) - at(a, b - far)) / (2 * far * squares_1.RADIUS);
                (0, squares_1.facePoint)(f, a, b, P);
                (0, rough_1.skyAt)(land.w, P[0], P[1], P[2]);
                ch[k] = rough_1.SKY[0];
                cw[k] = rough_1.SKY[1];
            }
            if (y % 5 === 4)
                yield;
        }
        // Its rivers, out of every piece round it, each stretch from the piece its middle lies in.
        const own = [], lines = [];
        for (let b = -1; b <= 1; b += 1)
            for (let a = -1; a <= 1; a += 1) {
                if (i + a < 0 || j + b < 0 || i + a >= t || j + b >= t)
                    continue;
                const r = this.riversIn((0, ball_1.nameOf)(l, f, i + a, j + b)), lo = ball_1.EDGE - 0.5, hi = ball_1.EDGE + squares_1.CORE + 0.5;
                for (let k = 0; k < r.length; k += 8) {
                    const mx = (r[k] + r[k + 3]) / 2, my = (r[k + 1] + r[k + 4]) / 2;
                    if (mx < lo || my < lo || mx >= hi || my >= hi)
                        continue;
                    const x0 = r[k] - 16 + a * squares_1.CORE, y0 = r[k + 1] - 16 + b * squares_1.CORE, x1 = r[k + 3] - 16 + a * squares_1.CORE, y1 = r[k + 4] - 16 + b * squares_1.CORE, half = 3 + (0.00105 * Math.sqrt(r[k + 6])) / step;
                    if (r[k + 6] >= 4e7 && Math.max(x0, x1) >= -48 && Math.max(y0, y1) >= -48 && Math.min(x0, x1) <= squares_1.CORE + 48 && Math.min(y0, y1) <= squares_1.CORE + 48)
                        lines.push(x0, y0, x1, y1, r[k + 6]);
                    if (Math.max(x0, x1) < -half || Math.max(y0, y1) < -half || Math.min(x0, x1) > squares_1.CORE + half || Math.min(y0, y1) > squares_1.CORE + half)
                        continue;
                    (0, squares_1.facePoint)(f, a0 + ((x0 + x1) / 2 / squares_1.CORE) * side, b0 + ((y0 + y1) / 2 / squares_1.CORE) * side, P);
                    own.push(x0, y0, x1, y1, (0, deep_1.channelOf)(land, r[k + 6], P[0], P[1], P[2]) / 2, r[k + 6]);
                }
                yield;
            }
        const made = { h, up, ground, water, cs, ch, cw, lines: Float32Array.from(lines), own: Float32Array.from(own) };
        this.keep(this.handed, name, { h, lines: made.lines }, WIDES);
        return made;
    }
    /** ALONG A COAST COUNTRY asks DISTRICT whether a sample is land or sea (four places in it), or low land seen from afar goes under when one comes near. */
    *shore(p, h, ground) {
        const { f, side, a0, b0 } = p, was = h.slice(), P = [0, 0, 0], shores = [], at = (x, y, n) => { (0, squares_1.facePoint)(f, a0 + ((x - leads_1.HALO + (n & 1) * 0.5 - 0.25) / squares_1.CORE) * side, b0 + ((y - leads_1.HALO + (n >> 1) * 0.5 - 0.25) / squares_1.CORE) * side, P); };
        for (let y = 0; y < leads_1.RAST; y += 1)
            for (let x = 0; x < leads_1.RAST; x += 1) {
                const k = y * leads_1.RAST + x;
                if (was[k] < -150 || was[k] > 90)
                    continue;
                const sea = was[k] <= 0;
                let shore = false;
                for (let b = -2; b <= 2 && !shore; b += 1)
                    for (let a = -2; a <= 2 && !shore; a += 1) {
                        const u = x + a, v = y + b;
                        if (u >= 0 && v >= 0 && u < leads_1.RAST && v < leads_1.RAST && was[v * leads_1.RAST + u] <= 0 !== sea)
                            shore = true;
                    }
                if (shore)
                    shores.push(k);
            }
        const need = new Set();
        for (const k of shores)
            for (let n = 0; n < 4; n += 1) {
                at(k % leads_1.RAST, Math.floor(k / leads_1.RAST), n);
                (0, ball_1.whoAt)(3, P[0], P[1], P[2]);
                need.add(ball_1.WHO.name[0]);
            }
        const lack = this.lacks(need);
        if (lack.length > 0)
            yield lack;
        const all = new Map();
        for (const k of shores) {
            let land = 0;
            for (let n = 0; n < 4; n += 1) {
                at(k % leads_1.RAST, Math.floor(k / leads_1.RAST), n);
                (0, ball_1.whoAt)(3, P[0], P[1], P[2]);
                const g = this.piece(all, ball_1.WHO.name[0]).ground;
                if (g[Math.min(159, Math.round(ball_1.WHO.y[0])) * ball_1.KEEPS + Math.min(159, Math.round(ball_1.WHO.x[0]))] !== deep_1.GROUND.SEA)
                    land += 1;
            }
            if (land >= 3 || (land === 2 && was[k] > 0)) {
                h[k] = Math.max(h[k], 1);
                ground[k] = deep_1.GROUND.SLOPE;
            }
            else {
                h[k] = Math.min(h[k], -1);
                ground[k] = deep_1.GROUND.SEA;
            }
        }
        yield;
    }
    /** What a forefather hands down, reckoned if nobody has yet. */
    *landOf(name) { const had = this.handed.get(name); if (had !== undefined)
        return this.keep(this.handed, name, had, WIDES); const w = yield* this.wide(name); return { h: w.h, lines: w.lines }; }
    /** A river's cut, told once, by the level that digs it: how wide, and how much bare rock stands beside it. (x, y): a place of the square, in its samples. */
    *cutAt(p, x, y, water) {
        const m = Math.min(p.l, (0, leads_1.digsAt)(water, sizeOf)), t = 4 ** (p.l - m), I = Math.floor(p.i / t), J = Math.floor(p.j / t), name = (0, squares_1.nameOf)(m, p.f, I, J), h = (this.handed.get(name) ?? (yield* this.landOf(name))).h, within = (v) => Math.min(leads_1.RAST - 3, Math.max(2, v));
        const X = within(Math.round((p.i * squares_1.CORE + x) / t - I * squares_1.CORE) + leads_1.HALO), Y = within(Math.round((p.j * squares_1.CORE + y) / t - J * squares_1.CORE) + leads_1.HALO), k = Y * leads_1.RAST + X, c = (0, leads_1.cutOf)(m, Math.hypot(h[k + 1] - h[k - 1], h[k + leads_1.RAST] - h[k - leads_1.RAST]) / (2 * sizeOf(m)));
        return [c.wide, c.bare];
    }
    /** Everything a level knows of its own land, on the shares' raster. */
    *causes(p, big) {
        const { l, f, i, j, side, a0, b0, step } = p, { land } = this, P = [0, 0, 0], T = [0, 0, 0], n2 = shares_1.WIDE * shares_1.WIDE;
        const soft = (A, x, y) => { const u = (x + 16) / 8, v = (y + 16) / 8, c = Math.min(M - 2, Math.max(0, Math.floor(u))), r = Math.min(M - 2, Math.max(0, Math.floor(v))), s = u - c, t = v - r, k = r * M + c; return (A[k] * (1 - s) + A[k + 1] * s) * (1 - t) + (A[k + M] * (1 - s) + A[k + M + 1] * s) * t; };
        const o = { l, step, h: big.h, up: big.up, heat: new Float32Array(n2), cut: new Uint8Array(n2), gorge: new Float32Array(n2), flat: new Float32Array(n2).fill(9), soil: new Float32Array(n2), pole: [0, 1], soft: 0 }, water = new Uint8Array(n2), rain = new Float32Array(n2), sl = new Float32Array(n2), n = new Float32Array(n2);
        // The flat a river has worn beside itself, told by the lines: the great ones' from VALE, the lesser from PARISH.
        for (const [from, least, most] of [[4, 6e8, 1e13], [5, 4e7, 6e8]]) {
            const a = Math.min(l, from);
            if (a < 3 || (from === 5 && l < 5))
                continue;
            const t = 4 ** (l - a), I = Math.floor(i / t), J = Math.floor(j / t), LL = a === l ? big.lines : (yield* this.landOf((0, squares_1.nameOf)(a, f, I, J))).lines, ox = (i - I * t) * squares_1.CORE, oy = (j - J * t) * squares_1.CORE;
            for (let c = 0; c < LL.length; c += 5) {
                const q = LL[c + 4];
                if (q < least || q >= most)
                    continue;
                const half = (0.0165 * Math.sqrt(q)) / step, r = half * 1.5 + 1, x0 = LL[c] * t - ox, y0 = LL[c + 1] * t - oy, dx = LL[c + 2] * t - ox - x0, dy = LL[c + 3] * t - oy - y0, m = Math.max(1e-6, dx * dx + dy * dy);
                const xa = Math.max(0, Math.ceil(Math.min(x0, x0 + dx) - r) + shares_1.REACH), xb = Math.min(shares_1.WIDE - 1, Math.floor(Math.max(x0, x0 + dx) + r) + shares_1.REACH), ya = Math.max(0, Math.ceil(Math.min(y0, y0 + dy) - r) + shares_1.REACH), yb = Math.min(shares_1.WIDE - 1, Math.floor(Math.max(y0, y0 + dy) + r) + shares_1.REACH);
                for (let y = ya; y <= yb; y += 1)
                    for (let x = xa; x <= xb; x += 1) {
                        const u = x - shares_1.REACH - x0, v = y - shares_1.REACH - y0, e = Math.min(1, Math.max(0, (u * dx + v * dy) / m)), d = Math.hypot(u - e * dx, v - e * dy) / half, k = y * shares_1.WIDE + x;
                        if (d < o.flat[k])
                            o.flat[k] = d;
                    }
            }
            yield;
        }
        // Which samples a river cuts.
        const B = big.lines;
        for (let c = 0; c < B.length; c += 5) {
            const m = Math.max(1, Math.ceil(Math.hypot(B[c + 2] - B[c], B[c + 3] - B[c + 1]) * 2)), cut = B[c + 4] >= leads_1.WATERS[2] ? 2 : B[c + 4] >= leads_1.WATERS[1] ? 1 : 0;
            if (cut > 0)
                for (let t = 0; t <= m; t += 1) {
                    const x = Math.round(B[c] + ((B[c + 2] - B[c]) * t) / m) + shares_1.REACH, y = Math.round(B[c + 1] + ((B[c + 3] - B[c + 1]) * t) / m) + shares_1.REACH;
                    if (x >= 0 && y >= 0 && x < shares_1.WIDE && y < shares_1.WIDE)
                        o.cut[y * shares_1.WIDE + x] = Math.max(o.cut[y * shares_1.WIDE + x], cut);
                }
        }
        // THE CUTS its rivers lie in, while a sample is wider than they are.
        if (l < 5)
            for (let c = 0; c < B.length; c += 5) {
                const [wide, bare] = yield* this.cutAt(p, (B[c] + B[c + 2]) / 2, (B[c + 1] + B[c + 3]) / 2, B[c + 4]);
                if (wide >= step)
                    continue;
                const len = Math.hypot(B[c + 2] - B[c], B[c + 3] - B[c + 1]), m = Math.max(1, Math.ceil(len * 3));
                for (let t = 0; t < m; t += 1) {
                    const x = Math.round(B[c] + ((B[c + 2] - B[c]) * (t + 0.5)) / m) + shares_1.REACH, y = Math.round(B[c + 1] + ((B[c + 3] - B[c + 1]) * (t + 0.5)) / m) + shares_1.REACH;
                    if (x >= 0 && y >= 0 && x < shares_1.WIDE && y < shares_1.WIDE)
                        o.gorge[y * shares_1.WIDE + x] = Math.min(1, o.gorge[y * shares_1.WIDE + x] + (len / m) * Math.min(1, (2 * leads_1.BESIDE) / step) * bare);
                }
            }
        yield;
        // PATCHES OF SOIL and old burns, every size told once: by the first level that can hold it.
        const holds = (km, s) => (0, leads_1.smooth)(3, 7, (km * 1000) / s), WAVES = WAVES_KM.map((km, q) => ({ f: squares_1.RADIUS / (km * 1000), amp: 0.3 * 0.8 ** q, there: holds(km, step), fresh: holds(km, step) - (l > 2 ? holds(km, step * 4) : 0), o: q }));
        o.soft = 0.035 + 0.55 * Math.sqrt(WAVES.reduce((a, v) => a + (v.amp * (1 - v.there)) ** 2, 0));
        for (let y = 0; y < shares_1.WIDE; y += 1) {
            for (let x = 0; x < shares_1.WIDE; x += 1) {
                const k = y * shares_1.WIDE + x, X = x - shares_1.REACH, Y = y - shares_1.REACH, c = (Y + leads_1.HALO) * leads_1.RAST + X + leads_1.HALO, h = big.h[c], g = big.ground[c];
                (0, squares_1.facePoint)(f, a0 + (X / squares_1.CORE) * side, b0 + (Y / squares_1.CORE) * side, P);
                if (g === deep_1.GROUND.LAKE)
                    water[k] = shares_1.K.FRESH;
                else if (h <= 0 && (l < 3 || g === deep_1.GROUND.SEA))
                    water[k] = shares_1.K.SEA;
                o.heat[k] = soft(big.ch, X, Y) - (6.5 * Math.max(0, h)) / 1000;
                rain[k] = soft(big.cw, X, Y);
                sl[k] = soft(big.cs, X, Y);
                for (const v of WAVES) {
                    if (v.there <= 0 || (l > 2 && v.fresh <= 0))
                        continue;
                    const z = v.amp * (0, noise_1.snoise)(land.w.hillNoise, P[0] * v.f + 3.7 * v.o, P[1] * v.f - 1.9 * v.o, P[2] * v.f + 0.6 * v.o);
                    n[k] += v.there * z;
                    o.soil[k] += v.fresh * z;
                }
            }
            if (y % ROWS === ROWS - 1)
                yield;
        }
        const high = (u, v) => (0, squares_1.facePoint)(f, a0 + (u / squares_1.CORE) * side, b0 + (v / squares_1.CORE) * side, T)[1], way = (x, y) => { const u = high(x + 1, y) - high(x - 1, y), v = high(x, y + 1) - high(x, y - 1), m = Math.hypot(u, v) || 1, s = high(x, y) >= 0 ? 1 : -1; return [(s * u) / m, (s * v) / m]; }, a = way(0, 0), b = way(squares_1.CORE, 0), c = way(0, squares_1.CORE);
        o.pole = [a[0], a[1], (b[0] - a[0]) / squares_1.CORE, (b[1] - a[1]) / squares_1.CORE, (c[0] - a[0]) / squares_1.CORE, (c[1] - a[1]) / squares_1.CORE];
        return { o, water, rain, sl, n };
    }
    /** The first level that sees its own land says how much there is of each kind: who lives there by the climate, how much of it is wood, and what it can't see itself by the measured sums. */
    *firstParts(p, { o, rain, sl, n }, LL) {
        const { l, f, a0, b0, side, step } = p, { w } = this.land, out = new Float32Array(shares_1.WIDE * shares_1.WIDE * shares_1.LAND_KINDS), P = [0, 0, 0], plain = new Float32Array(shares_1.WIDE * shares_1.WIDE), { h } = o;
        // (How much of a sample is a great river's flat: its length there, times how wide its flat is.)
        for (let c = 0; c < LL.length; c += 5) {
            const len = Math.hypot(LL[c + 2] - LL[c], LL[c + 3] - LL[c + 1]), much = (len * 2 * 0.0165 * Math.sqrt(LL[c + 4])) / step, x = Math.round((LL[c] + LL[c + 2]) / 2) + shares_1.REACH, y = Math.round((LL[c + 1] + LL[c + 3]) / 2) + shares_1.REACH;
            if (x >= 0 && y >= 0 && x < shares_1.WIDE && y < shares_1.WIDE)
                plain[y * shares_1.WIDE + x] += much;
        }
        for (let y = 0; y < shares_1.WIDE; y += 1) {
            for (let x = 0; x < shares_1.WIDE; x += 1) {
                const k = y * shares_1.WIDE + x, q = k * shares_1.LAND_KINDS, c = (y - shares_1.REACH + leads_1.HALO) * leads_1.RAST + x - shares_1.REACH + leads_1.HALO, g = Math.hypot(h[c + 1] - h[c - 1], h[c + leads_1.RAST] - h[c - leads_1.RAST]) / (2 * step), heat = o.heat[k];
                (0, squares_1.facePoint)(f, a0 + ((x - shares_1.REACH) / squares_1.CORE) * side, b0 + ((y - shares_1.REACH) / squares_1.CORE) * side, P);
                const low = { stream: 1, lake: 0, sea: 0, up: (o.up[c] / 6100) * 8, run: () => 1, fp: Math.max(side / squares_1.CORE, 2.4e-4) }, lived = (0, life_1.lives)(w, P[0], P[1], P[2], heat, rain[k], ((sl[k] * 0.2454) / 0.19583) * (w.eight ? 3 : 1), low), grassy = lived === 'GRASS' || lived === 'SAVANNA', who = grassy ? 'GRASS' : (HERE[lived] ?? 'GRASS'), hollow = 1 - (0, leads_1.smooth)(1, 26, o.up[c]);
                const white = (0, leads_1.whiteWithin)(-9 + 5 * n[k] - heat, g, step), rock = (0, leads_1.steepWithin)(l, g, o.cut[k]) * (1 - 0.7 * white), bare = (0, leads_1.soilWithin)(l, g, o.cut[k]) * (1 - white);
                let left = 1;
                out[q + shares_1.K.SNOW] = white * (1 - 0.3 * rock);
                left -= out[q + shares_1.K.SNOW];
                out[q + shares_1.K.ROCK] = left * rock;
                left -= out[q + shares_1.K.ROCK];
                out[q + shares_1.K.SOIL] = left * bare;
                left -= out[q + shares_1.K.SOIL];
                if (grassy) {
                    const straw = left * (0, leads_1.strawOf)(rain[k], heat);
                    out[q + shares_1.K.STRAW] += straw;
                    left -= straw;
                }
                if (who in FOR) {
                    out[q + FOR[who]] += left;
                    continue;
                }
                const river = Math.min(0.9, plain[k]), flats = Math.max(river, o.flat[k] < 1 ? 1 - (0, leads_1.smooth)(0.55, 1.05, o.flat[k]) : 0), marsh = left * 0.03 * river;
                out[q + shares_1.K.MARSH] += marsh;
                left -= marsh;
                const s = (who === 'GRASS' ? -0.17 : 0.11) + 0.5 * (0, leads_1.smooth)(0.05, 0.4, g) + 0.12 * hollow * (1 - (0, leads_1.smooth)(0.02, 0.1, g)) + n[k], hangs = (0, leads_1.hangsWithin)(l, g, o.cut[k]), wood = left * Math.max((0, leads_1.smooth)(-o.soft, o.soft, s) * (1 - flats), hangs), /* (what is too steep to graze is wood in a grass climate as well) */ needle = who === 'NEEDLE' ? 1 : who === 'BROAD' ? 0 : 1 - (0, leads_1.smooth)(6, 8, heat);
                out[q + shares_1.K.NEEDLE] += wood * needle;
                out[q + shares_1.K.BROAD] += wood * (1 - needle);
                out[q + shares_1.K.MEADOW] += left - wood;
            }
            if (y % ROWS === ROWS - 1)
                yield;
        }
        return out;
    }
    /** At level 2 the parts are its own sums; where a river's cut runs, its bare walls lead. */
    alongRivers({ o }, leads) { for (let k = 0; k < o.gorge.length; k += 1)
        if (o.gorge[k] > 0)
            for (const [q, b] of [[shares_1.K.ROCK, 1], [shares_1.K.SOIL, leads_1.SOIL_BESIDE]])
                leads[k * shares_1.LAND_KINDS + q] = Math.round(512 * Math.log(Math.exp(leads[k * shares_1.LAND_KINDS + q]) + b * o.gorge[k])) / 512; return leads; }
    /** A square's shares, its forefathers' first. */
    *shares(name) {
        const had = this.told.get(name);
        if (had !== undefined)
            return this.keep(this.told, name, had, SHARES);
        const [l, f, i, j] = name.split('/').map(Number);
        if (l < 2)
            return this.top === null ? yield* this.ballShares(name) : this.keep(this.told, name, this.top(f, i, j), SHARES);
        const up = yield* this.shares((0, squares_1.nameOf)(l - 1, f, i >> 2, j >> 2)), p = placeOf(l, f, i, j), big = yield* this.wide(name), c = yield* this.causes(p, big);
        return yield* this.dealt(name, p, up, big, c);
    }
    *dealt(name, p, up, big, c) {
        const x = (p.i & 3) * 32, y = (p.j & 3) * 32, told = (0, shares_1.toldNothing)();
        let out;
        if (p.l === 2) {
            const parts = yield* this.firstParts(p, c, big.lines), leads = this.alongRivers(c, (0, shares_1.leadsOfParts)((0, shares_1.overlapped)(parts, c.water)));
            yield;
            out = (0, shares_1.deal)(up, x, y, leads, c.water, told, shares_1.ALL_OUTRIGHT);
        }
        else {
            const leads = (0, leads_1.leadsOf)(c.o, (0, shares_1.mixed)(up, x, y));
            yield;
            const walls = (0, leads_1.wallsOf)(c.o, (0, shares_1.living)(up, x, y));
            yield;
            out = (0, shares_1.deal)(up, x, y, leads, c.water, told, undefined, walls);
        }
        yield;
        return this.keep(this.told, name, out, SHARES);
    }
    /** THE SQUARE, levels 2 to 8 (and 0 and 1 where they are told from above): everything the drawer takes. */
    *square(name) {
        const [l, f, i, j] = name.split('/').map(Number);
        if (l === exports.NEAREST)
            return yield* this.nearest(name);
        if (l < 2)
            return yield* this.ball(name);
        const up = yield* this.shares((0, squares_1.nameOf)(l - 1, f, i >> 2, j >> 2)), p = placeOf(l, f, i, j), big = yield* this.wide(name), c = yield* this.causes(p, big), u = this.told.get(name) ?? (yield* this.dealt(name, p, up, big, c));
        const h = new Float32Array(N), kind = new Uint8Array(N), wet = new Uint8Array(N), cover = new Uint8Array(N), T = [0, 0, 0], { pole } = c.o, S = { l, f, i, j, h, kind, wet, cover, lines: big.own }, H = big.h, two = 2 * p.step;
        for (let y = 0; y < squares_1.SIDE; y += 1) {
            for (let x = 0; x < squares_1.SIDE; x += 1) {
                const k = y * squares_1.SIDE + x, o = k * shares_1.MANY, a = (y - squares_1.EDGE + leads_1.HALO) * leads_1.RAST + x - squares_1.EDGE + leads_1.HALO, q = (0, shares_1.leader)(u, o);
                h[k] = H[a];
                kind[k] = AS[q];
                if (q >= shares_1.K.FRESH)
                    continue;
                const wood = u[o + shares_1.K.BROAD] + u[o + shares_1.K.NEEDLE];
                if ((q === shares_1.K.BROAD || q === shares_1.K.NEEDLE) && u[o + shares_1.K.STRAW] > u[o + shares_1.K.MEADOW])
                    kind[k] = AS[shares_1.K.STRAW];
                cover[k] = Math.round((127 * wood) / shares_1.WHOLE) + (wood > 0 && u[o + shares_1.K.NEEDLE] >= u[o + shares_1.K.BROAD] ? 128 : 0);
                const X = x - squares_1.EDGE, Y = y - squares_1.EDGE, gx = (H[a + 1] - H[a - 1]) / two, gy = (H[a + leads_1.RAST] - H[a - leads_1.RAST]) / two, faces = gx * (pole[0] + pole[2] * X + pole[4] * Y) + gy * (pole[1] + pole[3] * X + pole[5] * Y), fl = big.ground[a];
                wet[k] = Math.round(255 * (0, leads_1.wetnessOf)(l, big.water[a], Math.sqrt(gx * gx + gy * gy), faces, Math.min(1, Math.abs((0, squares_1.facePoint)(f, -1 + ((i + X / squares_1.CORE) * 2) / 4 ** l, -1 + ((j + Y / squares_1.CORE) * 2) / 4 ** l, T)[1]) * 2.2), fl === deep_1.GROUND.FLOOR || fl === deep_1.GROUND.BED, big.up[a], c.rain[(Y + shares_1.REACH) * shares_1.WIDE + X + shares_1.REACH]));
            }
            if (y % (2 * ROWS) === 2 * ROWS - 1)
                yield;
        }
        const A = big.own;
        if (l < 5) {
            const cuts = new Float32Array(A.length / 6);
            for (let k = 0; k < cuts.length; k += 1) {
                const x = (A[k * 6] + A[k * 6 + 2]) / 2, y = (A[k * 6 + 1] + A[k * 6 + 3]) / 2;
                if (x < -16 || y < -16 || x > 144 || y > 144)
                    continue;
                const [wide] = yield* this.cutAt(p, x, y, A[k * 6 + 5]);
                cuts[k] = wide < p.step ? wide / 2 : 0;
            }
            S.cuts = cuts;
        }
        if (l < 4) {
            const courses = new Float32Array((A.length / 6) * 5);
            for (let k = 0, o = 0; k < A.length; k += 6, o += 5) {
                courses[o] = A[k];
                courses[o + 1] = A[k + 1];
                courses[o + 2] = A[k + 2];
                courses[o + 3] = A[k + 3];
                courses[o + 4] = A[k + 5];
            }
            S.courses = courses;
            yield;
            S.paper = (0, paper_1.paperOf)(u, h, courses, p.step);
        }
        return S;
    }
    /** The square of a level a place (a unit way) lies in, and where in it: 0 to 1 each way. */
    under(l, x, y, z) {
        const P = [x, y, z];
        let f = 0, top = -1;
        for (let m = 0; m < 6; m += 1) {
            const d = (0, squares_1.dot)(P, squares_1.FACES[m]);
            if (d > top) {
                top = d;
                f = m;
            }
        }
        const F = squares_1.FACES[f], t = 4 ** l, a = (((x * F[3] + y * F[4] + z * F[5]) / top + 1) / 2) * t, b = (((x * F[6] + y * F[7] + z * F[8]) / top + 1) / 2) * t, i = Math.floor(a), j = Math.floor(b);
        return { name: (0, squares_1.nameOf)(l, f, i, j), u: a - i, v: b - j };
    }
    /** How much of a place is wood by level 7, evenly between its samples; over 1 where it is needle wood. */
    woodAt(x, y, z) {
        const { name, u: s0, v: t0 } = this.under(7, x, y, z), u = this.woods.get(name);
        if (u === undefined)
            throw new Error(`nobody told the wood of ${name}`);
        const X = s0 * squares_1.CORE + squares_1.EDGE, Y = t0 * squares_1.CORE + squares_1.EDGE, c = X | 0, r = Y | 0, s = X - c, q = Y - r, k = r * squares_1.SIDE + c;
        let broad = 0, needle = 0;
        for (let n = 0; n < 4; n += 1) {
            const o = (k + (n & 1) + (n >> 1) * squares_1.SIDE) * shares_1.MANY, w = ((n & 1) === 1 ? s : 1 - s) * (n > 1 ? q : 1 - q);
            broad += u[o + shares_1.K.BROAD] * w;
            needle += u[o + shares_1.K.NEEDLE] * w;
        }
        const all = Math.min(1, (broad + needle) / shares_1.WHOLE);
        return all > 0.001 && needle > broad ? 1 + all : all;
    }
    /** METRE by the record. What its own pieces say is where; how much, level 7 has said. */
    *nearest(name) {
        const [l, f, i, j] = name.split('/').map(Number), up = yield* this.shares((0, squares_1.nameOf)(7, f, i >> 2, j >> 2)), p = placeOf(l, f, i, j), { a0, b0, side, step } = p, P = [0, 0, 0], own = (0, ball_1.nameOf)(l, f, i, j), found = new Set([own]);
        for (let y = 0; y <= squares_1.SIDE - 1; y += 3)
            for (let x = 0; x <= squares_1.SIDE - 1; x += 3) {
                (0, squares_1.facePoint)(f, a0 + ((x - squares_1.EDGE) / squares_1.CORE) * side, b0 + ((y - squares_1.EDGE) / squares_1.CORE) * side, P);
                const n = (0, ball_1.whoAt)(l, P[0], P[1], P[2]);
                for (let c = 0; c < n; c += 1)
                    found.add(ball_1.WHO.name[c]);
            }
        // (Its trees ask how much of their ground is wood: that is told first.)
        const lack = [...found].filter((n) => !this.metres.has(n));
        for (const n of found)
            this.holds.add(n);
        for (const n of lack) {
            const o = (0, ball_1.whereIs)(n);
            for (let b = 0; b < 5; b += 1)
                for (let a = 0; a < 5; a += 1) {
                    (0, squares_1.facePoint)(o.f, o.a0 + (-TREES_ROUND + (a / 4) * (1 + 2 * TREES_ROUND)) * o.side, o.b0 + (-TREES_ROUND + (b / 4) * (1 + 2 * TREES_ROUND)) * o.side, P);
                    const at = this.under(7, P[0], P[1], P[2]).name;
                    if (!this.woods.has(at))
                        this.keep(this.woods, at, yield* this.shares(at), 24);
                }
        }
        if (lack.some((n) => !this.metres.has(n)))
            yield lack.filter((n) => !this.metres.has(n));
        const all = new Map();
        for (const n of found) {
            const m = this.metres.get(n);
            if (m === undefined)
                throw new Error(`no METRE piece ${n}`);
            all.set(n, m);
        }
        const lay = Object.fromEntries(bed_1.LAYERS.map((w) => [w, new Float32Array(N)])), ground = new Uint8Array(N), moist = new Float32Array(N);
        for (let y = 0; y < squares_1.SIDE; y += 1) {
            for (let x = 0; x < squares_1.SIDE; x += 1) {
                const k = y * squares_1.SIDE + x;
                (0, squares_1.facePoint)(f, a0 + ((x - squares_1.EDGE) / squares_1.CORE) * side, b0 + ((y - squares_1.EDGE) / squares_1.CORE) * side, P);
                const many = (0, ball_1.whoAt)(l, P[0], P[1], P[2]);
                let top = 0;
                for (let c = 0; c < many; c += 1) {
                    const u = ball_1.WHO.x[c], v = ball_1.WHO.y[c], s = ball_1.WHO.k[c], m = all.get(ball_1.WHO.name[c]), uu = Math.min(u, 158.99), vv = Math.min(v, 158.99), rd = (g) => (0, field_1.between)(g, 160, uu, vv) * s;
                    lay.top[k] += rd(m.h);
                    lay.soil[k] += rd(m.soil) / 1000;
                    lay.sand[k] += rd(m.sand) / 1000;
                    lay.gravel[k] += rd(m.gravel) / 1000;
                    lay.sun[k] += rd(m.sun) / 255;
                    lay.wet[k] += rd(m.wet) / 255;
                    if (s > top) {
                        top = s;
                        const e = Math.min(159, Math.round(v)) * 160 + Math.min(159, Math.round(u));
                        ground[k] = m.lies[e] & 127;
                        moist[k] = m.wet[e] / 255;
                        lay.worn[k] = (m.lies[e] & 128) !== 0 || m.gravel[e] > 1100 ? 1 : 0;
                    }
                }
            }
            if (y % ROWS === ROWS - 1)
                yield;
        }
        // WHERE by its own piece: rock where the soil is thin, wood under the crowns; and dealt level 7's shares.
        const m = all.get(own), T = m.trees, crowns = new Uint8Array(ball_1.KEEPS * ball_1.KEEPS), fray = new Float32Array(shares_1.WIDE * shares_1.WIDE), { hillNoise } = this.land.w;
        for (let t = 0; t < T.length; t += 10) {
            if (T[t + 7] > 0)
                continue;
            const r = (T[t + 4] * 0.5) / step + 0.3;
            for (let y = Math.max(0, Math.ceil(T[t + 1] - r)); y <= Math.min(ball_1.KEEPS - 1, T[t + 1] + r); y += 1)
                for (let x = Math.max(0, Math.ceil(T[t] - r)); x <= Math.min(ball_1.KEEPS - 1, T[t] + r); x += 1)
                    if (Math.hypot(x - T[t], y - T[t + 1]) <= r)
                        crowns[y * ball_1.KEEPS + x] = 1;
        }
        for (let y = 0; y < shares_1.WIDE; y += 1)
            for (let x = 0; x < shares_1.WIDE; x += 1) {
                (0, squares_1.facePoint)(f, a0 + ((x - shares_1.REACH) / squares_1.CORE) * side, b0 + ((y - shares_1.REACH) / squares_1.CORE) * side, P);
                fray[y * shares_1.WIDE + x] = 0.7 * (0, noise_1.snoise)(hillNoise, (P[0] * squares_1.RADIUS) / 21, (P[1] * squares_1.RADIUS) / 21, (P[2] * squares_1.RADIUS) / 21) + 0.4 * (0, noise_1.snoise)(hillNoise, (P[0] * squares_1.RADIUS) / 8 + 5, (P[1] * squares_1.RADIUS) / 8, (P[2] * squares_1.RADIUS) / 8);
            }
        yield;
        const { leads, water } = (0, by_record_1.leadsOfMetre)(m, crowns, fray), u = (0, shares_1.deal)(up, (i & 3) * 32, (j & 3) * 32, leads, water, (0, shares_1.toldNothing)(), new Uint8Array(shares_1.MANY));
        yield;
        const kind = new Uint8Array(N), wet = new Uint8Array(N), cover = new Uint8Array(N);
        for (let k = 0; k < N; k += 1) {
            const o = k * shares_1.MANY;
            wet[k] = Math.round(255 * Math.min(1, moist[k]));
            kind[k] = finer_1.LAND[LIES[ground[k]] ?? 'SOIL'];
            if (u[o + shares_1.K.FRESH] > 0 || u[o + shares_1.K.SEA] > 0)
                continue;
            const q = (0, shares_1.leader)(u, o), wood = u[o + shares_1.K.BROAD] + u[o + shares_1.K.NEEDLE];
            cover[k] = Math.round((127 * wood) / shares_1.WHOLE) + (wood > 0 && u[o + shares_1.K.NEEDLE] >= u[o + shares_1.K.BROAD] ? 128 : 0);
            if ((0, by_record_1.serves)(ground[k], q))
                continue;
            kind[k] = AS[q];
            by_record_1.LAYER.soil = lay.soil[k];
            by_record_1.LAYER.sand = lay.sand[k];
            by_record_1.LAYER.gravel = lay.gravel[k];
            by_record_1.LAYER.wet = lay.wet[k];
            (0, by_record_1.layersFor)(q);
            lay.soil[k] = by_record_1.LAYER.soil;
            lay.sand[k] = by_record_1.LAYER.sand;
            lay.gravel[k] = by_record_1.LAYER.gravel;
            lay.wet[k] = by_record_1.LAYER.wet;
            wet[k] = Math.round(255 * Math.min(1, by_record_1.LAYER.wet));
        }
        const lines = [], A = m.lines, mt = (0, net_1.metric)(a0 + side / 2, b0 + side / 2), layers = { ...lay, knots: Float64Array.from(A), along: mt.along, skew: mt.skew, over: mt.over, x0: ball_1.EDGE, y0: ball_1.EDGE, per: 1 }, h = new Float32Array(N), cut = new Float32Array(N), over = new Float32Array(N);
        for (let c = 0; c < A.length; c += 12) {
            const n = A[c + 8];
            if (n < 0)
                continue;
            const x0 = A[c] - 16, y0 = A[c + 1] - 16, x1 = A[n * 12] - 16, y1 = A[n * 12 + 1] - 16, half = A[c + 3] / step + 3;
            if (Math.max(x0, x1) < -half || Math.max(y0, y1) < -half || Math.min(x0, x1) > squares_1.CORE + half || Math.min(y0, y1) > squares_1.CORE + half)
                continue;
            lines.push(x0, y0, x1, y1, A[c + 3], A[c + 7]);
        }
        (0, bed_1.dig)(layers, squares_1.SIDE, squares_1.EDGE, h, cut, over);
        return { l, f, i, j, h, kind, wet, cover, lines: Float32Array.from(lines), layers, cut, up: over };
    }
}
exports.RecordMade = RecordMade;
