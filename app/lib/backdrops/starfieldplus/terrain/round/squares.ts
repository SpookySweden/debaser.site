/**
 * ROUND GROUND (docs/lanes/round-ground/BRIEF.md): the squares a world's land is drawn from. Names, places and which are drawn; no card here and no land read.
 *
 * Two trees in one. A SQUARE is a piece of the ladder, 128 samples a side (`grown/ball.ts`): level `l` cuts a cube's face into 4^l by 4^l of them; it has one skin. A NODE is what is drawn at once: a mesh of 16 by 16 steps;
 * depth `g` cuts a face into 2^g by 2^g, so a square is four nodes (g = 2l + 1, a step is four samples) or, nearer, sixteen (g = 2l + 2, a step is two).
 * Which node: by its distance alone. A step is never wider than `stepCells` cells, and from half that on it is the coarser node's turn: with steps of eight a square comes in where its sample is one cell wide.
 */
import { COUNTRY_ON } from './country-switch';
import type { Layers } from './bed';
import type { Stands } from './things-made';
import type { Side } from './land-helper';

export type Three = [number, number, number];
export const RADIUS = 6_371_000;
/** Samples along a square; how many more to its left and below, and right and above (its last sample is the next one's first). */
export const CORE = 128;
export const EDGE = 4;
export const SIDE = 136;
/** Steps along a node's mesh; its corners with one more all round, which hang down as a skirt. */
export const STEPS = 16;
export const CORNERS = STEPS + 3;
/** The finest level: a sample is 2.4 cm there. */
export const DEEPEST = 11;

/** A cube's faces: outward, right, up (as `tiles.ts` has them; the check holds the two together). */
export const FACES: readonly (readonly number[])[] = [
  [1, 0, 0, 0, 0, -1, 0, 1, 0], [-1, 0, 0, 0, 0, 1, 0, 1, 0], [0, 1, 0, 1, 0, 0, 0, 0, -1], [0, -1, 0, 1, 0, 0, 0, 0, 1], [0, 0, 1, 1, 0, 0, 0, 1, 0], [0, 0, -1, -1, 0, 0, 0, 1, 0],
];
export function facePoint(f: number, a: number, b: number, out: Three): Three {
  const F = FACES[f], x = F[0] + a * F[3] + b * F[6], y = F[1] + a * F[4] + b * F[7], z = F[2] + a * F[5] + b * F[8], l = Math.sqrt(x * x + y * y + z * z);
  out[0] = x / l; out[1] = y / l; out[2] = z / l;
  return out;
}

export const nameOf = (l: number, f: number, i: number, j: number): string => `${l}/${f}/${i}/${j}`;
/** One square's land, SIDE samples a side, sample (0, 0) being the fourth before the square's own first. `lines`: its rivers, six to a stretch: x0, y0, x1, y1 (samples of the square's own), half as wide as it is (metres), water (square metres). `cover`: how much wood stands there, 0 to 127, and 128 more where it is needle wood. */
export type Square = { l: number; f: number; i: number; j: number; h: Float32Array; kind: Uint8Array; wet: Uint8Array; cover: Uint8Array; /** Levels 0 to 3: which of the map's inks each sample is (paper.ts, `paperOf`). */ paper?: Uint8Array; /** ...and its rivers for the map, five to a stretch: x0, y0, x1, y1 (its samples), square metres they drain. */ courses?: Float32Array; /** ...and its calm ground and its woods for the country (paper-country.ts, `countryOf`). */ calm?: Uint8Array; /** (A WORLD FROM AFAR) With the last square of level 0 of a world that has no file: the whole world's small sheet (`afar.ts`). */ small?: Uint16Array; lines: Float32Array; /** (THE LAND'S RECORD) For each stretch half how wide the cut is it lies in, metres, while that is narrower than a sample; nought, or none at all: the heights show it. */ cuts?: Float32Array; /** From METRE down, where its layers are known. */ layers?: Layers; /** How deep a bed goes under the old ground, and how high it lies over the water (`bed.ts` dig). */ cut?: Float32Array; up?: Float32Array; /** All of it laid side by side for the card, where a helper made it (`land-helper.ts`); `kind`, `wet`, `cover` and the layers are empty then. */ side?: Side; /** Its numbers laid out as the card takes them, where a helper has done it already (`hand.ts`, numbersOf). */ ready?: { kind: Uint8Array; lays: [Float32Array, Float32Array] | null }; /** METRE's own trees and great stones there, and what world it is (`things-made.ts`). */ stands?: Stands };

export type Node = {
  g: number; f: number; i: number; j: number; name: string; /** Its square: name, level, place. */ square: string; l: number; si: number; sj: number; parent: Node | null; kids: Node[] | null;
  /** Its middle on the ball, a unit way; how many metres across; the lowest and highest of it. */
  mid: Three; wide: number; low: number; high: number;
  /** The box round it on the level ground: its two ways and half how long it is along them. */
  ea: Three; eb: Three; hx: number; hy: number;
  /** How far its rim lies under the plane through its middle, for the ball is round (metres); and how far from its middle it reaches, as a turn (radians). */
  sag: number; span: number;
  /** Where its corners lie on the card (-1: not made), 0 to 1 how far it has risen out of its parent, and when it was last asked for. */
  slot: number; risen: number; seen: number;
  /** How far off it is drawn (metres, up and down, before it is made taller) with every second of its corners, and with every fourth. */
  off: [number, number];
  /** Its square's skin and the one above that, remembered: good while it isn't `gone` (`skinOf`, `skinOver`). What a helper calls its corners. */
  skin: Skin | null; over: Skin | null; overName: string; ask: string;
  /** When it was last drawn where one could see it, and how near one is to wanting it (the ring ahead). */
  shown: number; due: number;
};
/** A square's colour on the card: which layer, last asked for in which picture, under which sun it was made, how many of the skins under it are there. `gone`: given up, or the card was lost; whoever remembers it sees so. */
export type Skin = { /** Where its map's sheet lies among the sheets (as many as skins); -1: it has none. */ map: number; /** How calm its meadows are drawn (`round.calm`). */ calm: number; layer: number; seen: number; sun: Three; name: string; /** Its middle on the ball, how high the land lies there, how wide it is; the skin it lies on. */ mid: Three; high: number; wide: number; up: Skin | null; kids: number; gone: boolean; /** What its shade is told anew with (`light-skins.ts`); none: a map's, which has none. */ lit?: { l: number; f: number; i: number; j: number; close: boolean; cuts: Float32Array | null } };
export const levelOf = (g: number): number => (g === 0 ? 0 : (g - 1) >> 1);
export function makeNode(g: number, f: number, i: number, j: number, parent: Node | null): Node {
  const n = 2 ** g, l = levelOf(g), k = 2 ** (g - 2 * l), si = Math.floor(i / k), sj = Math.floor(j / k), mid = facePoint(f, -1 + (2 * i + 1) / n, -1 + (2 * j + 1) / n, [0, 0, 0]);
  const F = FACES[f], along = F[3] * mid[0] + F[4] * mid[1] + F[5] * mid[2], ea: Three = [F[3] - mid[0] * along, F[4] - mid[1] * along, F[5] - mid[2] * along], len = Math.sqrt(dot(ea, ea)), P: Three = [0, 0, 0];
  ea[0] /= len; ea[1] /= len; ea[2] /= len;
  const eb: Three = [mid[1] * ea[2] - mid[2] * ea[1], mid[2] * ea[0] - mid[0] * ea[2], mid[0] * ea[1] - mid[1] * ea[0]]; let hx = 0, hy = 0;
  for (let k = 0; k < 4; k += 1) { facePoint(f, -1 + (2 * (i + (k & 1))) / n, -1 + (2 * (j + (k >> 1))) / n, P); P[0] -= mid[0]; P[1] -= mid[1]; P[2] -= mid[2]; hx = Math.max(hx, Math.abs(dot(P, ea)) * RADIUS); hy = Math.max(hy, Math.abs(dot(P, eb)) * RADIUS); }
  let sag = (hx * hx + hy * hy) * 1.004 ** 2 / (2 * RADIUS), span = Math.sqrt(hx * hx + hy * hy) * 1.004 / RADIUS;
  // (THE FEW LARGE ONES bulge out between their corners, a whole face by 800 km, and hang lower than a small one's rule says: told from their whole rim. Else a face was found out of the picture by one who stood on it, near its edge.)
  if (g < 4) for (let q = 0; q <= 32; q += 1) for (let k = 0; k < 4; k += 1) { const u = q / 32, x = k === 0 ? 0 : k === 1 ? 1 : u, y = k === 2 ? 0 : k === 3 ? 1 : u; facePoint(f, -1 + (2 * (i + x)) / n, -1 + (2 * (j + y)) / n, P); const c = dot(P, mid); hx = Math.max(hx, Math.abs(dot(P, ea)) * RADIUS); hy = Math.max(hy, Math.abs(dot(P, eb)) * RADIUS); sag = Math.max(sag, (1 - c) * RADIUS * 1.004); span = Math.max(span, Math.acos(Math.min(1, c)) * 1.004); }
  return { g, f, i, j, name: nameOf(g, f, i, j), ea, eb, hx: hx * 1.004, hy: hy * 1.004, sag, span, square: nameOf(l, f, si, sj), l, si, sj, parent, kids: null, mid, wide: (2 / n) * RADIUS, low: parent?.low ?? -11000, high: parent?.high ?? 9000, slot: -1, risen: 0, seen: -1, off: [1e9, 1e9], skin: null, over: null, overName: '', ask: '', shown: -9, due: 0 };
}
/** (Places go past 2^31 at no level here: 2^23 along a side.) */
export const kidsOf = (n: Node): Node[] => (n.kids ??= [0, 1, 2, 3].map((k) => makeNode(n.g + 1, n.f, n.i * 2 + (k & 1), n.j * 2 + (k >> 1), n)));

/** An eye: where it is (metres from the world's middle, doubles), its three ways, how wide a cell is (radians), how many times too tall the land is drawn for it (with the country: right under it), and the broad height of the land round it (metres over the sea), from which the country tells far land taller (without it nought). */
export type Eye = { at: Three; right: Three; down: Three; ahead: Three; cell: number; w: number; h: number; tall: number; rest: number; /** How high it is over the ground it looks at (metres); not told: on the ground. */ up?: number };
export const dot = (a: ArrayLike<number>, b: ArrayLike<number>): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/**
 * HOW TALL THE LAND STANDS (docs/lanes/country/FEEDBACK.md): how tall a place is drawn goes by how far off IT lies, never by how high the eye is. True up to `from`; past that it grows more slowly than the distance does, so whatever one nears
 * gets larger in the picture, always. Told from `eye.rest`: a place `z` metres high, `d` off, is drawn at rest + (z - rest) * standAt(d). `d`: the straight way from the eye to the place at the height `rest`, so all that meet there say the same.
 */
export const STAND = { from: 3000, per: 12000, bend: 0.36, most: 10 } as const;
export const standAt = (d: number): number => (d <= STAND.from ? 1 : Math.min(STAND.most, (1 + (d - STAND.from) / STAND.per) ** STAND.bend));
/** ...and for an eye: without the country one height for the whole picture. */
export const tallFor = (eye: Eye, d: number): number => (COUNTRY_ON ? standAt(d) : eye.tall);
/** How high (metres) a place `z` metres high at `p` (a unit way) is drawn for an eye. */
export const drawnHigh = (p: ArrayLike<number>, z: number, eye: Eye): number => { if (!COUNTRY_ON) return z * eye.tall; const r = RADIUS + eye.rest; return eye.rest + (z - eye.rest) * standAt(Math.hypot(p[0] * r - eye.at[0], p[1] * r - eye.at[1], p[2] * r - eye.at[2])); };
/** THE BROAD HEIGHT of the land round a place (a unit way): the mean of 25 places within 12 km, read evenly out of level 3, so no hill one flies over lifts the far land; it runs down to the sea between 40 and 400 km up. Null: not known yet. */
export function restAt(get: (l: number, f: number, i: number, j: number) => Square | null, at: Three, up: number): number | null {
  if (!COUNTRY_ON) return 0;
  const x = Math.min(1, Math.max(0, Math.log10(Math.max(1, up) / 40000))), fade = 1 - x * x * (3 - 2 * x); if (fade <= 0) return 0;
  const l = Math.hypot(at[0], at[2]), e: Three = [at[2] / l, 0, -at[0] / l], n: Three = [at[1] * e[2], at[2] * e[0] - at[0] * e[2], -at[1] * e[0]]; let sum = 0;
  for (let k = 0; k < 25; k += 1) {
    const g = (12000 / RADIUS) * Math.sqrt(k / 24), t = k * 2.399963, p = at.map((v, c) => v + g * (Math.cos(t) * e[c] + Math.sin(t) * n[c])) as Three; let f = 0, top = -9; FACES.forEach((F, q) => { const d = F[0] * p[0] + F[1] * p[1] + F[2] * p[2]; if (d > top) { top = d; f = q; } });
    const F = FACES[f], a = (((F[3] * p[0] + F[4] * p[1] + F[5] * p[2]) / top + 1) / 2) * 64, b = (((F[6] * p[0] + F[7] * p[1] + F[8] * p[2]) / top + 1) / 2) * 64, i = Math.min(63, Math.max(0, Math.floor(a))), j = Math.min(63, Math.max(0, Math.floor(b))), S = get(3, f, i, j); if (S === null) return null;
    const u = (a - i) * CORE + EDGE, v = (b - j) * CORE + EDGE, c = Math.floor(u), r = Math.floor(v), s = u - c, w = v - r, o = r * SIDE + c, h = (q: number): number => Math.max(0, S.h[q]); sum += (h(o) * (1 - s) + h(o + 1) * s) * (1 - w) + (h(o + SIDE) * (1 - s) + h(o + SIDE + 1) * s) * w;
  }
  return (sum / 25) * fade;
}
/** The lowest and the highest a node is drawn (metres), wherever in it they lie, and the highest it is drawn where it comes nearest (a wide one under the eye isn't as tall there as at its far corner, or the eye would stand inside it): `far` off its middle, `wide` from there to its corner. */
const DRAWN: [number, number, number] = [0, 0, 0];
function drawnIn(n: Node, eye: Eye): [number, number, number] {
  if (!COUNTRY_ON) { DRAWN[0] = n.low * eye.tall; DRAWN[1] = DRAWN[2] = n.high * eye.tall; return DRAWN; }
  const r = RADIUS + eye.rest, x = n.mid[0] * r - eye.at[0], y = n.mid[1] * r - eye.at[1], z = n.mid[2] * r - eye.at[2], far = Math.sqrt(x * x + y * y + z * z), wide = Math.sqrt(n.hx * n.hx + n.hy * n.hy), s0 = standAt(Math.max(0, far - wide)), s1 = standAt(far + wide), lo = n.low - eye.rest, hi = n.high - eye.rest;
  DRAWN[0] = eye.rest + lo * (lo < 0 ? s1 : s0); DRAWN[1] = eye.rest + hi * (hi < 0 ? s0 : s1); DRAWN[2] = eye.rest + hi * s0; return DRAWN;
}

/**
 * WHEN A SQUARE IS ASKED FOR (docs/lanes/the-line/FEEDBACK.md, 25 December, 19:15Z): only from where it begins to show. `land`: from this share of the distance on at which one step of its mesh is as wide as `stepCells` cells; `map`: the same for the
 * squares of the ball, the map and THE FAR LAND (levels 0 to `FAR_TO`), which hold all one sees of a world from afar. There its colours and its shape begin to come in over its parent's; at `skin` (the map's: `mapSkin`) and at `shape` (`mapShape`) of the distance at which it was asked for they are
 * whole, where they always were (0.55 and 0.72 of the full distance). (Every square was asked for at 1, began at 0.96 and was whole at 0.55: a fifth and more of all pieces were made and read, and hardly seen.)
 * (The far land stood at 0.85 too from 25 December to 1 January: there a square is some cells' worth of thin streams and small rock, and from 160 m to 15 km up those were gone. Under `FAR_TO`, at one's feet, nobody sees the difference, and the saving stays.)
 */
export const WANT = { land: 0.85, map: 0.96, skin: 0.647, mapSkin: 0.573, shape: 0.847, mapShape: 0.75 } as const;
/** The finest level that goes by the map's numbers: squares 195 m wide, a sample 1.5 m. (From 160 m up the last ring of it is in the picture: with 7 the valley stayed softer.) `words.ts` asks it too. */
export const FAR_TO = 8;
/** A square comes in where the piece it lies on gives way: so for the last of the far ones that piece is 97 m wide or more, for the first of the near ones 49 or less (both pieces a square is drawn by must go by one law, or its colours break where they meet). */
const FARWIDE = (2 * RADIUS) / 2 ** (2 * FAR_TO + 1.5);
const share = (wide: number): number => (wide > FARWIDE ? WANT.map : WANT.land);
/** From how far on a node gives way to its four kids. */
export const splitAt = (wide: number, cell: number, stepCells: number): number => (share(wide) * wide) / STEPS / (stepCells * cell);
/** How far a square's colours have come in at `u` times the distance at which it is asked for (`landV` has the same): 0 nothing of its own, 1 whole. */
export const comesIn = (u: number, level: number): number => { const whole = level <= FAR_TO ? WANT.mapSkin : WANT.skin, t = Math.min(1, Math.max(0, (u - whole) / (1 - whole))); return 1 - t * t * (3 - 2 * t); };

/** `part`: -1 the whole of it; 0 to 3 that quarter alone, in place of a kid that isn't there yet. */
export type Pick = { node: Node; far: number; part: number; /** How far past the picture's edge, as a share of its distance (0: in sight, or in the strip beside it). */ out?: number };
/**
 * Which nodes are drawn, near ones first, and which are missing. `ready(node)`: its corners and its skin are on the card. A node gives way to its kids once it has itself wholly risen, and stands in, quarter by quarter, for
 * those that aren't ready. So what comes late is coarse for a moment, and nothing round it changes. `held`: kids beside one that is still missing; they wait with rising. What lies just past the picture's edge is asked for too.
 * It runs at every other picture, so nothing new is made in it: its rows are used again (`how.rows`), and a piece plainly beside the picture is told so by its size alone.
 */
const PAST = 0.2;
export type How = {
  /** Rows to use again. */ rows: Pick[];
  /** Chosen for a picture so much wider to every side (radians): it is good while one turns by less. */ wider: number;
  /** How far past the picture's right, left, lower and upper edge land is asked for, as a share of its distance. */ past: readonly [number, number, number, number];
  /** What will be wanted soon by whoever walks on: from `ahead` times the distance at which it is wanted; null: not told. */ soon: Node[] | null; ahead: number;
  /** The whole flight of stairs under each piece that is missing: all that will be wanted there; null: not told. */ under: Pick[] | null;
  /** True: nobody saw this node or what it lies on a picture ago, so it is whole at once. */ unseen: ((n: Node) => boolean) | null;
};
const AS_IT_WAS: How = { rows: [], wider: 0, past: [PAST, PAST, PAST, PAST], soon: null, ahead: 1, under: null, unseen: null };
export const PASTS = AS_IT_WAS.past;
/** The picture's four edges as planes through the eye, inward: right, left, lower, upper. */
export function edgesOf(eye: Eye, wider: number, out: Float64Array): void {
  let k = 0;
  for (let q = 0; q < 4; q += 1) { const o = q < 2 ? eye.right : eye.down, s = q & 1 ? 1 : -1, is = ((q < 2 ? eye.w : eye.h) / 2) * eye.cell, half = wider > 0 ? Math.tan(Math.atan(is) + wider) : is, l = Math.sqrt(1 + half * half); for (let c = 0; c < 3; c += 1) { out[k] = (s * o[c] + half * eye.ahead[c]) / l; k += 1; } }
}
/** Whether any of a node may lie in the picture with these edges. */
export function within(n: Node, eye: Eye, edges: Float64Array): boolean {
  const { hx, hy, mid: m, ea: a, eb: b } = n, drawn = drawnIn(n, eye), low = drawn[0] - n.sag, hz = (drawn[1] - low) / 2, r = RADIUS + low + hz, x = m[0] * r - eye.at[0], y = m[1] * r - eye.at[1], z = m[2] * r - eye.at[2], reach = hx + hy + hz;
  for (let k = 0; k < 12; k += 3) { const p = edges[k], q = edges[k + 1], s = edges[k + 2], d = -(x * p + y * q + z * s); if (d <= 0) continue; if (d > reach || d > hx * Math.abs(a[0] * p + a[1] * q + a[2] * s) + hy * Math.abs(b[0] * p + b[1] * q + b[2] * s) + hz * Math.abs(m[0] * p + m[1] * q + m[2] * s)) return false; }
  return true;
}
const UNDERS = 160, WIDE = new Float64Array(12), TRUE = new Float64Array(12), nearer = (a: Pick, b: Pick): number => a.far - b.far, sooner = (a: Node, b: Node): number => a.due - b.due, coarser = (a: Pick, b: Pick): number => Number(a.far >= 1e9) - Number(b.far >= 1e9) || a.node.g - b.node.g || a.far - b.far;
/** What one sees first, coarse before fine; past the edge what comes into sight first: a piece at one's feet a hair beside the picture before the hills far round. (A piece never lies farther out than its kids.) */
const nextIn = (a: Pick, b: Pick): number => Number(a.far >= 1e9) - Number(b.far >= 1e9) || (a.far >= 1e9 ? (a.out ?? 0) - (b.out ?? 0) : 0) || a.node.g - b.node.g || a.far - b.far;
export function pick(roots: readonly Node[], eye: Eye, stepCells: number, deepest: number, ready: (n: Node) => boolean, drawn: Pick[], missing: Pick[], held: Set<Node> | null = null, how: How | null = null): void {
  const H = how ?? AS_IT_WAS, rows = how === null ? [] : H.rows, { wider, soon, ahead, unseen } = H, strip = wider > 0, last = deepest * 2 + 2, from_ = (n: Node): number => splitAt(n.wide, eye.cell, stepCells); let used = 0;
  drawn.length = missing.length = 0; held?.clear(); if (soon !== null) soon.length = 0; edgesOf(eye, wider, WIDE); if (strip) edgesOf(eye, 0, TRUE);
  const ex = eye.at[0], ey = eye.at[1], ez = eye.at[2], re = Math.sqrt(ex * ex + ey * ey + ez * ez), base = RADIUS - 12000, sees = re > base ? Math.acos(base / re) : 0; let past = -1, aside = 0;
  const row = (node: Node, far: number, part: number, out = 0): Pick => { let p = rows[used]; if (p === undefined) { p = { node, far, part, out }; rows.push(p); } else { p.node = node; p.far = far; p.part = part; p.out = out; } used += 1; return p; };
  /** How near it comes, or -1 where it can't be seen; then `past` says how near it comes past the edge, or -1. */
  const nearest = (n: Node): number => {
    const both = drawnIn(n, eye), least = both[0], high = both[1], hx = n.hx, hy = n.hy, low = least - n.sag, hz = (high - low) / 2, r = RADIUS + low + hz, m = n.mid, a = n.ea, b = n.eb, x = m[0] * r - ex, y = m[1] * r - ey, z = m[2] * r - ez, far2 = x * x + y * y + z * z, len = Math.sqrt(far2), size = len > n.wide ? len : n.wide, reach = hx + hy + Math.abs(hz) + 1; let out = 0; past = -1;
    for (let q = 0, k = 0; q < 4; q += 1, k += 3) { const p0 = WIDE[k], p1 = WIDE[k + 1], p2 = WIDE[k + 2], d = -(x * p0 + y * p1 + z * p2); if (d <= 0) continue; const lim = H.past[q] * size; if (d > lim + reach) return -1; const o = d - (hx * Math.abs(a[0] * p0 + a[1] * p1 + a[2] * p2) + hy * Math.abs(b[0] * p0 + b[1] * p1 + b[2] * p2) + hz * Math.abs(m[0] * p0 + m[1] * p1 + m[2] * p2)); if (o > 0) { if (o > lim) return -1; if (o > out) out = o; } }
    // (Behind the ball's edge? Only far off can it be.)
    if (n.g > 1 && far2 > 4e10) { const over = Math.acos(Math.min(1, Math.max(-1, (m[0] * ex + m[1] * ey + m[2] * ez) / re))) - n.span, top = Math.acos(Math.min(1, base / (RADIUS + Math.max(0, high)))); if (over > sees + top) return -1; }
    const u = Math.max(0, Math.abs(x * a[0] + y * a[1] + z * a[2]) - hx), v = Math.max(0, Math.abs(x * b[0] + y * b[1] + z * b[2]) - hy), w = Math.max(0, Math.abs(x * m[0] + y * m[1] + z * m[2]) - hz), far = Math.sqrt(u * u + v * v + w * w);
    if (out > 0) { past = far; aside = out / size; return -1; }
    return far;
  };
  /** What lies just past the edge is asked for as deep as it will be wanted, so that it is whole when it comes into the picture. */
  const beyond = (n: Node): void => {
    if (n.g >= last || missing.length > 400) return; nearest(n); if (past < 0 || past >= from_(n)) return; const K = kidsOf(n);
    for (let k = 0; k < 4; k += 1) { const q = K[k], far = nearest(q), p = past; if (ready(q)) { if (far < 0) beyond(q); } else if (far >= 0 || p >= 0) missing.push(row(q, (far >= 0 ? far : p) + 1e9, -1, far >= 0 ? 0 : aside)); }
  };
  const walk = (n: Node, far: number): void => {
    const from = from_(n);
    if (n.g < last && far < from) {
      const K = kidsOf(n); let lack = false, bits = 0, a0 = 0, a1 = 0, a2 = 0, a3 = 0;
      for (let k = 0; k < 4; k += 1) { const q = K[k], f = nearest(q); if (k === 0) a0 = f; else if (k === 1) a1 = f; else if (k === 2) a2 = f; else a3 = f; if (ready(q)) { bits |= 1 << k; continue; } if (f >= 0) { /* (in the strip beside the picture nobody waits for it) */ const seen = !strip || within(q, eye, TRUE); missing.push(row(q, seen ? f : f + 1e9, -1)); if (seen) lack = true; } else if (past >= 0) missing.push(row(q, past + 1e9, -1, aside)); }
      for (let k = 0; k < 4; k += 1) if ((k === 0 ? a0 : k === 1 ? a1 : k === 2 ? a2 : a3) < 0 && bits & (1 << k)) beyond(K[k]);
      if (n.risen >= 1 || (unseen !== null && unseen(n))) { for (let k = 0; k < 4; k += 1) { const f = k === 0 ? a0 : k === 1 ? a1 : k === 2 ? a2 : a3; if (f < 0) continue; if ((bits & (1 << k)) === 0) drawn.push(row(n, far, k)); else { if (lack) held?.add(K[k]); walk(K[k], f); } } return; }
    } else if (n.risen < 1 && unseen !== null) unseen(n);
    if (soon !== null && n.g < last && far >= from && far < from * ahead && soon.length < 1500) { const K = kidsOf(n), u = far / from; for (let k = 0; k < 4; k += 1) if (!ready(K[k])) { K[k].due = u; soon.push(K[k]); } }
    drawn.push(row(n, far, -1));
  };
  for (let q = 0; q < roots.length; q += 1) { const n = roots[q], far = nearest(n); if (far < 0) continue; if (ready(n)) walk(n, far); else missing.push(row(n, far, -1)); }
  drawn.sort(nearer); missing.sort(how === null ? coarser : nextIn); if (soon !== null && soon.length > 1) soon.sort(sooner);
  const { under } = H; if (under === null) return; under.length = 0;
  const deepen = (n: Node, far: number, off: number): void => { if (under.length > UNDERS || n.g >= last || far >= from_(n)) return; const K = kidsOf(n), at = under.length; for (let k = 0; k < 4; k += 1) { const f = nearest(K[k]), p = past; if (f >= 0 || p >= 0) under.push(row(K[k], (f >= 0 ? f : p) + (f >= 0 ? off : 1e9), -1, f >= 0 ? 0 : aside)); } for (let k = at, e = under.length; k < e; k += 1) deepen(under[k].node, under[k].far % 1e9, off); };
  for (let k = 0; k < missing.length && k < 80 && under.length < UNDERS; k += 1) { const m = missing[k]; deepen(m.node, m.far % 1e9, m.far >= 1e9 ? 1e9 : 0); }
}

/**
 * What a nearer hill surely hides, left out: `drawn` (near ones first) goes to `shown`. Over each of the picture's columns stands how high the land has surely come: a node hides all that lies under its own lowest height, from edge
 * to edge of what it surely covers, and only what lies beyond its far side: near ones come first by how near their box comes, and a tall coarse one counts as near though low fine land lies before it, which it hid (holes in the ground
 * while land came in, until 2 January). (Nothing new is made for a node: it runs at every picture.) Only for an eye that looks along the land; it leaves out faces, never land that is asked for.
 */
const COLUMNS = 100, risen = new Float64Array(COLUMNS), beyondOf = new Float64Array(COLUMNS);
export function unhidden(drawn: readonly Pick[], eye: Eye, shown: Pick[]): void {
  shown.length = 0; const at = eye.at, R = eye.right, re = Math.sqrt(dot(at, at)), u0 = at[0] / re, u1 = at[1] / re, u2 = at[2] / re, up: Three = [u0, u1, u2], steep = dot(eye.ahead, up); if (!(Math.abs(dot(R, up)) < 1e-6 && Math.abs(steep) < 0.8)) { for (let k = 0; k < drawn.length; k += 1) shown.push(drawn[k]); return; }
  const lie = Math.sqrt(1 - steep ** 2), o0 = (eye.ahead[0] - u0 * steep) / lie, o1 = (eye.ahead[1] - u1 * steep) / lie, o2 = (eye.ahead[2] - u2 * steep) / lie, side = (eye.w / 2) * eye.cell * 1.35 / Math.max(0.5, lie), a0 = at[0], a1 = at[1], a2 = at[2], r0 = R[0], r1 = R[1], r2 = R[2]; risen.fill(-1e9);
  for (let i = 0; i < drawn.length; i += 1) { const p = drawn[i], n = p.node, m = n.mid, A = n.ea, B = n.eb, hx = n.hx, hy = n.hy, flat = n.sag, both = drawnIn(n, eye), hi = RADIUS + both[1], lo = RADIUS + (both[0] - flat); let x0 = 1e9, x1 = -1e9, top = -1e9, sure = 1e9, near = 1e9, deep = -1e9, s0_ = 0, s1_ = 0, s2_ = 0, s3_ = 0;
    for (let k = 0; k < 4; k += 1) { const a = k & 1 ? hx : -hx, b = k & 2 ? hy : -hy; let v0 = m[0] * hi + A[0] * a + B[0] * b - a0, v1 = m[1] * hi + A[1] * a + B[1] * b - a1, v2 = m[2] * hi + A[2] * a + B[2] * b - a2, z = v0 * o0 + v1 * o1 + v2 * o2; if (z < near) near = z; if (z > deep) deep = z; let q = z > 1e-3 ? z : 1e-3; const x = (v0 * r0 + v1 * r1 + v2 * r2) / q, y = (v0 * u0 + v1 * u1 + v2 * u2) / q; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y > top) top = y; if (k === 0) s0_ = x; else if (k === 1) s1_ = x; else if (k === 2) s2_ = x; else s3_ = x;
      v0 = m[0] * lo + A[0] * a + B[0] * b - a0; v1 = m[1] * lo + A[1] * a + B[1] * b - a1; v2 = m[2] * lo + A[2] * a + B[2] * b - a2; z = v0 * o0 + v1 * o1 + v2 * o2; if (z < near) near = z; if (z > deep) deep = z; q = z > 1e-3 ? z : 1e-3; const y2 = (v0 * u0 + v1 * u1 + v2 * u2) / q; if (y2 < sure) sure = y2; }
    if (near <= Math.max(hx, hy) * 0.05) { shown.push(p); continue; }
    const c0 = Math.max(0, Math.floor(((x0 / side + 1) / 2) * COLUMNS)), c1 = Math.min(COLUMNS - 1, Math.floor(((x1 / side + 1) / 2) * COLUMNS)); let seen = c0 > c1; for (let c = c0; c <= c1 && !seen; c += 1) if (top > risen[c] || near < beyondOf[c]) seen = true; if (seen) shown.push(p); if (p.part >= 0) continue;
    /* (the second and third of four) */ let t; if (s0_ > s1_) { t = s0_; s0_ = s1_; s1_ = t; } if (s2_ > s3_) { t = s2_; s2_ = s3_; s3_ = t; } const second = Math.min(Math.max(s0_, s2_), Math.min(s1_, s3_)), third = Math.max(Math.max(s0_, s2_), Math.min(s1_, s3_)); const e0 = Math.max(0, Math.ceil(((second / side + 1) / 2) * COLUMNS)), e1 = Math.min(COLUMNS - 1, Math.floor(((third / side + 1) / 2) * COLUMNS) - 1); for (let c = e0; c <= e1; c += 1) if (sure > risen[c]) { risen[c] = sure; beyondOf[c] = deep; } }
}

/** A node's step in samples of its square, and its first corner there. */
export const placeIn = (n: Node): { step: number; x: number; y: number } => { const k = 2 ** (n.g - 2 * n.l); return { step: 8 / k, x: ((n.i % k) * CORE) / k, y: ((n.j % k) * CORE) / k }; };
/** A skirt hangs down, and reaches this much of a step under its neighbour: seen from straight above it would cover nothing if it only hung. */
const UNDER = 0.35;
export const FLOATS = CORNERS * CORNERS * 8;
/**
 * A node's corners, eight numbers each: where it lies on the ball from the node's middle there (metres; worked out in doubles), its height; its height on the parent's mesh, how far it hangs down (skirt), and two to spare.
 * Heights are told from the node's own middle one, `base`. Returns that.
 */
export function cornersOf(n: Node, S: Square, parent: Square | null, out: Float32Array): number {
  const { step, x: x0, y: y0 } = placeIn(n), k = 2 / 2 ** n.g, a0 = -1 + n.i * k, b0 = -1 + n.j * k, P: Three = [0, 0, 0];
  const at = (s: Square, x: number, y: number): number => s.h[(y + EDGE) * SIDE + x + EDGE], base = at(S, x0 + 8 * step, y0 + 8 * step);
  let low = 1e9, high = -1e9;
  // The parent's mesh: every second corner of this one is one of its own; between them it is straight, over the same cross line as its two faces have.
  const pp = n.parent === null ? null : placeIn(n.parent), px = (n.i & 1) * 8, py = (n.j & 1) * 8;
  const above = (c: number, r: number): number => {
    if (parent === null || pp === null) return at(S, x0 + c * step, y0 + r * step);
    const get = (u: number, v: number): number => at(parent, pp.x + u * pp.step, pp.y + v * pp.step), u = px + c / 2, v = py + r / 2, i = Math.floor(u), j = Math.floor(v), du = u - i, dv = v - j;
    if (du === 0 && dv === 0) return get(i, j);
    if (dv === 0) return (get(i, j) + get(i + 1, j)) / 2;
    if (du === 0) return (get(i, j) + get(i, j + 1)) / 2;
    return (get(i + 1, j) + get(i, j + 1)) / 2;
  };
  for (let r = 0, q = 0; r < CORNERS; r += 1) for (let c = 0; c < CORNERS; c += 1, q += 8) {
    const u = Math.min(STEPS, Math.max(0, c - 1)), v = Math.min(STEPS, Math.max(0, r - 1)), rim = u !== c - 1 || v !== r - 1;
    facePoint(n.f, a0 + ((u + (c - 1 - u) * UNDER) / STEPS) * k, b0 + ((v + (r - 1 - v) * UNDER) / STEPS) * k, P);
    const h = at(S, x0 + u * step, y0 + v * step);
    if (h < low) low = h; if (h > high) high = h;
    out[q] = (P[0] - n.mid[0]) * RADIUS; out[q + 1] = (P[1] - n.mid[1]) * RADIUS; out[q + 2] = (P[2] - n.mid[2]) * RADIUS; out[q + 3] = h - base;
    out[q + 4] = above(u, v) - base; out[q + 5] = rim ? 1 : 0; out[q + 6] = u; out[q + 7] = v;
  }
  // (What it may show while it rises lies between its own land and its parent's; a finer kid may stand out by a little more.)
  const room = (n.wide / STEPS) * 0.25; let pl = 1e9, ph = -1e9; for (let q = 4; q < out.length; q += 8) { if (out[q] < pl) pl = out[q]; if (out[q] > ph) ph = out[q]; }
  n.low = Math.min(low, pl + base) - room; n.high = Math.max(high, ph + base) + room;
  for (let e = 0; e < 2; e += 1) {
    const w = 2 << e; let most = 0; const all: number[] = [];
    for (let y = 0; y <= STEPS; y += 1) for (let x = 0; x <= STEPS; x += 1) { if (x % w === 0 && y % w === 0) continue; const i = Math.min(STEPS - w, x - (x % w)), j = Math.min(STEPS - w, y - (y % w)), u = (x - i) / w, v = (y - j) / w;
      for (let c = 3; c < 5; c += 1) { const get = (a: number, b: number): number => out[((b + 1) * CORNERS + a + 1) * 8 + c], z = u + v <= 1 ? get(i, j) * (1 - u - v) + get(i + w, j) * u + get(i, j + w) * v : get(i + w, j + w) * (u + v - 1) + get(i + w, j) * (1 - v) + get(i, j + w) * (1 - u); most = Math.max(most, Math.abs(z - get(x, y))); all.push(Math.abs(z - get(x, y))); } }
    all.sort((a, b) => a - b); n.off[e] = Math.max(most * MOST, all[Math.floor(all.length * 0.9)] * MANY) + ((n.wide / STEPS) * w) ** 2 / (4 * RADIUS);
  }
  return base;
}
/** The faces of a node's mesh; the cross line runs from (1, 0) to (0, 1). One after another: all corners, every second, every fourth, and its four quarters by themselves (each a step wider than it is, so that no gap shows beside a kid that lies lower); `MESHES` says where each begins and how many faces it has. */
export const MESHES = [1, 2, 4, 0, 0, 0, 0].map((w, k, all) => { const faces = (v: number): number => (v === 0 ? 2 * ((STEPS / 2 + 2) ** 2 - 1) : 2 * ((STEPS / v + 2) ** 2 - 4)); return { faces: faces(w), from: all.slice(0, k).reduce((n, v) => n + faces(v) * 3, 0) }; });
export function meshIndex(): Uint16Array {
  const out: number[] = [];
  for (const w of [1, 2, 4]) {
    const on = [0, ...Array.from({ length: STEPS / w + 1 }, (_, k) => k * w + 1), CORNERS - 1], m = on.length;
    for (let r = 0; r < m - 1; r += 1) for (let c = 0; c < m - 1; c += 1) {
      if ((r === 0 || r === m - 2) && (c === 0 || c === m - 2)) continue;
      const a = on[r] * CORNERS + on[c], b = on[r] * CORNERS + on[c + 1], d = on[r + 1] * CORNERS + on[c]; out.push(a, b, d, b, on[r + 1] * CORNERS + on[c + 1], d);
    }
  }
  for (let k = 0; k < 4; k += 1) for (let r = k & 2 ? 8 : 0; r < (k & 2 ? CORNERS - 1 : 10); r += 1) for (let c = k & 1 ? 8 : 0; c < (k & 1 ? CORNERS - 1 : 10); c += 1) { if ((r === 0 || r === CORNERS - 2) && (c === 0 || c === CORNERS - 2)) continue; const a = r * CORNERS + c; out.push(a, a + 1, a + CORNERS, a + 1, a + CORNERS + 1, a + CORNERS); }
  return Uint16Array.from(out);
}
/** Which of the three a node is drawn with, so far off: the coarsest that has no corner wrong by over `faint` cells (the most, seen square on; in the middle it is a tenth of that). `FAINT`: with faces to spare, and with none. */
export const FAINT = [0.35, 0.8] as const;
/** ...told by its worst corner and by nine in ten of them, the worst counting less: one stray corner shouldn't cost a whole node its lightness. */
const MOST = 0.6, MANY = 2;
export const meshFor = ({ node: n, far, part }: Pick, eye: Eye, faint: number): number => { if (part >= 0) return 3 + part; const room = (faint * far * eye.cell) / tallFor(eye, far); return n.off[1] < room ? 2 : n.off[0] < room ? 1 : 0; };
