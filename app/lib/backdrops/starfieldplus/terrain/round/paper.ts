/**
 * THE BALL AND THE MAP (docs/lanes/ball-and-map/BRIEF.md): from space down to where a cell covers some 700 m the land is a printed map. Few inks, hard edges, three lights. The ground, its kinds and its heights are the
 * line's own; only how they are inked and lit is told here.
 *
 *  - A CELL IS ONE INK: a sample's shares are asked for the FAMILY that has most of it (woods, open, bare, cold), then for the kind that leads within that (`paperOf`). That number goes to the card and is never averaged:
 *    a look asks the four samples round it (and the parent's four, while a finer square comes in) and takes the one with most weight.
 *  - EDGES ARE TORN by moving the place that is asked, not the answer: patches of every size down to a cell, fixed to the ground. A border so moved stays one border; no crumbs come of it.
 *  - THREE LIGHTS out of the slope read broad: sunlit, plain, shade. Each kind has its three inks in a table made beforehand, so nothing is mixed at a look.
 */
import { at as inkAt, lightOf, litBy } from '../ground-inks';
import { LIGHT_WORDS } from './light-words';
import { CORE, EDGE, RADIUS, SIDE } from './squares';

/** The families, four numbers each. (SHALLOWS, SEA and DEEP are told by depth, lakes are FRESH.) */
export const PAPER = ['NEEDLE', 'BROAD', '', '', 'GRASS', 'MARSH', 'MOSS', 'STRAW', 'CRUST', 'SAND', 'SOIL', 'ROCK', 'SNOW', 'ICE', '', '', 'FRESH', 'SHALLOWS', 'SEA', 'DEEP'] as const;
type Name = Exclude<(typeof PAPER)[number], ''>;
export const NUMBER = Object.fromEntries(PAPER.map((n, k) => [n, k]).filter(([n]) => n !== '')) as Record<Name, number>;
/** The inks under a sun like ours, as the bar has them; `like`: whose turn with the sun's heat each follows (`litBy`). */
const INKS: Record<Name, { ink: readonly [number, number, number]; like: keyof ReturnType<typeof litBy> }> = {
  NEEDLE: { ink: [28, 70, 68], like: 'needle' }, BROAD: { ink: [50, 110, 52], like: 'broad' }, GRASS: { ink: [112, 158, 66], like: 'grass' }, MARSH: { ink: [112, 118, 44], like: 'marsh' }, MOSS: { ink: [140, 142, 112], like: 'moss' },
  STRAW: { ink: [168, 156, 78], like: 'straw' }, CRUST: { ink: [196, 176, 116], like: 'crust' }, SAND: { ink: [226, 203, 157], like: 'sand' }, SOIL: { ink: [146, 98, 72], like: 'soil' }, ROCK: { ink: [86, 82, 92], like: 'rock' },
  SNOW: { ink: [206, 214, 230], like: 'snow' }, ICE: { ink: [140, 180, 214], like: 'ice' }, FRESH: { ink: [58, 118, 178], like: 'fresh' }, SHALLOWS: { ink: [112, 174, 208], like: 'shallows' }, SEA: { ink: [34, 70, 136], like: 'sea' }, DEEP: { ink: [22, 42, 92], like: 'deep' },
};
/** The pale line in the water round every coast, on the map: the shallows so many times lighter. */
export const paleOf = (inks: readonly number[]): [number, number, number] => { const o = (PAPER.length + NUMBER.SHALLOWS) * 3, c = [inks[o] * 255, inks[o + 1] * 255, inks[o + 2] * 255] as [number, number, number], p = inkAt(c, Math.min(0.9, (lightOf(c) + 0.05) * 1.7 - 0.05)); return [p[0] / 255, p[1] / 255, p[2] / 255]; };
/** The three lights: over `lit` of what level ground gets, under `dark`; how much lighter and darker as the eye counts it, and how far shade goes over to its own ink. */
export const LIGHTS = { /** No shade on the lit half of the world is darker than this. */ floor: [24, 36, 52], lit: 1.17, dark: 0.68, up: 1.5, down: 1.65, over: 0.14, shade: [30, 36, 84] } as const;
const lin = (v: number): number => { const x = Math.min(255, Math.max(0, v)) / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; };
const un = (v: number): number => 255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.min(1, v) ** (1 / 2.4) - 0.055);
/** THE MAP'S LAND IS SOFTER THAN THE BALL'S, where its lines of height are: each light so far back to the plain ink, then lighter (times and more), then so far toward cream. */
export const SOFT = { back: 0.45, times: 1.1, more: 0.02, cream: 0.1, to: [236, 226, 204] } as const;
/** The whole table under a sun of `heat`: shade, plain, sunlit, twenty inks each, 0 to 1; then the same three once more as the map has them. */
export function paperInks(heat: number): number[] {
  const now = litBy(heat), ours = litBy(0.4), out = new Array<number>(PAPER.length * 9).fill(0), soft = new Array<number>(PAPER.length * 9).fill(0);
  PAPER.forEach((name, k) => {
    if (name === '') return;
    const { ink, like } = INKS[name], plain = [0, 1, 2].map((c) => un((lin(ink[c]) * lin(now[like][c])) / Math.max(1e-4, lin(ours[like][c])))) as [number, number, number], y = lightOf(plain) + 0.05;
    // (Snow and sand are held under white: they go half way toward it.)
    let lit: ArrayLike<number> = inkAt(plain, y * LIGHTS.up - 0.05); if (Math.max(lit[0], lit[1], lit[2]) > 248 || name === 'SNOW' || name === 'SAND') lit = plain.map((v) => v + (250 - v) * 0.5);
    const dark = inkAt(plain, Math.max(0.002, y / LIGHTS.down - 0.05));
    const water = k >= NUMBER.FRESH; // (Water is one calm sheet: it has no slope, so no lights.)
    for (let c = 0; c < 3; c += 1) { out[k * 3 + c] = (water ? plain[c] : dark[c] + (LIGHTS.shade[c] - dark[c]) * LIGHTS.over) / 255; out[(PAPER.length + k) * 3 + c] = plain[c] / 255; out[(2 * PAPER.length + k) * 3 + c] = (water ? plain[c] : lit[c]) / 255; }
    for (let l = 0; l < 3; l += 1) { const o = (l * PAPER.length + k) * 3, own = [0, 1, 2].map((c) => (out[o + c] + (plain[c] / 255 - out[o + c]) * SOFT.back) * 255) as [number, number, number], up = inkAt(own, Math.min(0.9, lightOf(own) * SOFT.times + SOFT.more)); for (let c = 0; c < 3; c += 1) soft[o + c] = water ? out[o + c] : (up[c] + (SOFT.to[c] - up[c]) * SOFT.cream) / 255; }
  });
  // (Snow in shade is bluer on the map; under another sun it turns as snow does.)
  [190, 198, 224].forEach((v, c) => { soft[NUMBER.SNOW * 3 + c] = un((lin(v) * lin(now.snow[c])) / Math.max(1e-4, lin(ours.snow[c]))) / 255; });
  return [...out, ...soft];
}

/** Where a share stands in the record (`grown/shares.ts` KINDS), and which ink it is: ROCK, SCREE, SAND, SOIL, STRAW, MEADOW, MARSH, MOSS, BROAD, NEEDLE, CRUST, SNOW, ICE, FRESH, SEA. */
const OF_SHARE = [NUMBER.ROCK, NUMBER.ROCK, NUMBER.SAND, NUMBER.SOIL, NUMBER.STRAW, NUMBER.GRASS, NUMBER.MARSH, NUMBER.MOSS, NUMBER.BROAD, NUMBER.NEEDLE, NUMBER.CRUST, NUMBER.SNOW, NUMBER.ICE, NUMBER.FRESH, NUMBER.SEA];
/** Metres under the sea down to which it is pale, and from which on it is deep. */
export const DEPTHS = [85, 1450] as const;
const sum = new Float64Array(PAPER.length);
/** FAMILY FIRST, THEN KIND: which ink a sample is, from its shares (as many as OF_SHARE has, from `o` on). */
export function leadOf(shares: ArrayLike<number>, o: number): number {
  sum.fill(0); for (let q = 0; q < OF_SHARE.length; q += 1) sum[OF_SHARE[q]] += shares[o + q];
  let family = 1, most = -1; for (let f = 0; f < 5; f += 1) { const s = sum[f * 4] + sum[f * 4 + 1] + sum[f * 4 + 2] + sum[f * 4 + 3]; if (s > most) { most = s; family = f; } }
  let one = family * 4; for (let k = one + 1; k < family * 4 + 4; k += 1) if (sum[k] > sum[one]) one = k;
  return one;
}
/** A detached piece of ground of so many samples or fewer goes into what lies round it; water and what it cuts off never do. Two answers are kept: for afar, where a sample is about a cell, and for near, where it is some four. */
export const CRUMBS = [8, 2] as const;
/** The sixteen inks in half a byte: PAPER's numbers with its gaps left out (and back, in the card's words: `inks20`). */
const HALF = PAPER.map((_, k) => (k < 4 ? k : k < 16 ? k - 2 : k - 4));
/** A square's inks, a number a sample (afar times sixteen, and near): `shares` fifteen to a sample, `h` its heights (metres). Sheets of the sea by depth. `courses`: its rivers (`Square.courses`), `step` metres to a sample: beside a river that is drawn a strip of meadow stays. */
export function paperOf(shares: ArrayLike<number>, h: ArrayLike<number>, courses: ArrayLike<number> = [], step = 0): Uint8Array {
  const N = SIDE * SIDE, near = new Uint8Array(N); for (let k = 0; k < N; k += 1) { const one = leadOf(shares, k * OF_SHARE.length); near[k] = one === NUMBER.SEA ? (h[k] > -DEPTHS[0] ? NUMBER.SHALLOWS : h[k] > -DEPTHS[1] ? NUMBER.SEA : NUMBER.DEEP) : one; }
  const far = near.slice(); wooded(near, 1, courses, (16 * step) / 3.2); wooded(far, 2, courses, (16 * step) / 1.6); without(near, CRUMBS[1]); without(far, CRUMBS[0]); for (let k = 0; k < N; k += 1) near[k] = HALF[far[k]] * 16 + HALF[near[k]]; return near;
}
/**
 * A COUNTRY OF WOOD IS ONE INK: open ground in it stays only where a round of `reach` samples to each side fits in (some eight cells across), or where water, another kind of ground or a drawn river lies within three samples.
 * Told by what lies within four samples alone, so two squares that meet always say the same.
 */
function wooded(out: Uint8Array, reach: number, courses: ArrayLike<number>, least: number): void {
  const N = SIDE * SIDE, wide = new Uint8Array(N), holds = new Uint8Array(N), river = new Uint8Array(N), was = out.slice(), open = (k: number): boolean => was[k] >> 2 === 1, near = (c: number, w: number, f: (k: number) => boolean): boolean => { const x = c % SIDE, y = (c / SIDE) | 0; for (let b = Math.max(0, y - w); b <= Math.min(SIDE - 1, y + w); b += 1) for (let a = Math.max(0, x - w); a <= Math.min(SIDE - 1, x + w); a += 1) if ((a - x) ** 2 + (b - y) ** 2 <= w * w + 1 && f(b * SIDE + a)) return true; return false; };
  for (let k = 0; k < courses.length; k += 5) { if (Math.sqrt(courses[k + 4]) < least) continue; const x = Math.round((courses[k] + courses[k + 2]) / 2) + EDGE, y = Math.round((courses[k + 1] + courses[k + 3]) / 2) + EDGE; if (x >= 0 && y >= 0 && x < SIDE && y < SIDE) river[y * SIDE + x] = 1; }
  for (let k = 0; k < N; k += 1) if (open(k) && !near(k, reach, (o) => !open(o))) wide[k] = 1;
  for (let k = 0; k < N; k += 1) if (open(k) && near(k, reach, (o) => wide[o] === 1)) holds[k] = 1;
  for (let k = 0; k < N; k += 1) { if (!open(k) || holds[k] === 1 || near(k, 3, (o) => was[o] >> 2 > 1 || river[o] === 1)) continue; let broad = 0, all = 0; near(k, 4, (o) => { if (was[o] >> 2 === 0) { all += 1; if (was[o] === NUMBER.BROAD) broad += 1; } return false; }); if (all > 0) out[k] = broad * 2 >= all ? NUMBER.BROAD : NUMBER.NEEDLE; }
}
/** (A piece that runs out of the square isn't seen whole: it goes only if what is seen of it is half as much.) */
function without(out: Uint8Array, crumb: number): void {
  const N = SIDE * SIDE, F = NUMBER.FRESH, seen = new Uint8Array(N), mine: number[] = [];
  for (let s = 0; s < N; s += 1) {
    if (seen[s] === 1) continue; const v = out[s]; seen[s] = 1; if (v === F) continue; mine.length = 0; mine.push(s); let rim = false; const beside = new Map<number, number>();
    for (let q = 0; q < mine.length; q += 1) { const c = mine[q], x = c % SIDE, y = (c / SIDE) | 0; if (x === 0 || y === 0 || x === SIDE - 1 || y === SIDE - 1) rim = true; for (const [on, o] of [[x > 0, c - 1], [x < SIDE - 1, c + 1], [y > 0, c - SIDE], [y < SIDE - 1, c + SIDE]] as const) { if (!on) continue; if (out[o] === v) { if (seen[o] === 0) { seen[o] = 1; mine.push(o); } } else beside.set(out[o], (beside.get(out[o]) ?? 0) + 1); } }
    if (mine.length > (rim ? crumb / 2 : crumb)) continue; let to = -1, most = 0; for (const [k, m] of beside) if (k >= F === v >= F && k !== F && m > most) { most = m; to = k; } // (Land goes into land, sea into sea: a coast stays where it is.)
    if (to >= 0) for (const c of mine) out[c] = to;
  }
}

/** A cell covers so many metres where a node goes over to the line's own drawing, and the finest level that has a sheet. */
export const PAPER_FROM = 700, PAPER_LEVELS = 3;
/** HOW MANY TIMES STEEPER THAN IT TRULY IS the land is counted for its light, by how many metres a cell covers; under the first of them evenly over to what the line itself draws, whole at `STEEP_END`. */
const STEEP = [[3500, 10], [5000, 12], [10000, 22], [20000, 52], [25000, 60]] as const, STEEP_END = 900;
const steepWords = (): string => STEEP.slice(1).reduce((s, [m, v], k) => `mix(${s}, ${v.toFixed(1)}, clamp((lg - ${Math.log2(STEEP[k][0]).toFixed(4)}) / ${Math.log2(m / STEEP[k][0]).toFixed(4)}, 0.0, 1.0))`, `mix(uTall, ${STEEP[0][1].toFixed(1)}, clamp((lg - ${Math.log2(STEEP_END).toFixed(4)}) / ${Math.log2(STEEP[0][0] / STEEP_END).toFixed(4)}, 0.0, 1.0))`);

/** LINES OF HEIGHT: where a cell covers so many metres (none, all; all, none again); one for so many metres, every fifth a heavy one; how much darker than the ink under them; which stand is decided on the ground: a common one where its neighbour is so many metres off or more, a fifth where so many, none where over so many. */
export const LINES = { from: [3500, 5700, 14000, 23000], step: 1100, dark: [1.75, 2.3], apart: [65000, 18000, 600000] } as const;
/** RIVERS: drawn where the root of the land they drain, as it is rained on, is so many cells; so many cells wide there, `more` for `each` times that root, and at the most. */
export const RIVERS = { from: 16, wide: 1.4, more: 0.5, each: 2.5, most: 3 } as const;
/** ...how far off a river is still told, in samples; the roots a byte holds, from 2^13 m on, in doublings. */
const REACH = 3, ROOT = [13, 10] as const;

/** THE WAYS TO THE RIVERS, a stretch at a time, the nearest left standing (by depth): the step from a place to its river, which goes evenly through nothing at the river's middle and so may be read between samples; how far that is; how much land drains there. */
export const wayV = (head: string, skin: number): string => `${head}
layout(location = 0) in vec4 aLine; layout(location = 1) in vec2 aWide; out vec2 vP; flat out vec4 vLine; flat out float vRoot;
void main() { vec2 a = aLine.xy, b = aLine.zw, d = b - a; float l = length(d); d = l > 1e-5 ? d / l : vec2(1, 0); float r = ${REACH}.5; vec2 s = vec2(-d.y, d.x), p = (gl_VertexID & 1) == 0 ? a - d * r : b + d * r; p += s * r * ((gl_VertexID & 2) == 0 ? -1.0 : 1.0); vP = p; vLine = aLine; vRoot = aWide.x; gl_Position = vec4((p + 1.5) / ${skin}.0 * 2.0 - 1.0, 0, 1); }`;
export const wayF = (head: string): string => `${head}${SCALE}
in vec2 vP; flat in vec4 vLine; flat in float vRoot; uniform vec3 uAt; out vec4 oC;
void main() { vec2 d = vLine.zw - vLine.xy, q = vP - vLine.xy, w = d * clamp(dot(q, d) / max(1e-6, dot(d, d)), 0.0, 1.0) - q; w = onGround(w, uAt.xy + vP * uAt.z); float far = length(w); if (far > ${REACH}.0) discard; float root = clamp((log2(vRoot) - ${ROOT[0]}.0) / ${ROOT[1]}.0, 0.0, 1.0); gl_FragDepth = clamp((far + 0.6 - 0.5 * root) / ${REACH + 1}.0, 0.0, 1.0); oC = vec4(w / ${2 * REACH}.0 + 0.5, root, far / ${REACH}.0); }`;
/** THE BROAD LAND of level 1, whose lines of height all of the band draws, so a line is one curve for good: its height read over some 90 km, and how it leans (metres to a metre). */
export const broadF = (head: string): string => `${head}${SCALE}
uniform sampler2DArray uH; uniform float uLayer, uStep; uniform vec3 uAt; out vec4 oC;
void main() { ivec2 s = ivec2(gl_FragCoord.xy) - 1; float all = 0.0, h = 0.0; vec2 g = vec2(0); for (int b = -3; b <= 3; b += 1) for (int a = -3; a <= 3; a += 1) { float z = max(0.0, texelFetch(uH, ivec3(clamp(s + ivec2(a, b) + ${EDGE}, 0, ${SIDE - 1}), int(uLayer)), 0).r), w = exp(-float(a * a + b * b) / 4.5); all += w; h += w * z; g += w * z * vec2(a, b) / 2.25; } oC = vec4(h / all, leanOf(g / all / uStep, uAt.xy + vec2(s) * uAt.z), 1); }`;

/** How broad a slope is read, in samples (a round weight, so wide to one side): some three cells to each side, for a sample is one to four and a half. Rounder than a square's mean, or the ribs break into crumbs. */
const BROAD = 1.7;
/** THE SHEET, a square's second skin (levels 0 to 3): which ink, its slope read broad (`BROAD`), and how far the coast is (samples; over a half: in the sea). `SLOPE`: its slopes go up to 0.3. */
const SLOPE = `
vec2 packedBroad(vec2 g) { vec2 s = sqrt(min(abs(g), 0.3) / 0.3); return (sign(g) * s * 127.0 + 128.0) / 255.0; }
vec2 broadOf(vec2 p) { vec2 x = (p * 255.0 - 128.0) / 127.0; return x * abs(x) * 0.3; }
`;
/* A step along a face's two ways as it lies on the ground (east-like, north-like; a sample at the face's middle is one), and a slope told in samples as one told there. */
const SCALE = `
vec3 waysAt(vec2 ab) { float m = 1.0 + dot(ab, ab), la = sqrt(1.0 + ab.y * ab.y) / m, lean = -ab.x * ab.y / (m * m) / la; return vec3(la, lean, sqrt(max(1e-6, (1.0 + ab.x * ab.x) / (m * m) - lean * lean))); }
vec2 onGround(vec2 v, vec2 ab) { vec3 w = waysAt(ab); return vec2(v.x * w.x + v.y * w.y, v.y * w.z); }
vec2 leanOf(vec2 d, vec2 ab) { vec3 w = waysAt(ab); float x = d.x / w.x; return vec2(x, (d.y - x * w.y) / w.z); }
`;
export const sheetF = (head: string): string => `${head}${SLOPE}${SCALE}
uniform sampler2DArray uH; uniform sampler2D uKind; uniform float uLayer, uStep; uniform vec3 uAt; out vec4 oC;
float at(ivec2 s) { return texelFetch(uH, ivec3(clamp(s + ${EDGE}, 0, ${SIDE - 1}), int(uLayer)), 0).r; }
int inkOf(ivec2 s) { return int(texelFetch(uKind, clamp(s + ${EDGE}, 0, ${SIDE - 1}), 0).a * 255.0 + 0.5); } bool wet(int ink) { return (ink & 15) > ${HALF[NUMBER.FRESH]}; }
void main() {
  ivec2 s = ivec2(gl_FragCoord.xy) - 1; int ink = inkOf(s); bool sea = wet(ink);
  /* (How the ground leans all round, the nearest counting most; under the sea the land goes on level.) */
  float all = 0.0, da = 0.0, db = 0.0, coast = 1e9;
  for (int b = -3; b <= 3; b += 1) for (int a = -3; a <= 3; a += 1) { float z = max(0.0, at(s + ivec2(a, b))), w = exp(-float(a * a + b * b) / ${(2 * BROAD * BROAD).toFixed(3)}); all += w; da += w * z * float(a); db += w * z * float(b); if (wet(inkOf(s + ivec2(a, b))) != sea) coast = min(coast, length(vec2(a, b))); }
  da /= all * ${(BROAD * BROAD).toFixed(3)} * uStep; db /= all * ${(BROAD * BROAD).toFixed(3)} * uStep;
  vec2 g = leanOf(vec2(da, db), uAt.xy + vec2(s) * uAt.z);
  oC = vec4(float(ink) / 255.0, packedBroad(g), clamp(0.5 + (sea ? 1.0 : -1.0) * (min(coast, 4.0) - 0.5) * 0.125, 0.0, 1.0));
}`;

/** What the line's own drawing calls each of the map's inks (its kinds' numbers, look.ink): the last stretch above the handover each kind goes evenly to it. The line paints no deep sea and hardly any shallows. */
const LINE_OF: Record<Name, number> = { NEEDLE: 5, BROAD: 4, GRASS: 0, MARSH: 3, MOSS: 2, STRAW: 1, CRUST: 6, SAND: 9, SOIL: 7, ROCK: 8, SNOW: 10, ICE: 11, FRESH: 13, SHALLOWS: 15, SEA: 15, DEEP: 15 };
/** By how much each of the twenty is multiplied to be the line's ink. */
export const toLine = (paper: readonly number[], ink: ArrayLike<number>): number[] => PAPER.flatMap((n, k) => [0, 1, 2].map((c) => { if (n === '') return 1; const own = paper[(PAPER.length + k) * 3 + c], to = ink[LINE_OF[n] * 3 + c]; return (n === 'SHALLOWS' ? to + (ink[14 * 3 + c] - to) * 0.08 : to) / Math.max(0.01, own); }));
/** Metres a cell from which on, and at which wholly, a map's inks are the line's. */
const TURNS = [1700, 800] as const;
/** HOW MUCH OF THAT THERE IS: 0, and the map keeps its own inks down to the handover (for the drawing that carries them on below). */
export const TO_LINE = 1;
/** One over what comes through a world's air straight down, from its `airForCard` numbers. */
export const through = (air: { uAirClean: readonly number[]; uAirLow: readonly number[]; uAirBend: readonly number[] }): [number, number, number] => [0, 1, 2].map((c) => (air.uAirBend[1] < 0.5 ? 1 : Math.exp(air.uAirClean[c] * air.uAirClean[3] + air.uAirLow[c] * air.uAirLow[3]))) as [number, number, number];
/** So many times sooner than the line's a finer square's own sheet leads. */
const SOONER = 2.5;
/**
 * WITHOUT WATER THE LIGHT'S BORDERS ARE TORN TOO (docs/lanes/land-without-water): such a world has wide smooth walls, and light on one changes along a ruled line. How much light a place gets (`l`: 1 as level ground) goes in and comes out so much
 * more or less, by patches fixed to the ground: the widest a sixth of the ball's radius, each next one `finer` times smaller and `less` times as much, down to `cells` cells; ground that lies level (`l` no farther from 1 than `level`) stays plain, for a patch of light on it would have no cause. They lie in space and not on a face, so nothing shows where two faces meet.
 * AND THE LAST OF THE SUN: under one degree no light is told, and what leans toward the sun is full in it until just there: that cut the ball along a great circle. So toward night the sunlit ink ends where the sun stands so high (`dusk`, its sine), by
 * the same patches up to `by` more or less: `dusk[0] - by` has to be over the 0.01 where telling ends. (Shade ends lower, `shade` and `shadeBy`: by then its ink has gone over to the plain one.) afar.ts says the same for the small ball (`tearLight`).
 */
export const TEAR = { from: 6, finer: 2.7, sizes: 8, much: 0.22, less: 0.6, level: [0.02, 0.13], cells: 2.5, dusk: [0.09, 0.2], by: 0.075, shade: [0.035, 0.07], shadeBy: 0.02, strong: 4.5 } as const;
/** A number for a corner of the patches' lattice, -1 to 1: the same sums as the card's. */
const cornerAt = (x: number, y: number, z: number): number => { let h = Math.imul(x, 0x8da6b343) ^ Math.imul(y, 0xd8163841) ^ Math.imul(z, 0xcb1ab31f); h = Math.imul(h ^ (h >>> 13), 0x5bd1e995); return ((h ^ (h >>> 15)) >>> 8) / 8388608 - 1; };
/** The patches at a place (a unit way), `cell`: how much of the ball's radius a cell covers. */
export function patchesAt(x: number, y: number, z: number, cell: number): number {
  let sum = 0, f = TEAR.from as number, a = TEAR.much as number;
  for (let o = 0; o < TEAR.sizes; o += 1, f *= TEAR.finer, a *= TEAR.less) {
    const part = Math.min(1, 1 / (f * cell * TEAR.cells) - 1); if (part <= 0) break;
    const X = x * f + o * 7.3, Y = y * f, Z = z * f, i = Math.floor(X), j = Math.floor(Y), k = Math.floor(Z), s = (t: number): number => t * t * (3 - 2 * t), u = s(X - i), v = s(Y - j), w = s(Z - k);
    const row = (b: number, c: number): number => cornerAt(i, b, c) * (1 - u) + cornerAt(i + 1, b, c) * u;
    sum += part * a * ((row(j, k) * (1 - v) + row(j + 1, k) * v) * (1 - w) + (row(j, k + 1) * (1 - v) + row(j + 1, k + 1) * v) * w);
  }
  return sum;
}
export function tearLight(l: number, high: number, x: number, y: number, z: number, cell: number): number {
  const p = patchesAt(x, y, z, cell), t0 = Math.min(1, Math.max(0, (Math.abs(l - 1) - TEAR.level[0]) / (TEAR.level[1] - TEAR.level[0]))), m = l * (1 + p * t0 * t0 * (3 - 2 * t0)), [from, to] = m > 1 ? TEAR.dusk : TEAR.shade, by = m > 1 ? TEAR.by : TEAR.shadeBy;
  const t = Math.min(1, Math.max(0, (high + by * Math.min(1, Math.max(-1, p * TEAR.strong)) - from) / (to - from))); return 1 + (m - 1) * t * t * (3 - 2 * t);
}
/* ...in the card's words. */
const TEAR_WORDS = `
float cornerAt(ivec3 p) { highp uint h = uint(p.x) * 0x8da6b343u ^ uint(p.y) * 0xd8163841u ^ uint(p.z) * 0xcb1ab31fu; h = (h ^ (h >> 13)) * 0x5bd1e995u; return float((h ^ (h >> 15)) >> 8) / 8388608.0 - 1.0; }
float patchesAt(vec3 at, float cell) {
  float sum = 0.0, f = ${TEAR.from}.0, a = ${TEAR.much};
  for (int o = 0; o < ${TEAR.sizes}; o += 1) {
    float part = min(1.0, 1.0 / (f * cell * ${TEAR.cells}) - 1.0); if (part <= 0.0) break;
    vec3 p = at * f + vec3(float(o) * 7.3, 0, 0), q = floor(p), t = p - q; t = t * t * (3.0 - 2.0 * t); ivec3 i = ivec3(q);
    vec4 r = mix(vec4(cornerAt(i), cornerAt(i + ivec3(0, 1, 0)), cornerAt(i + ivec3(0, 0, 1)), cornerAt(i + ivec3(0, 1, 1))), vec4(cornerAt(i + ivec3(1, 0, 0)), cornerAt(i + ivec3(1, 1, 0)), cornerAt(i + ivec3(1, 0, 1)), cornerAt(i + 1)), t.x);
    sum += part * a * mix(mix(r.x, r.y, t.y), mix(r.z, r.w, t.y), t.z); f *= ${TEAR.finer}; a *= ${TEAR.less};
  } return sum; }
/* (A world with water is known by its lines of height, uLined: there what goes in comes out.) */
float tearLight(float l, float high, vec3 at, float cell) {
  if (uLined > 0.0) return l; float p = patchesAt(at, cell), m = l * (1.0 + p * smoothstep(${TEAR.level[0]}, ${TEAR.level[1]}, abs(l - 1.0))), by = clamp(p * ${TEAR.strong}, -1.0, 1.0);
  return 1.0 + (m - 1.0) * (m > 1.0 ? smoothstep(${TEAR.dusk[0]}, ${TEAR.dusk[1]}, high + ${TEAR.by} * by) : smoothstep(${TEAR.shade[0]}, ${TEAR.shade[1]}, high + ${TEAR.shadeBy} * by)); }`;
/** THE LOOK. `head`: the card's language, `patches`: words.ts' own patches fixed to the ground, `skin`: texels along a skin. */
export const paperF = (head: string, patches: string, skin: number): string => `${head}${SLOPE}
in vec3 vUV; in vec3 vWas; in vec3 vR; in vec3 vHow; in vec3 vSun; in vec3 vVeil; in float vDown; in vec2 vLie; uniform sampler2DArray uSheet, uWays; uniform highp sampler2DArray uBroad; uniform vec3 uInks[${PAPER.length * 6}]; uniform vec3 uPale; uniform vec3 uTurn[${PAPER.length}]; uniform float uTall, uCell, uLined; /* (0: a world without water. Its rings need no lines of height, and its shade, the hand's deep blue, gives way wholly toward night, or its edge showed) */ uniform vec3 uThrough; /* one over what comes through the air straight down */ uniform vec3 uSunInk, uSkyInk, uThere, uRound; uniform vec3 uSun, uFrom; ${LIGHT_WORDS} out vec4 oC; uniform highp usampler2D uPlaces; ivec3 vSquare;
${patches}${TEAR_WORDS}
/* An ink so many times darker as the eye counts it. */
vec3 darker(vec3 c, float k) { float y = dot(pow(c, vec3(2.2)), vec3(0.2126, 0.7152, 0.0722)); return c * pow(max(0.02, ((y + 0.05) / k - 0.05) / max(y, 1e-3)), 1.0 / 2.2); }
/* How far the place that is asked is moved: patches from a cell's size up to a sample's, each moving it by less than its own size, so a border bends and never breaks. px: samples to a cell; own: how far its own sheet has come (the parent's samples are four times as wide). */
vec2 torn(vec2 local, float px, float own) {
  float want = log2(max(px, 1e-3) * 1.8), first = ceil(want), come = first - want, wide = mix(4.0, 1.0, own); vec2 sum = vec2(0);
  for (int o = 0; o < 3; o += 1) { int j = clamp(int(first) + o, -9, 7), n = 2 * vSquare.z - j; float size = exp2(float(j)), k = (o == 0 ? come : 1.0) * (1.0 - smoothstep(1.2, 2.6, size / wide)); if (k > 0.0) sum += k * size * (patches(local, j, n, vec2(0)) - 0.5); }
  return sum * 1.0; }
/* Half a byte back to an ink's number. */
vec4 inks20(vec4 n) { return n + 2.0 * step(2.0, n) + 2.0 * step(12.0, n); }
/* Four samples round a place: their inks and their weights; the slope and the coast evenly between them. */
void ask(vec3 at, vec2 move, float much, out vec4 inks, out vec4 w, inout vec3 lie, float wide) {
  vec2 p = clamp(at.xy * ${skin}.0 - 0.5 + move, vec2(0.0), vec2(${skin - 1}.0) - 0.001), f = floor(p), t = p - f; ivec3 i = ivec3(ivec2(f), int(at.z + 0.5));
  vec4 a = texelFetch(uSheet, i, 0), b = texelFetch(uSheet, i + ivec3(1, 0, 0), 0), c = texelFetch(uSheet, i + ivec3(0, 1, 0), 0), d = texelFetch(uSheet, i + ivec3(1, 1, 0), 0);
  w = much * vec4((1.0 - t.x) * (1.0 - t.y), t.x * (1.0 - t.y), (1.0 - t.x) * t.y, t.x * t.y); inks = floor(vec4(a.r, b.r, c.r, d.r) * 255.0 + 0.5);
  lie.xy += w.x * broadOf(a.yz) + w.y * broadOf(b.yz) + w.z * broadOf(c.yz) + w.w * broadOf(d.yz); lie.z += (dot(w, vec4(a.a, b.a, c.a, d.a)) - 0.5 * much) * 8.0 * wide; }
/* Which ink has most weight: its family first, then itself. Only samples on the right side of the coast are asked. */
float leader(vec4 a, vec4 b, vec4 wa, vec4 wb, bool sea, out float share) { share = 1.0;
  wa *= vec4(equal(greaterThan(a, vec4(${NUMBER.FRESH}.5)), bvec4(sea))) + 1e-4; wb *= vec4(equal(greaterThan(b, vec4(${NUMBER.FRESH}.5)), bvec4(sea))) + 1e-4;
  if (all(equal(a, a.xxxx)) && (wb.x + wb.y + wb.z + wb.w <= 0.0 || all(equal(b, a.xxxx)))) return a.x;
  vec4 fa = floor(a * 0.25), fb = floor(b * 0.25); float most = -1.0, one = a.x;
  for (int k = 0; k < 8; k += 1) { float v = k < 4 ? a[k] : b[k - 4], f = floor(v * 0.25), s = 8.0 * (dot(wa, vec4(equal(fa, vec4(f)))) + dot(wb, vec4(equal(fb, vec4(f))))) + dot(wa, vec4(equal(a, vec4(v)))) + dot(wb, vec4(equal(b, vec4(v)))); if (s > most) { most = s; one = v; } }
  share = (dot(wa, vec4(equal(a, vec4(one)))) + dot(wb, vec4(equal(b, vec4(one))))) / max(1e-5, dot(wa, vec4(1)) + dot(wb, vec4(1))); return one; }
void main() {
  float own_ = min(1.0, vHow.x * ${SOONER.toFixed(1)}); /* (its own sheet leads sooner than in the line's drawing: inks are never mixed, so nothing shows of it but a truer coast) */
  uvec4 place = texelFetch(uPlaces, ivec2(int(vUV.z + 0.5), 0), 0); vSquare = ivec3(place.xyz);
  /* How many samples a cell covers, by how far off and how flat it is seen: no card's own differences here, for they jump from face to face, and two faces that meet in a cell would name two inks. */
  float metres = length(vR) * uCell, flat_ = 1.0 / clamp(abs(vDown), 0.12, 1.0), stepIs = ${(2 * RADIUS / CORE).toFixed(1)} * exp2(-2.0 * float(vSquare.z)), px = metres / stepIs * sqrt(0.5 + 0.5 * flat_ * flat_), long_ = metres * flat_ / stepIs;
  /* Toward the rim a cell covers a long piece of ground: what is read there goes by its LONG side, or kinds break into single cells. So the parent's wider samples lead again where one's own are under a cell of it. */
  if (vSquare.z > 0) own_ *= 1.0 - smoothstep(0.9, 1.8, long_); /* (Level 0 has no parent: asked for one it read a corner of its own sheet, four times too large.) */ vec2 move = torn(vUV.xy * ${skin}.0 - 1.5, long_, own_);
  vec4 a = vec4(0), b = vec4(0), wa = vec4(0), wb = vec4(0); vec3 lie = vec3(0); if (own_ > 0.0) ask(vUV, move, own_, a, wa, lie, 1.0); if (own_ < 1.0) { ask(vWas, move * 0.25, 1.0 - own_, b, wb, lie, 4.0); if (own_ <= 0.0) { a = b; wa = wb; wb = vec4(0); } }
  /* Pieces under some sixteen cells aren't there: from afar the calm inks, then the near ones, an island from its middle outward. (And so the parent's, where it alone is read.) */
  vec4 afar = inks20(floor(a / 16.0)), here = inks20(mod(a, 16.0)); b = inks20(mod(b, 16.0)); bool sea = lie.z > 0.0; float share, ink = leader(here, b, wa, wb, sea, share), wide = smoothstep(1.1, 2.4, (own_ <= 0.0 ? 4.0 : 1.0) / long_); if (share * wide < 0.5 && any(notEqual(afar, here))) ink = leader(afar, b, wa, wb, sea, share);
  if (sea && lie.z < min(2.7 * px, 2.8 * mix(4.0, 1.0, own_))) ink = ${NUMBER.SHALLOWS}.0;
  /* THREE LIGHTS, told as if the sun stood no higher than 40 degrees; the land counted steeper than it is drawn. */
  int light = 1; if (vSun.z > 0.01 && !sea) { float lg = log2(metres), T = ${steepWords()}, m = min(vSun.z, 0.64), level = sqrt(1.0 - m * m); vec2 g = lie.xy * T; float l = (m - dot(g, normalize(vSun.xy + 1e-5)) * level) / sqrt(1.0 + dot(g, g)) / m; l = tearLight(l, vSun.z, normalize(uFrom * 1000.0 + vR), metres * flat_ / ${RADIUS}.0); light = l > ${LIGHTS.lit} ? 2 : l < ${LIGHTS.dark} ? 0 : 1; }
  int one = light * ${PAPER.length} + int(ink); vec3 a_ = uInks[one];
  if (light == 0) a_ = mix(a_, uInks[${PAPER.length} + int(ink)], mix(1.0, 0.7, uLined) * (1.0 - smoothstep(mix(0.0, 0.08, uLined), mix(0.2, 0.5, uLined), vSun.z))); /* (Toward night the shade gives way: dark is told once.) */
  /* THE MAP: how much of it there is here (by how much a cell covers, and by day), softer land, its lines, the pale line in the water. */
  float seen = clamp(abs(vDown), 0.12, 1.0), map = smoothstep(${LINES.from[0]}.0, ${LINES.from[1]}.0, metres) * (1.0 - smoothstep(${LINES.from[2]}.0, ${LINES.from[3]}.0, metres)) * smoothstep(0.0, 0.2, vSun.z); vec2 ahead = normalize(vLie + 1e-3);
  if (map > 0.0 && !sea) { a_ = mix(a_, uInks[${3 * PAPER.length} + one], map);
    if (uLined > 0.0 && ink != ${NUMBER.FRESH}.0 && (vSquare.z == 1 || vSquare.z == 2)) { vec3 b = textureLod(uBroad, vec3(vSquare.z == 1 ? vUV.xy : vWas.xy, float(place.w)), 0.0).xyz; float lean = max(1e-7, length(b.yz)), per = length(vec2(dot(b.yz, ahead) / seen, dot(b.yz, vec2(-ahead.y, ahead.x)))) * metres / ${LINES.step}.0, h = b.x / ${LINES.step}.0, n = floor(h + 0.5), apart = ${LINES.step}.0 / lean; bool fifth = mod(n, 5.0) < 0.5;
      /* (They come from the ranges outward: the higher first.) */
      if (n >= 1.0 && apart < ${LINES.apart[2]}.0 && apart > (fifth ? ${LINES.apart[1]}.0 : ${LINES.apart[0]}.0) && abs(h - n) < 0.5 * per && n > 6.0 * (1.0 - map)) a_ = darker(a_, fifth ? ${LINES.dark[1]} : ${LINES.dark[0]}); } }
  if (map > 0.0 && sea && lie.z >= 2.0 * px && lie.z < min(3.0 * px, 3.3 * mix(4.0, 1.0, own_))) a_ = mix(a_, ink == ${NUMBER.SHALLOWS}.0 ? uPale : darker(a_, 1.0 / 1.7), map);
  /* RIVERS: the way to the nearest, its own and the parent's; as wide as its land says, in cells of the picture. */
  if (!sea) { vec4 q = textureLod(uWays, vUV, 0.0), r = vec4(0); vec2 v = (q.xy - 0.5) * ${2 * REACH}.0; float far = q.a * ${REACH}.0, root = q.b; bool own = q.a < 0.97;
    if (own_ < 1.0) { r = textureLod(uWays, vWas, 0.0); if (r.a < 0.97) { vec2 u = (r.xy - 0.5) * ${2 * REACH * 4}.0; float t = own ? own_ : 0.0; v = mix(u, v, t); far = mix(r.a * ${REACH * 4}.0, far, t); root = mix(r.b, root, t); own = true; } }
    root = exp2(${ROOT[0]}.0 + ${ROOT[1]}.0 * root) / metres; float all = length(v);
    if (own && root >= ${RIVERS.from}.0 && far - all < 0.8 * mix(4.0, 1.0, own_)) { float a = dot(v, ahead), b = dot(v, vec2(-ahead.y, ahead.x)), off = seen * all * all / max(1e-5, sqrt(b * b * seen * seen + a * a)) * stepIs / metres; if (off < 0.5 * min(${RIVERS.most}.0, ${RIVERS.wide} + ${(RIVERS.more / Math.log2(RIVERS.each)).toFixed(4)} * log2(root / ${RIVERS.from}.0))) { ink = ink == ${NUMBER.SNOW}.0 || ink == ${NUMBER.ICE}.0 ? ${NUMBER.ICE}.0 : ${NUMBER.FRESH}.0; a_ = mix(a_, uInks[${PAPER.length} + int(ink)], smoothstep(0.13, 0.4, abs(vDown))); } } }
  float turn = ${TO_LINE.toFixed(1)} - ${TO_LINE.toFixed(1)} * smoothstep(${Math.log2(TURNS[1]).toFixed(3)}, ${Math.log2(TURNS[0]).toFixed(3)}, log2(metres)); if (turn > 0.0) a_ *= mix(vec3(1), uTurn[int(ink)], turn);
  /* The round shading toward night and the thin air, as the line has them; an ink is itself wherever the sun stands as high as at noon (34 degrees) or higher. */
  vec3 c = a_ * (uSkyInk * (0.05 + 0.95 * smoothstep(-0.2, 0.1, vSun.z)) + mix(min(mix(0.6822, 1.25, turn), max(0.0, vSun.z) * 1.22), sunFalls(vSun.z, vSun.z), uNight.w > 0.0 ? turn : 0.0) * smoothstep(-0.03, 0.06, vSun.z) * uSunInk); if (!sea) c = max(c, vec3(${LIGHTS.floor.map((v) => (v / 255).toFixed(4)).join(', ')}) * smoothstep(0.0, 0.3, vSun.z));
  /* (A map is looked at through no air: what lies straight under one is taken off everywhere, so the rim keeps its own; it comes back evenly before the line's own drawing takes over.) */
  vec3 air = max(vec3(0), 1.0 - (1.0 - vVeil) * mix(vec3(1), uThrough, smoothstep(${Math.log2(TURNS[1]).toFixed(3)}, ${Math.log2(2200).toFixed(3)}, log2(metres))));
  float across = 1.0 - vDown * vDown; air *= mix(1.0, smoothstep(0.95, 1.0, across), smoothstep(${Math.log2(TURNS[1]).toFixed(3)}, ${Math.log2(2200).toFixed(3)}, log2(metres))); vec3 far_ = mix(uRound, uThere, across * across) * (0.04 + 0.96 * smoothstep(-0.15, 0.2, vSun.z)); if (uNight.w > 0.0) otherLight(c, far_, a_, 1.0, vec2(0), 1.0, 0.0, vDown, normalize(uFrom * 1000.0 + vR), vSun, vec3(0)); oC = vec4(mix(c, far_, air), 1);
  /*LAST*/
}`;
