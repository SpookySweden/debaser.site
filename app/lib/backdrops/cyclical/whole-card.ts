import { BUFFER, device, TEXTURE, type GpuBuffer, type GpuCanvas, type GpuDevice, type GpuPass, type GpuPipeline } from './cloth-compute';
import { BELTS } from './one-dark';
import { BUNCH, bunchesSeen } from './whole-blocks';
import { EATS } from './whole-dark';
import { betweenOf, GONE, type GrainAsk } from './whole-grains';
import { BAYER, DOTS, DOUBLINGS, FINE, inksAt, LEVELS, LITS, NEARS, SCALE, shadesAt, STEP, WARM } from './whole-ink';
import { ALL, ASKS, EACH, ease, LAW, massOf, TABLES, tablesOf } from './whole-laws';
import type { Matter } from './whole-matter';
import { BODY } from './whole-points';
import type { Sheet } from './whole-paint';

/**
 * THE WHOLE ROAD on the graphics card (WebGPU): `whole-laws.ts`, step by step as `whole-grains.ts` has it, in whole-number sums, so that the order in which a card does its work changes nothing. In turn: every dot of the cloth as the eye has
 * it; every piece's threads dealt (a few points at once, many put on a list, sixty-four at a time); the list; the map's own dots; what was gathered as light and ink; onto the canvas.
 */
const f = (x: number): string => (Number.isInteger(x) ? `${x}.0` : String(x));
const AT = TABLES.size + 257 * NEARS;
const T = { ink: TABLES.size, levels: AT, shades: AT + LEVELS.length, all: AT + LEVELS.length + SCALE.tones + 1 };
/** A thread with no more points in a piece than this lays them at once; the others go on the list, for which there is this much room. */
const ATONCE = 6;
const LIST = 1 << 21;
/** Points to a place on the list, and places that are laid together: a card works sixty-four at a time, and a thread seldom has so many in one piece. Sixteen dots to a thread as well, so that the sixty-four fetch them together. */
const PART = 16;
const TOGETHER = 64 / PART;
/** Stretches a long thread is asked in, each for itself, whether one sees it. */
const STRETCHES = 16;
/** Numbers a cell gathers: light, warm, far back, near the dark; the galaxies' red, green, blue; one left over; the map's own dots' red, green, blue, and how much of it they cover. */
export const CELL = 12;
/** So many middles of the one dark at most. */
const MIDDLES = 8;
/** The words of `U`, in bytes. */
const WORDS = 160 + MIDDLES * 16;

const HEAD = `
struct U { at: vec3f, far: f32, turn: vec4f, size: vec2f, scale: f32, f: f32, gap: f32, step: f32, mass: f32, fine: f32, count: u32, side: u32, k: u32, n: u32, ground: vec3f, dots: f32, layer: f32, light: f32, zAt: f32, maps: f32, sheets: u32, late: f32, gain: f32, faces: f32, reach: f32, band: f32, darks: u32, kept: f32, shift: f32, sift: f32, spare1: f32, spare2: f32, mids: array<vec4f, ${MIDDLES}> };
@group(0) @binding(0) var<uniform> u: U;
fn clamp01(x: f32) -> f32 { return clamp(x, 0.0, 1.0); }
fn ease(x: f32) -> f32 { let t = clamp01(x); return t * t * (3.0 - 2.0 * t); }
fn mixed(a: u32, b: u32) -> u32 { var v = (a ^ (b * 0x9e3779b1u)) * 0x85ebca6bu; v = (v ^ (v >> 13u)) * 0xc2b2ae35u; return v ^ (v >> 16u); }
fn share(v: u32) -> f32 { return f32(v >> 8u) / 16777216.0; }`;

const EYE = `${HEAD}
@group(0) @binding(1) var<storage, read> home: array<u32>;
@group(0) @binding(2) var<storage, read> dots: array<vec2u>;
@group(0) @binding(3) var<storage, read_write> now: array<vec4u>;
fn lo(v: u32) -> f32 { return f32(extractBits(i32(v), 0u, 16u)); }
fn hi(v: u32) -> f32 { return f32(i32(v) >> 16u); }
@compute @workgroup_size(256) fn main(@builtin(global_invocation_id) id: vec3u) {
  let i = id.x; if (i >= u.count) { return; }
  let a = dots[u.k * u.count + i]; let b = dots[(u.k + 1u) * u.count + i]; let h = home[i];
  let from0 = (vec3f(f32(h & 1023u), f32((h >> 10u) & 1023u), f32((h >> 20u) & 1023u)) + 0.25) * u.gap - 1.0 - u.at; let began = from0 - 2.0 * floor(from0 * 0.5 + 0.5);
  let p = began + mix(vec3f(lo(a.x), hi(a.x), lo(a.y)), vec3f(lo(b.x), hi(b.x), lo(b.y)), u.f) * u.step;
  let Z = p.z * u.turn.x - p.x * u.turn.y; let ta = f32((a.y >> 16u) & 255u); let tb = f32((b.y >> 16u) & 255u);
  let e = vec3f(p.x * u.turn.x + p.z * u.turn.y, p.y * u.turn.z - Z * u.turn.w, u.far + Z * u.turn.z + p.y * u.turn.w);
  now[i] = vec4u(bitcast<vec3u>(e), (u32(mix(ta, tb, u.f) * 128.0) << 16u) | (a.y >> 24u));
}`;

/** What both that lay have: a thread's sixteen dots (four to each of four steps along it), what it is there, and one of its points laid. `kept`: where the sixteen are kept, `many` threads' at once. */
const LAYS = (kept: string, many: number) => `${HEAD}
@group(0) @binding(1) var<storage, read> pieces: array<u32>;
@group(0) @binding(2) var<storage, read> which: array<u32>;
@group(0) @binding(3) var<storage, read> now: array<vec4u>;
@group(0) @binding(4) var<storage, read> T: array<f32>;
@group(0) @binding(5) var<storage, read_write> cells: array<atomic<u32>>;
var<${kept}> D: array<vec3f, ${16 * many}>; var<${kept}> E: array<vec2f, ${16 * many}>; /* (where this one's sixteen begin) */ var<private> b0: u32;
struct Thread { mine: u32, begins: u32, s: u32, rank: f32, p: f32, r: f32, told: f32, many: f32, luck: f32, each: f32, great: f32, moved: f32 };
fn keyOf(c: vec3u, n: u32) -> u32 { return (c.x * 73856093u) ^ (c.y * 19349663u) ^ (c.z * 83492791u) ^ (n * 0x5bd1e995u); }
fn cornerOf(piece: u32) -> vec3u { return vec3u(piece & 1023u, (piece >> 10u) & 1023u, (piece >> 20u) & 1023u); }
fn axis(way: u32) -> vec3i { return vec3i(select(0, 1, way == 0u), select(0, 1, way == 1u), select(0, 1, way == 2u)); }
/* (the box closes on itself) */
fn slotAt(v: vec3i) -> u32 { let s = i32(u.side); let w = (v + s) % s; return which[u32((w.z * s + w.y) * s + w.x)]; }
/* how much of the piece there is: the round cut is ours, about what one looks at (thereOf), a byte */
fn hereOf(piece: u32) -> f32 {
  let d = (vec3f(cornerOf(piece)) + 0.75) * u.gap - 1.0 - u.at; let p = d - 2.0 * floor(d * 0.5 + 0.5); let uneven = ${f(BODY.waves)} * (sin(5.1 * p.x + 1.3) * sin(4.3 * p.y + 0.4) + sin(4.7 * p.z + 2.1) * sin(5.6 * p.x + 0.9));
  return floor(255.0 * (1.0 - ease((length(p) + uneven - ${f(BODY.full)}) / ${f(BODY.none - BODY.full)})) + 0.5);
}
fn placeOf(d: vec4u) -> vec3f { return bitcast<vec3f>(d.xyz); }
fn whatOf(d: vec4u) -> vec2f { return vec2f(f32(d.w >> 16u) / 128.0, f32(d.w & 255u)); }
/* one of the sixteen, round the box; where it is torn by that, or a dot is missing, the nearest there is */
fn sixteen(piece: u32, way: u32, slot: u32) {
  let corner = vec3i(cornerOf(piece)); let along = axis(way); let across = axis((way + 1u) % 3u); let up = axis((way + 2u) % 3u); let j = i32(slot / 4u); let c = slot % 4u; let side = corner + across * i32(c & 1u) + up * i32(c >> 1u);
  var d = now[slotAt(side + along * select(1, 0, j < 2))]; if (j == 0 || j == 3) { let its = slotAt(side + along * (j - 1)); if (its != 0xffffffffu) { let outer = now[its]; if (distance(placeOf(outer), placeOf(d)) <= ${f(LAW.torn)}) { d = outer; } } } D[b0 + slot] = placeOf(d); E[b0 + slot] = whatOf(d);
}
fn toldAt(g: f32) -> f32 { return ease((log2(g * u.gap) - ${f(LAW.told)}) / ${f(LAW.telling)}); }
fn roomFor(thick: u32, g: f32, away: f32, drawn: f32) -> f32 { return g * u.gap * u.gap * clamp(drawn, 0.3, 3.0) / (${f(3 * LAW.stand)} * away * T[${TABLES.root}u + thick]); }
fn pointsOf(long: f32, g: f32, away: f32) -> f32 { return clamp(${f(LAW.fine)} * u.fine * pow(long * g, ${f(LAW.bend)}) * (u.gap / away), ${f(LAW.least)} * min(1.0, 2.0 * u.fine), ${f(LAW.most)}); }
fn rankOf(column: u32, s: u32) -> f32 { return f32(s) + share(mixed(column, ${ASKS.rank}u + s)); }
fn columnOf(piece: u32, way: u32) -> u32 { return keyOf(select(cornerOf(piece), vec3u(1023u), vec3<bool>(way == 0u, way == 1u, way == 2u)), u.n + way); }
/* what a thread is in this piece, from the eight of its dots that are the piece's own corners */
fn threadOf(piece: u32, way: u32, s: u32, opens: u32) -> Thread {
  let times = f32(1u << opens); let moved = fract(u.shift * times);
  let o = D[b0 + 4u]; let z = D[b0 + 11u]; let long = max(max(distance(D[b0 + 8u], o), distance(D[b0 + 5u], o)), max(distance(D[b0 + 6u], o), distance(z, o))); let away = max((o.z + z.z) * 0.5, ${f(LAW.passed)} * u.far); let g = u.scale / away;
  let column = columnOf(piece, way); let mine = keyOf(cornerOf(piece), u.n + way); let p = share(mixed(column, ${ASKS.across}u + s)); let r = share(mixed(column, ${ASKS.along}u + s)); let told = toldAt(g); let few = pointsOf(long, g, away) * times / 3.0;
  let run = distance(mix(mix(D[b0 + 8u], D[b0 + 9u], p), mix(D[b0 + 10u], D[b0 + 11u], p), r), mix(mix(D[b0 + 4u], D[b0 + 5u], p), mix(D[b0 + 6u], D[b0 + 7u], p), r)) * g;
  let many = clamp(few + (max(1.0, run * min(1.0, sqrt(u.fine)) / ${f(LAW.step)}) - few) * told, 0.02, ${f(LAW.row)}); let begins = mixed(mine, ${ASKS.luck}u + s);
  return Thread(mine, begins, s, rankOf(column, s), p, r, told, many, share(begins + u32(moved * 64.0) * 67108864u), times * u.mass * hereOf(piece) / 255.0 / 3.0 / select(many, 0.85 * many, many < 1.0), max(0.15, 1.0 + ${f(LAW.ranks)} * told * T[${TABLES.like}u + (mixed(column, ${ASKS.like}u + s) >> 24u)]), moved);
}
/* how much of a thing there is in the layer about the map's sheet */
fn inLayer(q: vec3f) -> f32 { if (u.layer >= ${f(ALL)}) { return 1.0; } let z = u.zAt + ((q.z - u.far) * u.turn.z - q.y * u.turn.w) * u.turn.x + q.x * u.turn.y; return max(0.0, 1.0 - abs(z) / u.layer); }
/* THE ONE DARK, as darkened in whole-grains.ts: it draws in what lies near, and says how far through its band that is; gone: in it, or behind it */
fn soft(a: f32, b: f32, v: f32) -> f32 { return ease((v - a) / (b - a)); }
fn lightIn(t: f32) -> f32 { return (1.0 + ${f(EATS.glows)} * soft(${f(BELTS.gold)}, ${f(BELTS.full)}, t) * (1.0 - soft(${f(BELTS.goldEnds)}, ${f(BELTS.goldGone)}, t))) * (1.0 - 0.9 * soft(${f(BELTS.light - 0.06)}, ${f(BELTS.light + 0.08)}, t)) * (1.0 - 0.7 * soft(${f(BELTS.was - 0.06)}, ${f(BELTS.was + 0.1)}, t)); }
fn longIn(t: f32) -> f32 { return 0.1 * soft(${f(BELTS.long)}, ${f(BELTS.red)}, t) * (1.0 - soft(${f(BELTS.form - 0.1)}, ${f(BELTS.form)}, t)); }
fn darkened(q: ptr<function, vec3f>, luck: f32) -> f32 {
  if (u.darks == 0u) { return ${f(BELTS.gold)}; } let p = *q; var gap = 1e9; for (var m = 0u; m < u.darks; m++) { gap = min(gap, distance(p, u.mids[m].xyz) - u.reach); } if (gap <= 0.0) { return ${f(GONE)}; }
  for (var m = 0u; m < u.darks; m++) { let to = p - u.mids[m].xyz; let d = length(to); let off = d - u.reach; let t = max(0.0, 1.0 - off / ${f(EATS.falls)}); let by = (luck - 0.5) * u.band * longIn(1.0 - off / u.band); *q -= to * ((off * ${f(EATS.pull)} * t * t + select(by, off * by / (off + by), by > 0.0)) / d); }
  let pp = dot(*q, *q); for (var m = 0u; m < u.darks; m++) { let c = u.mids[m].xyz; let pc = dot(*q, c); if (pc > 0.0 && pc < pp && dot(c, c) - pc * pc / pp < u.reach * u.reach) { return ${f(GONE)}; } }
  return max(${f(BELTS.gold)}, 1.0 - gap / u.band);
}
fn comes(q: vec3f) -> f32 { let t = q.z / u.far; if (t < ${f(LAW.passed)}) { return 0.0; } return inLayer(q) * ease((t - ${f(LAW.near)}) / ${f(LAW.soft)}) * select(1.0, exp(-(t - 1.0) / ${f(LAW.fades)}) * ease((${f(LAW.ends)} - t) * 0.5), t > 1.0); }
fn clear(thick: u32, g: f32, away: f32) -> f32 { return ease((g * T[${TABLES.gap}u + thick] / sqrt(away) - ${f(LAW.apart)}) / ${f(LAW.over)}); }
/* the cell a place falls in, or none */
fn cellOf(q: vec3f, g: f32) -> i32 { let at = u.size * 0.5 + q.xy * g; if (at.x < 0.0 || at.y < 0.0 || at.x >= u.size.x || at.y >= u.size.y) { return -1; } return (i32(at.y) * i32(u.size.x) + i32(at.x)) * ${CELL}; }
/* where between the sixteen: bends along, a across */
fn lies(bends: vec4f, a: vec2f) -> vec3f { var q = vec3f(0.0); for (var j = 0u; j < 4u; j++) { let b = b0 + j * 4u; q += bends[j] * mix(mix(D[b], D[b + 1u], a.x), mix(D[b + 2u], D[b + 3u], a.x), a.y); } return q; }
fn holds(bends: vec4f, a: vec2f) -> vec2f { var q = vec2f(0.0); for (var j = 0u; j < 4u; j++) { let b = b0 + j * 4u; q += bends[j] * mix(mix(E[b], E[b + 1u], a.x), mix(E[b + 2u], E[b + 3u], a.x), a.y); } return clamp(q, vec2f(0.0), vec2f(255.0)); }
fn levelOf(h: Thread) -> u32 { return 31u - countLeadingZeros(max(1u, u32(h.many))); }
fn point(h: Thread, i: u32) {
  let level = levelOf(h); let few = h.many < 1.0; let part = select(select(h.many / f32(1u << level) - 1.0, 1.0, i < (1u << level)), min(1.0, (h.many - h.luck) / (0.3 * h.many)), few); if (part <= 0.0) { return; }
  let fine = 24u - level; let along = ((i & ((1u << level) - 1u)) << fine) | (((h.begins >> 8u) + select(0u, 1u << (fine - 1u), (i >> level) > 0u) + u32(h.moved * f32(1u << fine))) & ((1u << fine) - 1u)); let x = f32(along) / 16777216.0; let x2 = x * x; let x3 = x2 * x; let bends = mix(vec4f(0.0, 1.0 - x, x, 0.0), vec4f(-x3 + 2.0 * x2 - x, 3.0 * x3 - 5.0 * x2 + 2.0, -3.0 * x3 + 4.0 * x2 + x, x3 - x2) * 0.5, h.told);
  let goes = mix(vec4f(0.0, -1.0, 1.0, 0.0), vec4f(-3.0 * x2 + 4.0 * x - 1.0, 9.0 * x2 - 10.0 * x, -9.0 * x2 + 8.0 * x + 1.0, 3.0 * x2 - 2.0 * x) * 0.5, h.told);
  var a = vec2f(h.p, h.r); var w = holds(bends, a); let drawn = length(lies(goes, a)) / u.gap; let own = u32(w.x); let tight = T[${TABLES.tight}u + own];
  if (tight < 1.0) { let spot = mixed(h.begins, along); a = a * tight + vec2f(share(spot), share(mixed(spot, 1u))) * (1.0 - tight); w = holds(bends, a); }
  var q = lies(bends, a); let through = darkened(&q, share(mixed(h.begins, ${ASKS.long}u + along))); if (through == ${f(GONE)}) { return; } let come = comes(q) * lightIn(through); if (come <= 0.0) { return; } let g = u.scale / q.z; let o = cellOf(q, g); if (o < 0) { return; }
  let thick = u32(w.x); let R = toldAt(g); let may = roomFor(own, g, q.z, drawn); let seen = R * ease((may - h.rank) / (0.4 * min(1.0, may)));
  let shows = select(1.0 - R + seen, seen, h.s > 0u) * (1.0 - R * (1.0 - T[${TABLES.fold}u + own])); if (shows <= 0.0) { return; }
  let near = g / ${f(LAW.per)}; let full = h.each * T[${TABLES.light}u + thick] * near * near / (1.0 - R + R * min(1.0, may)); let cap = ${f(LAW.bright)} * h.great * T[${TABLES.glow}u + thick] / max(0.001, R * R);
  let l = full * cap / (full + cap) * (1.0 - ${f(LAW.theirs)} * clear(thick, g, q.z)) * come * part * shows * ${f(LAW.whole)};
  let units = min(u32(l + 0.5), ${SCALE.most}u); let deep = u32(255.0 * clamp01((clamp(q.z / u.far - 1.0, -1.0, 1.0) * 0.5 - ${f(SCALE.deepFrom)}) / ${f(SCALE.deepOver)}));
  atomicAdd(&cells[o], units); if (u.sift > 0.0) { atomicAdd(&cells[o + 7], 1u); } atomicAdd(&cells[o + 1], (units * u32(w.y)) >> 8u); atomicAdd(&cells[o + 2], (units * deep) >> 8u); if (u.darks > 0u) { atomicAdd(&cells[o + 3], (units * u32(255.0 * clamp01((through - ${f(BELTS.gold)}) / ${f(1 - BELTS.gold)}))) >> 8u); }
}`;

const DEAL = `${LAYS('private', 1)}
@group(0) @binding(6) var<storage, read_write> list: array<vec2u>;
@group(0) @binding(7) var<storage, read_write> listed: array<atomic<u32>, 4>;
/* the bunches of pieces that may be in the window (whole-blocks.ts) */
@group(0) @binding(8) var<storage, read> bunches: array<u32>;
/* the piece's own eight corners: x, y, z by the three bits */
var<private> P: array<vec3f, 8>; var<private> Q: array<vec2f, 8>;
fn place(s: vec3f) -> vec3f { return mix(mix(mix(P[0], P[1], s.x), mix(P[2], P[3], s.x), s.y), mix(mix(P[4], P[5], s.x), mix(P[6], P[7], s.x), s.y), s.z); }
fn what(s: vec3f) -> vec2f { return mix(mix(mix(Q[0], Q[1], s.x), mix(Q[2], Q[3], s.x), s.y), mix(mix(Q[4], Q[5], s.x), mix(Q[6], Q[7], s.x), s.y), s.z); }
fn galaxy(key: u32, m: u32) {
  let b = ${ASKS.galaxies}u + m * ${ASKS.each}u; let s = vec3f(share(mixed(key, b)), share(mixed(key, b + 1u)), share(mixed(key, b + 2u)));
  var q = place(s); let through = darkened(&q, 0.5); if (through == ${f(GONE)}) { return; } let come = comes(q) * (1.0 - max(0.0, through)); if (come <= 0.0) { return; } let g = u.scale / q.z; let thick = u32(what(s).x); let alone = clear(thick, g, q.z); if (alone <= 0.0) { return; } let o = cellOf(q, g); if (o < 0) { return; }
  let lit = min(1.0, (${f(LAW.dot)} + ${f(LAW.great)} * T[${TABLES.great}u + (mixed(key, b + 3u) >> 24u)]) * alone) * sqrt(come) * u.light * ${f(LAW.wholeDots)} * T[${TABLES.dim}u + thick] * (1.0 - 0.5 * u.late);
  let old = min(1.0, 0.1 + 0.5 * share(mixed(key, b + 4u)) + T[${TABLES.old}u + thick] + 0.7 * u.late); let ink = u32(T[${TABLES.star}u + u32(floor(old * 255.0 + 0.5))]);
  atomicAdd(&cells[o + 4], u32(f32(ink & 255u) * lit + 0.5)); atomicAdd(&cells[o + 5], u32(f32((ink >> 8u) & 255u) * lit + 0.5)); atomicAdd(&cells[o + 6], u32(f32((ink >> 16u) & 255u) * lit + 0.5));
}
/* the stretches of a thread that can be seen, of ${STRETCHES}: where it has room, and has folded, and is not beside the picture or too near. Asked at their ends, with something to spare. (The processor asks every point, and the pictures have to be the same.) */
fn seenOf(h: Thread) -> u32 {
  var seen = 0u; var before = vec3f(0.0); var may0 = 0.0; var fold0 = 0.0; var stray0 = 0.0; let a = vec2f(h.p, h.r);
  for (var k = 0u; k <= ${STRETCHES}u; k++) {
    let x = f32(k) / ${f(STRETCHES)}; let x2 = x * x; let x3 = x2 * x; let bends = vec4f(-x3 + 2.0 * x2 - x, 3.0 * x3 - 5.0 * x2 + 2.0, -3.0 * x3 + 4.0 * x2 + x, x3 - x2) * 0.5; let goes = vec4f(-3.0 * x2 + 4.0 * x - 1.0, 9.0 * x2 - 10.0 * x, -9.0 * x2 + 8.0 * x + 1.0, 3.0 * x2 - 2.0 * x) * 0.5;
    let q = lies(bends, a); let own = holds(bends, a).x; let away = max(q.z, ${f(LAW.passed)} * u.far); let may = roomFor(u32(max(0.0, own - 2.0)), u.scale / away, away, 1.1 * length(lies(goes, a)) / u.gap); let fold = T[${TABLES.fold}u + u32(min(255.0, own + 2.0))]; var stray = 1.0 - T[${TABLES.tight}u + u32(max(0.0, own - 2.0))];
    /* (how far to its sides what is not on its thread yet can lie: the piece there is so wide) */
    if (stray > 0.0) { stray *= distance(lies(bends, vec2f(0.0, h.r)), lies(bends, vec2f(1.0, h.r))) + distance(lies(bends, vec2f(h.p, 0.0)), lies(bends, vec2f(h.p, 1.0))); }
    if (k > 0u) {
      let spare = distance(q, before) * 0.25 + max(stray, stray0) * 1.1 + select(0.0, 0.03 + 0.1 * u.band, u.darks > 0u); let deep = max(q.z, before.z) + spare; let close = min(q.z, before.z) - spare;
      /* (where its far end can't be told apart yet, the first of a column shows whatever room it has, and every one of them unfolded) */
      let apart = toldAt(u.scale / deep) >= 1.0; var is = (max(may, may0) > h.rank || (h.s == 0u && !apart)) && (max(fold, fold0) > 0.0 || !apart) && deep > ${f(LAW.near)} * u.far;
      /* (beside the picture: by where its two ends stand on it, if both are well before the eye) */
      if (is && close > 0.15 * u.far) { let a0 = before.xy * u.scale / before.z; let a1 = q.xy * u.scale / q.z; let wide = spare * u.scale / close + 2.0; let half = u.size * 0.5 + wide; is = !(min(a0.x, a1.x) > half.x || max(a0.x, a1.x) < -half.x || min(a0.y, a1.y) > half.y || max(a0.y, a1.y) < -half.y); }
      if (is) { let mid = (q + before) * 0.5; let reach = distance(q, before) * 0.5 + spare; let half = u.size * 0.5 * deep / u.scale; is = abs(mid.x) - reach < half.x && abs(mid.y) - reach < half.y; }
      if (is) { seen |= 1u << (k - 1u); }
    }
    before = q; may0 = may; fold0 = fold; stray0 = stray;
  }
  return seen;
}
/* so many points of a thread, from this one on, onto the list */
fn listed_(id: u32, way: u32, s: u32, opens: u32, from0: u32, n: u32) {
  atomicAdd(&listed[1], n); let parts = (n + ${PART - 1}u) / ${PART}u; let first = atomicAdd(&listed[0], parts);
  for (var i = 0u; i < parts; i++) { if (first + i < ${LIST}u) { list[first + i] = vec2u(id | (way << 21u) | (s << 23u) | (opens << 29u), (from0 + i * ${PART}u) | (min(${PART}u, n - i * ${PART}u) << 16u)); } }
}
@compute @workgroup_size(64) fn main(@builtin(workgroup_id) bunch: vec3u, @builtin(local_invocation_index) own: u32) {
  let said = bunches[bunch.x / ${BUNCH / 64}u]; let opens = said >> 16u; let its = (said & 0xffffu) * ${BUNCH}u + (bunch.x % ${BUNCH / 64}u) * 64u + own; if (its >= arrayLength(&pieces)) { return; } let piece = pieces[its];
  /* (only so many of them are opened as give a point: opensOf in whole-blocks.ts) */
  if (opens > 0u && ((mixed(keyOf(cornerOf(piece), u.n), ${ASKS.opens}u) + u32(u.shift * 64.0) * 67108864u) >> (32u - opens)) != 0u) { return; }
  let here = hereOf(piece); if (here <= 5.0) { return; } let corner = vec3i(cornerOf(piece)); var thin = 255.0;
  for (var c = 0u; c < 8u; c++) { let d = now[slotAt(corner + vec3i(i32(c & 1u), i32((c >> 1u) & 1u), i32(c >> 2u)))]; P[c] = placeOf(d); Q[c] = whatOf(d); thin = min(thin, Q[c].x); }
  let long = max(max(distance(P[1], P[0]), distance(P[2], P[0])), max(distance(P[4], P[0]), distance(P[7], P[0]))); let middle = (P[0].z + P[7].z) * 0.5; let nearest = ${f(LAW.passed)} * u.far; if (long > ${f(LAW.torn)} || middle + long < nearest) { return; }
  let close = max(middle - long, nearest); let wide = long * u.scale / close; let g = u.scale / max(middle, nearest); let at = u.size * 0.5 + (P[0].xy + P[7].xy) * 0.5 * g;
  if (at.x < -wide || at.y < -wide || at.x > u.size.x + wide || at.y > u.size.y + wide) { return; }
  let most = roomFor(u32(thin), u.scale / close, close, 3.0); let wholly = toldAt(u.scale / close) >= 1.0; let many = min(${f(LAW.threads)}, max(1.0, most));
  for (var way = 0u; way < 3u; way++) {
    for (var c = 0u; c < 8u; c++) { let j = ((c >> 2u) << way) | ((c & 1u) << ((way + 1u) % 3u)) | (((c >> 1u) & 1u) << ((way + 2u) % 3u)); D[4u + c] = P[j]; E[4u + c] = Q[j]; }
    let column = columnOf(piece, way); var fetched = false;
    for (var s = 0u; f32(s) < many; s++) {
      if (wholly && most < rankOf(column, s)) { break; } let h = threadOf(piece, way, s, opens); if (h.many < 1.0 && h.many <= h.luck) { continue; }
      let level = levelOf(h); let more = h.many > f32(1u << level); let n = select(1u << level, select(1u << level, 2u << level, more), h.many >= 1.0); if (!fetched && h.told > 0.0) { fetched = true; for (var k = 0u; k < 4u; k++) { sixteen(piece, way, k); sixteen(piece, way, 12u + k); } }
      if (n <= ${ATONCE}u) { atomicAdd(&listed[1], n); for (var i = 0u; i < n; i++) { point(h, i); } continue; }
      if (!wholly || level < ${Math.log2(STRETCHES)}u) { listed_(its, way, s, opens, 0u, n); continue; }
      let seen = seenOf(h); let size = (1u << level) / ${STRETCHES}u; var k = 0u;
      while (k < ${STRETCHES}u) { if ((seen & (1u << k)) == 0u) { k++; continue; } var e = k; while (e < ${STRETCHES}u && (seen & (1u << e)) != 0u) { e++; } listed_(its, way, s, opens, k * size, (e - k) * size); if (more) { listed_(its, way, s, opens, (1u << level) + k * size, (e - k) * size); } k = e; }
    }
  }
  /* (a whole piece none of whose galaxies can stand clear: not asked one by one) */
  if (u.dots <= 0.0 || clear(u32(thin), u.scale / close, close) <= 0.0) { return; } let key = keyOf(vec3u(corner), u.n);
  let mine = (u32(${f(EACH)} * u.mass) * u32(here) / 255u + (mixed(key, ${ASKS.part}u) & 0xffffu)) >> 16u; for (var m = 0u; m < mine; m++) { galaxy(key, m); }
}`;
const ROOM = `
@group(0) @binding(0) var<storage, read> listed: array<u32>; @group(0) @binding(1) var<storage, read_write> much: array<u32>;
@compute @workgroup_size(1) fn main() { let n = (min(listed[0], ${LIST}u) + ${TOGETHER - 1}u) / ${TOGETHER}u; much[0] = min(n, 256u); much[1] = (n + 255u) / 256u; much[2] = 1u; }`;
const LAY = `${LAYS('workgroup', TOGETHER)}
@group(0) @binding(6) var<storage, read> list: array<vec2u>;
@group(0) @binding(7) var<storage, read> listed: array<u32>;
@compute @workgroup_size(64) fn main(@builtin(workgroup_id) id: vec3u, @builtin(local_invocation_index) k: u32) {
  let first = (id.y * 256u + id.x) * ${TOGETHER}u; let all = min(listed[0], ${LIST}u); let i = first + k / ${PART}u; b0 = (k / ${PART}u) * 16u;
  if (i < all) { let its = list[i].x; sixteen(pieces[its & 0x1fffffu], (its >> 21u) & 3u, k % 16u); }
  workgroupBarrier();
  if (i >= all) { return; } let its = list[i]; let h = threadOf(pieces[its.x & 0x1fffffu], (its.x >> 21u) & 3u, (its.x >> 23u) & 63u, its.x >> 29u); if (k % ${PART}u < (its.y >> 16u)) { point(h, (its.y & 0xffffu) + k % ${PART}u); }
}`;
/** The map's own dots (`laySheet`). */
const SHEET = `${HEAD}
@group(0) @binding(1) var<storage, read> its: array<vec4f>; @group(0) @binding(2) var<storage, read_write> cells: array<atomic<u32>>;
@compute @workgroup_size(256) fn main(@builtin(global_invocation_id) id: vec3u) {
  if (id.x >= u.sheets) { return; } let d = its[id.x]; let rim = min(1.0, (1.0 - u.maps) * 5.0); let l = u.maps * min(1.0, u.maps * ${f(LAW.together)}) * (1.0 - rim * (1.0 - ease(d.z / ${f(LAW.rim)}))); if (l <= 0.0) { return; }
  let flat = u.faces > 0.0; let Z = -u.at.z * u.turn.x - d.x * u.turn.y; let away = select(u.far + Z * u.turn.z + d.y * u.turn.w, u.far, flat); if (away < ${f(LAW.passed)} * u.far) { return; } let g = u.scale / away;
  let at = u.size * 0.5 + select(vec2f(d.x * u.turn.x - u.at.z * u.turn.y, d.y * u.turn.z - Z * u.turn.w), d.xy, flat) * g; if (at.x < 0.0 || at.y < 0.0 || at.x >= u.size.x || at.y >= u.size.y) { return; }
  let o = (u32(at.y) * u32(u.size.x) + u32(at.x)) * ${CELL}u + 8u; let ink = u32(d.w);
  for (var c = 0u; c < 3u; c++) { atomicAdd(&cells[o + c], u32(f32((ink >> (c * 8u)) & 255u) * l * ${f(LAW.wholeDots)} + 0.5)); } atomicAdd(&cells[o + 3u], u32(l * ${f(LAW.covers)} + 0.5));
}`;
/** What the cells have gathered of light, goes into what is kept of them: the mean of this picture and of `kept` before it, all of one place. With none before it that is the picture itself. */
const STAY = `${HEAD}
@group(0) @binding(1) var<storage, read> cells: array<u32>; @group(0) @binding(2) var<storage, read_write> held: array<vec4f>; @group(0) @binding(3) var<storage, read_write> many: array<f32>;
@compute @workgroup_size(256) fn main(@builtin(global_invocation_id) id: vec3u) {
  let i = id.x; if (i >= arrayLength(&held)) { return; } let o = i * ${CELL}u; let new4 = vec4f(f32(cells[o]), f32(cells[o + 1u]), f32(cells[o + 2u]), f32(cells[o + 3u]));
  if (u.kept < 1.0) { held[i] = new4; many[i] = f32(cells[o + 7u]); } else { held[i] += (new4 - held[i]) / (u.kept + 1.0); many[i] += (f32(cells[o + 7u]) - many[i]) / (u.kept + 1.0); }
}`;
/** `sifted` of `whole-grains.ts`, line for line: the sand of few points taken out. (`many` is the mean of its pictures: as many of them are in the cell.) */
const SIFT = `${HEAD}
@group(0) @binding(1) var<storage, read> held: array<vec4f>; @group(0) @binding(2) var<storage, read> many: array<f32>; @group(0) @binding(3) var<storage, read_write> sifted: array<vec4f>;
fn gives(i: i32) -> f32 { let n = many[i] * (u.kept + 1.0); return select(0.0, u.sift * ${f(LAW.sure)} / (n + ${f(LAW.sure)}), n > 0.0); }
@compute @workgroup_size(8, 8) fn main(@builtin(global_invocation_id) id: vec3u) {
  let w = vec2i(u.size); let p = vec2i(id.xy); if (p.x >= w.x || p.y >= w.y) { return; } let i = p.y * w.x + p.x; var flat4 = vec4f(0.0); var lines: array<vec4f, 4>;
  for (var b = -2; b <= 2; b++) { for (var a = -2; a <= 2; a++) { let q = p + vec2i(a, b); if (q.x < 0 || q.y < 0 || q.x >= w.x || q.y >= w.y) { continue; } let j = q.y * w.x + q.x; let given = held[j] * gives(j); flat4 += given / 25.0;
    if (b == 0) { lines[0] += given / 5.0; } if (a == 0) { lines[1] += given / 5.0; } if (a == b) { lines[2] += given / 5.0; } if (a == -b) { lines[3] += given / 5.0; } } }
  var best = lines[0]; for (var k = 1; k < 4; k++) { if (lines[k].x > best.x) { best = lines[k]; } }
  let is = select(0.0, clamp((best.x / max(flat4.x, 1e-9) - ${f(LAW.thread)}) / ${f(LAW.threads5)}, 0.0, 1.0), flat4.x > 0.0); sifted[i] = held[i] * (1.0 - gives(i)) + mix(flat4, best, is);
}`;
/** `inkOf` and `dotOver` of `whole-ink.ts`, line for line: from equal sums the same colours. */
const INK = `${HEAD}
@group(0) @binding(1) var<storage, read> cells: array<u32>; @group(0) @binding(2) var<storage, read> T: array<f32>; @group(0) @binding(3) var<storage, read_write> shown: array<u32>; @group(0) @binding(4) var<storage, read> held: array<vec4f>;
const BAYER = array<i32, 16>(${[...BAYER].join(', ')});
fn level(v: f32) -> u32 { return ${T.levels}u + 4u * u32(clamp((bitcast<i32>(v) >> 18u) - ${127 * STEP}, 0, ${STEP * DOUBLINGS - 1})); }
fn byteOf(sum: f32, units: f32) -> i32 { return i32(min(255.0, sum * 256.0 / units) + 0.5); }
@compute @workgroup_size(8, 8) fn main(@builtin(global_invocation_id) id: vec3u) {
  let w = vec2i(u.size); let p = vec2i(id.xy); if (p.x >= w.x || p.y >= w.y) { return; } let n = p.y * w.x + p.x; let o = n * ${CELL}; let own4 = held[n]; let ground = vec3u(u.ground); var c = ground;
  if (own4.x > 0.0) {
    /* (broken numbers: of 25 heavy cells the sum can be over 32 bits) */ var s = 0.0; for (var y = max(p.y - 2, 0); y <= min(p.y + 2, w.y - 1); y++) { for (var x = max(p.x - 2, 0); x <= min(p.x + 2, w.x - 1); x++) { s += held[y * w.x + x].x; } }
    let units = own4.x; let own = level(units * u.gain); let about = level(s * 0.04 * u.gain); let fine = clamp(((i32(T[own]) - i32(T[about])) * ${FINE}) >> 2u, 0, 4096);
    let part = min(4096, i32(T[own + 1u]) + ((i32(T[own + 2u]) * fine) >> 12u)); var B = BAYER; let shade = u32(T[${T.shades}u + u32(min(${SCALE.tones}, (part * ${SCALE.tones} + B[(p.y & 3) * 4 + (p.x & 3)]) >> 12u))]);
    let near = (byteOf(own4.w, units) * ${NEARS - 1} + 127) / 255; let step = clamp((i32(T[own + 3u]) + ((${WARM.heat} * byteOf(own4.y, units)) >> 8u) - ((${WARM.cold} * byteOf(own4.z, units)) >> 8u) + 32) >> 6u, 0, 256);
    let ink = u32(T[${T.ink}u + u32(near * 257 + step)]); let own3 = (vec3u(ink & 255u, (ink >> 8u) & 255u, (ink >> 16u) & 255u) * shade) >> vec3u(8u); let bare = (255u - max(max(own3.x, own3.y), own3.z)) * 257u;
    c = own3 + ((ground * bare + 32896u) >> vec3u(16u));
  }
  let dot = vec3u(cells[o + 4], cells[o + 5], cells[o + 6]); let most = min(65280u, max(max(dot.x, dot.y), dot.z));
  if (most > 0u) { let keep = 65280u - ((most * ${DOTS}u) >> 8u); c = min(vec3u(255u), (c * keep + min(vec3u(65280u), dot) * 255u) / 65280u); }
  let there = f32(cells[o + 11]) / ${f(LAW.covers)};
  if (there > 0.0) { c = vec3u(floor(min(vec3f(255.0), vec3f(c) * max(0.0, 1.0 - there) + vec3f(f32(cells[o + 8]), f32(cells[o + 9]), f32(cells[o + 10])) * (select(1.0, 1.0 / sqrt(there), there > 1.0) / ${f(LAW.wholeDots)})))); }
  shown[n] = 0xff000000u | (c.z << 16u) | (c.y << 8u) | c.x;
}`;
const SHOW = `${HEAD}
@group(0) @binding(1) var<storage, read> shown: array<u32>;
@vertex fn v(@builtin(vertex_index) k: u32) -> @builtin(position) vec4f { return vec4f(vec2f(f32(k & 1u), f32(k >> 1u)) * 4.0 - 1.0, 0.0, 1.0); }
@fragment fn f(@builtin(position) at: vec4f) -> @location(0) vec4f { return unpack4x8unorm(shown[u32(at.y) * u32(u.size.x) + u32(at.x)]); }`;

const PASSES = ['eye', 'deal', 'room', 'lay', 'sheet', 'stay', 'sift', 'ink'] as const;
type Name = (typeof PASSES)[number];
type Sized = { w: number; h: number; cells: GpuBuffer; held: GpuBuffer; many: GpuBuffer; sifted: GpuBuffer; shown: GpuBuffer };

export class WholeCard {
  /** What each part of the last picture took the card, in ms, where the browser tells and `timed` asks. */
  timed = false;
  took: [string, number][] = [];
  /** How many bunches of pieces the last picture asked about (`whole-blocks.ts`). */
  bunches = 0;
  /** And how many points it laid, and how full its list was: over 1, and a part of the web is missing. */
  points = 0;
  full = 0;
  private away = 0;
  private gone = false;
  private paper: GpuCanvas | null = null;
  private canvas: OffscreenCanvas | HTMLCanvasElement | null = null;
  private matter: { its: Matter; home: GpuBuffer; dots: GpuBuffer; pieces: GpuBuffer; which: GpuBuffer; now: GpuBuffer; bunches: GpuBuffer; list: Uint32Array<ArrayBuffer> } | null = null;
  private sized: Sized | null = null;
  /** The map's own dots as they lie at the card, and room for how many. */
  private sheet: { of: Sheet | null; off: string; room: number; at: GpuBuffer };
  private groups: (Record<Name, object> & { show: object; inkSifted: object }) | null = null;
  private inked = '';
  private readonly fixed: { u: GpuBuffer; tables: GpuBuffer; list: GpuBuffer; listed: GpuBuffer; much: GpuBuffer };
  private readonly words = new ArrayBuffer(WORDS);
  private readonly tables = new Float32Array(T.all);
  private readonly queries: { set: object; into: GpuBuffer } | null;
  private readonly spare: GpuBuffer[] = [];
  /** Room for pictures on their way back from the card, all of one size. */
  private readonly carts: GpuBuffer[] = [];

  /** Throws where there is no such card. `force`: also one that is only reckoned in software (a check's). */
  static async make(force = false): Promise<WholeCard> {
    const { on, clock } = await device(force);
    const mod = (label: string, code: string) => on.createShaderModule({ label, code });
    const sum = (label: string, code: string) => on.createComputePipelineAsync({ label, layout: 'auto', compute: { module: mod(label, code) } });
    const show = mod('show', SHOW);
    const [eye, deal, room, lay, sheet, stay, sift, ink, shows] = await Promise.all([sum('eye', EYE), sum('deal', DEAL), sum('room', ROOM), sum('lay', LAY), sum('sheet', SHEET), sum('stay', STAY), sum('sift', SIFT), sum('ink', INK), on.createRenderPipelineAsync({ label: 'show', layout: 'auto', vertex: { module: show }, fragment: { module: show, targets: [{ format: 'rgba8unorm' }] }, primitive: { topology: 'triangle-list' } })]);
    return new WholeCard(on, { eye, deal, room, lay, sheet, stay, sift, ink, show: shows }, clock);
  }
  private constructor(private readonly on: GpuDevice, private readonly lines: Record<Name | 'show', GpuPipeline>, clock: boolean) {
    const B = BUFFER;
    this.fixed = { u: this.buffer(WORDS, B.UNIFORM | B.TO), tables: this.buffer(T.all * 4, B.STORAGE | B.TO), list: this.buffer(LIST * 8, B.STORAGE), listed: this.buffer(16, B.STORAGE | B.TO | B.FROM), much: this.buffer(16, B.STORAGE | B.INDIRECT) };
    this.queries = clock ? { set: on.createQuerySet({ type: 'timestamp', count: PASSES.length * 2 }), into: this.buffer(PASSES.length * 16, B.QUERY | B.FROM) } : null;
    this.tables.set(tablesOf());
    this.tables.set(LEVELS, T.levels);
    this.tables.set(shadesAt(1), T.shades);
    this.sheet = { of: null, off: '', room: 1, at: this.buffer(16, B.STORAGE | B.TO) };
    void on.lost.then(() => { this.gone = true; });
    // (A card that refuses something would show a wrong picture or none: as good as taken away.)
    on.addEventListener('uncapturederror', (e) => { if (!this.gone) console.warn(`THE WHOLE, the card: ${e.error.message.slice(0, 400)}`); this.gone = true; });
  }
  private buffer(size: number, usage: number): GpuBuffer { return this.on.createBuffer({ size: Math.max(16, Math.ceil(size / 4) * 4), usage }); }
  get lost(): boolean { return this.gone; }
  /** What the last picture that is known of took the card, ms: by its own clock, or where it has none by how long it was away. 0: none yet. */
  ms(): number { return this.queries === null ? this.away : this.took.reduce((sum, [, ms]) => sum + ms, 0); }

  /** From now on it draws onto this canvas. */
  onto(canvas: OffscreenCanvas | HTMLCanvasElement): void {
    const paper = (canvas as unknown as { getContext(kind: string): GpuCanvas | null }).getContext('webgpu');
    if (paper === null) throw new Error('no WebGPU on a canvas');
    paper.configure({ device: this.on, format: 'rgba8unorm', usage: TEXTURE.DRAW, alphaMode: 'opaque' });
    this.paper = paper;
    this.canvas = canvas;
  }
  /** Another universe's matter. */
  put(its: Matter): void {
    for (const old of this.matter === null ? [] : [this.matter.home, this.matter.dots, this.matter.pieces, this.matter.which, this.matter.now, this.matter.bunches]) old.destroy();
    const filled = (data: Uint32Array | Int32Array): GpuBuffer => {
      const to = this.buffer(data.byteLength, BUFFER.STORAGE | BUFFER.TO);
      this.on.queue.writeBuffer(to, 0, data);
      return to;
    };
    this.matter = { its, home: filled(its.home), dots: filled(its.dots), pieces: filled(its.pieces), which: filled(its.which), now: this.buffer(its.count * 16, BUFFER.STORAGE), bunches: this.buffer(Math.ceil(its.pieces.length / BUNCH) * 4, BUFFER.STORAGE | BUFFER.TO), list: new Uint32Array(Math.ceil(its.pieces.length / BUNCH)) };
    this.groups = null;
  }
  size(w: number, h: number): void {
    if (this.sized?.w === w && this.sized.h === h) return;
    this.sized?.cells.destroy();
    this.sized?.held.destroy();
    this.sized?.many.destroy();
    this.sized?.sifted.destroy();
    this.sized?.shown.destroy();
    for (const cart of this.carts.splice(0)) cart.destroy();
    this.sized = { w, h, cells: this.buffer(w * h * CELL * 4, BUFFER.STORAGE | BUFFER.TO), held: this.buffer(w * h * 16, BUFFER.STORAGE), many: this.buffer(w * h * 4, BUFFER.STORAGE), sifted: this.buffer(w * h * 16, BUFFER.STORAGE), shown: this.buffer(w * h * 4, BUFFER.STORAGE | BUFFER.FROM) };
    this.groups = null;
    if (this.canvas !== null) Object.assign(this.canvas, { width: w, height: h });
  }
  private bind(s: Sized, m: NonNullable<WholeCard['matter']>): NonNullable<WholeCard['groups']> {
    const { u, tables, list, listed, much } = this.fixed;
    const group = (name: Name | 'show', ...what: GpuBuffer[]) => this.on.createBindGroup({ layout: this.lines[name].getBindGroupLayout(0), entries: what.map((buffer, binding) => ({ binding, resource: { buffer } })) });
    return { eye: group('eye', u, m.home, m.dots, m.now), deal: group('deal', u, m.pieces, m.which, m.now, tables, s.cells, list, listed, m.bunches), room: group('room', listed, much), lay: group('lay', u, m.pieces, m.which, m.now, tables, s.cells, list, listed), sheet: group('sheet', u, this.sheet.at, s.cells), stay: group('stay', u, s.cells, s.held, s.many), sift: group('sift', u, s.held, s.many, s.sifted), ink: group('ink', u, s.cells, tables, s.shown, s.held), inkSifted: group('ink', u, s.cells, tables, s.shown, s.sifted), show: group('show', u, s.shown) };
  }

  /** What the card has to know of this picture. */
  private tell(ask: GrainAsk, its: Matter, s: Sized): void {
    const { at, far, per, cosTurn, sinTurn, cosTip, sinTip } = ask.eye;
    const { k, f: between } = betweenOf(its.grow, ask.grown);
    const [lit, left] = [ask.lit, ask.left].map((v) => Math.round(Math.max(0, Math.min(1, v)) * LITS) / LITS);
    const { queue } = this.on;
    const light = Math.max(0, Math.min(1, ask.light ?? 1));
    if (this.inked !== `${lit} ${left} ${light}`) {
      this.inked = `${lit} ${left} ${light}`;
      this.tables.set(inksAt(lit, left), T.ink);
      this.tables.set(shadesAt(light), T.shades);
      queue.writeBuffer(this.fixed.tables, 0, this.tables);
    }
    new Float32Array(this.words).set([...at, far, cosTurn, sinTurn, cosTip, sinTip, s.w, s.h, per * far, between, its.gap, its.step, massOf(its.gap), ask.fine ?? 1]);
    new Uint32Array(this.words).set([its.count, its.side, k, its.n], 16);
    new Float32Array(this.words, 80).set([...ask.ground, ask.noDots ? 0 : 1, ask.layer ?? ALL, light, at[2], ask.maps ?? 0]);
    new Uint32Array(this.words, 112).set([ask.sheet?.its.count ?? 0]);
    new Float32Array(this.words, 116).set([ease((0.34 - ask.left) / 0.29), ask.gain ?? 1, ask.sheet?.faces ? 1 : 0, ask.dark?.r ?? 0, ask.dark?.band ?? 1]);
    const darks = (ask.dark?.at ?? []).slice(0, MIDDLES);
    new Uint32Array(this.words, 136).set([darks.length]);
    new Float32Array(this.words, 140).set([ask.kept ?? 0, ask.shift ?? 0, ask.sift ?? 0]);
    darks.forEach((p, i) => {
      const [x, y, z] = [0, 1, 2].map((c) => p[c] - at[c]);
      const Z = z * cosTurn - x * sinTurn;
      new Float32Array(this.words, 160 + i * 16).set([x * cosTurn + z * sinTurn, y * cosTip - Z * sinTip, far + Z * cosTip + y * sinTip]);
    });
    queue.writeBuffer(this.fixed.u, 0, new Uint8Array(this.words));
  }
  /** The map's own dots to the card, whenever it has been drawn anew. */
  private putSheet({ sheet, eye: { at } }: GrainAsk): void {
    if (!sheet) return;
    const { its, off, faces } = sheet;
    const from = faces ? [off[0], off[1]] : [off[0] + at[0], off[1] + at[1]];
    if (this.sheet.of === its && this.sheet.off === from.join()) return;
    const words = new Float32Array(Math.max(1, its.count) * 4);
    for (let i = 0; i < its.count; i += 1) words.set([its.x[i] - from[0], its.y[i] - from[1], its.inside[i], its.ink[i] & 0xffffff], i * 4);
    if (its.count > this.sheet.room) {
      this.sheet.at.destroy();
      this.sheet.room = its.count * 2;
      this.sheet.at = this.buffer(this.sheet.room * 16, BUFFER.STORAGE | BUFFER.TO);
      this.groups = null;
    }
    this.on.queue.writeBuffer(this.sheet.at, 0, words);
    Object.assign(this.sheet, { of: its, off: from.join() });
  }
  draw(ask: GrainAsk, show = true): void {
    const { matter: m, sized: s } = this;
    if (m === null || s === null) throw new Error('no matter, or no room made');
    const { its } = m;
    this.tell(ask, its, s);
    this.putSheet(ask);
    this.groups ??= this.bind(s, m);
    const bunches = bunchesSeen(its, ask, m.list);
    this.on.queue.writeBuffer(m.bunches, 0, m.list);
    this.bunches = bunches;
    const { groups } = this;
    const e = this.on.createCommandEncoder();
    const clock = this.timed ? this.queries : null;
    const go = (name: Name, run: (c: GpuPass) => void, group: object = groups[name]): void => {
      const n = PASSES.indexOf(name);
      const c = e.beginComputePass(clock === null ? {} : { timestampWrites: { querySet: clock.set, beginningOfPassWriteIndex: n * 2, endOfPassWriteIndex: n * 2 + 1 } });
      c.setPipeline(this.lines[name]);
      c.setBindGroup(0, group);
      run(c);
      c.end();
    };
    e.clearBuffer(s.cells);
    e.clearBuffer(this.fixed.listed);
    go('eye', (c) => c.dispatchWorkgroups(Math.ceil(its.count / 256)));
    go('deal', (c) => bunches > 0 && c.dispatchWorkgroups(bunches * (BUNCH / 64)));
    go('room', (c) => c.dispatchWorkgroups(1));
    go('lay', (c) => c.dispatchWorkgroupsIndirect(this.fixed.much, 0));
    const { sheet } = ask;
    // (Asked even where there is none of it, so that the clock has all its parts.)
    go('sheet', (c) => sheet && (ask.maps ?? 0) > 0 && c.dispatchWorkgroups(Math.ceil(sheet.its.count / 256)));
    go('stay', (c) => c.dispatchWorkgroups(Math.ceil((s.w * s.h) / 256)));
    const sifts = (ask.sift ?? 0) > 0;
    go('sift', (c) => sifts && c.dispatchWorkgroups(Math.ceil(s.w / 8), Math.ceil(s.h / 8)));
    go('ink', (c) => c.dispatchWorkgroups(Math.ceil(s.w / 8), Math.ceil(s.h / 8)), sifts ? groups.inkSifted : groups.ink);
    if (show && this.paper !== null) {
      const c = e.beginRenderPass({ colorAttachments: [{ view: this.paper.getCurrentTexture().createView(), loadOp: 'clear', storeOp: 'store', clearValue: [0, 0, 0, 1] }] });
      c.setPipeline(this.lines.show);
      c.setBindGroup(0, groups.show);
      c.draw(3);
      c.end();
    }
    let told: GpuBuffer | null = null;
    if (clock !== null) {
      e.resolveQuerySet(clock.set, 0, PASSES.length * 2, clock.into, 0);
      told = this.spare.pop() ?? this.buffer(PASSES.length * 16, BUFFER.TO | BUFFER.READ);
      e.copyBufferToBuffer(clock.into, 0, told, 0, PASSES.length * 16);
    }
    this.on.queue.submit([e.finish()]);
    if (told !== null) this.hear(told);
  }
  private hear(told: GpuBuffer): void {
    told.mapAsync(BUFFER.READ).then(() => {
      const t = new BigUint64Array(told.getMappedRange());
      this.took = PASSES.map((name, n) => [name, Number(t[n * 2 + 1] - t[n * 2]) / 1e6]);
      told.unmap();
      this.spare.push(told);
    }).catch(() => { /* the card is gone: `lost` says so */ });
  }
  /** The last picture asked for, a word a cell, once the card has it. */
  async picture(): Promise<Uint32Array<ArrayBuffer>> {
    const s = this.sized;
    if (s === null) throw new Error('no room made');
    const size = s.w * s.h * 4;
    const asked = performance.now();
    const cart = this.carts.pop() ?? this.buffer(size + 16, BUFFER.TO | BUFFER.READ);
    const e = this.on.createCommandEncoder();
    e.copyBufferToBuffer(s.shown, 0, cart, 0, size);
    e.copyBufferToBuffer(this.fixed.listed, 0, cart, size, 16);
    this.on.queue.submit([e.finish()]);
    await cart.mapAsync(BUFFER.READ);
    this.away = performance.now() - asked;
    const all = cart.getMappedRange();
    const cells = new Uint32Array(all.slice(0, size));
    const [listed, points] = new Uint32Array(all, size, 4);
    Object.assign(this, { points, full: listed / LIST });
    cart.unmap();
    if (this.sized === s) this.carts.push(cart);
    else cart.destroy();
    return cells;
  }
  /** The last picture, a word a cell; how long its list was (over `LIST`: some of it was left out), and how many points it asked for. */
  async read(): Promise<{ px: Uint32Array; list: number; room: number; points: number }> {
    const s = this.sized;
    if (s === null) return { px: new Uint32Array(0), list: 0, room: LIST, points: 0 };
    const buffer = this.buffer(s.w * s.h * 4 + 16, BUFFER.TO | BUFFER.READ);
    const e = this.on.createCommandEncoder();
    e.copyBufferToBuffer(s.shown, 0, buffer, 0, s.w * s.h * 4);
    e.copyBufferToBuffer(this.fixed.listed, 0, buffer, s.w * s.h * 4, 16);
    this.on.queue.submit([e.finish()]);
    await buffer.mapAsync(BUFFER.READ);
    const all = new Uint32Array(buffer.getMappedRange()).slice();
    buffer.destroy();
    return { px: all.subarray(0, s.w * s.h), list: all[s.w * s.h], room: LIST, points: all[s.w * s.h + 1] };
  }
  /** Until the card has done what was asked. */
  done(): Promise<void> { return this.on.queue.onSubmittedWorkDone(); }
  dispose(): void { this.gone = true; this.on.destroy(); }
}
