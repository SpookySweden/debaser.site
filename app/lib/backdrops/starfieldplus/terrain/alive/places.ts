/**
 * ALIVE: where on a piece of land they can drink, graze, rest and stand in the shade, and which herds that feeds. All of it follows from the land (laws.ts) and is worked out once for a piece, whatever the year.
 * No path and no place is set: a drinking place is where the bank is low and most ways end, a path is the easiest way there.
 */
import { LAWS } from './laws';
import { N, type Piece } from './land';
import { field, pick, wayDown, whole, type Field } from './whole';

export type Ground = { cells: readonly number[]; /** The one nearest to water: here they come in. */ seed: number; /** Tenths of a hectare of whole meadow. */ size: number };
export type Herd = { no: number; many: number; home: number; grounds: readonly number[]; /** Where a year begins and ends. */ night: number };
export type Places = {
  P: Piece;
  /** The ways to water, to the night's place, to shade. */
  water: Field; night: Field; shade: Field;
  /** Metres of way to water from each cell. */
  metres: Int32Array;
  drinks: readonly number[]; grounds: readonly Ground[]; /** Which ground a cell is of, -1 none. */ of: Int32Array;
  /** Between two drinking places: what the way costs, and the last place before the second one. */
  apart: Int32Array; via: Int32Array; joins: Map<number, readonly [number, number]>;
  herds: readonly Herd[]; /** Animals the piece could feed by its grass alone, a third of it kept for hunger. */ feeds: number;
};

/** What a step costs (decimetres on the flat), under 0 where nobody can go. */
/** WHAT A CELL OF 30 M HIDES: tussocks, holes, wet spots, stones. No plain is as even as our samples have it, and on a perfectly even one every way would be a ruler's line. 0 to 60 in 100 dearer, in patches of some four and nine cells, by the place alone. */
function roughOf(P: Piece): Uint8Array {
  const out = new Uint8Array(N * N), at = (x: number, y: number, s: number): number => pick(61, P.seed + s, P.i * N + x, P.j * N + y);
  for (const [size, much] of [[4, 5], [9, 5]]) for (let y = 0; y < N; y += 1) for (let x = 0; x < N; x += 1) {
    const X = Math.floor(x / size), Y = Math.floor(y / size), u = x % size, v = y % size; const sum = (at(X, Y, size) * (size - u) + at(X + 1, Y, size) * u) * (size - v) + (at(X, Y + 1, size) * (size - u) + at(X + 1, Y + 1, size) * u) * v;
    out[y * N + x] += Math.floor((sum * much) / (size * size * 10));
  }
  return out;
}
export function stepCost(P: Piece, worn: Uint8Array | null = null): (at: number, to: number, d: number) => number {
  const { high, steep, wood, reed, deep, far } = P, rough = roughOf(P);
  return (a, b, d) => {
    if (deep[a] > LAWS.deepest || deep[b] > LAWS.deepest || steep[a] > LAWS.steepest || steep[b] > LAWS.steepest) return -1;
    const l = far[d], rise = whole((Math.abs(high[a] - high[b]) * 100) / l), lean = Math.max(rise, steep[a] >> 1);
    // (Leaning ground is dearer by its square: 15 in 100 by a third, 30 by more than twice, 50 by six times. So a way goes round a steep place or slants over it.)
    let c = 100 + whole((lean * lean) / 5) + 2 * wood[a] + reed[a] + rough[a] - (worn === null ? 0 : worn[a]);
    if (deep[a] > 0) c += 150 + 40 * deep[a];
    return whole((l * c) / 100);
  };
}
/** The least a year's grass is reckoned at for which land feeds whom: kilos a hectare in a middling year, less where it is warm for less than a hundred days. */
export const middling = (P: Piece, share: number): number => whole((Math.max(0, Math.min(LAWS.mostGrass, LAWS.perMm * (P.mm - LAWS.dryMm))) * share) / 100);

export function placesOf(P: Piece, share = 100): Places {
  const { deep, steep, meadow, wood, high, wet, area } = P, M = N * N, plain = stepCost(P), near = [1, N, -1, -N];
  /* 1. DRINKING PLACES: beside water, the bank low. Everybody goes the easiest way to the easiest bank; where the most come the bank is trodden down, and what lies within some 600 m of such a place, on its side of the water, is left alone. */
  const banks: number[] = [];
  for (let y = 1; y < N - 1; y += 1) for (let x = 1; x < N - 1; x += 1) { const c = y * N + x; if (deep[c] === 0 && steep[c] <= LAWS.bank && near.some((o) => P.drinks[c + o] === 1)) banks.push(c); }
  const begins = (list: readonly number[]) => (k: number): number => 60 * steep[list[k]] + 10 * wood[list[k]];
  let water = field(N, banks, begins(banks), plain);
  const come = new Int32Array(banks.length); for (let c = 0; c < M; c += 1) if (water.to[c] >= 0) come[water.to[c]] += meadow[c];
  const alone = whole(6000 / P.far[0]), taken = new Uint8Array(M), drinks: number[] = [];
  for (const k of banks.map((_, n) => n).filter((n) => come[n] > 0).sort((a, b) => come[b] - come[a] || a - b)) {
    const c = banks[k]; if (taken[c] === 1) continue; drinks.push(c);
    // (On dry feet: who grazes over there has a bank of their own to drink from.)
    const x = c % N, y = (c - x) / N, walk = [c]; taken[c] = 1; for (let q = 0; q < walk.length; q += 1) for (const o of near) { const e = walk[q] + o; if (e < 0 || e >= M || taken[e] === 1 || deep[e] !== 0 || ((e % N) - x) ** 2 + (Math.floor(e / N) - y) ** 2 > alone * alone) continue; taken[e] = 1; walk.push(e); }
  }
  // A WORN WAY IS EASIER than the grass beside it: go once by the land alone, see where most came by, and go again. So ways run together toward the water, as real ones do.
  water = field(N, drinks, begins(drinks), plain); const by = new Int32Array(M), worn = new Uint8Array(M); for (let k = water.many - 1; k >= 0; k -= 1) { const c = water.order[k], q = water.next[c]; if (meadow[c] >= 60 && deep[c] === 0) by[c] += 1; if (q >= 0) by[q] += by[c]; } for (let c = 0; c < M; c += 1) worn[c] = by[c] > 60 ? 50 : by[c] > 15 ? 30 : 0;
  const cost = stepCost(P, worn); water = field(N, drinks, begins(drinks), cost);
  const metres = new Int32Array(M).fill(0x3fffffff), dirOf = new Map([1, N, -1, -N, N + 1, N - 1, -N - 1, 1 - N].map((o, d) => [o, d]));
  for (let k = 0; k < water.many; k += 1) { const c = water.order[k], q = water.next[c]; metres[c] = q < 0 ? 0 : metres[q] + P.far[dirOf.get(q - c)!]; }
  for (let c = 0; c < M; c += 1) if (metres[c] < 0x3fffffff) metres[c] = whole(metres[c] / 10);
  /* 2. GRAZING GROUNDS: whole meadow, gentle, within reach of water; begun at the cell nearest to it and grown outward, along the slope sooner than up it. */
  const of = new Int32Array(M).fill(-1), grounds: Ground[] = [];
  const good = (c: number): boolean => meadow[c] >= 60 && steep[c] <= LAWS.ground.lean && deep[c] === 0 && metres[c] <= LAWS.ground.water;
  const most = whole((LAWS.ground.most * 0.75 * 1000) / area), least = whole((LAWS.ground.least * 1000) / area), asked = new Int32Array(M).fill(-1);
  for (let k = 0; k < water.many; k += 1) {
    const seed = water.order[k]; if (of[seed] !== -1 || !good(seed)) continue;
    const id = grounds.length, cells: number[] = [], rim: [number, number][] = [[0, seed]]; asked[seed] = seed;
    while (rim.length > 0 && cells.length < most) {
      let b = 0; for (let r = 1; r < rim.length; r += 1) if (rim[r][0] < rim[b][0] || (rim[r][0] === rim[b][0] && rim[r][1] < rim[b][1])) b = r;
      const [v, c] = rim[b]; rim[b] = rim[rim.length - 1]; rim.pop(); cells.push(c); of[c] = id;
      const x = c % N; near.forEach((o, d) => { const q = c + o; if (q < 0 || q >= M || (d === 0 && x === N - 1) || (d === 2 && x === 0) || of[q] !== -1 || asked[q] === seed || !good(q)) return; asked[q] = seed; rim.push([v + P.far[d] + 6 * Math.abs(high[q] - high[c]), q]); });
    }
    if (cells.length < least) { for (const c of cells) of[c] = -2; continue; }
    let size = 0; for (const c of cells) size += meadow[c]; grounds.push({ cells, seed, size: whole((size * area) / 100000) });
  }
  /* 3. THE NIGHT: dry and nearly level, some metres over its water, open to three sides at the least. */
  const nights: number[] = [], beds: number[] = [];
  for (let y = 4; y < N - 4; y += 1) for (let x = 4; x < N - 4; x += 1) {
    const c = y * N + x; if (water.to[c] < 0 || deep[c] !== 0 || steep[c] > 12 || wood[c] > 30 || P.reed[c] > 20 || metres[c] > LAWS.ground.water + 500) continue;
    const over = high[c] - high[drinks[water.to[c]]]; if (over < 40) continue;
    let open = 0; for (const o of near) if (high[c + 3 * o] <= high[c] + 15 && wood[c + 2 * o] < 60) open += 1; if (open < 3) continue;
    nights.push(c); beds.push(150 * steep[c] + 6 * wet[c] + (open === 3 ? 400 : 0) + Math.max(0, 1200 - 8 * over));
  }
  const night = field(N, nights, (k) => beds[k], cost);
  /* 4. SHADE: the wood's edge. */
  const edge: number[] = []; for (let y = 1; y < N - 1; y += 1) for (let x = 1; x < N - 1; x += 1) { const c = y * N + x; if (wood[c] >= 50 && steep[c] <= LAWS.bank && near.some((o) => wood[c + o] < 30)) edge.push(c); }
  const shade = field(N, edge, () => 0, cost, LAWS.shade * 30);
  /* 5. FROM ONE DRINKING PLACE TO ANOTHER: where the lands of two of them touch, the cheapest crossing. */
  const D = drinks.length, apart = new Int32Array(D * D).fill(0x1fffffff), via = new Int32Array(D * D).fill(-1), joins = new Map<number, readonly [number, number]>();
  for (let y = 0; y < N; y += 1) for (let x = 0; x < N; x += 1) for (const d of [0, 1, 4, 5]) {
    const c = y * N + x, X = x + [1, 0, 0, 0, 1, -1][d], Y = y + [0, 1, 0, 0, 1, 1][d]; if (X < 0 || X >= N || Y >= N) continue; const q = Y * N + X, a = water.to[c], b = water.to[q]; if (a < 0 || b < 0 || a === b) continue;
    const s = cost(c, q, d); if (s < 0) continue; const v = water.cost[c] + water.cost[q] + s; if (v < apart[a * D + b]) { apart[a * D + b] = apart[b * D + a] = v; joins.set(a * D + b, [c, q]); joins.set(b * D + a, [q, c]); via[a * D + b] = a; via[b * D + a] = b; }
  }
  for (let a = 0; a < D; a += 1) { apart[a * D + a] = 0; via[a * D + a] = a; }
  for (let k = 0; k < D; k += 1) for (let a = 0; a < D; a += 1) { const v = apart[a * D + k]; if (v >= 0x1fffffff) continue; for (let b = 0; b < D; b += 1) if (v + apart[k * D + b] < apart[a * D + b]) { apart[a * D + b] = v + apart[k * D + b]; via[a * D + b] = via[k * D + b]; } }
  /* 6. HOW MANY HERDS: as many animals as the grass feeds in a middling year; more than a ground feeds for a week part into herds with grounds of their own, begun as far from each other as they can. */
  const L: Places = { P, water, night, shade, metres, drinks, grounds, of, apart, via, joins, herds: [], feeds: 0 }, makes = middling(P, share), ok = grounds.map((g, k) => k).filter((k) => night.to[grounds[k].seed] >= 0);
  const feeds = (size: number): number => Math.floor((size * makes) / 10 / LAWS.half / LAWS.hunger / (365 * LAWS.eats)), total = feeds(ok.reduce((s, k) => s + grounds[k].size, 0)); L.feeds = total;
  if (total < LAWS.least) return L;
  const rich = (k: number): number => grounds[k].size * 1000 - metres[grounds[k].seed] * 10, walk = (a: number, b: number): number => between(L, a, b), homes = [ok.reduce((a, b) => (rich(b) > rich(a) ? b : a))];
  let own: number[][] = []; const size = (list: readonly number[]): number => list.reduce((s, k) => s + grounds[k].size, 0);
  // Every ground belongs to the herd whose home is nearest by the way there. A herd's home is the middle of what it has, where the ways to all the rest are shortest. Where that feeds more than one herd's worth, the herd parts: a second home, as far from the first as its land goes.
  for (let turn = 0; turn < 90; turn += 1) {
    own = homes.map(() => []); const lone: number[] = [];
    for (const g of ok) { let best = -1, v = 0x1fffffff; homes.forEach((h, k) => { const w = walk(h, g); if (w < v) { v = w; best = k; } }); if (best < 0) lone.push(g); else own[best].push(g); }
    let moved = false; own.forEach((list, h) => { let best = homes[h], v = Infinity; for (const a of list) { let s = 0; for (const b of list) s += walk(a, b) * grounds[b].size; if (s < v) { v = s; best = a; } } if (best !== homes[h]) { homes[h] = best; moved = true; } }); if (moved && turn % 6 !== 5) continue;
    // (Land nobody can reach from here is another herd's.)
    if (lone.length > 0 && feeds(size(lone)) >= LAWS.least) { homes.push(lone.reduce((a, b) => (rich(b) > rich(a) ? b : a))); continue; }
    const big = own.findIndex((list) => feeds(size(list)) > LAWS.most); if (big < 0) break;
    const h = homes[big]; homes.push(own[big].reduce((a, b) => (walk(h, b) > walk(h, a) ? b : a)));
  }
  L.herds = homes.map((home, no) => ({ no, many: feeds(size(own[no])), home, grounds: own[no], night: wayDown(night, grounds[home].seed).pop()! })).filter((h) => h.many >= LAWS.least).map((h, no) => ({ ...h, no }));
  return L;
}
/** What it costs to go from one ground to another, by the water (decimetres on the flat); 0x1fffffff: there is no way. */
export function between(L: Places, a: number, b: number): number {
  if (a === b) return 0; const D = L.drinks.length, s = L.grounds[a].seed, t = L.grounds[b].seed, v = L.apart[L.water.to[s] * D + L.water.to[t]]; return v >= 0x1fffffff ? 0x1fffffff : v + L.water.cost[s] + L.water.cost[t];
}
/** The cells from one drinking place to another, both in. */
export function drinkToDrink(L: Places, a: number, b: number): number[] {
  const D = L.drinks.length, stops = [b]; for (let k = b; k !== a;) { k = L.via[a * D + k]; if (k < 0 || stops.length > D) return []; stops.push(k); } stops.reverse(); const out = [L.drinks[a]];
  for (let k = 1; k < stops.length; k += 1) { const [c, q] = L.joins.get(stops[k - 1] * D + stops[k])!; out.push(...wayDown(L.water, c).reverse().slice(1), ...wayDown(L.water, q)); } return out;
}
