/**
 * ALIVE: A HERD'S YEAR IS WRITTEN, NOT PLAYED. `yearOf` works out day by day on which ground a herd grazes and which cells of it, out of the land and the year's weather; `planOf` when it goes where on a day; `herdAt` where it is at a minute.
 * A year begins with the new grass at the herd's own night place and ends there, so it needs no year before it. Whole numbers decide.
 */
import { LAWS } from './laws';
import type { Piece } from './land';
import { DAYS, seasonOf, type Season } from './season';
import { between, drinkToDrink, type Herd, type Places } from './places';
import { wayDown, whole } from './whole';

/** One day: which ground, the cell the herd comes to, the cells it grazes, kilos it went without. */
export type Day = { ground: number; at: number; cells: readonly number[]; eaten: readonly number[]; short: number };
export type Year = { herd: Herd; year: number; S: Season; days: readonly Day[]; /** What was taken where: for each cell its days and kilos a hectare, in order. */ took: Map<number, [number, number][]> };

const seasons = new WeakMap<Piece, Map<number, Season>>();
export function seasonAt(P: Piece, year: number): Season { let m = seasons.get(P); if (m === undefined) { m = new Map(); seasons.set(P, m); } let s = m.get(year); if (s === undefined) { s = seasonOf(P, year); if (m.size > 6) m.clear(); m.set(year, s); } return s; }

/** Kilos a hectare standing on whole meadow at the end of a day, where `eaten` were taken this year. What has grown, less what was eaten; from autumn on it falls, and at the year's end it is where a year begins. */
export function stands(S: Season, day: number, eaten: number): number {
  const more = whole((S.makes * S.grown[day]) / 1000) - eaten;
  // (What was eaten down in winter stays short until the last month, when the first green comes up under it.)
  const left = more >= 0 ? 1000 - S.fallen[day] : day < DAYS - 30 ? 1000 : whole(((DAYS - 1 - day) * 1000) / 30);
  return LAWS.start + whole((more * left) / 1000);
}
export function yearOf(L: Places, herd: Herd, year: number): Year {
  const { P, grounds } = L, S = seasonAt(P, year), need = herd.many * LAWS.eats, took = new Map<number, [number, number][]>(), eaten = new Int32Array(P.high.length), days: Day[] = [];
  // (Never more than what stood there at the start and what has grown since: the green of the last month is the next year's.)
  const free = (c: number, d: number): number => Math.min(stands(S, d, eaten[c]), LAWS.start + whole((S.makes * S.grown[d]) / 1000) - eaten[c]) - LAWS.foot;
  const kilos = (c: number, d: number): number => { const v = free(c, d); return v <= 0 ? 0 : Math.floor((v * P.area * P.meadow[c]) / 1000000); };
  const onGround = (g: number, d: number): number => { let s = 0; for (const c of grounds[g].cells) s += kilos(c, d); return s; };
  let g = herd.home, x = -1, y = -1;
  for (let d = 0; d < DAYS; d += 1) {
    // THE NEXT GROUND, when this one doesn't fill them for the day any more: the one that gives the most grass for the walk, a week's at the most. (The last day they go home.)
    const here = onGround(g, d);
    if (d === DAYS - 1) { if (g !== herd.home) { g = herd.home; x = -1; } }
    else if (here < need) {
      let best = g, top = here, by = 5000;
      for (const k of herd.grounds) { if (k === g) continue; const way = between(L, g, k); if (way >= 90000) continue; const v = Math.min(7 * need, onGround(k, d)), w = 5000 + way; if (v * by > top * w) { best = k; top = v; by = w; } }
      if (best !== g) { g = best; x = -1; }
    }
    // WHICH OF IT TODAY: from where they stopped yesterday the nearest that isn't eaten yet.
    const G = grounds[g]; if (x < 0) { x = G.seed % 256; y = (G.seed - x) / 256; }
    const list = G.cells.map((c) => { const u = c % 256, v = (c - u) / 256; return [(u - x) ** 2 + (v - y) ** 2, c, kilos(c, d)]; }).filter((o) => o[2] > 0).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    let want = need, sx = 0, sy = 0; const cells: number[] = [], much: number[] = [];
    // (Round the first of them, so that a day's grass lies together.)
    if (list.length > 0) { const f = list[0][1], fx = f % 256, fy = (f - fx) / 256; for (const o of list) { const u = o[1] % 256, v = (o[1] - u) / 256; o[0] = (u - fx) ** 2 + (v - fy) ** 2; } list.sort((a, b) => a[0] - b[0] || a[1] - b[1]); }
    for (const [, c, k] of list) {
      if (want <= 0) break; const t = Math.min(want, k), ha = Math.min(free(c, d), Math.ceil((t * 1000000) / (P.area * P.meadow[c])));
      want -= t; cells.push(c); much.push(t); eaten[c] += ha; const log = took.get(c); if (log === undefined) took.set(c, [[d, ha]]); else log.push([d, ha]); sx += c % 256; sy += Math.floor(c / 256);
    }
    let at = G.seed; if (cells.length > 0) { const mx = whole(sx / cells.length), my = whole(sy / cells.length); at = cells.reduce((a, b) => { const e = (c: number): number => ((c % 256) - mx) ** 2 + (Math.floor(c / 256) - my) ** 2; return e(b) < e(a) ? b : a; }); x = at % 256; y = Math.floor(at / 256); }
    if (d === DAYS - 1) at = grounds[herd.home].seed;
    days.push({ ground: g, at, cells, eaten: much, short: want });
  }
  return { herd, year, S, days, took };
}

/** What a herd does: on its way, drinking, grazing, in the shade, resting for the night. */
export const DOES = { WAY: 0, DRINK: 1, GRAZE: 2, SHADE: 3, REST: 4 } as const;
/** From a minute of the day on: what, and along which cells (one: it stays there). `metres`: how long the way is. `for`: minutes. */
export type Step = { from: number; does: number; way: readonly number[]; metres: number; lasts: number };
const dirs = [1, 256, -1, -256, 257, 255, -257, -255];
export function metresOf(P: Piece, way: readonly number[]): number { let s = 0; for (let k = 1; k < way.length; k += 1) s += P.far[dirs.indexOf(way[k] - way[k - 1])]; return s / 10; }
/** A way that comes back on its own steps is cut short there. */
function straight(way: readonly number[]): number[] { const out: number[] = [], at = new Map<number, number>(); for (const c of way) { const had = at.get(c); if (had !== undefined) { while (out.length > had + 1) at.delete(out.pop()!); continue; } at.set(c, out.length); out.push(c); } return out; }

const nightOf = (L: Places, c: number): number[] => wayDown(L.night, c);
export function planOf(L: Places, Y: Year, day: number): Step[] {
  const { P, water, shade } = L, { S } = Y, T = Y.days[day], from = day === 0 ? Y.herd.night : nightOf(L, Y.days[day - 1].at).pop()!, out: Step[] = [];
  let t = Math.max(0, S.up[day] - 20);
  const hot = S.warm[day] + LAWS.noon >= LAWS.hot, set = S.down[day];
  const stay = (does: number, at: number, till: number): void => { if (till <= t) return; out.push({ from: t, does, way: [at], metres: 0, lasts: till - t }); t = till; };
  const go = (way: readonly number[]): void => { const w = straight(way), m = metresOf(P, w); if (w.length < 2) return; const l = Math.ceil(m / LAWS.walk); out.push({ from: t, does: DOES.WAY, way: w, metres: m, lasts: l }); t += l; };
  const takes = (way: readonly number[]): number => Math.ceil(metresOf(P, straight(way)) / LAWS.walk);
  if (t > 0) { out.push({ from: 0, does: DOES.REST, way: [from], metres: 0, lasts: t }); }
  // TO THE WATER at first light, over other drinking places if the ground is a new one; then to today's grass.
  const down = wayDown(water, T.at), a = water.to[from], b = water.to[T.at], drink = L.drinks[b];
  go([...wayDown(water, from), ...drinkToDrink(L, a, b).slice(1)]); stay(DOES.DRINK, drink, t + LAWS.drink); go([...down].reverse());
  const cover = hot && shade.to[T.at] >= 0 ? wayDown(shade, T.at) : [], rest = nightOf(L, T.at), home = takes(rest);
  // A HOT NOON in the shade of the wood's edge.
  if (cover.length > 1 && metresOf(P, cover) <= LAWS.shade && t < 780) { stay(DOES.GRAZE, T.at, Math.max(t, 690)); go(cover); stay(DOES.SHADE, cover[cover.length - 1], 900); go([...cover].reverse()); }
  // ...and once more to the water before the evening's grass.
  if (hot) { const one = takes(down); stay(DOES.GRAZE, T.at, Math.max(t, Math.min(1080, set - 2 * one - LAWS.drink - home - 30))); go(down); stay(DOES.DRINK, drink, t + LAWS.drink); go([...down].reverse()); }
  stay(DOES.GRAZE, T.at, set + 10 - home); go(rest); stay(DOES.REST, rest[rest.length - 1], 1440);
  return out;
}
/** Where the herd's middle is at a minute (from midnight) of a day: between which two cells and how far, and what it does. */
export function herdAt(L: Places, Y: Year, day: number, minute: number, plan = planOf(L, Y, day)): { x: number; y: number; does: number; step: Step } {
  let s = plan[0]; for (const o of plan) if (o.from <= minute) s = o;
  const w = s.way; if (w.length === 1) return { x: w[0] % 256, y: Math.floor(w[0] / 256), does: s.does, step: s };
  let left = Math.min(1, (minute - s.from) / s.lasts) * s.metres * 10, k = 1; for (; k < w.length - 1; k += 1) { const l = L.P.far[dirs.indexOf(w[k] - w[k - 1])]; if (left <= l) break; left -= l; }
  const l = L.P.far[dirs.indexOf(w[k] - w[k - 1])], u = Math.min(1, left / l), ax = w[k - 1] % 256, ay = Math.floor(w[k - 1] / 256); return { x: ax + ((w[k] % 256) - ax) * u, y: ay + (Math.floor(w[k] / 256) - ay) * u, does: s.does, step: s };
}
/** How high the grass stands on a cell's meadow at the end of a day (centimetres), and what it would be there if nobody had grazed. */
export function grassAt(P: Piece, S: Season, took: ReadonlyMap<number, readonly (readonly [number, number])[]>, cell: number, day: number): { high: number; whole: number } {
  let e = 0; for (const [d, k] of took.get(cell) ?? []) if (d <= day) e += k; return { high: stands(S, day, e) / LAWS.perCm, whole: stands(S, day, 0) / LAWS.perCm };
}
/** THE PATHS up to a day: for every cell how many went over it, each day's worth a little less until a season has gone. */
export function wearAt(L: Places, Ys: readonly Year[], day: number): Int32Array {
  const out = new Int32Array(256 * 256); for (const Y of Ys) for (let d = Math.max(0, day - LAWS.mends + 1); d <= day; d += 1) { const w = Y.herd.many * (LAWS.mends - (day - d)); for (const s of planOf(L, Y, d)) if (s.does === DOES.WAY) for (const c of s.way) out[c] += w; } for (let c = 0; c < out.length; c += 1) out[c] = whole(out[c] / LAWS.mends); return out;
}
