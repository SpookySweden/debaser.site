"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Hand = exports.DUGS = exports.DUGF = exports.DUGV = exports.SINK = exports.BOWL = exports.STANDING = exports.LIMIT = exports.MOST = void 0;
exports.numbersOf = numbersOf;
exports.helperOf = helperOf;
/**
 * THE HAND (docs/lanes/dig/BRIEF.md): somebody digs or heaps, and it is there in the very next picture.
 *
 * A fresh STROKE is four numbers: where (two), how wide, how deep (under nought: a heap). They go to the card at once, and the card itself lowers by them the land's corners, its slopes, its hills' shade and all that lies there. After that, in a queue
 * with one limit a picture for all hands together, the strokes are taken into the numbers that are KEPT: skins, corners, tiles of things. Each kept piece remembers how many strokes it has taken; the card is told that with it and adds only those it lacks.
 *
 * THE SAME LAND FOR EVERYBODY: what is kept comes from the strokes in their order, by this file's sums, whichever way they were taken in. The card's own lowering is only for the eye and is never read back.
 */
const calm_kinds_1 = require("./calm-kinds");
const raise_1 = require("./raise");
const squares_1 = require("./squares");
/** The coarsest level that rock is told in: 390 m a sample, as a mean. */
const ROCKY = 4, floorOf = (s) => (s.rock === true ? ROCKY : COARSEST);
/** The most strokes the card is told at once; how many skins and milliseconds of the thread a picture may take to keep them; the coarsest level that is dug (its samples are 6 m apart). */
exports.MOST = 32;
exports.LIMIT = { ms: 2, skins: 2 };
/** Seconds a stroke that is taken back takes to go. */
const SINKS = 1.2;
/** Rocks whose light is told face by face (`lake-words.ts`), at the most: the newest. */
exports.STANDING = 24;
const COARSEST = 7, NET = 16, KEPT = 256;
/** For any program: the strokes, and how far one of them lowers the ground at `q` from its middle. */
exports.BOWL = `uniform vec4 uStroke[${exports.MOST}]; uniform int uStrokes; float bowl(vec2 q, vec2 s) { float u = 1.0 - dot(q, q) / (s.x * s.x); return u > 0.0 ? s.y * u * u : 0.0; }
`;
/** For what lies there: its row, lowered by what its tile has not taken yet (the upper eight bits of its number say how many it has). */
exports.SINK = `${exports.BOWL}vec4 sunk(vec4 a) { for (int k = int(iThing >> 24); k < uStrokes; k += 1) a.z -= bowl(a.xy - uStroke[k].xy, uStroke[k].zw); return a; }
`;
/** For the land's corners. How deep they lie under what they are kept as; and, for the cell, how the square lies in the hand's frame, how a sun's ray runs over its samples, and which layers hold it and the two squares above it, each with how many strokes it has. */
exports.DUGV = `${exports.BOWL}uniform vec3 uEast, uNorth; flat out vec4 vTurn, vGo; flat out ivec4 vAge; flat out vec2 vOver; flat out vec3 vNet;
float dugAt(vec3 r, int had) { float z = 0.0; if (uStrokes > had) { vec2 p = vec2(dot(r, uEast), dot(r, uNorth)); for (int k = had; k < uStrokes; k += 1) z += bowl(p - uStroke[k].xy, uStroke[k].zw); } return z; }
void dugTell(int ages, int level, int parent, vec3 up, vec3 ea, vec3 eb, vec3 R, vec3 U) {
  vTurn = vec4(dot(ea, uEast), dot(ea, uNorth), dot(eb, uEast), dot(eb, uNorth)); vAge = ivec4(ages % 33, (parent >> 9) & 63, ages / 33, parent >> 15); vOver = iFrom.zw; vGo = vec4(0); vNet = vec3(1, 0, 1); if (uStrokes <= vAge.x) return;
  float x = dot(up, R), y = dot(up, U), o = sqrt(max(1e-3, 1.0 - x * x - y * y)); vec2 ab = vec2(x, y) / o; float m = 1.0 + dot(ab, ab), la = sqrt(1.0 + ab.y * ab.y) / m, lean = -ab.x * ab.y / (m * m) / la, lb = sqrt(max(1e-6, (1.0 + ab.x * ab.x) / (m * m) - lean * lean)), wide = ${((2 * squares_1.RADIUS) / squares_1.CORE).toFixed(3)} * exp2(-2.0 * float(level));
  vNet = vec3(la, lean, lb); vec2 to = vec2(dot(uSun, ea), dot(uSun, eb)); float flatly = max(1e-3, length(to)); to /= flatly; vGo.y = to.y / lb; vGo.x = (to.x - vGo.y * lean) / la; vGo.z = dot(uSun, up) / flatly; vGo.w = wide;
}
`;
/**
 * For the land's cell: what the strokes its skin lacks do to its slope (x, y) and to how much sun the hills leave it (z). The way to the sun is walked as the skin's own maker walks it (`words.ts`, skinF), over the same heights, once as they are kept and once
 * with the strokes in them; what lies between the two is what changes. Only where a stroke lies on that way.
 */
exports.DUGF = `${exports.BOWL}uniform vec3 uEast, uNorth; flat in vec4 vTurn, vGo; flat in ivec4 vAge; flat in vec2 vOver; flat in vec3 vNet; uniform highp sampler2DArray uH; uniform vec3 uSoil;
float dugHigh(vec2 s, int layer) { return texture(uH, vec3((s + ${squares_1.EDGE}.5) / ${squares_1.SIDE}.0, float(layer))).r; }
float dugLack(vec2 p, int had, uint on) { float z = 0.0; for (int k = had; k < uStrokes; k += 1) if (((on >> uint(k)) & 1u) != 0u) z += bowl(p - uStroke[k].xy, uStroke[k].zw); return z; }
/* How much of the turf has slid off a wall as steep as this one is now (ground-words.ts, topOf: from 1.15 on turf is bare soil). */ float dugBare = 0.0;
vec3 dugLook(vec2 s, vec2 g, float px) {
  vec3 o = vec3(0); int own = vAge.x, over = vHow.x < 1.0 ? vAge.y : 99, first = min(own, over); if (uStrokes <= first) return o; vec2 p = vec2(dot(vR, uEast), dot(vR, uNorth)), to = vSun.x * vTurn.xy + vSun.y * vTurn.zw; float flatly = max(1e-3, length(to)); to /= flatly; uint on = 0u;
  for (int k = first; k < uStrokes; k += 1) { vec4 S = uStroke[k]; vec2 q = p - S.xy; float r2 = S.z * S.z, u = 1.0 - dot(q, q) / r2; if (u > 0.0 && k >= own) { vec2 z = 4.0 * S.w * u * q / r2; o.xy += vec2(dot(z, vTurn.xy), dot(z, vTurn.zw)); }
    float t = clamp(-dot(q, to), 0.0, abs(S.w) / max(0.03, vGo.z) * 1.5 + S.z); if (length(q + to * t) < S.z + 0.02) on |= 1u << uint(k); }
  /* (A steeper slope shows less of its bumps: what the skin has over the land's own slope there is turned with it.) */
  if (o.xy != vec2(0)) { float e = max(1.0, px); int L = int(vUV.z + 0.5); vec2 d = vec2(dugHigh(s + vec2(e, 0), L) - dugHigh(s - vec2(e, 0), L), dugHigh(s + vec2(0, e), L) - dugHigh(s - vec2(0, e), L)) * 0.5 / (e * vGo.w), was = vec2(d.x / vNet.x, 0); was.y = (d.y - was.x * vNet.y) / vNet.z; vec2 is = was + o.xy; dugBare = smoothstep(1.08, 1.22, length(is)) * (1.0 - smoothstep(1.08, 1.22, length(was))); o.xy += (g - was) * (sqrt((1.0 + dot(was, was)) / (1.0 + dot(is, is))) - 1.0); }
  if (on == 0u || vGo.z < 0.004) return o;
  /* z: how high it is here, dug; and how the land was when this skin was made, and the one it comes out of (its share of the colours). */
  float z = dugHigh(s, int(vUV.z + 0.5)) - dugLack(p, own, on), q = 1.5; vec3 lit = vec3(1), here = vec3(0, dugLack(p, own, on), dugLack(p, over, on)); int n = 0;
  for (int t = 0; t < 26; t += 1) {
    vec2 at = s + vGo.xy * q, a; for (int e = 0; e < 3; e += 1) { a = n == 0 ? at : n == 1 ? vOver + at * 0.25 : vec2(vSquare.xy & 15) * 8.0 + at * 0.0625; if (q * exp2(-2.0 * float(n)) > 40.0 || min(a.x, a.y) < -3.0 || max(a.x, a.y) > 130.0) n += 1; else break; }
    if (n > 2 || (n == 2 && vAge.w >= 511)) break;
    float way = q * vGo.w; vec2 r = p + to * way; float up = z + way * vGo.z + way * way / 12742000.0 - dugHigh(a, n == 0 ? int(vUV.z + 0.5) : n == 1 ? int(vWas.z + 0.5) : vAge.w) + dugLack(r, vAge[n], on);
    lit = min(lit, 0.5 + (up + here - vec3(0, dugLack(r, own, on), dugLack(r, over, on))) / max(0.04 * way, 1e-4)); if (max(lit.x, max(lit.y, lit.z)) <= 0.0) break; q *= 1.34;
  }
  lit = max(lit, 0.0); o.z = mix(lit.x - lit.z, lit.x - lit.y, vHow.x); return o;
}
`;
/**
 * For whoever makes a skin: it reads the heights and slopes of the squares above it, and those may not have taken every stroke yet. So it is told the same four numbers and how many of them each of those has, and a skin is right in whatever order they are
 * made. uNet: where the square's first sample lies in the hand's frame, and how far on the next one is, along and up.
 */
const DUGS = (above) => `${exports.BOWL}uniform vec3 uEast, uNorth; uniform vec2 uNet[3]; uniform int uHad[${above}];
float dugOver(int n, vec2 s) { float z = 0.0; if (uStrokes > uHad[n]) { vec2 p = uNet[0] + uNet[1] * s.x + uNet[2] * s.y; for (int k = uHad[n]; k < uStrokes; k += 1) z += bowl(p - uStroke[k].xy, uStroke[k].zw); } return z; }
vec2 dugLean(int n, vec2 s, vec3 ea, vec3 eb) { vec2 g = vec2(0); if (uStrokes > uHad[n]) { vec2 p = uNet[0] + uNet[1] * s.x + uNet[2] * s.y; for (int k = uHad[n]; k < uStrokes; k += 1) { vec2 q = p - uStroke[k].xy; float r2 = uStroke[k].z * uStroke[k].z, u = 1.0 - dot(q, q) / r2; if (u > 0.0) { vec2 z = 4.0 * uStroke[k].w * u * q / r2; g += vec2(z.x * dot(ea, uEast) + z.y * dot(ea, uNorth), z.x * dot(eb, uEast) + z.y * dot(eb, uNorth)); } } } return g; }
`;
exports.DUGS = DUGS;
/** What a skin's maker sends the card beside the heights: what lies there, how wet, what grows; and METRE's layers. */
function numbersOf(S) {
    const n = squares_1.SIDE * squares_1.SIDE, kind = new Uint8Array(n * 4), N = S.layers, { cut, up } = S;
    for (let k = 0; k < n; k += 1) {
        kind[k * 4] = S.kind[k];
        kind[k * 4 + 1] = S.wet[k];
        kind[k * 4 + 2] = S.cover[k];
    }
    (0, calm_kinds_1.calmKinds)(S, kind);
    if (N === undefined || cut === undefined || up === undefined)
        return { kind, lays: null };
    const A = new Float32Array(n * 4), B = new Float32Array(n * 4);
    for (let k = 0, o = 0; k < n; k += 1, o += 4) {
        A[o] = N.soil[k];
        A[o + 1] = N.sand[k];
        A[o + 2] = N.gravel[k];
        A[o + 3] = cut[k];
        B[o] = N.sun[k];
        B[o + 1] = N.wet[k];
        B[o + 2] = N.worn[k];
        B[o + 3] = up[k];
    }
    return { kind, lays: [A, B] };
}
/** `raw`: the land as nobody dug it, the same as the page's. What comes of it is made by the hand's own sums, so it is the same land to the last bit whoever makes it. `give`: a finished piece, and what of it may be handed over whole. */
function helperOf(raw, at, high, table = null) {
    let H = new Hand(at, high);
    const of = (l, f, i, j) => H.square(l, f, i, j, raw);
    return (w, give) => {
        if (w.anew === true)
            H = new Hand(at, high);
        for (const s of w.strokes)
            H.dig(s);
        const n = H.strokes.length;
        if (w.lakes === true && table !== null) {
            const T = table(H, H.strokes, raw);
            give({ n, name: 'lakes', lakes: T }, [...T.maps.map((m) => m.buffer), T.brooks.buffer]);
        }
        for (const name of w.skins) {
            const [l, f, i, j] = name.split('/').map(Number), S = of(l, f, i, j);
            if (S === null)
                continue;
            const h = Float32Array.from(S.h), ready = numbersOf(S);
            give({ n, name, skin: { h, ready } }, [h.buffer, ready.kind.buffer, ...(ready.lays ?? []).map((v) => v.buffer)]);
        }
        for (const [g, f, i, j] of w.nodes) {
            const m = (0, squares_1.makeNode)(g, f, i, j, g > 0 ? (0, squares_1.makeNode)(g - 1, f, i >> 1, j >> 1, null) : null), p = m.parent, S = of(m.l, m.f, m.si, m.sj), A = p === null ? null : of(p.l, p.f, p.si, p.sj);
            if (S === null || (p !== null && A === null))
                continue;
            const row = new Float32Array(squares_1.FLOATS), base = (0, squares_1.cornersOf)(m, S, A, row);
            give({ n, name: m.name, node: { row, base, low: m.low, high: m.high, off: m.off } }, [row.buffer]);
        }
    };
}
class Hand {
    /** The strokes that truly stand, in their order. */
    get standing() { return this.ghost === null ? this.strokes : this.strokes.slice(0, -1); }
    got(m) { if (this.anew)
        return; /* (still of the strokes before one was taken back) */ /* (still of the strokes before one was taken back) */ if (m.lakes !== undefined) {
        this.lakes?.took(m.lakes);
        return;
    } const key = m.skin === undefined ? `n${m.name}` : m.name; this.asked.delete(key); const had = this.arrived.get(key); if (had === undefined || had.n < m.n)
        this.arrived.set(key, m); }
    /** `at`: the place (a unit way) whose east and north the strokes are told in, the same as the near things'; `high`: about how high its ground is. */
    constructor(at, high) {
        this.at = at;
        this.high = high;
        /** Every stroke there ever was, in its order. */
        this.strokes = [];
        this.told = { ms: 0, skins: 0, pieces: 0, waiting: 0, active: 0, over: 0 };
        this.limit = { ...exports.LIMIT };
        /** The thread's clock, milliseconds (a bench whose card is the thread itself puts its own here). */
        this.now = () => performance.now();
        /** All before this one are kept everywhere. */
        this.first = 0;
        this.scan = 0;
        this.queue = [];
        this.waits = new Map();
        this.tookSkin = new Map();
        this.tookNode = new WeakMap();
        this.tookTile = new Uint32Array(0);
        this.dug = new Map();
        this.net = new Map();
        this.clock = 0;
        this.rows = new Float32Array(exports.MOST * 4);
        this.call = null;
        /** The trees that stand there, and fall (`fell.ts`). */
        this.fell = null;
        /** The water that runs into what is dug beside the river (`pool.ts`). */
        this.pool = null;
        /** The rocks and the water they hold back (`lakes.ts`); null: nobody has raised any. */
        this.lakes = null;
        /** Who works out the water in a thread of its own (`water-helper.ts`); null: the page does. */
        this.water = null;
        /** The coarsest level a stroke is told in: lower once there is rock. */
        this.floor = COARSEST;
        /** Who helps (`helperOf`, in a thread of its own); null: the page keeps all by itself. What it has made comes back through `got`. */
        this.helper = null;
        this.arrived = new Map();
        this.asked = new Map();
        this.sent = 0;
        this.picture = 0;
        this.before = 0;
        /** How many strokes the skin has that is being made just now; -1: all there are. */
        this.making = -1;
        this.sunk = 0;
        /** THE ROCK THAT IS JUST RISING, while the key is held: only the card knows it, and it may change at every picture. Let go (`letGo`), it is a stroke like any other. */
        this.live = null;
        this.livesIn = false;
        this.up = 0;
        /** A moment goes by, before anything is drawn: what falls falls on, its shadow with it. */
        this.dt = 0;
        /**
         * TAKEN BACK: a stroke goes, and it never was. Nothing that is kept can be told to forget one, so: once all is kept, it is put last in the list, as a GHOST, and what it touches is made anew without it, out of the land as nobody touched it and all other
         * strokes, so many pieces a picture. Those lack it now, so the card adds it to them as it adds any fresh stroke, and one sees nothing of it. When all are made it sinks on the card, in `SINKS` seconds, and is struck from the list.
         */
        this.going = [];
        this.later = [];
        this.ghost = null;
        /** How much of the ghost still stands. */
        this.ghostUp = 1;
        /** The helper begins again with the strokes that are left. */
        this.anew = false;
        this.rowsWas = new Map();
        /** Something was dug since the last picture, or falls. */
        this.fresh = false;
        /** Where, for the shadows (`shade.ts`, change): the ground was dug, a tree is falling, or it has come to lie. */
        this.moved = [];
        this.warmed = 0;
        this.idle = null;
        /**
         * About how much of the picture is wrong for want of each skin: over every node that is shown under a stroke, how much of the stroke lies on it, by the third power of how far off (two for its size, one for how flatly one looks at it); its own skin and
         * the one that comes out of share it as they share its colours.
         */
        this.wrong = new Map();
        const l = Math.hypot(at[0], at[2]), e = [at[2] / l, 0, -at[0] / l];
        this.F = [e, [at[1] * e[2], at[2] * e[0] - at[0] * e[2], -at[1] * e[0]], at];
        this.wider = 1 + high / squares_1.RADIUS;
    }
    /** A stroke: the card is told in this very picture. What can be seen is chosen by how high things are, so tiles and nodes there are loosened at once; they are taken up in their turn. */
    dig(s) {
        if (this.ghost !== null) {
            this.later.push(s);
            return;
        }
        if (s.rock === true)
            this.floor = ROCKY;
        const n = this.strokes.length;
        this.strokes.push(s);
        for (let b = Math.floor((s.y - s.r) / NET); b <= Math.floor((s.y + s.r) / NET); b += 1)
            for (let a = Math.floor((s.x - s.r) / NET); a <= Math.floor((s.x + s.r) / NET); a += 1) {
                const k = a * 1048576 + b, had = this.net.get(k);
                if (had === undefined)
                    this.net.set(k, [n]);
                else
                    had.push(n);
            }
        this.call?.loosen(s.x, s.y, s.r, s.deep);
        this.fell?.dug(s);
        if (s.rock !== true)
            this.pool?.dug(s);
        this.lakes?.came(s, n);
        this.moved.push([s.x, s.y, s.r, s.rock === true ? 'rock' : 'dug']);
        this.fresh = true;
    }
    /** Rock comes up at a place, by now so high (`up`, metres); `most`: how high it may get, so that what is seen is chosen for that from the start. */
    rise(x, y, r, up, most) { const had = this.live; if (had === null || had.x !== x || had.y !== y || had.r !== r) {
        this.livesIn = false;
        this.live = { x, y, r, deep: -most, rock: true };
        this.lakes?.rises(this.live);
    } if (this.up !== up)
        this.moved.push([x, y, r, 'dug']); this.up = up; this.fresh = true; }
    /** `as`: how a stroke is written down (`hand-store.ts`), so that it is the same one when it comes back. */
    letGo(at, as = (s) => s) { const s = this.live; this.live = null; if (s === null || this.up < 0.5) {
        this.lakes?.rises(null);
        return null;
    } const done = as({ ...s, deep: -this.up, at }); this.lakes?.rises(null); this.dig(done); return done; }
    go(dt) { this.dt += dt; this.pool?.go(dt); if (this.fell !== null && this.fell.go(dt, this.moved))
        this.fresh = true; }
    /**
     * How high the land lies at a place, everything dug: out of the finest squares that are always told alike (10 cm a sample), or, until those are here, out of coarser ones. The same number for everybody.
     */
    heightAt(x, y, raw) {
        const [e, n, u] = this.F, v = [0, 1, 2].map((c) => u[c] + (x * e[c] + y * n[c]) / squares_1.RADIUS);
        let f = 0, top = -1;
        squares_1.FACES.forEach((F, k) => { const d = (0, squares_1.dot)(v, F); if (d > top) {
            top = d;
            f = k;
        } });
        const F = squares_1.FACES[f], a = ((v[0] * F[3] + v[1] * F[4] + v[2] * F[5]) / top + 1) / 2, b = ((v[0] * F[6] + v[1] * F[7] + v[2] * F[8]) / top + 1) / 2;
        for (let l = 10; l >= COARSEST; l -= 1) {
            const t = 4 ** l, i = Math.floor(a * t), j = Math.floor(b * t), S = raw(l, f, i, j);
            if (S === null)
                continue;
            const p = (a * t - i) * squares_1.CORE + squares_1.EDGE, q = (b * t - j) * squares_1.CORE + squares_1.EDGE, c = Math.floor(p), r = Math.floor(q), s = p - c, w = q - r, k = r * squares_1.SIDE + c, h = S.h;
            let z = (h[k] * (1 - s) + h[k + 1] * s) * (1 - w) + (h[k + squares_1.SIDE] * (1 - s) + h[k + squares_1.SIDE + 1] * s) * w;
            const was = z;
            for (const g of this.net.get(Math.floor(x / NET) * 1048576 + Math.floor(y / NET)) ?? []) {
                const o = this.strokes[g];
                if (o.rock === true) {
                    z += (0, raise_1.rockAt)(x - o.x, y - o.y, o.r, -o.deep, (0, raise_1.seedOf)(o.x, o.y), 0);
                    continue;
                }
                const m = 1 - ((x - o.x) ** 2 + (y - o.y) ** 2) / (o.r * o.r);
                if (m > 0)
                    z -= o.deep * m * m;
            }
            return { z, was, fine: l === 10 };
        }
        return null;
    }
    /** Nothing is being taken back just now. */
    get rests() { return this.ghost === null && this.going.length === 0; }
    /** The last stroke that still stands. */
    newest() { const L = [...this.strokes.slice(0, this.count), ...this.later]; for (let k = L.length - 1; k >= 0; k -= 1)
        if (!this.going.includes(L[k]))
            return L[k]; return null; }
    takeBack(s) { if (!this.strokes.includes(s) || this.going.includes(s) || this.ghost?.s === s)
        return false; this.going.push(s); this.fresh = true; return true; }
    /** How many strokes truly count: the ghost, always the last, doesn't. */
    get count() { return this.strokes.length - (this.ghost === null ? 0 : 1); }
    netted(s, n) { for (let b = Math.floor((s.y - s.r) / NET); b <= Math.floor((s.y + s.r) / NET); b += 1)
        for (let a = Math.floor((s.x - s.r) / NET); a <= Math.floor((s.x + s.r) / NET); a += 1) {
            const k = a * 1048576 + b, had = this.net.get(k);
            if (had === undefined)
                this.net.set(k, [n]);
            else
                had.push(n);
        } }
    haunt(d, raw, sun, dt) {
        const { strokes } = this;
        if (this.ghost === null) {
            if (this.going.length === 0 || this.queue.length > 0 || this.scan < strokes.length || this.first < strokes.length)
                return;
            const s = this.going.shift(), k = strokes.indexOf(s), n = strokes.length - 1;
            if (k < 0)
                return;
            strokes.splice(k, 1);
            strokes.push(s);
            this.dug.clear();
            this.net.clear();
            strokes.forEach((o, i) => { if (i < n)
                this.netted(o, i); });
            this.arrived.clear();
            this.asked.clear();
            this.sent = 0;
            this.anew = true;
            const lit = this.shaded(s, sun), pieces = [], had = new Set();
            // (Coarse ones are made first, for a finer skin reads the slopes and heights of those above it: so they lie at the list's end.)
            const walk = (m) => { if (m.l >= floorOf(s)) {
                if (m.slot >= 0 && this.touches(m.l, m.f, m.si, m.sj, s, 8)) {
                    pieces.push(m);
                    this.tookNode.set(m, n + 1);
                }
                if (!had.has(m.square) && d.has(m.square) && this.touches(m.l, m.f, m.si, m.sj, lit, 8)) {
                    had.add(m.square);
                    pieces.push(m.square);
                    this.tookSkin.set(m.square, n + 1);
                }
            } if (m.kids !== null)
                for (const c of m.kids)
                    walk(c); };
            for (const m of d.roots)
                walk(m);
            const level = (p) => (typeof p === 'number' ? 99 : typeof p === 'string' ? Number(p.split('/')[0]) : p.l + 0.5);
            pieces.sort((a, b) => level(b) - level(a));
            this.call?.touched(s.x, s.y, s.r, (t) => { this.tookTile[t] = n + 1; pieces.unshift(t); });
            this.ghost = { s, pieces, left: 1 };
            this.ghostUp = 1;
            this.scan = this.first = this.before = n;
            if (!strokes.some((o, i) => i < n && o.rock === true))
                this.floor = COARSEST;
            return;
        }
        const g = this.ghost, n = this.count;
        if (g.pieces.length > 0) {
            const t0 = this.now();
            for (let did = 0; g.pieces.length > 0 && (did === 0 || this.now() - t0 < this.limit.ms * 2); did += 1) {
                if (!this.unmake(g.pieces[g.pieces.length - 1], d, raw))
                    break;
                g.pieces.pop();
            }
            this.fresh = true;
            return;
        }
        g.left -= dt / SINKS;
        const u = Math.max(0, g.left);
        this.ghostUp = u * u * (3 - 2 * u);
        this.moved.push([g.s.x, g.s.y, g.s.r, 'dug']);
        this.fresh = true;
        this.lakes?.ebbs(g.s, this.ghostUp);
        if (g.left > 0)
            return;
        strokes.pop();
        if (g.s.rock === true)
            this.moved.push([g.s.x, g.s.y, g.s.r, 'rock']);
        this.ghost = null;
        this.ghostUp = 1;
        this.sunk = n;
        for (const [k, v] of this.tookSkin)
            if (v > n)
                this.tookSkin.set(k, n);
        for (let t = 0; t < this.tookTile.length; t += 1)
            if (this.tookTile[t] > n)
                this.tookTile[t] = n;
        const clamp = (m) => { if ((this.tookNode.get(m) ?? 0) > n)
            this.tookNode.set(m, n); m.kids?.forEach(clamp); };
        d.roots.forEach(clamp);
        this.lakes?.went();
        for (const s of this.later.splice(0))
            this.dig(s);
    }
    /** One piece made as if the ghost had never been; false: its land isn't here yet. */
    unmake(key, d, raw) {
        if (typeof key === 'number') {
            const c = this.call, was = this.rowsWas.get(key);
            if (was !== undefined)
                c.cut.rows.set(was, c.cut.from[key] * 8);
            this.tookTile[key] = 0;
            this.tile(key);
            return true;
        }
        if (typeof key === 'string') {
            if (!d.has(key))
                return true;
            const [l, f, i, j] = key.split('/').map(Number), S = this.square(l, f, i, j, raw);
            if (S === null)
                return false;
            d.skin(S, key);
            return true;
        }
        if (key.slot < 0)
            return true;
        const over = key.parent, S = this.square(key.l, key.f, key.si, key.sj, raw), A = over === null ? null : this.square(over.l, over.f, over.si, over.sj, raw);
        if (S === null || (over !== null && A === null))
            return false;
        d.corners(key, S, A);
        this.madeNode(key);
        return true;
    }
    /** What can be seen is chosen by how low and how high a node is: those under fresh strokes are told so before anything is chosen. */
    sink(roots) { this.lakes?.lift(roots); if (this.live !== null && !this.livesIn) {
        this.livesIn = true;
        this.loosen(roots, this.live);
    } for (; this.sunk < this.strokes.length; this.sunk += 1)
        this.loosen(roots, this.strokes[this.sunk]); }
    loosen(roots, s) {
        const walk = (n) => { const p = this.spot(n.f, s), k = 2 / 2 ** n.g; if (p === null)
            return; const m = (s.r * 1.7) / squares_1.RADIUS + k * 0.13, a = p[0] - n.i * k, b = p[1] - n.j * k; if (a < -m || a > k + m || b < -m || b > k + m)
            return; if (n.l >= floorOf(s)) {
            if (s.deep > 0)
                n.low -= s.deep;
            else
                n.high -= s.deep;
            const r = s.r / squares_1.RADIUS;
            if (a > -r && a < k + r && b > -r && b < k + r)
                for (let e = 0; e < 2; e += 1) {
                    const h = (n.wide / squares_1.STEPS) * (2 << e);
                    n.off[e] = Math.max(n.off[e], 0.6 * Math.abs(s.deep) * Math.min(1, (h * h) / (2 * s.r * s.r)));
                }
        } if (n.kids !== null)
            for (const c of n.kids)
                walk(c); };
        for (const n of roots)
            walk(n);
    }
    /** Where a stroke lies on a face, in halves of the face from its corner; null: it isn't on it. */
    spot(f, s) {
        const F = squares_1.FACES[f], [e, n, u] = this.F, v = [0, 1, 2].map((c) => u[c] + (s.x * e[c] + s.y * n[c]) / squares_1.RADIUS), d = (0, squares_1.dot)(v, F);
        if (d <= 0.5)
            return null;
        return [(v[0] * F[3] + v[1] * F[4] + v[2] * F[5]) / d + 1, (v[0] * F[6] + v[1] * F[7] + v[2] * F[8]) / d + 1];
    }
    /** Does a stroke lie on a square, or within so many of its samples of it? */
    touches(l, f, i, j, s, more) {
        const p = this.spot(f, s);
        if (p === null)
            return false;
        const t = (4 ** l * squares_1.CORE) / 2, m = (s.r / squares_1.RADIUS) * t * 1.6 + more, a = p[0] * t - i * squares_1.CORE, b = p[1] * t - j * squares_1.CORE;
        return a > -m && a < squares_1.CORE + m && b > -m && b < squares_1.CORE + m;
    }
    /** Does the card still have to be told of a stroke for a square, one it lacks (it has `had` of them) and that lies on it or, by its shade, reaches it? All others are drawn without the dig's words. */
    lacks(l, f, i, j, had) {
        const step = (2 * squares_1.RADIUS) / (4 ** l * squares_1.CORE);
        for (let k = this.first + had, n = this.first + this.many; k < n; k += 1) {
            const s = this.strokes[k];
            if (this.touches(l, f, i, j, s, squares_1.EDGE + 2 + ((Math.abs(s.deep) * 50 + s.r) * 1.6) / step))
                return true;
        }
        return false; /* (50: how far the look walks at the most, `dugLook`.) */
    }
    /** Which strokes from `n` on touch a square, in their order. */
    *on(l, f, i, j, n) {
        const { strokes } = this, last = this.count;
        if (last - n <= 64) {
            for (let k = n; k < last; k += 1)
                if (this.touches(l, f, i, j, strokes[k], squares_1.EDGE + 2))
                    yield strokes[k];
            return;
        }
        // (Many: only those of the net's cells it lies over.)
        const t = 4 ** l, F = squares_1.FACES[f], [e, m, u] = this.F;
        let x0 = 1e12, x1 = -1e12, y0 = 1e12, y1 = -1e12;
        for (let k = 0; k < 4; k += 1) {
            const a = -1 + (2 * (i + (k & 1 ? 1.06 : -0.06))) / t, b = -1 + (2 * (j + (k & 2 ? 1.06 : -0.06))) / t, P = [0, 1, 2].map((c) => F[c] + a * F[3 + c] + b * F[6 + c]), d = (0, squares_1.dot)(P, u);
            if (d <= 0)
                return;
            const x = ((0, squares_1.dot)(P, e) / d) * squares_1.RADIUS, y = ((0, squares_1.dot)(P, m) / d) * squares_1.RADIUS;
            x0 = Math.min(x0, x);
            x1 = Math.max(x1, x);
            y0 = Math.min(y0, y);
            y1 = Math.max(y1, y);
        }
        const all = new Set();
        for (let b = Math.floor(y0 / NET); b <= Math.floor(y1 / NET); b += 1)
            for (let a = Math.floor(x0 / NET); a <= Math.floor(x1 / NET); a += 1)
                for (const k of this.net.get(a * 1048576 + b) ?? [])
                    if (k >= n)
                        all.add(k);
        for (const k of [...all].sort((a, b) => a - b))
            if (this.touches(l, f, i, j, strokes[k], squares_1.EDGE + 2))
                yield strokes[k];
    }
    /** A square with every stroke in it that there is: what was added since the last time is added to the same numbers, so it is the same land whenever it was asked for. */
    square(l, f, i, j, raw) {
        const from = raw(l, f, i, j);
        if (from === null || l < this.floor || this.count === 0)
            return from;
        const name = (0, squares_1.nameOf)(l, f, i, j);
        let q = this.dug.get(name);
        if (q === undefined || q.from !== from) {
            if (this.dug.size >= KEPT) {
                let old = '', at = 1e18;
                for (const [k, v] of this.dug)
                    if (v.used < at) {
                        at = v.used;
                        old = k;
                    }
                this.dug.delete(old);
            }
            this.dug.set(name, (q = { S: null, from, n: 0, used: 0 }));
        }
        q.used = this.clock += 1;
        for (const s of this.on(l, f, i, j, q.n)) {
            if (l < floorOf(s))
                continue;
            if (s.rock === true && q.own !== true) {
                q.S = (0, raise_1.ownOf)(q.S ?? from);
                q.own = true;
            }
            if (q.S === null)
                q.S = { ...from, h: Float32Array.from(from.h) };
            this.lower(q.S, s);
        }
        q.n = this.count;
        return q.S ?? from;
    }
    lower(S, s) {
        const p = this.spot(S.f, s);
        if (p === null)
            return;
        const t = 4 ** S.l, half = (t * squares_1.CORE) / 2, F = squares_1.FACES[S.f], [e, n, u] = this.F, one = squares_1.RADIUS / half, high = -s.deep, seed = (0, raise_1.seedOf)(s.x, s.y), m = ((s.rock === true ? (0, raise_1.reachOf)(s.r, one) : s.r) / squares_1.RADIUS) * half * 1.6 + 2, a0 = p[0] * half - S.i * squares_1.CORE, b0 = p[1] * half - S.j * squares_1.CORE, r2 = s.r * s.r;
        const x0 = Math.max(-squares_1.EDGE, Math.floor(a0 - m)), x1 = Math.min(squares_1.SIDE - squares_1.EDGE - 1, Math.ceil(a0 + m)), y0 = Math.max(-squares_1.EDGE, Math.floor(b0 - m)), y1 = Math.min(squares_1.SIDE - squares_1.EDGE - 1, Math.ceil(b0 + m));
        // (Where on it a sample lies, from the stroke's middle.)
        const from = (x, y) => { const a = -1 + (2 * (S.i + x / squares_1.CORE)) / t, b = -1 + (2 * (S.j + y / squares_1.CORE)) / t, P = [0, 1, 2].map((c) => F[c] + a * F[3 + c] + b * F[6 + c]), d = (0, squares_1.dot)(P, u) / squares_1.RADIUS; return [(0, squares_1.dot)(P, e) / d - s.x, (0, squares_1.dot)(P, n) / d - s.y]; };
        if (s.rock === true)
            (0, raise_1.parted)(S, (x, y) => { const [v, w] = from(x, y); return (0, raise_1.rockAt)(v, w, s.r, high, seed, one); });
        for (let y = y0; y <= y1; y += 1)
            for (let x = x0; x <= x1; x += 1) {
                const a = -1 + (2 * (S.i + x / squares_1.CORE)) / t, b = -1 + (2 * (S.j + y / squares_1.CORE)) / t, X = F[0] + a * F[3] + b * F[6], Y = F[1] + a * F[4] + b * F[7], Z = F[2] + a * F[5] + b * F[8], d = X * u[0] + Y * u[1] + Z * u[2];
                const v = ((X * e[0] + Y * e[1] + Z * e[2]) / d) * squares_1.RADIUS - s.x, w = ((X * n[0] + Y * n[1] + Z * n[2]) / d) * squares_1.RADIUS - s.y;
                if (s.rock === true) {
                    const q = (0, raise_1.rockAt)(v, w, s.r, high, seed, one), at = (y + squares_1.EDGE) * squares_1.SIDE + x + squares_1.EDGE;
                    if (q > 0) {
                        S.h[at] += q;
                        (0, raise_1.rocked)(S, at, q);
                    }
                    continue;
                }
                const k = 1 - (v * v + w * w) / r2;
                if (k > 0)
                    S.h[(y + squares_1.EDGE) * squares_1.SIDE + x + squares_1.EDGE] -= s.deep * k * k;
            }
    }
    /** How many of the strokes the card is told a piece has already. */
    age(took) { return Math.max(0, Math.min(exports.MOST, took - this.first)); }
    skinAge(name) { return this.age(this.tookSkin.get(name) ?? 0); }
    nodeAge(n) { return this.age(this.tookNode.get(n) ?? 0); }
    /** A skin or a node's corners were made just now, out of `square`: they have all there is. */
    madeSkin(name) { this.tookSkin.set(name, this.making < 0 ? this.count : this.making); }
    madeNode(n) { this.tookNode.set(n, this.count); this.lakes?.lifts(n); }
    /** Another card, or none: everything will be made anew. (Tiles are the thread's own numbers and stay.) */
    lost() { this.pool?.lost(); this.tookSkin.clear(); this.tookNode = new WeakMap(); for (const q of this.queue)
        if (q.kind !== 2)
            this.waits.delete(this.keyOf(q)); this.queue = this.queue.filter((q) => q.kind === 2); }
    /** The strokes the card must know, from an eye (metres in the frame) or, for things, from the frame's own nought. */
    told4(eye) {
        const { rows, strokes, first } = this, n = this.many;
        for (let k = 0; k < n; k += 1) {
            const s = strokes[first + k], w = eye === null ? 1 : this.wider;
            rows[k * 4] = s.x * w - (eye === null ? 0 : eye[0]);
            rows[k * 4 + 1] = s.y * w - (eye === null ? 0 : eye[1]);
            rows[k * 4 + 2] = s.r;
            rows[k * 4 + 3] = s.rock === true ? 0 : s === this.ghost?.s ? s.deep * this.ghostUp : s.deep;
        }
        return rows;
    }
    get many() { return Math.min(exports.MOST, this.strokes.length - this.first); }
    /** The program in use is told them. `eye`: on the ball, for the land; null for things. */
    tell(gl, at, eye) {
        const n = this.many;
        gl.uniform1i(at.uStrokes, n);
        if (n > 0)
            gl.uniform4fv(at.uStroke, this.told4(eye === null ? null : [(0, squares_1.dot)(eye, this.F[0]), (0, squares_1.dot)(eye, this.F[1]), 0]), 0, n * 4);
        if (eye !== null) {
            gl.uniform3fv(at.uEast, this.F[0]);
            gl.uniform3fv(at.uNorth, this.F[1]);
        }
    }
    /** The second program is told the rocks beside them, at the same numbers: where (from the eye), half how wide, how high; and their own numbers. */
    tellRocks(gl, at, eye) {
        const { strokes, first } = this, n = this.many, R = new Float32Array(exports.MOST * 4), I = new Int32Array(exports.MOST), ex = (0, squares_1.dot)(eye, this.F[0]), ey = (0, squares_1.dot)(eye, this.F[1]);
        for (let k = 0; k < n; k += 1) {
            const s = strokes[first + k];
            if (s.rock !== true)
                continue;
            R[k * 4] = s.x * this.wider - ex;
            R[k * 4 + 1] = s.y * this.wider - ey;
            R[k * 4 + 2] = s.r;
            R[k * 4 + 3] = -s.deep * (s === this.ghost?.s ? this.ghostUp : 1);
            I[k] = (0, raise_1.seedOf)(s.x, s.y);
        }
        const v = this.live;
        if (at.uLive)
            gl.uniform4f(at.uLive, v === null ? 0 : v.x * this.wider - ex, v === null ? 0 : v.y * this.wider - ey, v === null ? 1 : v.r, v === null ? 0 : this.up);
        if (at.uLiveSeed)
            gl.uniform1i(at.uLiveSeed, v === null ? 0 : (0, raise_1.seedOf)(v.x, v.y));
        gl.uniform4fv(at.uRock, R);
        gl.uniform1iv(at.uSeed, I);
        if (at.uStands) {
            const S = strokes.filter((s) => s.rock === true && s !== this.ghost?.s).slice(-exports.STANDING), A = new Float32Array(exports.STANDING * 4), N = new Int32Array(exports.STANDING);
            S.forEach((s, k) => { A.set([s.x * this.wider - ex, s.y * this.wider - ey, s.r, -s.deep], k * 4); N[k] = (0, raise_1.seedOf)(s.x, s.y); });
            gl.uniform4fv(at.uStands, A);
            gl.uniform1iv(at.uStandsN, N);
            gl.uniform1i(at.uStanding, S.length);
        }
    }
    /** The same hand with these strokes alone: for whoever asks how the land would be with them. */
    with(strokes) { const H = new Hand(this.at, this.high); for (const s of strokes)
        H.dig(s); return H; }
    /** The hand's frame, for whoever reckons in it: east, north, up, and how much wider it is at its ground's height. */
    get frame() { return this.F; }
    get width() { return this.wider; }
    /** ...and whoever makes the skin of a square of level `l`; `names`: it and those above it. */
    tellSkin(gl, at, S, names) {
        const n = S.l < COARSEST ? 0 : Math.max(0, Math.min(this.many, (this.making < 0 ? this.count : this.making) - this.first)), { F: [e, m, u] } = this;
        gl.uniform1i(at.uStrokes, n);
        if (n === 0)
            return;
        gl.uniform4fv(at.uStroke, this.told4(null), 0, n * 4);
        gl.uniform3fv(at.uEast, e);
        gl.uniform3fv(at.uNorth, m);
        const F = squares_1.FACES[S.f], t = 4 ** S.l, P = [[0, 0], [squares_1.CORE, 0], [0, squares_1.CORE]].map(([x, y]) => { const a = -1 + (2 * (S.i + x / squares_1.CORE)) / t, b = -1 + (2 * (S.j + y / squares_1.CORE)) / t, p = [0, 1, 2].map((c) => F[c] + a * F[3 + c] + b * F[6 + c]), d = (0, squares_1.dot)(p, u) / squares_1.RADIUS; return [(0, squares_1.dot)(p, e) / d, (0, squares_1.dot)(p, m) / d]; });
        gl.uniform2fv(at.uNet, [P[0][0], P[0][1], (P[1][0] - P[0][0]) / squares_1.CORE, (P[1][1] - P[0][1]) / squares_1.CORE, (P[2][0] - P[0][0]) / squares_1.CORE, (P[2][1] - P[0][1]) / squares_1.CORE]);
        gl.uniform1iv(at.uHad, names.map((k, q) => (q === 0 ? n : this.skinAge(k))));
    }
    /** Every pit once more, for running water that begins again (`pool.ts`). */
    poolAgain() { this.pool?.again(); for (let k = 0; k < this.count; k += 1)
        if (this.strokes[k].rock !== true)
            this.pool?.dug(this.strokes[k]); }
    /** The tiles' ages for the list (`call-up.ts`). */
    ages() { const c = this.call; if (c === null)
        return; if (this.tookTile.length !== c.cut.tiles)
        this.tookTile = new Uint32Array(c.cut.tiles); const { tookTile: T, first } = this, A = c.ages; for (let t = 0; t < A.length; t += 1) {
        const v = T[t] - first;
        A[t] = v <= 0 ? 0 : v > exports.MOST ? exports.MOST : v;
    } }
    keyOf(q) { return q.kind === 0 ? q.name : q.kind === 1 ? q.node : q.tile; }
    put(key, i, kind, rank, near) {
        const had = this.waits.get(key);
        if (had !== undefined) {
            had.near = Math.min(had.near, near);
            return;
        }
        const q = { kind, rank, near, seen: 0, had: i, name: kind === 0 ? key : '', node: kind === 1 ? key : null, tile: kind === 2 ? key : -1 };
        this.waits.set(key, q);
        this.queue.push(q);
    }
    /** A stroke with the shade it throws, as one round place. */
    shaded(s, sun) { const flat = Math.hypot(sun[0], sun[1]), shade = sun[2] > 0.004 && flat > 1e-3 ? Math.min(60, (Math.abs(s.deep) * flat) / sun[2]) : 0, u = flat > 1e-3 ? sun[0] / flat : 0, v = flat > 1e-3 ? sun[1] / flat : 0; return { x: s.x - (u * shade) / 2, y: s.y - (v * shade) / 2, r: s.r + shade / 2, deep: 0 }; }
    /**
     * What the i-th stroke touches, found in its turn. What isn't waiting has every earlier stroke that touches it, so it lacks this one alone; unless it was made since, and has it already.
     * A skin holds the hills' shade too, so it is touched as far as the stroke's own shade falls: `sun` is the way to it, in the frame.
     */
    find(s, i, d, eye, sun) {
        const near = Math.max(0, Math.hypot(s.x - eye[0], s.y - eye[1]) - s.r), S2 = this.shaded(s, sun);
        const walk = (n) => {
            const p = this.spot(n.f, S2), k = 2 / 2 ** n.g;
            if (p === null)
                return;
            const m = (S2.r * 1.7) / squares_1.RADIUS + k * 0.13 + 12 / 4 ** Math.max(floorOf(s), n.l) / squares_1.CORE, a = p[0] - n.i * k, b = p[1] - n.j * k;
            if (a < -m || a > k + m || b < -m || b > k + m)
                return;
            if (n.l >= floorOf(s)) {
                const q = this.spot(n.f, s), w = (s.r * 1.7) / squares_1.RADIUS + k * 0.13 + 12 / 4 ** n.l / squares_1.CORE, x = q[0] - n.i * k, y = q[1] - n.j * k;
                if (n.slot >= 0 && x > -w && x < k + w && y > -w && y < k + w && (this.tookNode.get(n) ?? 0) <= i) {
                    if (!this.waits.has(n))
                        this.tookNode.set(n, i);
                    this.put(n, i, 1, 100 + n.g, near);
                }
                if (d.has(n.square) && (this.tookSkin.get(n.square) ?? 0) <= i && this.touches(n.l, n.f, n.si, n.sj, S2, 8)) {
                    if (!this.waits.has(n.square))
                        this.tookSkin.set(n.square, i);
                    this.put(n.square, i, 0, n.l, near);
                }
            }
            if (n.kids !== null)
                for (const c of n.kids)
                    walk(c);
        };
        for (const n of d.roots)
            walk(n);
        this.call?.touched(s.x, s.y, s.r, (t) => { if (this.tookTile[t] <= i) {
            if (!this.waits.has(t))
                this.tookTile[t] = i;
            this.put(t, i, 2, 50, near);
        } });
    }
    /** WARMED UP while nobody digs: a browser makes fast code of what it has run some dozens of times, and the first pit would be found and dug ten times as slowly. A stroke that is none, over a square that is nobody's; nothing comes of it. */
    warm(d, eye, sun) {
        if (this.warmed >= 60)
            return;
        this.warmed += 1;
        const s = { x: eye[0], y: eye[1], r: 1, deep: 0.5 };
        this.find(s, -1, d, eye, sun);
        for (let f = 0; f < 6; f += 1) {
            const p = this.spot(f, s), t = 4 ** 10;
            if (p === null || Math.max(p[0], p[1]) >= 2 || Math.min(p[0], p[1]) < 0)
                continue;
            this.idle ?? (this.idle = new Float32Array(squares_1.SIDE * squares_1.SIDE));
            this.lower({ l: 10, f, i: Math.floor((p[0] * t) / 2), j: Math.floor((p[1] * t) / 2), h: this.idle }, s);
        }
    }
    /** One tile's things take the strokes they lack. */
    tile(t) {
        const c = this.call, { rows, from } = c.cut, n = this.count;
        if (this.tookTile[t] < n && !this.rowsWas.has(t))
            this.rowsWas.set(t, rows.slice(from[t] * 8, from[t + 1] * 8)); /* (as it lay before any stroke, for one that is taken back) */
        for (let a = this.tookTile[t]; a < n; a += 1) {
            const s = this.strokes[a], r2 = s.r * s.r;
            for (let k = from[t]; k < from[t + 1]; k += 1) {
                const o = k * 8;
                if (rows[o + 2] < -1e8)
                    continue;
                if (s.rock === true) {
                    const up = (0, raise_1.rockAt)(rows[o] - s.x, rows[o + 1] - s.y, s.r, -s.deep, (0, raise_1.seedOf)(s.x, s.y), 0);
                    if (up > 0.3)
                        rows[o + 2] = -1e9;
                    else
                        rows[o + 2] += up; /* (What stood there is under the rock.) */
                    continue;
                }
                const u = 1 - ((rows[o] - s.x) ** 2 + (rows[o + 1] - s.y) ** 2) / r2;
                if (u > 0)
                    rows[o + 2] -= s.deep * u * u;
            }
        }
        this.tookTile[t] = n;
        c.anew(t);
    }
    hadOf(q) { return q.kind === 0 ? (this.tookSkin.get(q.name) ?? 0) : q.kind === 1 ? (this.tookNode.get(q.node) ?? 0) : this.tookTile[q.tile]; }
    weigh(d, eyeAt) {
        const { wrong, strokes } = this, up = Math.max(1, (0, squares_1.dot)(eyeAt, this.at) - squares_1.RADIUS * this.wider), ex = (0, squares_1.dot)(eyeAt, this.F[0]), ey = (0, squares_1.dot)(eyeAt, this.F[1]), P = [];
        wrong.clear();
        for (let k = this.first; k < strokes.length; k += 1) {
            const s = strokes[k], r = s.r / squares_1.RADIUS;
            for (let f = 0; f < 6; f += 1)
                P[f] = this.spot(f, s);
            for (const pick of d.shown) {
                const n = pick.node, p = P[n.f];
                if (p === null || n.l < floorOf(s))
                    continue;
                const side = 2 / 2 ** n.g, x = p[0] - n.i * side, y = p[1] - n.j * side, w = Math.min(side, x + r) - Math.max(0, x - r);
                if (w <= 0)
                    continue;
                const h = Math.min(side, y + r) - Math.max(0, y - r);
                if (h <= 0)
                    continue;
                const X = (Math.min(side, Math.max(0, x)) - x) * squares_1.RADIUS, Y = (Math.min(side, Math.max(0, y)) - y) * squares_1.RADIUS, away = Math.max(up, Math.hypot(s.x + X - ex, s.y + Y - ey)), much = (w * h * squares_1.RADIUS * squares_1.RADIUS) / away ** 3, share = d.share(pick), above = share > 0 ? (0, squares_1.nameOf)(n.l - 1, n.f, n.si >> 2, n.sj >> 2) : '';
                // (Where a node's steps are wide beside the stroke, how many corners it is drawn with hangs on its true shape: a few such, they go before all.)
                if ((this.tookNode.get(n) ?? 0) <= k)
                    wrong.set(n, (wrong.get(n) ?? 0) + much * (n.wide / squares_1.STEPS > s.r / 16 ? 1e6 : 1e-6));
                if ((this.tookSkin.get(n.square) ?? 0) <= k)
                    wrong.set(n.square, (wrong.get(n.square) ?? 0) + much * (1 - share) + 1e-12);
                if (share > 0 && (this.tookSkin.get(above) ?? 0) <= k)
                    wrong.set(above, (wrong.get(above) ?? 0) + much * share);
            }
        }
    }
    /**
     * THE KEEPING, once a picture: so many milliseconds of the thread and so many skins for all hands together, one piece at least (and the skins in the picture that its number allows, for they are what one sees). SKINS IN THE PICTURE FIRST, those by which most of it is wrong before all: the card's own lowering is right in all else, but
     * what a skin's colours make of a new slope only its maker knows. Then what waits longest, coarse before fine; when the card's room for strokes runs short, whatever holds the oldest is
     * kept at any cost. `eye`: metres in the ball's own frame; `sun`: on the ball.
     */
    keep(d, raw, eyeAt, sunAt) {
        const t0 = this.now(), { limit, strokes, told, F } = this, eye = [(0, squares_1.dot)(eyeAt, F[0]), (0, squares_1.dot)(eyeAt, F[1]), 0], sun = [(0, squares_1.dot)(sunAt, F[0]), (0, squares_1.dot)(sunAt, F[1]), (0, squares_1.dot)(sunAt, F[2])];
        this.haunt(d, raw, sun, this.dt);
        this.dt = 0;
        const n = this.count;
        told.skins = told.pieces = 0;
        if (this.call !== null && this.tookTile.length !== this.call.cut.tiles)
            this.tookTile = new Uint32Array(this.call.cut.tiles);
        // (Six strokes a picture at the least are looked up, some 0.2 ms each: what nobody has found can't go first. And never fewer than the card's room asks.)
        for (let k = 0; this.scan < n && (k < 6 || this.scan < n - 6 - exports.MOST / 2); k += 1) {
            this.find(strokes[this.scan], this.scan, d, eye, sun);
            this.scan += 1;
        }
        if (this.fell !== null) {
            let k = 0;
            this.fell.keep(() => (k += 1) <= 6 || this.now() - t0 < limit.ms * 0.5, this.moved);
        }
        this.picture += 1;
        const fresh = this.before;
        this.before = n;
        if (n === this.scan && this.queue.length === 0) {
            this.first = n;
            told.waiting = told.active = 0;
            told.ms = this.now() - t0;
            this.arrived.clear();
            this.warm(d, eye, sun);
            return;
        }
        const tight = n - this.first > exports.MOST - 10;
        if (this.queue.length > 0) {
            this.weigh(d, eyeAt);
            for (const q of this.queue) {
                q.had = this.hadOf(q);
                q.seen = q.kind === 2 ? 0 : (this.wrong.get(q.kind === 0 ? q.name : q.node) ?? 0);
            }
            this.queue.sort((a, b) => b.seen - a.seen || a.had - b.had || a.rank - b.rank || a.near - b.near);
        }
        const helps = this.helper !== null, wish = { strokes: [], skins: [], nodes: [] };
        /** One piece; false: its land isn't here yet. */
        const one = (q) => {
            const key = q.kind === 2 ? '' : q.kind === 0 ? q.name : `n${q.node.name}`, m = key === '' ? undefined : this.arrived.get(key);
            if (m !== undefined)
                this.arrived.delete(key);
            if (m !== undefined && m.n > this.hadOf(q)) {
                // (Made elsewhere: only handed on. What was dug since then it lacks, and waits on for it if that touches it.)
                if (m.skin !== undefined && d.has(q.name)) {
                    const [l, f, i, j] = q.name.split('/').map(Number), from = raw(l, f, i, j);
                    if (from === null)
                        return false;
                    this.making = m.n;
                    d.skin({ ...from, ...m.skin }, q.name);
                    this.making = -1;
                    told.skins += 1;
                }
                if (m.node !== undefined && q.node.slot >= 0) {
                    const N = q.node;
                    d.row(N, m.node.row, m.node.base);
                    N.low = m.node.low;
                    N.high = m.node.high;
                    N.off = m.node.off;
                    this.tookNode.set(N, m.n);
                    this.lakes?.lifts(N);
                }
                told.pieces += 1;
                let more = false;
                const [l, f, i, j] = (q.kind === 0 ? q.name : q.node.square).split('/').map(Number);
                for (let k = m.n; k < this.scan && !more; k += 1)
                    more = this.touches(l, f, i, j, this.shaded(strokes[k], sun), 8);
                if (!more)
                    this.waits.delete(this.keyOf(q));
                return true;
            }
            if (q.kind === 0) {
                if (d.has(q.name) && this.hadOf(q) < n) {
                    const [l, f, i, j] = q.name.split('/').map(Number), S = this.square(l, f, i, j, raw);
                    if (S === null)
                        return false;
                    d.skin(S, q.name);
                    told.skins += 1;
                }
            }
            else if (q.kind === 1) {
                const m = q.node;
                if (m.slot >= 0 && q.had < n) {
                    const S = this.square(m.l, m.f, m.si, m.sj, raw), over = m.parent, A = over === null ? null : this.square(over.l, over.f, over.si, over.sj, raw);
                    if (S === null || (over !== null && A === null))
                        return false;
                    d.corners(m, S, A);
                    this.madeNode(m);
                }
            }
            else if (q.had < n)
                this.tile(q.tile);
            this.waits.delete(this.keyOf(q));
            told.pieces += 1;
            return true;
        };
        for (const q of this.queue) {
            const must = q.had < n - exports.MOST || (tight && q.had < this.first + 8);
            if (!must) {
                const full = told.pieces > 0 && this.now() - t0 > limit.ms;
                if (q.kind === 0 ? told.skins >= limit.skins || (full && q.seen === 0) : full)
                    continue;
                // (With a helper the page makes by itself only what must be right in this very picture: skins in it that were touched just now. All else is asked for, and made here after all if it doesn't come.)
                if (helps && q.kind !== 2) {
                    const key = q.kind === 0 ? q.name : `n${q.node.name}`;
                    if (!this.arrived.has(key) && !(q.kind === 0 && q.seen > 0 && q.had >= fresh && n > fresh)) {
                        const since = this.asked.get(key);
                        if (since === undefined || this.picture - since < 12) {
                            if (since === undefined && (q.kind === 0 ? wish.skins.length < 6 : wish.nodes.length < 40) && this.asked.size < 60) {
                                this.asked.set(key, this.picture);
                                if (q.kind === 0)
                                    wish.skins.push(q.name);
                                else {
                                    const m = q.node;
                                    wish.nodes.push([m.g, m.f, m.i, m.j]);
                                }
                            }
                            continue;
                        }
                        this.asked.delete(key);
                    }
                }
            }
            one(q);
        }
        if (helps && (wish.skins.length > 0 || wish.nodes.length > 0 || this.sent < n)) {
            wish.strokes = strokes.slice(this.sent, n);
            this.sent = n;
            if (this.anew) {
                wish.anew = true;
                this.anew = false;
            }
            this.helper(wish);
        }
        const rest = this.queue.filter((q) => this.waits.has(this.keyOf(q)));
        this.queue = rest;
        let least = this.scan;
        for (const q of rest)
            least = Math.min(least, this.hadOf(q));
        this.first = Math.max(this.first, least);
        told.waiting = rest.length + n - this.scan;
        told.active = n - this.first;
        if (told.active > exports.MOST)
            told.over += 1;
        told.ms = this.now() - t0;
    }
}
exports.Hand = Hand;
