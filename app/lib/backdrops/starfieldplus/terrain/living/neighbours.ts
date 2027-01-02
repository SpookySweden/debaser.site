/**
 * LIVING: THE LAND BEYOND THE EDGE, the valley's real neighbours in the same world, reckoned coarsely. Each is its own piece of land, grown once as it is and boiled down to a small table: bands of 100 m of height, in each the low ground beside brooks, whose roots reach their water, and the rest, each parted again by how much water its ground holds (stony ground dries first) and by whether it looks to the sun (reckoned without these, a dry time's thirst came out a third too small, and a quarter of itself in a cold valley).
 * Its days go by the valley's own laws (sky, soil, grass), with one number for a part where the valley has thousands of places. Left out: fires, water running from place to place, and that a storm leaves half a land dry (a part gets the mean of it).
 */
import type { Sky } from '../../../../life/core/sim/Sky';
import { LAWS } from '../alive/laws';
import { N as SIDE, type Piece } from '../alive/land';
import { between, stepCost } from '../alive/places';
import { clamp, field, whole } from '../alive/whole';
import { LIVE, MM, part } from './laws';
import { open, type Beasts, type Maps } from './maps';
import { inStorm, setMiddle, skyOf, weatherOf, type Weather } from './weather';

/** A part of a band: hectares of open ground; what of 100 is open, wood, reed and stone there; the ground's room for water (sixteenths of mm); its warmth off the sea's (tenths); hectares that can be tilled. Then how it stands today: water in the ground, under it, as snow and on the leaves, grass (kilos a hectare). */
export type Part = { high: number; low: boolean; ha: number; open: number; wood: number; reed: number; stone: number; holds: number; off: number; till: number; soil: number; table: number; snow: number; skin: number; green: number; straw: number; damp: number; /** Made since it was last asked (kilos a hectare). */ made: number };
export type Near = { at: string; ha: number; parts: Part[] };
/** A GRAZING GROUND over there, as alive/places.ts finds them here (some seven hectares): a part of its own, where it lies in its piece, and whose it is (-1: no herd's). */
export type Pasture = Part & { x: number; y: number; own: number };
/** What is kept of a neighbour: where it lies, its sky's own numbers, its land in bands (nobody grazes those: they are for whoever asks what the land is like), its grazing grounds, and how many beasts its herds begin with. */
export type Kept = Near & { sky: Pick<Piece, 'f' | 'i' | 'j' | 'seed' | 'heat' | 'mm' | 'lat' | 'lean'>; middle: number; pastures: Pasture[]; herds: number[]; /** The middle of its ground to be tilled, and, for each of its eight sides ((dx + 1) * 3 + dy + 1, as it lies from whoever comes), whether one comes there only through water over 3 dm deep. */ field: { x: number; y: number; wade: boolean[] } };
/** ...and as the valley has it. `come`: from each of our grounds to the edge it shares with us, `deep`: from that edge to each of its grounds (decimetres on the flat, as `between` counts ways; -1: none). Then its own herds (`out`: where each is today), today's warmth, what lies there of beasts (kilos; it doesn't come back into the grass: left out), how much was grazed there. */
export type Land = Kept & { come: number[]; deep: number[]; beasts: Beasts[]; warm: number; dung: number; taken: number; /** Hectares that can be tilled; the way there from our nearest edge to the middle of that ground (metres by foot; days at 20 km a day, ours; whether water over 3 dm deep lies across every way); its last twelve months, the newest last. */ till: number; way: { metres: number; days: number; river: boolean }; months: Month[]; /** THE EVENING's own numbers: kept with the place, never read or changed here. */ theirs: Record<string, number> };

/** A month there: which twelfth of the year (0 from day 0 on), how many of its days are counted so far, its mean warmth (tenths of a degree) and water in the ground (share of full), degrees over 5 a day summed (no day over 22), and how dry the ground to be tilled was: (0.45 - water) / 0.45, summed over the days it was under. */
export type Month = { twelfth: number; days: number; warm: number; wet: number; degreeDays: number; thirst: number };
/** Can a place be tilled? (THE EVENING's word: meadow over 40 in 100, wood under 40, reed under 30, under 15 in 100 steep, dry.) */
export const tills = (m: Maps, c: number): boolean => { const { P } = m; return P.deep[c] === 0 && m.holds[c] > 0 && P.meadow[c] > 40 && m.wood[c] < 40 && P.reed[c] < 30 && P.steep[c] < 15; };
type Sum = Part & { n: number };
const none = (high: number, low: boolean): Sum => ({ high, low, ha: 0, open: 0, wood: 0, reed: 0, stone: 0, holds: 0, off: 0, till: 0, soil: 0, table: 0, snow: 0, skin: 0, green: 0, straw: 0, damp: 50, made: 0, n: 0 });
/** One place more. (Each counts by how much of it is open: it is the grass's ground that is asked for.) */
function add(m: Maps, p: Sum, c: number): void { const { P } = m, o = open(m, c); p.n += o; p.ha += (P.area * o) / 1e6; p.open += o * o; p.wood += o * m.wood[c]; p.reed += o * P.reed[c]; p.stone += o * P.stone[c]; p.holds += o * m.holds[c]; p.off += o * m.off[c]; p.soil += o * m.soil[c]; p.table += o * m.table[c]; p.snow += o * m.snow[c]; p.green += o * m.green[c]; p.straw += o * m.straw[c]; if (tills(m, c)) p.till += (P.area * o) / 1e6; }
function mean({ n, ...p }: Sum): Part { for (const k of ['open', 'wood', 'reed', 'stone', 'holds', 'off', 'soil', 'table', 'snow', 'green', 'straw'] as const) p[k] /= n; return p; }
const isLow = (m: Maps, c: number): boolean => m.F.over[c] < 12 && (m.F.brook[c] === 0 || m.F.wide[c] < LIVE.ground);
/** A piece of land boiled down. */
export function boil(m: Maps): Near {
  const { P } = m, by = new Map<number, Sum>();
  for (let c = 0; c < 65536; c += 1) {
    if (m.holds[c] === 0 || open(m, c) === 0) continue; const low = isLow(m, c), band = Math.floor(P.high[c] / 1000), face = m.off[c] + (P.high[c] * LIVE.lapse) / 10000, key = ((band * 2 + (low ? 1 : 0)) * 16 + Math.min(15, Math.floor(m.holds[c] / (20 * MM)))) * 3 + (face < -3 ? 0 : face > 3 ? 2 : 1);
    let p = by.get(key); if (p === undefined) { p = none(band * 100, low); by.set(key, p); } add(m, p, c);
  }
  const parts = [...by].sort((a, b) => a[0] - b[0]).map(([, p]) => mean(p));
  return { at: `${P.f}/${P.i}/${P.j}`, ha: parts.reduce((s, p) => s + p.ha, 0), parts };
}
/** Its grazing grounds, each boiled down by itself. */
export function pasturesOf(m: Maps): Pasture[] {
  const { L } = m, own = new Map<number, number>(); L.herds.forEach((h, k) => { for (const g of h.grounds) own.set(g, k); });
  return L.grounds.map((g, k) => { const cells = g.cells.filter((c) => m.holds[c] > 0 && open(m, c) > 0), low = cells.filter((c) => isLow(m, c)).length * 2 > cells.length, p = none(0, low); for (const c of cells) add(m, p, c); return { ...mean(p), high: Math.floor(m.P.high[g.seed] / 10), x: g.seed % SIDE, y: Math.floor(g.seed / SIDE), own: own.get(k) ?? -1 }; });
}
/** Of a storm's rain so much falls on the mean of the whole land (1: as much as a front's). */
export function spreadOf(w: Weather): number { if (w.storm === null) return 1; let s = 0; for (let y = 8; y < 256; y += 16) for (let x = 8; x < 256; x += 16) s += inStorm(w.storm, y * 256 + x); return (s * 2) / 65536; }

/** What a piece of ground needs to have a day of water: how much it holds, what of 100 on it is open, wood, reed, stone, its warmth off the sea's, whether its roots reach a brook's water; then how it stands. `green`: kilos of leaf a hectare on the open part (from 2,000 on it drinks its full). */
export type Soil = Pick<Part, 'low' | 'open' | 'wood' | 'reed' | 'stone' | 'holds' | 'off' | 'soil' | 'table' | 'snow' | 'skin' | 'green'>;
/** A DAY OF WATER in one piece of ground, as water.ts has it for a place: snow, leaves first, the ground as far as it has room; what is over sinks; what stands on it drinks; beside a brook the roots reach down. `rain`: what falls on it today (sixteenths of mm). For a part of a neighbour, and for whoever has a ground of their own, say a field whose roots go deeper than grass. */
export function soilDay(p: Soil, w: Weather, rain: number): void {
  const t = w.warm + p.off; let come = 0;
  if (rain > 0) { if (t < LIVE.snows) p.snow += rain; else { const k = Math.max(0, Math.min(rain, (LIVE.wets[0] * (100 - p.wood) + LIVE.wets[1] * p.wood) * MM / 100 - p.skin)), melt = Math.min(p.snow, (rain * t) / 800); p.skin += k; p.snow -= melt; come = rain - k + melt; } }
  if (p.snow > 0 && t > 0) { const melt = Math.min(p.snow, (LIVE.melts * MM * t) / 10); p.snow -= melt; come += melt; }
  p.soil = Math.min(p.holds, p.soil + come); p.table -= p.table / LIVE.springs; const keep = (p.holds * LIVE.keeps) / 100;
  if (p.soil > keep) { const s = ((p.soil - keep) * LIVE.sinks) / 100; p.soil -= s; p.table += s; } else if (p.low) { const s = Math.min(keep - p.soil, 6 * MM, p.table); p.soil += s; p.table -= s; }
  if (t > 0 && p.snow < 1) { const leaf = p.wood * 1.1 + p.open * (0.35 + 0.65 * Math.min(1, p.green / 2000)) + p.reed * 1.1 + p.stone * 0.3; p.soil -= Math.min(p.soil, (LIVE.drinks * t * w.light * leaf * Math.min(1, p.soil / (0.5 * p.holds))) / 12000); }
  p.skin = Math.max(0, p.skin - Math.max(MM / 4, (LIVE.drinks * Math.max(0, t) * w.light) / 120));
}
/** One day on. */
export function nearDay(N: { parts: readonly Part[] }, w: Weather): void {
  const rain = w.rain * spreadOf(w), G = LIVE.grass;
  for (const p of N.parts) {
    soilDay(p, w, rain); const t = w.warm + p.off;
    /* GRASS, as green.ts has it. */
    const water = p.soil / (0.5 * p.holds), g = p.green, all = g + p.straw, heat = t <= 50 ? 0 : t < 170 ? (t - 50) / 120 : t < 300 ? 1 : Math.max(0.2, 1 - (t - 300) / 100), up = p.snow >= 1 ? 0 : Math.max(0, G.makes * heat * Math.min(1, water) * Math.min(1.15, w.light / 130) * (1 - all / G.most) * Math.min(1, (g + 250) / 1200));
    const dies = (g * (G.age + (water < 0.5 ? G.thirst * (1 - water * 2) : 0) + (t < 30 ? G.cold : 0))) / 1000, rot = (p.straw * G.rots * clamp(t, 0, 200) * (30 + p.damp)) / 1000 / 200 / 65;
    p.green = clamp(g + up - dies, 40, G.most); p.straw = clamp(p.straw + dies - rot, 0, G.most); p.made += up;
    const air = clamp(28 - t / 11, 6, 28); p.damp = rain > 2 * MM || p.snow >= 1 ? 100 : air + Math.max(0, p.damp - air) * 0.55;
  }
}

/** The neighbours set round the valley. `kept`: those of its eight that are land. */
export function settle(m: Maps, kept: readonly Kept[]): void {
  const { P, L } = m, cost = stepCost(P), H = LIVE.herd; m.rough = roughOf(m);
  m.near = kept.map((K) => {
    const dx = Math.sign(K.sky.i - P.i), dy = Math.sign(K.sky.j - P.j), edge: number[] = [];
    // (Where its land touches ours: a whole side, or a corner's last three quarters of a kilometre.)
    for (let c = 0; c < SIDE * SIDE; c += 1) { const x = c % SIDE, y = (c - x) / SIDE, u = dx < 0 ? x : SIDE - 1 - x, v = dy < 0 ? y : SIDE - 1 - y; if (dx !== 0 && dy !== 0 ? (u === 0 && v < 24) || (v === 0 && u < 24) : dx !== 0 ? u === 0 : v === 0) edge.push(c); }
    const F = field(SIDE, edge, () => 0, cost), across = (q: Pasture): number => { const u = dx === 0 ? 0 : dx > 0 ? q.x : SIDE - 1 - q.x, v = dy === 0 ? 0 : dy > 0 ? q.y : SIDE - 1 - q.y; return whole(Math.sqrt(u * u + v * v) * P.far[0] * m.rough); };
    const pastures = K.pastures.map((p) => ({ ...p })), home = (no: number): number => pastures.findIndex((p) => p.own === no);
    const metres = whole(across({ x: K.field.x, y: K.field.y } as Pasture) / 10);
    return { ...K, till: K.parts.reduce((s, p) => s + p.till, 0), way: { metres, days: metres / 20000, river: K.field.wade[(dx + 1) * 3 + dy + 1] }, months: [], parts: K.parts.map((p) => ({ ...p })), pastures, come: L.grounds.map((g) => (F.cost[g.seed] >= 0x3fffffff ? -1 : F.cost[g.seed])), deep: pastures.map(across), warm: 0, dung: 0, taken: 0, theirs: {}, beasts: K.herds.map((many, no) => ({ no, many, ground: home(no), x: 0, y: 0, at: -1, short: 0, hungry: 0, lack: 0, body: many * H.full, dry: 0, water: -1, out: -1 })) };
  });
  m.near.forEach((Q, k) => { for (const B of Q.beasts) { B.out = k; m.outside.came += B.body; } });
}
/** How much longer a way by foot is than the straight line, as our own valley has it between its herds' grounds: so the ways in a neighbour's land, of which only the places are kept, are reckoned. */
function roughOf(m: Maps): number {
  const { L, P } = m; let s = 0, n = 0; for (const h of L.herds) for (let a = 0; a < h.grounds.length; a += 1) for (let b = a + 1; b < h.grounds.length; b += 3) { const p = L.grounds[h.grounds[a]].seed, q = L.grounds[h.grounds[b]].seed, x = (p % SIDE) - (q % SIDE), y = Math.floor(p / SIDE) - Math.floor(q / SIDE), d = Math.sqrt(x * x + y * y) * P.far[0], w = between(L, h.grounds[a], h.grounds[b]); if (d < 5000 || w >= 0x1fffffff) continue; s += w / d; n += 1; } return n === 0 ? 1.3 : s / n;
}
const skies = new WeakMap<Land, { P: Piece; sky: Sky }>();
/** The weather of a day over a neighbour: under the valley's own sky, for it lies next door. */
export function skyNext(m: Maps, Q: Land, day: number): Weather {
  let s = skies.get(Q); if (s === undefined) { const P = { ...Q.sky, high: new Int32Array(0), deep: new Uint8Array(0) } as unknown as Piece; setMiddle(P, Q.middle); s = { P, sky: m.cut.skies === true ? skyOf(P, m.data) : m.sky }; skies.set(Q, s); }
  return weatherOf(s.P, s.sky, day, m.cut.skies === true ? null : m.P);
}
/** A DAY COUNTED INTO THE LAST TWELVE MONTHS: what a farmer there would know of them. */
function count(Q: Land, day: number): void {
  const k = Math.floor((((day % 365) + 365) % 365) * 12 / 365); let M = Q.months[Q.months.length - 1];
  if (M === undefined || M.twelfth !== k) { M = { twelfth: k, days: 0, warm: 0, wet: 0, degreeDays: 0, thirst: 0 }; Q.months.push(M); if (Q.months.length > 12) Q.months.shift(); }
  let ha = 0, wet = 0, till = 0, dry = 0; for (const p of Q.parts) { const q = p.soil / p.holds; ha += p.ha; wet += q * p.ha; till += p.till; if (q < 0.45) dry += ((0.45 - q) / 0.45) * p.till; }
  const t = Q.warm / 10; M.days += 1; M.warm += (Q.warm - M.warm) / M.days; M.wet += (wet / Math.max(1e-9, ha) - M.wet) / M.days; M.degreeDays += Math.max(0, Math.min(22, t) - 5); M.thirst += dry / Math.max(1e-9, till);
}
/** A day of all of them, each under its own sky. */
export function neighboursDay(m: Maps): void {
  for (const Q of m.near) {
    const w = skyNext(m, Q, m.day); nearDay(Q, w); nearDay({ parts: Q.pastures }, w); let o = 0; for (const p of Q.parts) o += p.off * p.ha; Q.warm = w.warm + o / Math.max(1, Q.ha); count(Q, m.day);
  }
}
/** Kilos a mouth can get on a ground there: what stands over its foot, if not too much snow lies on it. */
export const gives = (p: Part): number => (p.snow > 120 * MM ? 0 : Math.max(0, p.green + p.straw - LAWS.foot) * p.ha);
/** The way from one of its grounds to another. */
export const wayIn = (m: Maps, Q: Land, a: number, b: number): number => { const p = Q.pastures[a], q = Q.pastures[b], x = p.x - q.x, y = p.y - q.y; return whole(Math.sqrt(x * x + y * y) * m.P.far[0] * m.rough); };
/** A herd eats on one ground there, green and straw as they get them in the valley; `bulk`: how much more room a kilo of straw takes. Whole kilos. */
export function graze(Q: Land, ground: number, want: number, bulk: number, no: number, day: number): { green: number; straw: number } {
  const p = Q.pastures[ground], full = Math.min(1, (p.green + 400) / (p.green + p.straw + 400)), ate = Math.min(Math.ceil(want / (full + (1 - full) * bulk)), Math.floor(gives(p))); if (ate <= 0) return { green: 0, straw: 0 };
  const h = ate / p.ha, a = Math.min(p.green, Math.max(h - p.straw, (h * (p.green + 400)) / (p.green + p.straw + 400))); p.green -= a; p.straw -= h - a; Q.taken += ate;
  const green = Math.min(ate, part(a * p.ha, no, day + 41)); return { green, straw: ate - green };
}
/** Where its ground to be tilled lies, and from which sides one reaches it on foot. */
export function fieldOf(m: Maps): Kept['field'] {
  const { P } = m; let n = 0, sx = 0, sy = 0; for (let c = 0; c < SIDE * SIDE; c += 1) if (tills(m, c)) { n += 1; sx += c % SIDE; sy += Math.floor(c / SIDE); }
  const x = n === 0 ? SIDE / 2 : sx / n, y = n === 0 ? SIDE / 2 : sy / n, wade: boolean[] = []; let goal = -1, least = Infinity; for (let c = 0; c < SIDE * SIDE; c += 1) if (tills(m, c)) { const d = ((c % SIDE) - x) ** 2 + (Math.floor(c / SIDE) - y) ** 2; if (d < least) { least = d; goal = c; } }
  // (From that ground outward over all one can walk or wade: which sides are reached?)
  const seen = new Uint8Array(SIDE * SIDE), walk = goal < 0 ? [] : [goal]; if (goal >= 0) seen[goal] = 1; for (const c of walk) { const u = c % SIDE, v = Math.floor(c / SIDE); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = u + a, Y = v + b, q = Y * SIDE + X; if (X < 0 || Y < 0 || X >= SIDE || Y >= SIDE || seen[q] === 1 || P.deep[q] > 3 || P.steep[q] > LAWS.steepest) continue; seen[q] = 1; walk.push(q); } }
  for (let dx = -1; dx <= 1; dx += 1) for (let dy = -1; dy <= 1; dy += 1) { let can = false; for (let k = 0; k < SIDE && !can; k += 1) { const at = (X: number, Y: number): boolean => seen[Y * SIDE + X] === 1, u = dx > 0 ? 0 : SIDE - 1, v = dy > 0 ? 0 : SIDE - 1; if (dx !== 0 && dy !== 0) can = k < 24 && (at(u, v === 0 ? k : SIDE - 1 - k) || at(u === 0 ? k : SIDE - 1 - k, v)); else if (dx !== 0) can = at(u, k); else if (dy !== 0) can = at(k, v); } wade.push(!can); }
  return { x, y, wade };
}
