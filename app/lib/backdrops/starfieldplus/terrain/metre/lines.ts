/**
 * METRE: rivers and brooks. Their way, their water and their fall are FIELD's (`riversOf`); what is worked out here is how such a line bends, how wide and how deep its bed is, and how high its water
 * stands: all from the line itself, a few of its knots up and down, so every piece that sees a stretch of it has the same.
 */
import { facePoint } from '../tiles';
import type { Land } from '../grown/pieces';
import { CORE, EDGE, ON, onFace, whereIs } from '../grown/ball';
import { riversOf, STRETCH, type Deep } from '../grown/deep';
import { clamp } from '../grown/grid';
import { NODES, metric, newMetric } from './net';
import { grain } from './field';

/** From so much water (square metres of land at full rain) a line has a bed of its own. */
export const BROOK = 30000;
/** Half a river's width, by its water; and the most this level digs (what is wider is left at that). */
export const halfOf = (water: number): number => Math.min(100, 0.00105 * Math.sqrt(water));
/** How high the brim stands over the low water. */
const brimOf = (half: number): number => clamp(0.22 + 0.17 * half, 0.25, 2.6);
/** `riversOf` counts in samples of land: BROOK is never fewer than this, wherever it lies. */
const LEAST = 740;

/** Numbers a knot has: METRE.md, 4. */
export const KNOT = 12;
export const AT = { x: 0, y: 1, level: 2, half: 3, deep: 4, turn: 5, fall: 6, water: 7, next: 8, up: 9, bank: 10, own: 11 } as const;

/** One FIELD piece's own stretches from BROOK on, on its own face, in FIELD's samples from the face's corner. */
type Told = { f: number; name: number; list: Float64Array };
const told = new WeakMap<Deep, Told>();
function toldBy(land: Land, p: Deep): Told {
  const had = told.get(p);
  if (had !== undefined) return had;
  const o = whereIs(p.name);
  const r = riversOf(land, p.name, LEAST);
  const out: number[] = [];
  for (let k = 0; k < r.length; k += STRETCH) {
    if (r[k + 6] < BROOK || r[k] < EDGE || r[k + 1] < EDGE || r[k] >= EDGE + CORE || r[k + 1] >= EDGE + CORE) continue;
    out.push(o.i * CORE + r[k] - EDGE, o.j * CORE + r[k + 1] - EDGE, r[k + 2], o.i * CORE + r[k + 3] - EDGE, o.j * CORE + r[k + 4] - EDGE, r[k + 5], r[k + 6]);
  }
  const made = { f: o.f, name: p.name, list: Float64Array.from(out) };
  told.set(p, made);
  return made;
}

type Node = { x: number; y: number; z: number; water: number; from: number; own: number; next: number; up: number; x1: number; y1: number; z1: number; end: boolean };
const P = new Float64Array(3);
const near = (n: Node, x: number, y: number): number => (n.x - x) * (n.x - x) + (n.y - y) * (n.y - y);
/** Two pieces of FIELD needn't agree on a brook at their joint: it goes on in the nearest that is no higher, so far off at the most (FIELD's samples). */
const BRIDGE = 1.6;
/** How often its way is eased; how far up and down its bend is felt (knots, by its half width), and over how many that is evened. A wide river reaches far to its sides, so it may look less far along: all together stays under `FAR` (net.ts). */
const EASED = 6;
const feltOf = (half: number): number => (half > 20 ? 6 : Math.round(clamp(half * 1.3, 3, 10)));
const EVENS = 3;
/** So many knots up a brook lies deeper before it falls into a greater river. */
const SINKS = 7;

/** The lines near a piece, on the plane of face `f`; x and y in FIELD's samples from the face's corner, box with its margin given in them. As knots; `next` and `up` are places in the list. */
export function linesNear(land: Land, fields: readonly Deep[], f: number, x0: number, y0: number, x1: number, y1: number): Float64Array {
  const nodes: Node[] = [];
  for (const p of fields) {
    const t = toldBy(land, p);
    for (let k = 0; k < t.list.length; k += 7) {
      const v = [t.list[k], t.list[k + 1], t.list[k + 3], t.list[k + 4]];
      // (Its own number: the place on its own face, to an eighth of a sample.)
      const own = ((t.f * 16777216 + Math.floor(v[0] * 4)) * 16777216 + Math.floor(v[1] * 4)) * 4;
      if (t.f !== f) for (let c = 0; c < 4; c += 2) {
        facePoint(t.f, (v[c] / NODES) * 2 - 1, (v[c + 1] / NODES) * 2 - 1, P);
        onFace(f, P[0], P[1], P[2]);
        v[c] = ((ON[0] + 1) / 2) * NODES;
        v[c + 1] = ((ON[1] + 1) / 2) * NODES;
      }
      if (!(v[0] > x0 && v[1] > y0 && v[0] < x1 && v[1] < y1)) continue;
      nodes.push({ x: v[0], y: v[1], z: t.list[k + 2], water: t.list[k + 6], from: p.name, own, next: -1, up: -1, x1: v[2], y1: v[3], z1: t.list[k + 5], end: false });
    }
  }
  // WHO COMES NEXT: the knot that lies where this one's stretch ends.
  const cells = new Map<number, number[]>();
  const key = (x: number, y: number): number => Math.floor(x) * 4194304 + Math.floor(y);
  nodes.forEach((n, k) => {
    const c = key(n.x, n.y);
    const had = cells.get(c);
    if (had === undefined) cells.set(c, [k]);
    else had.push(k);
  });
  const known = nodes.length;
  for (let k = 0; k < known; k += 1) {
    const n = nodes[k];
    let best = -1;
    let least = BRIDGE * BRIDGE;
    for (let b = -2; b <= 2; b += 1) for (let a = -2; a <= 2; a += 1) for (const q of cells.get(key(n.x1 + a, n.y1 + b)) ?? []) {
      if (q === k) continue;
      const o = nodes[q];
      const d = near(o, n.x1, n.y1);
      if (d >= least || (d > 1e-6 && (o.from === n.from || o.z > n.z1 || o.water < n.water * 0.9))) continue;
      least = d;
      best = q;
    }
    if (best >= 0) n.next = best;
    else {
      n.next = nodes.length;
      nodes.push({ x: n.x1, y: n.y1, z: n.z1, water: n.water, from: n.from, own: n.own + 3, next: -1, up: k, x1: n.x1, y1: n.y1, z1: n.z1, end: true });
    }
  }
  for (let k = 0; k < known; k += 1) {
    const o = nodes[nodes[k].next];
    if (o.up < 0 || nodes[o.up].water < nodes[k].water || (nodes[o.up].water === nodes[k].water && nodes[o.up].own > nodes[k].own)) o.up = k;
  }
  // ITS WAY, eased: FIELD's steps are no bends.
  for (let t = 0; t < EASED; t += 1) {
    const was = nodes.map((n) => [n.x, n.y]);
    nodes.forEach((n, k) => {
      if (n.up < 0 || n.next < 0) return;
      n.x = was[k][0] * 0.5 + (was[n.up][0] + was[n.next][0]) * 0.25;
      n.y = was[k][1] * 0.5 + (was[n.up][1] + was[n.next][1]) * 0.25;
    });
  }
  const count = nodes.length;
  const half = Float64Array.from(nodes, (n) => halfOf(n.water));
  // HOW DEEP IT LIES in its floor: a brook more and more before it joins a greater one.
  const sinks = new Float64Array(count);
  for (let t = 0; t < SINKS; t += 1) {
    const was = sinks.slice();
    for (let k = 0; k < count; k += 1) {
      const q = nodes[k].next;
      if (q >= 0) sinks[k] = nodes[q].up === k ? was[q] * 0.7 : Math.max(0, brimOf(half[q]) + was[q] - brimOf(half[k])) * 0.75;
    }
  }
  // HOW SHARPLY IT BENDS: between its way in and its way out, over as long a stretch as it is wide.
  const m = newMetric();
  const sharp = new Float64Array(count);
  nodes.forEach((n, k) => {
    const far = feltOf(half[k]);
    let u = k;
    let d = k;
    for (let s = 0; s < far; s += 1) {
      if (nodes[u].up >= 0) u = nodes[u].up;
      if (nodes[d].next >= 0) d = nodes[d].next;
    }
    if (u === k || d === k) return;
    metric((n.x / NODES) * 2 - 1, (n.y / NODES) * 2 - 1, m);
    const way = (dx: number, dy: number): [number, number] => [(m.along * dx + m.skew * dy) * 4, m.over * dy * 4];
    const [ax, ay] = way(n.x - nodes[u].x, n.y - nodes[u].y);
    const [bx, by] = way(nodes[d].x - n.x, nodes[d].y - n.y);
    const la = Math.sqrt(ax * ax + ay * ay);
    const lb = Math.sqrt(bx * bx + by * by);
    if (la < 0.1 || lb < 0.1) return;
    sharp[k] = clamp((-(ax * by - ay * bx) / (la * lb)) * (2 / (la + lb)) * half[k] * 7, -1, 1);
  });
  for (let t = 0; t < EVENS; t += 1) {
    const was = sharp.slice();
    nodes.forEach((n, k) => {
      sharp[k] = 0.5 * was[k] + 0.25 * (was[n.up < 0 ? k : n.up] + was[n.next < 0 ? k : n.next]);
    });
  }
  // (Felt somewhat downstream of where it bends.)
  const turn = Float64Array.from(nodes, (n, k) => {
    const a = n.up < 0 ? k : n.up;
    const b = nodes[a].up < 0 ? a : nodes[a].up;
    return 0.3 * sharp[k] + 0.4 * sharp[a] + 0.3 * sharp[b];
  });
  const level = Float64Array.from(nodes, (n, k) => n.z - brimOf(half[k]) - sinks[k]);
  // SET OUT AS KNOTS a few metres apart: a curve through the eased ones.
  const out: number[] = [];
  const first = new Int32Array(count);
  const parts = Uint8Array.from(nodes, (n, k) => (n.next < 0 ? 1 : half[k] < 12 ? 3 : half[k] < 40 ? 2 : 1));
  for (let k = 0, at = 0; k < count; k += 1) {
    first[k] = at;
    at += parts[k];
  }
  nodes.forEach((n, k) => {
    const q = n.next;
    const b = q < 0 ? n : nodes[q];
    const a = n.up < 0 ? n : nodes[n.up];
    const c = b.next < 0 ? b : nodes[b.next];
    const main = q >= 0 && b.up === k;
    const [h1, t1, s1] = q < 0 ? [half[k], turn[k], sinks[k]] : main ? [half[q], turn[q], sinks[q]] : [half[k], 0, sinks[k]];
    const l1 = q < 0 ? level[k] : level[q];
    metric((n.x / NODES) * 2 - 1, (n.y / NODES) * 2 - 1, m);
    const [dx, dy] = [b.x - n.x, b.y - n.y];
    const long = 4 * Math.sqrt(m.ee * dx * dx + 2 * m.ff * dx * dy + m.gg * dy * dy);
    for (let s = 0; s < parts[k]; s += 1) {
      const t = s / parts[k];
      const w0 = t * (-0.5 + t * (1 - 0.5 * t));
      const w1 = 1 + t * t * (1.5 * t - 2.5);
      const w2 = t * (0.5 + t * (2 - 1.5 * t));
      const w3 = t * t * (0.5 * t - 0.5);
      const x = a.x * w0 + n.x * w1 + b.x * w2 + c.x * w3;
      const y = a.y * w0 + n.y * w1 + b.y * w2 + c.y * w3;
      const h = half[k] + (h1 - half[k]) * t;
      const bend = turn[k] + (t1 - turn[k]) * t;
      facePoint(f, (x / NODES) * 2 - 1, (y / NODES) * 2 - 1, P);
      // (A bend digs a pool; between two of them it runs shallow.)
      const e = clamp((Math.abs(bend) - 0.12) / 0.6, 0, 1);
      const size = clamp(0.16 + 0.13 * h, 0.15, 2.4);
      const deep = Math.max(0.06, size * (0.36 + 0.95 * e * e * (3 - 2 * e) + 0.14 * grain(land.w, 0, 17 + h * 2, P[0], P[1], P[2], 41.5)));
      out.push(x, y, level[k] + (l1 - level[k]) * t, h, deep, bend, long > 0.01 ? Math.max(0, (level[k] - l1) / long) : 0, n.water, s + 1 < parts[k] ? first[k] + s + 1 : q < 0 ? -1 : first[q], s > 0 ? first[k] + s - 1 : n.up < 0 ? -1 : first[n.up] + parts[n.up] - 1, brimOf(h) + sinks[k] + (s1 - sinks[k]) * t, n.own + (n.end ? 0 : s));
    }
  });
  return Float64Array.from(out);
}

/** What `nearest` found: which knot its stretch begins at (-1: none so near), how far along it (0 to 1), how far aside (metres, to the left of its way as our net lies: over 0), and what the line is there. */
export const CH = { knot: -1, t: 0, aside: 0, half: 0, level: 0, deep: 0, turn: 0, bank: 0, fall: 0, water: 0 };
export type Near = typeof CH;
/** From knot `k` to its next, at `t`: into `c`. A brook that runs into a greater river keeps its own width to the end. */
export function alongLine(L: Float64Array, k: number, t: number, aside: number, c: Near = CH): Near {
  const o = k * KNOT;
  const q = L[o + AT.next] * KNOT;
  const own = q >= 0 && L[q + AT.up] === k;
  const mix = (n: number): number => (own ? L[o + n] + (L[q + n] - L[o + n]) * t : L[o + n]);
  c.knot = k;
  c.t = t;
  c.aside = aside;
  c.half = mix(AT.half);
  c.deep = mix(AT.deep);
  c.turn = mix(AT.turn);
  c.bank = mix(AT.bank);
  c.level = q < 0 ? L[o + AT.level] : L[o + AT.level] + (L[q + AT.level] - L[o + AT.level]) * t;
  c.fall = L[o + AT.fall];
  c.water = L[o + AT.water];
  return c;
}

const smooth1 = (t: number): number => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
/** How far under the low water the bed lies, `e` across it (-1 its inner edge, 1 its outer), as a share of its depth, where it bends by `b` (0 to 1): the valley's own bed. */
function across(e: number, b: number): number {
  const straight = 1 - 1.25 * e * e;
  const bend = e < 0.62 ? (e + 0.3) * 1.087 : 1 - (e - 0.62) * 0.9;
  return straight + (bend - straight) * smooth1(b * 1.4);
}
/** How high bed or bank stand where `c` says, though the ground may be lower: over it the bank rises steeply outside a bend, gently inside. */
export function bedAt(c: Near): number {
  const b = Math.abs(c.turn);
  const e = ((c.turn < 0 ? -1 : 1) * c.aside) / c.half;
  const sharp = smooth1(b * 1.3);
  if (e > 1) {
    const d = (e - 1) * c.half;
    return c.level - c.deep * across(1, b) + (sharp < 0.3 ? d * 1.1 : Math.max(d * 1.25, (d - 0.42) * 6.5));
  }
  if (e < -1) return c.level - c.deep * across(-1, b) + (-1 - e) * c.half * (1.1 + (0.26 - 1.1) * sharp);
  return c.level - c.deep * across(e, b);
}
/** The lines' x and y from FIELD's samples on a face into a piece's kept ones. */
export function intoPiece(L: Float64Array, i: number, j: number): Float64Array {
  for (let k = 0; k < L.length; k += KNOT) {
    L[k] = L[k] * 4 - i * CORE + EDGE;
    L[k + 1] = L[k + 1] * 4 - j * CORE + EDGE;
  }
  return L;
}
