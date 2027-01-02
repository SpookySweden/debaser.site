/**
 * THINGS ANYWHERE (docs/lanes/things-anywhere/BRIEF.md): what stands and lies on a square of ground, for any place of any world. The laws are the valley's own (`Temp/valley/land.cjs`, `trees.cjs`, `page/lists.cjs`): how gravel is sorted by size, what grows by
 * soil, water and sun, how a tree grows year by year. They were a bench tool's; here a helper asks them, a square at a time, of the ground as it is drawn (`drawnLand`: METRE's layers and the river's bed).
 *
 * THE SAME FOR EVERYBODY. Each possible thing has a place of its own in a net that is fixed to the ball (a cube's face, counted from its corner), and its dice are thrown by that place and the world's number alone. A thing belongs to the
 * square its foot stands in. So a square needs no neighbour, no order and no memory, and whoever comes back finds the same stone.
 */
import { AT, among, bedAt, type Layers } from './bed';
import { cutTiles, type Cut } from './call-up';
import { LAND } from './finer';
import { CROWNS_ON, LOOK_ON } from './crown-switch';
import type { Part } from './near';
import { CORE, EDGE, FACES, RADIUS, SIDE, facePoint, type Square, type Three } from './squares';

/** What METRE says stands there one by one, handed on with its square: great stones (six numbers each) and trees (ten); and what world it is: 0 no life, 1 mats, 2 grass, 3 trees; dry; its number. */
export type Stands = { stones: Float64Array; trees: Float64Array; life: number; dry: number; seed: number };

/* ---- The valley's sums (`Temp/valley/num.cjs`): only + - * / and the root, so every machine works them out alike. */
export function hash(a: number, b: number, c: number): number { let h = Math.imul((a | 0) ^ 0x9e3779b9, 0x85ebca6b); h = Math.imul(h ^ (h >>> 13) ^ (b | 0), 0xc2b2ae35); h = Math.imul(h ^ (h >>> 16) ^ Math.imul(c | 0, 0x27d4eb2f), 0x165667b1); return (h ^ (h >>> 15)) >>> 0; }
const rnd = (a: number, b: number, c: number): number => hash(a, b, c) / 4294967296;
const clamp = (v: number, a = 0, b = 1): number => (v < a ? a : v > b ? b : v);
const smooth = (t: number): number => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
const WX = Float64Array.from([1, 12 / 13, 4 / 5, 8 / 17, 0, -8 / 17, -4 / 5, -12 / 13, -1, -12 / 13, -4 / 5, -8 / 17, 0, 8 / 17, 4 / 5, 12 / 13]), WY = Float64Array.from([0, 5 / 13, 3 / 5, 15 / 17, 1, 15 / 17, 3 / 5, 5 / 13, 0, -5 / 13, -3 / 5, -15 / 17, -1, -15 / 17, -3 / 5, -5 / 13]);
export function noise(x: number, y: number, seed: number): number {
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = hash(i, j, seed) & 15, b = hash(i + 1, j, seed) & 15, c = hash(i, j + 1, seed) & 15, d = hash(i + 1, j + 1, seed) & 15, p = u * u * u * (u * (u * 6 - 15) + 10), q = v * v * v * (v * (v * 6 - 15) + 10);
  const n0 = WX[a] * u + WY[a] * v, n1 = WX[b] * (u - 1) + WY[b] * v, n2 = WX[c] * u + WY[c] * (v - 1), n3 = WX[d] * (u - 1) + WY[d] * (v - 1), m0 = n0 + (n1 - n0) * p, m1 = n2 + (n3 - n2) * p; return (m0 + (m1 - m0) * q) * 1.5;
}

/** What can lie on top: the valley's numbers. */
export const ON = { ROCK: 0, GRAVEL: 1, SCREE: 2, SAND: 3, SOIL: 4, GRASS: 5, DRY: 6, HEATH: 7, SEDGE: 8, REED: 9, SNOW: 10, MOSS: 11, STICK: 12, MAT: 17 } as const;
/** What is at a place: its height, how much of its old top is gone there; metres of soil, sand and gravel; how wet, sunny and snowed over; whether a river made it; whether it was dug. */
export type Spot = { z: number; cut: number; soil: number; sand: number; gravel: number; wet: number; sun: number; snow: number; worn: number; loose: number };
export const newSpot = (): Spot => ({ z: 0, cut: 0, soil: 0, sand: 0, gravel: 0, wet: 0, sun: 0, snow: 0, worn: 0, loose: 0 });
/** The running water beside a place: its level, how fast it falls there, and whether it is a river (more than four metres wide). */
export type Water = { ws: number; river: boolean };
/** One stretch of water between two knots: its own number, how long, and what the bed is at its ends. Places along it are told by `bank`. */
export type Reach = { own: number; long: number };
/** A tree as METRE has it; `x`, `y` in the square's own frame, metres. `dead`: 1 standing, 2 lying. */
export type Tree = { x: number; y: number; z: number; years: number; high: number; wide: number; no: number; dead: number; wet: number; kind: number; /** Its whole number, no other tree's (`no`, what its shape is thrown by, may be another's too). */ own?: number };
/** THE GROUND THAT IS ASKED. `x`, `y`: places in the net the dice are thrown by, near metres; the frame rows are told in is east, north, up of the square's own middle, true metres. */
export interface Land {
  /** The world's number, its life (0 to 3), dry or not; how many true square metres a square metre of the net is. */
  readonly seed: number; readonly life: number; readonly sand: boolean; readonly area: number;
  /** Height and cut; what lies there. */
  ground(x: number, y: number, o: Spot): Spot; matter(x: number, y: number, o: Spot): Spot; high(x: number, y: number): number;
  /** The water beside a place, or null. */
  water(x: number, y: number): Water | null;
  /** The place so many true metres east and north of another, into `TO`; and where a place lies in the frame. */
  beside(x: number, y: number, east: number, north: number): void; out(x: number, y: number): void; into(east: number, north: number): void;
  /** Great stones: x, y (net), size, number, four each. All trees that can shade one another there; `mine`: does this one's foot stand in the net's box? */
  readonly rolled: ArrayLike<number>; readonly trees: readonly Tree[];
  readonly reaches: readonly Reach[];
  /** Where the bank of a stretch stands so many metres over the water, `s` metres along it, on one side: into `BANK` (net place, height, the way out of it in the frame). */
  bank(reach: number, s: number, up: number, side: number): boolean;
}
export const TO = [0, 0]; export const BANK = [0, 0, 0, 0, 0];

/** How high what grows is, and how many of its places are taken. */
const GROW: Record<number, { tall: number; all: number }> = { [ON.GRASS]: { tall: 0.3, all: 1 }, [ON.DRY]: { tall: 0.38, all: 0.62 }, [ON.HEATH]: { tall: 0.34, all: 0.55 }, [ON.SEDGE]: { tall: 0.62, all: 0.75 }, [ON.REED]: { tall: 1.55, all: 0.7 } };
/** The six sizes of stone, and how many places in a hundred they take on each kind of ground: the river's sorting. */
export const SIZES = [0.035, 0.065, 0.12, 0.23, 0.45, 0.85] as const;
const NET = SIZES.map((s) => s * 1.55), LOT = 16, GREEN = [0, 0.04, 0.06, 0.06, 0.05, 0.012];
const LIES: Record<number, readonly number[]> = { [ON.GRAVEL]: [0.75, 0.75, 0.6, 0.28, 0.05, 0.004], [ON.SCREE]: [0.8, 0.85, 0.8, 0.62, 0.34, 0.1], [ON.ROCK]: [0.12, 0.15, 0.12, 0.08, 0.03, 0.01], [ON.SAND]: [0.05, 0.04, 0.015, 0.004, 0, 0], [ON.SOIL]: [0.12, 0.09, 0.05, 0.02, 0.004, 0], [ON.HEATH]: [0, 0.02, 0.03, 0.03, 0.025, 0.006], [ON.DRY]: [0, 0, 0.008, 0.008, 0.007, 0.002], [ON.GRASS]: [0, 0, 0.001, 0.001, 0.0015, 0.0006], [ON.SEDGE]: [0, 0, 0, 0.001, 0.002, 0], [ON.REED]: [0, 0, 0, 0, 0, 0], [ON.SNOW]: [0, 0, 0, 0.004, 0.01, 0.01], [ON.MOSS]: [0, 0, 0, 0, 0, 0], [ON.MAT]: [0, 0.01, 0.02, 0.02, 0.02, 0.008] };
const TUFTS = 0.2;
/** Ranks of tufts: rank r holds the numbers from 4^-(r+1) to 4^-r, the last all that are left. */
export const RANKS = 5;

/** What grows on open soil: by how deep it is, how wet, how much sun; where a place suits two kinds they stand mixed, tuft by tuft. (`Temp/valley/land.cjs`, grows, for a world with air; `fine` 0.05 throughout.) */
function grows(L: Land, o: Spot, x: number, y: number): number {
  const s = L.seed, jx = 0.26 * noise(x / 0.23, y / 0.23, s + 461), jy = 0.26 * noise(x / 0.23 + 4, y / 0.23 + 4, s + 462), i = Math.floor((x + jx) / 0.31), j = Math.floor((y + jy) / 0.31), r1 = rnd(i, j, s + 237) - 0.5, r2 = rnd(i, j, s + 238) - 0.5;
  let e = 0.06 * noise(x / 6.1, y / 6.1, s + 231) + 0.16 * noise(x / 15, y / 15, s + 456); e += 0.06 * noise(x / 1.6, y / 1.6, s + 232); e += 0.07 * noise(x / 0.43, y / 0.43, s + 233);
  const wt = o.wet + e + 0.3 * r1; if (L.life < 2) return L.life === 1 && o.wet + 1.6 * e + 0.1 * r1 > 0.5 ? ON.MAT : ON.SOIL; if (L.sand && wt < 0.33) return ON.SOIL;
  if (o.soil < 0.035 + 0.1 * e) return ON.SOIL; if (wt > 0.93) return ON.REED; if (wt > 0.74) return ON.SEDGE;
  if (o.soil + e * 0.9 + 0.07 * noise(x / 17, y / 17, s + 234) + 0.26 * r2 < 0.2 && wt < 0.55) return ON.HEATH; return wt > 0.36 ? ON.GRASS : ON.DRY;
}
/** The most of each size on any ground that is grown over or bare earth: whoever's number is higher needn't ask which of them it is. */
const EARTH = SIZES.map((_, c) => Math.max(...[ON.SOIL, ON.GRASS, ON.DRY, ON.HEATH, ON.SEDGE, ON.REED, ON.MAT, ON.SNOW].map((k) => LIES[k][c])));
/** Is it sure to be one of those (`topOf`, its first question, with the unevenness at its worst)? */
function covered(L: Land, o: Spot, x: number, y: number, cut: number): boolean { if (cut > 0.008) return false; if (o.worn) return o.soil > 0.24; if (o.soil < 0.1) return false; const s = L.seed; return o.soil * (1 + 0.75 * noise(x / 2.7, y / 2.7, s + 240) + 0.4 * noise(x / 0.8, y / 0.8, s + 241)) > 0.17; }
/** What is on top there. `over`: how high over the running water. */
function topOf(L: Land, o: Spot, x: number, y: number, cut: number, steep: number, over = 9): number {
  if (o.loose > 0.03) return ON.SOIL; const s = L.seed;
  if (over < 0.02 && o.worn && cut > 0.05) return noise(x / 2.9, y / 2.9, s + 239) > 0.42 && steep < 0.35 ? ON.SAND : ON.GRAVEL;
  const thin = 1 + 0.75 * noise(x / 2.7, y / 2.7, s + 240) + 0.4 * noise(x / 0.8, y / 0.8, s + 241); let e = 0.05 * noise(x / 0.9, y / 0.9, s + 235); e += 0.035 * noise(x / 0.21, y / 0.21, s + 236);
  if (o.snow > 0.3 + 2 * e + 0.9 * smooth((steep - 0.8) / 0.4) && cut < 0.1) return ON.SNOW;
  if (cut < 0.06 + e * 0.5) { if (o.soil * (o.worn ? 1 : thin) > (o.worn ? 0.13 : 0.06) + e) return steep > 1.15 + 4 * e ? ON.SOIL : grows(L, o, x, y); }
  const film = o.worn && o.soil < 0.13 && cut < 0.06 + e * 0.5; let c = cut + e; if (!film && o.soil > 0.02 && c < o.soil && (o.worn || o.soil * thin > 0.045)) return ON.SOIL;
  c -= cut < 0.06 + e * 0.5 ? cut : Math.max(0, o.soil); if (o.sand > 0.02 && c < o.sand - 0.05 + 2 * e) return ON.SAND;
  c -= Math.max(0, o.sand); if (c < o.gravel - 0.03) return o.worn ? ON.GRAVEL : steep > 0.92 + 2 * e ? ON.ROCK : ON.SCREE; return cut > 0.1 && o.worn ? ON.GRAVEL : ON.ROCK;
}
/** The meadow's own wildness: how rank it stands, how many herbs are in it, which. */
const wild = (x: number, y: number, wet: number, seed: number): { rank: number; herbs: number; which: number } => { const w = noise(x / 19, y / 19, seed + 451) + 0.55 * noise(x / 6.3, y / 6.3, seed + 452); return { rank: smooth(0.5 + 0.85 * w + (wet - 0.55) * 1.1), herbs: smooth((noise(x / 11, y / 11, seed + 453) + 0.45 * noise(x / 3.1, y / 3.1, seed + 454) - 0.02) / 0.42), which: 0.5 + 1.1 * noise(x / 37, y / 37, seed + 455) }; };

/** A square of the net: from its lowest corner, its foot in it. */
export type Box = { x0: number; y0: number; x1: number; y1: number };
const inside = (b: Box, x: number, y: number): boolean => x >= b.x0 && x < b.x1 && y >= b.y0 && y < b.y1;
/** Rows as they are made, eight numbers each, by the kind of thing and the size of lot they are cut into: the near ones need their full shape, the far ones don't, and that is asked a lot at a time. */
export class Rows { n = 0; a = new Float32Array(1 << 12); push(...v: [number, number, number, number, number, number, number, number]): void { if (this.n + 8 > this.a.length) { const w = new Float32Array(this.a.length * 2); w.set(this.a); this.a = w; } this.a.set(v, this.n); this.n += 8; } }

const G: Spot = newSpot(), H: Spot = newSpot();
let [gx, gy] = [0, 0];
/** How the ground leans there, in the frame. */
function lean(L: Land, x: number, y: number, z: number): number { L.beside(x, y, 0.15, 0); const a = L.ground(TO[0], TO[1], H).z - z; L.beside(x, y, 0, 0.15); const b = L.ground(TO[0], TO[1], H).z - z; gx = a / 0.15; gy = b / 0.15; return Math.sqrt(gx * gx + gy * gy); }
const overOf = (L: Land, x: number, y: number, z: number): number => { const c = L.water(x, y); return c === null ? 9 : z - c.ws; };
function lay(L: Land, R: Rows, x: number, y: number, z: number, size: number, round: boolean, h: number, nx: number, ny: number): void { const over = overOf(L, x, y, z); L.out(x, y); R.push(TO[0], TO[1], z, round ? -size : size, h & 0xffffff, nx, ny, over); }
/** Deep soil everywhere and no water near: no small stone can lie there. Asked at a few places, before thousands are. */
function grownOver(L: Land, x0: number, y0: number, x1: number, y1: number): boolean { if (L.life < 2 || L.sand) return false; for (let b = 0; b <= 4; b += 1) for (let a = 0; a <= 4; a += 1) { const x = x0 + (a * (x1 - x0)) / 4, y = y0 + (b * (y1 - y0)) / 4; if (L.water(x, y) !== null) return false; L.matter(x, y, G); if (G.soil < 0.3) return false; } return true; }

/** THE STONES of one size in a square. (A generator, as all that takes long: whoever makes it can stop between two lots and hear what is wanted now.) */
export function* stones(L: Land, c: number, B: Box, R: Rows): Generator<undefined, void> {
  const size = SIZES[c], net = NET[c], s = L.seed, i0 = Math.floor(B.x0 / net), i1 = Math.ceil(B.x1 / net), j0 = Math.floor(B.y0 / net), j1 = Math.ceil(B.y1 / net), { area } = L;
  for (let b0 = Math.floor(j0 / LOT); b0 * LOT < j1; b0 += 1) for (let a0 = Math.floor(i0 / LOT); a0 * LOT < i1; a0 += 1) {
    yield; const most = grownOver(L, Math.max(B.x0, a0 * LOT * net), Math.max(B.y0, b0 * LOT * net), Math.min(B.x1, (a0 + 1) * LOT * net), Math.min(B.y1, (b0 + 1) * LOT * net)) ? GREEN[c] : 0.86; if (most === 0) continue;
    for (let J = Math.max(j0, b0 * LOT); J < Math.min(j1, (b0 + 1) * LOT); J += 1) for (let I = Math.max(i0, a0 * LOT); I < Math.min(i1, (a0 + 1) * LOT); I += 1) {
      const r = rnd(I, J, s + 300 + c) / area; if (r > most) continue; const x = (I + 0.15 + 0.7 * rnd(I, J, s + 310 + c)) * net, y = (J + 0.15 + 0.7 * rnd(I, J, s + 320 + c)) * net; if (!inside(B, x, y)) continue;
      const lumps = clamp(1 + 0.9 * noise(x / (size * 14), y / (size * 14), s + 330 + c)); if (r > 0.85 * lumps) continue;
      L.ground(x, y, G); const { z, cut } = G; L.matter(x, y, G); if (r > EARTH[c] * lumps && covered(L, G, x, y, cut)) continue; const steep = lean(L, x, y, z); if (steep > 1.3) continue;
      const over = overOf(L, x, y, z); if (over < -3) continue; /* (Nothing is laid on the bottom of a lake or a sea.) */ const on = topOf(L, G, x, y, cut, steep, over); if (r > LIES[on][c] * lumps) continue; if (L.sand && on === ON.SAND && G.sand > 0.35) continue;
      const n = 1 / Math.sqrt(1 + gx * gx + gy * gy); lay(L, R, x, y, z, size * (0.62 + 0.75 * rnd(I, J, s + 340 + c)), on === ON.GRAVEL || (cut > 0.05 && G.worn > 0), hash(I, J, s + 350 + c), -gx * n, -gy * n);
    }
  }
}
/** THE GREAT ONES that rolled there out of a face, METRE's own. */
export function rolled(L: Land, B: Box, R: Rows): void { const S = L.rolled; for (let q = 0; q < S.length; q += 4) { const x = S[q], y = S[q + 1]; if (!inside(B, x, y)) continue; const { z } = L.ground(x, y, G); lean(L, x, y, z); const n = 1 / Math.sqrt(1 + gx * gx + gy * gy); lay(L, R, x, y, z, S[q + 2], false, hash(S[q + 3], 7, L.seed), -gx * n * 0.6, -gy * n * 0.6); } }
/** THOSE THAT LOOK OUT OF A CUT BANK, and those that have fallen out of it, two metres of a stretch at a time. */
export function* banks(L: Land, B: Box, R: Rows): Generator<undefined, void> {
  const WALL = 0.1, s = L.seed;
  for (let k = 0; k < L.reaches.length; k += 1) { yield; const { own, long } = L.reaches[k], from = Math.imul(own | 0, 7919);
    for (let I2 = 0; I2 * 2 < long; I2 += 1) for (let side = 0; side < 2; side += 1) {
      const way = side ? 1 : -1; if (!L.bank(k, Math.min(long, I2 * 2 + 1), 0.15, way) || BANK[0] < B.x0 - 4 || BANK[0] > B.x1 + 4 || BANK[1] < B.y0 - 4 || BANK[1] > B.y1 + 4) continue;
      for (let d = 0; d < 20; d += 1) for (let b = 0; b < 30; b += 1) {
        const I = from + I2 * 20 + d, J = b + side * 40, r = rnd(I, J, s + 360) / L.area; if (r > 0.5) continue; const along = (I2 * 20 + d + rnd(I, J, s + 361)) * WALL;
        if (along > long || !L.bank(k, along, -0.25 + (b + rnd(I, J, s + 362)) * WALL, way)) continue; const [x, y, z, ox, oy] = BANK; if (!inside(B, x, y)) continue;
        L.beside(x, y, ox * -0.03, oy * -0.03); const { cut } = L.ground(TO[0], TO[1], G); if (cut < 0.1 || Math.abs(L.ground(x, y, G).z - z) > 0.2) continue; /* (Only where the bank as it is drawn stands there: another stretch may have cut it away, or it isn't so high.) */ L.matter(x, y, G); const under = cut - G.soil - G.sand, many = under > 0 ? 0.5 : cut < G.soil ? 0.02 : 0; if (r > many) continue;
        const b2 = rnd(I, J, s + 363), size = 0.04 + 0.26 * b2 * b2 * b2, sunk = size * (0.05 + 0.3 * rnd(I, J, s + 365)); if (noise(((from & 1023) * 20 + I2 * 20 + d) * WALL / 1.3, (b * WALL) / 0.35, s + 366 + side) < -0.12) continue;
        L.beside(x, y, -ox * sunk, -oy * sunk); lay(L, R, TO[0], TO[1], z - size * 0.2, size, true, hash(I, J, s + 364), ox * 0.35, oy * 0.35);
      }
      for (let d = 0; d < 26; d += 1) {
        const I = from + I2 * 26 + d, along = I2 * 2 + 2 * rnd(I, side, s + 368); if (rnd(I, side, s + 367) > 0.62 || along > long || !L.bank(k, along, 0.15, way)) continue; const [x0, y0, z0, ox, oy] = BANK;
        const b2 = rnd(I, side, s + 369), size = 0.06 + 0.3 * b2 * b2, far = 0.05 + 0.75 * rnd(I, side, s + 370) * rnd(I, side, s + 371) + size * 0.4; L.beside(x0, y0, ox * far, oy * far); const [x, y] = TO; if (!inside(B, x, y)) continue;
        const { z } = L.ground(x, y, G); if (z > z0 + 0.3) continue; lay(L, R, x, y, z, size, true, hash(I, side, s + 372), 0, 0);
      }
    } }
}

/** WHAT GROWS, one rank of tufts in a square: x, y, z, what it is, its rank (0 to 1), how tall, its own number, in flower or not. */
export function* tufts(L: Land, r: number, B: Box, R: Rows): Generator<undefined, void> {
  if (L.life < 2) return; const s = L.seed, hi = 4 ** -r, low = r === RANKS - 1 ? 0 : hi / 4, i0 = Math.floor(B.x0 / TUFTS), i1 = Math.ceil(B.x1 / TUFTS), j0 = Math.floor(B.y0 / TUFTS), j1 = Math.ceil(B.y1 / TUFTS);
  for (let J = j0; J < j1; J += 1) { if ((J & 7) === 0) yield; for (let I = i0; I < i1; I += 1) {
    const rank = rnd(I, J, s + 405); if (rank >= hi || rank < low) continue; const x = (I + rnd(I, J, s + 401)) * TUFTS, y = (J + rnd(I, J, s + 402)) * TUFTS, taken = rnd(I, J, s + 403) / L.area; if (!inside(B, x, y)) continue;
    L.ground(x, y, G); const { z, cut } = G, c = L.water(x, y), over = c !== null && c.river ? z - c.ws : 9;
    // (WHERE THE LAST FLOOD STOOD it left what floated on it: sticks and stalks in a line along its edge, thickest in the bays.)
    if (L.life > 2 && over > 0.62 && over < 1.5 && taken < 0.62 * smooth(1 - Math.abs(over - 1.02 - 0.1 * noise(x / 7, y / 7, s + 411)) / 0.17) * clamp(0.35 + 1.3 * noise(x / 5, y / 5, s + 412))) { L.out(x, y); R.push(TO[0], TO[1], z + 0.03, ON.STICK, rank, 0.10 + 0.16 * rnd(I, J, s + 406), hash(I, J, s + 408) & 0xffffff, -1); continue; }
    if (cut > 0.3) continue; L.matter(x, y, G); const steep = lean(L, x, y, z), on = topOf(L, G, x, y, cut, steep), kind = GROW[on]; if (kind === undefined || taken > kind.all * clamp(1.05 + 0.5 * noise(x / 1.1, y / 1.1, s + 404))) continue;
    if (c !== null && c.ws > z + (on === ON.REED ? 0.5 : 0.03)) continue;
    const wi = wild(x, y, G.wet, s), own = rnd(I, J, s + 409), bloom = on !== ON.REED && on !== ON.HEATH && own < 0.42 * wi.herbs * (on === ON.DRY ? 0.5 : 1) ? clamp(Math.floor((wi.which + 0.35 * (rnd(I, J, s + 410) - 0.5)) * 4), 0, 3) : -1;
    const tall = kind.tall * (0.5 + 1.0 * wi.rank) * (0.7 + 0.6 * rnd(I, J, s + 406) + 0.25 * noise(x / 3.1, y / 3.1, s + 407)); L.out(x, y); R.push(TO[0], TO[1], z, on, rank, tall, hash(I, J, s + 408) & 0xffffff, bloom);
  } }
}

/* ---- TREES, grown and not drawn (`Temp/valley/trees.cjs`, grow): year by year each bud asks how much light comes to it past everything over it; what a branch earns decides how much it may grow, and one that earns too little is let go. */
type Way = { lead: number; flat: number; up: number; stems: number };
const KINDS: readonly Way[] = [{ lead: 0.545, flat: 0.72, up: 0.10, stems: 1 }, { lead: 0.47, flat: 0.95, up: 0.06, stems: 5 }, { lead: 0.64, flat: 0.30, up: 0.20, stems: 1 }, { lead: 0.5, flat: 0.8, up: 0.05, stems: 3 }];
/** The wind's push on every new shoot, east and north. (Where `LOOK_ON`: a breath of it, or all tall trees of a wood lean one way.) And how stout a stem is at its foot, as a share of its height: 0: as stout as the twigs it carries make it. */
const PUSH: readonly [number, number] = LOOK_ON ? [0.010, 0.007] : [0.045, 0.034], STOUT = LOOK_ON ? 0.0095 : 0;
const AIR = 36, shadow = new Float32Array(AIR * AIR * AIR);
export type Grown = { wood: Float32Array; leaves: Float32Array };
/** TREES GROWN BEFORE, for of one tree there are several lists (`SHARES`): so many bytes of them, the one longest unasked for goes first and is grown again if it must be. */
export class Trees {
  private readonly all = new Map<number, Grown>(); bytes = 0;
  constructor(readonly most: number) {}
  get size(): number { return this.all.size; }
  has(own: number): boolean { return this.all.has(own); }
  get(own: number): Grown | undefined { const g = this.all.get(own); if (g !== undefined) { this.all.delete(own); this.all.set(own, g); } return g; }
  set(own: number, g: Grown): void { this.all.set(own, g); this.bytes += g.wood.byteLength + g.leaves.byteLength; for (const [k, o] of this.all) { if (this.bytes <= this.most || k === own) break; this.all.delete(k); this.bytes -= o.wood.byteLength + o.leaves.byteLength; } }
}
/** `near`: the crowns round about it (x, y from its foot, high, wide), which take light from it on their side. Gives branches (from x, y, z, how thick, to x, y, z, how thick) and leaves (x, y, z, way out, light, own number). */
export function grow(t: Tree, near: readonly (readonly [number, number, number, number])[]): Grown {
  const K = KINDS[t.kind], { no } = t, years = Math.min(19, t.years), bush = t.high < 3.4 && t.kind !== 2, step = clamp(t.high / 17, 0.13, 0.42), cell = Math.max(0.3, t.high / 24), mid = AIR / 2; shadow.fill(0);
  const X: number[] = [], Y: number[] = [], Z: number[] = [], DX: number[] = [], DY: number[] = [], DZ: number[] = [], from: number[] = [], next: number[] = [], side: number[] = [], bud: number[] = [], axil: number[] = [], turnOf: number[] = [], gone: number[] = [];
  const cellOf = (x: number, y: number, z: number): number => { const i = Math.floor(x / cell + mid), j = Math.floor(y / cell + mid), k = Math.floor(z / cell); return i < 0 || j < 0 || k < 0 || i >= AIR || j >= AIR || k >= AIR ? -1 : (k * AIR + j) * AIR + i; };
  const shade = (x: number, y: number, z: number, by: number): void => { const i = Math.floor(x / cell + mid), j = Math.floor(y / cell + mid), k = Math.floor(z / cell); let a = by; for (let q = 0; q < 7; q += 1) { const kk = k - q; if (kk < 0) break; if (kk < AIR) for (let b = Math.max(0, j - q); b <= Math.min(AIR - 1, j + q); b += 1) for (let c = Math.max(0, i - q); c <= Math.min(AIR - 1, i + q); c += 1) shadow[(kk * AIR + b) * AIR + c] += a; a *= 0.62; } };
  for (const [nx, ny, high, wide] of near) for (let a = 0; a < 26; a += 1) { const w = hash(a, no, 721) & 15, r = wide * rnd(a, no, 722), z = high * (0.35 + 0.6 * rnd(a, no, 723)); shade(nx + WX[w] * r, ny + WY[w] * r, z, 0.16); }
  const lightAt = (x: number, y: number, z: number): number => { const k = cellOf(x, y, z); return k < 0 ? 1 : Math.max(0, 1 - shadow[k]); };
  const node = (p: number, x: number, y: number, z: number, dx: number, dy: number, dz: number, turn: number): number => { const n = X.length; X.push(x); Y.push(y); Z.push(z); DX.push(dx); DY.push(dy); DZ.push(dz); from.push(p); next.push(-1); side.push(-1); bud.push(1); axil.push(1); turnOf.push(turn); gone.push(0); shade(x, y, z, 0.17); return n; };
  /** The way a side shoot sets out: leaned from its branch, the next one always more than a third of a turn round. */
  const sideWay = (n: number): Three => { let [ux, uy, uz] = Math.abs(DZ[n]) < 0.9 ? [DY[n], -DX[n], 0] : [1, 0, 0]; let l = Math.sqrt(ux * ux + uy * uy + uz * uz) || 1; ux /= l; uy /= l; uz /= l; const vx = DY[n] * uz - DZ[n] * uy, vy = DZ[n] * ux - DX[n] * uz, vz = DX[n] * uy - DY[n] * ux, w = turnOf[n], c = WX[w], s = WY[w], k = 0.8 + 0.35 * rnd(no, n, 724), a0 = K.flat, x = DX[n] * a0 + (ux * c + vx * s) * k, y = DY[n] * a0 + (uy * c + vy * s) * k, z = DZ[n] * a0 + (uz * c + vz * s) * k; l = Math.sqrt(x * x + y * y + z * z) || 1; return [x / l, y / l, z / l]; };
  const stems = K.stems > 1 ? K.stems - 1 + (no % 3) : t.kind === 2 ? 1 : bush ? 2 + (no % 4) : no % 5 === 0 ? 2 : 1, roots: number[] = [];
  for (let s = 0; s < stems; s += 1) { const w = (no + s * 6) & 15, out = stems === 1 ? 0.06 : 0.42, l = Math.sqrt(1 + out * out); roots.push(node(-1, WX[w] * 0.05 * s, WY[w] * 0.05 * s, step * 0.5, (WX[w] * out) / l, (WY[w] * out) / l, 1 / l, w)); }
  const lead = bush && t.kind === 0 ? 0.5 : K.lead, more = 1.45 + 1.1 * t.wet, Q: number[] = [], V: number[] = [];
  for (let y = 0; y < years && X.length < 1500; y += 1) {
    const n = X.length; Q.length = n; V.length = n;
    // LIGHT, from the tips to the foot.
    const count = new Int32Array(n); for (let k = n - 1; k >= 0; k -= 1) { if (gone[k]) { Q[k] = 0; continue; } let q = 0; const l = lightAt(X[k], Y[k], Z[k] + cell * 0.6); if (bud[k]) q += l; if (axil[k]) q += l * 0.6; count[k] += 1; if (next[k] >= 0) { q += Q[next[k]]; count[k] += count[next[k]]; } if (side[k] >= 0) { q += Q[side[k]]; count[k] += count[side[k]]; } Q[k] = q; }
    // A BRANCH that earns too little for its length is let go.
    for (let k = 0; k < n; k += 1) if (side[k] >= 0 && count[side[k]] > 3 && Q[side[k]] / count[side[k]] < 0.17) { const drop = [side[k]]; while (drop.length > 0) { const d = drop.pop() as number; gone[d] = 1; if (next[d] >= 0) drop.push(next[d]); if (side[d] >= 0) drop.push(side[d]); } side[k] = -1; }
    // GROWTH, from the foot to the tips: more to whoever has more light, and a little more to the leader.
    for (const r of roots) V[r] = more * Math.min(Q[r], 90) * (0.85 + 0.3 * rnd(no, y, 725));
    for (let k = 0; k < n; k += 1) {
      if (gone[k]) continue; const v = V[k], l = lightAt(X[k], Y[k], Z[k] + cell * 0.6), qm = next[k] >= 0 ? Q[next[k]] : bud[k] ? l : 0, qs = side[k] >= 0 ? Q[side[k]] : axil[k] ? l * 0.6 : 0, sum = lead * qm + (1 - lead) * qs; if (sum <= 0) continue; const vm = (v * lead * qm) / sum, vs = v - vm;
      const shoot = (p: number, power: number, dir: Three): number => { const m = Math.min(3, Math.floor(power)); if (m < 1) return -1; const long = step * Math.min(1.25, 0.75 + (power / m) * 0.25); let [first, last, dx, dy, dz] = [-1, p, ...dir];
        for (let a = 0; a < m; a += 1) {
          let [best, bx, by, bz] = [-1, 0, 0, 0]; for (let w = 0; w < 10; w += 1) { const q = (w * 2 + (no & 1)) & 15, cx = w < 8 ? WX[q] : 0, cy = w < 8 ? WY[q] : 0, cz = w < 8 ? 0.35 : 1, li = lightAt(X[last] + (dx + cx) * cell * 1.3, Y[last] + (dy + cy) * cell * 1.3, Z[last] + (dz + cz) * cell * 1.3) + 0.02 * rnd(no + w, last, 726); if (li > best) { best = li; bx = cx; by = cy; bz = cz; } }
          const g = bush ? Math.min(0.05, K.up) : K.up, will = t.kind === 2 ? 0.14 : t.kind === 3 ? 0.42 : 0.26; dx += bx * 0.24 + PUSH[0] + (rnd(no, last * 3 + a, 727) - 0.5) * will; dy += by * 0.24 + PUSH[1] + (rnd(no, last * 3 + a, 728) - 0.5) * will; dz += bz * 0.16 + g + (rnd(no, last * 3 + a, 729) - 0.5) * will * 0.7; const l2 = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1; dx /= l2; dy /= l2; dz /= l2;
          const z = Math.max(0.08, Z[last] + dz * long), c = node(last, X[last] + dx * long, Y[last] + dy * long, z, dx, dy, dz, (turnOf[last] + 6 + (hash(no, last, 730) & 1)) & 15); if (first < 0) first = c; else next[last] = c; if (last !== p) bud[last] = 0; last = c;
        } return first; };
      if (next[k] >= 0) V[next[k]] = vm; else if (bud[k] && vm >= 1) { const c = shoot(k, vm, [DX[k], DY[k], DZ[k]]); if (c >= 0) { next[k] = c; bud[k] = 0; } }
      if (side[k] >= 0) V[side[k]] = vs; else if (axil[k] && vs >= 1) { const c = shoot(k, vs, sideWay(k)); if (c >= 0) { side[k] = c; axil[k] = 0; } }
    }
  }
  // HOW THICK: each branch as much wood as all it carries.
  const n = X.length, R2 = new Float64Array(n), thick = 1 + 0.055 * Math.max(0, t.years - 19), twig = 0.0042 * (t.kind === 3 ? 1.15 : 1); for (let k = n - 1; k >= 0; k -= 1) { if (gone[k]) continue; if (R2[k] === 0) R2[k] = twig * twig; if (from[k] >= 0) R2[from[k]] += R2[k] * 1.04; }
  let top = 0.1; for (let k = 0; k < n; k += 1) if (!gone[k] && Z[k] > top) top = Z[k]; const size = clamp(t.high / top, 0.6, 1.5), wood: number[] = [], leaves: number[] = [], stem = new Float64Array(n), fat = (q: number): number => { const v = Math.sqrt(R2[q]) * size; return Math.max(stem[q], v * (1 + (thick - 1) * smooth((v - 0.012) / 0.05))); };
  if (STOUT > 0) for (const r of roots) for (let k = r; k >= 0 && !gone[k]; k = next[k]) stem[k] = ((STOUT * t.high) / Math.sqrt(roots.length)) * Math.max(0, 1 - (0.95 * Z[k]) / top) ** 0.8;
  for (let k = 0; k < n; k += 1) {
    if (gone[k] || (t.dead && R2[k] < twig * twig * 2.5)) continue; const p = from[k], r1 = fat(k), r0 = p < 0 ? r1 * 1.5 : Math.min(fat(p), r1 * 1.5); wood.push(p < 0 ? X[k] * size : X[p] * size, p < 0 ? Y[k] * size : Y[p] * size, p < 0 ? -0.15 : Z[p] * size, r0, X[k] * size, Y[k] * size, Z[k] * size, r1);
    if (t.dead || R2[k] > twig * twig * 9) continue; const li = lightAt(X[k], Y[k], Z[k] + cell * 0.6), many = (t.kind === 2 ? 4 : 2) + (R2[k] < twig * twig * 3 ? (t.kind === 3 ? 4 : 3) : 0); if (li < 0.05) continue;
    for (let q = 0; q < many; q += 1) { const h = hash(no, k * 8 + q, 731), w = h & 15, f = rnd(no, k * 8 + q, 732), out = 0.06 + 0.13 * rnd(no, k * 8 + q, 733), x = X[k] - DX[k] * step * f + WX[w] * out, y = Y[k] - DY[k] * step * f + WY[w] * out, z = Z[k] - DZ[k] * step * f + 0.05 * (((h >>> 4) & 15) / 15 - 0.3), ox = x * 0.9 + WX[w] * 0.35, oy = y * 0.9 + WY[w] * 0.35, oz = (Z[k] - top * 0.42) * 0.8 + 0.5, l = Math.sqrt(ox * ox + oy * oy + oz * oz) || 1; leaves.push(x * size, y * size, z * size, ox / l, oy / l, oz / l, li, h & 0xffffff); }
  }
  // (The valley's lists held these as doubles; a leaf's own number, 24 bits, is whole in a float too.)
  return { wood: Float32Array.from(wood), leaves: Float32Array.from(leaves) };
}
/** Each share's wood (thicker than, up to) and leaves (their number from, below): what is told from beyond 82 m, from beyond 56, and from nearer only. */
const SHARES = { B: [0.0165, 9, 0, 0.15], H: [0.0095, 0.0165, 0.15, 0.35], G: [-1, 0.0095, 0.35, 9] } as const;
/** One tree's rows: its wood (thicker than `least`) and its leaves; `thin`: for far off, one leaf in sixteen. */
export function treeRows(L: Land, t: Tree, g: Grown, thin: boolean, wood: Rows, leaf: Rows, share: readonly [number, number, number, number] | null = null): void {
  const wants = (thick: number): boolean => share === null || (thick > share[0] && thick <= share[1]), wantsLeaf = (rank: number): boolean => share === null || (rank >= share[2] && rank < share[3]);
  const w = g.wood, l = g.leaves;
  if (t.dead === 2) {
    // One that has fallen lies as the ground does, away from the wind or down the slope; its twigs are long gone, and it has sunk in a little.
    const highAt = (x: number, y: number): number => { L.into(x, y); return L.high(TO[0], TO[1]); }, a = highAt(t.x + 2, t.y) - highAt(t.x - 2, t.y), b = highAt(t.x, t.y + 2) - highAt(t.x, t.y - 2); let dx = 0.8 - a * 1.5 + (rnd(t.no, 1, 761) - 0.5), dy = 0.6 - b * 1.5 + (rnd(t.no, 2, 761) - 0.5); const m = Math.sqrt(dx * dx + dy * dy) || 1; dx /= m; dy /= m; const far = t.high, z0 = highAt(t.x, t.y);
    // (It touches the ground with foot and tip: over a hollow it would hang, over a hump lie buried. So it rolls on, a sixteenth of a turn to either side by turns, till it lies nowhere more than two hands off; if there is no such way, the best there is.)
    let up = 0, least = 1e9, [bx, by] = [dx, dy]; for (let q = 0; q < 16 && least > 0.4; q += 1) { const w = (q & 1 ? (q + 1) >> 1 : 16 - (q >> 1)) & 15, x = dx * WX[w] - dy * WY[w], y = dx * WY[w] + dy * WX[w], rise = (highAt(t.x + x * far, t.y + y * far) - z0) / far; let off = 0; for (let k = 1; k < 8; k += 1) off = Math.max(off, Math.abs(z0 + (rise * far * k) / 8 - highAt(t.x + (x * far * k) / 8, t.y + (y * far * k) / 8))); if (off < least) { least = off; up = rise; bx = x; by = y; } } dx = bx; dy = by;
    /* (Thin branches stand up from it to the side they grew to; a thick stem lies on its own bend.) */ const put = (x: number, y: number, z: number, thick: number): Three => { const e = x * dx + y * dy, s = -x * dy + y * dx; return [t.x + dx * z - dy * s, t.y + dy * z + dx * s, z0 + up * z + 0.06 + Math.max(-0.05, e * 0.55 * (1 - 0.9 * smooth((thick - 0.02) / 0.04)) + 0.12)]; };
    for (let q = 0; q < w.length; q += 8) { if (w[q + 3] < (thin ? 0.05 : 0.016) || !wants(w[q + 3])) continue; const A = put(w[q], w[q + 1], Math.max(0, w[q + 2]), w[q + 3]), C = put(w[q + 4], w[q + 5], w[q + 6], w[q + 7]); wood.push(A[0], A[1], A[2], -w[q + 3], C[0], C[1], C[2], w[q + 7] + 10 * t.kind); } return;
  }
  let stem = CROWNS_ON ? 0 : Infinity; if (CROWNS_ON) for (let q = 3; q < w.length; q += 8) if (w[q] > stem) stem = w[q]; // (OVER THE CROWNS: a young tree's stem is thinner than that, and its leaves would hang in the air.)
  for (let q = 0; q < w.length; q += 8) if ((!thin || w[q + 3] > 0.045 || w[q + 3] > stem * 0.5) && wants(w[q + 3])) wood.push(w[q] + t.x, w[q + 1] + t.y, w[q + 2] + t.z, w[q + 3] * (t.dead ? -1 : 1), w[q + 4] + t.x, w[q + 5] + t.y, w[q + 6] + t.z, w[q + 7] + 10 * t.kind);
  for (let q = 0; q < l.length; q += 8) { const h = l[q + 7], rank = rnd(h, t.no, 741); if ((thin && rank > 1 / 16) || !wantsLeaf(rank)) continue; leaf.push(l[q] + t.x, l[q + 1] + t.y, l[q + 2] + t.z, rank, l[q + 3], l[q + 4], l[q + 6] * (l[q + 5] < 0 ? -1 : 1), (h & 0x1fffff) + t.kind * 0x200000); }
}
/** The crowns that shade a tree, of all that stand near it. */
export function crowns(all: readonly Tree[], t: Tree): [number, number, number, number][] { const near: [number, number, number, number][] = []; for (const q of all) { if (q === t || q.dead) continue; const dx = q.x - t.x, dy = q.y - t.y, r = q.wide + t.wide + 0.8; if (dx * dx + dy * dy < r * r) near.push([dx, dy, q.high, q.wide]); } return near; }

/* ---- THE GROUND AS IT IS DRAWN, asked where the dice fall. */
/** A sample of METRE at a face's middle, metres: the net's own measure. */
export const UNIT = ((2 / 65536) * RADIUS) / CORE;
/** The last place looked at, and of which square (what was found there stands in `AT`, which all squares share). */
let whose: Layers | null = null, lu = NaN, lv = NaN, found = false;
/** The bend between four samples (`finer.ts`, W): the land between METRE's samples as the drawer lays it. */
const bend = (a: number, b: number, c: number, d: number, t: number): number => (((-t + 2) * t - 1) * t * 0.5) * a + (((3 * t - 5) * t * t + 2) * 0.5) * b + (((-3 * t + 4) * t + 1) * t * 0.5) * c + ((t - 1) * t * t * 0.5) * d;
/**
 * The land of one square of level 8. `fine`: the drawer's own square of a finer level that a place lies in, whose ground is read instead where it is there (what lies at one's feet has to lie on the ground to the centimetre).
 * `middle`: whose east, north and up the rows are told in, a unit way.
 */
/** Running water's face as rows of seven corners, ten numbers each (`near.ts`, Things.water), and its stretches: first row, steps, box. */
export type Flow = { body: Float32Array; parts: number[][] };
export type Drawn = Land & { /** The water of all lines whose knots lie in a square of the net. */ streams(B: Box): Flow; /** The finer squares, where they are to be asked. */ fine: ((i: number, j: number) => Square | null) | null };
export function drawnLand(S: Square, middle: Three, fine: Drawn['fine'] = null, level = 10): Drawn {
  const N = S.layers as Layers, T = S.stands as Stands, F = FACES[S.f], X0 = S.i * CORE, Y0 = S.j * CORE, { along, skew, over, knots } = N, seed = (T.seed + S.f * 7907) | 0;
  const l = Math.hypot(middle[0], middle[2]), e: Three = [middle[2] / l, 0, -middle[0] / l], n: Three = [middle[1] * e[2], middle[2] * e[0] - middle[0] * e[2], -middle[1] * e[0]], more = 4 ** (level - 8), last = SIDE - 1.001;
  /** A place of the face, samples from the square's corner, in the frame. */
  const frame = (u: number, v: number): void => { const a = -1 + ((X0 + u) / (65536 * CORE)) * 2, b = -1 + ((Y0 + v) / (65536 * CORE)) * 2, x = F[0] + a * F[3] + b * F[6], y = F[1] + a * F[4] + b * F[7], z = F[2] + a * F[5] + b * F[8], d = x * middle[0] + y * middle[1] + z * middle[2]; TO[0] = ((x * e[0] + y * e[1] + z * e[2]) / d) * RADIUS; TO[1] = ((x * n[0] + y * n[1] + z * n[2]) / d) * RADIUS; };
  /** ...and back. */
  const sample = (east: number, north: number): void => { const p = [0, 1, 2].map((c) => middle[c] + (e[c] * east + n[c] * north) / RADIUS), d = p[0] * F[0] + p[1] * F[1] + p[2] * F[2]; TO[0] = (((p[0] * F[3] + p[1] * F[4] + p[2] * F[5]) / d + 1) / 2) * 65536 * CORE - X0; TO[1] = (((p[0] * F[6] + p[1] * F[7] + p[2] * F[8]) / d + 1) / 2) * 65536 * CORE - Y0; };
  // How the net's two ways lie to east and north, over a square of 200 m the same: samples for a metre east, a metre north.
  sample(0, 0); const [su, sv] = TO; sample(10, 0); const eu = (TO[0] - su) / 10, ev = (TO[1] - sv) / 10; sample(0, 10); const nu = (TO[0] - su) / 10, nv = (TO[1] - sv) / 10;
  const read = (A: Float32Array, u: number, v: number): number => { const x = clamp(u + EDGE, 0, last), y = clamp(v + EDGE, 0, last), c = x | 0, r = y | 0, s = x - c, t = y - r, k = r * SIDE + c; return (A[k] * (1 - s) + A[k + 1] * s) * (1 - t) + (A[k + SIDE] * (1 - s) + A[k + SIDE + 1] * s) * t; };
  const curved = (A: Float32Array, u: number, v: number): number => { const x = clamp(u + EDGE, 1, SIDE - 2.001), y = clamp(v + EDGE, 1, SIDE - 2.001), c = x | 0, r = y | 0, s = x - c, k = r * SIDE + c, at = (q: number): number => bend(A[q - 1], A[q], A[q + 1], A[q + 2], s); return bend(at(k - SIDE), at(k), at(k + SIDE), at(k + 2 * SIDE), y - r); };
  // The finer squares lie `more` to a side; a place past the square's rim is read out of its rimmost one's own edge, so nothing of a neighbour is asked.
  let had: Square | null = null, hi = -1, hj = -1, asked: Drawn['fine'] = null;
  const topAt = (u: number, v: number): number => { const { fine: finer } = L; if (finer !== null) { if (finer !== asked) { hi = -1; asked = finer; } const w = CORE / more, i = clamp(Math.floor(u / w), 0, more - 1), j = clamp(Math.floor(v / w), 0, more - 1); if (i !== hi || j !== hj) { had = finer(S.i * more + i, S.j * more + j); hi = i; hj = j; } if (had !== null && had.layers !== undefined) return read(had.layers.top, (u - i * w) * more, (v - j * w) * more); } return curved(N.top, u, v); };
  const short = new Map<number, readonly number[]>(), HALF = 0.5 * Math.hypot(along + Math.abs(skew), over) + 1e-6;
  /** Which stretches can be the nearest anywhere in one sample's cell: as `dig` leaves out what can't win (`bed.ts`), so the winner is the same one. */
  const canWin = (x: number, y: number, half: number, among_: readonly number[]): readonly number[] => {
    const low: number[] = [], who: number[] = []; let least = 1e9;
    for (const k of among_) { const o = k * 12, q = knots[o + 8] * 12, ux = along * (knots[q] - knots[o]) + skew * (knots[q + 1] - knots[o + 1]), uy = over * (knots[q + 1] - knots[o + 1]), px = along * (x - knots[o]) + skew * (y - knots[o + 1]), py = over * (y - knots[o + 1]), m = ux * ux + uy * uy, t = m > 1e-9 ? clamp((px * ux + py * uy) / m) : 0, wide = knots[q + 9] === k ? knots[q + 3] - knots[o + 3] : 0, d = Math.hypot(px - ux * t, py - uy * t) - (knots[o + 3] + wide * t), steep = (1 + (m > 1e-9 ? Math.abs(wide) / Math.sqrt(m) : 0)) * half * 1.0001 + 1e-6; if (d - steep > 6) continue; low.push(d - steep); who.push(k); if (d + steep < least) least = d + steep; }
    return who.filter((_, k) => low[k] <= least);
  }, all: number[] = [], wideOnes = new Map<number, readonly number[]>(); for (let k = 0; k * 12 < knots.length; k += 1) if (knots[k * 12 + 8] >= 0) all.push(k);
  /** (First for sixteen by sixteen cells together, then for the one out of what that left.) */
  const shortList = (c: number, r: number): readonly number[] => {
    const key = (r + 64) * 1024 + c + 64, had_ = short.get(key); if (had_ !== undefined) return had_; const C16 = c >> 4, R16 = r >> 4, k16 = (R16 + 8) * 64 + C16 + 8; let some = wideOnes.get(k16); if (some === undefined) { some = canWin(C16 * 16 + 24, R16 * 16 + 24, HALF * 16, all); wideOnes.set(k16, some); }
    const list = canWin(c + 16.5, r + 16.5, HALF, some); short.set(key, list); return list;
  };
  const near = (u: number, v: number): boolean => { if (N === whose && u === lu && v === lv) return found; whose = N; lu = u; lv = v; if (dry[clamp(Math.round(v + EDGE), 0, SIDE - 1) * SIDE + clamp(Math.round(u + EDGE), 0, SIDE - 1)] === 1) return (found = false); const list = shortList(Math.floor(u), Math.floor(v)); return (found = list.length > 0 && among(N, knots, u + 16, v + 16, list)); };
  const near8 = (A: Float32Array, u: number, v: number): number => A[clamp(Math.round(v + EDGE), 0, SIDE - 1) * SIDE + clamp(Math.round(u + EDGE), 0, SIDE - 1)];
  // WHAT NEEDN'T BE ASKED: samples with no line within a sample's way round them; samples whose neighbours are all worn by a river, or none.
  const dry = new Uint8Array(SIDE * SIDE), same = new Uint8Array(SIDE * SIDE).fill(2), up = S.up as Float32Array; for (let r = 2; r < SIDE - 2; r += 1) for (let c = 2; c < SIDE - 2; c += 1) { const k = r * SIDE + c; let none = true, all = 0; for (let b = -2; b <= 2; b += 1) for (let a = -2; a <= 2; a += 1) { const q = k + b * SIDE + a; if (up[q] !== 9) none = false; if (N.worn[q] > 0.5) all += 1; } dry[k] = none ? 1 : 0; same[k] = all === 0 ? 0 : all === 25 ? 1 : 2; }
  const water: Water = { ws: 0, river: false }, C = { ...AT }, reaches: Reach[] = [], ends: [number, number][] = []; for (let k = 0; k * 12 < knots.length; k += 1) { const o = k * 12, q = knots[o + 8]; if (q < 0) continue; const x = knots[q * 12] - knots[o], y = knots[q * 12 + 1] - knots[o + 1]; reaches.push({ own: knots[o + 11] % 2147483647, long: Math.hypot(along * x + skew * y, over * y) }); ends.push([k, q]); }
  const isWater = (u: number, v: number): boolean => { const k = S.kind[clamp(Math.round(v + EDGE), 0, SIDE - 1) * SIDE + clamp(Math.round(u + EDGE), 0, SIDE - 1)]; return k >= LAND.FRESH && k <= LAND.DEEP; };
  const L: Drawn & { rolled: number[]; trees: Tree[] } = {
    fine: null, seed, life: T.life, sand: T.dry > 0, area: (along * over) / (UNIT * UNIT), reaches,
    ground(x: number, y: number, o: Spot): Spot { const u = x / UNIT - X0, v = y / UNIT - Y0; let z = topAt(u, v); o.cut = 0; if (near(u, v)) { const b = bedAt(AT); if (b < z) { o.cut = AT.half < 2.2 && b > AT.level + 0.07 ? 0 : z - b; /* (a small stream's banks are grown over down to the water) */ z = b; } } o.z = z; return o; },
    matter(x: number, y: number, o: Spot): Spot { const u = x / UNIT - X0, v = y / UNIT - Y0; o.loose = 0; if (isWater(u, v)) { o.soil = o.sand = o.gravel = o.sun = o.snow = 0; o.wet = 1; o.worn = 1; return o; } { const p = clamp(u + EDGE, 0, last), q = clamp(v + EDGE, 0, last), c = p | 0, r = q | 0, s = p - c, t = q - r, k = r * SIDE + c, w0 = (1 - s) * (1 - t), w1 = s * (1 - t), w2 = (1 - s) * t, w3 = s * t, of = (A: Float32Array): number => A[k] * w0 + A[k + 1] * w1 + A[k + SIDE] * w2 + A[k + SIDE + 1] * w3; o.soil = of(N.soil); o.sand = of(N.sand); o.gravel = of(N.gravel); o.wet = of(N.wet); o.sun = of(N.sun); } o.snow = S.kind[clamp(Math.round(v + EDGE), 0, SIDE - 1) * SIDE + clamp(Math.round(u + EDGE), 0, SIDE - 1)] === LAND.SNOW ? 0.9 : 0;
      const even = same[clamp(Math.round(v + EDGE), 0, SIDE - 1) * SIDE + clamp(Math.round(u + EDGE), 0, SIDE - 1)]; if (even < 2) { o.worn = even; return o; }
      const j = (a: number, b: number): number => 0.85 * noise(x / 2.3 + a, y / 2.3 + b, seed + 942 + (a > 0 ? 1 : 0)) + 0.35 * noise(x / 0.7 + (a > 0 ? 5 : 0), y / 0.7 + (a > 0 ? 5 : 0), seed + 944 + (a > 0 ? 1 : 0)); o.worn = near8(N.worn, u + j(0, 0) / UNIT, v + j(3, 9) / UNIT) > 0.5 ? 1 : 0; return o; },
    high(x: number, y: number): number { return L.ground(x, y, H).z; },
    water(x: number, y: number): Water | null { const u = x / UNIT - X0, v = y / UNIT - Y0; if (near(u, v)) { water.ws = AT.level; water.river = AT.half > 2.2; return water; } if (isWater(u, v)) { water.ws = curved(N.top, u, v) + 5; water.river = false; return water; } /* (A sea or a lake: METRE gives its face, and nothing stands in it.) */ return null; },
    beside(x: number, y: number, east: number, north: number): void { TO[0] = x + (eu * east + nu * north) * UNIT; TO[1] = y + (ev * east + nv * north) * UNIT; },
    out(x: number, y: number): void { frame(x / UNIT - X0, y / UNIT - Y0); }, into(east: number, north: number): void { sample(east, north); TO[0] = (TO[0] + X0) * UNIT; TO[1] = (TO[1] + Y0) * UNIT; },
    rolled: [], trees: [],
    streams(B: Box): Flow {
      const rows: number[] = [], parts: number[][] = [], K = knots.length / 12, on = (k: number): number => knots[k * 12 + 8], main = (k: number): boolean => on(k) >= 0 && knots[on(k) * 12 + 9] === k, wayOf = (a: number, b: number): [number, number] => { const dx = knots[b * 12] - knots[a * 12], dy = knots[b * 12 + 1] - knots[a * 12 + 1]; return [along * dx + skew * dy, over * dy]; };
      const wet = (u: number, v: number): number => (near(u, v) ? AT.level - bedAt(AT) : 0), heightAt = (u: number, v: number): number => L.ground((u + X0) * UNIT, (v + Y0) * UNIT, H).z;
      for (let k0 = 0; k0 < K; k0 += 1) {
        if (on(k0) < 0 || (knots[k0 * 12 + 9] >= 0 && main(knots[k0 * 12 + 9]))) continue; let s = 0, k = k0, was: [number, number] | null = null, first = -1, steps = 0, box = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; const end = (): void => { if (first >= 0) { if (steps > 0) parts.push([first, steps, ...box]); else rows.length = first * 70; } first = -1; steps = 0; box = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; };
        // Down the line, knot by knot; a stretch belongs to the square its upper knot lies in, and its last row is the next one's first.
        for (let guard = 0; k >= 0 && on(k) >= 0 && guard < K; guard += 1) {
          const q = on(k), o = k * 12, p = q * 12, own = main(k), here_ = wayOf(k, q), long = Math.hypot(here_[0], here_[1]), next = own && on(q) >= 0 ? wayOf(q, on(q)) : here_, n = Math.max(1, Math.round(long / (knots[o + 3] > 1 ? 1 : 1.6))), one = (w: [number, number]): [number, number] => { const m = Math.hypot(w[0], w[1]) || 1; return [w[0] / m, w[1] / m]; }, mid = (a: [number, number], b: [number, number]): [number, number] => { const [x, y] = [one(a), one(b)]; return one([x[0] + y[0], x[1] + y[1]]); }, from = was === null ? one(here_) : mid(was, here_), to = mid(here_, next), mine = inside(B, (knots[o] - 16 + X0) * UNIT, (knots[o + 1] - 16 + Y0) * UNIT);
          if (!mine) end(); else for (let r = 0; r <= n; r += 1) {
            const t = r / n, mix = (w: number): number => (own ? knots[o + w] + (knots[p + w] - knots[o + w]) * t : knots[o + w]), half = mix(3), deep = mix(4), ws = knots[o + 2] + (knots[p + 2] - knots[o + 2]) * t, u = knots[o] - 16 + (knots[p] - knots[o]) * t, v = knots[o + 1] - 16 + (knots[p + 1] - knots[o + 1]) * t, [wx, wy] = one([from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t]);
            // (Aside of the line by so many metres, in samples.)
            const dv = wx / over, du = (-wy - skew * dv) / along, w = half + (half > 2 ? 1.6 : 0.5), aside = (m: number): [number, number] => [u + du * m, v + dv * m];
            // Where it runs in a greater one's water already it has no face of its own; nor where the ground has no bed for it, or it would hang in the air.
            let hangs = near(u, v) && AT.half > half * 1.3 && Math.abs(AT.aside) < AT.half; if (!hangs && half <= 2.2) { const g = heightAt(u, v); hangs = g > ws - 0.01 || g < ws - deep - 0.25; if (!hangs && [2 * (half + 0.35), -2 * (half + 0.35)].some((m) => near(...aside(m)) && AT.half > 2.2)) hangs = Math.min(heightAt(...aside(half + 0.35)), heightAt(...aside(-half - 0.35))) < ws - 0.12; }
            if (hangs) { end(); continue; } if (r === 0 && first >= 0) continue; if (steps === 32) { const keep = rows.slice(rows.length - 70); end(); first = rows.length / 70; rows.push(...keep); for (let c = 0; c < 7; c += 1) for (let a = 0; a < 3; a += 1) { box[a] = Math.min(box[a], keep[c * 10 + a]); box[a + 3] = Math.max(box[a + 3], keep[c * 10 + a]); } }
            const edge = (side: number): number => { for (let m = w; m > 0; m -= w / 24) if (wet(...aside(m * side)) > 0.02) return m; return w; }, eL = edge(-1), eR = edge(1); if (first < 0) first = rows.length / 70; else steps += 1;
            for (let m = 0; m < 7; m += 1) { const e = m / 3 - 1, a = e * w, far = e < 0 ? -e * -eL : e * eR; frame(...aside(far)); const [fx, fy] = TO; frame(...aside(a)); const [x, y] = TO; rows.push(x, y, ws, s + long * t, a, knots[o + 6] + (knots[p + 6] - knots[o + 6]) * t, Math.max(0.02, wet(...aside(far))), 0, fx - x, fy - y); box[0] = Math.min(box[0], x); box[1] = Math.min(box[1], y); box[2] = Math.min(box[2], ws); box[3] = Math.max(box[3], x); box[4] = Math.max(box[4], y); box[5] = Math.max(box[5], ws); }
          }
          s += long; was = here_; k = own ? q : -1;
        }
        end();
      }
      return { body: Float32Array.from(rows), parts };
    },
    bank(k: number, s: number, up: number, side: number): boolean {
      const [a, b] = ends[k], o = a * 12, q = b * 12, t = reaches[k].long > 0 ? s / reaches[k].long : 0, own = knots[q + 9] === a, mix = (w: number): number => (own ? knots[o + w] + (knots[q + w] - knots[o + w]) * t : knots[o + w]); C.half = mix(3); C.deep = mix(4); C.turn = mix(5); C.level = knots[o + 2] + (knots[q + 2] - knots[o + 2]) * t; const z = C.level + up; let lo = C.half * 0.9, high = C.half + 1.7;
      C.aside = high * side; if (bedAt(C) < z) return false; for (let m = 0; m < 9; m += 1) { const h = (lo + high) / 2; C.aside = h * side; if (bedAt(C) < z) lo = h; else high = h; }
      // (The stretch's way in metres on METRE's two square ways; `aside` counts to the left of it.)
      const dx = knots[q] - knots[o], dy = knots[q + 1] - knots[o + 1], wx = along * dx + skew * dy, wy = over * dy, m = Math.hypot(wx, wy) || 1, px = (-wy / m) * high * side, py = (wx / m) * high * side, du = (px - (skew * py) / over) / along, dv = py / over, u = knots[o] + dx * t - 16 + du, v = knots[o + 1] + dy * t - 16 + dv;
      frame(u - du, v - dv); const [x0, y0] = TO; frame(u, v); const r = Math.hypot(TO[0] - x0, TO[1] - y0) || 1; BANK[3] = (x0 - TO[0]) / r; BANK[4] = (y0 - TO[1]) / r; BANK[0] = (u + X0) * UNIT; BANK[1] = (v + Y0) * UNIT; BANK[2] = z; return true;
    },
  };
  for (let k = 0; k < T.stones.length; k += 6) L.rolled.push((T.stones[k] - 16 + X0) * UNIT, (T.stones[k + 1] - 16 + Y0) * UNIT, T.stones[k + 3], T.stones[k + 4] % 2147483647);
  for (let k = 0; k < T.trees.length; k += 10) { const u = T.trees[k] - 16, v = T.trees[k + 1] - 16; frame(u, v); const [x, y] = TO; L.trees.push({ x, y, z: L.ground((u + X0) * UNIT, (v + Y0) * UNIT, G).z, high: T.trees[k + 3], wide: T.trees[k + 4], years: T.trees[k + 5], kind: T.trees[k + 6], dead: T.trees[k + 7], wet: T.trees[k + 8], no: T.trees[k + 9] % 16777213, own: T.trees[k + 9] }); }
  L.fine = fine; return L;
}

/* ---- A JOB: one square's things of a class, ready to be laid down. */
/**
 * What is made together, by how far off it is told (metres, for 400 cells to a radian: `reach`), and in which squares: `level` 8 some 190 m, 9 some 48, 10 some 12 (at a face's middle; less toward its corners). In the order it is wanted: trees and great
 * stones first, tufts and pebbles last.
 */
export const CLASSES = { A: { level: 8, reach: 640 }, /** (Whole trees in three shares, by how far off each branch and leaf is told, `SHARES`: B from afar, H, and G the thin twigs and the rest of the leaves.) */ B: { level: 9, reach: 128 }, H: { level: 9, reach: 82 }, G: { level: 9, reach: 56 }, C: { level: 9, reach: 215 }, D: { level: 9, reach: 118 }, E: { level: 9, reach: 62 }, F: { level: 10, reach: 32 }, /** (The smallest pebbles, 3 cm.) */ I: { level: 10, reach: 18 }, /** Running water. */ W: { level: 8, reach: 300 } } as const;
export type Class = keyof typeof CLASSES;
/** `T`, its class, its square: `TA8/f/i/j`. */
export const thingsName = (c: Class, f: number, i: number, j: number): string => `T${c}${CLASSES[c].level}/${f}/${i}/${j}`;
/** What of the sky its leaves and grass take, over a sheet of samples fixed to the frame (`roof.ts`): sums, spread already, so whole squares can be added up and taken away again. Only samples that have any: where each is (x and y, 16 bits each, from `x`, `y`), and its sums, `each` of them: three of leaves, or one of grass. */
export type Patch = { x: number; y: number; at: Uint32Array; sums: Float32Array; each: 1 | 3 };
export type Things1 = { name: string; parts: Part[]; cut: Cut; roof: Patch | null; water?: Flow; /** How long its helper worked on it (milliseconds). */ ms?: number; /** Whose frame it is told in. */ at?: Three };
export const SHEET = { step: 0.625, spread: 2 } as const;
const BLADE = [0, 0, 0, 0, 0, 0.18, 0.154, 0.338, 0.2, 0.156, 0, 0, 0.14], LEAFY = 16 * 3 * 0.0033;

/** Rows from the frame of one place into that of another: some kilometres between them at the most. */
function carry(R: Rows, what: Part['what'], from: Three, to: Three): void {
  const axes = (q: Three): [Three, Three] => { const l = Math.hypot(q[0], q[2]), e: Three = [q[2] / l, 0, -q[0] / l]; return [e, [q[1] * e[2], q[2] * e[0] - q[0] * e[2], -q[1] * e[0]]]; }, [e, n] = axes(from), [E, N] = axes(to), a = R.a;
  const move = (o: number): void => { const x = a[o] / RADIUS, y = a[o + 1] / RADIUS; let X = 0, Y = 0, d = 0; for (let c = 0; c < 3; c += 1) { const p = from[c] + e[c] * x + n[c] * y; X += p * E[c]; Y += p * N[c]; d += p * to[c]; } a[o] = (X / d) * RADIUS; a[o + 1] = (Y / d) * RADIUS; };
  const c = e[0] * E[0] + e[1] * E[1] + e[2] * E[2], s = e[0] * N[0] + e[1] * N[1] + e[2] * N[2], m = Math.hypot(c, s), cu = c / m, su = s / m, turn = (o: number): void => { const x = a[o], y = a[o + 1]; a[o] = x * cu - y * su; a[o + 1] = x * su + y * cu; };
  for (let o = 0; o < R.n; o += 8) { move(o); if (what === 'wood') move(o + 4); else if (what === 'stone') turn(o + 5); else if (what === 'leaf') turn(o + 4); }
}
const TWIG = [0.12, 0.06, 0.03, 0.015, 0.0075];
/** `land`: the square of level 8 it lies in, in a frame of its own middle `from`; `at`: whose frame the rows are wanted in; `base`: the height the sheet is told from. `kept`: trees grown before (of one square there are two lists, for near by and for far off). */
export function* makeThings(name: string, land: Drawn, from: Three, at: Three, base: number, fine: Drawn['fine'], kept: { has(own: number): boolean; get(own: number): Grown | undefined; set(own: number, g: Grown): unknown }): Generator<undefined, Things1> {
  const c = name[1] as Class, [l, , i, j] = name.slice(2).split('/').map(Number), side = (CORE * UNIT) / 4 ** (l - 8), B: Box = { x0: i * side, y0: j * side, x1: (i + 1) * side, y1: (j + 1) * side }, parts: Part[] = [], rows: Float32Array[] = []; let all = 0; land.fine = c === 'F' || c === 'I' ? fine : null;
  /** Rows into lots of so many metres, so that only the nearest need their full shape. */
  const put = (what: Part['what'], R: Rows, cell: number, more: Partial<Part> = {}): void => {
    if (R.n === 0) return; carry(R, what, from, at); const lots = new Map<string, number[]>(); for (let o = 0; o < R.n; o += 8) { const k = cell > 0 ? `${Math.floor(R.a[o] / cell)},${Math.floor(R.a[o + 1] / cell)}` : ''; const g = lots.get(k); if (g === undefined) lots.set(k, [o]); else g.push(o); }
    for (const g of lots.values()) { const a = new Float32Array(g.length * 8); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, lo = 1e9, hi = -1e9; g.forEach((o, k) => { a.set(R.a.subarray(o, o + 8), k * 8); const x = R.a[o], y = R.a[o + 1], z = R.a[o + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < lo) lo = z; if (z > hi) hi = z; }); parts.push({ what, x: x0, y: y0, size: Math.max(x1 - x0, y1 - y0, 0.1), from: all, n: g.length, lo: lo - 0.5, hi: hi + (what === 'tuft' ? 2 : 1), ...more, ...(what === 'wood' ? { thick: TWIG.map((r) => { let n = 0; for (let k = 3; k < a.length; k += 8) if (Math.abs(a[k]) > r) n += 1; return n; }) } : {}) }); rows.push(a); all += a.length; }
  };
  const pile = function* (k: number, cell: number): Generator<undefined, void> { const R = new Rows(); yield* stones(land, k, B, R); put('stone', R, cell, { most: SIZES[k] * 1.4 }); }, grass = function* (r: number): Generator<undefined, void> { const R = new Rows(); yield* tufts(land, r, B, R); put('tuft', R, 4 * 2 ** r, { rank: r }); };
  const wood = function* (thin: boolean, share: readonly [number, number, number, number] | null = null): Generator<undefined, void> { const W = new Rows(), F = new Rows(); for (const t of land.trees) { land.into(t.x, t.y); if (!inside(B, TO[0], TO[1])) continue; const own = t.own ?? t.no; let g = kept.get(own); if (g === undefined) { g = grow(t, crowns(land.trees, t)); kept.set(own, g); } treeRows(land, t, g, thin, W, F, share); yield; } put('wood', W, 0, { thin: thin ? 1 : 0 }); put('leaf', F, 0, { thin: thin ? 1 : 0 }); };
  if (c === 'W') { // (Its corners into the other frame, and how far their true edge lies with them.)
    const F = land.streams(B); yield; const R = new Rows(), { body } = F; R.a = new Float32Array((body.length / 10) * 16); for (let k = 0, o = 0; k < body.length; k += 10, o += 16) { R.a[o] = body[k]; R.a[o + 1] = body[k + 1]; R.a[o + 8] = body[k] + body[k + 8]; R.a[o + 9] = body[k + 1] + body[k + 9]; } R.n = R.a.length; carry(R, 'tuft', from, at); for (let k = 0, o = 0; k < body.length; k += 10, o += 16) { body[k] = R.a[o]; body[k + 1] = R.a[o + 1]; body[k + 8] = R.a[o + 8] - R.a[o]; body[k + 9] = R.a[o + 9] - R.a[o + 1]; }
    for (const p of F.parts) { p[2] = p[3] = 1e9; p[5] = p[6] = -1e9; for (let k = p[0] * 70, e = (p[0] + p[1] + 1) * 70; k < e; k += 10) { p[2] = Math.min(p[2], body[k]); p[3] = Math.min(p[3], body[k + 1]); p[5] = Math.max(p[5], body[k]); p[6] = Math.max(p[6], body[k + 1]); } } return { name, parts: [], cut: cutTiles({ parts: [], body: new ArrayBuffer(0) }), roof: null, water: F };
  }
  let roof: Patch | null = null;
  if (c === 'A') { yield* wood(true); const R = new Rows(); rolled(land, B, R); put('stone', R, 32, { most: 6 }); yield* pile(5, 32); }
  else if (c === 'B' || c === 'G' || c === 'H') yield* wood(false, SHARES[c]);
  else if (c === 'C') { yield* pile(4, 12); yield* grass(3); yield* grass(4); }
  else if (c === 'D') { const R = new Rows(); yield* banks(land, B, R); put('stone', R, 4, { most: 0.35 }); yield* pile(3, 8); yield* grass(2); }
  else if (c === 'E') { yield* pile(2, 4); yield* grass(1); }
  else if (c === 'I') yield* pile(0, 3);
  else { yield* pile(1, 3); yield* grass(0); }
  yield;
  // THE SHEET OVER IT: the leaves by the far-off list, the grass by its ranks from the third on, which stand for sixteen times as many.
  if (c === 'A' || c === 'C') { const T: [Float32Array, number][] = parts.flatMap((p, k): [Float32Array, number][] => (p.what === 'leaf' ? [[rows[k], 0]] : p.what === 'tuft' ? [[rows[k], 1]] : [])); if (c === 'C') { const R = new Rows(); yield* tufts(land, 2, B, R); carry(R, 'tuft', from, at); T.push([R.a.subarray(0, R.n), 1]); } roof = sheetOf(T, base); }
  yield; const body = new Float32Array(all); let o = 0; for (const a of rows) { body.set(a, o); o += a.length; } const cut = cutTiles({ parts, body: body.buffer as ArrayBuffer }); cut.rows = cut.rows.slice(0, cut.things * 8); cut.box = cut.box.slice(0, cut.tiles * 6); return { name, parts, cut, roof };
}
/** Leaves (0) and grass (1) as sums over the sheet's samples, spread twice to all sides (`roof.ts`, tell). */
function sheetOf(T: readonly [Float32Array, number][], base: number): Patch | null {
  const { step, spread } = SHEET, more = spread * 2 + 1, per = 1 / (step * step); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [a] of T) for (let o = 0; o < a.length; o += 8) { const x = Math.floor(a[o] / step), y = Math.floor(a[o + 1] / step); if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } if (x1 < x0) return null;
  x0 -= more; y0 -= more; const w = x1 - x0 + more + 1, h = y1 - y0 + more + 1; let A = new Float32Array(w * h * 4), Q = new Float32Array(w * h * 4);
  for (const [a, what] of T) for (let o = 0; o < a.length; o += 8) { const k = ((Math.floor(a[o + 1] / step) - y0) * w + Math.floor(a[o] / step) - x0) * 4; if (what === 0) { const s = LEAFY * per, e = a[o + 2] - base; A[k] += s; A[k + 1] += s * e; A[k + 2] += s * e * e; } else A[k + 3] += a[o + 5] * (BLADE[a[o + 3]] ?? 0) * per * 16; }
  for (let turn = 0; turn < 2; turn += 1) for (const across of [true, false]) { const s = 1 / (2 * spread + 1), d = across ? 4 : w * 4, m = across ? w : h, lines = across ? h : w, next = across ? w * 4 : 4; for (let q = 0; q < lines; q += 1) for (let v = 0; v < 4; v += 1) { const b = q * next + v; let sum = 0; for (let k = 0; k < Math.min(m, spread); k += 1) sum += A[b + k * d]; for (let k = 0; k < m; k += 1) { if (k + spread < m) sum += A[b + (k + spread) * d]; if (k > spread) sum -= A[b + (k - spread - 1) * d]; Q[b + k * d] = sum * s; } } const was = A; A = Q; Q = was; }
  const each = T.some(([, what]) => what === 0) ? 3 : 1, f = each === 3 ? 0 : 3; let n = 0; for (let k = f; k < A.length; k += 4) if (A[k] > 1e-4) n += 1; const at = new Uint32Array(n), sums = new Float32Array(n * each); n = 0; for (let k = 0; k < w * h; k += 1) if (A[k * 4 + f] > 1e-4) { at[n] = (Math.floor(k / w) << 16) | (k % w); for (let v = 0; v < each; v += 1) sums[n * each + v] = A[k * 4 + f + v]; n += 1; } return { x: x0, y: y0, at, sums, each };
}
/** The middle of a square of level 8, a unit way. */
export const middleOf = (f: number, i: number, j: number): Three => facePoint(f, -1 + (i + 0.5) / 32768, -1 + (j + 0.5) / 32768, [0, 0, 0]);
