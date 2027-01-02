/**
 * THE LAND'S RECORD, FROM ABOVE (docs/lanes/record-alive/BRIEF.md, 2): what lies on the whole ball, for levels 0 and 1 (100 and 25 km a sample), told without growing COUNTRY. It was the sum of all 1,536 COUNTRY pieces; now the
 * coarsest level says it by itself, and every level under it is dealt from it (`shares.ts`).
 *
 * WHAT IT READS. The whole world's grown land, its climate, the law of life, and the ball's REGION pieces (`pieces.ts`, level 1's own land, 96 of them and none where all is sea: a tenth of what COUNTRY costs). WORLD alone (133 km a cell) isn't
 * enough: who lives in a place hangs on how high it stands over its water, and at 133 km there are no valleys; told from WORLD by the same way two worlds were off in 8 and 9 of 100, near twice as much as from REGION. The great rivers aren't on it either.
 *
 * HOW. At every sample of level 1: its height, by REGION's and by the hills COUNTRY will lay on it (the same noise, asked at the same place); then eight times the law of life, for the eighths of its ground from the lowest by the water to the
 * highest: how high each stands over its water, how high and how steep, was MEASURED on grown COUNTRY (`above-table.ts`), by what REGION says of the place. Level 0 is the sum of level 1. Its land and sea is COUNTRY's own coast, asked where the
 * coast is.
 *
 * Plain sums, no page. The same whatever is asked first: a face hangs on the world and on nothing asked before (`FACES` only spares telling it twice).
 */
import { snoise } from '../noise';
import { facePoint } from '../tiles';
import { ABOVE, GUESS, LEANS } from './above-table';
import { CORE, EDGE as MARGIN, KEEPS, ON, SIZE, nameOf, netAt, onFace, onNet, pieceAt, faceIn } from './ball';
import { riversOf } from './deep';
import { DX, DY } from './grid';
import { smooth, strawOf, whiteWithin } from './leads';
import { STANDS, needleOf } from './stands';
import { lives, type Water } from './life';
import { UPS, pieceSteps, whole, type Land, type Piece, type WorldLand } from './pieces';
import { SKY, hillsAt, ownHeight, rangeOf, skyAt } from './rough';
import { ALL_OUTRIGHT, K, LAND_KINDS as Q, REACH, WIDE, deal, first, leadsOfParts, toldNothing, type Told } from './shares';

/** Level 1's samples along a whole face. */
export const GRID = 512;
const CELLS = GRID * GRID;
const METRES = 6100;
/** A sample of COUNTRY, metres. */
const STEP = (2 / 2048) * 6.371e6;

/* ---- As the first level to say has it (Temp/land-record/record.cjs, `firstParts`): patches of soil that COUNTRY can hold, how much of the raggedness it can't, and which kind of ground each life is. */
const PATCHES = [150, 64, 27, 11.5, 4.9, 2.1, 0.9, 0.38, 0.16, 0.07].map((km, o) => ({ f: 6371 / km, amp: 0.3 * 0.8 ** o, there: smooth(3, 7, (km * 1000) / STEP), o }));
const HELD = PATCHES.filter((v) => v.there > 0);
const SOFT = 0.035 + 0.55 * Math.sqrt(PATCHES.reduce((n, v) => n + (v.amp * (1 - v.there)) ** 2, 0));
const GROUND: Readonly<Record<string, number>> = { TUNDRA: K.MOSS, WETLAND: K.MARSH, COLD_DESERT: K.CRUST, HOT_DESERT: K.SAND };
/* ---- As rough.ts has it, for the hills COUNTRY lays on REGION's land. */
const STRONG = 0.32, STRONG_RANGE = 1.1, RIBS = 0.05, RIBS_RANGE = 0.15, SUNK = 0.14;

/** One face as level 1 has it, GRID by GRID: how much of each land kind (LAND_KINDS a sample, of 65,535), the kind of water that fills a sample (0: land), and its middle height (metres; a by-product, no record hangs on it). */
export type FaceAbove = { parts: Uint16Array; water: Uint8Array; h: Float32Array };
/** What the measured sums are read by: the height (heights), how high over its water by REGION, how high over the nearest that COUNTRY would call a stream, how much of a range, its own water and the most hard by (logarithms), how steep and how hollow it lies among its neighbours. */
export type ShapeAbove = { h: Float32Array; up: Float32Array; over: Float32Array; range: Float32Array; own: Float32Array; runs: Float32Array; steep: Float32Array; round: Float32Array; water: Uint8Array };

/** Where level 1's sample (x, y) of a whole face lies: in the middle of its sixteen. */
const place = (f: number, x: number, y: number, P: Float64Array): void => facePoint(f, -1 + (4 * x - 0.5) / 1024, -1 + (4 * y - 0.5) / 1024, P);

/** The REGION pieces that face `f` is told from, by name: all but those where the whole world's land, and its own before the rain, is deep sea right through. Grow them first, in any order, by any thread; what is missing is grown when the face is told. */
export function regionsAbove(land: Land, f: number): number[] {
  const world = land.world as WorldLand, P = new Float64Array(3), out: number[] = [];
  for (let j = 0; j < 4; j += 1) for (let i = 0; i < 4; i += 1) {
    let any = false;
    for (let y = -4; y <= CORE + 4 && !any; y += 4) for (let x = -4; x <= CORE + 4 && !any; x += 4) { facePoint(f, -1 + (i + x / CORE) / 2, -1 + (j + y / CORE) / 2, P); netAt(P[0], P[1], P[2]); any = onNet(world.h) > -0.02 || onNet(world.own) > -0.07; }
    if (any) out.push(nameOf(1, f, i, j));
  }
  return out;
}

/** COUNTRY calls it a stream from so much water (`pieces.ts`: 390 over a sample's size squared), here in radians squared. */
const STREAM = 390 * (2.35e-4 * 2.35e-4);
/** How high each sample of a REGION piece stands over the stream its water comes to; where that lies outside the piece, by REGION's own word. */
function overStreams(p: Piece): Float32Array {
  const n = KEEPS * KEEPS, foot = new Float32Array(n).fill(NaN), way = new Int32Array(n);
  for (let s = 0; s < n; s += 1) {
    let c = s, many = 0, at = 0;
    for (;;) {
      if (!Number.isNaN(foot[c])) { at = foot[c]; break; }
      const h = Math.max(0, p.h[c]), d = p.rec[c]; if (p.h[c] <= 0 || p.area[c] >= STREAM) { at = foot[c] = h; break; }
      const x = d === 8 ? -1 : (c % KEEPS) + DX[d], y = d === 8 ? -1 : Math.floor(c / KEEPS) + DY[d]; if (x < 0 || y < 0 || x >= KEEPS || y >= KEEPS) { at = foot[c] = h - p.up[c] / UPS; break; }
      way[many] = c; many += 1; c = y * KEEPS + x;
    }
    for (let k = 0; k < many; k += 1) foot[way[k]] = at;
  }
  for (let c = 0; c < n; c += 1) foot[c] = Math.max(0, p.h[c] - foot[c]);
  return foot;
}

/** So near the sea's height COUNTRY's own coast is asked for; and so near its shore, at every second of COUNTRY's samples, as COUNTRY itself asks. */
const COAST = 0.008;
const SHORE = 0.004;
/** The lie of a face's land. `leans`: `LEANS`, or nothing while it is being measured. */
export function shapeAbove(land: Land, f: number, leans: readonly number[] = LEANS): ShapeAbove {
  const w = land.w, world = land.world as WorldLand, P = new Float64Array(3), field = (): Float32Array => new Float32Array(CELLS);
  const out: ShapeAbove = { h: field(), up: field(), over: field(), range: field(), own: field(), runs: field(), steep: field(), round: field(), water: new Uint8Array(CELLS) }, { h, water } = out;
  const names = new Set(regionsAbove(land, f)); for (const n of names) if (!land.kept.has(n)) whole(pieceSteps(land, n));
  // (The world's own coast at every second sample of COUNTRY, three rows of it kept: neighbours ask for the same.)
  const LONG = 2 * GRID + 2, seen = new Float32Array(LONG * 3), rows = [-9, -9, -9];
  const even = (i: number, j: number): number => {
    const r = j % 3; if (rows[r] !== j) { rows[r] = j; seen.fill(NaN, r * LONG, (r + 1) * LONG); }
    const k = r * LONG + i; if (Number.isNaN(seen[k])) { facePoint(f, -1 + (2 * i - 2) / 1024, -1 + (2 * j - 2) / 1024, P); const v = ownHeight(w, P[0], P[1], P[2], SIZE[2]); seen[k] = v > 0 ? Math.max(v * 0.5, 1e-4) : v; }
    return seen[k];
  };
  /** Whether most of a sample's sixteen are land on COUNTRY's own coast. */
  const isLand = (x: number, y: number): boolean => {
    place(f, x, y, P); const own = ownHeight(w, P[0], P[1], P[2], SIZE[2]); if (Math.abs(own) >= SHORE) return own > 0;
    let dry = 0; for (let v = 0; v < 4; v += 1) for (let u = 0; u < 4; u += 1) { const a = 2 * x + (u >> 1), b = 2 * y + (v >> 1), s = u & 1, t = v & 1; if (even(a, b) + (s ? even(a + 1, b) : 0) + (t ? even(a, b + 1) : 0) + (s && t ? even(a + 1, b + 1) : 0) > 0) dry += 1; }
    return dry > 7;
  };
  for (let J = 0; J < 4; J += 1) for (let I = 0; I < 4; I += 1) {
    const name = nameOf(1, f, I, J);
    if (!names.has(name)) { for (let y = 0; y < CORE; y += 1) { const o = (J * CORE + y) * GRID + I * CORE; water.fill(K.SEA, o, o + CORE); h.fill(-1, o, o + CORE); } continue; }
    const p = land.kept.get(name) as Piece, H = p.h, U = p.up, over = overStreams(p);
    for (let y = 0; y < CORE; y += 1) for (let x = 0; x < CORE; x += 1) {
      // (A sample's sixteen have their middle an eighth of a REGION sample before its place.)
      const c = (y + MARGIN - 1) * KEEPS + x + MARGIN - 1, m = c + KEEPS + 1, X = I * CORE + x, Y = J * CORE + y, o = Y * GRID + X;
      const g = (H[c] * 0.125 + H[c + 1] * 0.875) * 0.125 + (H[m - 1] * 0.125 + H[m] * 0.875) * 0.875, sea = H[m] <= 0, near = Math.abs(g) < COAST || H[m - 2 * KEEPS] <= 0 !== sea || H[m + 2 * KEEPS] <= 0 !== sea || H[m - 2] <= 0 !== sea || H[m + 2] <= 0 !== sea;
      if (!(near ? isLand(X, Y) : g > 0)) { water[o] = K.SEA; h[o] = Math.min(g, -1e-4); continue; }
      place(f, X, Y, P); netAt(P[0], P[1], P[2]); const range = rangeOf(onNet(world.crest)), up = ((U[c] * 0.125 + U[c + 1] * 0.875) * 0.125 + (U[m - 1] * 0.125 + U[m] * 0.875) * 0.875) / UPS, low = Math.max(1e-4, g), fall = Math.hypot(H[m + 1] - H[m - 1], H[m + KEEPS] - H[m - KEEPS]) / 8;
      h[o] = Math.max(1e-4, low + hillsAt(w, P[0], P[1], P[2], 2, SIZE[2], low, up, STRONG + (STRONG_RANGE - STRONG) * range, fall * (RIBS + (RIBS_RANGE - RIBS) * range), SUNK * range));
      out.up[o] = up; out.range[o] = range;
      let most = 0, sum = 0; for (let b = -KEEPS; b <= KEEPS; b += KEEPS) for (let a = -1; a <= 1; a += 1) { most = Math.max(most, p.area[m + b + a]); sum += over[m + b + a]; }
      out.runs[o] = Math.log(most * 1e5 + 1e-3); out.own[o] = Math.log(p.area[m] * 1e5 + 1e-3); out.over[o] = sum / 9;
    }
  }
  for (let y = 0; y < GRID; y += 1) for (let x = 0; x < GRID; x += 1) {
    const o = y * GRID + x; if (water[o] !== 0) continue;
    const a = Math.max(0, h[x < GRID - 1 ? o + 1 : o]), b = Math.max(0, h[x > 0 ? o - 1 : o]), c = Math.max(0, h[y < GRID - 1 ? o + GRID : o]), d = Math.max(0, h[y > 0 ? o - GRID : o]);
    out.steep[o] = Math.hypot(a - b, c - d) / 2; out.round[o] = (a + b + c + d) / 4 - h[o];
  }
  for (let o = 0; o < CELLS; o += 1) if (water[o] === 0) h[o] = Math.max(1e-4, h[o] + leans[0] + leans[1] * h[o] + out.round[o] * (leans[2] + leans[3] * out.range[o]) + out.range[o] * (leans[4] + leans[5] * out.runs[o]));
  return out;
}

/** HOW MUCH OF A PLACE LIES LOW by its water, 0 to 1, as REGION lets one guess it: seven things it says of the place, each with nine numbers between which it is read (`GUESS`, measured), all added up. In this order: how high over its water, over the nearest stream, its height, how steep it lies (heights a sample of level 1), its rain, its own water, the most water hard by. */
export const ASKS: readonly (readonly number[])[] = [[0, 0.0005, 0.004, 0.012, 0.027, 0.055, 0.11, 0.22, 0.45], [0, 0.0005, 0.0025, 0.007, 0.015, 0.03, 0.06, 0.13, 0.28], [0, 0.005, 0.015, 0.035, 0.07, 0.13, 0.24, 0.42, 0.75], [0, 0.0008, 0.0022, 0.0045, 0.008, 0.014, 0.025, 0.05, 0.1], [0, 0.02, 0.06, 0.12, 0.2, 0.32, 0.48, 0.7, 0.95], [-3.7, -2.5, -1.8, -1.2, -0.7, -0.1, 0.6, 1.6, 4.5], [-3, -1.3, -0.6, 0, 0.6, 1.2, 1.9, 4, 6.5]];
/** For each of the seven the place among its numbers: into `to` (k, and how far on to the next). */
export function asksAbove(shape: ShapeAbove, o: number, wet: number, to: Float64Array): void {
  for (let n = 0; n < ASKS.length; n += 1) {
    const A = ASKS[n], v = n === 0 ? shape.up[o] : n === 1 ? shape.over[o] : n === 2 ? shape.h[o] : n === 3 ? shape.steep[o] : n === 4 ? wet : n === 5 ? shape.own[o] : shape.runs[o];
    let k = 0; while (k < A.length - 2 && v > A[k + 1]) k += 1; to[n] = k + Math.min(1, Math.max(0, (v - A[k]) / (A[k + 1] - A[k])));
  }
}
const ASKED = new Float64Array(ASKS.length);
export function lowAbove(shape: ShapeAbove, o: number, wet: number, guess: ArrayLike<number> = GUESS): number {
  asksAbove(shape, o, wet, ASKED); let sum = 0; for (let n = 0; n < ASKS.length; n += 1) { const k = Math.min(ASKS[n].length - 2, Math.floor(ASKED[n])), t = ASKED[n] - k, a = n * ASKS[0].length + k; sum += guess[a] * (1 - t) + guess[a + 1] * t; }
  return sum;
}
/** THE MEASURED SUMS are read by how much of a place lies low, its height, how steep it lies and how much it rains there; each by the nearest of these. */
export const KNOTS: readonly (readonly number[])[] = [[0, 0.06, 0.13, 0.22, 0.32, 0.42, 0.54, 0.66, 0.78, 0.9], [0, 0.03, 0.15], [0, 0.008, 0.03, 0.07], [0, 0.08, 0.2, 0.45]];
/** Each bin: eight times (an eighth of the ground each, by how high it stands over its water, the lowest first) that height (255: that or more), how much higher than the sample's middle it is, both in metres, and how steep, in ten thousandths; then how much of the ground is bare rock, bare soil, and a great river's flat, in ten thousandths. */
export const EIGHTHS = 8;
export const TELLS = 3 * EIGHTHS + 3;
const nearest = (A: readonly number[], v: number): number => { let k = 0; while (k < A.length - 1 && v > (A[k] + A[k + 1]) / 2) k += 1; return k; };
/** The line of the table a place reads: the bin it is nearest to. (Read evenly between its bins, a stream's bank and a ridge made two slopes, and a twentieth of the low ground was lost.) */
export const binAbove = (low: number, h: number, steep: number, wet: number): number => ((nearest(KNOTS[3], wet) * KNOTS[2].length + nearest(KNOTS[2], steep)) * KNOTS[1].length + nearest(KNOTS[1], h)) * KNOTS[0].length + nearest(KNOTS[0], low);

const LOW: Water = { stream: 1, lake: 0, sea: 0, up: 0, run: () => 1, fp: 2 / 2048 };
const ONE = new Float64Array(Q);
/** How cold a place may be for a patch of soil to tell whether snow stays on it. */
const SNOWS = 3;
/** What lies on one eighth of a sample's ground, added to `ONE` (record.cjs `firstParts`, for one height, one slope). `b`: how much of it is rock and bare soil, `river` a great river's flat. */
function lay(who: string, heat: number, rain: number, up: number, g: number, patch: number, bRock: number, bSoil: number, river: number): void {
  const grassy = who === 'GRASS' || who === 'SAVANNA', white = heat > SNOWS + 5 ? 0 : whiteWithin(-9 + 5 * patch - heat, g, STEP), rock = bRock * (1 - 0.7 * white);
  const snow = white * (1 - 0.3 * rock), stone = (1 - snow) * rock, soil = (1 - snow - stone) * bSoil * (1 - white); let left = 1 - snow - stone - soil;
  ONE[K.SNOW] += snow; ONE[K.ROCK] += stone; ONE[K.SOIL] += soil;
  if (grassy) { const straw = left * strawOf(rain, heat); ONE[K.STRAW] += straw; left -= straw; }
  const all = GROUND[who]; if (all !== undefined) { ONE[all] += left; return; }
  const marsh = left * 0.03 * river; ONE[K.MARSH] += marsh; left -= marsh;
  const likes = (grassy ? -0.17 : 0.11) + 0.5 * smooth(0.05, 0.4, g) + 0.12 * (1 - smooth(1, 26, up)) * (1 - smooth(0.02, 0.1, g)) + patch, wood = left * smooth(-SOFT, SOFT, likes) * (1 - river), needle = STANDS.on ? needleOf(heat, patch) : who === 'BOREAL' ? 1 : grassy ? 1 - smooth(6, 8, heat) : 0;
  ONE[K.NEEDLE] += wood * needle; ONE[K.BROAD] += wood * (1 - needle); ONE[K.MEADOW] += left - wood;
}

/** A FACE TOLD, by itself: nothing of the other five is asked, so six threads can tell six. (`table`, `leans`, `guess`, `shape`: for measuring only.) */
export function tellFace(land: Land, f: number, table: ArrayLike<number> = ABOVE, leans: readonly number[] = LEANS, guess: ArrayLike<number> = GUESS, shape: ShapeAbove = shapeAbove(land, f, leans)): FaceAbove {
  const { w } = land, { water } = shape, P = new Float64Array(3), parts = new Uint16Array(CELLS * Q), h = new Float32Array(CELLS);
  // (Warmth and rain change slowly: at every second sample, as COUNTRY's record asks them.)
  const S = GRID / 2 + 1, heat = new Float32Array(S * S), rain = new Float32Array(S * S);
  for (let y = 0; y < S; y += 1) for (let x = 0; x < S; x += 1) { facePoint(f, -1 + (4 * x) / GRID, -1 + (4 * y) / GRID, P); skyAt(w, P[0], P[1], P[2]); heat[y * S + x] = SKY[0]; rain[y * S + x] = SKY[1]; }
  const times = ((1e-4 * 0.2454) / 0.19583) * (w.eight ? 3 : 1);
  const WHO: string[] = new Array(EIGHTHS), B = new Float64Array(EIGHTHS), { hillNoise } = w;
  for (let y = 0; y < GRID; y += 1) for (let x = 0; x < GRID; x += 1) {
    const o = y * GRID + x, tall = shape.h[o] * METRES; h[o] = tall; if (water[o] !== 0) continue;
    place(f, x, y, P); const px = P[0], py = P[1], pz = P[2], u = Math.max(0, x / 2 - 0.0625), v = Math.max(0, y / 2 - 0.0625), c = Math.floor(u), r = Math.floor(v), s = u - c, t = v - r, k = r * S + c;
    const warm = (heat[k] * (1 - s) + heat[k + 1] * s) * (1 - t) + (heat[k + S] * (1 - s) + heat[k + S + 1] * s) * t, wet = (rain[k] * (1 - s) + rain[k + 1] * s) * (1 - t) + (rain[k + S] * (1 - s) + rain[k + S + 1] * s) * t;
    const at = binAbove(lowAbove(shape, o, wet, guess), shape.h[o], shape.steep[o], wet) * TELLS; let asks = false;
    for (let n = 0; n < EIGHTHS; n += 1) B[n] = warm - 0.0065 * Math.max(0, tall + table[at + n * 3 + 1]);
    const who = (n: number): string => { LOW.up = (table[at + n * 3] / METRES) * 8; return lives(w, px, py, pz, B[n], wet, table[at + n * 3 + 2] * times, LOW); };
    // (Where a lower eighth and a higher live alike, so do those between: halved till that is so.)
    const between = (a: number, b: number): void => { if (WHO[a] === WHO[b]) { for (let n = a + 1; n < b; n += 1) WHO[n] = WHO[a]; return; } if (b - a < 2) return; const n = (a + b) >> 1; WHO[n] = who(n); between(a, n); between(n, b); };
    WHO[0] = who(0); WHO[EIGHTHS - 1] = who(EIGHTHS - 1); between(0, EIGHTHS - 1);
    // (A patch of soil matters to woods and to where snow stays: on bare warm ground none is asked for.)
    for (let n = 0; n < EIGHTHS; n += 1) if (B[n] <= SNOWS + 5 || GROUND[WHO[n]] === undefined) asks = true;
    let patch = 0; if (asks) for (const q of HELD) patch += q.there * q.amp * snoise(hillNoise, px * q.f + 3.7 * q.o, py * q.f - 1.9 * q.o, pz * q.f + 0.6 * q.o);
    // (A river's flat is the lowest ground: the lowest eighth is taken by it first.)
    ONE.fill(0); const rock = table[at + 3 * EIGHTHS] / 1e4, soil = table[at + 3 * EIGHTHS + 1] / 1e4; let flat = (table[at + 3 * EIGHTHS + 2] / 1e4) * EIGHTHS;
    for (let n = 0; n < EIGHTHS; n += 1) { const river = Math.min(0.9, flat); flat -= river; lay(WHO[n], B[n], wet, table[at + n * 3], table[at + n * 3 + 2] / 1e4, patch, rock, soil, river); }
    let all = 0; for (let q = 0; q < Q; q += 1) all += ONE[q]; for (let q = 0; q < Q; q += 1) parts[o * Q + q] = Math.round((ONE[q] / all) * 65535);
  }
  return { parts, water, h };
}

/* ---- The squares. */
const FACES = new WeakMap<WorldLand, (FaceAbove | undefined)[]>();
const facesOf = (land: Land): (FaceAbove | undefined)[] => { const world = land.world as WorldLand; let all = FACES.get(world); if (all === undefined) FACES.set(world, (all = [])); return all; };
/** A face, told once for a world. */
export function faceAbove(land: Land, f: number): FaceAbove { const all = facesOf(land); return (all[f] ??= tellFace(land, f)); }
/** A face another thread has told (`tellFace` there: the same to the last bit). */
export function handOver(land: Land, f: number, face: FaceAbove): void { facesOf(land)[f] = face; }
/** The ball's faces let go: once its squares of levels 0 and 1 are dealt nobody asks again. */
export function letGo(land: Land): void { FACES.delete(land.world as WorldLand); }

const AT = new Float64Array(3);
/** WHAT LIES ON A SQUARE of level 0 or 1, as `first` and `deal` (shares.ts) take it: WIDE by WIDE by LAND_KINDS, of one each, and WIDE by WIDE the water that fills a sample. Past the face's edge the next face says. */
export function partsAbove(land: Land, f: number, i: number, j: number, l: 0 | 1): { parts: Float32Array; water: Uint8Array } {
  const e = l === 0 ? 4 : 1, half = e >> 1, parts = new Float32Array(WIDE * WIDE * Q), water = new Uint8Array(WIDE * WIDE), one = new Float64Array(Q);
  const own = faceAbove(land, f);
  for (let y = 0; y < WIDE; y += 1) for (let x = 0; x < WIDE; x += 1) {
    const k = y * WIDE + x; let sea = 0, all = 0; one.fill(0);
    for (let v = 0; v < e; v += 1) for (let u = 0; u < e; u += 1) {
      let face = own, X = (i * CORE + x - REACH) * e + u - half, Y = (j * CORE + y - REACH) * e + v - half;
      if (X < 0 || Y < 0 || X >= GRID || Y >= GRID) { facePoint(f, (X / GRID) * 2 - 1, (Y / GRID) * 2 - 1, AT); const g = faceIn(pieceAt(0, AT[0], AT[1], AT[2])); onFace(g, AT[0], AT[1], AT[2]); X = Math.min(GRID - 1, Math.max(0, Math.round(((ON[0] + 1) / 2) * GRID))); Y = Math.min(GRID - 1, Math.max(0, Math.round(((ON[1] + 1) / 2) * GRID))); face = faceAbove(land, g); }
      const o = Y * GRID + X; if (face.water[o] !== 0) sea += 1; else for (let q = 0, p = o * Q; q < Q; q += 1) one[q] += face.parts[p + q];
    }
    if (2 * sea > e * e) { water[k] = K.SEA; continue; }
    for (let q = 0; q < Q; q += 1) all += one[q]; for (let q = 0; q < Q; q += 1) if (one[q] > 0) parts[k * Q + q] = one[q] / all;
  }
  return { parts, water };
}
/** The shares of a square of level 0 or 1, counted out: the first to say, or dealt from it. `parent`: level 0's of that face, if it is at hand. */
export function sharesAbove(land: Land, f: number, i: number, j: number, l: 0 | 1, parent?: Uint8Array, told: Told = toldNothing()): Uint8Array {
  const { parts, water } = partsAbove(land, f, i, j, l);
  return l === 0 ? first(parts, water) : deal(parent ?? sharesAbove(land, f, 0, 0, 0), i * 32, j * 32, leadsOfParts(parts), water, told, ALL_OUTRIGHT);
}

/** From so much water (square metres of land, times its rain) a river is on the map of levels 0 and 1. */
export const LEAST = 2.5e9;
/** THE GREAT RIVERS OF A FACE, by REGION's own water: six numbers a stretch, as Temp/ball-map/courses.cjs keeps them: the face, from (x, y) to (x, y) in level 2's samples over the whole face (0 to 2,048), and how much water. */
export function coursesOfFace(land: Land, f: number): Float32Array {
  const out: number[] = [], low = MARGIN - 0.5, high = MARGIN + CORE - 0.5, at = (v: number, n: number): number => (v - MARGIN + n * CORE) * 4;
  for (const name of regionsAbove(land, f)) {
    if (!land.kept.has(name)) whole(pieceSteps(land, name));
    const i = Math.floor(name / 64) % 64, j = name % 64, r = riversOf(land, name);
    for (let c = 0; c < r.length; c += 8) { if (r[c + 6] < LEAST) continue; const x = (r[c] + r[c + 3]) / 2, y = (r[c + 1] + r[c + 4]) / 2; if (x < low || y < low || x >= high || y >= high) continue; out.push(f, at(r[c], i), at(r[c + 1], j), at(r[c + 3], i), at(r[c + 4], j), r[c + 6]); }
  }
  return Float32Array.from(out);
}
/** ...and of the whole ball, face by face. */
export function coursesAbove(land: Land): Float32Array { const all = [0, 1, 2, 3, 4, 5].map((f) => coursesOfFace(land, f)), out = new Float32Array(all.reduce((n, a) => n + a.length, 0)); let at = 0; for (const a of all) { out.set(a, at); at += a.length; } return out; }
