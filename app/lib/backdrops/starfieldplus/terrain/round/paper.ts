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
/** The three lights: over `lit` of what level ground gets, under `dark`; how much lighter and darker as the eye counts it, and how far shade goes over to its own ink. */
export const LIGHTS = { lit: 1.17, dark: 0.68, up: 1.5, down: 1.65, over: 0.14, shade: [30, 36, 84] } as const;
const lin = (v: number): number => { const x = Math.min(255, Math.max(0, v)) / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; };
const un = (v: number): number => 255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.min(1, v) ** (1 / 2.4) - 0.055);
/** The whole table under a sun of `heat`: shade, plain, sunlit, twenty inks each, 0 to 1. */
export function paperInks(heat: number): number[] {
  const now = litBy(heat), ours = litBy(0.4), out = new Array<number>(PAPER.length * 9).fill(0);
  PAPER.forEach((name, k) => {
    if (name === '') return;
    const { ink, like } = INKS[name], plain = [0, 1, 2].map((c) => un((lin(ink[c]) * lin(now[like][c])) / Math.max(1e-4, lin(ours[like][c])))) as [number, number, number], y = lightOf(plain) + 0.05;
    // (Snow and sand are held under white: the lighter ink stops where a colour would run out.)
    let lit: ArrayLike<number> = plain; for (let up: number = LIGHTS.up; up > 1; up -= 0.02) { lit = inkAt(plain, y * up - 0.05); if (Math.max(lit[0], lit[1], lit[2]) <= 248) break; }
    const dark = inkAt(plain, Math.max(0.002, y / LIGHTS.down - 0.05));
    const water = k >= NUMBER.FRESH; // (Water is one calm sheet: it has no slope, so no lights.)
    for (let c = 0; c < 3; c += 1) { out[k * 3 + c] = (water ? plain[c] : dark[c] + (LIGHTS.shade[c] - dark[c]) * LIGHTS.over) / 255; out[(PAPER.length + k) * 3 + c] = plain[c] / 255; out[(2 * PAPER.length + k) * 3 + c] = (water ? plain[c] : lit[c]) / 255; }
  });
  return out;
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
/** A detached piece of ground of so many samples or fewer goes into what lies round it; water and what it cuts off never do. */
export const CRUMB = 4;
/** A square's inks, a number a sample: `shares` fifteen to a sample, `h` its heights (metres). Sheets of the sea by depth. */
export function paperOf(shares: ArrayLike<number>, h: ArrayLike<number>): Uint8Array {
  const N = SIDE * SIDE, out = new Uint8Array(N), F = NUMBER.FRESH; for (let k = 0; k < N; k += 1) { const one = leadOf(shares, k * OF_SHARE.length); out[k] = one === NUMBER.SEA ? (h[k] > -DEPTHS[0] ? NUMBER.SHALLOWS : h[k] > -DEPTHS[1] ? NUMBER.SEA : NUMBER.DEEP) : one; }
  const seen = new Uint8Array(N), mine: number[] = [];
  for (let s = 0; s < N; s += 1) {
    if (seen[s] === 1) continue; const v = out[s]; seen[s] = 1; if (v === F) continue; mine.length = 0; mine.push(s); let rim = false; const beside = new Map<number, number>();
    for (let q = 0; q < mine.length; q += 1) { const c = mine[q], x = c % SIDE, y = (c / SIDE) | 0; if (x === 0 || y === 0 || x === SIDE - 1 || y === SIDE - 1) rim = true; for (const [on, o] of [[x > 0, c - 1], [x < SIDE - 1, c + 1], [y > 0, c - SIDE], [y < SIDE - 1, c + SIDE]] as const) { if (!on) continue; if (out[o] === v) { if (seen[o] === 0) { seen[o] = 1; mine.push(o); } } else beside.set(out[o], (beside.get(out[o]) ?? 0) + 1); } }
    if (rim || mine.length > CRUMB) continue; let to = -1, most = 0; for (const [k, m] of beside) if (k >= F === v >= F && k !== F && m > most) { most = m; to = k; } // (Land goes into land, sea into sea: a coast stays where it is.)
    if (to >= 0) for (const c of mine) out[c] = to;
  }
  return out;
}

/** A cell covers so many metres where a node goes over to the line's own drawing, and the finest level that has a sheet. */
export const PAPER_FROM = 700, PAPER_LEVELS = 3;
/** How many times steeper than it is drawn the land is counted for its light, by how many metres a cell covers. */
const STEEP = [[600, 2.5], [20000, 6]] as const;

/** THE SHEET, a square's second skin (levels 0 to 3): which ink, its slope read broad (seven samples), and how far the coast is (samples; over a half: in the sea). `SLOPE`: its slopes go up to 0.3. */
const SLOPE = `
vec2 packedBroad(vec2 g) { vec2 s = sqrt(min(abs(g), 0.3) / 0.3); return (sign(g) * s * 127.0 + 128.0) / 255.0; }
vec2 broadOf(vec2 p) { vec2 x = (p * 255.0 - 128.0) / 127.0; return x * abs(x) * 0.3; }
`;
export const sheetF = (head: string): string => `${head}${SLOPE}
uniform sampler2DArray uH; uniform sampler2D uKind; uniform float uLayer, uStep; uniform vec3 uAt; out vec4 oC;
float at(ivec2 s) { return texelFetch(uH, ivec3(clamp(s + ${EDGE}, 0, ${SIDE - 1}), int(uLayer)), 0).r; }
int inkOf(ivec2 s) { return int(texelFetch(uKind, clamp(s + ${EDGE}, 0, ${SIDE - 1}), 0).a * 255.0 + 0.5); }
void main() {
  ivec2 s = ivec2(gl_FragCoord.xy) - 1; int ink = inkOf(s); bool sea = ink > ${NUMBER.FRESH};
  /* (The mean height of three samples on, over seven across, against three samples back; under the sea the land goes on level.) */
  float l = 0.0, r = 0.0, d = 0.0, u = 0.0, coast = 1e9;
  for (int b = -3; b <= 3; b += 1) for (int a = -3; a <= 3; a += 1) { float z = max(0.0, at(s + ivec2(a, b))); if (a <= 0) l += z; if (a >= 0) r += z; if (b <= 0) d += z; if (b >= 0) u += z; if ((inkOf(s + ivec2(a, b)) > ${NUMBER.FRESH}) != sea) coast = min(coast, length(vec2(a, b))); }
  float da = (r - l) / 28.0 / 3.0 / uStep, db = (u - d) / 28.0 / 3.0 / uStep;
  vec2 ab = uAt.xy + vec2(s) * uAt.z; float m = 1.0 + dot(ab, ab), la = sqrt(1.0 + ab.y * ab.y) / m, lean = -ab.x * ab.y / (m * m) / la, lb = sqrt(max(1e-6, (1.0 + ab.x * ab.x) / (m * m) - lean * lean));
  vec2 g; g.x = da / la; g.y = (db - g.x * lean) / lb;
  oC = vec4(float(ink) / 255.0, packedBroad(g), clamp(0.5 + (sea ? 1.0 : -1.0) * (min(coast, 4.0) - 0.5) * 0.125, 0.0, 1.0));
}`;

/** One over what comes through a world's air straight down, from its `airForCard` numbers. */
export const through = (air: { uAirClean: readonly number[]; uAirLow: readonly number[]; uAirBend: readonly number[] }): [number, number, number] => [0, 1, 2].map((c) => (air.uAirBend[1] < 0.5 ? 1 : Math.exp(air.uAirClean[c] * air.uAirClean[3] + air.uAirLow[c] * air.uAirLow[3]))) as [number, number, number];
/** THE LOOK. `head`: the card's language, `patches`: words.ts' own patches fixed to the ground, `skin`: texels along a skin. */
export const paperF = (head: string, patches: string, skin: number): string => `${head}${SLOPE}
in vec3 vUV; in vec3 vWas; in vec3 vR; in vec3 vHow; in vec3 vSun; in vec3 vVeil; in float vDown; uniform sampler2DArray uSheet; uniform vec3 uInks[${PAPER.length * 3}]; uniform float uTall, uCell; uniform vec3 uThrough; /* one over what comes through the air straight down */ uniform vec3 uSunInk, uSkyInk, uThere, uRound; out vec4 oC; uniform highp usampler2D uPlaces; ivec3 vSquare;
${patches}
/* How far the place that is asked is moved: patches from a cell's size up to a sample's, each moving it by less than its own size, so a border bends and never breaks. px: samples to a cell; own: how far its own sheet has come (the parent's samples are four times as wide). */
vec2 torn(vec2 local, float px, float own) {
  float want = log2(max(px, 1e-3) * 1.8), first = ceil(want), come = first - want, wide = mix(4.0, 1.0, own); vec2 sum = vec2(0);
  for (int o = 0; o < 3; o += 1) { int j = clamp(int(first) + o, -9, 7), n = 2 * vSquare.z - j; float size = exp2(float(j)), k = (o == 0 ? come : 1.0) * (1.0 - smoothstep(1.2, 2.6, size / wide)); if (k > 0.0) sum += k * size * (vec2(patches(local, j, n, vec2(0)), patches(local, j, n, vec2(9.0, 5.0))) - 0.5); }
  return sum * 1.0; }
/* Four samples round a place: their inks and their weights; the slope and the coast evenly between them. */
void ask(vec3 at, vec2 move, float much, out vec4 inks, out vec4 w, inout vec3 lie, float wide) {
  vec2 p = clamp(at.xy * ${skin}.0 - 0.5 + move, vec2(0.0), vec2(${skin - 1}.0) - 0.001), f = floor(p), t = p - f; ivec3 i = ivec3(ivec2(f), int(at.z + 0.5));
  vec4 a = texelFetch(uSheet, i, 0), b = texelFetch(uSheet, i + ivec3(1, 0, 0), 0), c = texelFetch(uSheet, i + ivec3(0, 1, 0), 0), d = texelFetch(uSheet, i + ivec3(1, 1, 0), 0);
  w = much * vec4((1.0 - t.x) * (1.0 - t.y), t.x * (1.0 - t.y), (1.0 - t.x) * t.y, t.x * t.y); inks = floor(vec4(a.r, b.r, c.r, d.r) * 255.0 + 0.5);
  lie.xy += w.x * broadOf(a.yz) + w.y * broadOf(b.yz) + w.z * broadOf(c.yz) + w.w * broadOf(d.yz); lie.z += (dot(w, vec4(a.a, b.a, c.a, d.a)) - 0.5 * much) * 8.0 * wide; }
/* Which ink has most weight: its family first, then itself. Only samples on the right side of the coast are asked. */
float leader(vec4 a, vec4 b, vec4 wa, vec4 wb, bool sea) {
  wa *= vec4(equal(greaterThan(a, vec4(${NUMBER.FRESH}.5)), bvec4(sea))) + 1e-4; wb *= vec4(equal(greaterThan(b, vec4(${NUMBER.FRESH}.5)), bvec4(sea))) + 1e-4;
  if (all(equal(a, a.xxxx)) && (wb.x + wb.y + wb.z + wb.w <= 0.0 || all(equal(b, a.xxxx)))) return a.x;
  vec4 fa = floor(a * 0.25), fb = floor(b * 0.25); float most = -1.0, one = a.x;
  for (int k = 0; k < 8; k += 1) { float v = k < 4 ? a[k] : b[k - 4], f = floor(v * 0.25), s = 8.0 * (dot(wa, vec4(equal(fa, vec4(f)))) + dot(wb, vec4(equal(fb, vec4(f))))) + dot(wa, vec4(equal(a, vec4(v)))) + dot(wb, vec4(equal(b, vec4(v)))); if (s > most) { most = s; one = v; } }
  return one; }
void main() {
  vSquare = ivec3(texelFetch(uPlaces, ivec2(int(vUV.z + 0.5), 0), 0).xyz);
  /* How many samples a cell covers, by how far off and how flat it is seen: no card's own differences here, for they jump from face to face, and two faces that meet in a cell would name two inks. */
  float metres = length(vR) * uCell, flat_ = 1.0 / clamp(abs(vDown), 0.12, 1.0), px = metres / (${(2 * RADIUS / CORE).toFixed(1)} * exp2(-2.0 * float(vSquare.z))) * sqrt(0.5 + 0.5 * flat_ * flat_); vec2 move = torn(vUV.xy * ${skin}.0 - 1.5, px, vHow.x);
  vec4 a = vec4(0), b = vec4(0), wa = vec4(0), wb = vec4(0); vec3 lie = vec3(0); if (vHow.x > 0.0) ask(vUV, move, vHow.x, a, wa, lie, 1.0); if (vHow.x < 1.0) { ask(vWas, move * 0.25, 1.0 - vHow.x, b, wb, lie, 4.0); if (vHow.x <= 0.0) { a = b; wa = wb; wb = vec4(0); } }
  bool sea = lie.z > 0.0; float ink = leader(a, b, wa, wb, sea);
  if (sea && lie.z < min(2.7 * px, 2.8 * mix(4.0, 1.0, vHow.x))) ink = ${NUMBER.SHALLOWS}.0;
  /* THREE LIGHTS, told as if the sun stood no higher than 40 degrees; the land counted steeper than it is drawn. */
  int light = 1; if (vSun.z > 0.01 && !sea) { float T = uTall * mix(${STEEP[0][1].toFixed(1)}, ${STEEP[1][1].toFixed(1)}, clamp(log2(metres / ${STEEP[0][0]}.0) / ${Math.log2(STEEP[1][0] / STEEP[0][0]).toFixed(4)}, 0.0, 1.0)), m = min(vSun.z, 0.64), level = sqrt(1.0 - m * m); vec2 g = lie.xy * T; float l = (m - dot(g, normalize(vSun.xy + 1e-5)) * level) / sqrt(1.0 + dot(g, g)) / m; light = l > ${LIGHTS.lit} ? 2 : l < ${LIGHTS.dark} ? 0 : 1; }
  vec3 a_ = uInks[light * ${PAPER.length} + int(ink)];
  /* The round shading toward night and the thin air, as the line has them; an ink is itself wherever the sun stands as high as at noon (34 degrees) or higher. */
  vec3 c = a_ * (uSkyInk * (0.05 + 0.95 * smoothstep(-0.2, 0.1, vSun.z)) + min(0.6822, max(0.0, vSun.z) * 1.22) * smoothstep(-0.03, 0.06, vSun.z) * uSunInk);
  /* (A map is looked at through no air: what lies straight under one is taken off everywhere, so the rim keeps its own; it comes back evenly before the line's own drawing takes over.) */
  vec3 air = max(vec3(0), 1.0 - (1.0 - vVeil) * mix(vec3(1), uThrough, smoothstep(${Math.log2(PAPER_FROM).toFixed(3)}, ${Math.log2(2200).toFixed(3)}, log2(metres))));
  float across = 1.0 - vDown * vDown; air *= mix(1.0, smoothstep(0.75, 1.0, across), smoothstep(${Math.log2(PAPER_FROM).toFixed(3)}, ${Math.log2(2200).toFixed(3)}, log2(metres))); oC = vec4(mix(c, mix(uRound, uThere, across * across) * (0.04 + 0.96 * smoothstep(-0.15, 0.2, vSun.z)), air), 1);
  /*LAST*/
}`;
