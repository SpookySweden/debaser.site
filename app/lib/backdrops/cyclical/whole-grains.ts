import { BELTS } from './one-dark';
import { EATS, lightIn, longIn, nearOf } from './whole-dark';
import { dotOver, SCALE } from './whole-ink';
import { ALL, ASKS, comesFrom, deepOf, ease, galaxiesIn, inLayer, keyOf, LAW, massOf, mixed, pointsOf, shareOf, sheetShare, STRIDE, TABLES, tablesOf, type GrainEye } from './whole-laws';
import type { Matter } from './whole-matter';
import { tonePlain, type Sheet } from './whole-paint';
import { MOMENTS, momentOf, thereOf, thickOf } from './whole-points';

/**
 * THE WHOLE ROAD, drawn by the processor straight from its laws (`whole-laws.ts`): what the card's drawing (`whole-card.ts`) is held against, cell by cell, and written in the same order as its code. One picture takes it a second or so; it is
 * for stills and checks, and for the day a computer without a card needs the near stages too.
 */
export type GrainAsk = { /** The growth of this moment (`Table.grow`). */ grown: number; eye: GrainEye; w: number; h: number; /** How strongly the universe burns, and what it has left (`inksAt`). */ lit: number; left: number; ground: readonly number[]; /** More or fewer points. */ fine?: number; /** Without its galaxies as dots (a bench). */ noDots?: boolean;
  /** How far before and behind the map's sheet matter shows, map widths (none said, or `ALL` and over: all of it). */ layer?: number;
  /** How much there is of the web at all, 0 to 1 (none said: all). */ light?: number;
  /** So many times its own light it is shown with (`gainAt`; none said: once): what was gathered, before it becomes ink. */ gain?: number;
  /** The map's own picture as dots on its sheet, where the body's middle lies on the map, and how much there is of it. */ sheet?: { its: Sheet; off: readonly number[] } | null; maps?: number;
  /** THE ONE DARK inside it: its middles (places as the eye's own `at`), how far it reaches from each, and the band before its edge where things are seen to go. ONE middle from outside. From within it is the same one, met from every side, for all of it closes
   * on itself: eight of them, about the place farthest off, where the last light is. */ dark?: { at: readonly (readonly [number, number, number])[]; r: number; band: number } | null };
export type GrainCells = { /** Light, how warm, how far back, how near the dark: whole numbers (`whole-ink.ts`). */ sums: Uint32Array; /** The dots' red, green and blue. */ dots: Uint32Array; /** The map's own dots': the same three, and how much of the cell they cover. */ sheet: Uint32Array; points: number; galaxies: number };

const TABLE = tablesOf();
/** Between two moments of the file: which, and how far on. */
export function betweenOf(grow: Float32Array, grown: number): { k: number; f: number } {
  const moment = Math.max(-1, momentOf(grow, grown));
  const k = Math.max(0, Math.min(MOMENTS - 2, Math.floor(moment)));
  return { k, f: Math.max(0, Math.min(1, moment - k)) };
}
const GONE = -9;
/** Drawn long by so much (`by`, towards the dark): never over its edge, and evenly, so that nothing piles up before it. */
const longer = (off: number, by: number): number => (by > 0 ? (off * by) / (off + by) : by);
const low = (v: number): number => (v << 16) >> 16;
const high = (v: number): number => v >> 16;

/**
 * Every dot as the eye has it: across, down, how far off; how thick matter lies about it, how hot it is. THE WHOLE CLOSES ON ITSELF: each dot is taken where it is nearest to what one looks at, round the box if need be (by where it began, so that what hangs
 * together stays together). So from within there is no edge anywhere, and who goes on comes round.
 */
const BOX = 2;
export function eyeDots({ count, home, dots, gap, step, grow }: Matter, grown: number, { at, cosTurn: ct, sinTurn: st, cosTip: cp, sinTip: sp, far }: GrainEye): Float32Array {
  const { k, f } = betweenOf(grow, grown);
  const out = new Float32Array(count * 5);
  for (let i = 0, o = 0; i < count; i += 1, o += 5) {
    const a = (k * count + i) * 2;
    const b = a + count * 2;
    const begun = home[i];
    const way = (one: number, two: number, c: number): number => {
      const from = (((begun >>> (c * 8)) & 255) + 0.25) * gap - 1 - at[c];
      return from - BOX * Math.round(from / BOX) + (one + (two - one) * f) * step;
    };
    const x = way(low(dots[a]), low(dots[b]), 0);
    const y = way(high(dots[a]), high(dots[b]), 1);
    const z = way(low(dots[a + 1]), low(dots[b + 1]), 2);
    const Z = z * ct - x * st;
    out[o] = x * ct + z * st;
    out[o + 1] = y * cp - Z * sp;
    out[o + 2] = far + Z * cp + y * sp;
    const thick = (dots[a + 1] >>> 16) & 255;
    out[o + 3] = thick + (((dots[b + 1] >>> 16) & 255) - thick) * f;
    out[o + 4] = dots[a + 1] >>> 24;
  }
  return out;
}

export function layGrains(matter: Matter, ask: GrainAsk): GrainCells {
  const { w, h, eye: { far, per, at, cosTurn, sinTurn, cosTip, sinTip }, fine = 1, layer = ALL, light = 1 } = ask;
  const { n, side, gap, which, pieces } = matter;
  const now = eyeDots(matter, ask.grown, ask.eye);
  const sums = new Uint32Array(w * h * 4);
  const over = new Uint32Array(w * h * 3);
  const scale = per * far;
  const mass = massOf(gap);
  const own = new Float32Array(8 * 5);
  const corner = (X: number, Y: number, Z: number, c: number): number => (((Z + (c >> 2)) % side) * side + ((Y + ((c >> 1) & 1)) % side)) * side + ((X + (c & 1)) % side);
  const q = new Float32Array(5);
  let [points, galaxies] = [0, 0];
  /** A place in the piece, from its eight dots. */
  const place = (u: number, v: number, t: number): void => {
    for (let c = 0; c < 5; c += 1) {
      const line = (a: number): number => own[a * 5 + c] + (own[(a + 1) * 5 + c] - own[a * 5 + c]) * u;
      const [front, back] = [line(0) + (line(2) - line(0)) * v, line(4) + (line(6) - line(4)) * v];
      q[c] = front + (back - front) * t;
    }
  };
  /** How much of what lies at `q` is in the layer that is shown. */
  const shown = (): number => (layer >= ALL ? 1 : inLayer(at[2] + ((q[2] - far) * cosTip - q[1] * sinTip) * cosTurn + q[0] * sinTurn, layer));
  /** How much it stands clear of its neighbours on the screen. */
  const clear = (thick: number, g: number, away: number): number => ease(((g * TABLE[TABLES.gap + thick]) / Math.sqrt(away) - LAW.apart) / LAW.over);
  const middles = (ask.dark?.at ?? []).map((p) => {
    const [x, y, z] = [0, 1, 2].map((c) => p[c] - at[c]);
    const Z = z * cosTurn - x * sinTurn;
    return [x * cosTurn + z * sinTurn, y * cosTip - Z * sinTip, far + Z * cosTip + y * sinTip] as const;
  });
  const { r: reach, band } = ask.dark ?? { r: 0, band: 1 };
  /** What the dark does to what lies at `q` (`whole-paint.ts`, `layPlain`, has the same for one): draws it in, and says how far through its band it is (`one-dark.ts`); `GONE`: it is in it, or behind it. */
  const darkened = (luck: number): number => {
    if (middles.length === 0) return BELTS.gold;
    let gap = Infinity;
    for (const m of middles) {
      const d = Math.hypot(q[0] - m[0], q[1] - m[1], q[2] - m[2]) - reach;
      gap = Math.min(gap, d);
    }
    if (gap <= 0) return GONE;
    const through = Math.max(BELTS.gold, 1 - gap / band);
    // (Each side of it pulls, and draws it long its own way: between two of them it goes neither way more, and nothing is torn there.)
    const [x, y, z] = q;
    for (const m of middles) {
      const d = Math.hypot(x - m[0], y - m[1], z - m[2]);
      const off = d - reach;
      const t = Math.max(0, 1 - off / EATS.falls);
      const goes = (off * EATS.pull * t * t + longer(off, (luck - 0.5) * band * longIn(1 - off / band))) / d;
      if (goes === 0) continue;
      q[0] -= (x - m[0]) * goes;
      q[1] -= (y - m[1]) * goes;
      q[2] -= (z - m[2]) * goes;
    }
    const pp = q[0] * q[0] + q[1] * q[1] + q[2] * q[2];
    for (const m of middles) {
      const pc = q[0] * m[0] + q[1] * m[1] + q[2] * m[2];
      if (pc > 0 && pc < pp && m[0] * m[0] + m[1] * m[1] + m[2] * m[2] - (pc * pc) / pp < reach * reach) return GONE;
    }
    return through;
  };
  /** (Its galaxies grow old with it: red and dim when next to nothing is left to burn.) */
  const late = ease((0.34 - ask.left) / 0.29);
  for (const piece of pieces) {
    const [X, Y, Z] = [piece & 255, (piece >>> 8) & 255, (piece >>> 16) & 255];
    for (let c = 0; c < 8; c += 1) {
      const from = which[corner(X, Y, Z, c)] * 5;
      for (let j = 0; j < 5; j += 1) own[c * 5 + j] = now[from + j];
    }
    let long = 0;
    for (const c of [1, 2, 4, 7]) long = Math.max(long, Math.hypot(own[c * 5] - own[0], own[c * 5 + 1] - own[1], own[c * 5 + 2] - own[2]));
    const nearest = LAW.passed * far;
    const middle = (own[2] + own[37]) / 2;
    if (long > LAW.torn || middle + long < nearest) continue;
    const wide = (long * scale) / Math.max(middle - long, nearest);
    const g0 = scale / Math.max(middle, nearest);
    const [cx, cy] = [w / 2 + ((own[0] + own[35]) / 2) * g0, h / 2 + ((own[1] + own[36]) / 2) * g0];
    if (cx < -wide || cy < -wide || cx > w + wide || cy > h + wide) continue;
    // (THE ROUND CUT IS OURS, and made here: about what one looks at, thinning out and never an edge. What the box tears by going round lies where it has thinned to nothing.)
    const from = [X, Y, Z].map((v, c) => {
      const d = (v + 0.75) * gap - 1 - at[c];
      return d - BOX * Math.round(d / BOX);
    });
    const here = Math.round(255 * thereOf(from[0], from[1], from[2]));
    if (here <= 5) continue;
    const there = here / 255;
    // (On trial: how far this one piece is drawn together, as a byte of thickness.)
    let drawn = 0;
    if (LAW.own > 0) {
      const way = (c: number, j: number): number => (own[35 + j] - own[j] + (c === 1 ? 1 : -1) * (own[5 + j] - own[30 + j]) + (c === 2 ? 1 : -1) * (own[10 + j] - own[25 + j]) + (c === 4 ? 1 : -1) * (own[20 + j] - own[15 + j])) / 4;
      const [a, b, c] = [1, 2, 4].map((k) => [way(k, 0), way(k, 1), way(k, 2)]);
      const holds = Math.abs(a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0]));
      drawn = Math.max(0, Math.min(255, (Math.log2(gap ** 3 / Math.max(1e-15, holds)) + 4) * 16));
    }
    const key = keyOf(X, Y, Z, n);
    const many = pointsOf(long, g0, gap, Math.max(middle, nearest), fine);
    const row = [0, 1, 2].map((c) => mixed(key, ASKS.row + c));
    for (let s = 0; s < many; s += 1) {
      const [u, v, t] = [0, 1, 2].map((c) => shareOf(LAW.loose > 0 ? mixed(row[c], s) : (row[c] + Math.imul(s, STRIDE[c])) >>> 0));
      place(u, v, t);
      const through = darkened(shareOf(mixed(key, 0x10000 + s)));
      if (through === GONE) continue;
      const away = q[2];
      const comes = comesFrom(away, far) * shown() * lightIn(through);
      if (comes <= 0) continue;
      const g = scale / away;
      const [x, y] = [w / 2 + q[0] * g, h / 2 + q[1] * g];
      if (x < 0 || y < 0 || x >= w || y >= h) continue;
      const thick = q[3] | 0;
      const l = ((mass * there * Math.min(1, many - s)) / many) * TABLE[TABLES.light + (LAW.own > 0 ? (thick + (drawn - thick) * LAW.own) | 0 : thick)] * (g / LAW.per) ** 2 * comes * (1 - LAW.theirs * clear(thick, g, away)) * LAW.whole;
      const o = ((y | 0) * w + (x | 0)) * 4;
      const units = Math.min(SCALE.most, Math.floor(l + 0.5));
      sums[o] += units;
      sums[o + 1] += (units * Math.floor(q[4])) >>> 8;
      sums[o + 2] += (units * deepOf(away, far)) >>> 8;
      sums[o + 3] += (units * Math.floor(255 * nearOf(through))) >>> 8;
      points += 1;
    }
    if (ask.noDots) continue;
    const mine = galaxiesIn(key, here, mass);
    for (let m = 0; m < mine; m += 1) {
      const from = ASKS.galaxies + m * ASKS.each;
      place(shareOf(mixed(key, from)), shareOf(mixed(key, from + 1)), shareOf(mixed(key, from + 2)));
      const through = darkened(0.5);
      if (through === GONE) continue;
      const away = q[2];
      const comes = comesFrom(away, far) * shown() * (1 - Math.max(0, through));
      if (comes <= 0) continue;
      const g = scale / away;
      const thick = q[3] | 0;
      const [x, y] = [w / 2 + q[0] * g, h / 2 + q[1] * g];
      const alone = clear(thick, g, away);
      if (alone <= 0 || x < 0 || y < 0 || x >= w || y >= h) continue;
      const lit = Math.min(1, (LAW.dot + LAW.great * TABLE[TABLES.great + (mixed(key, from + 3) >>> 24)]) * alone) * Math.sqrt(comes) * light * LAW.wholeDots * (LAW.hollow > 0 ? thickOf(thick) / (thickOf(thick) + LAW.hollow) : 1) * (1 - 0.5 * late);
      const old = Math.min(1, 0.1 + 0.5 * shareOf(mixed(key, from + 4)) + TABLE[TABLES.old + thick] + 0.7 * late);
      const ink = TABLE[TABLES.star + Math.floor(old * 255 + 0.5)];
      const o = ((y | 0) * w + (x | 0)) * 3;
      for (let c = 0; c < 3; c += 1) over[o + c] += Math.floor(((ink >>> (c * 8)) & 255) * lit + 0.5);
      galaxies += 1;
    }
  }
  return { sums, dots: over, sheet: laySheet(ask), points, galaxies };
}

/** The map's own dots, where they stand in space: each a cell at the map itself, closer together farther off. */
function laySheet({ sheet, maps = 0, w, h, eye: { at, cosTurn: ct, sinTurn: st, cosTip: cp, sinTip: sp, far, per } }: GrainAsk): Uint32Array {
  const out = new Uint32Array(w * h * 4);
  if (!sheet || maps <= 0) return out;
  const { its, off } = sheet;
  for (let i = 0; i < its.count; i += 1) {
    const l = sheetShare(its.inside[i], maps);
    if (l <= 0) continue;
    const [x, y] = [its.x[i] - off[0] - at[0], its.y[i] - off[1] - at[1]];
    const Z = -at[2] * ct - x * st;
    const away = far + Z * cp + y * sp;
    if (away < SCALE.passed) continue;
    const g = (per * far) / away;
    const [X, Y] = [w / 2 + (x * ct - at[2] * st) * g, h / 2 + (y * cp - Z * sp) * g];
    if (X < 0 || Y < 0 || X >= w || Y >= h) continue;
    const o = ((Y | 0) * w + (X | 0)) * 4;
    for (let c = 0; c < 3; c += 1) out[o + c] += Math.floor(((its.ink[i] >>> (c * 8)) & 255) * l * LAW.wholeDots + 0.5);
    out[o + 3] += Math.floor(l * LAW.covers + 0.5);
  }
  return out;
}

/** What was gathered as a picture: the web by its own scale, and over it the galaxies that stand alone. */
export function inkGrains({ sums, dots, sheet }: GrainCells, { w, h, lit, left, ground, light = 1, gain = 1 }: GrainAsk): Uint32Array {
  const out = new Uint32Array(w * h);
  tonePlain(sums, out, w, h, gain, light, ground, lit, left);
  for (let i = 0; i < w * h; i += 1) out[i] = dotOver(out[i], dots[i * 3], dots[i * 3 + 1], dots[i * 3 + 2]);
  for (let i = 0, o = 0; i < w * h; i += 1, o += 4) {
    const there = sheet[o + 3] / LAW.covers;
    if (there <= 0) continue;
    // (One dot to a cell covers it, as on the map. More of them are brighter together, but not as much as they are many.)
    const by = (there > 1 ? 1 / Math.sqrt(there) : 1) / LAW.wholeDots;
    const of = (c: number): number => Math.floor(Math.min(255, ((out[i] >>> (c * 8)) & 255) * Math.max(0, 1 - there) + sheet[o + c] * by));
    out[i] = (0xff000000 | (of(2) << 16) | (of(1) << 8) | of(0)) >>> 0;
  }
  return out;
}
export const grainPicture = (matter: Matter, ask: GrainAsk): { px: Uint32Array; points: number; galaxies: number } => {
  const got = layGrains(matter, ask);
  return { px: inkGrains(got, ask), points: got.points, galaxies: got.galaxies };
};
