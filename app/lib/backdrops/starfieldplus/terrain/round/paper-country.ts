/**
 * THE COUNTRY (docs/lanes/country/BRIEF.md): the paper map's hand carried down to where a cell covers some 1.2 to 700 m (from 300 m up all of the picture). A few great calm pieces of land, one deep blue shade across all of them, small dark woods by which one sees how large it
 * is. The ground, its kinds, its heights and its shadows are the line's own; only how they are inked and lit is told here. `paper.ts` keeps the table of inks and the three lights of the map, and calls `countryLook` from one line.
 *
 *  - THE GROUND IS CALM: a square's third sheet says which ink leads there when woods are left out, read broad; detached pieces go (`countryOf`).
 *  - A WOOD LIES ON IT: how much wood there is stays a share, and a look sets it as clumps, as many as the share says, fixed to the ground.
 *  - SHADE IS AN INK, the same for a side turned away and for a shadow thrown. Shadows are thrown by the true land and the true sun, worked out once a square (`landF`).
 */
import { COUNTRY_ON } from './country-switch';
import { CROWN_SUN } from './crown-sun';
import { CROWNS_ON } from './crown-switch';
import { GREAT } from './great-switch';
import { LIT_ROCK } from '../grown/rock-switch';
import { litBy } from '../ground-inks';
import { bedOr, rockWords, rubbleOr } from './rock-words';
import { CORE, EDGE, RADIUS, SIDE } from './squares';

/** A cell covers so many metres where the country is the map's (from), where it is wholly itself (whole), and where the line's own drawing takes over, whole nodes at a time (to). (`country-switch.ts`: with the country off the line takes over where the map ends.) */
export const COUNTRY = { from: 700, whole: 380, to: COUNTRY_ON ? 1.2 : 700, levels: COUNTRY_ON ? 8 : 3, wooded: 100, /** From how many metres a cell down the trees' own shadows fall on it; and how far out their crowns are still told, as a lot of darker cells. */ trees: 5, crowns: 12 } as const;
/** The two woods, a step lighter than the map's, or shade and wood were one dark, and darker than a meadow, as a wood is close by. Their sunlit side is an eighth lighter and no more (`WOODLIT`), so a wood stays under a meadow and its hills keep their relief: all of it comes in evenly from `COUNTRY.from` metres a cell down to `wooded`. */
const WOODS = { needle: [40, 82, 68], broad: [62, 102, 62], /** And its meadow, quieter than the map's, which was made to be seen from space: the very ink the line's own drawing has close by (one-ink.ts), so there is one meadow on both sides of the border. */ grass: [107, 142, 60] } as const;
/** How many times steeper than it truly is the land is counted for its three lights, by how many metres a cell covers: small as it is seen from high up, no fold of rolling land would be told; close by a meadow stays one meadow. Even by the logarithm. */
export const COUNTED = [[700, 6], [150, 4], [50, 3], [20, 1]] as const;
/** OVER THE CROWNS: the ground under single trees, against the meadow's ink. */
export const FLOOR = 0.9;
/**
 * ...but where a wood is said to stand its floor is three quarters the wood's own ink (`share`: how much of a place is wood; none of it under the first number, that much from the second on; with all of it a wood went a seventh darker from 300 to 100 m, with none it was a lawn). METRE's trees cover an eighth of a dense wood (`metre/lists.ts` CLOSED): on a meadow's ink they stood apart on a lawn, and a wood got lighter as one
 * came nearer. So the calm dark shape stays, and the trees stand in it.
 */
export const DENSE = (share: string): string => `(0.75 * smoothstep(0.1, 0.5, ${share}))`;
/** The meadow keeps the map's ink down to so many metres a cell, and is wholly the quiet one at so many. */
const MEADOW = [150, 25] as const;
const WOODLIT = [1.17, 1.13, 1.02];
/** Shade: so much of its ink and so much of the ground's own. Sunlit: so much of the ground's ink and so much of the sun's, never over `most`; snow is held by `snow`. Water in shade. Under and over what level ground gets. */
export const SHADE = { much: 0.52, ink: [44, 60, 122], own: 0.27 } as const;
export const SUNLIT = { own: 0.96, much: 0.2, ink: [255, 214, 160], most: [240, 214, 166], snow: [236, 240, 248] } as const;
const WET = [0.66, 0.68, 0.8], DARK = 0.66, LIT = 1.18;
/** Land that truly leans by less than this has the plain light: under a low sun two degrees would make a meadow sunlit or dark, and it falls into streaks. (Thrown shadows fall on it all the same.) */
export const LEANS = 0.1; // (The slope so counted: `COUNTED`.)
/** By day plain ground is a little lighter when the sun stands high (10 degrees, 33). */
export const NOON = [0.97, 1.06] as const;
/** FORM on the way down: from how many metres a cell on, and where wholly; how far it may go. Shade opens a little over the same way: so much of its ink, so much of the ground's. */
export const FORM = { from: 17, whole: 3, least: 0.66, most: 1.41, /** ...and on what grows: grass lies over the ground and hides it. */ grass: [0.85, 1.15], /** No light does more than its due: a green is never brighter than this. */ green: 175, much: 0.4, own: 0.44 } as const;
/** The steepest slope a sheet's broad slope can tell, by its level: the country's land has walls. */
export const steepest = (l: number): string => (l > 3 ? '1.5' : '0.3');
/** The roots of the rivers' lands are kept so many doublings larger on the country's squares, or the map's byte (from 2^13 m on) had no room for a brook. */
export const brooks = (l: number): number => Math.max(0, 2 * (l - 3));
/** Air: at the most so much of it, a way of so many km, how it bends, its ink. */
export const AIR = { most: 0.82, way: 78, bend: 1.35, ink: [168, 192, 226] } as const;
/** That way for an eye so many metres up: the higher one stands, the thinner the air one looks through. */
export const airWay = (up: number): number => { const h = Math.max(0.01, up / 1000); return (AIR.way * 0.73) / ((8 / h) * (1 - Math.exp(-h / 8))); };
/** How far tone and air are the country's for an eye so high (1), and how far the map's (0): from 20 to 110 km. */
export const airsAt = (up: number): number => { if (!COUNTRY_ON) return 0; const x = Math.min(1, Math.max(0, Math.log(Math.max(1, up) / 20000) / Math.log(5.5))); return 1 - x * x * (3 - 2 * x); };
/** SQUARES THAT MAY HAVE A SHEET AT ONCE, their ways to water and the country's own with it (68 KB each of the three). Of 400 pieces held at most 173 show one in any picture of a fall (Temp/country/count.cjs); what is over that is for the ring about them. With the country off the line's own 200, and none of the country's. */
export const SHEETS = COUNTRY_ON ? 256 : 200;
/** ONE LAW OF DAY for the map and the country: full inks until the sun is some six degrees up, and dim only under that. From 160 km up it goes over to the ball's own light, which has to be round (none of it from 1,800 km). */
export const daysAt = (up: number): number => { if (!COUNTRY_ON) return 0; const x = Math.min(1, Math.max(0, Math.log(Math.max(1, up) / 160000) / Math.log(11.25))); return 1 - x * x * (3 - 2 * x); };
/** A river is drawn where the root of its land is so many cells. */
const RIVER = 70, /** ...and near by only where it is truly a cell wide. */ BROOK = 470;
/** The finest clump of a wood is so many cells wide. */
const CLUMP = 3.4;
/** ...and seen from high up, where a cell covers some 45 m and more: fewer and larger, for a speck there is only a speck. */
const GROVE = 10;
/** Up to this share of the ground wood is little: told by clumps that add up to it. */
export const LITTLE = 0.2;
/** Beside a river wood stands whole where it has so much of a sample. */
const HEM = 0.2;
/** THE LEE SIDE OF A FOLD, a fourth light, for what is seen small: from so many metres a cell on it is there, whole from so many. Under `less` of what level ground gets (never where shade already lies), a slope is `ink` times itself. So a valley has a light side and a dark one long before it throws a shadow. */
const LEE = { from: 14, whole: 40, less: 0.87, ink: [0.76, 0.83, 0.88], /** Its light side goes so far back to the plain ink there, */ soft: 0.4, /** and a wood is so much darker, or it is lost among them. */ wood: [0.8, 0.88, 0.92] } as const;

const lin = (v: number): number => { const x = v / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; };
const un = (v: number): number => (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.min(1, v) ** (1 / 2.4) - 0.055);
/** The two woods and the meadow under a sun of `heat` (needle, broad, grass), 0 to 1: they turn with it as the map's do. */
export function countryWoods(heat: number): number[] {
  const now = litBy(heat), ours = litBy(0.4);
  return (['needle', 'broad', 'grass'] as const).flatMap((k) => [0, 1, 2].map((c) => un((lin(WOODS[k][c]) * lin(now[k][c])) / Math.max(1e-4, lin(ours[k][c])))));
}

/** The record's shares, by where they stand (`grown/shares.ts` KINDS), and the map's numbers for them: paper.ts OF_SHARE, handed in so there is one table. */
const BROAD = 8, NEEDLE = 9, FRESH = 13, SEA = 14, MANY = 15;
/** A detached piece of calm ground of so many samples or fewer goes into what lies round it. */
const PIECE = 22;
/** Read broad: a sample with its two neighbours each way. */
const WIDE = [1, 2, 2.4, 2, 1] as const;
/**
 * A square's calm ground, four numbers a sample: how much wood stands there (0 to 255), whether that is needle wood, which ink the ground under it has, nothing. `lead(shares, from)`: the map's own way to name an ink (paper.ts `leadOf`).
 */
export function countryOf(l: number, shares: ArrayLike<number>, paper: ArrayLike<number>, courses: ArrayLike<number>, lead: (shares: ArrayLike<number>, o: number) => number, fresh: number, hard: ArrayLike<number> | null = null): Uint8Array {
  const N = SIDE * SIDE, out = new Uint8Array(N * 4), across = new Float32Array(N * MANY), one = new Float32Array(MANY), ground = new Uint8Array(N), beside = l < 4 ? 2 : l < 5 ? 1 : 0;
  for (let y = 0; y < SIDE; y += 1) for (let x = 0; x < SIDE; x += 1) for (let d = -2; d <= 2; d += 1) { const from = (y * SIDE + Math.min(SIDE - 1, Math.max(0, x + d))) * MANY, to = (y * SIDE + x) * MANY, w = WIDE[d + 2]; for (let q = 0; q < FRESH; q += 1) across[to + q] += w * shares[from + q]; }
  for (let y = 0; y < SIDE; y += 1) for (let x = 0; x < SIDE; x += 1) {
    const k = y * SIDE + x;
    one.fill(0); for (let d = -2; d <= 2; d += 1) { const from = (Math.min(SIDE - 1, Math.max(0, y + d)) * SIDE + x) * MANY, w = WIDE[d + 2]; for (let q = 0; q < FRESH; q += 1) one[q] += w * across[from + q]; }
    // THE WOOD IS WHAT THE RECORD SAYS, a sample at a time where trees will stand (from level 5 on); farther off, where a sample dealt to wood or meadow would be a streak, with the samples right beside it: their sum stays the same.
    let land = 0, wood = 0; for (let b = -beside; b <= beside; b += 1) for (let a = -beside; a <= beside; a += 1) { const from = (Math.min(SIDE - 1, Math.max(0, y + b)) * SIDE + Math.min(SIDE - 1, Math.max(0, x + a))) * MANY, w = (beside + 1 - Math.abs(a)) * (beside + 1 - Math.abs(b)); for (let q = 0; q < FRESH; q += 1) land += w * shares[from + q]; wood += w * (shares[from + BROAD] + shares[from + NEEDLE]); }
    out[k * 4] = land > 0 ? Math.round((255 * wood) / land) : 0;
    out[k * 4 + 1] = one[NEEDLE] > one[BROAD] ? 255 : 0; one[BROAD] = one[NEEDLE] = one[FRESH] = one[SEA] = 0; let rest = 0; for (let q = 0; q < FRESH; q += 1) rest += one[q]; if (rest === 0) one[5] = 1; // (Nothing but wood: its floor is meadow.)
    ground[k] = paper[k] >= fresh ? paper[k] : LIT_ROCK ? bedOr(rubbleOr(lead(one, 0), one), hard, k) : lead(one, 0);
  }
  // A RIVER AND ITS HEM GO TOGETHER: where a river is drawn and the record has wood beside it, the wood stands there whole, a sample and a half to each side; read broad it would be lost, for it is narrow.
  const step = (2 * RADIUS) / CORE / 4 ** l, least = 0.45 * RIVER * step, woody = (k: number): boolean => { let land = 0; for (let q = 0; q < FRESH; q += 1) land += shares[k * MANY + q]; return land > 0 && shares[k * MANY + BROAD] + shares[k * MANY + NEEDLE] > HEM * land; };
  for (let c = 0; c < courses.length; c += 5) {
    if (Math.sqrt(courses[c + 4]) < least) continue; const x0 = courses[c] + EDGE, y0 = courses[c + 1] + EDGE, dx = courses[c + 2] + EDGE - x0, dy = courses[c + 3] + EDGE - y0, m = Math.max(1e-6, dx * dx + dy * dy);
    for (let y = Math.max(1, Math.ceil(Math.min(y0, y0 + dy) - 1.5)); y <= Math.min(SIDE - 2, Math.max(y0, y0 + dy) + 1.5); y += 1) for (let x = Math.max(1, Math.ceil(Math.min(x0, x0 + dx) - 1.5)); x <= Math.min(SIDE - 2, Math.max(x0, x0 + dx) + 1.5); x += 1) {
      const t = Math.min(1, Math.max(0, ((x - x0) * dx + (y - y0) * dy) / m)); if (Math.hypot(x - x0 - t * dx, y - y0 - t * dy) > 1.5) continue; const k = y * SIDE + x; if (woody(k) || (woody(k - 1) && woody(k + 1)) || (woody(k - SIDE) && woody(k + SIDE))) out[k * 4] = 255;
    }
  }
  const seen = new Uint8Array(N), mine: number[] = [];
  for (let s = 0; s < N; s += 1) {
    if (seen[s] === 1) continue; const v = ground[s]; seen[s] = 1; if (v >= fresh) continue; mine.length = 0; mine.push(s); let rim = false; const beside = new Map<number, number>();
    for (let q = 0; q < mine.length; q += 1) { const c = mine[q], x = c % SIDE, y = (c / SIDE) | 0; if (x === 0 || y === 0 || x === SIDE - 1 || y === SIDE - 1) rim = true; for (const [on, o] of [[x > 0, c - 1], [x < SIDE - 1, c + 1], [y > 0, c - SIDE], [y < SIDE - 1, c + SIDE]] as const) { if (!on) continue; if (ground[o] === v) { if (seen[o] === 0) { seen[o] = 1; mine.push(o); } } else if (ground[o] < fresh) beside.set(ground[o], (beside.get(ground[o]) ?? 0) + 1); } }
    if (rim || mine.length > PIECE) continue; let to = -1, most = 0; for (const [k, m] of beside) if (m > most) { most = m; to = k; } if (to >= 0) for (const c of mine) ground[c] = to;
  }
  for (let k = 0; k < N; k += 1) out[k * 4 + 2] = ground[k];
  return out;
}

/** Squares above its own a shadow is looked for in; the first so many samples in its own, then a quarter of that and on to it in each one above. */
export const THROWERS = 4;
const OWN = 32;
/**
 * THE THIRD SHEET of a square: how much wood, how much sun the hills leave it (a half: the shadow's very edge, so one smooth reading finds a hard edge between samples), needle wood, the ground's ink.
 * The way to the sun is gone a sample at a time, first in the square itself, then in those above it: every level asks the same far hills, so a shadow lies on the same ground from every height. `uRise`: tangent by tangent, the true sun.
 */
export const landF = (head: string): string => `${head}
uniform sampler2DArray uH; uniform sampler2D uGround; uniform int uMany; uniform float uLayer[${THROWERS + 1}]; uniform vec3 uPlace[${THROWERS + 1}]; uniform float uStep; uniform vec3 uAt, uSun, uOut, uRight, uUp; out vec4 oC;
float high(int n, vec2 s) { return textureLod(uH, vec3((s + ${EDGE}.5) / ${SIDE}.0, uLayer[n]), 0.0).r; }
void main() {
  ivec2 s = ivec2(gl_FragCoord.xy) - 1; vec4 k = texelFetch(uGround, s + ${EDGE}, 0); float z = max(0.0, texelFetch(uH, ivec3(s + ${EDGE}, int(uLayer[0])), 0).r); vec2 ab = uAt.xy + vec2(s) * uAt.z;
  float m = 1.0 + dot(ab, ab), la = sqrt(1.0 + ab.y * ab.y) / m, lean = -ab.x * ab.y / (m * m) / la, lb = sqrt(max(1e-6, (1.0 + ab.x * ab.x) / (m * m) - lean * lean));
  vec3 up = normalize(uOut + ab.x * uRight + ab.y * uUp), ea = normalize(uRight - up * dot(uRight, up)), eb = cross(up, ea); if (dot(eb, uUp) < 0.0) eb = -eb;
  float sup = dot(uSun, up), sun = 1.0; vec2 to = vec2(dot(uSun, ea), dot(uSun, eb)); float flatly = length(to);
  if (sup <= 0.0) sun = 0.0; else if (flatly > 1e-3) {
    to /= flatly; vec2 dir; dir.y = to.y / lb; dir.x = (to.x - dir.y * lean) / la; float rise = sup / flatly * uStep, q = 1.0, wide = 1.0; int n = 0;
    for (int t = 0; t < 220; t += 1) {
      vec2 p = uPlace[n].xy + (vec2(s) + dir * q) * uPlace[n].z; bool out_ = min(p.x, p.y) < -3.5 || max(p.x, p.y) > 131.0;
      if (out_ || q * uPlace[n].z >= ${OWN}.0) { if (n + 1 >= uMany) { if (out_) break; } else { n += 1; wide = 1.0 / uPlace[n].z; continue; } }
      float over = z + q * rise + q * q * uStep * uStep / 12742000.0 - max(0.0, high(n, p)); if (z + q * rise > 9500.0) break;
      sun = min(sun, 0.5 + over / (0.03 * q * uStep + 0.25 * rise)); if (sun <= 0.0) { sun = 0.0; break; }
      q += wide; } }
  oC = vec4(k.r, clamp(sun, 0.0, 1.0), k.g, k.b);
}`;

/** ...and its sun read over a sample to each side: where a slope lies at the sun's very angle the way to it says yes and no by turns, and shade would fall into dots. */
export const calmedF = (head: string, skin: number): string => `${head}
uniform sampler2D uLaid; out vec4 oC;
void main() { ivec2 p = ivec2(gl_FragCoord.xy); vec4 c = texelFetch(uLaid, p, 0); float sum = 0.0; for (int b = -1; b <= 1; b += 1) for (int a = -1; a <= 1; a += 1) sum += texelFetch(uLaid, clamp(p + ivec2(a, b), 0, ${skin - 1}), 0).g * float((2 - abs(a)) * (2 - abs(b))); oC = vec4(c.r, sum / 16.0, c.ba); }`;

const v3 = (c: readonly number[], by = 255): string => `vec3(${c.map((v) => (v / by).toFixed(4)).join(', ')})`;
/** ONE WOOD on both sides of the border: over the last stretch before it, and begun sooner than the shade, the line's dark wood (made to lie under trees) goes to the country's; where single trees are told the floor under them takes over from it evenly. */
export const WOOD_OVER = `woodBy = uAirs <= 0.0 ? vec3(1) : mix(vec3(1), uWoodBy, smoothstep(0.25, ${COUNTRY.to.toFixed(2)}, length(vR) * uCell) * uAirs);`;
/** THE HANDOVER, told in the line's own drawing: in its last stretch before the country (from half as near on) what lies in shade takes the country's shade, so a wall is one blue on both sides of the border. `a`: its ink and how much sun it gets, `c`: what it had come to. */
export const SHADE_OVER = `if (uAirs > 0.0) { float over = smoothstep(${(COUNTRY.to * 0.45).toFixed(2)}, ${COUNTRY.to.toFixed(2)}, length(vR) * uCell) * (1.0 - smoothstep(0.3, 0.7, a.a)) * smoothstep(-0.02, 0.1, vSun.z) * uAirs * (1.0 - wetNow); if (over > 0.0) c = mix(c, ${FORM.much.toFixed(2)} * ${v3(SHADE.ink)} + ${FORM.own.toFixed(2)} * a.rgb, over); }`;
const countedWords = (): string => COUNTED.slice(1).reduce((s, [m, v], k) => `mix(${v.toFixed(1)}, ${s}, clamp((lg - ${Math.log2(m).toFixed(4)}) / ${Math.log2(COUNTED[k][0] / m).toFixed(4)}, 0.0, 1.0))`, COUNTED[0][1].toFixed(1));
/** What the map's look (paper.ts) is told besides: `countryLook`, asked where a cell covers less than `COUNTRY.from`. `numbers`: the map's own (paper.ts NUMBER), `many`: how many inks a light has. It reads the map's words `patches`, `leader` and its uniforms. */
export const countryWords = (numbers: Record<'NEEDLE' | 'BROAD' | 'SNOW' | 'ICE' | 'FRESH' | 'ROCK' | 'GRASS', number>, many: number, skin: number, reach: number, root: readonly [number, number], wide: string): string => `
uniform sampler2DArray uLand; uniform vec3 uWoods[3]; uniform float uAirWay, uAirs, uDays; uniform sampler2DArray uFine, uW; /* the line's skins with their slopes; its rivers */${LIT_ROCK ? `\n${rockWords} /* (LIT ROCK) */` : ''}
float lightOf(vec2 g, float part) { const vec3 W = vec3(0.2126, 0.7152, 0.0722); float up = 1.0 / sqrt(1.0 + dot(g, g)); return (0.55 + 0.45 * up) * dot(uSkyInk, W) + part * min(1.25, max(0.0, (vSun.z - dot(g, vSun.xy)) * up) * 1.22) * dot(uSunInk, W); }
/* TONE AND AIR go by the eye's height, never by the cell, or near and far ground would stand in two lights: from high up they are the map's, from 20 km down the country's (uAirs). By day an ink is itself, however low the sun stands: the shade says how low. */
vec3 dayOf(float high) { return mix(uSkyInk * (0.05 + 0.95 * smoothstep(-0.2, 0.1, high)) + min(0.6822, max(0.0, high) * 1.22) * smoothstep(-0.03, 0.06, high) * uSunInk, mix(vec3(0.05, 0.06, 0.09), vec3(1), smoothstep(-0.12, 0.1, high)) * mix(${NOON[0].toFixed(2)}, ${NOON[1].toFixed(2)}, smoothstep(0.17, 0.55, high)), uDays); }
vec3 airOver(vec3 c, vec3 to, vec3 veil) { float across = 1.0 - vDown * vDown; return mix(mix(c, mix(uRound, uThere, across * across) * (0.04 + 0.96 * smoothstep(-0.15, 0.2, vSun.z)), veil), mix(c, ${v3(AIR.ink)} * (0.06 + 0.94 * smoothstep(-0.12, 0.1, vSun.z)), ${AIR.most} * (1.0 - exp(-pow(length(to) * 0.001 / uAirWay, ${AIR.bend})))), uAirs); }
/* One size of patch, as paper's own patches: how far from the middle, and how much it may stray there (between its corners a patch strays less). */
vec2 strayAt(vec2 local, int j, int n, vec2 aside) { float size = exp2(float(j)); ivec2 base = j >= 0 ? (vSquare.xy * ${CORE}) >> j : (vSquare.xy * ${CORE}) << -j; vec2 p = (local + (j > 7 ? vec2((vSquare.xy * ${CORE}) & ((1 << j) - 1)) : vec2(0))) / size + aside, f = floor(p), t = p - f; t = t * t * (3.0 - 2.0 * t); vec2 v = t * t + (1.0 - t) * (1.0 - t); return vec2(textureLod(uChances, (vec2((ivec2(f) + base + ivec2(n * 37, n * 101)) & 255) + t + 0.5) / 256.0, 0.0).r - 0.5, v.x * v.y / 12.0); }
/* WHERE A WOOD STANDS: a number from 0 to 1, as often one as any other, fixed to the ground. Little wood (calm 0) is small clumps, some ${CLUMP} to five cells wide; the more of it there is (calm 1), the larger its pieces, up to some sixteen times. px: samples to a cell; aside: in patches, never in samples, or it would lie elsewhere at every level. */
float clumpAt(vec2 local, float px, vec2 aside, float calm, float wide) { float want = log2(max(px, 1e-3) * mix(${CLUMP}, ${GROVE}.0, wide)), first = ceil(want), come = first - want, sum = 0.0, all = 0.0; for (int o = 0; o < 5; o += 1) { int j = int(first) + o; if (j > 12) break; float k = o == 0 ? come * mix(1.0, 0.25, calm) + 0.45 * wide * (1.0 - come) : o == 1 ? mix(1.0 - 0.75 * come, 0.25 + 0.2 * (1.0 - come), calm) : o == 2 ? mix(0.25 * (1.0 - come), 0.7, calm) : o == 3 ? calm : 0.9 * calm * (1.0 - come); if (k <= 0.0) continue; vec2 a = strayAt(local, j, 2 * vSquare.z - j + 57, aside); sum += k * a.x; all += k * k * a.y; }
  if (wide > 0.0) for (int o = 1; o < 3; o += 1) { int j = int(first) - o; float k = wide * (o == 1 ? 0.45 : 0.45 * come); vec2 a = strayAt(local, j, 2 * vSquare.z - j + 57, aside); sum += k * a.x; all += k * k * a.y; } /* (a grove's edge is torn, never a round spot; each size comes and goes evenly, or all edges would jump at every doubling of height) */
  float t = sum / sqrt(max(all, 1e-6)), x = abs(t) * 0.70711, e = 1.0 - pow(1.0 + x * (0.278393 + x * (0.230389 + x * (0.000972 + x * 0.078108))), -4.0); return 0.5 + 0.5 * sign(t) * e; }
${CROWNS_ON ? CROWN_SUN : ''}/* Is this the water of a river truly wider than a line? at: a place on the line's skins; and what a sample of them covers. (Asked of a square and of its parent, or a great river would go thin whenever a finer square comes in.) */
bool broadWater(vec3 at, float wide, float ${CROWNS_ON ? 'least' : 'metres'}) { vec4 w = textureLod(uW, at, 0.0); return w.x > 0.5 && w.y * 4.0 * wide > ${CROWNS_ON ? 'least' : '1.6 * metres'}; }
/* The calm ground's four samples round a place. */
void under(vec3 at, vec2 move, out vec4 inks, out vec4 w) { vec2 p = clamp(at.xy * ${skin}.0 - 0.5 + move, vec2(0.0), vec2(${skin - 1}.0) - 0.001), f = floor(p), t = p - f; ivec3 i = ivec3(ivec2(f), int(at.z + 0.5)); inks = floor(255.0 * vec4(texelFetch(uLand, i, 0).a, texelFetch(uLand, i + ivec3(1, 0, 0), 0).a, texelFetch(uLand, i + ivec3(0, 1, 0), 0).a, texelFetch(uLand, i + ivec3(1, 1, 0), 0).a) + 0.5); w = vec4((1.0 - t.x) * (1.0 - t.y), t.x * (1.0 - t.y), (1.0 - t.x) * t.y, t.x * t.y); }
/* ink, sea, lie: what the map says of this cell. s: how far the country is itself; between it and the map a patch is one of the two, never half of both. */
vec3 countryLook(inout float ink, bool sea, vec3 lie, float metres, float px, float stepIs, vec2 move, float mine, float kinds) {
  float lg = log2(metres); vec2 local = vUV.xy * ${skin}.0 - 1.5; float s = 1.0 - smoothstep(${Math.log2(COUNTRY.whole).toFixed(3)}, ${Math.log2(COUNTRY.from).toFixed(3)}, log2(metres)); vec4 told = textureLod(uLand, vUV, 0.0); if (kinds < 1.0) { vec4 was = textureLod(uLand, vWas, 0.0); told = vec4(mix(was.r, told.r, kinds), mix(was.g, told.g, mine), mix(was.b, told.b, kinds), 0); } /* (kinds: how far what lies there is told by its own square. Seen flat a cell covers a long piece of ground, and there the parent says it, or it breaks into thin bars; shade is always its own.) */
  float w = 1.0 - smoothstep(${Math.log2(COUNTRY.wooded).toFixed(3)}, ${Math.log2(COUNTRY.from).toFixed(3)}, log2(metres)), wood = 0.0${CROWNS_ON ? ', lit_ = 0.0, trees = uCrownOn > 0.0 ? comes(metres) * knownAt(vR) : 0.0; /* (OVER THE CROWNS: how far single trees are drawn there) */' : ';'} vec3 a = uInks[${many} + int(ink)]; float at = s < 1.0 || (kinds > 0.0 && kinds < 1.0) ? clumpAt(local, px, vec2(3.37, 7.71), 0.0, 0.0) : 0.5; /* (asked only where something changes over) */
  if (ink < ${numbers.FRESH}.0 && at < s) { vec4 b, wb; if (at < kinds) under(vUV, move, b, wb); else under(vWas, move * 0.25, b, wb); /* (one of the two squares a patch, never both weighed: where a whole field is one kind above and another below, it would all turn over in one picture) */ float share; ink = leader(b, b, wb, vec4(0), false, share); a = uInks[${many} + int(ink)];
    if (told.r > 0.01 && clumpAt(local, px, vec2(41.37, 23.71), 0.0, smoothstep(${Math.log2(12).toFixed(3)}, ${Math.log2(45).toFixed(3)}, lg)) < told.r) { ${CROWNS_ON ? `vec3 floor_ = ink == ${numbers.SNOW}.0 || ink == ${numbers.ICE}.0 ? a : mix(uInks[${many} + ${numbers.GRASS}], uWoods[2], w) * ${FLOOR}; floor_ = mix(floor_, mix(uInks[${many} + (told.b > 0.5 ? ${numbers.NEEDLE} : ${numbers.BROAD})], uWoods[told.b > 0.5 ? 0 : 1], w), ${DENSE('told.r')}); /* (A WOOD'S FLOOR: soil and dark grass, on a steep slope too. Never the kind next after wood: a slope turned from wood into bare rock as one fell.) */ a = mix(mix(uInks[${many} + (told.b > 0.5 ? ${numbers.NEEDLE} : ${numbers.BROAD})], uWoods[told.b > 0.5 ? 0 : 1], w), floor_, trees); ink = told.b > 0.5 ? ${numbers.NEEDLE}.0 : ${numbers.BROAD}.0; wood = w * (1.0 - trees); lit_ = w; } /* (as they come the wood's one ink goes: between them one sees the wood's floor) */` : `ink = told.b > 0.5 ? ${numbers.NEEDLE}.0 : ${numbers.BROAD}.0; a = mix(uInks[${many} + int(ink)], uWoods[told.b > 0.5 ? 0 : 1], w); wood = w; }`} }
  float near = 1.0 - smoothstep(${Math.log2(FORM.whole).toFixed(3)}, ${Math.log2(FORM.from).toFixed(3)}, log2(metres)), layer = float(texelFetch(uPlaces, ivec2(int(vUV.z + 0.5), 1), 0).x);
  /* A river: few and sure; one that is wide is as wide as it is. */
  if (ink == ${numbers.GRASS}.0) a = mix(a, uWoods[2], 1.0 - smoothstep(${Math.log2(MEADOW[1]).toFixed(3)}, ${Math.log2(MEADOW[0]).toFixed(3)}, lg)); if (ink < 2.0) wood = w${CROWNS_ON ? ' * (1.0 - trees)' : ''}; bool wet = ink >= ${numbers.FRESH}.0${CROWNS_ON ? ', under_ = trees * told.r > 0.3; /* (a brook narrower than a crown goes under the trees) */' : ';'}
  if (!sea) { vec4 q = textureLod(uWays, vUV, 0.0); vec2 v = (q.xy - 0.5) * ${2 * reach}.0; float far = q.a * ${reach}.0, r = q.b; bool own = q.a < 0.97; r -= max(0.0, 2.0 * float(vSquare.z - 3)) / ${root[1]}.0; if (mine < 1.0) { vec4 p = textureLod(uWays, vWas, 0.0); if (p.a < 0.97) { p.b -= max(0.0, 2.0 * float(vSquare.z - 4)) / ${root[1]}.0; float t = own ? mine : 0.0; v = mix((p.xy - 0.5) * ${2 * reach * 4}.0, v, t); far = mix(p.a * ${reach * 4}.0, far, t); r = mix(p.b, r, t); own = true; } }
    r = exp2(${root[0]}.0 + ${root[1]}.0 * r) / metres; float all = length(v), least = mix(mix(${wide}, ${RIVER}.0, s), ${BROOK}.0, near); if (ink == ${numbers.ROCK}.0 && dot(lie.xy, lie.xy) > 0.25) least *= 4.0; /* (no brook is painted down a wall) */ if (own && r >= least && ${CROWNS_ON ? '!(under_ && r * metres * 0.0021 < 7.0) && ' : ''}far - all < 0.8 * mix(4.0, 1.0, mine)) { vec2 ahead = normalize(vLie + 1e-3); float seen = clamp(abs(vDown), 0.12, 1.0), u = dot(v, ahead), w = dot(v, vec2(-ahead.y, ahead.x)), off = seen * all * all / max(1e-5, sqrt(w * w * seen * seen + u * u)) * stepIs / metres; if (off < 0.5 * clamp(1.6 + 0.5 * log2(r / least), 1.6, 3.0)) { ink = ink == ${numbers.SNOW}.0 || ink == ${numbers.ICE}.0 ? ${numbers.ICE}.0 : ${numbers.FRESH}.0; a = uInks[${many} + int(ink)]; wet = true; } }
    /* (Water wider than that: the line's own rivers know their banks.) */
${CROWNS_ON ? '    float broad = max(1.6 * metres, under_ ? 7.0 : 0.0);\n' : ''}    if (!wet && vSquare.z > 2 && ((mine > 0.0 && broadWater(vec3(vUV.xy, layer), stepIs, ${CROWNS_ON ? 'broad' : 'metres'})) || (mine < 1.0 && broadWater(vec3(vWas.xy, float(texelFetch(uPlaces, ivec2(int(vWas.z + 0.5), 1), 0).x)), 4.0 * stepIs, ${CROWNS_ON ? 'broad' : 'metres'})))) { ink = ${numbers.FRESH}.0; a = uInks[${many} + int(ink)]; wet = true; } }
  /* THREE LIGHTS: what a slope gets against level ground, the land as tall as it is drawn and the sun as much higher. Then the shadows. */
${LIT_ROCK ? `  if (ink == RUBBLE || ink == HARD || ink == ${numbers.ROCK}.0) { a = rockInk(uInks[${many} + ${numbers.ROCK}], metres, ink); ink = ${numbers.ROCK}.0; } /* (LIT ROCK) */\n` : ''}  float flatly = max(1e-4, length(vSun.xy)), T = standAt(length(vR)), K = ${countedWords()}, g2 = K * K * dot(lie.xy, lie.xy), l = 1.0; if (vSun.z > 0.01) { float z = min(vSun.z, 0.5); /* (A sun over 30 degrees is counted as at 30, or no fold would be told at noon.) */ l = (1.0 - K * dot(lie.xy, vSun.xy) / flatly * sqrt(1.0 - z * z) / z) / sqrt(1.0 + T * T * g2); if (s < 1.0) { float P = 1.0, m = min(vSun.z, 0.64); l = mix((m - P * K * dot(lie.xy, vSun.xy) / flatly * sqrt(1.0 - m * m)) / sqrt(1.0 + P * P * g2) / m, l, s); } }
  if (s > 0.5 && g2 < ${LEANS * LEANS}) l = 1.0;
  /* The trees' own shadows (shade-words.ts), as hard as the great ones. */
  bool dark = told.g < 0.5; if (!dark && ${CROWNS_ON ? 'uCrownOn <= 0.0 && ' : ''}uShadeOn.w > 0.0 && metres < ${COUNTRY.trees}.0) { vec3 out_ = normalize(${GREAT ? 'uGz' : 'uFz'}.xyz); if (sunOn(vR, out_ * 0.02, out_ * 0.35) < 1.0 - 0.5 * uShadeOn.x) dark = true; }
  /* The crowns' lot: some cells of a wood darker, others lighter, its mean as it was; from twelve metres a cell, where no crown can be told, ever stronger. */
  if (wet) wood = 0.0; if (wood > 0.0 && metres < ${COUNTRY.crowns}.0) { int j = 2 * (vSquare.z - 7); a *= 1.0 + 0.12 * smoothstep(${COUNTRY.to.toFixed(1)}, ${(2.5 * COUNTRY.to).toFixed(1)}, metres) * (1.0 - smoothstep(${COUNTRY.trees}.0, ${COUNTRY.crowns}.0, metres)) * sign(strayAt(local, j, 14, vec2(5.3, 9.1)).x); }
  bool lee = !dark && !wet && l < ${LEE.less} && ink != ${numbers.SNOW}.0 && ink != ${numbers.ICE}.0; float small = s * smoothstep(${Math.log2(LEE.from).toFixed(3)}, ${Math.log2(LEE.whole).toFixed(3)}, lg); if (ink < 2.0 && !wet) a *= mix(vec3(1), ${v3(LEE.wood, 1)}, small); if (lee) a *= mix(vec3(1), ${v3(LEE.ink, 1)}, small); /* (the lee side) */
  vec3 c = a;
  if (wet) { if (dark) c = mix(a, a * vec3(${WET.join(', ')}), s); }
  else if (dark || l < ${DARK}) c = mix(l < ${DARK} ? uInks[int(ink)] : a, mix(${SHADE.much.toFixed(2)}, ${FORM.much.toFixed(2)}, near) * ${v3(SHADE.ink)} + mix(${SHADE.own.toFixed(2)}, ${FORM.own.toFixed(2)}, near) * a, s);
  else if (l > ${LIT}) { vec3 up = ${SUNLIT.own} * a + ${SUNLIT.much} * ${v3(SUNLIT.ink)}; c = mix(uInks[${2 * many} + int(ink)], min(up, ink == ${numbers.SNOW}.0 || ink == ${numbers.ICE}.0 ? ${v3(SUNLIT.snow)} : ${v3(SUNLIT.most)}), s); c = mix(mix(c, a * ${v3(WOODLIT, 1)}, ${CROWNS_ON ? 'max(wood, lit_)' : 'wood'}), a, ${LEE.soft} * small); }
${CROWNS_ON ? `  float thrown = trees > 0.0 && !wet && !dark && l >= ${DARK} && vSun.z > 0.02 && crownSun(vR) < 0.5 ? trees : 0.0; if (thrown > 0.0) c = mix(c, mix(${SHADE.much.toFixed(2)}, ${FORM.much.toFixed(2)}, near) * ${v3(SHADE.ink)} + mix(${SHADE.own.toFixed(2)}, ${FORM.own.toFixed(2)}, near) * a, thrown); /* (OVER THE CROWNS: a tree told by itself throws its shadow) */\n` : ''}  /* FORM, on the way down, and only that: the line's own light by the fine slope against the same light by the broad one, so its mean is one and no place gets darker as a whole. */
  if (near > 0.0 && !wet) { vec4 b = textureLod(uFine, vec3(vUV.xy, layer), clamp(log2(4.0 * metres / stepIs), 0.0, 2.0)); /* (read some two cells to each side: what is narrower is no fold, it is the land's own net) */ bool grows = ink < 8.0; vec2 x = (mix(b.zw, b.xy, mine) * 255.0 - 128.0) / 127.0, fine = x * abs(x) * 4.0; float part = dark ? 0.3 : ${CROWNS_ON ? 'mix(1.0, 0.3, thrown)' : '1.0'}; c *= mix(1.0, clamp(lightOf(fine * T, part) / max(0.02, lightOf(lie.xy * T, part)), grows ? ${FORM.grass[0]} : ${FORM.least}, grows ? ${FORM.grass[1]} : ${FORM.most}), near); }
  if (!wet && ink != ${numbers.SNOW}.0 && ink != ${numbers.ICE}.0) { c = min(c, mix(vec3(1), ${v3(SUNLIT.most)}, s)); if (ink < 8.0) c *= min(1.0, mix(1.0, ${(FORM.green / 255).toFixed(4)} / max(0.01, dot(c, vec3(0.2126, 0.7152, 0.0722))), s)); }
  return airOver(c * dayOf(vSun.z), vR, vVeil);
}
`;
/** THE SKY over the country (docs/lanes/country/FEEDBACK.md, 12:41Z): just over the skyline lighter than any land that lies there, deeper upward. `rise`: radians over the skyline; 0 to 255. How much of it there is by the sun's height (the sine of it) and by the eye's: the line's own is there for the night, for the sun's glow and for space. */
export const SKY = { low: [186, 206, 234], high: [62, 82, 136], over: 0.5, bend: 0.62, steps: 12 } as const;
export const skyShare = (rise: number): number => Math.min(1, Math.max(0, rise / SKY.over)) ** SKY.bend;
export const skyMuch = (sun: number, up: number): number => { const t = Math.min(1, Math.max(0, (sun + 0.1) / 0.22)); return 0.88 * t * t * (3 - 2 * t) * airsAt(up); };
/** How far a sample of level 0 reaches, metres (for checks). */
export const SAMPLE0 = (2 * RADIUS) / CORE;
