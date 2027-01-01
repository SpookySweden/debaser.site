/**
 * METRE: what stands and lies there one by one: great stones that rolled, and trees. Each belongs to a place of its own on its own face and is worked out from that place and FIELD's land alone: so every
 * piece it reaches has it, the same, with the same number. (On a piece's own samples a stone would roll one way here and another there.)
 */
import { facePoint } from '../tiles';
import { hash32 } from '../noise';
import type { World } from '../planet';
import { CORE, EDGE, KEEPS, ON, onFace } from '../grown/ball';
import { GROUND } from '../grown/deep';
import { clamp } from '../grown/grid';
import { NODES, RIM, SAMPLES, TO, metric, newMetric, reachX, reachY, toSamples } from './net';
import { between, grain, type Patch } from './field';
import { AT, KNOT, alongLine, type Near } from './lines';
import { hardAt, pileAt, type Kind } from './kinds';

/** No stone comes to lie farther from where it broke (metres): twice that and a rim is what a piece reads round it. */
export const ROLLS = 145;
/** Numbers a stone, a tree. */
export const STONE = 6;
export const TREE = 10;
const smooth = (t: number): number => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
const M = newMetric();
const P = new Float64Array(3);
const SPOT = new Float64Array(2);
/** A place of face `g` (its samples from the corner) in a kept piece (f, i, j). */
function inPiece(g: number, X: number, Y: number, f: number, i: number, j: number): void {
  if (g === f) {
    SPOT[0] = X - i * CORE + EDGE;
    SPOT[1] = Y - j * CORE + EDGE;
    return;
  }
  facePoint(g, (X / SAMPLES) * 2 - 1, (Y / SAMPLES) * 2 - 1, P);
  onFace(f, P[0], P[1], P[2]);
  SPOT[0] = ((ON[0] + 1) / 2) * SAMPLES - i * CORE + EDGE;
  SPOT[1] = ((ON[1] + 1) / 2) * SAMPLES - j * CORE + EDGE;
}
const kept = (): boolean => SPOT[0] >= 0 && SPOT[1] >= 0 && SPOT[0] <= KEEPS - 1 && SPOT[1] <= KEEPS - 1;

/** Steeper than this, as FIELD has it, a face sheds great stones; and how many of them for a hundred square metres of it. */
const SHEDS = 0.5;
const MANY = 0.16;
/** The stones of face `g` that end in the piece: x, y (its kept samples), size, own number, how far it rolled, and 0 for the height, which the piece itself fills in as the third. */
export function stonesOf(w: World, kind: Kind, p: Patch, f: number, i: number, j: number, out: number[]): void {
  const g = p.f;
  for (let y = 2; y < p.t - 2; y += 1) for (let x = 2; x < p.w - 2; x += 1) {
    const k = y * p.w + x;
    const I = p.i0 + x;
    const J = p.j0 + y;
    if (p.steep[k] < SHEDS || I < 0 || J < 0 || I >= NODES || J >= NODES || p.h[k] <= 0) continue;
    // (A sample of land is worth less toward a corner.)
    const metres = 16 * p.along[k] * p.width[k];
    const r = (n: number): number => hash32(I, J, w.seed + g * 64 + n) / 4294967296;
    if (r(1) >= MANY * (metres / 100) * smooth((p.steep[k] - SHEDS) / 0.12)) continue;
    // (Is it near enough to come in at all?)
    metric((I / NODES) * 2 - 1, (J / NODES) * 2 - 1, M);
    inPiece(g, I * 4, J * 4, f, i, j);
    if (g === f) {
      const sx = SPOT[0] < 0 ? -SPOT[0] : SPOT[0] > KEEPS ? SPOT[0] - KEEPS : 0;
      const sy = SPOT[1] < 0 ? -SPOT[1] : SPOT[1] > KEEPS ? SPOT[1] - KEEPS : 0;
      if (Math.max(sx * M.over * M.along / Math.sqrt(M.gg), sy * M.over) > ROLLS + 9) continue;
    }
    facePoint(g, (I / NODES) * 2 - 1, (J / NODES) * 2 - 1, P);
    if (hardAt(w, pileAt(w, P[0], P[1], P[2], p.h[k])) < 0.35 && r(2) > 0.25) continue;
    const a = r(3);
    const size = (0.45 + 2.3 * a * a * a * a) * kind.blocks;
    // In metres on two square ways from where it broke; the land under it is FIELD's.
    let mx = (r(4) - 0.5) * 5;
    let my = (r(5) - 0.5) * 5;
    let vx = 0;
    let vy = 0;
    let far = 0;
    for (let t = 0; t < 600; t += 1) {
      toSamples(M, mx, my);
      const u = clamp(x + TO[0] / 4, 1, p.w - 2.001);
      const v = clamp(y + TO[1] / 4, 1, p.t - 2.001);
      const drag = 0.5 / (0.6 + 0.4 * size) + (0.12 * hash32(I + t * 7919, J, w.seed + g * 64 + 6)) / 4294967296;
      vx += -between(p.east, p.w, u, v) * 1.2 + (hash32(I + t * 7919, J, w.seed + g * 64 + 7) / 4294967296 - 0.5) * 0.35;
      vy += -between(p.north, p.w, u, v) * 1.2 + (hash32(I + t * 7919, J, w.seed + g * 64 + 8) / 4294967296 - 0.5) * 0.35;
      const fast = Math.sqrt(vx * vx + vy * vy) || 1;
      const goes = clamp(fast - drag, 0, 5);
      vx *= goes / fast;
      vy *= goes / fast;
      const [nx, ny] = [mx + vx * 0.5, my + vy * 0.5];
      const d = Math.sqrt(nx * nx + ny * ny);
      if (d > ROLLS) break;
      mx = nx;
      my = ny;
      far = d;
      if (goes === 0 && t > 3) break;
    }
    toSamples(M, mx, my);
    inPiece(g, I * 4 + TO[0], J * 4 + TO[1], f, i, j);
    if (kept()) out.push(SPOT[0], SPOT[1], 0, size, (g * 4194304 + I) * 4194304 + J, far);
  }
}

/** The valley's four kinds of tree (`trees.cjs`, KINDS): how wet they live, how much soil, how steep; how much they grow a year, how wide for their height, how much shade they bear. */
const TREES = [
  { wet: [0.42, 0.6, 1, 1.2], soil: 0.22, steep: 0.6, high: 0.58, wide: 0.36, shade: 0.55, does: 0.9 },
  { wet: [0.6, 0.8, 1.1, 1.4], soil: 0.1, steep: 0.5, high: 0.3, wide: 0.62, shade: 0.4, does: 1.15 },
  { wet: [0.08, 0.2, 0.46, 0.62], soil: 0.14, steep: 0.95, high: 0.62, wide: 0.25, shade: 0.35, does: 1 },
  { wet: [0.16, 0.3, 0.7, 0.9], soil: 0.05, steep: 1.1, high: 0.26, wide: 0.55, shade: 0.92, does: 0.62 },
];
/** A seed's own ground: so many samples a side (three metres at a face's middle). */
const SEED = 2;
/** So far another's shade is asked for (metres). */
const SHADE = 9;

/** Soil and wetness as FIELD's land alone gives them, for a seed: into `SITE`. */
export const SITE = { soil: 0, wet: 0, steep: 0, floor: 0 };
export function siteAt(p: Patch, u: number, v: number, deep: number): void {
  const steep = between(p.steep, p.w, u, v);
  const floor = between(p.floor, p.w, u, v);
  const hollow = between(p.hollow, p.w, u, v);
  const sun = between(p.sun, p.w, u, v);
  const over = between(p.over, p.w, u, v);
  SITE.steep = steep;
  SITE.floor = floor;
  SITE.soil = deep * (floor * 0.42 + (1 - floor) * clamp(1.3 - steep / 0.8, 0, 1) * (0.55 + 0.5 * clamp(hollow * 1.6 + 0.2, -0.6, 1.2)));
  SITE.wet = clamp(Math.max(between(p.soak, p.w, u, v), floor * 0.95 * clamp(1.15 - (over + 0.8) / 1.25, 0, 1)) + 0.34 - (sun - 0.42) * 1.15 + 0.36 * (between(p.rain, p.w, u, v) - 0.4), 0, 1);
}

/**
 * HOW THICK TREES COME by the share of wood the level above gives a place (0 to 1): of a quarter that ever do (more and the trees by one place cost three times what they did; a wood holds some hundred and more to the hectare). In groves, as METRE has them: where only some of it is wood the trees stand together.
 * `grove`: METRE's own, about -1 to 1. (METRE's own trees along a river's bank are the river's and stay: lines have no share.)
 */
export function comes(share: number, grove: number): number { if (!CLOSED.on) { const t = (share + 0.22 * grove * (share < 0.98 ? 1 : 0) - 0.3) / 0.35, s = t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t); return share < 0.02 ? 0 : s; } if (share < 0.02) return 0; const t = (share - 0.5 + CLOSED.grove * grove) / 0.22 + 0.5, s = share > 0.98 || t >= 1 ? 1 : t <= 0 ? 0 : t * t * (3 - 2 * t); return s; }
/**
 * OVER THE CROWNS (docs/lanes/over-the-crowns/FEEDBACK.md, 14:56Z): A GROWN WOOD IS CLOSED. Where the record says wood, the ground its crowns cover is the share it says (`Temp/over-the-crowns/cover.cjs`): old trees whose crowns touch, young ones under and between them. How high they stand goes by warmth, water and soil:
 * 15 to 22 m and 7 to 10 m wide in warm land with enough water, toward cold or dry land lower and wider apart. `come`: the chance of a seed, `old`: how many of them are old; `grove`: how strongly groves gather what isn't a whole wood.
 * OFF: seen from above it is the aim (stills 6-closed-wood), but near.ts and its pool can't hold it yet, and `grow` makes poles of tall trees (REPORT.md there says what it needs). Off, every tree is as it was.
 */
const CLOSED: { readonly on: boolean; readonly come: number; readonly old: number; readonly grove: number } = { on: false, come: 1.7, old: 0.5, grove: 0.42 };
type Tree = { X: number; Y: number; high: number; wide: number; years: number; kind: number; dead: number; well: number; no: number };
/** The trees of face `g` in the piece: ten numbers each (METRE.md, 5), the height still 0. `line` says what running water is near a place of face `g`. */
export function treesOf(w: World, kind: Kind, p: Patch, box: readonly number[], f: number, i: number, j: number, line: (X: number, Y: number) => Near | null, out: number[], wood?: (x: number, y: number, z: number) => number): void {
  if (kind.life < 3) return;
  const g = p.f;
  // The seeds whose shade can matter: two goes of shade round what the piece keeps.
  const rim = RIM * 4;
  const x0 = Math.max(0, Math.floor((box[0] * 4 - rim) / SEED));
  const y0 = Math.max(0, Math.floor((box[1] * 4 - rim) / SEED));
  const x1 = Math.min(SAMPLES / SEED, Math.ceil((box[2] * 4 + rim) / SEED));
  const y1 = Math.min(SAMPLES / SEED, Math.ceil((box[3] * 4 + rim) / SEED));
  if (x1 <= x0 || y1 <= y0) return;
  const wide = x1 - x0;
  const at = new Map<number, Tree>();
  for (let J = y0; J < y1; J += 1) for (let I = x0; I < x1; I += 1) {
    const r = (n: number): number => hash32(I, J, w.seed + g * 64 + n) / 4294967296;
    const chance = r(21);
    // (Half the seeds never come up anywhere: the valley's own count, for sixteen square metres.)
    metricAt(p, (I * SEED) / 4 - p.i0, (J * SEED) / 4 - p.j0);
    const share = (SEED * SEED * AREA[0]) / 16;
    if (chance > (CLOSED.on ? CLOSED.come : 0.5) * share) continue;
    const X = (I + r(22)) * SEED;
    const Y = (J + r(23)) * SEED;
    const u = X / 4 - p.i0;
    const v = Y / 4 - p.j0;
    const q = Math.floor(v + 0.5) * p.w + Math.floor(u + 0.5);
    if (p.kind[q] === GROUND.SEA || p.kind[q] === GROUND.LAKE || p.h[q] < 0.5 || p.cold[q] < 0) continue;
    siteAt(p, u, v, kind.soil);
    if (SITE.soil < 0.05 || SITE.steep > 1.1) continue;
    const c = line(X, Y);
    const from = c === null ? 1e9 : Math.abs(c.aside) - c.half;
    if (from < 0.6) continue;
    const beside = from < 5 + (c === null ? 0 : Math.min(8, c.half));
    facePoint(g, (X / SAMPLES) * 2 - 1, (Y / SAMPLES) * 2 - 1, P);
    // (Seeds come with the water and with each other: groves, and gaps between them.)
    const grove = 1.4 * (grain(w, 0, 90, P[0], P[1], P[2], 5.5) + 0.5 * grain(w, 1, 34, P[0], P[1], P[2], 9.5));
    const wet = smooth((SITE.wet - 0.42) / 0.3) * (1 - 0.75 * smooth((SITE.wet - 0.86) / 0.1));
    const slope = smooth((SITE.steep - 0.14) / 0.2);
    const come = 0.55 * ((beside ? 1 : 0) * smooth((grove + 0.5) / 0.5) * 0.95 + slope * wet * smooth((grove - 0.05) / 0.4) * 0.8 + (1 - slope) * wet * smooth((grove - 0.62) / 0.3) * 0.5 + 0.006);
    // (THE LAND'S RECORD: where the level above says how much is wood, that decides, and only the bank keeps METRE's own.)
    const told = wood === undefined ? -1 : wood(P[0], P[1], P[2]);
    const share_ = told > 1 ? told - 1 : told;
    const thick = told < 0 ? 0 : comes(share_, grove);
    const dry = slope * smooth((grove - 0.02) / 0.4) * 0.3;
    const stony = SITE.soil < 0.24 ? 0.16 * smooth((grove + 0.2) / 0.5) : 0.02;
    let which = -1;
    let well = 0;
    TREES.forEach((K, n) => {
      if (SITE.soil < K.soil || SITE.steep > K.steep || (n === 1 && !beside)) return;
      const s = smooth((SITE.wet - K.wet[0]) / (K.wet[1] - K.wet[0])) * (1 - smooth((SITE.wet - K.wet[2]) / (K.wet[3] - K.wet[2]))) * K.does * (0.6 + 0.8 * r(30 + n));
      if (s > well) {
        well = s;
        which = n;
      }
    });
    if (told >= 0) {
      if (which < 0 || (which !== 1 && which !== 3)) which = which < 0 || told > 1 ? (told > 1 ? 2 : 0) : which;
      well = Math.max(well, 0.45);
      if (chance > share * Math.max((CLOSED.on ? CLOSED.come : 0.24) * thick, beside ? Math.min(0.5, come) : 0)) continue;
    } else {
      if (which < 0) continue;
      if (chance > share * Math.min(0.5, [come, come, dry * 1.4 + 0.008, Math.max(stony, come * 0.35)][which])) continue;
    }
    const luck = r(24);
    if (CLOSED.on && told >= 0 && r(29) < CLOSED.old && chance <= share * CLOSED.come * thick) { // (An old tree of a closed wood.)
      const warm = smooth((p.cold[q] - 1) / 9), damp = smooth((SITE.wet - 0.12) / 0.3), fit = (0.45 + 0.55 * warm) * (0.62 + 0.38 * damp) * clamp(0.6 + SITE.soil * 1.4, 0, 1), tall = (15 + 7 * luck) * fit, needle = told > 1 || which === 2;
      at.set((J - y0) * wide + I - x0, { X, Y, high: tall, wide: (4 + 1 * r(26)) * (0.7 + 0.3 * fit) * (needle ? 0.86 : 1), years: 30 + Math.floor(30 * luck), kind: needle ? 2 : 0, dead: r(27) < 0.03 ? (r(28) < 0.45 ? 2 : 1) : 0, well: clamp(0.62 + 0.5 * well, 0, 1), no: (g * 8388608 + I) * 8388608 + J }); continue;
    }
    const years = r(25) < 0.055 ? 26 + Math.floor(30 * luck) : 4 + Math.floor(15 * luck * (0.55 + 0.45 * r(26)));
    const good = clamp(0.62 + 0.5 * well, 0, 1) * clamp(0.5 + SITE.soil, 0, 1);
    const high = (0.75 + (years > 19 ? 19 + (years - 19) * 0.12 : years) * TREES[which].high) * good;
    at.set((J - y0) * wide + I - x0, { X, Y, high, wide: high * TREES[which].wide + 0.35, years, kind: which, dead: years > 13 && r(27) < 0.2 ? (r(28) < 0.45 ? 2 : 1) : 0, well: good, no: (g * 8388608 + I) * 8388608 + J });
  }
  // WHO STANDS IN A BIGGER ONE'S SHADE stays small or is gone: asked twice, the second time only of those that lived through the first. (Asked to the end, a tree here could hang on one a mile off.)
  let lives = at;
  const shadeOn = (t: Tree, key: number): number => {
    let most = 0;
    metric((t.X / SAMPLES) * 2 - 1, (t.Y / SAMPLES) * 2 - 1, M);
    const nx = Math.ceil(reachX(M, SHADE) / SEED);
    const ny = Math.ceil(reachY(M, SHADE) / SEED);
    const cx = key % wide;
    const cy = Math.floor(key / wide);
    for (let b = Math.max(0, cy - ny); b <= cy + ny; b += 1) for (let a = Math.max(0, cx - nx); a <= Math.min(wide - 1, cx + nx); a += 1) {
      const q = lives.get(b * wide + a);
      if (q === undefined || q === t || q.dead > 0 || q.high < t.high || (q.high === t.high && q.no < t.no)) continue;
      const ex = M.along * (q.X - t.X) + M.skew * (q.Y - t.Y);
      const ey = M.over * (q.Y - t.Y);
      const d = Math.sqrt(ex * ex + ey * ey);
      if (d > SHADE) continue;
      most = Math.max(most, clamp(1.15 - d / (q.wide + 0.6 * t.wide), 0, 1) * clamp(q.high / t.high - 0.8, 0, 1));
    }
    return most;
  };
  const first = new Map<number, Tree>();
  for (const [key, t] of at) if (shadeOn(t, key) <= TREES[t.kind].shade) first.set(key, t);
  lives = first;
  for (const [key, t] of first) {
    inPiece(g, t.X, t.Y, f, i, j);
    if (!kept()) continue;
    const [x, y] = [SPOT[0], SPOT[1]];
    const shade = shadeOn(t, key);
    if (shade > TREES[t.kind].shade) continue;
    const k = 1 - (t.kind === 3 ? 0.35 : 0.6) * shade;
    out.push(x, y, 0, t.high * k, t.wide * k, Math.max(4, Math.floor(t.years * k + 0.5)), t.kind, t.dead, t.well, t.no);
  }
}
const AREA = new Float64Array(1);
/** Square metres to one of our samples at a node of the patch. */
function metricAt(p: Patch, u: number, v: number): void {
  const k = Math.floor(v) * p.w + Math.floor(u);
  AREA[0] = p.along[k] * p.width[k];
}

/** The nearest line to a place, asked one by one: a net over the lines, so that few are looked at. `x`, `y` and the lines in the same samples; `most` metres beside its banks. */
export function finder(L: Float64Array, m: { along: number; skew: number; over: number }, most: number): (x: number, y: number, c: Near) => boolean {
  const SQ = 16;
  const squares = new Map<number, number[]>();
  const key = (a: number, b: number): number => (a + 4096) * 16384 + b + 4096;
  const least = Math.min(m.along, m.over) * 0.85;
  for (let k = 0; k * KNOT < L.length; k += 1) {
    const o = k * KNOT;
    if (L[o + AT.next] < 0) continue;
    const q = L[o + AT.next] * KNOT;
    const r = (Math.max(L[o + AT.half], L[q + AT.half]) + most) / least;
    for (let b = Math.floor((Math.min(L[o + 1], L[q + 1]) - r) / SQ); b <= Math.floor((Math.max(L[o + 1], L[q + 1]) + r) / SQ); b += 1) for (let a = Math.floor((Math.min(L[o], L[q]) - r) / SQ); a <= Math.floor((Math.max(L[o], L[q]) + r) / SQ); a += 1) {
      const s = squares.get(key(a, b));
      if (s === undefined) squares.set(key(a, b), [k]);
      else s.push(k);
    }
  }
  return (x, y, c) => {
    const s = squares.get(key(Math.floor(x / SQ), Math.floor(y / SQ)));
    c.knot = -1;
    if (s === undefined) return false;
    let best = most;
    let [bk, bt, bn] = [-1, 0, 0];
    for (const k of s) {
      const o = k * KNOT;
      const q = L[o + AT.next] * KNOT;
      const ux = m.along * (L[q] - L[o]) + m.skew * (L[q + 1] - L[o + 1]);
      const uy = m.over * (L[q + 1] - L[o + 1]);
      const px = m.along * (x - L[o]) + m.skew * (y - L[o + 1]);
      const py = m.over * (y - L[o + 1]);
      const l = ux * ux + uy * uy;
      const t = l > 1e-9 ? clamp((px * ux + py * uy) / l, 0, 1) : 0;
      const [ex, ey] = [px - ux * t, py - uy * t];
      const d = Math.sqrt(ex * ex + ey * ey);
      const half = L[o + AT.half] + (L[q + AT.up] === k ? (L[q + AT.half] - L[o + AT.half]) * t : 0);
      if (d - half < best) {
        best = d - half;
        [bk, bt, bn] = [k, t, ux * ey - uy * ex > 0 ? d : -d];
      }
    }
    if (bk < 0) return false;
    alongLine(L, bk, bt, bn, c);
    return true;
  };
}
