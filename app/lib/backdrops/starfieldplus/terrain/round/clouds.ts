/**
 * THROUGH THE WEATHER (docs/lanes/weather-way/BRIEF.md): the clouds the climate tells (`cloudAt`, globe.ts) given a body: a level floor, sides and a top. Here what is worked out: maps round the eye, on a helper; which lie on the card, and when they
 * are made anew. How a cloud is looked up and drawn stands in `cloud-words.ts`.
 *
 * THE CLOUDS' OWN AIR. `cloudAt` lets its pattern drift round the world's axis. Everything here is told in axes that drift with it, so a lump stands still in its cloud and the cloud goes with the wind; the page only turns the eye into those axes.
 */
import type { cloudAt, Weather } from '../globe';
import { makeNoise, snoise, type Noise } from '../noise';
import { BLOCK, DOME, DOME_LOW, FREE, FREE_STEP, HALVES, HEAP, HIGH, LUMP, MAP, MOST, ROUND_IN, SHADE, SHADE_AT, THINS, TILES, aheadF, cloudF, cloudV, domeF, crownUnderClouds, mapUnderClouds, nearUnderClouds, shadeF, underClouds } from './cloud-words';
import { Programs, type Program } from './programs';
import { CORE, EDGE, FACES, RADIUS, SIDE, dot, type Eye, type Three } from './squares';
import { COUNTRY_ON } from './country-switch';
import { CROWNS_ON } from './crown-switch';
import { CROWN_PROGRAMS } from './crown-words';
import { NEAR_PROGRAMS } from './near-words';
import { PROGRAMS, lakePrograms } from './words';

/** The climate as it stands (climate.ts, a step of it), the world's own pattern (`detailOf`), its sun's longitude and how far the pattern has drifted. */
export type Sky = { grid: Weather & { heat: ArrayLike<number>; wet: ArrayLike<number> }; detail: Float32Array; sunLon: number; drift: number };
/** The ground's broad height: the ball's six level 0 squares, metres. */
export type Broad = readonly Float32Array[];
/** A map asked of the helper: which, round which way (in the clouds' own air). */
export type Job = { layer: number; middle: Three; sky: Sky; seed: number; broad: Broad };
/** m (how much cloud: over a half the climate says cloud), floor and thickness (metres), and how much of it the gaps between groups take away, four numbers a place; the highest top and lowest floor of all. */
export type CloudMap = { layer: number; middle: Three; e: Three; n: Three; map: Float32Array; /** The free air (cloud-words.ts FREE). */ free: Uint8Array; top: number; floor: number; any: boolean };

/** How thick a cloud may grow, and how much more a storm lets it (metres). Of this a place takes a quarter to all, by how much cloud there is. */
const THICK = 2900, STORMY = 6400;
/** Over broad land higher than this no floor goes up with it: the air is too thin to carry a cloud up there (chosen). */
const HIGHEST = 5000;
/**
 * THE FLOOR: air that rises cools until its water shows: 125 m for each degree between the ground's warmth and its dew point. The climate tells how full of water its air is against what it can hold. What air can hold grows by some 6.5 in 100 a degree
 * (Magnus' formula at 15 degrees), so a share `full` means -ln(full) / 0.065 degrees. LEAST is chosen: full air has its cloud on the ground, and that is fog, not a way to fall through.
 */
const A_DEGREE = 125, HOLDS_MORE = 0.065, LEAST = 700;
export const floorOver = (heat: number, wet: number): number => { const full = Math.min(1, Math.max(0.05, wet / (0.3 * Math.exp(2 * (heat - 0.5))))); return Math.max(LEAST, (A_DEGREE * -Math.log(full)) / HOLDS_MORE); };
/** How much cloud out of how far into one the climate says a place is: a half at its edge, none well out of it, and never a whole lid. */
export const muchOf = (c: number): number => (c <= 0 ? Math.max(0, 0.5 + 2.8 * c) : 0.5 + 0.13 * (1 - Math.exp(-c / 0.046)));
/** (Under this no lump is high enough to be cloud.) */
export const NONE = 1 - MOST;
/** How high a cloud reaches, as a share of `thick`: the words' own sum turned round. */
export const reachOf = (m: number): number => { const over = MOST - (1 - m); return over <= 0 ? 0 : Math.min(1, (0.25 + (over / THINS) ** (2 / 3)) * (0.25 + 0.75 * Math.min(1, m * 1.25))); };

/** Round the world's axis with the wind: a place as it is now, into the clouds' own air (`by`: 2 pi drift), and back (-by). */
export const turned = (v: ArrayLike<number>, by: number): Three => { const c = Math.cos(by), s = Math.sin(by); return [v[0] * c - v[2] * s, v[1], v[0] * s + v[2] * c]; };
const windOf = (drift: number): number => (drift - Math.floor(drift)) * Math.PI * 2;
/** Two ways square to `c`: east-like and north-like. */
function across(c: Three): [Three, Three] { const l = Math.hypot(c[0], c[2]) || 1, e: Three = l < 1e-6 ? [1, 0, 0] : [c[2] / l, 0, -c[0] / l]; return [e, [c[1] * e[2] - c[2] * e[1], c[2] * e[0] - c[0] * e[2], c[0] * e[1] - c[1] * e[0]]]; }

/** The broad ground at a unit way, metres. */
export function broadAt(broad: Broad, x: number, y: number, z: number): number {
  let f = 0, top = -1; for (let k = 0; k < 6; k += 1) { const F = FACES[k], d = x * F[0] + y * F[1] + z * F[2]; if (d > top) { top = d; f = k; } }
  const F = FACES[f], u = (((x * F[3] + y * F[4] + z * F[5]) / top + 1) / 2) * CORE + EDGE, v = (((x * F[6] + y * F[7] + z * F[8]) / top + 1) / 2) * CORE + EDGE, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, h = broad[f], k = j * SIDE + i;
  return Math.max(0, h[k]) * (1 - a) * (1 - b) + Math.max(0, h[k + 1]) * a * (1 - b) + Math.max(0, h[k + SIDE]) * (1 - a) * b + Math.max(0, h[k + SIDE + 1]) * a * b;
}
/** A number of the climate's grid at a place, its rows and columns as `cloudAt` counts them. */
function gridAt(g: Weather, a: ArrayLike<number>, x: number, y: number, z: number, sunLon: number): number {
  const row = Math.min(g.rows - 1, Math.max(0, (Math.PI / 2 - Math.asin(Math.min(1, Math.max(-1, y)))) * (g.rows / Math.PI) - 0.5)); let col = (Math.atan2(z, x) - sunLon + g.sunAt) * (g.cols / (Math.PI * 2)) - 0.5; col -= Math.floor(col / g.cols) * g.cols; if (col >= g.cols) col = 0;
  const r = Math.floor(row), q = Math.min(g.rows - 1, r + 1), c = Math.floor(col), d = (c + 1) % g.cols, u = col - c, v = row - r; return (a[r * g.cols + c] * (1 - u) + a[r * g.cols + d] * u) * (1 - v) + (a[q * g.cols + c] * (1 - u) + a[q * g.cols + d] * u) * v;
}
/** Samples (25 km each way) of the smallest piece told on the ball. */
const SMALLEST = 18;
/** How a floor hangs: sizes of its bows, and how much each lifts or lowers it (metres). */
const FLOORS = [[6_500, 170], [2_100, 90]] as const;
/** Clouds stand in groups: three sizes of them (metres), and how much each adds or takes. Only where a map has some samples to one. */
const GROUPS = [[52_000, 0.13], [23_000, 0.1], [11_000, 0.06]] as const, noises = new Map<number, Noise>();
const noiseOf = (seed: number): Noise => { let N = noises.get(seed); if (N === undefined) { N = makeNoise(seed ^ 0x5bd1); noises.set(seed, N); } return N; };
/** What the climate says at a place of the clouds' own air. Out: m, floor, thick. */
export function skyAt(told: typeof cloudAt, job: Pick<Job, 'sky' | 'seed' | 'broad'>, x: number, y: number, z: number, sample: number, out: Float32Array | number[], o = 0): void {
  const { sky, broad } = job, p = turned([x, y, z], -windOf(sky.drift)), c = told(sky.grid, sky.detail, p[0], p[1], p[2], sky.sunLon, sky.drift); const m = muchOf(c); let gaps = 0;
  if (m > 0) { const N = noiseOf(job.seed); let more = 0; for (const [w, a] of GROUPS) { const there = Math.min(1, Math.max(0, (w / sample - 3) / 3)); if (there > 0) { const k = RADIUS / w; more += there * a * snoise(N, x * k, y * k, z * k); } } if (more > 0) more *= Math.min(1, Math.max(0, 1 + c / 0.07)); gaps = Math.max(-m, more * Math.min(1, m * 3)); } /* (They tear holes in what the climate tells, and make no cloud where it tells none.) */
  out[o] = m; out[o + 3] = gaps; out[o + 1] = Math.min(HIGHEST, broadAt(broad, p[0], p[1], p[2])) + floorOver(gridAt(sky.grid, sky.grid.heat, p[0], p[1], p[2], sky.sunLon), gridAt(sky.grid, sky.grid.wet, p[0], p[1], p[2], sky.sunLon));
  /* (AND IT HANGS UNEVENLY: a floor has its own height at every place, in bows of 6 and of 2 km, or a look along it ends in a ruled line.) */ if (m > 0) { const N = noiseOf(job.seed); for (const [w, a] of FLOORS) { const there = Math.min(1, Math.max(0, (w / sample - 3) / 3)); if (there > 0) { const k = RADIUS / w; out[o + 1] += there * a * snoise(N, x * k + 7, y * k, z * k); } } }
  out[o + 2] = THICK + STORMY * Math.max(0, gridAt(sky.grid, sky.grid.storm, p[0], p[1], p[2], sky.sunLon) - 0.15);
}
/** Places a side each map's bend is worked out at: some 15 km apart, on the ball 50. */
const NODES = [6, 40, 192, 256] as const;
/** THE HELPER'S WORK: one map. `told`: globe.ts `cloudAt` itself, handed in, so the page needn't carry that file for the clouds' sake. `picture`: `lumps()`. */
export function makeMap(told: typeof cloudAt, job: Job, picture: Uint8Array): CloudMap {
  const { layer, middle: c } = job, [e, n] = across(c), half = HALVES[layer], map = new Float32Array(MAP * MAP * 4), step = (2 * half) / MAP; let top = 0, floor = 1e9;
  // (Each place's lowest and highest cloud: in the two nearer maps out of its great lumps, in the others as high as any lump could reach there. A place without: 0 over 1e9.)
  const low = new Float32Array(FREE * FREE).fill(1e9), high = new Float32Array(FREE * FREE), cut = MAP / FREE;
  /* ONE FIELD FOR EVERY MAP: where a field ends the climate's own coarse grid shows through in straight lines and long arcs. So its reading is bent, by up to some 35 km in bows of 450, 170 and 60: the same on every map, or a field would be cut off where one map ends and the next begins. (Worked out at some places and evened between.) */
  const Q = noiseOf(job.seed), V = [0, 0, 0], G = NODES[layer], bent = new Float32Array((G + 1) * (G + 1) * 3); for (let j = 0, o = 0; j <= G; j += 1) for (let i = 0; i <= G; i += 1, o += 3) { const a = (i / G) * 2 * half - half, b = (j / G) * 2 * half - half, w = Math.sqrt(Math.max(0, 1 - (a * a + b * b) / (RADIUS * RADIUS))), p = [0, 1, 2].map((k) => c[k] * w + (e[k] * a + n[k] * b) / RADIUS); for (let k = 0; k < 3; k += 1) bent[o + k] = (22_000 * snoise(Q, p[0] * 14 + 31 * k, p[1] * 14, p[2] * 14) + 9_000 * snoise(Q, p[0] * 37, p[1] * 37 + 17 * k, p[2] * 37) + 4_000 * snoise(Q, p[0] * 106, p[1] * 106, p[2] * 106 + 23 * k)) / RADIUS; }
  for (let j = 0, o = 0; j < MAP; j += 1) for (let i = 0; i < MAP; i += 1, o += 4) {
    const a = ((i + 0.5) * step - half) / RADIUS, b = ((j + 0.5) * step - half) / RADIUS, q = 1 - a * a - b * b; if (q <= 0.0004) { map[o + 1] = 2000; map[o + 2] = THICK; continue; }
    const w = Math.sqrt(q); for (let k = 0; k < 3; k += 1) V[k] = c[k] * w + e[k] * a + n[k] * b;
    const gi = ((i + 0.5) / MAP) * G, gj = ((j + 0.5) / MAP) * G, i0 = Math.floor(gi), j0 = Math.floor(gj), u = gi - i0, v = gj - j0, o0 = (j0 * (G + 1) + i0) * 3, o1 = o0 + (G + 1) * 3; for (let k = 0; k < 3; k += 1) V[k] += (bent[o0 + k] * (1 - u) + bent[o0 + 3 + k] * u) * (1 - v) + (bent[o1 + k] * (1 - u) + bent[o1 + 3 + k] * u) * v; { const l = Math.hypot(V[0], V[1], V[2]); for (let k = 0; k < 3; k += 1) V[k] /= l; }
    skyAt(told, job, V[0], V[1], V[2], step, map, o);
  }
  if (layer === 3) { evened(map); wholePieces(map); }
  for (let j = 0, o = 0; j < MAP; j += 1) for (let i = 0; i < MAP; i += 1, o += 4) {
    const a = ((i + 0.5) * step - half) / RADIUS, b = ((j + 0.5) * step - half) / RADIUS, q = 1 - a * a - b * b; if (q <= 0.0004) { map[o + 1] = 2000; map[o + 2] = THICK; continue; }
    const w = Math.sqrt(q), x = c[0] * w + e[0] * a + n[0] * b, y = c[1] * w + e[1] * a + n[1] * b, z = c[2] * w + e[2] * a + n[2] * b; const more = map[o + 3], much = map[o] + (layer === 0 ? more : Math.max(0, more)); if (much <= NONE) continue;
    const reach = reachOf(much), f = map[o + 1], thick = map[o + 2]; let from = f, to = f + thick * reach; if (layer < 2) { from = 1e9; to = 0; const grown = 0.25 + 0.75 * Math.min(1, much * 1.25); for (let k = 0; k < 12; k += 1) { const u = ((k + 0.5) / 12) * reach, r = RADIUS + f + u * thick, v = greatLumps(picture, x * r, y * r, z * r), over = Math.max(0, u / grown - 0.25); if (Math.min(MOST, 0.68 + (1.8 / 2.77) * v) - (1 - much) - THINS * over * Math.sqrt(over) > 0) { from = Math.min(from, f + (u - reach / 12) * thick); to = Math.max(to, f + (u + reach / 12) * thick); } } if (to === 0) continue; }
    const p = Math.floor(j / cut) * FREE + Math.floor(i / cut); low[p] = Math.min(low[p], from); high[p] = Math.max(high[p], to); top = Math.max(top, to + 20); floor = Math.min(floor, from - 10);
  }
  return { layer, middle: c, e, n, map, free: top > 0 ? freeAir(low, high, floor, top, (2 * half) / FREE, FREE_STEP[layer]) : new Uint8Array(0), top, floor, any: top > 0 };
}
/** THE BALL: the pattern's own finest threads, one or two samples wide, stand out of a field's edge there like a comb's teeth. Each place takes the middle of the five round it, along and across: a tooth goes, a coast of cloud stays where it was. */
function evened(map: Float32Array): void { const row = new Float32Array(MAP); for (const [from, next] of [[MAP, 1], [1, MAP]] as const) for (let s = 0; s < MAP; s += 1) { for (let q = 0; q < MAP; q += 1) row[q] = map[(s * from + q * next) * 4]; for (let q = 2; q < MAP - 2; q += 1) map[(s * from + q * next) * 4] = (row[q - 2] + row[q - 1] + row[q] + row[q + 1] + row[q + 2]) / 5; } }
/** THE BALL: a weather seen from space is great pieces. What stands alone there under some twenty cells of a picture isn't told, and no hole so small in a field. */
function wholePieces(map: Float32Array): void {
  const seen = new Uint8Array(MAP * MAP), part: number[] = []; for (let s = 0; s < seen.length; s += 1) { if (seen[s] !== 0) continue; const cloud = map[s * 4] > 0.5; part.length = 0; part.push(s); seen[s] = 1; for (let i = 0; i < part.length; i += 1) { const p = part[i], x = p % MAP; for (const [d, ok] of [[1, x < MAP - 1], [-1, x > 0], [MAP, p < seen.length - MAP], [-MAP, p >= MAP]] as const) if (ok && seen[p + d] === 0 && map[(p + d) * 4] > 0.5 === cloud) { seen[p + d] = 1; part.push(p + d); } } if (part.length < SMALLEST) for (const p of part) map[p * 4] = cloud ? 0.3 : 0.53; }
}
/** The two greatest sizes of lump at a place (metres from the world's middle), together or the greatest alone, whichever is more: under nothing it counts as nothing. */
function greatLumps(P: Uint8Array, X: number, Y: number, Z: number): number {
  const s = LUMP / (HEAP * ROUND_IN), x = X * s - 0.5, y = Y * s - 0.5, z = Z * s - 0.5, i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = x - i, v = y - j, w = z - k, M = LUMP - 1, i0 = i & M, i1 = (i + 1) & M; let a = 0, b = 0;
  for (let q = 0; q < 4; q += 1) { const g = (q & 1 ? v : 1 - v) * (q & 2 ? w : 1 - w), row = (((k + (q >> 1)) & M) * LUMP + ((j + (q & 1)) & M)) * LUMP, o = (row + i0) * 4, p = (row + i1) * 4; a += g * (P[o] * (1 - u) + P[p] * u); b += g * (P[o + 1] * (1 - u) + P[p + 1] * u); }
  a = a / 255 - 0.5; b = b / 255 - 0.5; return Math.max(0, a, a + 0.64 * b);
}
/** THE FREE AIR: how far off the nearest cloud is from each place of a slab, never told too far. The columns' own heights first, then across and across, each the lower rim of parabolas (Felzenszwalb and Huttenlocher, "Distance transforms of sampled functions", 2012). */
function freeAir(low: Float32Array, high: Float32Array, floor: number, top: number, wide: number, unit: number): Uint8Array {
  const out = new Uint8Array(FREE * FREE * HIGH), tall = (top - floor) / (HIGH - 1), F = new Float64Array(FREE), D = new Float64Array(FREE), V = new Int32Array(FREE), Z = new Float64Array(FREE + 1), G = new Float32Array(FREE * FREE), W = wide * wide, off = Math.SQRT1_2 * wide + tall * 0.75; /* (A cloud lies anywhere in its square; between the numbers the card reads evenly.) */
  const pass = (start: number, next: number): boolean => { let k = -1; for (let q = 0; q < FREE; q += 1) { const f = G[start + q * next]; F[q] = f; if (f > 1e17) continue; for (;;) { if (k < 0) { k = 0; V[0] = q; Z[0] = -1e20; Z[1] = 1e20; break; } const v = V[k], s = ((f - F[v]) / W + q * q - v * v) / (2 * (q - v)); if (s <= Z[k]) { k -= 1; continue; } k += 1; V[k] = q; Z[k] = s; Z[k + 1] = 1e20; break; } } if (k < 0) return false; for (let q = 0, m = 0; q < FREE; q += 1) { while (Z[m + 1] < q) m += 1; const g = q - V[m]; D[q] = g * g * W + F[V[m]]; } for (let q = 0; q < FREE; q += 1) G[start + q * next] = D[q]; return true; };
  for (let h = 0; h < HIGH; h += 1) { const alt = floor + h * tall; for (let p = 0; p < G.length; p += 1) { const g = high[p] === 0 ? 1e18 : Math.max(0, low[p] - alt, alt - high[p]); G[p] = g === 1e18 ? g : g * g; } for (let y = 0; y < FREE; y += 1) pass(y * FREE, 1); for (let x = 0; x < FREE; x += 1) pass(x, FREE); const o = h * FREE * FREE; for (let p = 0; p < G.length; p += 1) out[o + p] = Math.min(255, Math.max(0, Math.floor((Math.sqrt(G[p]) - off) / unit))); }
  return out;
}
/** The lumps' picture: four sizes of them, each half of the one before, one in each number of a place; smooth, and without a seam where it comes round. The same for every world. */
export function lumps(): Uint8Array {
  const N = LUMP, out = new Uint8Array(N * N * N * 4); let h = 0x2545f491; const next = (): number => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return (h >>> 0) / 4294967296; };
  for (let s = 0; s < 4; s += 1) {
    const m = ROUND_IN << s, own = Float32Array.from({ length: m * m * m }, next), at = new Int32Array(N), to = new Int32Array(N), k = new Float32Array(N);
    for (let i = 0; i < N; i += 1) { const v = (i * m) / N, t = v - Math.floor(v); at[i] = Math.floor(v); to[i] = (at[i] + 1) % m; k[i] = t * t * (3 - 2 * t); }
    for (let z = 0; z < N; z += 1) for (let y = 0; y < N; y += 1) { const a = (at[z] * m + at[y]) * m, b = (at[z] * m + to[y]) * m, c = (to[z] * m + at[y]) * m, d = (to[z] * m + to[y]) * m, p = (1 - k[z]) * (1 - k[y]), q = (1 - k[z]) * k[y], r = k[z] * (1 - k[y]), u = k[z] * k[y]; for (let x = 0; x < N; x += 1) { const i = at[x], j = to[x], l = 1 - k[x]; out[((z * N + y) * N + x) * 4 + s] = Math.round(255 * (l * (p * own[a + i] + q * own[b + i] + r * own[c + i] + u * own[d + i]) + k[x] * (p * own[a + j] + q * own[b + j] + r * own[c + j] + u * own[d + j]))); } }
  }
  return out;
}
/**
 * WHAT IS LIT IS HELD beside so much shade. The land's own light at a high sun goes up to a quarter over an ink's own, where gold is bleached to lemon and snow to plain white: so the brightest slope is held at a twentieth over its ink, as the same slope stands under a lower sun.
 * With the country the light is held already (paper-country.ts NOON, SUNLIT): there it is a tenth less, for the eye that sees shade beside it.
 */
const heldTo = ({ sunInk, skyInk }: { sunInk: Three; skyInk: Three }): number => { if (COUNTRY_ON) return 0.9; const W: Three = [0.2126, 0.7152, 0.0722]; return Math.min(0.96, 1.05 / Math.max(0.1, dot(W, skyInk) + 1.22 * dot(W, sunInk))); };

/** The dark light is bluer from high up: 124 138 178 against 148 156 172 near by, as counted in the aim from 110 km. */
const AFAR = [124 / 148, 138 / 156, 178 / 172] as const;
/** What stands and lies close by, and the water's own face (near-words.ts). */
const NEAR_NAMES = ['stone', 'pebble', 'blade', 'wood', 'leaf', 'water', 'pool'] as const;
/** Every program of the clouds, the land's own three with a cloud's shade in them among them. */
const TEXTS = (): [string, readonly [string, string]][] => [['look', [cloudV, cloudF('cell')]], ['first', [cloudV, cloudF('first')]], ['rest', [cloudV, cloudF('rest')]], ['ahead', [cloudV, aheadF(false)]], ['shade', [cloudV, shadeF]], ['land', [PROGRAMS.land[0], underClouds(PROGRAMS.land[1])]], ['paper', [PROGRAMS.paper[0], mapUnderClouds(PROGRAMS.paper[1])]], ['dug', [PROGRAMS.dug[0], underClouds(PROGRAMS.dug[1])]], ['domeLook', [cloudV, cloudF('dome')]], ['domeAhead', [cloudV, aheadF(true)]], ['domeLay', [cloudV, domeF]], ...NEAR_NAMES.map((n): [string, readonly [string, string]] => [`near ${n}`, [NEAR_PROGRAMS[n][0], nearUnderClouds(NEAR_PROGRAMS[n][1])]]), ...(CROWNS_ON ? (['crown', 'clump'] as const) : []).map((n): [string, readonly [string, string]] => [n, [CROWN_PROGRAMS[n][0], crownUnderClouds(CROWN_PROGRAMS[n][1])]])];
/** Without these no cloud is shown; with the others the sky over who stands on the ground is kept, and land that is dug or raised takes a cloud's shade. */
const NEEDED = ['look', 'first', 'rest', 'ahead', 'shade', 'land', 'paper'] as const, DOMED = ['domeLook', 'domeAhead', 'domeLay'] as const;
/** What of the land takes a cloud's shade: as it lies, dug, raised or laked, and the map of each. */
export type Under = 'land' | 'dug' | 'paper' | 'rock' | 'rockPaper';
/** A cloud's four lights as counted in the lane's aim, dark to light, and the light they were counted under (the fall's own hour, as `sunInk` and `skyInk` tell it). Under another each goes with the light it is made of: the dark one the sky's, the brightest the sun's. */
const CLOUD = [[148, 156, 172], [187, 194, 206], [211, 217, 225], [228, 230, 235]] as const, CLOUD_SUN: Three = [0.943, 0.878, 0.778], CLOUD_SKY: Three = [0.358, 0.404, 0.474], SUNNY = [0.1, 0.45, 0.75, 0.95] as const;
export const cloudInks = (sun: Three, sky: Three): number[] => CLOUD.flatMap((ink, k) => ink.map((v, c) => (v / 255) * (SUNNY[k] * (sun[c] / CLOUD_SUN[c]) + (1 - SUNNY[k]) * (sky[c] / CLOUD_SKY[c]))));
/** A picture of the clouds' own, and the frame it is made in. */
type Cells = { w: number; h: number; t: WebGLTexture; f: WebGLFramebuffer };
/** Colour and light as the cloud wants them (`look.ts`). */
type Lit = { sun: Three; sunInk: Three; skyInk: Three; there: Three; round: Three; air: { uAirClean: number[]; uAirLow: number[]; uAirBend: number[] } };
/** From how low down each map is asked for: from higher up a cell covers more than the next one's samples do (metres). So the ball's own, the only one seen from orbit, is made anew as fast as the helper can. */
const FROM = [1.5e5, 8e5, 2e7, Infinity] as const; // (And higher the two small ones would be left behind by the wind before they are laid.)
/** Strips a map is laid on in: its numbers, from which on its free air, from which on its shade, and all. */
const FREE_FROM = 8, SHADE_FROM = 11, STEPS = 27, /** ...and so many a picture for a map of which nothing has been shown yet. */ AT_FIRST = 5;
/** The sky is kept by direction under so many metres over the ground; tiles made anew a picture; how far one may go from where a tile was made (a cloud 1,000 m off moves by half a cell then). */
const DOME_UP = 250, /** ...and made ready under so many. */ WARM_UNDER = 100_000, TILES_A_PICTURE = 6, NEAR_BY = 1.5;
/** (cloud-words.ts domeWay, here for the tiles' middles.) */
function domeWay(u: number, v: number): Three { const x = u * 2 - 1, y = v * 2 - 1; let a = 0, b = 0; if (Math.abs(x) > Math.abs(y)) { const f = (Math.PI / 4) * (y / x); a = x * Math.cos(f); b = x * Math.sin(f); } else if (y !== 0) { const f = Math.PI / 2 - (Math.PI / 4) * (x / y); a = y * Math.cos(f); b = y * Math.sin(f); } const z = 1 - (a * a + b * b) * (1 + DOME_LOW), s = Math.sqrt(Math.max(0, (1 + z) * (1 + DOME_LOW))); return [a * s, b * s, z]; }
/** What a cell's look is made of: the two ways across the picture and the one ahead. (A ball that stands beside the picture's middle is seen by an eye whose two ways lean along the look, `fly-the-land-on.ts` byCard: so that the land falls into the right cells. The way back takes the lean out of them and puts it on the look.) */
function waysOf({ right: R, down: D, ahead: H }: Eye): number[] { const a = -dot(R, H), b = -dot(D, H), r = [0, 1, 2].map((k) => R[k] + a * H[k]), d = [0, 1, 2].map((k) => D[k] + b * H[k]); return [...r, ...d, ...[0, 1, 2].map((k) => H[k] + a * r[k] + b * d[k])]; }
/** So many pictures a map takes to come, and half as long as it then lies. */
const LEAD = 60;
/** The layer of the map that holds the whole ball. */
const BALL = HALVES.length - 1;
/** THE CLOUDS round an eye: which maps lie on the card, and the picture's own numbers. */
export class Clouds {
  private maps: (CloudMap | null)[] = HALVES.map(() => null);
  private asked: (string | null)[] = HALVES.map(() => null);
  private had: (string | null)[] = HALVES.map(() => null);
  private come: { map: CloudMap; key: string }[] = [];
  /** On which of its two layers each map lies, its shade, and the sun that was made for. */
  private lay = HALVES.map((_, k) => k * 2);
  private shade = HALVES.map((_, k) => ({ lay: k * 2, sun: [0, 0, 0] as Three }));
  /** WHAT IS BEING LAID ON THE CARD, a strip a picture: a map (its numbers, its free air, its shade) or only a new shade; the old one is shown until the new is whole. */
  private job: { map: CloudMap; key: string | null; sun: Three; lay: number; shade: number; step: number } | null = null;
  private sun: Three = [0, 0, 0];
  /** ...and in the world's own axes; and the place under the eye, in the clouds' own air. */
  private seen: Three = [0, 0, 0];
  private here: Three = [0, 1, 0];
  private sky: Sky | null = null;
  private step = 0;
  private card: { gl: WebGL2RenderingContext; programs: Programs; P: Record<string, Program>; /** Is what was shown on it (again)? */ laid: boolean; /** The sky kept by direction; made while one still falls (`warm`). */ sky: { ink: WebGLTexture; far: WebGLTexture; blocks: WebGLTexture; f: WebGLFramebuffer; bf: WebGLFramebuffer; warm: number } | null; frame: WebGLFramebuffer; map: WebGLTexture; free: WebGLTexture; shade: WebGLTexture; lump: WebGLTexture; none: WebGLVertexArrayObject; blocks: Cells | null; /** One cell in four (cloud-words.ts Kind). */ quarter: Cells | null } | null = null;
  /** The land's words for rocks and lakes with a cloud's shade in them: asked for with the first such piece. */
  private rocks: Programs | null = null;
  private numbers = { e: new Float32Array(12), n: new Float32Array(12), from: new Float32Array(8), half: new Float32Array(4), eye: new Float32Array(3), lump: new Float32Array(3), turn: new Float32Array(9), how: new Float32Array(4), shell: new Float32Array(2), cloud: new Float32Array(12), lay: new Float32Array(4), slab: new Float32Array(12), near: new Float32Array(8) };
  /** How many looks a cell near the deck and from high up; the most cloud there may be told (0: none is drawn). */
  knobs = { near: 40, far: 16, fine: 0.02, dome: true, /** From so high up in two goes (cloud-words.ts Kind). */ two: 250 };
  /** `helper` makes a map somewhere else and hands it back when it is whole. */
  constructor(readonly seed: number, readonly broad: Broad, private readonly helper: (job: Job) => Promise<CloudMap>, private readonly picture: Uint8Array) {}
  lost(): void { const j = this.job; this.card = null; this.rocks = null; this.job = null; if (j !== null && j.key !== null) this.come.unshift({ map: j.map, key: j.key }); }
  /** The weather has gone a step (the same grid with only its drift gone on: no step; the maps drift with it). */
  tell(sky: Sky): void { if (this.sky === null || this.sky.grid !== sky.grid || this.sky.sunLon !== sky.sunLon) this.step += 1; this.sky = sky; }
  get waiting(): number { return this.asked.filter((k) => k !== null).length + (this.job === null ? 0 : 1) + (this.told === 0 && this.sky !== null ? 1 : 0); }
  /** How many of its programs are translated (0: none has been asked yet, or some are still out; the card says so before each picture). */
  private get told(): number { const c = this.card; return c !== null && c.programs.look() ? 1 : 0; }
  /** Whether there is any cloud in sight at all, and what draws it is there. None: nothing of this file is asked, and the picture is the one without it. */
  get any(): boolean { const c = this.card; return c !== null && c.laid && c.programs.has(NEEDED) && this.maps.some((m) => m !== null && m.any); }
  get drift(): number { return this.any && this.sky !== null ? this.sky.drift : 0; }
  /** Before a picture: which maps want making anew (the eye has gone a tenth of one, or the weather a step), and those that have come. */
  prepare(gl: WebGL2RenderingContext, eye: Eye, sun: Three, light?: { sunInk: Three; skyInk: Three }): void { if (light !== undefined) this.hold = heldTo(light);
    const { sky } = this; if (sky === null) return; const l = Math.sqrt(dot(eye.at, eye.at)), at = turned([eye.at[0] / l, eye.at[1] / l, eye.at[2] / l], windOf(sky.drift));
    this.seen = sun; this.here = at; this.sun = turned(sun, windOf(sky.drift)); const c = this.start(gl); c.programs.look(); this.lays(gl); this.warm(gl, c, eye);
    this.going(at);
    // ONE MAP AT A TIME is asked for, the one that lies worst: not there yet (the widest first), its middle left behind, or of an older weather; and only when the helper is free, so it is made for where one is, not for where one was. A map one has gone halfway out of isn't shown any more: from orbit the sky passes by at 160 km a second, and its edge would stand in the picture.
    const up = eye.up ?? l - RADIUS; let next = -1, worst = 0; for (let k = 0; k < HALVES.length; k += 1) { if (up > FROM[k]) { if (up > FROM[k] * 1.2 && this.job?.map.layer !== k) { this.maps[k] = null; this.had[k] = null; } continue; } const m = this.maps[k], gone = m === null ? 1e9 : (Math.hypot(at[0] - m.middle[0], at[1] - m.middle[1], at[2] - m.middle[2]) * RADIUS) / HALVES[k]; if (m !== null && k < BALL && gone > 0.5) { this.maps[k] = null; this.had[k] = null; }
      const old = this.had[k] !== String(this.step); if (this.asked[k] !== null || (!old && gone < 0.2)) continue; const bad = this.maps[k] === null ? 10 + k : gone * 5 + (old ? 1 : 0); if (bad > worst) { worst = bad; next = k; } }
    if (next < 0 || this.away) return; const key = String(this.step); this.asked[next] = key; this.away = true; void this.helper({ layer: next, middle: this.aheadOf(at, HALVES[next]), sky, seed: this.seed, broad: this.broad }).then((map) => { this.away = false; this.come.push({ map, key }); }, () => { this.away = false; });
  }
  /** How far the sky under the eye goes on in a picture (of the world's radius each way), evenly: from orbit it turns away faster than a map is made and laid. */
  private readonly goes: Three = [0, 0, 0]; private stood: Three | null = null;
  private going(at: Three): void { const s = this.stood; this.stood = at; if (s === null) return; for (let c = 0; c < 3; c += 1) { const d = at[c] - s[c]; this.goes[c] += ((Math.abs(d) < 0.1 ? d : 0) - this.goes[c]) * 0.15; } }
  /** Where a map's middle is to lie: as far on as the eye will be when it has come and has lasted half its time, and never so far that one stands outside it now. */
  private aheadOf(at: Three, half: number): Three { const g = this.goes, far = Math.hypot(g[0], g[1], g[2]) * LEAD, most = (0.3 * half) / RADIUS, k = far < 0.02 * most ? 0 : LEAD * Math.min(1, most / far), v = [0, 1, 2].map((c) => at[c] + g[c] * k), l = Math.hypot(v[0], v[1], v[2]); return [v[0] / l, v[1] / l, v[2] / l]; }
  /** The helper has one in hand. */
  private away = false;
  /** One picture's share of what is to be laid on the card. Where nothing of a map has been shown yet it goes faster. */
  private lays(gl: WebGL2RenderingContext): void {
    const c = this.start(gl); if (c.P.shade === undefined) return; if (!c.laid) { c.laid = true; for (const m of this.maps) if (m !== null && m.any) { this.put(c, m); this.lay[m.layer] ^= 1; this.shade[m.layer] = { lay: this.shade[m.layer].lay ^ 1, sun: this.sun }; } } // (A card given back: what was shown is laid on it again.)
    if (this.job === null) { const next = this.come.shift(); if (next !== undefined) { const k = next.map.layer; this.job = { ...next, sun: this.sun, lay: this.lay[k] ^ 1, shade: this.shade[k].lay ^ 1, step: next.map.any ? 0 : STEPS }; }
      else for (const m of this.maps) if (m !== null && m.any && dot(this.shade[m.layer].sun, this.sun) < 0.999995) { this.job = { map: m, key: null, sun: this.sun, lay: this.lay[m.layer], shade: this.shade[m.layer].lay ^ 1, step: SHADE_FROM }; break; } }
    const j = this.job; if (j === null) return; const k = j.map.layer; for (let n = 0; n < (this.maps[k] === null ? AT_FIRST : 1); n += 1) { if (j.step < STEPS) this.strip(c, j); j.step += 1; }
    if (j.step < STEPS) return; if (j.key !== null) { this.maps[k] = j.map; this.had[k] = j.key; this.asked[k] = null; this.lay[k] = j.lay; } this.shade[k] = { lay: j.shade, sun: j.sun }; this.job = null;
  }
  /** (For who times it: a map laid on all at once.) */
  put(c: NonNullable<Clouds['card']>, map: CloudMap): void { const k = map.layer, j = { map, key: '', sun: this.sun, lay: this.lay[k] ^ 1, shade: this.shade[k].lay ^ 1, step: 0 }; for (; j.step < STEPS; j.step += 1) this.strip(c, j); }
  /** One strip of it: eight of the map's numbers, three of its free air, sixteen of its shade. */
  private strip(c: NonNullable<Clouds['card']>, j: NonNullable<Clouds['job']>): void {
    const { gl } = c, m = j.map, TA = gl.TEXTURE_2D_ARRAY, n = j.step; gl.activeTexture(gl.TEXTURE4); gl.bindTexture(TA, c.map);
    if (n < FREE_FROM) { const rows = MAP / FREE_FROM; gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.texSubImage3D(TA, 0, 0, n * rows, j.lay, MAP, rows, 1, gl.RGBA, gl.FLOAT, m.map, n * rows * MAP * 4); this.clear(gl); return; }
    if (n < SHADE_FROM) { const some = HIGH / (SHADE_FROM - FREE_FROM), z = (n - FREE_FROM) * some; gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_3D, c.free); gl.texSubImage3D(gl.TEXTURE_3D, 0, 0, 0, j.lay * HIGH + z, FREE, FREE, some, gl.RED, gl.UNSIGNED_BYTE, m.free, z * FREE * FREE); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); this.clear(gl); return; }
    gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_3D, c.lump); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.colorMask(true, true, true, true); gl.bindVertexArray(c.none); gl.bindFramebuffer(gl.FRAMEBUFFER, c.frame);
    {
      const { p, at } = c.P.shade, rows = SHADE / (STEPS - SHADE_FROM), long = HEAP * ROUND_IN, r = RADIUS + SHADE_AT, E = m.middle.map((v) => v * r), one = [0, 0, 0, 0], lay = [0, 0, 0, 0]; one[m.layer] = 1 / HALVES[m.layer]; lay[m.layer] = j.lay; const e = new Float32Array(12), n2 = new Float32Array(12); e.set(m.e, m.layer * 3); n2.set(m.n, m.layer * 3); e.set(m.e, 9); n2.set(m.n, 9); if (m.layer < 3) { one[3] = one[m.layer]; lay[3] = j.lay; }
      gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, c.shade, 0, j.shade); gl.viewport(0, 0, SHADE, SHADE); gl.useProgram(p); gl.uniform1i(at.uCMap, 4); gl.uniform1i(at.uCLump, 6); gl.uniform3fv(at.uCE, e); gl.uniform3fv(at.uCN, n2); gl.uniform2fv(at.uCFrom, new Float32Array(8)); gl.uniform4fv(at.uCHalf, one); gl.uniform4fv(at.uCLay, lay); gl.uniform3fv(at.uCEye, E); gl.uniform3fv(at.uCLumpAt, E.map((v) => v / long - Math.floor(v / long))); gl.uniform4f(at.uCHow, SHADE_AT, r, 1, 0); gl.uniform3fv(at.uC, m.middle); gl.uniform3fv(at.uE_, m.e); gl.uniform3fv(at.uN, m.n); gl.uniform1f(at.uHalf, HALVES[m.layer]); gl.uniform3fv(at.uSun, j.sun);
      gl.enable(gl.SCISSOR_TEST); gl.scissor(0, (n - SHADE_FROM) * rows, SHADE, rows); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.SCISSOR_TEST);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindVertexArray(null); this.clear(gl);
  }
  private start(gl: WebGL2RenderingContext): NonNullable<Clouds['card']> {
    if (this.card !== null && this.card.gl === gl) return this.card;
    gl.getExtension('EXT_color_buffer_float');
    gl.activeTexture(gl.TEXTURE4); const layers = (format: number, levels: number, min: number, filter: number, size: number = MAP): WebGLTexture => { const t = gl.createTexture() as WebGLTexture; gl.bindTexture(gl.TEXTURE_2D_ARRAY, t); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, levels, format, size, size, HALVES.length * 2); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, min); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, filter); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, k, gl.CLAMP_TO_EDGE); return t; };
    const map = layers(gl.RGBA16F, 1, gl.LINEAR, gl.LINEAR), shade = layers(gl.RG8, 1, gl.LINEAR, gl.LINEAR, SHADE), free = gl.createTexture() as WebGLTexture, frame = gl.createFramebuffer() as WebGLFramebuffer, lump = gl.createTexture() as WebGLTexture; gl.bindTexture(gl.TEXTURE_2D_ARRAY, null); gl.bindTexture(gl.TEXTURE_3D, free); gl.texStorage3D(gl.TEXTURE_3D, 1, gl.R8, FREE, FREE, HIGH * HALVES.length * 2); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_3D, k, gl.LINEAR); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) gl.texParameteri(gl.TEXTURE_3D, k, gl.CLAMP_TO_EDGE); gl.bindTexture(gl.TEXTURE_2D_ARRAY, null); gl.bindTexture(gl.TEXTURE_3D, lump); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.texStorage3D(gl.TEXTURE_3D, 4, gl.RGBA8, LUMP, LUMP, LUMP); gl.texSubImage3D(gl.TEXTURE_3D, 0, 0, 0, 0, LUMP, LUMP, LUMP, gl.RGBA, gl.UNSIGNED_BYTE, this.picture); gl.generateMipmap(gl.TEXTURE_3D); gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_NEAREST); gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.bindTexture(gl.TEXTURE_3D, null); gl.activeTexture(gl.TEXTURE0);
    const programs = new Programs(gl, 'clouds', TEXTS()); this.card = { gl, programs, P: programs.done, laid: false, sky: null, frame, free, shade, blocks: null, map, lump, none: gl.createVertexArray() as WebGLVertexArrayObject, quarter: null }; return this.card;
  }
  /** The land's words with a cloud's shade in them, once they are translated: until then the plain ones draw. Those for rocks and lakes are asked for with the first such piece. */
  under(gl: WebGL2RenderingContext, name: Under): Program | undefined {
    const c = this.start(gl); if (name !== 'rock' && name !== 'rockPaper') return c.P[name];
    if (this.rocks === null) { const L = lakePrograms(); this.rocks = new Programs(gl, 'clouds over rocks', [['rock', [L.land[0], underClouds(L.land[1])]], ['rockPaper', [L.paper[0], mapUnderClouds(L.paper[1])]]]); } this.rocks.look(); return this.rocks.done[name];
  }
  /** BESIDE MUCH SHADE what is lit is held at nine tenths of itself: the inks were made for a land that is all in the sun, and pale gold beside deep blue goes to white. By how much cloud the map round one has; under a clear sky all of it. */
  private litBy(): number { const m = this.nearest(); if (m === null) return 1; let had = this.shares.get(m); if (had === undefined) { let n = 0; for (let o = 0; o < m.map.length; o += 64) if (m.map[o] + m.map[o + 3] > 0.5) n += 1; had = n / (m.map.length / 64); this.shares.set(m, had); } this.held += (1 - (1 - this.hold) * Math.min(1, had * 4) - this.held) * 0.1; return this.held; }
  private hold = 0.9;
  private readonly shares = new WeakMap<CloudMap, number>();
  /** (It goes over evenly, when another map lies there.) */
  private held = 1;
  /** What the land must be told for the clouds' shade on it (cloud-words.ts CLOUD_SHADE). */
  shades(gl: WebGL2RenderingContext, at: Program['at'], eye: Eye): void {
    const c = this.start(gl), by = -windOf((this.sky as Sky).drift), N = this.numbers, l = Math.sqrt(dot(eye.at, eye.at)); for (let k = 0; k < HALVES.length; k += 1) { const m = this.maps[k]; N.half[k] = m === null || !m.any ? 0 : 1 / HALVES[k]; N.lay[k] = this.shade[k].lay; if (m === null) continue; N.e.set(turned(m.e, by), k * 3); N.n.set(turned(m.n, by), k * 3); }
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, c.shade); gl.uniform1i(at.uCShade, 0); gl.uniform1f(at.uCLit, this.litBy()); /* (Number 0: the land's corners lie past the sixteen, round.ts CORNERS_AT; 4 is the lakes'.) */ gl.uniform3fv(at.uSE, N.e); gl.uniform3fv(at.uSN, N.n); gl.uniform4fv(at.uSHalf, N.half); gl.uniform4fv(at.uSLay, N.lay); gl.uniform3fv(at.uSEye, eye.at); gl.uniform4f(at.uSHow, l - RADIUS, l, eye.tall, eye.rest);
  }
  /** What a program that looks clouds up must be told (cloud-words.ts CLOUD_BODY). */
  hand(gl: WebGL2RenderingContext, at: Program['at'], eye: Eye): void {
    const c = this.start(gl), sky = this.sky as Sky, N = this.numbers, by = windOf(sky.drift), E = turned(eye.at, by), l = Math.sqrt(dot(eye.at, eye.at)); let top = 0, floor = 1e9;
    for (let k = 0; k < HALVES.length; k += 1) { const m = this.maps[k]; N.half[k] = m === null || !m.any ? 0 : 1 / HALVES[k]; N.lay[k] = this.lay[k]; if (m === null) continue; N.e.set(m.e, k * 3); N.n.set(m.n, k * 3); N.from[k * 2] = dot(E, m.e); N.from[k * 2 + 1] = dot(E, m.n); N.slab.set([m.floor, m.top, 255 * FREE_STEP[k]], k * 3); if (m.any) { top = Math.max(top, m.top); floor = Math.min(floor, m.floor); } }
    const long = HEAP * ROUND_IN; for (let k = 0; k < 3; k += 1) { N.eye[k] = E[k]; N.lump[k] = E[k] / long - Math.floor(E[k] / long); } const co = Math.cos(by), si = Math.sin(by); N.turn.set([co, 0, si, 0, 1, 0, -si, 0, co]); N.how.set([l - RADIUS, l, eye.tall, eye.cell]); N.shell.set([floor, top]);
    ([[gl.TEXTURE_2D_ARRAY, c.map, 'uCMap', 4], [gl.TEXTURE_3D, c.lump, 'uCLump', 6], [gl.TEXTURE_3D, c.free, 'uCFree', 7]] as const).forEach(([t, x, u, k]) => { gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(t, x); gl.uniform1i(at[u], k); }); gl.activeTexture(gl.TEXTURE0);
    gl.uniform3fv(at.uCE, N.e); gl.uniform3fv(at.uCN, N.n); gl.uniform2fv(at.uCFrom, N.from); gl.uniform4fv(at.uCHalf, N.half); gl.uniform4fv(at.uCLay, N.lay); gl.uniform3fv(at.uCSlab, N.slab); gl.uniform3fv(at.uCEye, N.eye); gl.uniform3fv(at.uCLumpAt, N.lump); gl.uniformMatrix3fv(at.uCTurn, false, N.turn); gl.uniform4fv(at.uCHow, N.how); gl.uniform2fv(at.uCShell, N.shell); gl.uniform1f(at.uCRest ?? null, eye.rest);
  }
  /** HOW DEEP IN A CLOUD a place is, as the card has it (cIn, its great lumps and the next two sizes): metres from the world's middle, true height. Told out of the maps that lie there, for who can't ask the card. */
  depth(X: number, Y: number, Z: number): number {
    if (this.sky === null) return -1; const by = windOf(this.sky.drift), [x, y, z] = turned([X, Y, Z], by), r = Math.sqrt(x * x + y * y + z * z); for (const m of this.maps) {
      if (m === null) continue; const half = HALVES[m.layer], u = (((x * m.e[0] + y * m.e[1] + z * m.e[2]) * RADIUS) / r / half + 1) * (MAP / 2) - 0.5, v = (((x * m.n[0] + y * m.n[1] + z * m.n[2]) * RADIUS) / r / half + 1) * (MAP / 2) - 0.5; if (Math.min(u, v) < 8 || Math.max(u, v) > MAP - 9) continue;
      const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, at = (k: number): number => { const o = (j * MAP + i) * 4 + k; return (m.map[o] * (1 - a) + m.map[o + 4] * a) * (1 - b) + (m.map[o + MAP * 4] * (1 - a) + m.map[o + MAP * 4 + 4] * a) * b; }, much = at(0) + at(3), h = (r - RADIUS - at(1)) / at(2); if (h <= 0 || h >= 1 || much <= NONE) return -0.3;
      const grown = 0.25 + 0.75 * Math.min(1, much * 1.25), high = Math.max(0, h / grown - 0.25), foot = Math.max(0, 1 - h / 0.07), less = 1 - much + THINS * high ** 1.5 + 0.5 * foot * foot * (3 - 2 * foot), step = (HEAP * ROUND_IN) / LUMP, P = [x, y, z].map((w) => w / step - 0.5), I = P.map(Math.floor), T = P.map((w, k) => w - I[k]), n = [0, 0, 0, 0]; for (let q = 0; q < 8; q += 1) { const w = (q & 1 ? T[0] : 1 - T[0]) * (q & 2 ? T[1] : 1 - T[1]) * (q & 4 ? T[2] : 1 - T[2]), o = ((((I[2] + (q >> 2)) & (LUMP - 1)) * LUMP + ((I[1] + ((q >> 1) & 1)) & (LUMP - 1))) * LUMP + ((I[0] + (q & 1)) & (LUMP - 1))) * 4; for (let k = 0; k < 4; k += 1) n[k] += w * (this.picture[o + k] / 255 - 0.5); }
      const all = 1.8 / 2.77, d = 0.5 + all * (n[0] + 0.64 * n[1]) - less; return Math.min(MOST - less, d + Math.min(all * (0.41 * n[2] + 0.262 * n[3]), Math.max(0, 1.5 * d + 0.18))); }
    return -1;
  }
  /** The crowns' (`crowns.ts` asks). */
  crown(gl: WebGL2RenderingContext, kind: 'crown' | 'clump'): Program | undefined { return this.start(gl).P[kind]; }
  /** The near things' words with a cloud's shade in them (`near.ts` asks), once they are translated. */
  near(gl: WebGL2RenderingContext, name: string): Program | undefined { return this.nearest() === null ? undefined : this.start(gl).P[`near ${name}`]; }
  /** The map whose shade lies round one's feet: the finest that has a cloud and holds the place, as the ground beside it is told (cloud-words.ts cloudLit), so that no tree stands in another light than the earth under it. */
  private nearest(): CloudMap | null { const { here } = this; for (let k = 0; k < HALVES.length; k += 1) { const m = this.maps[k]; if (m !== null && m.any && (k === HALVES.length - 1 || Math.max(Math.abs(dot(here, m.e)), Math.abs(dot(here, m.n))) * RADIUS < 0.88 * HALVES[k])) return m; } return null; }
  /** ...and what they must be told: where in that map's shade a place lies, which so near goes evenly with the place. `into`: from the world's axes to the frame they are told in. (cloud-words.ts NEAR_SHADE; the same sum as `cloudLit`.) */
  nearTell(gl: WebGL2RenderingContext, at: Program['at'], eye: Eye, into: (v: Three) => Three): void {
    const m = this.nearest(); if (m === null) return; const c = this.start(gl), k = m.layer, sun = this.seen, l = Math.sqrt(dot(eye.at, eye.at)), up: Three = [eye.at[0] / l, eye.at[1] / l, eye.at[2] / l], by = -windOf((this.sky as Sky).drift), e = turned(m.e, by), n = turned(m.n, by), high = l - RADIUS, half = HALVES[k];
    const q = (x: number, y: number, z: number): [number, number] => { const X = eye.at[0] + x, Y = eye.at[1] + y, Z = eye.at[2] + z, r = Math.sqrt(X * X + Y * Y + Z * Z), far = (SHADE_AT - (r - RADIUS)) / Math.max(0.03, (X * sun[0] + Y * sun[1] + Z * sun[2]) / r), a = (X / r) * RADIUS + sun[0] * far, b = (Y / r) * RADIUS + sun[1] * far, d = (Z / r) * RADIUS + sun[2] * far, w = RADIUS / Math.sqrt(a * a + b * b + d * d); return [((a * e[0] + b * e[1] + d * e[2]) * w) / half, ((a * n[0] + b * n[1] + d * n[2]) * w) / half]; };
    // (How it goes with a metre along each of the world's axes, over a hundred of them; then in their own frame, which is square to these.)
    const o = q(0, 0, 0), ways = ([[100, 0, 0], [0, 100, 0], [0, 0, 100]] as const).map(([x, y, z]) => { const p = q(x, y, z); return [(p[0] - o[0]) / 100, (p[1] - o[1]) / 100]; }), own = [into([1, 0, 0]), into([0, 1, 0]), into([0, 0, 1])], out = this.numbers.near; out[0] = o[0] * 0.5 + 0.5; out[1] = o[1] * 0.5 + 0.5;
    for (let a = 0; a < 3; a += 1) for (let v = 0; v < 2; v += 1) out[2 + a * 2 + v] = 0.5 * (own[0][a] * ways[0][v] + own[1][a] * ways[1][v] + own[2][a] * ways[2][v]);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, dot(up, sun) < 0.03 ? null : c.shade); gl.uniform1i(at.uCShade, 0); gl.uniform1f(at.uCLit, this.litBy()); gl.uniform2fv(at.uCNear, out); gl.uniform2f(at.uCNearH, high, this.shade[k].lay);
  }
  /** Light, air and how finely it is looked, for a cloud's cells. */
  private light(gl: WebGL2RenderingContext, at: Program['at'], look: Lit, up: number): void {
    const N = this.numbers, t = Math.min(1, Math.max(0, (up - 6000) / 8000)); gl.uniform1f(at.uFine, this.knobs.fine * (1 + Math.min(1, Math.max(0, Math.log(Math.max(1, up) / 8e3) / Math.log(12))))); gl.uniform1i(at.uLooks, Math.round(this.knobs.near + (this.knobs.far - this.knobs.near) * t + 24 * Math.min(1, Math.max(0, Math.log10(Math.max(1, up)) - 5)))); const inks = cloudInks(look.sunInk, look.skyInk);
    gl.uniform3fv(at.uSun, look.sun); for (let k = 0; k < 12; k += 1) N.cloud[k] = inks[k] * (k < 3 ? 1 + (AFAR[k] - 1) * Math.min(1, Math.max(0, Math.log(Math.max(1, up) / 1e4) / Math.log(11))) : 1); gl.uniform3fv(at.uCloud, N.cloud); gl.uniform3fv(at.uThere, look.there); gl.uniform3fv(at.uRound, look.round); gl.uniform4fv(at.uAirClean, look.air.uAirClean); gl.uniform4fv(at.uAirLow, look.air.uAirLow); gl.uniform2fv(at.uAirBend, look.air.uAirBend);
  }
  private see(gl: WebGL2RenderingContext, at: Program['at'], eye: Eye, lens: readonly [number, number]): void { gl.uniform4f(at.uSee, (eye.w * eye.cell) / 2, (eye.h * eye.cell) / 2, lens[0], lens[1]); gl.uniformMatrix3fv(at.uWay, false, waysOf(eye)); }
  /** The clouds into what is bound, with their depth, before the land: what they hide is then never worked out. */
  draw(gl: WebGL2RenderingContext, eye: Eye, look: Lit, lens: readonly [number, number], into: WebGLFramebuffer | null): void {
    if (!this.any) return; const c = this.start(gl), up = eye.up ?? Math.sqrt(dot(eye.at, eye.at)) - RADIUS, kept = this.knobs.dome && up < DOME_UP && c.programs.has(DOMED) && this.keep(gl, c, eye, look, into); const two = !kept && up >= this.knobs.two; if (!kept) this.ahead(gl, c, eye, into, two ? look : null);
    const { p, at } = kept && c.sky !== null ? c.P.domeLay : two ? c.P.rest : c.P.look; gl.useProgram(p); gl.bindVertexArray(c.none); this.see(gl, at, eye, lens);
    if (kept && c.sky !== null) { gl.uniformMatrix3fv(at.uDome, false, this.tiles.frame); ([[c.sky.ink, 'uSky'], [c.sky.far, 'uFar']] as const).forEach(([t, u], k) => { gl.activeTexture(gl.TEXTURE4 + k); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(at[u], 4 + k); }); gl.activeTexture(gl.TEXTURE0); }
    else { this.hand(gl, at, eye); gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, (c.blocks as { t: WebGLTexture }).t); gl.uniform1i(at.uAhead, 5); if (two) { gl.activeTexture(gl.TEXTURE8); gl.bindTexture(gl.TEXTURE_2D, (c.quarter as { t: WebGLTexture }).t); gl.uniform1i(at.uFirst, 8); } gl.activeTexture(gl.TEXTURE0); this.light(gl, at, look, up); }
    gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindVertexArray(null); if (kept || two) { gl.activeTexture(two ? gl.TEXTURE8 : gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, null); } this.clear(gl);
  }
  /** Of the kept sky: the frame it was begun in; where each tile looks, where the eye was when it was made, and when that was (-1: not made). `made`: how many tiles this picture made. */
  readonly tiles = { frame: new Float32Array(9), way: new Float32Array(TILES * TILES * 3), from: new Float64Array(TILES * TILES * 3), at: new Int32Array(TILES * TILES).fill(-1), now: 0, made: 0, light: '' };
  /**
   * THE SKY OVER SOMEBODY ON THE GROUND, kept by direction. Clouds change slowly and are far: what comes into sight is made at once, so nothing is ever missing however fast one turns; of the rest each picture makes a few tiles anew, the oldest first, so the whole
   * view is new every eighth picture or so. A tile looked at from more than NEAR_BY metres away is made anew too. False: one moves too fast for it (a fall), and the sky is drawn as it is seen.
   */
  private keep(gl: WebGL2RenderingContext, c: NonNullable<Clouds['card']>, eye: Eye, look: Lit, into: WebGLFramebuffer | null): boolean {
    const T = this.tiles, many = TILES * TILES, l = Math.sqrt(dot(eye.at, eye.at)), up: Three = [eye.at[0] / l, eye.at[1] / l, eye.at[2] / l], sun = look.sun, light = `${sun[0].toFixed(3)} ${sun[1].toFixed(3)} ${sun[2].toFixed(3)} ${look.skyInk[0].toFixed(3)} ${look.sunInk[0].toFixed(3)} ${look.there[0].toFixed(3)}`; const far = Math.min(...this.maps.slice(1).map((m) => (m === null || !m.any ? 1e9 : m.floor))); if (this.maps[0] === null || l - RADIUS > Math.min(far + HALVES[0] * 0.045, this.maps[0].any ? this.maps[0].floor : 1e9)) return false; /* (Those near by hang over one. What lies past the nearest map may lie lower, by as much as this sky goes down under the skyline there.) */
    if (c.sky === null) this.skyStores(gl, c);
    const F = T.frame, store = c.sky as NonNullable<typeof c.sky>; if (T.light === '' || F[6] * up[0] + F[7] * up[1] + F[8] * up[2] < 1 - 1e-8) { const [e, n] = across(up); F.set([...e, ...n, ...up]); T.at.fill(-1); for (let k = 0; k < many; k += 1) { const w = domeWay(((k % TILES) + 0.5) / TILES, (Math.floor(k / TILES) + 0.5) / TILES); for (let q = 0; q < 3; q += 1) T.way[k * 3 + q] = e[q] * w[0] + n[q] * w[1] + up[q] * w[2]; } }
    if (T.light !== light) { T.at.fill(-1); T.light = light; } T.now += 1;
    // Which are in sight, and of them which can't wait.
    const { right: R, down: D, ahead: H } = eye, hx = (eye.w * eye.cell) / 2, hy = (eye.h * eye.cell) / 2, cx = Math.hypot(1, hx), cy = Math.hypot(1, hy), wide = 0.115, here = turned(eye.at, windOf((this.sky as Sky).drift)), /* (told in the clouds' own air, so the wind counts as going does) */ want: number[] = [], rest: number[] = []; let gone = 0;
    for (let k = 0; k < many; k += 1) { const o = k * 3, w = [T.way[o], T.way[o + 1], T.way[o + 2]], z = dot(w, H), x = Math.abs(dot(w, R)), y = Math.abs(dot(w, D)); if (z < -wide || x - z * hx > wide * cx || y - z * hy > wide * cy) continue; if (T.at[k] < 0) { want.push(k); continue; } if (Math.hypot(here[0] - T.from[o], here[1] - T.from[o + 1], here[2] - T.from[o + 2]) > NEAR_BY) { want.push(k); gone += 1; } else rest.push(k); }
    if (gone > 24) { T.at.fill(-1); this.falls = 30; } if (this.falls > 0) { this.falls -= 1; return false; }
    rest.sort((a, b) => T.at[a] - T.at[b]); for (let k = 0; k < rest.length && want.length < TILES_A_PICTURE; k += 1) want.push(rest[k]); T.made = want.length; if (want.length === 0) return true;
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.colorMask(true, true, true, true); gl.bindVertexArray(c.none); gl.enable(gl.SCISSOR_TEST); const each = (side: number): void => { const s = side / TILES; for (const k of want) { gl.scissor((k % TILES) * s, Math.floor(k / TILES) * s, s, s); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3); } }, cell = Math.sqrt((2 * Math.PI * (1 + DOME_LOW)) / (DOME * DOME)), seen = { ...eye, cell };
    { const { p, at } = c.P.domeAhead; gl.bindFramebuffer(gl.FRAMEBUFFER, store.bf); gl.viewport(0, 0, DOME / BLOCK, DOME / BLOCK); gl.useProgram(p); this.hand(gl, at, seen); gl.uniformMatrix3fv(at.uDome, false, F); each(DOME / BLOCK); }
    { const { p, at } = c.P.domeLook; gl.bindFramebuffer(gl.FRAMEBUFFER, store.f); gl.viewport(0, 0, DOME, DOME); gl.useProgram(p); this.hand(gl, at, seen); this.light(gl, at, look, 0); gl.uniformMatrix3fv(at.uDome, false, F); gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, store.blocks); gl.uniform1i(at.uAhead, 5); gl.activeTexture(gl.TEXTURE0); each(DOME); }
    gl.disable(gl.SCISSOR_TEST); for (const k of want) { T.at[k] = T.now; for (let q = 0; q < 3; q += 1) T.from[k * 3 + q] = here[q]; } this.clear(gl); gl.bindFramebuffer(gl.FRAMEBUFFER, into); gl.viewport(0, 0, eye.w, eye.h); return true;
  }
  /** Where the kept sky lies on the card. */
  private skyStores(gl: WebGL2RenderingContext, c: NonNullable<Clouds['card']>): void {
    const tex = (format: number, w: number): WebGLTexture => { const t = gl.createTexture() as WebGLTexture; gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, format, w, w); for (const q of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, q, gl.NEAREST); gl.bindTexture(gl.TEXTURE_2D, null); return t; };
    const frame = (...t: WebGLTexture[]): WebGLFramebuffer => { const f = gl.createFramebuffer() as WebGLFramebuffer; gl.bindFramebuffer(gl.FRAMEBUFFER, f); t.forEach((x, k) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + k, gl.TEXTURE_2D, x, 0)); gl.drawBuffers(t.map((_, k) => gl.COLOR_ATTACHMENT0 + k)); return f; };
    const ink = tex(gl.RGBA8, DOME), far = tex(gl.R32F, DOME), blocks = tex(gl.RG32F, DOME / BLOCK); c.sky = { ink, far, blocks, f: frame(ink, far), bf: frame(blocks), warm: 0 }; this.tiles.at.fill(-1); this.tiles.light = '';
  }
  /** THE KEPT SKY IS MADE READY WHILE ONE STILL FALLS, a step a picture: its stores, then each of its programs draws one cell of nothing (a card may put a program together only when it is first drawn with). So under the clouds the first picture of it costs what the sky as it is seen costs, and no more. */
  private warm(gl: WebGL2RenderingContext, c: NonNullable<Clouds['card']>, eye: Eye): void {
    if (this.job !== null || !c.laid || !this.knobs.dome || (eye.up ?? 0) > WARM_UNDER || !c.programs.has(DOMED) || (c.sky !== null && c.sky.warm >= DOMED.length)) return; if (c.sky === null) { this.skyStores(gl, c); return; }
    const S = c.sky, name = DOMED[S.warm], { p, at } = c.P[name]; S.warm += 1; gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.bindVertexArray(c.none); gl.bindFramebuffer(gl.FRAMEBUFFER, name === 'domeLook' ? S.f : S.bf); gl.viewport(0, 0, 1, 1); gl.useProgram(p);
    if (name === 'domeLay') ([[S.ink, 'uSky'], [S.far, 'uFar']] as const).forEach(([t, u], k) => { gl.activeTexture(gl.TEXTURE4 + k); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(at[u], 4 + k); }); else { this.hand(gl, at, eye); if (name === 'domeLook') { gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, S.blocks); gl.uniform1i(at.uAhead, 5); } }
    gl.drawArrays(gl.TRIANGLES, 0, 3); gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, null); gl.bindVertexArray(null); this.clear(gl);
  }
  /** For so many pictures more the sky isn't kept. */
  private falls = 0;
  /** A picture of so many cells, made anew where it was another size. */
  private cells(gl: WebGL2RenderingContext, had: Cells | null, w: number, h: number): Cells {
    if (had !== null && had.w === w && had.h === h) return had; if (had !== null) { gl.deleteTexture(had.t); gl.deleteFramebuffer(had.f); } const t = gl.createTexture() as WebGLTexture, f = gl.createFramebuffer() as WebGLFramebuffer;
    gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RG32F, w, h); for (const q of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, q, gl.NEAREST); gl.bindTexture(gl.TEXTURE_2D, null); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { w, h, t, f };
  }
  /** One look for each block of cells: from where to where it may meet a cloud. `lit`: and then one cell in four found and lit, for the others to begin with. */
  private ahead(gl: WebGL2RenderingContext, c: NonNullable<Clouds['card']>, eye: Eye, into: WebGLFramebuffer | null, lit: Lit | null): void {
    const w = Math.ceil(eye.w / BLOCK), h = Math.ceil(eye.h / BLOCK), B = (c.blocks = this.cells(gl, c.blocks, w, h)); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.bindVertexArray(c.none);
    { const { p, at } = c.P.ahead; gl.bindFramebuffer(gl.FRAMEBUFFER, B.f); gl.viewport(0, 0, w, h); gl.useProgram(p); this.hand(gl, at, eye); this.see(gl, at, eye, [0, 0]); gl.uniform2f(at.uGrown, (w * BLOCK) / eye.w, (h * BLOCK) / eye.h); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    if (lit !== null) { const { p, at } = c.P.first, Q = (c.quarter = this.cells(gl, c.quarter, Math.ceil(eye.w / 2), Math.ceil(eye.h / 2))); gl.bindFramebuffer(gl.FRAMEBUFFER, Q.f); gl.viewport(0, 0, Q.w, Q.h); gl.colorMask(true, true, true, true); gl.clearColor(-1, -1, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.useProgram(p); this.see(gl, at, eye, [0, 0]); this.hand(gl, at, eye); gl.uniform2f(at.uWide, eye.w, eye.h); gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, B.t); gl.uniform1i(at.uAhead, 5); gl.activeTexture(gl.TEXTURE0); this.light(gl, at, lit, eye.up ?? 0); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, into); gl.viewport(0, 0, eye.w, eye.h);
  }
  clear(gl: WebGL2RenderingContext): void { for (const [t, k] of [[gl.TEXTURE_2D, 5], [gl.TEXTURE_2D_ARRAY, 4], [gl.TEXTURE_2D_ARRAY, 0], [gl.TEXTURE_3D, 6], [gl.TEXTURE_3D, 7]] as const) { gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(t, null); } gl.activeTexture(gl.TEXTURE0); }
}
